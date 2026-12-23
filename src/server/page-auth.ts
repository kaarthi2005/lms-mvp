import { redirect, notFound } from 'next/navigation';
import { getCurrentSession } from '@/lib/session';
import { requireCourseReadAccess } from '@/lib/guards';
import { AppError } from '@/lib/errors';
import { z } from 'zod';
export async function actor(){const u=await getCurrentSession();if(!u)redirect('/login');return u;}
export async function courseActor(id:string){if(!z.string().uuid().safeParse(id).success)notFound();const u=await actor();try{return {u,course:await requireCourseReadAccess(u,id)};}catch(e){if(e instanceof AppError)notFound();throw e;}}
export function pageNumber(value:unknown){const n=Number(value??1);return Number.isSafeInteger(n)&&n>0&&n<=10000?n:1;}
