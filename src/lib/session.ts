import { randomBytes, createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import { db } from './db';
import { env } from './env';
export const sessionCookieName=env.NODE_ENV==='production'?'__Host-lms_session':'lms_session';
const hash=(token:string)=>createHash('sha256').update(token).digest('hex');
const options={httpOnly:true,secure:env.NODE_ENV==='production',sameSite:'lax' as const,path:'/'};
export async function createSession(userId:string) {
 const token=randomBytes(32).toString('hex'); const expiresAt=new Date(Date.now()+8*3600000);
 await db.session.create({data:{userId,tokenHash:hash(token),expiresAt}});
 (await cookies()).set(sessionCookieName,token,{...options,expires:expiresAt});
}
export async function getCurrentSession() {
 const token=(await cookies()).get(sessionCookieName)?.value;
 if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
 const now=new Date();
 const session=await db.session.findFirst({where:{tokenHash:hash(token),revokedAt:null,expiresAt:{gt:now},lastSeenAt:{gt:new Date(+now-1800000)},rel_userId:{isActive:true}},select:{id:true,rel_userId:{select:{id:true,email:true,name:true,rel_roleId:{select:{name:true}}}}}});
 if (!session) return null;
 const updated=await db.session.updateMany({where:{id:session.id,revokedAt:null,expiresAt:{gt:now},lastSeenAt:{gt:new Date(+now-1800000)},rel_userId:{isActive:true}},data:{lastSeenAt:now}});
 if (!updated.count) return null;
 const u=session.rel_userId; return {id:u.id,email:u.email,name:u.name,role:u.rel_roleId.name,sessionId:session.id};
}
export async function revokeCurrentSession() {
 const jar=await cookies(); const token=jar.get(sessionCookieName)?.value;
 if(token) await db.session.updateMany({where:{tokenHash:hash(token),revokedAt:null},data:{revokedAt:new Date()}});
 jar.set(sessionCookieName,'',{...options,maxAge:0});
}
export async function revokeAllUserSessions(userId:string) { await db.session.updateMany({where:{userId,revokedAt:null},data:{revokedAt:new Date()}}); }
