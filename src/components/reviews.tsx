import Link from 'next/link';
import {db} from '@/lib/db';
import {Badge,Metrics,Pages} from './ui';
import type {Prisma} from '@prisma/client';
import {pageNumber} from '@/server/page-auth';
import {Search,ArrowUpRight} from 'lucide-react';
export async function Reviews({id,q,courses}:{id:string;q:Record<string,string>;courses:{id:string;title:string}[]}){
 const history=q.view==='history',page=pageNumber(q.page),search=String(q.search??'').trim().slice(0,100);
 const scope:Prisma.QuizAttemptWhereInput={submittedAt:{not:null},rel_enrollmentId:{rel_courseId:{back_EvaluatorAssignment_courseId:{some:{evaluatorId:id}}}}};
 const mine={evaluatorId:id},status=history?'completed':q.status??'';
 const where:Prisma.QuizAttemptWhereInput={...scope,AND:[
 ...(q.course&&courses.some(c=>c.id===q.course)?[{rel_enrollmentId:{courseId:q.course}}]:[]),
 ...(search?[{OR:[{rel_enrollmentId:{rel_userId:{name:{contains:search,mode:'insensitive' as const}}}},{rel_quizId:{title:{contains:search,mode:'insensitive' as const}}}]}]:[])],
 reviews:status==='completed'?{some:mine}:status==='pending'?{none:mine}:undefined};
 const [total,done,count,rows]=await Promise.all([db.quizAttempt.count({where:scope}),db.quizAttempt.count({where:{...scope,reviews:{some:mine}}}),db.quizAttempt.count({where}),db.quizAttempt.findMany({where,orderBy:[{submittedAt:'desc'},{id:'asc'}],skip:(page-1)*8,take:8,select:{id:true,submittedAt:true,score:true,maximumMarks:true,rel_quizId:{select:{title:true}},rel_enrollmentId:{select:{rel_userId:{select:{name:true}},rel_courseId:{select:{title:true}}}},reviews:{where:mine,select:{updatedAt:true}}}})]);
 return <><Metrics items={[['Assigned courses',courses.length],['Pending reviews',total-done],['Completed reviews',done],['Review completion',total?Math.round(done*100/total)+'%':'—']]}/>
 <section><div className="between"><h2>{history?'Review history':'Assessment review queue'} <em>{count}</em></h2><Link href={history?'/dashboard?view=queue':'/dashboard?view=history'}>{history?'Review queue':'Review history'} <ArrowUpRight size={15}/></Link></div>
 <form className="filters" method="get">{q.view&&<input type="hidden" name="view" value={q.view}/>}<div className="search"><Search size={17}/><input aria-label="Search submissions" name="search" placeholder="Search learner or assessment" defaultValue={search}/></div><select aria-label="Course" name="course" defaultValue={q.course}><option value="">All courses</option>{courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select>{!history&&<select aria-label="Review status" name="status" defaultValue={status}><option value="">All statuses</option><option value="pending">Pending</option><option value="completed">Completed</option></select>}<button>Apply</button><Link href={q.view?'/dashboard?view='+q.view:'/dashboard'}>Reset</Link></form>
 <div className="scroll queue"><table><thead><tr><th>Learner</th><th>Assessment</th><th>Score</th><th>{history?'Reviewed':'Submitted'}</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map(a=>{const review=a.reviews[0],name=a.rel_enrollmentId.rel_userId.name;return <tr key={a.id}><td><b className="avatar">{name.slice(0,2).toUpperCase()}</b>{name}</td><td><strong>{a.rel_quizId.title}</strong><small>{a.rel_enrollmentId.rel_courseId.title}</small></td><td><span className="mobile">Score</span>{a.score} / {a.maximumMarks}</td><td><span className="mobile">{history?"Reviewed":"Submitted"}</span>{(history?review?.updatedAt:a.submittedAt)?.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</td><td><Badge value={review?'Completed':'Pending'}/></td><td><Link className={review?'outline':'btn'} href={'/attempts/'+a.id}>{review?'View review':'Review'}</Link></td></tr>})}</tbody></table></div>{!rows.length&&<p className="empty">No submissions match this view.</p>}<Pages page={page} more={page*8<count} query={q}/></section></>
}
