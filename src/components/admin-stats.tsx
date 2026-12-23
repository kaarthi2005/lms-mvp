import {db} from '@/lib/db';
import {Metrics} from './ui';
export async function AdminStats({courses}:{courses:number}){
 const start=new Date();start.setUTCHours(0,0,0,0);start.setUTCDate(start.getUTCDate()-6);
 const [groups,users,tests,logs]=await Promise.all([db.role.findMany({select:{name:true,_count:{select:{back_User_roleId:true}}}}),db.user.count(),db.quiz.count(),db.auditLog.findMany({where:{createdAt:{gte:start},actorId:{not:null}},select:{createdAt:true,actorId:true}})]);
 const days=Array.from({length:7},(_,i)=>new Date(+start+i*86400000));
 const values=days.map(d=>new Set(logs.filter(l=>+l.createdAt>=+d&&+l.createdAt<+d+86400000).map(l=>l.actorId)).size);
 const y=(n:number)=>100-88*n/Math.max(...values,1);
 let offset=0;
 return <><Metrics items={[['Total users',users],['Courses',courses],['Assessments',tests],['Database','Connected']]}/><div className="charts"><section><h2>Active users · 7 days</h2><svg viewBox="0 0 360 128" aria-label="Unique users with audit events per day, UTC">{[12,56,100].map(v=><path key={v} d={'M15 '+v+'H345'} stroke="#e2e8f0"/>)}
 <polyline points={values.map((v,i)=>[18+i*54,y(v)].join(',')).join(' ')} fill="none" stroke="#5b21b6" strokeWidth="2.5"/>{days.map((d,i)=><g key={i}><circle cx={18+i*54} cy={y(values[i])} r="4" fill="#5b21b6"/><text textAnchor="middle" x={18+i*54} y={y(values[i])-6}>{values[i]}</text><text textAnchor="middle" x={18+i*54} y="122">{d.toLocaleDateString('en',{weekday:'short',timeZone:'UTC'})}</text></g>)}</svg></section>
 <section><h2>User distribution</h2><div className="donut"><svg viewBox="0 0 100 100">{groups.map((g,i)=>{const n=g._count.back_User_roleId*100/users;offset+=n;return <circle key={g.name} cx="50" cy="50" r="39" pathLength="100" fill="none" stroke={['#5b21b6','#10b981','#f59e0b','#60a5fa'][i]} strokeWidth="13" strokeDasharray={n+' 100'} strokeDashoffset={n-offset}/>})}<text x="50" y="54" textAnchor="middle">{users}</text></svg><div>{groups.map((g,i)=><p key={g.name}><svg width="12" height="12"><circle cx="6" cy="6" r="5" fill={['#5b21b6','#10b981','#f59e0b','#60a5fa'][i]}/></svg> {g.name.toLowerCase().replaceAll('_',' ')} · {g._count.back_User_roleId}</p>)}</div></div></section></div></>
}
