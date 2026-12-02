// Local integration fixture; do not deploy.
import {handleCustomer, type CustomerEnv} from '../server/customer-account';
import {handleStudio} from '../server/studio';
import {handleShop,paperMass} from '../server/shop';
import {saveFourPx} from '../server/four-px';

const originalFetch=globalThis.fetch;
globalThis.fetch=async (input,init)=>{
  const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url);
  if(url.hostname==='open.4px.com'){
    const parcel=JSON.parse(String(init?.body));
    if(parcel.recipient_post_code==='FAIL')return new Response('unavailable',{status:503});
    return Response.json({result:'1',data:[{logistics_product_code:'test',lump_sum_fee:Number(parcel.weight)*0.7}]});
  }
  if(url.hostname==='api.frankfurter.dev')return Response.json({rates:{CNY:7}});
  if(url.hostname==='api.stripe.com'){
    const form=new URLSearchParams(String(init?.body));
    const cents=Array.from(form.entries()).filter(([key])=>key.endsWith('[unit_amount]')).reduce((sum,[,value])=>sum+Number(value),0);
    return Response.json({id:'local-session',url:'https://example.invalid/pay?cents='+cents});
  }
  return originalFetch(input,init);
};

export default {
  async fetch(request: Request, env: CustomerEnv & {ASSETS: Fetcher}) {
    if (request.headers.has('x-test-ip')) {
      const headers = new Headers(request.headers);
      headers.set('cf-connecting-ip', headers.get('x-test-ip')!);
      request = new Request(request, {headers});
    }
    const url = new URL(request.url);
    if (url.pathname === '/test/setup' && request.method === 'POST') {
      await (await saveFourPx(env,'local-test','local-secret')).run();
      return Response.json({ok:true});
    }
    if (url.pathname === '/test/paper-mass' && request.method === 'POST') return Response.json({mass:paperMass(await request.json())});
    if (url.pathname === '/test/outbox') return Response.json(await env.DB.prepare('SELECT recipient,text FROM test_outbox ORDER BY id').all());
    if (url.pathname.startsWith('/api/studio/')) return handleStudio(request, env, request.headers.get('x-test-admin')==='true'?{email:'admin@example.invalid'}:null);
    if (url.pathname.startsWith('/api/shop/')) return handleShop(request, request.headers.get('x-test-stripe')==='true'?{...env,STRIPE_SECRET_KEY:'local-test'}:env);
    if (url.pathname.startsWith('/api/customer/')) return handleCustomer(request, env, async (testEnv, mail) => {
      await testEnv.DB.prepare('INSERT INTO test_outbox(recipient,text) VALUES(?,?)').bind(mail.to, mail.text).run();
    });
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<CustomerEnv & {ASSETS: Fetcher}>;
