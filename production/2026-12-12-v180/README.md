# Lacquera current production snapshot — v180

This directory contains the exact 23 modules serving lacqueras.com, the editable implementation, guarded transforms, original content inputs, tests, evidence and two new product cover images. The old root TypeScript deployment pipeline predates this site. Do not deploy that older checkout over current production.

## Build and checks

Use Node.js 24+, Python 3 and pnpm. Install with `pnpm install --frozen-lockfile --ignore-scripts`, run `python build.py`, then `node --test tests/*.test.mjs`. If Node is outside PATH, set NODE_BINARY. The packaged generated/module-manifest.json lists exact production hashes. The build must reproduce all 23 files. There are 102 local tests, 26 current public account checks and 41 current cotton-payment checks. The v179 content release also has 73 preservation and 115 sticker-restoration checks in evidence. Browser checks covered the public desktop navigation, distinct covers, square product gallery and restored information/recommendations. Real customer login, mail delivery and payment remain unverified.

`deployment/verify-live.mjs` and `deployment/verify-sticker-restoration.mjs` perform public reads and non-order quote/auth-boundary requests. The historical preservation script expects the larger workspace cotton/image reference package; its completed evidence is included. No test emails, live orders or payments were created.

## Contents

- generated/: exact current runtime; entry sticker-entry.mjs. worker.js now includes guarded PayPal failure recovery and fixed-quote total preservation.
- baseline/: v175 runtime and original public information inputs, not a version to redeploy.
- src/, public/, content/: editable account and sticker implementation.
- build.py, integrate.py, harden.py, content_updates.py: guarded build transforms.
- deployment/extract-sticker-content.mjs and make-privacy-page.mjs preserve original content while updating price data/disclosures.
- sticker-assets/: two new square and custom-shape lossless WebP covers. The image service retains all 62 prior files; asset-manifest.json lists all 64 paths and Cloudflare asset hashes. Prior image source packages remain separate. No prior image or scene was deleted.
- generated/release.sql: additive account schema already applied in production; this restoration has no new database migration.

## Release preservation

Fetch the active deployment, all modules and bindings before every production change. Preserve all 14 bindings, the ASSETS namespace, Worker-first handling, STICKER_ASSETS production service, compatibility date 2026-05-22, nodejs_compat, observability and email/fetch handlers. Inherit secret bindings; never read or regenerate CUSTOMER_LIFECYCLE_KEY. A code rollback does not roll back D1 business data.

Google code remains disabled. The owner has created the Cloud project and Auth application, but the Web OAuth client is still missing. Configure GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET and GOOGLE_OAUTH_ENABLED only through secure Cloudflare bindings, then validate. Origin: https://lacqueras.com. Redirect: https://lacqueras.com/api/customer/google/callback. Never commit credential values.

The v178 candidate was staged but never deployed. v180 is current; the code rollback baseline is v179. A separate reviewed integration is still required to align the old repository root build. This snapshot does not change that root entry point.

## Payment recovery in v180

Payment funding declines return an actionable code and restart the buyer funding selection, instead of a generic pending message. A hosted PayPal fallback is available if the SDK fails to load. Uncertain capture outcomes are looked up before retrying. Fixed product/PVC quotations retain their agreed amount; ordinary first-order promotion logic stays in place. tests/paypal-checkout.test.mjs exercises 40 cotton payment combinations, fixed quotation replay, funding declines and uncertain outcomes. These use a mocked provider, not real charges. No customer case data or credential values are included.
