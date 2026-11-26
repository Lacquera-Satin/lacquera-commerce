// Isolated local test fixture; never included in the production Worker.
import {createLocalJWKSet, exportJWK, generateKeyPair, SignJWT} from 'jose';
import {handleCustomerGoogle} from '../server/customer-google';
import {handleCustomer, type CustomerEnv} from '../server/customer-account';
import {customerRandomToken, customerTokenHash} from '../server/customer-credentials';

const keys = generateKeyPair('RS256', {extractable: true}).then(async pair => {
  const jwk = await exportJWK(pair.publicKey);
  jwk.kid = 'test-key'; jwk.alg = 'RS256';
  return {pair, jwks: createLocalJWKSet({keys: [jwk]})};
});

export default {
  async fetch(incoming: Request, env: CustomerEnv) {
    const url = new URL(incoming.url);
    if (url.pathname === '/test/account' && incoming.method === 'POST') {
      const {email} = await incoming.json<{email: string}>();
      const id = crypto.randomUUID(), token = customerRandomToken(), now = Date.now();
      await env.DB.batch([
        env.DB.prepare('INSERT INTO customer_accounts(id,email,password_hash,password_salt,password_iterations,email_verified_at,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').bind(id, email, customerRandomToken(), customerRandomToken(), 100000, now, now, now),
        env.DB.prepare('INSERT INTO customer_sessions(token_hash,customer_id,created_at,expires_at) VALUES(?,?,?,?)').bind(await customerTokenHash(token), id, now, now + 86400000),
      ]);
      return Response.json({id, cookie: `lacquera_customer=${token}`});
    }
    if (url.pathname === '/test/identities') return Response.json(await env.DB.prepare('SELECT google_sub,customer_id FROM customer_google_identities ORDER BY google_sub').all());
    if (url.pathname === '/test/expire' && incoming.method === 'POST') {
      const {state} = await incoming.json<{state: string}>();
      await env.DB.prepare('UPDATE customer_google_attempts SET expires_at=0 WHERE state_hash=?').bind(await customerTokenHash(state)).run();
      return Response.json({ok: true});
    }
    if (url.pathname === '/test/disabled') {
      return handleCustomerGoogle(new Request('https://lacqueras.com/api/customer/google/status'), {...env, GOOGLE_OAUTH_ENABLED: 'false'}, 'status');
    }
    if (!url.pathname.startsWith('/api/customer/')) return new Response('Not found', {status: 404});
    const requestHeaders = new Headers(incoming.headers);
    if (incoming.headers.has('x-test-ip')) requestHeaders.set('cf-connecting-ip', incoming.headers.get('x-test-ip')!);
    const request = new Request(new URL(url.pathname + url.search, 'https://lacqueras.com'), {method: incoming.method, headers: requestHeaders, body: incoming.body});
    if (!url.pathname.startsWith('/api/customer/google/')) return handleCustomer(request, env, async () => {});
    const {pair, jwks} = await keys;
    const fakeFetch: typeof fetch = async (_url, init) => {
      const form = new URLSearchParams(String(init?.body));
      const input = JSON.parse(atob(form.get('code') || ''));
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(form.get('code_verifier') || '')));
      const actual = btoa(String.fromCharCode(...digest)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
      if (actual !== input.challenge || form.get('redirect_uri') !== 'https://lacqueras.com/api/customer/google/callback') return new Response(null, {status: 400});
      const now = Math.floor(Date.now() / 1000);
      const payload = {iss: 'https://accounts.google.com', aud: env.GOOGLE_OAUTH_CLIENT_ID!, sub: 'google-sub', email: 'google@example.invalid', email_verified: true, iat: now, exp: now + 300, nonce: input.nonce, ...input.claims};
      const signingKey = input.badSignature ? (await generateKeyPair('RS256')).privateKey : pair.privateKey;
      const token = await new SignJWT(payload).setProtectedHeader({alg: 'RS256', kid: 'test-key'}).sign(signingKey);
      return Response.json({id_token: token});
    };
    return handleCustomerGoogle(request, env, url.pathname.slice('/api/customer/google/'.length), {fetch: fakeFetch, keys: jwks});
  },
} satisfies ExportedHandler<CustomerEnv>;
