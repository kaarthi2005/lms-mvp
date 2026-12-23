import { z } from 'zod';
import { route, empty, missing, read, conflict, event } from '@/server/core';
import { requireRole } from '@/lib/guards';
export const GET=route('GET',empty,empty,async(tx,u,p)=>{
 requireRole(u,['PLATFORM_ADMIN','INSTRUCTOR','EVALUATOR']);
 const a=await tx.quizAttempt.findUnique({where:{id:p.attemptId},select:{rel_enrollmentId:{select:{courseId:true}}}});
 if(!a)return missing(); await read(tx,u,a.rel_enrollmentId.courseId);
 return tx.evaluatorReview.findMany({where:{attemptId:p.attemptId},select:{id:true,note:true,updatedAt:true,evaluator:{select:{name:true}}},orderBy:{updatedAt:'desc'},take:100});
});
export const PUT=route('PUT',z.object({note:z.string().trim().min(1).max(2000)}).strict(),empty,async(tx,u,p,b)=>{
 requireRole(u,['EVALUATOR']);
 const a=await tx.quizAttempt.findUnique({where:{id:p.attemptId},select:{submittedAt:true,rel_enrollmentId:{select:{courseId:true}}}});
 if(!a)return missing(); await read(tx,u,a.rel_enrollmentId.courseId); if(!a.submittedAt)conflict();
 const review=await tx.evaluatorReview.upsert({where:{evaluatorId_attemptId:{evaluatorId:u.id,attemptId:p.attemptId}},create:{evaluatorId:u.id,attemptId:p.attemptId,note:b.note},update:{note:b.note},select:{id:true,note:true,updatedAt:true}});
 await event(tx,u,'EVALUATOR_REVIEW_SAVED',review.id); return review;
});
