import { requireQuizEditable } from '@/lib/guards';
import { z } from 'zod';
import { route, position, empty, missing, conflict, write } from '@/server/core';
export const POST=route('POST',z.object({text:z.string().min(1).max(2000),marks:z.number().int().min(1).max(1000),position,options:z.array(z.object({text:z.string().min(1).max(1000),isCorrect:z.boolean()}).strict()).min(2).max(10).refine(a=>a.filter(o=>o.isCorrect).length===1)}).strict(),empty,async(tx,u,p,b,_q)=>{
const quiz=await tx.quiz.findUnique({where:{id:p.quizId}});if(!quiz)return missing();const c=await write(tx,u,quiz.courseId);if(c.status==='ARCHIVED')conflict();await requireQuizEditable(quiz.id,tx);const {options,...fields}=b;return tx.question.create({data:{...fields,quizId:quiz.id,back_Option_questionId:{create:options.map((o,i)=>({...o,position:i+1}))}}});
},201);
