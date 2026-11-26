// Local integration fixture; do not deploy.
import {handleCustomer, type CustomerEnv} from '../server/customer-account';
import {handleStudio} from '../server/studio';
import {handleShop} from '../server/shop';

export default {
  async fetch(request: Request, env: CustomerEnv & {ASSETS: Fetcher}) {
    if (request.headers.has('x-test-ip')) {
      const headers = new Headers(request.headers);
      headers.set('cf-connecting-ip', headers.get('x-test-ip')!);
      request = new Request(request, {headers});
    }
    const url = new URL(request.url);
    if (url.pathname === '/test/outbox') return Response.json(await env.DB.prepare('SELECT recipient,text FROM test_outbox ORDER BY id').all());
    if (url.pathname.startsWith('/api/studio/')) return handleStudio(request, env);
    if (url.pathname.startsWith('/api/shop/')) return handleShop(request, env);
    if (url.pathname.startsWith('/api/customer/')) return handleCustomer(request, env, async (testEnv, mail) => {
      await testEnv.DB.prepare('INSERT INTO test_outbox(recipient,text) VALUES(?,?)').bind(mail.to, mail.text).run();
    });
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<CustomerEnv & {ASSETS: Fetcher}>;
