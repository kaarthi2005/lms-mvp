import { requireQuizEditable } from '@/lib/guards';
import { z } from 'zod';
import { route, position, empty, missing, conflict, write } from '@/server/core';
export const PATCH=route('PATCH',z.object({text:z.string().min(1).max(2000),marks:z.number().int().min(1).max(1000),position,options:z.array(z.object({text:z.string().min(1).max(1000),isCorrect:z.boolean()}).strict()).min(2).max(10).refine(a=>a.filter(o=>o.isCorrect).length===1)}).strict(),empty,async(tx,u,p,b,_q)=>{
const question=await tx.question.findUnique({where:{id:p.questionId},include:{rel_quizId:true}});if(!question)return missing();const c=await write(tx,u,question.rel_quizId.courseId);if(c.status==='ARCHIVED')conflict();await requireQuizEditable(question.rel_quizId.id,tx);const {options,...fields}=b;await tx.option.deleteMany({where:{questionId:question.id}});return tx.question.update({where:{id:question.id},data:{...fields,back_Option_questionId:{create:options.map((o,i)=>({...o,position:i+1}))}}});
},200);
export const DELETE=route('DELETE',empty,empty,async(tx,u,p,_b,_q)=>{
const question=await tx.question.findUnique({where:{id:p.questionId},include:{rel_quizId:true}});if(!question)return missing();const c=await write(tx,u,question.rel_quizId.courseId);if(c.status==='ARCHIVED')conflict();await requireQuizEditable(question.rel_quizId.id,tx);await tx.option.deleteMany({where:{questionId:question.id}});return tx.question.delete({where:{id:question.id}});
},200);
