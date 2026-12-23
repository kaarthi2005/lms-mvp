import { scoreAnswers } from '@/lib/assessment';
import { z } from 'zod';
import { route, id, empty, missing, conflict, denied, read, enrollment, event } from '@/server/core';
import { requireRole } from '@/lib/guards';
export const POST=route('POST',z.object({answers:z.array(z.object({questionId:id,optionId:id.nullable()}).strict()).max(100)}).strict(),empty,async(tx,u,p,b,_q)=>{
const a=await tx.quizAttempt.findUnique({where:{id:p.attemptId},include:{rel_enrollmentId:true}});if(!a)return missing();await read(tx,u,a.rel_enrollmentId.courseId);if(u.role==='LEARNER'&&a.rel_enrollmentId.userId!==u.id)denied();requireRole(u,['LEARNER']);await enrollment(tx,u,a.rel_enrollmentId.courseId);if(a.submittedAt)conflict();const qs=await tx.question.findMany({where:{quizId:a.quizId},include:{back_Option_questionId:true}});const scored=scoreAnswers(qs,b.answers);const rows=scored.rows.map(r=>({...r,attemptId:a.id}));const score=scored.score;const updated=await tx.quizAttempt.updateMany({where:{id:a.id,submittedAt:null},data:{score,submittedAt:new Date()}});if(!updated.count)conflict();await tx.answer.createMany({data:rows});await event(tx,u,'QUIZ_SUBMITTED',a.id);return {id:a.id,score,maximumMarks:a.maximumMarks,percentage:100*score/a.maximumMarks};
},200);
