import { AppError } from './errors';
export type ScoringQuestion={id:string;marks:number;back_Option_questionId:readonly {id:string;isCorrect:boolean}[]};
export type Selection={questionId:string;optionId:string|null};
export function scoreAnswers(questions:readonly ScoringQuestion[],answers:readonly Selection[]){
 const selected=new Map(answers.map(a=>[a.questionId,a.optionId]));
 if(selected.size!==answers.length||answers.some(a=>!questions.some(q=>q.id===a.questionId&&(a.optionId===null||q.back_Option_questionId.some(o=>o.id===a.optionId)))))throw new AppError(422,'INVALID_ANSWER','Invalid answer selection');
 const rows=questions.map(q=>{const optionId=selected.get(q.id)??null;return {questionId:q.id,optionId,marksAwarded:q.back_Option_questionId.some(o=>o.id===optionId&&o.isCorrect)?q.marks:0};});
 return {rows,score:rows.reduce((n,r)=>n+r.marksAwarded,0)};
}
export function progressPercentage(completed:number,total:number):number {if(!Number.isSafeInteger(completed)||!Number.isSafeInteger(total)||completed<0||total<completed)throw new RangeError('Invalid progress counts');return total===0?0:100*completed/total;}
