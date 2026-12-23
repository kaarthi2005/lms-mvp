import { requireQuizEditable } from '@/lib/guards';
import { z } from 'zod';
import { route, title, empty, missing, conflict, denied, write, read } from '@/server/core';
export const GET=route('GET',empty,empty,async(tx,u,p,_b,_q)=>{
const quiz=await tx.quiz.findUnique({where:{id:p.quizId}});if(!quiz)return missing();await read(tx,u,quiz.courseId);if(u.role==='LEARNER'&&!quiz.isPublished)denied();return tx.quiz.findUnique({where:{id:quiz.id},select:{id:true,title:true,version:true,isPublished:true,back_Question_quizId:{orderBy:{position:'asc'},select:{id:true,text:true,marks:true,position:true,back_Option_questionId:{orderBy:{position:'asc'},select:{id:true,text:true,position:true}}}}}});
},200);
export const PATCH=route('PATCH',z.object({title}).strict(),empty,async(tx,u,p,b,_q)=>{
const quiz=await tx.quiz.findUnique({where:{id:p.quizId}});if(!quiz)return missing();const c=await write(tx,u,quiz.courseId);if(c.status==='ARCHIVED')conflict();await requireQuizEditable(quiz.id,tx);return tx.quiz.update({where:{id:quiz.id},data:b});
},200);
