import {type ShopEnv, ppToken} from './shop';

type Binding = {clientId: string; iv: string; ciphertext: string};
const encode = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const decode = (value: string) => Uint8Array.from(atob(value), c => c.charCodeAt(0));

export async function settingsKey(env: {PAYMENT_SETTINGS_KEY?:string}) {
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
  try { encryptionKey = await settingsKey(env); } catch { return fail('Set the PAYMENT_SETTINGS_KEY Worker secret before binding PayPal.',503); }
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
  const secret = await crypto.subtle.decrypt({name:'AES-GCM', iv:decode(saved.iv)}, await settingsKey(env), decode(saved.ciphertext));
  return {...env, PAYPAL_ENABLED:'true', PAYPAL_RETURN_ORIGIN:'https://lacqueras.com', PAYPAL_ENV:'live', PAYPAL_CLIENT_ID:saved.clientId, PAYPAL_CLIENT_SECRET:new TextDecoder().decode(secret)};
}

export async function sandboxTest(request: Request, input: Record<string,unknown>) {
  const fail = (error: string, status = 400) => Response.json({error}, {status});
  const clientId = String(input.clientId || '').trim(), secret = String(input.secret || '').trim();
  if (![clientId, secret].every(v => /^[A-Za-z0-9._-]{8,512}$/.test(v))) return fail('Enter your sandbox app credentials.');
  const token = await ppToken({PAYPAL_ENV:'sandbox', PAYPAL_CLIENT_ID:clientId, PAYPAL_CLIENT_SECRET:secret});
  if (!token) return fail('Check the sandbox Client ID and Secret.',422);
  const base = 'https://api-m.sandbox.paypal.com/v2/checkout/orders';
  const headers = {Authorization:'Bearer ' + token, 'Content-Type':'application/json'};
  if (input.action === 'create') {
    const returnUrl = new URL('/studio/#payments', request.url).href;
    const res = await fetch(base, {method:'POST', headers, signal:AbortSignal.timeout(15000), body:JSON.stringify({
      intent:'CAPTURE', purchase_units:[{custom_id:'lacquera-studio-test',amount:{currency_code:'USD',value:'1.00'}}],
      payment_source:{paypal:{experience_context:{shipping_preference:'NO_SHIPPING',user_action:'PAY_NOW',return_url:returnUrl,cancel_url:returnUrl}}}
    })});
    if (!res.ok) return fail('PayPal could not create the sandbox order.',502);
    const order = await res.json() as {id:string;links:{rel:string;href:string}[]};
    const approval = order.links?.find(link => ['payer-action','approve'].includes(link.rel))?.href;
    if (!approval || new URL(approval).origin !== 'https://www.sandbox.paypal.com') return fail('Sandbox approval link unavailable.',502);
    return Response.json({orderId:order.id, approval});
  }
  const id = String(input.orderId || '');
  if (input.action !== 'capture' || !/^[A-Z0-9]{8,32}$/.test(id)) return fail('Invalid sandbox order.');
  const url = base + '/' + id;
  const lookup = await fetch(url,{headers,signal:AbortSignal.timeout(10000)});
  if (!lookup.ok) return fail('Sandbox order unavailable.',422);
  type Result = {status:string;purchase_units?:{custom_id?:string;amount?:{currency_code:string;value:string};payments?:{captures?:{id:string;status:string;amount:{currency_code:string;value:string}}[]}}[]};
  let order = await lookup.json() as Result;
  const unit = order.purchase_units?.[0];
  if (order.purchase_units?.length !== 1 || unit?.custom_id !== 'lacquera-studio-test' || unit.amount?.currency_code !== 'USD' || unit.amount.value !== '1.00') return fail('This order is not a Studio sandbox test.');
  if (order.status === 'APPROVED') {
    const capture = await fetch(url+'/capture',{method:'POST',headers:{...headers,'PayPal-Request-Id':'studio-test-'+id,Prefer:'return=representation'},body:'{}',signal:AbortSignal.timeout(15000)});
    if (!capture.ok) return fail('Capture could not be confirmed. Check the order again.',502);
    order = await capture.json() as Result;
  }
  const capture = order.purchase_units?.[0]?.payments?.captures?.[0];
  if (order.status !== 'COMPLETED' || capture?.status !== 'COMPLETED' || capture.amount.currency_code !== 'USD' || capture.amount.value !== '1.00') return fail('Approve the payment with your sandbox buyer account first.',409);
  return Response.json({captureId:capture.id});
}
