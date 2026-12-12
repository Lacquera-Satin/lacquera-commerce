export function stickerHandler(original, paths) {
  const allowed=new Set(paths);
  return {
    ...original,
    async fetch(request,env,ctx) {
      const url=new URL(request.url);
      if(url.protocol==='https:' && url.hostname==='lacqueras.com' && ['GET','HEAD'].includes(request.method) && allowed.has(url.pathname) && env.STICKER_ASSETS) {
        try {
          const headers=new Headers(request.headers);
          headers.delete('Cookie');headers.delete('Authorization');
          const response=await env.STICKER_ASSETS.fetch(new Request(request,{headers}));
          if(response.ok || response.status===304) {
            const result=new Response(response.body,response);
            result.headers.set('Cache-Control',/\.(?:js|json)$/.test(url.pathname)?'public, max-age=0, must-revalidate':'public, max-age=600, must-revalidate');
            result.headers.set('X-Content-Type-Options','nosniff');
            result.headers.set('Referrer-Policy','strict-origin-when-cross-origin');
            result.headers.set('X-Frame-Options','SAMEORIGIN');
            result.headers.set('X-Lacquera-Stickers','20261210-v2');
            return result;
          }
        } catch {
          console.warn(JSON.stringify({event:'sticker_asset_fallback'}));
        }
      }
      return original.fetch.call(original,request,env,ctx);
    }
  };
}
