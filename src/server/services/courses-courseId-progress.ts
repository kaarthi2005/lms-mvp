import { progressPercentage } from '@/lib/assessment';
import { route, empty, page, read, paging } from '@/server/core';
import { requireRole } from '@/lib/guards';
export const GET=route('GET',empty,page,async(tx,u,p,_b,q)=>{
requireRole(u,['PLATFORM_ADMIN','INSTRUCTOR','EVALUATOR']);await read(tx,u,p.courseId);const total=await tx.lesson.count({where:{rel_moduleId:{courseId:p.courseId}}});const rows=await tx.enrollment.findMany({where:{courseId:p.courseId},select:{userId:true,rel_userId:{select:{name:true}}},orderBy:{id:'asc'},...paging(q)});const counts=await tx.progress.groupBy({by:['userId'],where:{userId:{in:rows.map(r=>r.userId)},isCompleted:true,rel_lessonId:{rel_moduleId:{courseId:p.courseId}}},_count:{_all:true}});return rows.map(r=>{const completed=counts.find(c=>c.userId===r.userId)?._count._all??0;return {...r,total,completed,percentage:progressPercentage(completed,total)}});
},200);
