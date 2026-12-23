const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const db = new PrismaClient();
(async () => {
 for (const name of ['admin','instructor','learner1','learner2','evaluator']) {
  const user = await db.user.findUnique({where:{email:name+'@demo.invalid'}});
  console.log(name, {exists:!!user,active:user?.isActive,passwordMatches:user?await bcrypt.compare(process.env.DEMO_PASSWORD,user.passwordHash):false});
 }
})().finally(()=>db.$disconnect());
