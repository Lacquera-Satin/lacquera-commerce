import {safeReturnTo}from './customer-auth.mjs';
const random=()=>[...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,'0')).join('');
export async function resolveGoogleAccount(db,payload,{returnTo='/account/'}={}){
 const email=String(payload.email||'').trim().toLowerCase(),sub=payload.sub;
 if(payload.email_verified!==true||typeof sub!=='string'||!sub||! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Invalid Google identity');
 const linked=await db.prepare('SELECT customer_id FROM customer_google_identities WHERE google_sub=?').bind(sub).first();
 let id=linked?.customer_id,created=false;const now=Date.now();
 if(!id){
  const existing=await db.prepare('SELECT id,email_verified_at FROM customer_accounts WHERE email=?').bind(email).first(),authoritative=email.endsWith('@gmail.com')||typeof payload.hd==='string'&&!!payload.hd;
  if(existing){
   if(!authoritative)throw Error('Google account conflict');
   id=existing.id;
   await db.batch([
    db.prepare('DELETE FROM customer_password_credentials WHERE customer_id=? AND EXISTS(SELECT 1 FROM customer_accounts WHERE id=? AND email_verified_at IS NULL)').bind(id,id),
    db.prepare('DELETE FROM customer_sessions WHERE customer_id=? AND EXISTS(SELECT 1 FROM customer_accounts WHERE id=? AND email_verified_at IS NULL)').bind(id,id),
    db.prepare('UPDATE customer_accounts SET password_hash=?,password_salt=?,email_verified_at=?,updated_at=? WHERE id=? AND email_verified_at IS NULL').bind(random(),random(),now,now,id),
    db.prepare('INSERT INTO customer_google_identities(google_sub,customer_id,created_at) VALUES(?,?,?)').bind(sub,id,now)
   ]);
  }else{
   id=crypto.randomUUID();await db.batch([
    db.prepare('INSERT INTO customer_accounts(id,email,name,password_hash,password_salt,password_iterations,email_verified_at,created_at,updated_at) VALUES(?,?,?,?,?,100000,?,?,?)').bind(id,email,typeof payload.name==='string'?payload.name.slice(0,80):'',random(),random(),authoritative?now:null,now,now),
    db.prepare('INSERT INTO customer_google_identities(google_sub,customer_id,created_at) VALUES(?,?,?)').bind(sub,id,now),
    db.prepare('INSERT INTO customer_welcome_intents(customer_id,return_to,created_at) VALUES(?,?,?)').bind(id,safeReturnTo(returnTo),now)
   ]);created=true;
  }
 }
 const account=await db.prepare('SELECT * FROM customer_accounts WHERE id=?').bind(id).first();if(!account)throw Error('Google account unavailable');return {account,created};
}
