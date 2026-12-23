import { route, empty, missing, conflict, write } from '@/server/core';
export const POST=route('POST',empty,empty,async(tx,u,p,_b,_q)=>{
const quiz=await tx.quiz.findUnique({where:{id:p.quizId}});if(!quiz)return missing();const c=await write(tx,u,quiz.courseId);if(c.status==='ARCHIVED'||!quiz.isPublished)conflict();const qs=await tx.question.findMany({where:{quizId:quiz.id},include:{back_Option_questionId:true}});return tx.quiz.create({data:{courseId:c.id,title:quiz.title,version:quiz.version+1,previousId:quiz.id,back_Question_quizId:{create:qs.map(x=>({text:x.text,marks:x.marks,position:x.position,back_Option_questionId:{create:x.back_Option_questionId.map(o=>({text:o.text,position:o.position,isCorrect:o.isCorrect}))}}))}}});
},201);
