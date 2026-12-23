import '@fontsource-variable/inter';
import './globals.css';
import type { ReactNode } from 'react';
import { getCurrentSession } from '@/lib/session';
import Shell from '@/components/shell';
export const dynamic='force-dynamic';
export const metadata={title:'Learning Studio'};
export default async function Layout({children}:{children:ReactNode}){
 const u=await getCurrentSession();
 return <html lang="en"><body><Shell user={u?{name:u.name,role:u.role,email:u.email}:null}>{children}</Shell></body></html>
}
