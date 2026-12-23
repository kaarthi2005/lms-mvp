import { db } from './db';
export type AuditEvent='LOGIN_FAILED'|'LOGIN_SUCCESS'|'REGISTER'|'LOGOUT'|'ROLE_CHANGED'|'COURSE_PUBLISHED'|'COURSE_ARCHIVED'|'QUIZ_SUBMITTED';
export async function audit(event:AuditEvent,actorId?:string,resourceId?:string) { await db.auditLog.create({data:{event,actorId,resourceId}}); }
