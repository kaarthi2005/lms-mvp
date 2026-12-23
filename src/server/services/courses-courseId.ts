import { z } from 'zod';
import { route, title, empty, missing, conflict, write, read } from '@/server/core';
export const GET=route('GET',empty,empty,async(tx,u,p,_b,_q)=>{
const c=await tx.course.findUnique({where:{id:p.courseId}});if(!c)return missing();if(c.status==='PUBLISHED')return {id:c.id,title:c.title,description:c.description,status:c.status};return read(tx,u,c.id);
},200);
export const PATCH=route('PATCH',z.object({title:title.optional(),description:z.string().min(1).max(8000).optional()}).strict(),empty,async(tx,u,p,b,_q)=>{
const c=await write(tx,u,p.courseId);if(c.status==='ARCHIVED')conflict();return tx.course.update({where:{id:c.id},data:b});
},200);
