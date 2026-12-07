# Lacquera v42: full product catalogue, one-page checkout, mega menu, GEO

Builds on v41 (apply v41 first) and the notification patch (server/notify.ts must exist).

## What it adds
- **Catalogue from the owner's 4 Excel price books** (`data/price-books/*.xlsx`) → `public/shop/catalog.json`.
  31 products: 5 business-card materials, 5 cards/postcards, 9 flyers/brochures, 12 stickers/labels.
- **One pricing engine** `public/shop/pricing.mjs`, used by product pages, cart AND the Worker. Verified against
  every default price written in the Excel files (26/26 exact) and the factory example 200×295 mm = $130.39.
- **51 static pages** with real prices in HTML (crawlable): product pages, 4 category hubs, `/shop/`, `/prices/`,
  `/help/`, 12 guides under `/guides/`, plus `/checkout/` and `/order/thanks/` (noindex).
- **New header** (two rows: logo/search/account/cart/sample kit + category bar with mega panels) on new AND old pages.
  Removes the public "Admin Dashboard" link that the old menu exposed.
- **Order flow**: defaults pre-selected → price shown per quantity → "Order now" → one-page checkout (no account,
  artwork optional) → order lands in the existing studio inbox + phone alert. Optional Stripe "pay now".
- **GEO**: JSON-LD (Product/AggregateOffer, FAQPage, HowTo, BreadcrumbList, Article, ItemList), answer-first
  paragraphs with concrete prices, `llms.txt`, `llms-full.txt`, `robots.txt` allowing AI crawlers,
  `sitemap-shop.xml`, IndexNow key + ping script, site search index.
- **Images**: 36 code-drawn product mockups in `public/shop/img/` (placeholders, replace with photos/AI images of
  the same filename), and `scripts/fill-missing-images.py` that draws a stand-in for ANY referenced image that is
  missing anywhere in `public/`.

## Files
```
data/price-books/{business-cards,cards,flyers,stickers}.xlsx   source of truth (owner edits these)
scripts/build-catalog.py      xlsx -> public/shop/catalog.json
scripts/price-dump.mjs        price tables for static pages (runs pricing.mjs; Node 22)
scripts/build-shop.py         all v42 pages, sitemap-shop.xml, llms*.txt, search index
scripts/make-images.py        product mockups -> public/shop/img/*.jpg
scripts/apply-v42.py          puts the v42 header on legacy pages (idempotent)
scripts/fill-missing-images.py stand-ins for missing images (never overwrites)
scripts/indexnow.mjs          ping IndexNow after deploy
public/shop/{catalog.json,pricing.mjs,shop.js,shop.css,settings.json,search-index.json,img/}
public/{business-cards/*,cards-and-postcards/,flyers-and-brochures/,stickers-and-labels/,shop/,prices/,help/,guides/,checkout/,order/}
public/{robots.txt,llms.txt,llms-full.txt,sitemap-shop.xml,1e1f6ab1a93d83bbdf5506efca0802ca.txt}
server/shop.ts                POST /api/shop/order, POST /api/shop/stripe-webhook, REDIRECTS map
server/worker.ts              Worker routes for Studio, auth, notifications and shop ordering
migrations/0042_shop_orders.sql
```
`public/business-cards/index.html` is REPLACED by the new category hub (old sub-pages foil/letterpress/... are kept
and linked from the menu). If you want to keep the old hub, delete that one file before deploying.

## Apply
1. Copy everything into the project root (same paths). The current `server/worker.ts` already includes the
   Studio/auth/notification and shop routes; do not apply an old diff over it.
2. D1 migration: `npx wrangler d1 execute <DB_NAME> --remote --file migrations/0042_shop_orders.sql`
   (DB name is in wrangler.jsonc; the binding is `DB`).
3. Build, in this order (append to the `content` script AFTER apply-v41.py):
   ```
   python3 scripts/build-catalog.py && python3 scripts/build-shop.py && python3 scripts/apply-v42.py
   ```
   `make-images.py` only when images should be regenerated (it overwrites public/shop/img/).
   `fill-missing-images.py --list` first; then run it without --list if the list is what you expect.
4. Robots/sitemap: if the project already has `public/robots.txt`, replace it with the v42 one. If it has
   `public/sitemap.xml`, keep it; v42 pages are in `sitemap-shop.xml` (referenced from robots.txt). Otherwise copy
   `sitemap-shop.xml` to `sitemap.xml` as well.
5. `npx tsc --noEmit` then deploy as usual. Then `node scripts/indexnow.mjs`.

