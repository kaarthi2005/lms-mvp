import { z } from 'zod';
import { route, title, position, empty, missing, conflict, draft, write } from '@/server/core';
export const PATCH=route('PATCH',z.object({title:title.optional(),position:position.optional()}).strict(),empty,async(tx,u,p,b,_q)=>{
const m=await tx.module.findUnique({where:{id:p.moduleId}});if(!m)return missing();draft(await write(tx,u,m.courseId));return tx.module.update({where:{id:m.id},data:b});
},200);
export const DELETE=route('DELETE',empty,empty,async(tx,u,p,_b,_q)=>{
const m=await tx.module.findUnique({where:{id:p.moduleId}});if(!m)return missing();draft(await write(tx,u,m.courseId));if(await tx.lesson.count({where:{moduleId:m.id}}))conflict();return tx.module.delete({where:{id:m.id}});
},200);
