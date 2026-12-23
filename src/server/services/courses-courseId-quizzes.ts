import { z } from 'zod';
import { route, title, empty, conflict, write } from '@/server/core';
export const POST=route('POST',z.object({title}).strict(),empty,async(tx,u,p,b,_q)=>{
const c=await write(tx,u,p.courseId);if(c.status==='ARCHIVED')conflict();return tx.quiz.create({data:{...b,courseId:c.id}});
},201);
