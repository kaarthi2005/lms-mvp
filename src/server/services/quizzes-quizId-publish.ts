import { requireQuizEditable } from '@/lib/guards';
import { route, empty, missing, conflict, write } from '@/server/core';
export const POST=route('POST',empty,empty,async(tx,u,p,_b,_q)=>{
const quiz=await tx.quiz.findUnique({where:{id:p.quizId}});if(!quiz)return missing();const c=await write(tx,u,quiz.courseId);if(c.status==='ARCHIVED')conflict();await requireQuizEditable(quiz.id,tx);const qs=await tx.question.findMany({where:{quizId:quiz.id},include:{back_Option_questionId:true}});if(!qs.length||qs.length>100||qs.some(x=>x.back_Option_questionId.length<2||x.back_Option_questionId.filter(o=>o.isCorrect).length!==1))conflict();return tx.quiz.update({where:{id:quiz.id},data:{isPublished:true,publishedAt:new Date()}});
},200);
