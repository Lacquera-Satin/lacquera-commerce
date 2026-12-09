const stickerSlugs = new Set(["bottle-labels","candle-labels","chocolate-labels","circle-stickers","clear-labels","coffee-bag-labels","cosmetic-labels","cotton-paper-stickers","custom-sticker-sheets","envelope-seals","gold-flake-stickers","jar-labels","kiss-cut-stickers","kraft-labels","laid-paper-labels","linen-labels","logo-stickers","packaging-stickers","product-labels","rectangle-stickers","return-address-labels","shimmer-stickers","skincare-labels","soap-labels","square-stickers","thank-you-stickers","washi-paper-stickers","waterproof-labels","wedding-stickers","wine-labels","woodgrain-labels"]);
const libraryGroups = ["forest-gold-edge","navy-silver-line","oval-type-study","pink-oval","silver-on-charcoal","warm-metallic-stack","white-on-white"];
const brandNames = ["aia","aws","bosch","bucherer","chowbus","fendi","wd-40","yamaha"];
export function retiredContent(pathname: string): boolean {
  let p: string;
  try { p = decodeURIComponent(pathname).replace(/\\/g, '/').replace(/\/{2,}/g, '/').toLowerCase(); } catch { return false; }
  if (p === '/library/readme.md' || p === '/library/export-library.py') return true;
  if (p.startsWith('/sticker-artwork/')) return true;
  if (/^\/shop\/img\/bc-laminated-example-0[1-4](?:[.-]|\/|$)/.test(p)) return true;
  if (libraryGroups.some(g => new RegExp('^/library/(?:thumbs/)?'+g+'(?:[./-]|$)').test(p))) return true;
  if (brandNames.some(g => p.startsWith('/brands/'+g) && /^[.\/-]|^$/.test(p.slice(('/brands/'+g).length)))) return true;
  const match = p.match(/^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?stickers-and-labels\/([^/]+)(?:\/|$)/);
  return !!match && stickerSlugs.has(match[1]);
}
