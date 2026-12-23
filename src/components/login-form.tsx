'use client';
import { useState, type FormEvent } from 'react';

import { request } from './forms';
export function LoginForm(){
 const [visible,setVisible]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setError('');const f=new FormData(e.currentTarget);try{await request('/api/auth/login','POST',{email:String(f.get('email')).trim(),password:String(f.get('password'))});window.location.replace('/dashboard')}catch(e){setError(e instanceof Error?e.message:'Unable to sign in');setBusy(false)}}
 return <form className="login-form" onSubmit={submit}><label>Email<input name="email" type="email" autoComplete="username" placeholder="you@company.com" required/></label><div><label htmlFor="login-password">Password</label><div className="password-field"><input id="login-password" name="password" type={visible?'text':'password'} autoComplete="current-password" required/><button type="button" aria-label={visible?'Hide password':'Show password'} aria-pressed={visible} onClick={()=>setVisible(!visible)}>{visible?'Hide':'Show'}</button></div></div>{error&&<p role="alert" className="error">{error}</p>}<button disabled={busy}>{busy?'Signing in…':'Sign in'}</button></form>
}
