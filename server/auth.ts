export type AuthEnv = {
  DB: D1Database;
  ADMIN_EMAIL: string;
  ADMIN_SETUP_HASH?: string;
  ADMIN_SETUP_EXPIRES?: string;
  ADMIN_ROLE?: string;
};
export type Identity = { email: string; tokenHash: string; role: 'admin' | 'readonly' };
type Credential = { email: string; password_hash: string; salt: string; iterations: number };
const encoder = new TextEncoder();
const hex = (a: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(a)).map(n => n.toString(16).padStart(2, '0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export const digest = async (s: string) => hex(await crypto.subtle.digest('SHA-256', encoder.encode(s)));
const COOKIE = 'lacquera_admin';
const SESSION_MS = 12 * 60 * 60 * 1000;
const ITERATIONS = 100000;
const reply = (data: unknown, status = 200, headers: Record<string, string> = {}) => Response.json(data, {status, headers: {'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff', ...headers}});
const cookie = (request: Request, token: string, age = SESSION_MS / 1000) => `${COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}
async function passwordHash(password: string, salt: string, iterations = ITERATIONS) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations}, key, 256);
  return hex(bits);
}
async function limitedBody(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new Error('JSON required');
  const reader = request.body?.getReader();
  if (!reader) throw new Error('Missing body');
  let text = '', size = 0;
  const decoder = new TextDecoder();
  while (true) {
    const {value, done} = await reader.read(); if (done) break;
    size += value.byteLength;
    if (size > 4096) {await reader.cancel(); throw new Error('Request too large');}
    text += decoder.decode(value, {stream: true});
  }
  text += decoder.decode();
  const data = JSON.parse(text);
  if (!data || Array.isArray(data) || typeof data !== 'object') throw new Error('Invalid request');
  return data;
}
async function limit(db: D1Database, key: string, maximum: number) {
  const now = Date.now();
  const row = await db.prepare('INSERT INTO chat_rate_limits(key,count,reset_at) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at<=? THEN 1 ELSE count+1 END,reset_at=CASE WHEN reset_at<=? THEN excluded.reset_at ELSE reset_at END RETURNING count').bind(key, now + 900000, now, now).first<{count:number}>();
  return (row?.count ?? maximum + 1) <= maximum;
}
export async function identity(request: Request, env: AuthEnv): Promise<Identity | null> {
  const token = (request.headers.get('cookie') || '').split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const tokenHash = await digest(token);
  const row = await env.DB.prepare('SELECT c.email FROM admin_sessions s JOIN admin_credentials c ON c.id=s.admin_id WHERE s.token_hash=? AND s.expires_at>?').bind(tokenHash, Date.now()).first<{email:string}>();
  return row && row.email === env.ADMIN_EMAIL.toLowerCase().trim() ? {email: row.email, tokenHash, role: env.ADMIN_ROLE === 'readonly' ? 'readonly' : 'admin'} : null;
}
async function createSession(request: Request, env: AuthEnv) {
  const token = random(), now = Date.now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM admin_sessions WHERE expires_at<=?').bind(now),
    env.DB.prepare('INSERT INTO admin_sessions(token_hash,admin_id,created_at,expires_at) VALUES (?,1,?,?)').bind(await digest(token), now, now + SESSION_MS),
  ]);
  return reply({ok: true, redirect: '/admin/'}, 200, {'Set-Cookie': cookie(request, token)});
}
export async function handleAuth(request: Request, env: AuthEnv, action: string): Promise<Response | null> {
  if (!['auth', 'login', 'setup', 'logout'].includes(action)) return null;
  if (action === 'auth' && request.method === 'GET') {
    const user = await identity(request, env);
    const credential = await env.DB.prepare('SELECT id FROM admin_credentials WHERE id=1').first();
    return reply({signedIn: !!user, admin: !!user, email: user?.email || '', role: user?.role || '', setupRequired: !credential, signIn: '/admin/login/', signOut: '/admin/login/?logout=1'});
  }
  if (request.method !== 'POST') return reply({error: 'Method not allowed.'}, 405);
  if (request.headers.get('origin') !== new URL(request.url).origin) return reply({error: 'Please use the Lacquera website.'}, 403);
  if (action === 'logout') {
    const user = await identity(request, env);
    if (user) await env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash=?').bind(user.tokenHash).run();
    return reply({ok: true}, 200, {'Set-Cookie': cookie(request, '', 0)});
  }
  const ipHash = await digest(request.headers.get('cf-connecting-ip') || 'local');
  if (!await limit(env.DB, 'auth:' + action + ':' + ipHash, 8) || !await limit(env.DB, 'auth-global:' + action, 60)) return reply({error: 'Too many attempts. Please wait 15 minutes.'}, 429, {'Retry-After': '900'});
  let data: Record<string, unknown>;
  try {data = await limitedBody(request);} catch {return reply({error: 'Please check your details.'}, 400);}
  const password = typeof data.password === 'string' ? data.password : '';
  const email = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
  if (password.length > 256) return reply({error: 'Please check your details.'}, 400);
  const current = await env.DB.prepare('SELECT email,password_hash,salt,iterations FROM admin_credentials WHERE id=1').first<Credential>();
  if (action === 'setup') {
    if (current) return reply({error: 'Administrator setup is already complete. Please sign in.'}, 409);
    const activation = typeof data.activation === 'string' ? data.activation : '';
    const deadline = Number(env.ADMIN_SETUP_EXPIRES);
    if (!env.ADMIN_SETUP_HASH || !Number.isFinite(deadline) || deadline < Date.now() || !/^[a-f0-9]{64}$/.test(activation) || !same(await digest(activation), env.ADMIN_SETUP_HASH)) return reply({error: 'This activation code is invalid or expired.'}, 403);
    if (email !== env.ADMIN_EMAIL.toLowerCase().trim() || password.length < 16) return reply({error: 'Use the administrator email and a password of at least 16 characters.'}, 400);
    const salt = random();
    // The primary key and INSERT OR IGNORE make the one-time setup atomic.
    const result = await env.DB.prepare('INSERT OR IGNORE INTO admin_credentials(id,email,password_hash,salt,iterations,created_at) VALUES (1,?,?,?,?,?)').bind(email, await passwordHash(password, salt), salt, ITERATIONS, Date.now()).run();
    if (result.meta.changes !== 1) return reply({error: 'Administrator setup is already complete. Please sign in.'}, 409);
    return createSession(request, env);
  }
  // Always do the same password derivation, including for an unknown email.
  const calculated = await passwordHash(password, current?.salt || '0000000000000000000000000000000000000000000000000000000000000000', current?.iterations || ITERATIONS);
  if (!current || email !== current.email || email !== env.ADMIN_EMAIL.toLowerCase().trim() || !same(calculated, current.password_hash)) return reply({error: 'The email or password is incorrect.'}, 401);
  return createSession(request, env);
}
