import { cookies } from 'next/headers';
import { sessionCookieName } from './session';
import { verifyCsrf } from './csrf';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { AppError } from './errors';
import { env } from './env';
export function requireSameOrigin(request:Request) {
 if(request.headers.get('origin')!==env.APP_ORIGIN || request.headers.get('sec-fetch-site')==='cross-site') throw new AppError(403,'CSRF_REJECTED','Request origin rejected');
}
export async function readJson(request:Request):Promise<unknown> {
 if(request.headers.get('content-type')?.split(';')[0].trim()!=='application/json') throw new AppError(400,'INVALID_CONTENT_TYPE','JSON required');
 const reader=request.body?.getReader(); if(!reader) throw new AppError(400,'INVALID_JSON','JSON required');
 const chunks:Uint8Array[]=[]; let size=0;
 try { while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>16384){await reader.cancel();throw new AppError(400,'BODY_TOO_LARGE','Request too large');}chunks.push(value);} } finally {reader.releaseLock();}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;}catch{throw new AppError(400,'INVALID_JSON','Invalid JSON');}
}
export function respond(data:unknown,status=200){return NextResponse.json({success:true,data},{status,headers:{'Cache-Control':'no-store'}});}
export function errorResponse(error:unknown){
 let e=new AppError(500,'INTERNAL_ERROR','Unexpected server error');
 if(error instanceof AppError)e=error;
 else if(error instanceof ZodError)e=new AppError(422,'VALIDATION_ERROR','Invalid request fields');
 else if(error instanceof Prisma.PrismaClientKnownRequestError && error.code==='P2002')e=new AppError(409,'CONFLICT','Resource already exists');
 else console.error('Unhandled API error',error);
 return NextResponse.json({success:false,error:{code:e.code,message:e.message}},{status:e.status,headers:{'Cache-Control':'no-store'}});
}

// Proposed control: verify browser and proxy behavior before release.
export async function requireSessionCsrf(request:Request){requireSameOrigin(request);const token=(await cookies()).get(sessionCookieName)?.value;if(!token||!verifyCsrf(token,env.CSRF_SECRET,request.headers.get("x-csrf-token")))throw new AppError(403,"CSRF_REJECTED","CSRF token rejected");}
