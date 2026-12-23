import { z } from 'zod';
import { route, empty, missing, enrollment } from '@/server/core';
export const PUT=route('PUT',z.object({isCompleted:z.boolean()}).strict(),empty,async(tx,u,p,b,_q)=>{
const l=await tx.lesson.findUnique({where:{id:p.lessonId},include:{rel_moduleId:true}});if(!l)return missing();await enrollment(tx,u,l.rel_moduleId.courseId);const data={isCompleted:b.isCompleted,completedAt:b.isCompleted?new Date():null};return tx.progress.upsert({where:{userId_lessonId:{userId:u.id,lessonId:l.id}},create:{...data,userId:u.id,lessonId:l.id},update:data});
},200);
