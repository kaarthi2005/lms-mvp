import { route, empty, conflict, draft, write, event } from '@/server/core';
export const POST=route('POST',empty,empty,async(tx,u,p,_b,_q)=>{
const c=await write(tx,u,p.courseId);draft(c);if(!await tx.lesson.count({where:{rel_moduleId:{courseId:c.id}}})||!await tx.quiz.count({where:{courseId:c.id,isPublished:true}}))conflict();const result=await tx.course.update({where:{id:c.id},data:{status:'PUBLISHED'}});await event(tx,u,'COURSE_PUBLISHED',c.id);return result;
},200);
