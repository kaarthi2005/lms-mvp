const {chromium}=require('@playwright/test');
(async()=>{
 const browser=await chromium.launch();
 try {
 for(const [name,role] of [['admin','PLATFORM ADMIN'],['instructor','INSTRUCTOR'],['learner1','LEARNER'],['learner2','LEARNER'],['evaluator','EVALUATOR']]){
 const context=await browser.newContext();const page=await context.newPage();
 await page.goto('http://localhost:3000/login');
 await page.getByLabel('Email',{exact:true}).fill(name+'@demo.invalid');
 await page.getByLabel('Password',{exact:true}).fill(process.env.DEMO_PASSWORD);
 const response=page.waitForResponse(r=>r.url().endsWith('/api/auth/login'));
 await page.getByRole('button',{name:'Sign in',exact:true}).click();
 const login=await response;if(login.status()!==200)throw Error(name+' login '+login.status());
 await page.getByRole('heading',{name:new RegExp('^'+role+' dashboard','i')}).waitFor({timeout:60000});
 const cookie=(await context.cookies()).find(c=>c.name==='lms_session');
 if(!cookie?.httpOnly)throw Error('Missing HttpOnly session');
 if(name!=='admin'){const r=await context.request.get('http://localhost:3000/api/admin/users');if(r.status()!==403)throw Error('Admin boundary failed '+r.status())}
 console.log(name+' browser login, session and role access PASS');
 if(name==='learner1'){await page.goto('http://localhost:3000/login');await page.setViewportSize({width:390,height:844});await page.screenshot({path:'.local-tools/login-mobile.png'});const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);if(overflow)throw Error('Mobile overflow')}
 await context.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
