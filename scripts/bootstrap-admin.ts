import { db } from '../src/lib/db';
import { hashPassword } from '../src/lib/password';
import { z } from 'zod';
async function main() {
  const email=z.string().email().transform(v=>v.toLowerCase()).parse(process.env.BOOTSTRAP_ADMIN_EMAIL);
  const password=z.string().min(12).refine(v=>Buffer.byteLength(v)<=72).parse(process.env.BOOTSTRAP_ADMIN_PASSWORD);
  const hash=await hashPassword(password);
  await db.$transaction(async tx=>{
    if(await tx.user.count({where:{rel_roleId:{name:'PLATFORM_ADMIN'}}})) throw new Error('Admin already exists');
    const role=await tx.role.findUniqueOrThrow({where:{name:'PLATFORM_ADMIN'}});
    await tx.user.create({data:{email,name:'Platform administrator',passwordHash:hash,roleId:role.id}});
  },{isolationLevel:'Serializable'});
}
main().catch(()=>{console.error('Admin bootstrap failed');process.exitCode=1;}).finally(()=>db.$disconnect());
