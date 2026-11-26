import {createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey} from 'jose';
import {customerBody, customerIdentity, customerLimit, createCustomerSession, type CustomerEnv} from './customer-account';
import {CUSTOMER_PASSWORD_ITERATIONS, customerRandomToken, customerTokenHash} from './customer-credentials';

const CALLBACK = 'https://lacqueras.com/api/customer/google/callback';
const GOOGLE_KEYS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const ATTEMPT_COOKIE = 'lacquera_google_attempt';
const ATTEMPT_SECONDS = 600;
const headers = {'Cache-Control': 'no-store, private', 'Referrer-Policy': 'no-referrer'};
const json = (value: unknown, status = 200) => Response.json(value, {status, headers});

function readCookie(request: Request, name: string): string {
  return (request.headers.get('Cookie') || '').split(';').map(part => part.trim()).find(part => part.startsWith(name + '='))?.slice(name.length + 1) || '';
}
function attemptCookie(value: string, age: number): string {
  return `${ATTEMPT_COOKIE}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/api/customer/google/callback; Max-Age=${age}`;
}
function destination(language: string, view: 'login' | 'details', error?: string): string {
  const search = new URLSearchParams();
  if (language === 'fr') search.set('lang', 'fr');
  if (error) search.set('google', error);
  return `https://lacqueras.com/account/${view === 'login' ? 'login/' : ''}${search.size ? '?' + search : ''}${view === 'details' ? '#details' : ''}`;
}
function redirect(location: string, cookie: string): Response {
  return new Response(null, {status: 303, headers: {...headers, Location: location, 'Set-Cookie': cookie}});
}
function configured(env: CustomerEnv): boolean {
  return env.GOOGLE_OAUTH_ENABLED === 'true' && !!env.GOOGLE_OAUTH_CLIENT_ID && !!env.GOOGLE_OAUTH_CLIENT_SECRET;
}
function challenge(verifier: string): Promise<string> {
  return crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)).then(hash =>
    btoa(String.fromCharCode(...new Uint8Array(hash))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''));
}

