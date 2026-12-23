import { cookies } from 'next/headers';
import { requireSession } from '@/lib/guards';
import { sessionCookieName } from '@/lib/session';
import { csrfToken } from '@/lib/csrf';
import { env } from '@/lib/env';
import { respond,errorResponse } from '@/lib/http';
import { AppError } from '@/lib/errors';
export async function GET(){try{await requireSession();const token=(await cookies()).get(sessionCookieName)?.value;if(!token)throw new AppError(401,'UNAUTHENTICATED','Authentication required');return respond(csrfToken(token,env.CSRF_SECRET));}catch(e){return errorResponse(e);}}
