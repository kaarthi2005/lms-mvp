import { route, empty, missing, active } from '@/server/core';
import { requireRole } from '@/lib/guards';
export const POST=route('POST',empty,empty,async(tx,u,p,_b,_q)=>{
requireRole(u,['LEARNER']);const c=await tx.course.findUnique({where:{id:p.courseId}});if(!c)return missing();active(c);return tx.enrollment.create({data:{userId:u.id,courseId:c.id}});
},201);
