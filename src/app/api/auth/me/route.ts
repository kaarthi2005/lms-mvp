import { requireSession } from '@/lib/guards';
import { respond,errorResponse } from '@/lib/http';
export async function GET(){try{const {id,email,name,role}=await requireSession();return respond({id,email,name,role});}catch(e){return errorResponse(e);}}
