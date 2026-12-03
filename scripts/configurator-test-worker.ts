// Local integration fixture; do not deploy.
import {handleCustomer, type CustomerEnv} from '../server/customer-account';
import {handleStudio} from '../server/studio';
import {handleShop,paperMass,siteFreightCny} from '../server/shop';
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
  if(url.hostname==='api-m.sandbox.paypal.com'){
    if(url.pathname==='/v1/oauth2/token')return Response.json({access_token:'local-token'});
    if(url.pathname==='/v2/checkout/orders'){
      const body=JSON.parse(String(init?.body));
      const amount=body.purchase_units[0].amount.value;
      return Response.json({id:'LOCALORDER',links:[{rel:'payer-action',href:'https://www.sandbox.paypal.com/pay?amount='+amount}]});
    }
    return new Response('Unexpected PayPal request',{status:500});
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
    if (url.pathname === '/test/site-freight' && request.method === 'POST') {
      const {grams,country}=await request.json<{grams:number;country:string}>();
      return Response.json({quote:siteFreightCny(grams,country)});
    }
    if (url.pathname === '/test/confirm-cotton' && request.method === 'POST') {
      const {paper,size,quantity,confirmed}=await request.json<{paper:string;size:string;quantity:string;confirmed:boolean}>();
      const variant=(globalThis as any).LacqueraPrices.variants[paper];
      variant.confirmed=confirmed;
      if(confirmed)variant.tables[size]={[quantity]:100};
      return Response.json({ok:true});
    }
    if (url.pathname === '/test/outbox') return Response.json(await env.DB.prepare('SELECT recipient,text FROM test_outbox ORDER BY id').all());
    if (url.pathname.startsWith('/api/studio/')) return handleStudio(request, env, request.headers.get('x-test-admin')==='true'?{email:'admin@example.invalid'}:null);
    if (url.pathname.startsWith('/api/shop/')) {
      if(request.headers.get('x-test-paypal')==='true'){
        const headers=new Headers(request.headers);headers.set('origin','https://shop.example.invalid');
        request=new Request('https://shop.example.invalid'+url.pathname+url.search,{method:request.method,headers,body:request.body});
        return handleShop(request,{...env,PAYPAL_ENABLED:'true',PAYPAL_ENV:'sandbox',PAYPAL_RETURN_ORIGIN:'https://shop.example.invalid',PAYPAL_CLIENT_ID:'local-test',PAYPAL_CLIENT_SECRET:'local-test'});
      }
      return handleShop(request, request.headers.get('x-test-stripe')==='true'?{...env,STRIPE_SECRET_KEY:'local-test'}:env);
    }
    if (url.pathname.startsWith('/api/customer/')) return handleCustomer(request, env, async (testEnv, mail) => {
      await testEnv.DB.prepare('INSERT INTO test_outbox(recipient,text) VALUES(?,?)').bind(mail.to, mail.text).run();
    });
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<CustomerEnv & {ASSETS: Fetcher}>;
