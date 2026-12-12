import {passwords as realPasswords,checkPassword}from './passwords.mjs';
const DAY=86400000,SESSION=30*DAY,headers={'Cache-Control':'no-store, private','Vary':'Cookie','Referrer-Policy':'no-referrer'};
const response=(data,status=200,extra={})=>Response.json(data,{status,headers:{...headers,...extra}});
const failure=(status,message)=>Object.assign(Error(message),{status});
const random=()=>[...crypto.getRandomValues(new Uint8Array(32))].map(n=>n.toString(16).padStart(2,'0')).join('');
export async function tokenHash(value){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))].map(n=>n.toString(16).padStart(2,'0')).join('');}
const accountVersion=a=>tokenHash(a.password_hash+':'+a.password_salt);
const authCookie=token=>'lacquera_customer='+token+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+SESSION/1000;
const publicAccount=a=>({id:a.id,email:a.email,name:a.name||'',verified:a.email_verified_at!==null&&a.email_verified_at!==undefined});
const selectAccount='SELECT a.*,c.password_hash credential_hash,c.version credential_version FROM customer_accounts a LEFT JOIN customer_password_credentials c ON c.customer_id=a.id';
const getAccount=(db,id)=>db.prepare(selectAccount+' WHERE a.id=?').bind(id).first();
const byEmail=(db,email)=>db.prepare(selectAccount+' WHERE a.email=?').bind(email).first();
function emailValue(value){const email=String(value||'').trim().toLowerCase();if(email.length>254||! /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email))throw failure(400,'Please enter a valid email address.');return email;}
export function safeReturnTo(value){
 try{if(typeof value!=='string'||value.length>2000||!value.startsWith('/')||value.startsWith('//')||/[\r\n\\]/.test(value))return '/account/';const url=new URL(value,'https://lacqueras.com');if(url.origin!=='https://lacqueras.com'||url.pathname.startsWith('//')||/^\/(?:api|admin)(?:\/|$)/.test(url.pathname)||url.pathname.startsWith('/account/login'))return '/account/';return url.pathname+url.search+url.hash;}catch{return '/account/';}
}
export async function accountSession(request,db){
 const token=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('lacquera_customer='))?.slice('lacquera_customer='.length);
 if(!token||!/^[a-f0-9]{64}$/.test(token))return null;
 const a=await db.prepare('SELECT a.id,a.email,a.name,a.email_verified_at FROM customer_sessions s JOIN customer_accounts a ON a.id=s.customer_id WHERE s.token_hash=? AND s.expires_at>?').bind(await tokenHash(token),Date.now()).first();return a?publicAccount(a):null;
}
async function sessionInsert(db,a,token,now,extra=''){
 const credential=a.credential_hash?' AND EXISTS(SELECT 1 FROM customer_password_credentials WHERE customer_id=a.id AND password_hash=? AND version=?)':'';
 const values=[await tokenHash(token),now,now+SESSION,a.id,a.password_hash,a.password_salt,...(a.credential_hash?[a.credential_hash,a.credential_version]:[])];
 return db.prepare('INSERT INTO customer_sessions(token_hash,customer_id,created_at,expires_at) SELECT ?,a.id,?,? FROM customer_accounts a WHERE a.id=? AND a.password_hash=? AND a.password_salt=?'+credential+extra).bind(...values);
}
export async function startSession(request,db,a,{now=Date.now(),returnTo='/account/'}={}){
 const token=random(),insert=await sessionInsert(db,a,token,now);const results=await db.batch([db.prepare('DELETE FROM customer_sessions WHERE expires_at<=?').bind(now),insert]);if(results[1].meta.changes!==1)throw failure(401,'The email or password is incorrect.');
 return response({ok:true,signedIn:true,...publicAccount(a),returnTo:safeReturnTo(returnTo)},200,{'Set-Cookie':authCookie(token)});
}
async function sendLimit(db,key,now,maximum=5,window=3600000,message='Too many emails requested. Please try again in an hour.'){
 const row=await db.prepare('INSERT INTO customer_auth_send_limits(key,count,reset_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at<=? THEN 1 ELSE count+1 END,reset_at=CASE WHEN reset_at<=? THEN excluded.reset_at ELSE reset_at END RETURNING count').bind(key,now+window,now,now).first();if(!row||row.count>maximum)throw failure(429,message);
}
async function mailLimits(request,db,email,now){await sendLimit(db,'email:'+await tokenHash(email),now);await sendLimit(db,'ip:'+await tokenHash(request.headers.get('cf-connecting-ip')||'local'),now);}
async function mint(db,a,kind,returnTo,now){
 const token=random(),hash=await tokenHash(token);await db.batch([db.prepare('UPDATE customer_auth_tokens_v2 SET used_at=? WHERE customer_id=? AND kind=? AND used_at IS NULL').bind(now,a.id,kind),db.prepare('INSERT INTO customer_auth_tokens_v2(token_hash,customer_id,kind,credential_version,return_to,created_at,expires_at) VALUES(?,?,?,?,?,?,?)').bind(hash,a.id,kind,await accountVersion(a),safeReturnTo(returnTo),now,now+(kind==='confirm'?DAY:900000))]);return token;
}
async function notify(deps,env,mail){try{if(!deps.notify)throw Error('Account email delivery unavailable');const result=await deps.notify(env,mail);return result?.sent!==false;}catch{return false;}}
async function sendAccountMail(request,env,a,kind,returnTo,deps,now){const token=await mint(env.DB,a,kind==='welcome'?'confirm':kind,returnTo,now);const sent=await notify(deps,env,{kind,account:publicAccount(a),token,returnTo:safeReturnTo(returnTo)});return {token,sent};}
export async function welcomeNewAccount(request,env,a,deps={},returnTo='/account/'){
 return reconcileWelcome(request,env,a.id,deps);
}
export async function reconcileWelcome(request,env,id,deps={}){
 const db=env.DB,now=Date.now(),intent=await db.prepare('SELECT * FROM customer_welcome_intents WHERE customer_id=?').bind(id).first();if(!intent)return {sent:false,missing:true};
 const event=await db.prepare('SELECT status FROM customer_lifecycle_outbox WHERE event_key=?').bind('welcome:'+id).first();if(event)return deps.retry?deps.retry(env,'welcome:'+id):{sent:event.status==='sent',queued:true};
 const lease=crypto.randomUUID(),claimed=await db.prepare('UPDATE customer_welcome_intents SET lease_id=?,lease_until=? WHERE customer_id=? AND (lease_until IS NULL OR lease_until<=?) RETURNING customer_id').bind(lease,now+60000,id,now).first();if(!claimed)return {sent:false,pending:true};
 try{const a=await getAccount(db,id);if(!a)return {sent:false,missing:true};if(a.email_verified_at)return {sent:await notify(deps,env,{kind:'welcome',account:publicAccount(a),returnTo:intent.return_to})};return await sendAccountMail(request,env,a,'welcome',intent.return_to,deps,now);}
 finally{await db.prepare('UPDATE customer_welcome_intents SET lease_id=NULL,lease_until=NULL WHERE customer_id=? AND lease_id=?').bind(id,lease).run();}
}
async function tokenAccount(db,token,kind,now){
 if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))throw failure(400,'This link is invalid, expired or already used. Please request a new link.');
 const hash=await tokenHash(token),record=await db.prepare('SELECT * FROM customer_auth_tokens_v2 WHERE token_hash=? AND kind=? AND used_at IS NULL AND expires_at>?').bind(hash,kind,now).first();if(!record)throw failure(400,'This link is invalid, expired or already used. Please request a new link.');const a=await getAccount(db,record.customer_id);if(!a||record.credential_version!==await accountVersion(a))throw failure(400,'This link is invalid, expired or already used. Please request a new link.');return {a,record,hash};
}
async function consumeProof(request,env,input,kind,now){
 const db=env.DB,{a,record,hash}=await tokenAccount(db,input.token,kind,now),token=random();
 const claim=db.prepare('UPDATE customer_auth_tokens_v2 SET used_at=? WHERE token_hash=? AND kind=? AND used_at IS NULL AND expires_at>? AND credential_version=? AND EXISTS(SELECT 1 FROM customer_accounts WHERE id=? AND password_hash=? AND password_salt=?)').bind(now,hash,kind,now,record.credential_version,a.id,a.password_hash,a.password_salt);
 const verify=db.prepare('UPDATE customer_accounts SET email_verified_at=COALESCE(email_verified_at,?),updated_at=? WHERE id=? AND changes()=1 AND EXISTS(SELECT 1 FROM customer_auth_tokens_v2 WHERE token_hash=? AND used_at=?)'+(kind==='magic'?' AND email_verified_at IS NOT NULL':'')).bind(now,now,a.id,hash,now);
 const insert=await sessionInsert(db,a,token,now,' AND changes()=1');const result=await db.batch([claim,verify,insert]);if(result[0].meta.changes!==1||result[2].meta.changes!==1)throw failure(400,'This link is invalid, expired or already used. Please request a new link.');
 return response({ok:true,signedIn:true,...publicAccount({...a,email_verified_at:a.email_verified_at||now}),returnTo:safeReturnTo(record.return_to)},200,{'Set-Cookie':authCookie(token)});
}
async function resetPassword(request,env,input,deps,now,kind='reset'){
 const db=env.DB,{a,record,hash}=await tokenAccount(db,input.token,kind,now);checkPassword(input.password);const encoded=await (deps.passwords||realPasswords).hash(input.password),version=crypto.randomUUID(),legacyHash=random(),legacySalt=random(),token=random();
 const claim=db.prepare('UPDATE customer_auth_tokens_v2 SET used_at=? WHERE token_hash=? AND kind=? AND used_at IS NULL AND expires_at>? AND credential_version=? AND EXISTS(SELECT 1 FROM customer_accounts WHERE id=? AND password_hash=? AND password_salt=?)').bind(now,hash,kind,now,record.credential_version,a.id,a.password_hash,a.password_salt);
 const credential=db.prepare('INSERT INTO customer_password_credentials(customer_id,password_hash,version,updated_at) SELECT id,?,?,? FROM customer_accounts WHERE id=? AND changes()=1 ON CONFLICT(customer_id) DO UPDATE SET password_hash=excluded.password_hash,version=excluded.version,updated_at=excluded.updated_at').bind(encoded,version,now,a.id);
 const update=db.prepare('UPDATE customer_accounts SET password_hash=?,password_salt=?,password_iterations=100000,email_verified_at=COALESCE(email_verified_at,?),updated_at=? WHERE id=? AND EXISTS(SELECT 1 FROM customer_password_credentials WHERE customer_id=? AND version=?)').bind(legacyHash,legacySalt,now,now,a.id,a.id,version);
 const clear=db.prepare('DELETE FROM customer_sessions WHERE customer_id=? AND EXISTS(SELECT 1 FROM customer_accounts WHERE id=? AND password_hash=? AND password_salt=?)').bind(a.id,a.id,legacyHash,legacySalt);
 const expire=db.prepare('UPDATE customer_auth_tokens_v2 SET used_at=? WHERE customer_id=? AND used_at IS NULL AND EXISTS(SELECT 1 FROM customer_accounts WHERE id=? AND password_hash=? AND password_salt=?)').bind(now,a.id,a.id,legacyHash,legacySalt);
 const expireLegacy=db.prepare('UPDATE customer_email_tokens SET used_at=? WHERE customer_id=? AND used_at IS NULL AND EXISTS(SELECT 1 FROM customer_accounts WHERE id=? AND password_hash=? AND password_salt=?)').bind(now,a.id,a.id,legacyHash,legacySalt);
 const disconnectGoogle=db.prepare('DELETE FROM customer_google_identities WHERE customer_id=? AND EXISTS(SELECT 1 FROM customer_accounts WHERE id=? AND password_hash=? AND password_salt=?)').bind(a.id,a.id,legacyHash,legacySalt);
 const insert=await sessionInsert(db,{...a,password_hash:legacyHash,password_salt:legacySalt,credential_hash:encoded,credential_version:version},token,now);const results=await db.batch([claim,credential,update,clear,expire,expireLegacy,disconnectGoogle,insert]);if(results[0].meta.changes!==1||results[7].meta.changes!==1)throw failure(400,'This link is invalid, expired or already used. Please request a new link.');
 return response({ok:true,signedIn:true,...publicAccount({...a,email_verified_at:a.email_verified_at||now}),returnTo:safeReturnTo(record.return_to)},200,{'Set-Cookie':authCookie(token)});
}
export async function authAction(request,env,action,input={},deps={}){
 const actions=['session','register','login','forgot','magic','confirm','magic-consume','resend-confirm','reset'];if(!actions.includes(action))return null;
 try{
  const db=env.DB,now=deps.now?.()??Date.now();
  if(action==='session'&&request.method==='GET'){const a=await accountSession(request,db);return response({signedIn:!!a,email:a?.email||'',...(a||{})});}
  if(request.method!=='POST')return response({error:'Method not allowed.'},405);
  if(request.headers.get('Origin')!==new URL(request.url).origin)return response({error:'Please use the Lacquera website.'},403);
  if(!input||typeof input!=='object'||Array.isArray(input))throw failure(400,'Please check your details.');
  if(action==='register'){
   // Keep old cached link-first registration forms usable during rollout.
   if(input.password===undefined)return null;
   const email=emailValue(input.email);checkPassword(input.password);await mailLimits(request,db,email,now);
   if(await byEmail(db,email))throw failure(409,'This email is already registered. Log in instead.');
   const encoded=await(deps.passwords||realPasswords).hash(input.password),id=crypto.randomUUID(),legacyHash=random(),legacySalt=random(),version=crypto.randomUUID();
   const results=await db.batch([db.prepare('INSERT INTO customer_accounts(id,email,password_hash,password_salt,password_iterations,email_verified_at,created_at,updated_at) VALUES(?,?,?,?,100000,NULL,?,?) ON CONFLICT(email) DO NOTHING').bind(id,email,legacyHash,legacySalt,now,now),db.prepare('INSERT INTO customer_password_credentials(customer_id,password_hash,version,updated_at) SELECT id,?,?,? FROM customer_accounts WHERE id=?').bind(encoded,version,now,id),db.prepare('INSERT INTO customer_welcome_intents(customer_id,return_to,created_at) SELECT id,?,? FROM customer_accounts WHERE id=?').bind(safeReturnTo(input.returnTo),now,id)]);
   if(results[0].meta.changes!==1)throw failure(409,'This email is already registered. Log in instead.');
   const a=await getAccount(db,id),session=await startSession(request,db,a,{now,returnTo:input.returnTo});let mail;try{mail=await reconcileWelcome(request,env,id,deps);}catch{mail={sent:false};}const body=await session.json();return response({...body,emailSent:mail.sent,message:mail.sent?'Your account is ready. Confirm your email to activate your first-order offer.':'Your account is ready. Email delivery is delayed; you can resend confirmation from your account.'},200,{'Set-Cookie':session.headers.get('Set-Cookie')});
  }
  if(action==='login'){
   const email=emailValue(input.email);await sendLimit(db,'login-email:'+await tokenHash(email),now,12,900000,'Too many sign-in attempts. Please wait 15 minutes.');await sendLimit(db,'login-ip:'+await tokenHash(request.headers.get('cf-connecting-ip')||'local'),now,12,900000,'Too many sign-in attempts. Please wait 15 minutes.');
   const a=await byEmail(db,email),p=typeof input.password==='string'?input.password:'';let valid=false;
   if(a?.credential_hash)valid=await(deps.passwords||realPasswords).verify(p,a.credential_hash);
   else if(a&&a.password_algorithm==='pbkdf2-sha256'&&deps.legacyVerify)valid=await deps.legacyVerify(p,a.password_salt,a.password_iterations,a.password_hash);
   if(!a||!valid)throw failure(401,'The email or password is incorrect.');return await startSession(request,db,a,{now,returnTo:input.returnTo});
  }
  if(action==='forgot'||action==='magic'){
   const email=emailValue(input.email);await mailLimits(request,db,email,now);const a=await byEmail(db,email);if(a&&(action==='forgot'||a.email_verified_at!==null))await sendAccountMail(request,env,a,action==='forgot'?'reset':'magic',input.returnTo,deps,now);
   return response({ok:true,message:'If this email is registered, we sent a link. Please check your inbox.'});
  }
  if(action==='resend-confirm'){
   const identity=await accountSession(request,db);if(!identity)throw failure(401,'Please sign in.');if(identity.verified)return response({ok:true,message:'Your email is already confirmed.'});await mailLimits(request,db,identity.email,now);const a=await getAccount(db,identity.id);const mail=await sendAccountMail(request,env,a,'confirm',input.returnTo,deps,now);return response({ok:true,emailSent:mail.sent,message:mail.sent?'Check your inbox for a new confirmation link.':'Email delivery is delayed. Please try again later.'});
  }
  if(action==='confirm'){
   const {a}=await tokenAccount(db,input.token,'confirm',now),current=await accountSession(request,db);
   if(!current||current.id!==a.id){
    if(!input.password)return response({requiresPassword:true,message:'Confirm this account by choosing a password on this device.'});
    return await resetPassword(request,env,input,deps,now,'confirm');
   }
   return await consumeProof(request,env,input,'confirm',now);
  }
  if(action==='magic-consume')return await consumeProof(request,env,input,'magic',now);
  if(action==='reset'){
   const token=String(input.token||'');if(/^[a-f0-9]{64}$/.test(token)&&!await db.prepare('SELECT token_hash FROM customer_auth_tokens_v2 WHERE token_hash=?').bind(await tokenHash(token)).first())return null;
   return await resetPassword(request,env,input,deps,now);
  }
  return null;
 }catch(error){if(error.status)return response({error:error.message},error.status);console.error('Customer authentication unavailable');return response({error:'Your account request could not be completed. Please try again.'},503);}
}
