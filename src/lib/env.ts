import { z } from 'zod';
export const env = z.object({ DATABASE_URL: z.string().url(), APP_ORIGIN: z.string().url().refine(v => new URL(v).origin === v), CSRF_SECRET: z.string().min(32), RATE_LIMIT_SECRET: z.string().min(32), NODE_ENV: z.enum(['development','test','production']).default('development') }).parse(process.env);
if (env.NODE_ENV === 'production' && !env.APP_ORIGIN.startsWith('https://')) throw new Error('HTTPS required');
