import { PrismaClient, RoleName } from '@prisma/client';
import bcrypt from 'bcryptjs';
const db = new PrismaClient();
async function main() {
 if (process.env.NODE_ENV !== 'development' || process.env.SEED_DEMO_ACCOUNTS !== 'true') throw new Error('Dev-only seed disabled');
 const target=new URL(process.env.DATABASE_URL??'');
 if(!['localhost','127.0.0.1','[::1]'].includes(target.hostname)) throw new Error('Demo seed requires a local database');
 const password = process.env.DEMO_PASSWORD;
 if (!password || password.length < 12 || Buffer.byteLength(password)>72) throw new Error('Set a dev-only DEMO_PASSWORD');
 const hash = await bcrypt.hash(password,12);
 await db.$transaction(async tx => {
 const users = new Map<string,string>();
 for (const [name,role] of [['admin','PLATFORM_ADMIN'],['instructor','INSTRUCTOR'],['evaluator','EVALUATOR'],['learner1','LEARNER'],['learner2','LEARNER']] as const) {
 const r = await tx.role.upsert({where:{name:role as RoleName},update:{},create:{name:role}});
 const reset=process.env.RESET_DEMO_PASSWORDS==='true';
 const u = await tx.user.upsert({where:{email:`${name}@demo.invalid`},update:reset?{passwordHash:hash,isActive:true,roleId:r.id}:{},create:{email:`${name}@demo.invalid`,name,passwordHash:hash,roleId:r.id}}); users.set(name,u.id);
 if(reset) await tx.session.updateMany({where:{userId:u.id,revokedAt:null},data:{revokedAt:new Date()}});
 }
 const instructorId=users.get('instructor')!; const evaluatorId=users.get('evaluator')!;
 const id='00000000-0000-4000-8000-000000000001';
 const existing=await tx.course.findUnique({where:{id}});
 if(existing?.title==='DEV ONLY: Python basics'&&existing.instructorId===instructorId&&existing.description==='Sample course') await tx.course.update({where:{id},data:{title:'Python Foundations',description:'Write your first functions and work with variables.'}});
 if (!existing) {
 await tx.course.create({data:{id,instructorId,title:'Python Foundations',description:'Write your first functions and work with variables.',status:'PUBLISHED'}});
 const mod=await tx.module.create({data:{courseId:id,title:'Basics',position:1}});
 await tx.lesson.createMany({data:[{moduleId:mod.id,title:'Variables',content:'Variables store values.',position:1},{moduleId:mod.id,title:'Functions',content:'Functions organize code.',position:2}]});
 const quiz=await tx.quiz.create({data:{courseId:id,title:'Basics quiz'}});
 const question=await tx.question.create({data:{quizId:quiz.id,text:'Which keyword defines a Python function?',marks:2,position:1}});
 await tx.option.createMany({data:[{questionId:question.id,text:'def',isCorrect:true,position:1},{questionId:question.id,text:'function',position:2}]});
 await tx.quiz.update({where:{id:quiz.id},data:{isPublished:true,publishedAt:new Date()}});
 }
 await tx.evaluatorAssignment.upsert({where:{evaluatorId_courseId:{evaluatorId,courseId:id}},update:{},create:{evaluatorId,courseId:id}});
 for(const [i,title,topic,question,right,wrong] of [
 [2,'Data Analytics Essentials','Data quality','Which operation removes repeated rows?','Deduplication','Sorting'],
 [3,'Design Systems','Interface components','What keeps spacing consistent across screens?','Spacing tokens','Random margins']
 ] as const){
 const courseId='00000000-0000-4000-8000-00000000000'+i;
 if(await tx.course.findUnique({where:{id:courseId}}))continue;
 await tx.course.create({data:{id:courseId,instructorId,title,description:'Practice '+topic.toLowerCase()+' in a guided exercise.',status:'PUBLISHED'}});
 await tx.evaluatorAssignment.create({data:{courseId,evaluatorId}});
 const mod=await tx.module.create({data:{courseId,title:topic,position:1}});
 const lesson=await tx.lesson.create({data:{moduleId:mod.id,position:1,title:'Core concepts',content:i===2?'Deduplication removes repeated rows. Check which columns identify a unique record before you begin.':'Spacing tokens define reusable distances between elements. Use the same token for related controls.'}});
 await tx.lesson.create({data:{moduleId:mod.id,position:2,title:'Practice exercise',content:i===2?'Compare two rows with the same email but different names. Decide whether to merge them.':'Sketch a toolbar using gaps of 8 and 16 pixels. Group related actions together.'}});
 const quiz=await tx.quiz.create({data:{courseId,title:topic+' check'}});
 const item=await tx.question.create({data:{quizId:quiz.id,text:question,position:1,marks:5}});
 const correct=await tx.option.create({data:{questionId:item.id,text:right,position:1,isCorrect:true}});
 const incorrect=await tx.option.create({data:{questionId:item.id,text:wrong,position:2}});
 await tx.quiz.update({where:{id:quiz.id},data:{isPublished:true,publishedAt:new Date()}});
 for(const n of [1,2]){
 const userId=users.get('learner'+n)!;
 const enrollment=await tx.enrollment.create({data:{courseId,userId}});
 await tx.progress.create({data:{userId,lessonId:lesson.id,isCompleted:true}});
 if(i===3&&n===1)continue;
 const score=i===n?0:5;
 const attempt=await tx.quizAttempt.create({data:{quizId:quiz.id,enrollmentId:enrollment.id,maximumMarks:5,score,submittedAt:new Date(),attemptNumber:1}});
 await tx.answer.create({data:{attemptId:attempt.id,questionId:item.id,optionId:score?correct.id:incorrect.id,marksAwarded:score}});
 if(i===2&&n===1)await tx.evaluatorReview.create({data:{attemptId:attempt.id,evaluatorId,note:'Correctly identified the data cleaning step.'}});
 }
 }
 },{timeout:20000});
}
main().catch(()=>{console.error('Dev seed failed');process.exitCode=1;}).finally(()=>db.$disconnect());
