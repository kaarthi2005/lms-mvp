import { z } from 'zod';
import { route, title, position, empty, missing, draft, write } from '@/server/core';
export const POST=route('POST',z.object({title,position,content:z.string().min(1).max(12000)}).strict(),empty,async(tx,u,p,b,_q)=>{
const m=await tx.module.findUnique({where:{id:p.moduleId}});if(!m)return missing();draft(await write(tx,u,m.courseId));return tx.lesson.create({data:{...b,moduleId:m.id}});
},201);
