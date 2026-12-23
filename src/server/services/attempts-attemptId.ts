import { route, empty, missing, denied, read } from '@/server/core';
export const GET=route('GET',empty,empty,async(tx,u,p,_b,_q)=>{
const a=await tx.quizAttempt.findUnique({where:{id:p.attemptId},include:{rel_enrollmentId:true}});if(!a)return missing();await read(tx,u,a.rel_enrollmentId.courseId);if(u.role==='LEARNER'&&a.rel_enrollmentId.userId!==u.id)denied();return {id:a.id,quizId:a.quizId,attemptNumber:a.attemptNumber,score:a.score,maximumMarks:a.maximumMarks,submittedAt:a.submittedAt,answers:a.submittedAt?await tx.answer.findMany({where:{attemptId:a.id},select:{questionId:true,optionId:true,marksAwarded:true}}):[]};
},200);