export async function handleCustomerGoogle(request: Request, env: CustomerEnv, action: string, deps: {fetch: typeof fetch; keys: JWTVerifyGetKey} = {fetch, keys: GOOGLE_KEYS}): Promise<Response> {
  const url = new URL(request.url);
  if (url.origin !== 'https://lacqueras.com') return json({error: 'Google sign-in is unavailable on this domain.'}, 404);
  if (action === 'status' && request.method === 'GET') return json({enabled: configured(env)});
  if (!configured(env)) return json({error: 'Google sign-in is not available.'}, 503);
  const db = env.DB;
  if (action === 'start' && request.method === 'POST') {
    if (request.headers.get('Origin') !== url.origin || !request.headers.get('Content-Type')?.toLowerCase().startsWith('application/json')) return json({error: 'Please use the Lacquera website.'}, 403);
    const input = await customerBody(request);
    if ((input.flow !== 'login' && input.flow !== 'link') || (input.language !== 'en' && input.language !== 'fr')) return json({error: 'Invalid request.'}, 400);
    const identity = await customerIdentity(request, db);
    if ((input.flow === 'link') !== !!identity) return json({error: 'Please sign in before linking an account.'}, 401);
    const session = readCookie(request, 'lacquera_customer');
    const sessionHash = identity && /^[a-f0-9]{64}$/.test(session) ? await customerTokenHash(session) : null;
    await customerLimit(db, `customer:google:ip:${await customerTokenHash(request.headers.get('cf-connecting-ip') || 'local')}`, 30);
    const state = customerRandomToken(), verifier = customerRandomToken(), nonce = customerRandomToken(), now = Date.now();
    await db.batch([
      db.prepare('DELETE FROM customer_google_attempts WHERE expires_at<=?').bind(now),
      db.prepare('INSERT INTO customer_google_attempts(state_hash,nonce,verifier,session_hash,language,expires_at) VALUES(?,?,?,?,?,?)').bind(await customerTokenHash(state), nonce, verifier, sessionHash, input.language, now + ATTEMPT_SECONDS * 1000),
    ]);
    const authorization = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authorization.search = new URLSearchParams({client_id: env.GOOGLE_OAUTH_CLIENT_ID!, redirect_uri: CALLBACK, response_type: 'code', scope: 'openid email', state, nonce, code_challenge: await challenge(verifier), code_challenge_method: 'S256'}).toString();
    return Response.json({url: authorization.href}, {headers: {...headers, 'Set-Cookie': attemptCookie(state, ATTEMPT_SECONDS)}});
  }
  if (action !== 'callback' || request.method !== 'GET') return json({error: 'Not found.'}, 404);
  const expiredCookie = attemptCookie('', 0), state = url.searchParams.get('state') || '';
  if (!/^[a-f0-9]{64}$/.test(state) || state !== readCookie(request, ATTEMPT_COOKIE) || url.searchParams.getAll('state').length !== 1) {
    return redirect(destination('en', 'login', 'failed'), expiredCookie);
  }
  const attempt = await db.prepare('DELETE FROM customer_google_attempts WHERE state_hash=? AND expires_at>? RETURNING nonce,verifier,session_hash,language').bind(await customerTokenHash(state), Date.now()).first<{nonce: string; verifier: string; session_hash: string | null; language: string}>();
  if (!attempt) return redirect(destination('en', 'login', 'failed'), expiredCookie);
  const view = attempt.session_hash ? 'details' : 'login';
  const fail = (reason = 'failed') => redirect(destination(attempt.language, view, reason), expiredCookie);
  const code = url.searchParams.get('code');
  if (!code || code.length > 4096 || url.searchParams.getAll('code').length !== 1 || url.searchParams.has('error')) return fail();
  try {
    const tokenResponse = await deps.fetch('https://oauth2.googleapis.com/token', {
      method: 'POST', signal: AbortSignal.timeout(10000), headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: new URLSearchParams({code, client_id: env.GOOGLE_OAUTH_CLIENT_ID!, client_secret: env.GOOGLE_OAUTH_CLIENT_SECRET!, redirect_uri: CALLBACK, grant_type: 'authorization_code', code_verifier: attempt.verifier}),
    });
    if (!tokenResponse.ok) return fail();
    const tokens = await tokenResponse.json<{id_token?: unknown}>();
    if (typeof tokens.id_token !== 'string' || tokens.id_token.length > 16384) return fail();
    const {payload} = await jwtVerify(tokens.id_token, deps.keys, {
      algorithms: ['RS256'], issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience: env.GOOGLE_OAUTH_CLIENT_ID!, requiredClaims: ['iss', 'sub', 'aud', 'exp', 'iat', 'nonce'], maxTokenAge: '10m',
    });
    if (payload.nonce !== attempt.nonce || payload.email_verified !== true || typeof payload.email !== 'string' || typeof payload.sub !== 'string' || !/^[\x21-\x7e]{1,255}$/.test(payload.sub) ||
        (Array.isArray(payload.aud) && payload.aud.length > 1 && payload.azp !== env.GOOGLE_OAUTH_CLIENT_ID) ||
        (payload.azp !== undefined && payload.azp !== env.GOOGLE_OAUTH_CLIENT_ID)) return fail();
    const email = payload.email.trim().toLowerCase();
    if (email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) return fail();
    const linked = await db.prepare('SELECT customer_id FROM customer_google_identities WHERE google_sub=?').bind(payload.sub).first<{customer_id: string}>();
    let customerId = linked?.customer_id;
    if (attempt.session_hash) {
      const owner = await db.prepare('SELECT a.id FROM customer_sessions s JOIN customer_accounts a ON a.id=s.customer_id WHERE s.token_hash=? AND s.expires_at>? AND a.email_verified_at IS NOT NULL').bind(attempt.session_hash, Date.now()).first<{id: string}>();
      if (!owner || (customerId && owner.id !== customerId)) return fail('conflict');
      if (!customerId) {
        await db.prepare('INSERT INTO customer_google_identities(google_sub,customer_id,created_at) VALUES(?,?,?)').bind(payload.sub, owner.id, Date.now()).run();
      }
      return redirect(destination(attempt.language, 'details', 'linked'), expiredCookie);
    }
    if (!customerId) {
      const existing = await db.prepare('SELECT id FROM customer_accounts WHERE email=?').bind(email).first();
      if (existing) return fail('conflict');
      customerId = crypto.randomUUID();
      const now = Date.now();
      await db.batch([
        db.prepare('INSERT INTO customer_accounts(id,email,password_hash,password_salt,password_iterations,email_verified_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').bind(customerId, email, customerRandomToken(), customerRandomToken(), CUSTOMER_PASSWORD_ITERATIONS, now, now, now),
        db.prepare('INSERT INTO customer_google_identities(google_sub,customer_id,created_at) VALUES(?,?,?)').bind(payload.sub, customerId, now),
      ]);
    }
    const account = await db.prepare('SELECT id,email,password_hash,password_salt,password_iterations,password_algorithm,email_verified_at FROM customer_accounts WHERE id=?').bind(customerId).first<{id: string; email: string; password_hash: string; password_salt: string; password_iterations: number; password_algorithm: string; email_verified_at: number | null}>();
    if (!account || !account.email_verified_at) return fail();
    const session = await createCustomerSession(request, db, account);
    const responseHeaders = new Headers(session.headers);
    responseHeaders.set('Location', destination(attempt.language, 'details'));
    responseHeaders.append('Set-Cookie', expiredCookie);
    return new Response(null, {status: 303, headers: responseHeaders});
  } catch {
    console.error('Google customer sign-in failed');
    return fail();
  }
}
