import {type ShopEnv, ppToken} from './shop';

type Binding = {clientId: string; iv: string; ciphertext: string};
const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const decode = (value: string) => Uint8Array.from(atob(value), c => c.charCodeAt(0));

async function key(env: ShopEnv) {
  const bytes = decode(env.PAYMENT_SETTINGS_KEY || '');
  if (bytes.length !== 32) throw new Error('Payment encryption key unavailable');
  return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt','decrypt']);
}

async function binding(env: ShopEnv): Promise<Binding | null> {
  const row = await env.DB!.prepare("SELECT value FROM studio_settings WHERE key='paypal_live_binding'").first<{value: string}>();
  return row ? JSON.parse(row.value) : null;
}

export async function paymentSettings(request: Request, env: ShopEnv, input?: Record<string,unknown>) {
  const saved = await binding(env);
  if (request.method === 'GET') {
    return Response.json({connected: !!saved || !!(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET),
      mode: saved ? 'live' : env.PAYPAL_ENV || 'live', clientId: saved?.clientId || env.PAYPAL_CLIENT_ID || ''});
  }
  const clientId = String(input?.clientId || '').trim();
  const secret = String(input?.secret || '').trim();
  const fail = (error: string, status: number) => Response.json({error}, {status});
  if (![clientId, secret].every(v => /^[A-Za-z0-9._-]{8,512}$/.test(v))) return fail('Enter the live PayPal app credentials.',400);
  let encryptionKey: CryptoKey;
  try { encryptionKey = await key(env); } catch { return fail('Set the PAYMENT_SETTINGS_KEY Worker secret before binding PayPal.',503); }
  const token = await ppToken({...env, PAYPAL_ENV:'live', PAYPAL_CLIENT_ID:clientId, PAYPAL_CLIENT_SECRET:secret});
  if (!token) return fail('PayPal could not verify these live credentials.',422);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt({name:'AES-GCM', iv}, encryptionKey, new TextEncoder().encode(secret));
  const value = JSON.stringify({clientId, iv: encode(iv), ciphertext: encode(new Uint8Array(encrypted))});
  await env.DB!.prepare("INSERT INTO studio_settings(key,value) VALUES('paypal_live_binding',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(value).run();
  return Response.json({connected:true, mode:'live', clientId});
}

export async function checkoutEnv(env: ShopEnv): Promise<ShopEnv> {
  const saved = await binding(env);
  if (!saved) return env;
  const secret = await crypto.subtle.decrypt({name:'AES-GCM', iv:decode(saved.iv)}, await key(env), decode(saved.ciphertext));
  return {...env, PAYPAL_ENABLED:'true', PAYPAL_RETURN_ORIGIN:'https://lacqueras.com', PAYPAL_ENV:'live', PAYPAL_CLIENT_ID:saved.clientId, PAYPAL_CLIENT_SECRET:new TextDecoder().decode(secret)};
}
