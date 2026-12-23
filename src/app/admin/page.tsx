import {Metrics,Badge} from '@/components/ui';
import {Pages} from '@/components/ui';
import { actor,pageNumber } from '@/server/page-auth';
import { notFound } from 'next/navigation';
import { db } from '@/lib/db';
import { Editor,Action } from '@/components/forms';
const roles=['PLATFORM_ADMIN','INSTRUCTOR','LEARNER','EVALUATOR'];
export default async function Admin({searchParams}:{searchParams:Promise<{page?:string;view?:string}>}) {
 const u=await actor();if(u.role!=='PLATFORM_ADMIN')notFound();
 const page=pageNumber((await searchParams).page),paging={skip:(page-1)*20,take:20};
 if((await searchParams).view==='audit'){
 const events=await db.auditLog.findMany({orderBy:{createdAt:'desc'},skip:paging.skip,take:21,include:{rel_actorId:{select:{name:true}}}});
 return <><h1>Audit logs</h1><section className="scroll"><table><thead><tr><th>Date</th><th>User</th><th>Event</th><th>Resource</th></tr></thead><tbody>{events.slice(0,20).map(e=><tr key={e.id}><td>{e.createdAt.toLocaleString()}</td><td>{e.rel_actorId?.name??'System'}</td><td>{e.event.replaceAll('_',' ')}</td><td>{e.resourceId??'—'}</td></tr>)}</tbody></table>{!events.length&&'No activity.'}</section><Pages page={page} more={events.length>20} query={{view:'audit'}}/></>
 }
 const evaluators=await db.user.findMany({where:{isActive:true,rel_roleId:{name:'EVALUATOR'}},select:{id:true,name:true,email:true}});
 const courses=await db.course.findMany({select:{id:true,title:true},orderBy:{title:'asc'}});
 const [users,logs,assignments,userCount,courseCount,quizCount,activeCount]=await Promise.all([
  db.user.findMany({select:{id:true,name:true,email:true,isActive:true,rel_roleId:{select:{name:true}}},orderBy:{createdAt:'desc'},...paging}),
  db.auditLog.findMany({orderBy:{createdAt:'desc'},...paging}),
  db.evaluatorAssignment.findMany({include:{rel_courseId:{select:{title:true}},rel_evaluatorId:{select:{name:true}}},orderBy:{id:'asc'},...paging}),
  db.user.count(),db.course.count(),db.quiz.count(),db.user.count({where:{isActive:true}})
 ]);
 return <div className="admin-page"><p className="eyebrow">Platform overview</p><h1>Administration</h1><p className="muted">Manage accounts, permissions, evaluator assignments and audit activity.</p>
 <Metrics items={[['Total users',userCount],['Courses',courseCount],['Assessments',quizCount],['Active accounts',activeCount]]}/>
 <section><h2>User management</h2><div className="table-scroll"><table className="data-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead><tbody>{users.map(x=><tr key={x.id}><td><strong>{x.name}</strong></td><td>{x.email}</td><td>{x.rel_roleId.name.replaceAll('_',' ')}</td><td><Badge value={x.isActive?'Active':'Inactive'}/></td><td>{x.id!==u.id&&<details><summary>Manage</summary><Editor path={`/api/admin/users/${x.id}`} method="PATCH" fields={[{name:'role',label:'Role',options:roles,value:x.rel_roleId.name}]} label="Change role"/><Action path={`/api/admin/users/${x.id}`} method="PATCH" body={{isActive:!x.isActive}} label={x.isActive?'Deactivate':'Activate'}/></details>}</td></tr>)}</tbody></table></div></section>
 <div className="charts people"><div><section><h2>Create account</h2><Editor path="/api/admin/users" fields={[{name:'name',label:'Name'},{name:'email',label:'Email',type:'email'},{name:'password',label:'Temporary password',type:'password'},{name:'role',label:'Role',options:roles,value:'LEARNER'}]} label="Create account"/></section><section><h2>Evaluator assignments</h2><Editor path="/api/admin/assignments" fields={[{name:'evaluatorId',label:'Evaluator',options:evaluators.map(e=>({id:e.id,title:e.name+' · '+e.email}))},{name:'courseId',label:'Course',options:courses}]} label="Assign evaluator"/>{assignments.map(a=><article key={a.id}><strong>{a.rel_evaluatorId.name}</strong> · {a.rel_courseId.title}<Action path={`/api/admin/assignments/${a.id}`} method="DELETE" label="Remove assignment"/></article>)}</section></div><aside><section><h2>Audit logs</h2>{logs.slice(0,6).map(l=><p key={l.id}><small className="muted">{l.createdAt.toLocaleString()}</small><br/><strong>{l.event}</strong><br/><small>{l.resourceId??'System'}</small></p>)}</section></aside></div>
 <Pages page={page} more={users.length===20||assignments.length===20}/></div>;
}
