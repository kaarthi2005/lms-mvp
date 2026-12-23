import { progressPercentage } from '@/lib/assessment';
import { route, empty, read } from '@/server/core';
import { requireRole } from '@/lib/guards';
export const GET=route('GET',empty,empty,async(tx,u,p,_b,_q)=>{
requireRole(u,['LEARNER']);await read(tx,u,p.courseId);const total=await tx.lesson.count({where:{rel_moduleId:{courseId:p.courseId}}});const completed=await tx.progress.count({where:{userId:u.id,isCompleted:true,rel_lessonId:{rel_moduleId:{courseId:p.courseId}}}});return {total,completed,percentage:progressPercentage(completed,total)};
},200);
