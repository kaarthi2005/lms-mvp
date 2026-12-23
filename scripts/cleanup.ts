import {db} from '../src/lib/db';
async function main(){const now=new Date();await db.rateLimit.deleteMany({where:{expiresAt:{lt:now}}});await db.session.deleteMany({where:{OR:[{expiresAt:{lt:now}},{revokedAt:{lt:new Date(+now-86400000)}}]}});}
main().catch(()=>{console.error('Cleanup failed');process.exitCode=1;}).finally(()=>db.$disconnect());
