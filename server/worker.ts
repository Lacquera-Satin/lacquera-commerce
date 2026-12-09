import {receiveEmail} from './inbox-email';
import {handleStudio} from './studio';
import {handleAuth, identity, type AuthEnv} from './auth';
import type {NotifyEnv} from './notify';
import {handleShop, REDIRECTS, type ShopEnv} from './shop';
import {handleCustomer, type CustomerEnv} from './customer-account';
import {retiredContent} from './retired-content';
import {handlePublicPricing} from './public-pricing';
type Env = AuthEnv & NotifyEnv & ShopEnv & CustomerEnv & {ASSETS: Fetcher};
export default {
  email: receiveEmail,
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (retiredContent(url.pathname)) {
      return new Response('Not found.', {status: 404, headers: {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}});
    }
    if (url.hostname === 'www.lacqueras.com' || (url.protocol === 'http:' && !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))) {
      if (url.hostname === 'www.lacqueras.com') url.hostname = 'lacqueras.com';
      url.protocol = 'https:';
      return Response.redirect(url.href, 308);
    }
    const moved = REDIRECTS[url.pathname];
    if (moved && request.method === 'GET') return Response.redirect(new URL(moved + url.search, url.origin).href, 301);
    try {
      let response: Response;
      const publicPricing = await handlePublicPricing(request);
      if (publicPricing) {
        response = publicPricing;
      } else if (url.pathname.startsWith('/api/customer/')) {
        response = await handleCustomer(request, env);
      } else if (url.pathname.startsWith('/api/shop/')) {
        response = await handleShop(request, env as Env & {DB?: D1Database}, ctx);
      } else if (url.pathname === '/admin/login/submit' && request.method === 'POST') {
        const form = await request.formData();
        const authRequest = new Request(new URL('/api/studio/login', request.url), {
          method: 'POST',
          headers: {'Content-Type': 'application/json', Origin: url.origin},
          body: JSON.stringify({
            email: form.get('email') || '',
            password: form.get('password') || '',
            activation: form.get('activation') || '',
          }),
        });
        const authResponse = await handleAuth(authRequest, env, 'login');
        if (!authResponse || !authResponse.ok) {
          response = authResponse || Response.json({error: 'Unable to sign in.'}, {status: 400});
        } else {
          response = new Response(null, {
            status: 303,
            headers: {
              Location: '/studio/?session=' + Date.now(),
              'Cache-Control': 'no-store, private',
              ...(authResponse.headers.get('Set-Cookie') ? {'Set-Cookie': authResponse.headers.get('Set-Cookie')!} : {}),
            },
          });
        }
      } else if (url.pathname === '/admin' || url.pathname === '/admin/' || url.pathname === '/studio' || url.pathname === '/studio/') {
        const admin = await identity(request, env);
        response = admin
          ? await env.ASSETS.fetch(new Request(new URL('/admin/', request.url).href, request))
          : await env.ASSETS.fetch(new Request(new URL('/admin/login/', request.url).href, request));
      } else if (url.pathname.startsWith('/api/studio/')) {
        if (!env.DB) return Response.json({error: 'The studio is temporarily unavailable.'}, {status: 503});
        const action = url.pathname.slice('/api/studio/'.length).replace(/\/$/, '');
        const authResponse = await handleAuth(request, env, action);
        if (authResponse) {
          authResponse.headers.set('X-Content-Type-Options', 'nosniff');
          authResponse.headers.set('Referrer-Policy', 'no-referrer');
          authResponse.headers.set('X-Frame-Options', 'SAMEORIGIN');
          authResponse.headers.set('Cache-Control', 'no-store, private');
          authResponse.headers.set('X-Robots-Tag', 'noindex, nofollow');
          return authResponse;
        }
        // Only this server-side identity is trusted. Incoming oai-* headers are never credentials.
        response = await handleStudio(request, env, action.startsWith('admin/') ? await identity(request, env) : null, ctx);
      } else if (url.pathname.startsWith('/api/')) {
        response = Response.json({error: 'Not found.'}, {status: 404});
      } else {
        response = await env.ASSETS.fetch(request);
      }
      const result = new Response(response.body, response);
      result.headers.set('X-Content-Type-Options', 'nosniff');
      result.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
      result.headers.set('X-Frame-Options', 'SAMEORIGIN');
      if ((result.headers.get('Content-Type') || '').toLowerCase().startsWith('text/html')) {
        // HTML is the routing shell; never let an edge retain a retired homepage or opening.
        result.headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
        result.headers.set('CDN-Cache-Control', 'no-store');
        result.headers.set('X-Lacquera-Opening', 'v41');
      }
      if (url.pathname.startsWith('/admin') || url.pathname === '/studio' || url.pathname === '/studio/' || url.pathname.startsWith('/api/')) {
        result.headers.set('Cache-Control', 'no-store, private');
        result.headers.set('Referrer-Policy', 'no-referrer');
        result.headers.set('X-Robots-Tag', 'noindex, nofollow');
      }
      return result;
    } catch {
      // Do not log request bodies, session cookies or customer messages.
      console.error('Studio request failed');
      return Response.json({error: 'The studio is temporarily unavailable. Please contact us by email or WhatsApp.'}, {status: 503, headers: {'Cache-Control': 'no-store'}});
    }
  }
} satisfies ExportedHandler<Env>;
