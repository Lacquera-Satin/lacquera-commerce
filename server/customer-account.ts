import puzzles from './puzzle-images.json';
import {smtpMail,smtpEnabled} from './smtp';
import {CUSTOMER_PASSWORD_ALGORITHM, CUSTOMER_PASSWORD_ITERATIONS, customerPasswordHash, customerRandomToken, customerTokenHash, validCustomerPassword, verifyCustomerPassword} from './customer-credentials';
import {handleCustomerGoogle} from './customer-google';

import {fourPxEvents,NoFourPxTracking} from './four-px';
export type CustomerEnv = {
 PAYMENT_SETTINGS_KEY?:string;
  DB: D1Database;
  CUSTOMER_ACCOUNTS_ENABLED?: string;
  CUSTOMER_EMAIL_FROM?: string;
  RESEND_API_KEY?: string;
  GOOGLE_OAUTH_ENABLED?: string;
  GOOGLE_OAUTH_CLIENT_ID?: string;
  GOOGLE_OAUTH_CLIENT_SECRET?: string;
};
type Mail = {to: string; subject: string; text: string};
type SendMail = (env: CustomerEnv, mail: Mail) => Promise<void>;
type Account = {id: string; email: string; password_hash: string; password_salt: string; password_iterations: number; password_algorithm: string; email_verified_at: number | null};
const COOKIE = 'lacquera_customer';
const SESSION_MS = 14 * 86400000;
const TOKEN_MS = 30 * 60000;
const encoder = new TextEncoder();
const reply = (data: unknown, status = 200, headers: Record<string, string> = {}) => Response.json(data, {status, headers: {'Cache-Control': 'no-store, private', 'Vary': 'Cookie', ...headers}});
class CustomerError extends Error { constructor(public status: number, message: string) { super(message); } }
function cookie(request: Request, token: string, seconds: number) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${seconds}${secure}`;
}
export async function customerBody(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) throw new CustomerError(415, 'Please send JSON.');
  const reader = request.body?.getReader();
  if (!reader) throw new CustomerError(400, 'Please check your details.');
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > 4096) { await reader.cancel(); throw new CustomerError(413, 'Request too large.'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error();
    return value as Record<string, unknown>;
  } catch { throw new CustomerError(400, 'Please check your details.'); }
}
function emailValue(value: unknown): string {
  if (typeof value !== 'string') throw new CustomerError(400, 'Please enter a valid email address.');
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) throw new CustomerError(400, 'Please enter a valid email address.');
  return email;
}
function passwordValue(value: unknown): string {
  if (typeof value !== 'string' || !validCustomerPassword(value)) throw new CustomerError(400, 'Use a password of at least 8 characters and no more than 256 UTF-8 bytes.');
  return value;
}
export async function customerLimit(db: D1Database, key: string, maximum: number) {
  const now = Date.now();
  const row = await db.prepare('INSERT INTO chat_rate_limits(key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at<=? THEN 1 ELSE count+1 END,reset_at=CASE WHEN reset_at<=? THEN excluded.reset_at ELSE reset_at END RETURNING count').bind(key, now + 900000, now, now).first<{count: number}>();
  if (!row || row.count > maximum) throw new CustomerError(429, 'Too many attempts. Please wait 15 minutes.');
}
async function sendMail(env: CustomerEnv, mail: Mail): Promise<void> {
  if (await smtpEnabled(env)) return smtpMail(env,mail);
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(10000),
    headers: {'Content-Type': 'application/json', Authorization: `Bearer ${env.RESEND_API_KEY}`},
    body: JSON.stringify({from: env.CUSTOMER_EMAIL_FROM, to: [mail.to], subject: mail.subject, text: mail.text}),
  });
  if (!response.ok) throw new Error(`Customer email delivery failed: ${response.status}`);
}
export async function customerIdentity(request: Request, db: D1Database): Promise<{id: string; email: string} | null> {
  const token = (request.headers.get('cookie') || '').split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  return db.prepare('SELECT a.id,a.email FROM customer_sessions s JOIN customer_accounts a ON a.id=s.customer_id WHERE s.token_hash=? AND s.expires_at>? AND a.email_verified_at IS NOT NULL').bind(await customerTokenHash(token), Date.now()).first<{id: string; email: string}>();
}
export async function createCustomerSession(request: Request, db: D1Database, account: Account) {
  const token = customerRandomToken(), now = Date.now();
  const results = await db.batch([
    db.prepare('DELETE FROM customer_sessions WHERE expires_at<=?').bind(now),
    db.prepare('INSERT INTO customer_sessions(token_hash,customer_id,created_at,expires_at) SELECT ?,id,?,? FROM customer_accounts WHERE id=? AND password_hash=? AND password_salt=? AND email_verified_at IS NOT NULL').bind(await customerTokenHash(token), now, now + SESSION_MS, account.id, account.password_hash, account.password_salt),
  ]);
  if (results[1].meta.changes !== 1) throw new CustomerError(401, 'The email or password is incorrect, or the email has not been verified.');
  return reply({ok: true}, 200, {'Set-Cookie': cookie(request, token, SESSION_MS / 1000)});
}
function linkOrigin(request: Request): string {
  const u = new URL(request.url);
  return ['localhost', '127.0.0.1'].includes(u.hostname) ? u.origin : 'https://lacqueras.com';
}
export async function handleCustomer(request: Request, env: CustomerEnv, deliver: SendMail = sendMail): Promise<Response> {
  try {
    const url = new URL(request.url), action = url.pathname.slice('/api/customer/'.length).replace(/\/$/, ''), db = env.DB;
    if (env.CUSTOMER_ACCOUNTS_ENABLED !== 'true' || !env.CUSTOMER_EMAIL_FROM || !env.RESEND_API_KEY) return reply({error: 'Customer accounts are not available yet.'}, 503);
    if (action.startsWith('google/')) return await handleCustomerGoogle(request, env, action.slice('google/'.length));
    if (action === 'session' && request.method === 'GET') {
      const user = await customerIdentity(request, db);
      return reply({signedIn: !!user, email: user?.email || ''});
    }
    if (action === 'summary' && request.method === 'GET') {
      const user = await customerIdentity(request, db);
      if (!user) throw new CustomerError(401, 'Please sign in.');
      const [profile, orders, requests, photos, counts] = await db.batch<Record<string, unknown>>([
        db.prepare('SELECT email,name,company,country FROM customer_accounts WHERE id=?').bind(user.id),
        db.prepare('SELECT o.order_no,o.total,o.status,o.created_at FROM shop_orders o JOIN customer_order_links l ON l.order_no=o.order_no WHERE l.customer_id=? ORDER BY o.created_at DESC LIMIT 100').bind(user.id),
        db.prepare('SELECT t.id,t.subject,t.status,t.updated_at FROM chat_threads t JOIN customer_request_links l ON l.thread_id=t.id WHERE l.customer_id=? ORDER BY t.updated_at DESC LIMIT 100').bind(user.id),
        db.prepare('SELECT photo_id FROM customer_saved_photos WHERE customer_id=? ORDER BY created_at,photo_id LIMIT 50').bind(user.id),
        db.prepare('SELECT (SELECT COUNT(*) FROM customer_order_links WHERE customer_id=?) AS orders,(SELECT COUNT(*) FROM customer_request_links WHERE customer_id=?) AS requests').bind(user.id, user.id),
      ]);
      return reply({profile: profile.results[0], orders: orders.results, requests: requests.results, photos: photos.results.map(row => row.photo_id), counts: counts.results[0]});
    }
    if (/^request\/[a-f0-9-]{36}$/.test(action) && request.method === 'GET') {
      const user = await customerIdentity(request, db);
      if (!user) throw new CustomerError(401, 'Please sign in.');
      const id = action.slice('request/'.length);
      const thread = await db.prepare('SELECT t.subject,t.context,t.status,t.updated_at FROM chat_threads t JOIN customer_request_links l ON l.thread_id=t.id WHERE t.id=? AND l.customer_id=?').bind(id, user.id).first();
      if (!thread) throw new CustomerError(404, 'Request not found.');
      const messages = await db.prepare('SELECT sender,body,created_at FROM chat_messages WHERE thread_id=? ORDER BY id LIMIT 500').bind(id).all();
      return reply({thread, messages: messages.results});
    }
    if (/^order\/LQ-[0-9]{6}-[A-F0-9]{6}$/.test(action) && request.method === 'GET') {
      const user = await customerIdentity(request, db);
      if (!user) throw new CustomerError(401, 'Please sign in.');
      const order = await db.prepare('SELECT o.order_no,o.status,o.created_at,o.subtotal,o.shipping,o.total,t.context,w.carrier,w.tracking,(SELECT value FROM studio_settings WHERE key=\'4px_tracking\') AS tracking_setting FROM shop_orders o LEFT JOIN studio_order_workflows w ON w.order_no=o.order_no JOIN customer_order_links l ON l.order_no=o.order_no JOIN chat_threads t ON t.id=o.thread_id WHERE o.order_no=? AND l.customer_id=?').bind(action.slice('order/'.length), user.id).first();
      if (!order) throw new CustomerError(404, 'Order not found.');
      if(order.tracking_setting!=='false'&&String(order.carrier).trim().toLowerCase()==='4px'&&order.tracking&&!String(order.tracking).startsWith('DEMO-')){
        try{order.events=await fourPxEvents(env,String(order.tracking));}
        catch(error){if(error instanceof NoFourPxTracking)order.events=[];else order.trackingUnavailable=true;}
      }
      return reply({order});
    }
    if (request.method !== 'POST') throw new CustomerError(405, 'Method not allowed.');
    if (request.headers.get('origin') !== url.origin) throw new CustomerError(403, 'Please use the Lacquera website.');
    const trackingOrder=action.match(/^order\/(LQ-[0-9]{6}-[A-F0-9]{6})\/tracking$/);
    if(trackingOrder){
      const user=await customerIdentity(request,db);
      if(!user)throw new CustomerError(401,'Please sign in.');
      const data=await customerBody(request),tracking=String(data.tracking||'').trim();
      if(!/^[a-z0-9][a-z0-9-]{2,49}$/i.test(tracking)||/^(DEMO-|LQ-)/i.test(tracking))throw new CustomerError(400,'Enter a valid carrier tracking number.');
      const saved=await db.prepare("INSERT INTO studio_order_workflows(order_no,stage,carrier,tracking,updated_at) SELECT o.order_no,'proofing','4PX',?,? FROM shop_orders o JOIN customer_order_links l ON l.order_no=o.order_no WHERE o.order_no=? AND l.customer_id=? AND o.status!='cancelled' ON CONFLICT(order_no) DO UPDATE SET carrier=excluded.carrier,tracking=excluded.tracking,updated_at=excluded.updated_at WHERE studio_order_workflows.tracking=''").bind(tracking,Date.now(),trackingOrder[1],user.id).run();
      if(!saved.meta.changes)throw new CustomerError(409,'Tracking cannot be added. Refresh the order details.');
      return reply({ok:true});
    }
    if(action==='slider'){
      const data=await customerBody(request),flow=String(data.flow);
      if(!['login','register','forgot'].includes(flow))throw new CustomerError(400,'Invalid form.');
      const ip=await customerTokenHash(request.headers.get('cf-connecting-ip')||'local');
      await customerLimit(db,'customer:slider:'+ip,36);
      await db.prepare('CREATE TABLE IF NOT EXISTS customer_puzzles(id TEXT PRIMARY KEY,ip TEXT,flow TEXT,x INTEGER,expires INTEGER)').run();
      const puzzle=puzzles[crypto.getRandomValues(new Uint32Array(1))[0]%puzzles.length];
      const id=crypto.randomUUID(),now=Date.now();
      await db.batch([db.prepare('DELETE FROM customer_puzzles WHERE expires<=?').bind(now),db.prepare('INSERT INTO customer_puzzles VALUES(?,?,?,?,?)').bind(id,ip,flow,puzzle.x,now+300000)]);
      return reply({id,image:puzzle.key,y:puzzle.y});
    }
    if(action==='puzzle-check'){
      const data=await customerBody(request),flow=String(data.flow),ip=await customerTokenHash(request.headers.get('cf-connecting-ip')||'local');
      await customerLimit(db,'customer:puzzle-check:'+ip,48);
      const row=await db.prepare('DELETE FROM customer_puzzles WHERE id=? AND flow=? AND ip=? AND expires>? RETURNING x').bind(String(data.id),flow,ip,Date.now()).first<{x:number}>();
      if(!row||typeof data.x!=='number'||!Number.isInteger(data.x)||Math.abs(row.x-data.x)>6)throw new CustomerError(403,'Please align the puzzle piece and try again.');
      const token=crypto.randomUUID(),now=Date.now();
      await db.prepare('CREATE TABLE IF NOT EXISTS customer_slider(id TEXT PRIMARY KEY,ip TEXT,flow TEXT,expires INTEGER)').run();
      await db.batch([db.prepare('DELETE FROM customer_slider WHERE expires<=?').bind(now),db.prepare('INSERT INTO customer_slider VALUES(?,?,?,?)').bind(token,ip,flow,now+300000)]);
      return reply({token});
    }
    if (action === 'logout') {
      const token = (request.headers.get('cookie') || '').split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
      if (token && /^[a-f0-9]{64}$/.test(token)) await db.prepare('DELETE FROM customer_sessions WHERE token_hash=?').bind(await customerTokenHash(token)).run();
      return reply({ok: true}, 200, {'Set-Cookie': cookie(request, '', 0)});
    }
    if (['profile', 'photo-add', 'photo-remove', 'claim-browser'].includes(action)) {
      const user = await customerIdentity(request, db);
      if (!user) throw new CustomerError(401, 'Please sign in.');
      await customerLimit(db, `customer:changes:${user.id}`, 120);
      const data = await customerBody(request);
      if (action === 'profile') {
        const values = ['name', 'company', 'country'].map((key, index) => {
          const value = typeof data[key] === 'string' ? data[key].trim() : '';
          if (value.length > [80, 100, 80][index]) throw new CustomerError(400, 'Please check your details.');
          return value;
        });
        await db.prepare('UPDATE customer_accounts SET name=?,company=?,country=?,updated_at=? WHERE id=?').bind(...values, Date.now(), user.id).run();
        return reply({ok: true});
      }
      if (action === 'photo-add') {
        if (!Array.isArray(data.ids) || data.ids.length > 50 || data.ids.some(id => typeof id !== 'string' || !/^[a-z0-9-]{1,80}$/.test(id)) || new Set(data.ids).size !== data.ids.length) throw new CustomerError(400, 'Please check your selection.');
        const now = Date.now();
        if (data.ids.length) {
          try {
            await db.batch(data.ids.map((id: string) => db.prepare('INSERT OR IGNORE INTO customer_saved_photos(customer_id,photo_id,created_at) VALUES(?,?,?)').bind(user.id, id, now)));
          } catch (error) {
            if (error instanceof Error && error.message.includes('customer photo limit exceeded')) throw new CustomerError(409, 'Your account can hold up to 50 references.');
            throw error;
          }
        }
        return reply({ok: true});
      }
      if (action === 'photo-remove') {
        if (typeof data.id !== 'string' || !/^[a-z0-9-]{1,80}$/.test(data.id)) throw new CustomerError(400, 'Please check your selection.');
        await db.prepare('DELETE FROM customer_saved_photos WHERE customer_id=? AND photo_id=?').bind(user.id, data.id).run();
        return reply({ok: true});
      }
      const token = (request.headers.get('cookie') || '').split(';').map(s => s.trim()).find(s => s.startsWith('lacquera_visitor='))?.slice(17);
      if (!token || !/^[a-f0-9]{64}$/.test(token)) return reply({requests: 0, orders: 0});
      const visitor = await db.prepare('SELECT id FROM chat_visitors WHERE token_hash=?').bind(await customerTokenHash(token)).first<{id: string}>();
      if (!visitor) return reply({requests: 0, orders: 0});
      const now = Date.now();
      const results = await db.batch([
        db.prepare('INSERT OR IGNORE INTO customer_request_links(thread_id,customer_id,linked_at) SELECT id,?,? FROM chat_threads WHERE visitor_id=?').bind(user.id, now, visitor.id),
        db.prepare('INSERT OR IGNORE INTO customer_order_links(order_no,customer_id,linked_at) SELECT o.order_no,?,? FROM shop_orders o JOIN customer_request_links r ON r.thread_id=o.thread_id WHERE r.customer_id=?').bind(user.id, now, user.id),
      ]);
      return reply({requests: results[0].meta.changes, orders: results[1].meta.changes});
    }
    if (!['register', 'forgot', 'login', 'verify', 'reset'].includes(action)) throw new CustomerError(404, 'Not found.');
    const ip = await customerTokenHash(request.headers.get('cf-connecting-ip') || 'local');
    await customerLimit(db, `customer:${action}:ip:${ip}`, action === 'login' ? 12 : 8);
    const data = await customerBody(request);
    if(['login','register','forgot'].includes(action)){
      const id=String(data.sliderId||'');
      if(!/^[a-f0-9-]{36}$/.test(id))throw new CustomerError(403,'Please complete the puzzle verification.');
      const consumed=await db.prepare('DELETE FROM customer_slider WHERE id=? AND flow=? AND ip=? AND expires>?').bind(id,action,ip,Date.now()).run();
      if(!consumed.meta.changes)throw new CustomerError(403,'Verification expired. Please slide again.');
    }
    if (action === 'register' || action === 'forgot') {
      const email = emailValue(data.email);
      await customerLimit(db, `customer:mail:${await customerTokenHash(email)}`, 4);
      let account = await db.prepare('SELECT id,email,password_hash,password_salt,password_iterations,password_algorithm,email_verified_at FROM customer_accounts WHERE email=?').bind(email).first<Account>();
      const now = Date.now();
      if (action === 'register' && !account) {
        await db.prepare('INSERT OR IGNORE INTO customer_accounts(id,email,password_hash,password_salt,password_iterations,created_at,updated_at) VALUES(?,?,?,?,?,?,?)').bind(crypto.randomUUID(), email, customerRandomToken(), customerRandomToken(), CUSTOMER_PASSWORD_ITERATIONS, now, now).run();
        account = await db.prepare('SELECT id,email,password_hash,password_salt,password_iterations,password_algorithm,email_verified_at FROM customer_accounts WHERE email=?').bind(email).first<Account>();
      }
      const eligible = action === 'register' ? account && !account.email_verified_at : account && account.email_verified_at;
      const french = data.language === 'fr';
      let text = french ? 'Si vous avez demandé de l’aide pour un compte Lacquera, rendez-vous sur https://lacqueras.com/account/login/?lang=fr. Sinon, ignorez ce message.' : 'If you requested help with a Lacquera account, please visit https://lacqueras.com/account/login/. If not, you can ignore this message.';
      if (eligible && account) {
        const token = customerRandomToken(), purpose = action === 'register' ? 'verify' : 'reset';
        await db.prepare('INSERT INTO customer_email_tokens(token_hash,customer_id,purpose,created_at,expires_at) VALUES(?,?,?,?,?)').bind(await customerTokenHash(token), account.id, purpose, now, now + TOKEN_MS).run();
        const link = `${linkOrigin(request)}/account/login/${french ? '?lang=fr' : ''}#${purpose}=${token}`;
        text = french
          ? `Suivez ce lien pour ${purpose === 'verify' ? 'vérifier votre adresse et choisir votre mot de passe' : 'réinitialiser votre mot de passe'} :\n\n${link}\n\nCe lien expire dans 30 minutes. Si vous n’êtes pas à l’origine de cette demande, ignorez cet e-mail.`
          : `Follow this link to ${purpose === 'verify' ? 'verify your email and set your password' : 'reset your password'}:\n\n${link}\n\nThe link expires in 30 minutes. If you did not request this, ignore this email.`;
      }
      await deliver(env, {to: email, subject: french ? 'Votre compte Lacquera' : 'Your Lacquera account', text});
      return reply({ok: true, message: 'If eligible, an email with the next step has been sent.'});
    }
    if (action === 'login') {
      const email = emailValue(data.email), password = typeof data.password === 'string' && encoder.encode(data.password).length <= 256 ? data.password : '';
      await customerLimit(db, `customer:login:email:${await customerTokenHash(email)}`, 12);
      const account = await db.prepare('SELECT id,email,password_hash,password_salt,password_iterations,password_algorithm,email_verified_at FROM customer_accounts WHERE email=?').bind(email).first<Account>();
      if (account && account.password_algorithm !== CUSTOMER_PASSWORD_ALGORITHM) throw new Error('Unsupported customer password algorithm');
      const valid = await verifyCustomerPassword(password, account?.password_salt || '0'.repeat(64), account?.password_iterations || CUSTOMER_PASSWORD_ITERATIONS, account?.password_hash || '0'.repeat(64));
      if (!account || !account.email_verified_at || !valid) throw new CustomerError(401, 'The email or password is incorrect, or the email has not been verified.');
      return await createCustomerSession(request, db, account);
    }
    if (action === 'verify' || action === 'reset') {
      const token = typeof data.token === 'string' ? data.token : '', password = passwordValue(data.password);
      if (!/^[a-f0-9]{64}$/.test(token)) throw new CustomerError(400, 'This link is invalid or expired.');
      const tokenHash = await customerTokenHash(token), now = Date.now(), salt = customerRandomToken();
      const hash = await customerPasswordHash(password, salt, CUSTOMER_PASSWORD_ITERATIONS);
      const eligible = 'SELECT customer_id FROM customer_email_tokens WHERE token_hash=? AND purpose=? AND used_at IS NULL AND expires_at>?';
      const results = await db.batch([
        db.prepare(`UPDATE customer_accounts SET password_hash=?,password_salt=?,password_iterations=?,password_algorithm=?,email_verified_at=COALESCE(email_verified_at,?),updated_at=? WHERE id=(${eligible}) AND ${action === 'verify' ? 'email_verified_at IS NULL' : 'email_verified_at IS NOT NULL'}`).bind(hash, salt, CUSTOMER_PASSWORD_ITERATIONS, CUSTOMER_PASSWORD_ALGORITHM, now, now, tokenHash, action, now),
        db.prepare('DELETE FROM customer_sessions WHERE customer_id=(SELECT id FROM customer_accounts WHERE password_hash=? AND password_salt=?)').bind(hash, salt),
        db.prepare('UPDATE customer_email_tokens SET used_at=? WHERE customer_id=(SELECT id FROM customer_accounts WHERE password_hash=? AND password_salt=?) AND used_at IS NULL').bind(now, hash, salt),
      ]);
      if (results[0].meta.changes !== 1) throw new CustomerError(400, 'This link is invalid or expired.');
      return reply({ok: true, message: 'Your password is ready. Please sign in.'});
    }
    throw new CustomerError(404, 'Not found.');
  } catch (error) {
    if (error instanceof CustomerError) return reply({error: error.message}, error.status);
    console.error('Customer account request failed');
    return reply({error: 'Customer accounts are temporarily unavailable. Please try again later.'}, 503);
  }
}
