import { z } from 'zod';
import { route, title, position, empty, draft, write, read } from '@/server/core';
export const GET=route('GET',empty,empty,async(tx,u,p,_b,_q)=>{
await read(tx,u,p.courseId);return tx.module.findMany({where:{courseId:p.courseId},orderBy:{position:'asc'},include:{back_Lesson_moduleId:{select:{id:true,title:true,position:true},orderBy:{position:'asc'}}}});
},200);
export const POST=route('POST',z.object({title,position}).strict(),empty,async(tx,u,p,b,_q)=>{
draft(await write(tx,u,p.courseId));return tx.module.create({data:{...b,courseId:p.courseId}});
},201);
