import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { db } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { requireSession, requireRole, requireCourseReadAccess, requireCourseWriteAccess, type Actor } from '@/lib/guards';
import { requireSessionCsrf, readJson, respond, errorResponse } from '@/lib/http';
import { limit } from '@/lib/rate-limit';
import { createRepository, type LmsRepository } from '@/server/repositories';
export const id = z.string().uuid();
export const title = z.string().trim().min(1).max(200);
export const position = z.number().int().min(1).max(100000);
export const empty = z.object({}).strict();
export const page = z.object({page:z.coerce.number().int().min(1).max(10000).default(1),limit:z.coerce.number().int().min(1).max(100).default(20)}).strict();
export const paging = (q:z.infer<typeof page>)=>({skip:(q.page-1)*q.limit,take:q.limit});
export type Tx=LmsRepository;
export const fail=(status:number,code:string,message:string):never=>{throw new AppError(status,code,message)};
export const missing=()=>fail(404,'NOT_FOUND','Resource not found');
export const conflict=()=>fail(409,'STATE_CONFLICT','Operation not permitted in current state');
export const denied=()=>fail(403,'FORBIDDEN','Access denied');
export function draft(c:{status:string}){if(c.status!=='DRAFT')conflict();}
export function active(c:{status:string}){if(c.status!=='PUBLISHED')conflict();}
export async function write(tx:Tx,u:Actor,cid:string){return requireCourseWriteAccess(u,cid,tx);}
export async function read(tx:Tx,u:Actor,cid:string){return requireCourseReadAccess(u,cid,tx);}
export async function enrollment(tx:Tx,u:Actor,cid:string){requireRole(u,['LEARNER']);const c=await read(tx,u,cid);active(c);return (await tx.enrollment.findUnique({where:{userId_courseId:{userId:u.id,courseId:cid}}}))??denied();}
export async function event(tx:Tx,u:Actor,event:string,resourceId:string){await tx.auditLog.create({data:{actorId:u.id,event,resourceId}});}
export async function transaction<T>(fn:(tx:Prisma.TransactionClient)=>Promise<T>,retries=2):Promise<T>{try{return await db.$transaction(fn,{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});}catch(e){if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2034'){if(retries>0)return transaction(fn,retries-1);fail(409,'RETRY_TRANSACTION','Concurrent change; retry request');}throw e;}}
export function route<S extends z.ZodTypeAny,Q extends z.ZodTypeAny>(method:string,schema:S,query:Q,handler:(tx:Tx,u:Actor,p:Record<string,string>,body:z.infer<S>,q:z.infer<Q>)=>Promise<unknown>,status=200){return async(req:Request,ctx:{params:Promise<Record<string,string>>})=>{try{const u=await requireSession();if(method!=='GET')await requireSessionCsrf(req);const p=await ctx.params??{};for(const value of Object.values(p))id.parse(value);const body=schema.parse(method==='GET'||method==='DELETE'?{}:await readJson(req));const q=query.parse(Object.fromEntries(new URL(req.url).searchParams));if(method==='POST'&&new URL(req.url).pathname.endsWith('/submit'))await limit('quiz-submit',u.id,10,60000);return respond(await transaction(async tx=>{const session=await tx.session.findFirst({where:{id:u.sessionId,userId:u.id,revokedAt:null,expiresAt:{gt:new Date()},lastSeenAt:{gt:new Date(Date.now()-1800000)}},select:{id:true}});if(!session)fail(401,"UNAUTHENTICATED","Authentication required");const current=await tx.user.findFirst({where:{id:u.id,isActive:true,rel_roleId:{name:u.role}},select:{id:true}});if(!current)denied();return handler(createRepository(tx),u,p,body,q);}),status);}catch(e){return errorResponse(e);}};}
