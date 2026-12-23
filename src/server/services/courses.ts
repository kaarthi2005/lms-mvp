import { db } from '@/lib/db';
import { respond,errorResponse } from '@/lib/http';
import { z } from 'zod';
import { route, title, empty, page, paging } from '@/server/core';
import { requireRole } from '@/lib/guards';
export async function GET(req:Request){try{const q=page.parse(Object.fromEntries(new URL(req.url).searchParams));return respond(await db.course.findMany({where:{status:'PUBLISHED'},select:{id:true,title:true,description:true},orderBy:{id:'asc'},...paging(q)}));}catch(e){return errorResponse(e);}}
export const POST=route('POST',z.object({title,description:z.string().min(1).max(8000)}).strict(),empty,async(tx,u,_p,b,_q)=>{
requireRole(u,['INSTRUCTOR']);return tx.course.create({data:{...b,instructorId:u.id}});
},201);
