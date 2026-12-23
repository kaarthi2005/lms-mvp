import { z } from 'zod';
import { route, title, position, empty, missing, draft, write, read } from '@/server/core';
export const GET=route('GET',empty,empty,async(tx,u,p,_b,_q)=>{
const l=await tx.lesson.findUnique({where:{id:p.lessonId},include:{rel_moduleId:true}});if(!l)return missing();await read(tx,u,l.rel_moduleId.courseId);return {id:l.id,title:l.title,content:l.content,position:l.position,contentFormat:'plain-text'};
},200);
export const PATCH=route('PATCH',z.object({title:title.optional(),position:position.optional(),content:z.string().min(1).max(12000).optional()}).strict(),empty,async(tx,u,p,b,_q)=>{
const l=await tx.lesson.findUnique({where:{id:p.lessonId},include:{rel_moduleId:true}});if(!l)return missing();draft(await write(tx,u,l.rel_moduleId.courseId));return tx.lesson.update({where:{id:l.id},data:b});
},200);
export const DELETE=route('DELETE',empty,empty,async(tx,u,p,_b,_q)=>{
const l=await tx.lesson.findUnique({where:{id:p.lessonId},include:{rel_moduleId:true}});if(!l)return missing();draft(await write(tx,u,l.rel_moduleId.courseId));return tx.lesson.delete({where:{id:l.id}});
},200);
