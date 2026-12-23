import { route, empty, page, paging } from '@/server/core';
import { requireRole } from '@/lib/guards';
export const GET=route('GET',empty,page,async(tx,u,_p,_b,q)=>{
requireRole(u,['LEARNER']);return tx.quizAttempt.findMany({where:{rel_enrollmentId:{userId:u.id}},orderBy:{createdAt:'desc'},...paging(q)});
},200);
