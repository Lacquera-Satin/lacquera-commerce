import catalog from './private-pricing/catalog.json';
// @ts-ignore private, pure pricing engine
import {PRODUCTS, quote, round2} from './private-pricing/pricing.mjs';
import {priceConfig} from './config-price';

// Only calculated customer totals leave the Worker. Source tables never do.
export async function handlePublicPricing(request: Request): Promise<Response | null> {
  const pathname = new URL(request.url).pathname;
  if (!['/api/shop/price', '/api/shop/config-price'].includes(pathname)) return null;
  const headers = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'};
  if (request.method !== 'POST') return Response.json({error: 'Method not allowed.'}, {status: 405, headers: {...headers, Allow: 'POST'}});
  if (Number(request.headers.get('Content-Length') || 0) > 100000) return Response.json({error: 'Request too large.'}, {status: 413, headers});
  try {
    const text = await request.text();
    if (text.length > 100000) return Response.json({error: 'Request too large.'}, {status: 413, headers});
    const body = JSON.parse(text);
    if (pathname.endsWith('/config-price')) {
      const result = priceConfig(body.sel);
      const knownSubtotal = round2(result.lines.reduce((sum, line) => sum + (line.amount || 0), 0));
      return Response.json({...result, total: result.ok ? result.total : knownSubtotal,
        qty: body.sel?.designQuantities ? result.qty : Number(body.sel?.quantity) * Number(body.sel?.designs || 1)}, {headers});
    }
    if (!Array.isArray(body.selections) || body.selections.length > 100) throw Error('Choose valid product selections.');
    const results = body.selections.map((item: {id: string; sel: unknown}) => {
      if (!item || typeof item.id !== 'string' || !Object.hasOwn(PRODUCTS, item.id) || !item.sel || typeof item.sel !== 'object' || Array.isArray(item.sel) || JSON.stringify(item.sel).length > 5000) throw Error('Choose valid product selections.');
      return quote(catalog, item.id, item.sel);
    });
    return Response.json({results}, {headers});
  } catch {
    return Response.json({error: 'Choose valid product selections.'}, {status: 400, headers});
  }
}
