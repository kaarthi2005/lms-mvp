import { requireSessionCsrf,respond,errorResponse } from '@/lib/http';
import { requireSession } from '@/lib/guards';
import { revokeCurrentSession } from '@/lib/session';
import { audit } from '@/lib/audit';
export async function POST(request:Request){try{const user=await requireSession();await requireSessionCsrf(request);await revokeCurrentSession();await audit('LOGOUT',user.id);return respond(null);}catch(e){return errorResponse(e);}}
