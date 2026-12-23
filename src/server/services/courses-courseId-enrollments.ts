import { route, empty, page, read, paging } from '@/server/core';
import { requireRole } from '@/lib/guards';
export const GET=route('GET',empty,page,async(tx,u,p,_b,q)=>{
requireRole(u,['PLATFORM_ADMIN','INSTRUCTOR','EVALUATOR']);await read(tx,u,p.courseId);return tx.enrollment.findMany({where:{courseId:p.courseId},select:{id:true,createdAt:true,rel_userId:{select:{id:true,name:true}}},orderBy:{id:'asc'},...paging(q)});
},200);
