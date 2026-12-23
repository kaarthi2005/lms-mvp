import { db } from '@/lib/db';
import { registration } from '@/lib/auth-validation';
import { hashPassword } from '@/lib/password';
import { requireSameOrigin,readJson,respond,errorResponse } from '@/lib/http';
import { limit,limitClient } from '@/lib/rate-limit';
export async function POST(request:Request){try{
 requireSameOrigin(request);await limitClient(request,'register-ip',5,3600000);await limit('register-global','global',100,3600000);
 const input=registration.parse(await readJson(request));await limit('register-email',input.email,5,3600000);
 const passwordHash=await hashPassword(input.password);
 const user=await db.$transaction(async tx=>{const role=await tx.role.findUniqueOrThrow({where:{name:'LEARNER'}});const u=await tx.user.create({data:{email:input.email,name:input.name,passwordHash,roleId:role.id},select:{id:true,email:true,name:true}});await tx.auditLog.create({data:{event:'REGISTER',actorId:u.id}});return u;});
 return respond({...user,role:'LEARNER'},201);
}catch(e){return errorResponse(e);}}
