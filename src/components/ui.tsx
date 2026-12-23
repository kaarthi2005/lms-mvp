import Link from 'next/link';
import {BookOpen,ClipboardList,CircleCheck,ChartPie,FileCode2,Layers,Database,ArrowRight} from 'lucide-react';
export function Metrics({items}:{items:[string,string|number][]}){return <div className="metrics">{items.map(([label,value],i)=>{const Icon=[BookOpen,ClipboardList,CircleCheck,ChartPie][i];return <article key={label}><i><Icon/></i><div>{label}<strong>{value}</strong></div></article>})}</div>}
export function Badge({value}:{value:string}){return <span className={'badge '+value.toLowerCase()}>{value.toLowerCase()}</span>}
export function Cover({title}:{title:string}){const Icon=/python|code/i.test(title)?FileCode2:/data|sql/i.test(title)?Database:Layers;return <div className={'cover '+(Icon===Database?'blue':Icon===Layers?'mint':'')}><Icon size={42}/></div>}
export function Pages({page,more,query={}}:{page:number;more:boolean;query?:Record<string,string>}){const link=(n:number)=>'?'+new URLSearchParams({...query,page:String(n)});return page>1||more?<nav className="pages">{page>1&&<Link href={link(page-1)}>Previous</Link>} Page {page} {more&&<Link href={link(page+1)}>Next <ArrowRight size={14}/></Link>}</nav>:null}
