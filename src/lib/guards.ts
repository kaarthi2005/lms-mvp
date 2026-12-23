import { RoleName, Prisma } from '@prisma/client';
import { z } from 'zod';
import { db } from './db';
import { AppError } from './errors';
import { getCurrentSession } from './session';
export type Actor=NonNullable<Awaited<ReturnType<typeof getCurrentSession>>>;
export async function requireSession():Promise<Actor>{const user=await getCurrentSession();if(!user)throw new AppError(401,'UNAUTHENTICATED','Authentication required');return user;}
export function requireRole(user:Actor,allowedRoles:readonly RoleName[]){if(!allowedRoles.includes(user.role))throw new AppError(403,'FORBIDDEN','Access denied');}
const uuid=(id:string)=>z.string().uuid().parse(id);
const denied=()=>new AppError(403,'FORBIDDEN','Access denied');
export async function requireCourseWriteAccess(user:Actor,courseId:string, client:Pick<Prisma.TransactionClient,'course'>=db){
 requireRole(user,['PLATFORM_ADMIN','INSTRUCTOR']);
 const course=await client.course.findFirst({where:{id:uuid(courseId),...(user.role==='INSTRUCTOR'?{instructorId:user.id}:{})}});if(!course)throw denied();return course;
}
export async function requireCourseReadAccess(user:Actor,courseId:string, client:Pick<Prisma.TransactionClient,'course'>=db){
 // Archived courses remain readable to authorized staff and existing learners; never grants mutation rights.
 const scope=user.role==='PLATFORM_ADMIN'?{}:user.role==='INSTRUCTOR'?{instructorId:user.id}:user.role==='EVALUATOR'?{back_EvaluatorAssignment_courseId:{some:{evaluatorId:user.id}}}:{status:{in:['PUBLISHED','ARCHIVED'] as ('PUBLISHED'|'ARCHIVED')[]},back_Enrollment_courseId:{some:{userId:user.id}}};
 const course=await client.course.findFirst({where:{id:uuid(courseId),...scope}});if(!course)throw denied();return course;
}
// Must be composed with course write authorization; DB triggers are the final race-safe barrier.
export async function requireQuizEditable(quizId:string, client:Pick<Prisma.TransactionClient,'quiz'>=db){const quiz=await client.quiz.findUnique({where:{id:uuid(quizId)},select:{id:true,courseId:true,isPublished:true,publishedAt:true}});if(!quiz)throw new AppError(404,'NOT_FOUND','Quiz not found');if(quiz.isPublished||quiz.publishedAt)throw new AppError(409,'ASSESSMENT_IMMUTABLE','Published assessment cannot be edited');return quiz;}
