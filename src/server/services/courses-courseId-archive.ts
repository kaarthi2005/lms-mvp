import { route, empty, active, write, event } from '@/server/core';
export const POST=route('POST',empty,empty,async(tx,u,p,_b,_q)=>{
const c=await write(tx,u,p.courseId);active(c);const result=await tx.course.update({where:{id:c.id},data:{status:'ARCHIVED'}});await event(tx,u,'COURSE_ARCHIVED',c.id);return result;
},200);
