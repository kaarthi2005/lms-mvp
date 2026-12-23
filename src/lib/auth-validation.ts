import { z } from 'zod';
const email=z.string().trim().email().max(255).transform(v=>v.toLowerCase());
const password=z.string().min(12).max(72).refine(v=>Buffer.byteLength(v)<=72);
export const registration=z.object({email,name:z.string().trim().min(2).max(100),password}).strict();
export const login=z.object({email,password:z.string().min(1).max(72).refine(v=>Buffer.byteLength(v)<=72)}).strict();