Checked here: tsc passes (workers-types 4.20260515.1, TS 5.9.3); the order endpoint was run against SQLite with
the real chat tables: valid order 201, wrong quantity 400, bad email 400, foreign Origin 403, client-sent totals
ignored, duplicate submit returns the same order, Stripe webhook rejects bad signatures and marks paid on good ones.
Pages checked in Chromium at 1440 px and 390 px: no JS errors; configurator, finishes, cart, checkout render.
The cotton configurator keeps quantity, price and artwork actions below the left preview.
Its compact right-hand panels mark size, paper, corners and printing as required;
finishes use an optional disclosure containing only catalogue-supported choices.
The original selects remain the source of truth behind keyboard-accessible corner/ink radio choices.
The desktop left column is sticky only through the fifth panel and scrolls internally
when necessary so price/artwork controls cannot be clipped; mobile uses normal document flow,
with the five option panels before the full quotation and artwork actions.
Reset selections clears options and artwork state within the selected material, retaining the French locale.
Cotton stock and finishing use the supplied workbook rates in `public/cotton-pricing.js`, with a single
12% markup before rounding the configured product total. Unsupported combinations still need a quote.
Sticker quotes require an explicit combined-quantity tier; coated-paper gloss/matte film is included,
and sparkle film is unavailable. Shipping and tax do not receive the product markup.
The cotton preview fits its entire 3D card and shadow inside a reserved stage between the label and flip
controls. Size/viewport changes recompute the scale; every flip and gentle hover tilt stays inside that
stage without changing the card's aspect ratio. Switching material restores the original preview DOM.

## Product detail sections
`python3 scripts/build-product-details.py` refreshes the overview, artwork guidance, archive examples and
section navigation on 38 catalogue products and five legacy business-card pages, including the four English
region variants (215 pages). Each has a separate, visible **More to print** grid immediately before the
footer, in addition to existing related products. The shared `/configure/` page includes this grid too
(216 pages total). Category-aware recommendations use actual product images, names and short catalogue
descriptions, exclude the current category, retain regional product URLs and do not display prices.
Published pricing, options, specifications and FAQs are retained. `npm run content` runs this enhancement last.
`python3 scripts/verify-product-details.py` checks complete card coverage, regional links, images, anchors and regeneration.
With a local Worker running, `node scripts/verify-product-details.mjs` checks representative desktop/mobile
pages, actual image loads (including the original related-product cards), bottom placement and navigation
below the live header; set `PRODUCT_TEST_URL` for another preview.

## Secrets / owner settings
- Shipping: carts containing cotton configurator cards use the site's own estimated rates, not a carrier quote.
  Combined paper weight includes 300 g packaging once; stickers use 157 g/m². Billable weight rounds up to 50 g,
  with a 3 kg maximum. Parcel dimensions are unavailable, so volumetric weight is not included. Unsupported
  destinations or weights block the quote. Other carts retain the live site's free-shipping, zone-rate overrides
  and self-managed tariff (including its published inclusive weight boundaries); no checkout freight calls 4PX.
- Carts containing PVC use the supplied PVC tariff, actual combined item weight, and 350 g packaging once.
  PVC stock weights are 450, 1000 and 1260 g/m² for 0.38, 0.76 and 0.84 mm respectively.
  The tariff rounds up to 1 g; above 3 kg it uses the final band at the actual weight. Non-US destinations
  receive a 5% surcharge. Unsupported items or destinations cannot be estimated.
- Sample kits are free and contain approximately 36 types of cards. Each complete kit, including its packaging,
  weighs 350 g; carts containing kits add other product weights without a second packaging allowance.
  Such carts use the same tariff and respect the studio's sample availability setting.
- Checkout artwork: PDF, PNG and JPEG files up to 4 MiB each are stored in D1. Front and optional back files and
  notes are associated with the order; authenticated administrators can download them from the order list.
- Stripe (optional): Cloudflare secrets `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`; webhook endpoint
  `https://lacqueras.com/api/shop/stripe-webhook`, event `checkout.session.completed`; then set
  `"payments": {"stripe": true}` in settings.json and rebuild. "Pay now" appears only when shipping is known and no
  line is "priced at proof".
- Price changes: edit the Excel → run step 3 → deploy. Never edit catalog.json by hand.

## Rollback
Cloudflare → Workers & Pages → lacquera-studio → Deployments → previous version. The D1 table is additive.

## Local checks
`npm test` starts the full Worker with a disposable local D1 database and generated test activation.
It does not require `private/local-test.json`, production secrets, or an existing dev server, and removes its
temporary database afterward. `npm run audit:version` accepts the homepage's bundled opening styles.
The Node-only PayPal and studio workflow checks use `scripts/node-test-bundle.mjs`; SMTP socket
connections throw explicitly in this harness and must be checked in the Worker runtime.
Artwork checks retain free online design and separately quoted studio design scope; no fixed design fee is assumed.
