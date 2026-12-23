import { route, empty, read } from '@/server/core';
export const GET=route('GET',empty,empty,async(tx,u,p)=>{await read(tx,u,p.courseId);return tx.quiz.findMany({where:{courseId:p.courseId,...(u.role==='LEARNER'?{isPublished:true,NOT:{back_Quiz_previousId:{is:{isPublished:true}}}}:{})},select:{id:true,title:true,version:true,isPublished:true},orderBy:{id:'asc'}});});
