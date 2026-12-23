'use client';
import {useState,type ReactNode} from 'react';
import Link from 'next/link';
import {usePathname,useSearchParams} from 'next/navigation';
import {GraduationCap,LayoutDashboard,BookOpen,Users,ChartColumn,ClipboardCheck,History,PanelLeft,Menu,ChevronDown,ScrollText,LogOut,Library,ChevronRight,Plus,X,type LucideIcon} from 'lucide-react';
import {Action} from './forms';
type Item=[string,string,LucideIcon];
const brand=<Link href="/" className="brand"><GraduationCap size={30}/><span>Learning Studio</span></Link>;
export default function Shell({user,children}:{user:{name:string;role:string;email:string}|null;children:ReactNode}){
 const path=usePathname(),params=useSearchParams();
 const [small,collapse]=useState(false),[open,toggle]=useState(false);
 if(!user||['/login','/register'].includes(path))return <><header>{brand}<Link href="/catalog">Course catalog</Link><Link href={user?'/dashboard':'/login'}>{user?'Dashboard':'Sign in'}</Link></header><main>{children}</main></>;
 const role=user.role,items:Item[]=[['Dashboard','/dashboard',LayoutDashboard]];
 if(role==='EVALUATOR')items.push(['Review queue','/dashboard?view=queue',ClipboardCheck],['Review history','/dashboard?view=history',History]);
 if(role==='INSTRUCTOR')items.push(['Create course','/dashboard?view=create',Plus]);
 items.push([role==='EVALUATOR'?'Assigned courses':role==='PLATFORM_ADMIN'?'Courses':'My courses','/dashboard?view=courses',BookOpen]);
 if(role==='LEARNER')items.push(['Course catalog','/catalog',Library],['Assessment history','/history',History]);
 else items.push(['Reports','/dashboard?view=reports',ChartColumn]);
 if(role==='PLATFORM_ADMIN')items.push(['Administration','/admin',Users],['Audit logs','/admin?view=audit',ScrollText]);
 const current=path+(params.get('view')?'?view='+params.get('view'):'');
 const label=items.find(i=>i[1]===current)?.[0]??({courses:'Course workspace',quizzes:'Assessment',attempts:'Assessment details',catalog:'Course catalog'}[path.split('/')[1]]??'Workspace');
 const roleLabel=role.toLowerCase().replaceAll('_',' ');
 return <div className={'shell'+(small?' narrow':'')+(open?' opened':'')} onKeyDown={e=>{if(e.key==='Escape')toggle(false)}}>
 {open&&<button className="shade" aria-label="Close navigation" onClick={()=>toggle(false)}/>}
 <aside className="rail"><div>{brand}<button className="mobile" onClick={()=>toggle(false)} aria-label="Close menu"><X/></button></div><small>Workspace</small><nav>{items.map(([title,href,Icon])=><Link key={href} href={href} title={title} aria-label={title} aria-current={current===href?'page':undefined} onClick={()=>toggle(false)}><Icon/><span>{title}</span></Link>)}</nav>
 <div className="exit"><LogOut/><Action path="/api/auth/logout" label="Sign out"/></div></aside>
 <div className="workspace"><header><button className="desktop" aria-label="Toggle sidebar" onClick={()=>collapse(!small)}><PanelLeft/></button><button className="mobile" aria-label="Open navigation" onClick={()=>toggle(true)}><Menu/></button><Link className="crumb" href="/dashboard">Workspace</Link><ChevronRight className="crumb"/><strong>{label}</strong>
 <details className="profile"><summary><b>{user.name.slice(0,2).toUpperCase()}</b><span>{user.name}<small>{roleLabel}</small></span><ChevronDown/></summary><div><strong>{user.name}</strong><p>{user.email}</p><small>{roleLabel}</small><Action path="/api/auth/logout" label="Log out"/></div></details></header><main>{children}</main></div></div>
}
