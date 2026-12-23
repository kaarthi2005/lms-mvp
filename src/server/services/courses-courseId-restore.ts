import { route, empty, conflict, write, event } from '@/server/core';
import { requireRole } from '@/lib/guards';
export const POST=route('POST',empty,empty,async(tx,u,p,_b,_q)=>{
requireRole(u,['PLATFORM_ADMIN']);const c=await write(tx,u,p.courseId);if(c.status!=='ARCHIVED')conflict();const result=await tx.course.update({where:{id:c.id},data:{status:'PUBLISHED'}});await event(tx,u,'COURSE_RESTORED',c.id);return result;
},200);
