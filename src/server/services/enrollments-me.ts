import { route, empty, page, paging } from '@/server/core';
import { requireRole } from '@/lib/guards';
export const GET=route('GET',empty,page,async(tx,u,_p,_b,q)=>{
requireRole(u,['LEARNER']);return tx.enrollment.findMany({where:{userId:u.id},include:{rel_courseId:true},orderBy:{id:'asc'},...paging(q)});
},200);
