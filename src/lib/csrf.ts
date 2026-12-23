import { createHmac, timingSafeEqual } from 'node:crypto';
export function csrfToken(sessionToken:string,secret:string):string{return createHmac('sha256',secret).update('lms-csrf-v1:'+sessionToken).digest('hex');}
export function verifyCsrf(sessionToken:string,secret:string,provided:string|null):boolean{return !!provided&&/^[a-f0-9]{64}$/.test(provided)&&timingSafeEqual(Buffer.from(provided,'hex'),Buffer.from(csrfToken(sessionToken,secret),'hex'));}
