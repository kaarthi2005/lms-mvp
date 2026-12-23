import Link from 'next/link';
import {actor} from '@/server/page-auth';
import {db} from '@/lib/db';
import {Reviews} from '@/components/reviews';
import {Badge,Cover,Metrics} from '@/components/ui';
import {Editor} from '@/components/forms';
import {AdminStats} from '@/components/admin-stats';
import type {Prisma} from '@prisma/client';
import {Plus,ArrowRight} from 'lucide-react';

export default async function Dashboard({searchParams}:{searchParams:Promise<Record<string,string>>}){
 const u=await actor(),q=await searchParams,view=q.view;
 const admin=u.role==='PLATFORM_ADMIN',teach=u.role==='INSTRUCTOR',learn=u.role==='LEARNER',review=u.role==='EVALUATOR';
 const where:Prisma.CourseWhereInput=admin?{}:teach?{instructorId:u.id}:review?{back_EvaluatorAssignment_courseId:{some:{evaluatorId:u.id}}}:{status:{in:['PUBLISHED','ARCHIVED']},back_Enrollment_courseId:{some:{userId:u.id}}};
 const courses=await db.course.findMany({where,orderBy:{createdAt:'desc'},select:{id:true,title:true,status:true,description:true,_count:{select:{back_Enrollment_courseId:true,back_Module_courseId:true,back_Quiz_courseId:{where:{isPublished:true}}}}}});
 const reports=view==='reports'&&!learn;
 const progress=learn||teach?await db.enrollment.findMany({where:{rel_courseId:where,...(learn?{userId:u.id}:{})},select:{userId:true,courseId:true}}):[];
 const lessons=progress.length?await db.lesson.findMany({where:{rel_moduleId:{rel_courseId:where}},select:{rel_moduleId:{select:{courseId:true}},back_Progress_lessonId:{where:{isCompleted:true,...(learn?{userId:u.id}:{})},select:{userId:true}}}}):[];
 const rates=progress.map(e=>{const parts=lessons.filter(l=>l.rel_moduleId.courseId===e.courseId);return {course:e.courseId,rate:parts.length?parts.filter(l=>l.back_Progress_lessonId.some(p=>p.userId===e.userId)).length/parts.length:0}});
 const average=rates.length?Math.round(100*rates.reduce((s,r)=>s+r.rate,0)/rates.length)+'%':'—';
 const heading=reports?'Performance reports':view==='courses'?review?'Assigned courses':'Courses':view==='create'&&teach?'Create course':view==='history'&&review?'Reviewed assessments':view==='queue'&&review?'Review workspace':u.role.toLowerCase().replaceAll('_',' ').replace(/^./,s=>s.toUpperCase())+' dashboard';
 const assessments=learn?await db.quiz.findMany({where:{rel_courseId:{...where,status:'PUBLISHED'},isPublished:true,NOT:{back_Quiz_previousId:{is:{isPublished:true}}},back_QuizAttempt_quizId:{none:{submittedAt:{not:null},rel_enrollmentId:{userId:u.id}}}},select:{id:true,title:true}}):[];
 const results=reports?await db.quizAttempt.findMany({where:{submittedAt:{not:null},rel_enrollmentId:{rel_courseId:where}},select:{score:true,maximumMarks:true,rel_enrollmentId:{select:{courseId:true}}}}):[];
 return <><div className="between"><div><h1>{heading}</h1><p className="muted">{review?'Review learner submissions and track assessment outcomes.':learn?'Pick up where you left off and track your progress.':teach?'Manage your curriculum and follow learner progress.':'Monitor platform activity and manage learning across your organization.'}</p></div>
 {teach&&view!=='create'&&<Link className="btn" href="/dashboard?view=create"><Plus size={17}/> Create course</Link>}{learn&&<Link className="btn" href="/catalog">Browse courses</Link>}{admin&&<Link className="btn" href="/admin">Manage users</Link>}</div>
 {teach&&view==='create'?<section><h2>Course details</h2><Editor path="/api/courses" fields={[{name:'title',label:'Course title'},{name:'description',label:'Description',type:'textarea'}]} label="Create draft" redirectTo="/dashboard?view=courses"/></section>:<>
 {admin&&!view&&<AdminStats courses={courses.length}/>}
 {review&&!reports&&view!=='courses'&&<Reviews id={u.id} courses={courses} q={q}/>}
 {teach&&!view&&<Metrics items={[['Total courses',courses.length],['Enrolled learners',new Set(progress.map(e=>e.userId)).size],['Published assessments',courses.reduce((n,c)=>n+c._count.back_Quiz_courseId,0)],['Average progress',average]]}/>}
 {learn&&!view&&<Metrics items={[['Enrolled courses',courses.length],['In progress',rates.filter(r=>r.rate>0&&r.rate<1).length],['Completed courses',rates.filter(r=>r.rate===1).length],['Overall progress',average]]}/>}
 {reports||teach||admin?<section><h2>{reports?'Assessment performance':'Course management'}</h2><div className="scroll"><table><thead><tr><th>Course</th><th>Status</th><th>Learners</th><th>Published quizzes</th>{reports&&<><th>Submissions</th><th>Average score</th></>}<th>Action</th></tr></thead><tbody>{courses.map(c=>{const rows=results.filter(a=>a.rel_enrollmentId.courseId===c.id);return <tr key={c.id}><td>{c.title}</td><td><Badge value={c.status}/></td><td>{c._count.back_Enrollment_courseId}</td><td>{c._count.back_Quiz_courseId}</td>{reports&&<><td>{rows.length}</td><td>{rows.length?Math.round(rows.reduce((s,a)=>s+(a.score??0)/a.maximumMarks,0)*100/rows.length)+'%':'—'}</td></>}<td><Link href={'/courses/'+c.id+(reports?'#report':'')}>{reports?'View report':'Manage'}</Link></td></tr>})}</tbody></table></div></section>:!['history','queue'].includes(view)&&<><h2>{review?'Assigned courses':'My courses'}</h2><div className="grid">{courses.map(c=>{const pct=Math.round(100*(rates.find(r=>r.course===c.id)?.rate??0));return <article key={c.id}><Cover title={c.title}/><h3><Link href={'/courses/'+c.id}>{c.title}</Link></h3><p className="muted">{c._count.back_Module_courseId} module{c._count.back_Module_courseId!==1?"s":""} · {c._count.back_Quiz_courseId} assessment{c._count.back_Quiz_courseId!==1?"s":""}</p>{learn&&<><progress max="100" value={pct}/>{pct}% complete</>}<p><Link href={'/courses/'+c.id+(review?'#report':'')}>{review?'View performance':pct===100?'Revisit course':'Continue learning'} <ArrowRight size={15}/></Link></p></article>})}</div></>}
 {!courses.length&&<p className="empty">No courses yet.</p>}
 {learn&&!view&&<section><h2>Upcoming assessments</h2>{assessments.map(a=><p key={a.id}><Link href={'/quizzes/'+a.id}>{a.title}</Link></p>)}{!assessments.length&&<p>No outstanding assessments.</p>}<Link href="/history">View results</Link></section>}
 </>}</>
}
