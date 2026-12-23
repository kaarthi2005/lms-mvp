import { createHmac } from 'node:crypto';
import { db } from './db';
import { env } from './env';
import { AppError } from './errors';
// Proposed fixed-window control: verify concurrency and proxy deployment locally.
export async function limit(scope:string,identifier:string,max:number,windowMs:number){
 const window=Math.floor(Date.now()/windowMs);
 const key=createHmac('sha256',env.RATE_LIMIT_SECRET).update(JSON.stringify([scope,identifier,window])).digest('hex');
 const row=await db.rateLimit.upsert({where:{key},create:{key,count:1,expiresAt:new Date((window+1)*windowMs)},update:{count:{increment:1}},select:{count:true}});
 if(row.count>max)throw new AppError(429,'RATE_LIMITED','Try again later');
}
// Enable only behind a trusted ingress that overwrites x-lms-client-ip and blocks direct access.
export async function limitClient(request:Request,scope:string,max:number,windowMs:number){if(process.env.TRUST_PROXY_IP!=='true')return;const ip=request.headers.get('x-lms-client-ip');const {isIP}=await import('node:net');if(!ip||!isIP(ip))throw new AppError(400,'INVALID_CLIENT_ADDRESS','Invalid request');await limit(scope,ip,max,windowMs);}
