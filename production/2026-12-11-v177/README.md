# Lacquera production snapshot — v177

This directory reproduces the 21 modules serving lacqueras.com on 2026-12-11. The repository root TypeScript source and its old deployment scripts predate the current site. Do not deploy the root checkout over this snapshot.

## Layout and verification

- `generated/`: exact production module contents and SHA-256 manifest. Entry point: `sticker-entry.mjs`.
- `baseline/`: v175 modules and public assets used as input to the guarded account-lifecycle transforms.
- `src/`, `public/`, `build.py`, `integrate.py`, `harden.py`: editable account implementation and integration transforms.
- `generated/release.sql`: additive v176 account schema and category seeds, already applied in production. It preserves existing customer IDs and owner-edited categories.
- `evidence/`: 87 local tests, 24 public checks, 73 price/image checks and release limitations. Real delivery, live customer checkout and customer-signed-in order screens remain unverified.

Use Node.js 24 or newer, Python 3 and pnpm. Run `pnpm install --frozen-lockfile --ignore-scripts`, `python build.py`, then `node --test tests/*.test.mjs`. Set `NODE_BINARY` to the Node.js executable if it is not on PATH. `node deployment/verify-live.mjs` performs read-only public checks plus anonymous validation/price requests, without creating accounts, orders, payments or mail.

## Release rules

There is intentionally no automatic deploy command. Before any release, fetch the active deployment, complete modules and current bindings. Compare their hashes against the expected baseline. Upload the complete module set with the existing ASSETS namespace and Worker-first handling retained. Preserve the STICKER_ASSETS production service and all current bindings; inherit secret values without reading them. In particular, **never regenerate CUSTOMER_LIFECYCLE_KEY**, because existing encrypted mail events depend on it.

Keep `email` and `fetch` handlers, compatibility date `2026-05-22`, `nodejs_compat`, existing usage model, observability, and asset routing. A code rollback does not revert D1 business data. The publication record lists the prior version for rollback.

Google code is prepared but disabled. External owner configuration is still required: GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, and GOOGLE_OAUTH_ENABLED=true. Credentials belong in Cloudflare bindings only, never in this public repository or chat. The approved redirect is `https://lacqueras.com/api/customer/google/callback`.

This snapshot is a recovery and continuation baseline. Moving the old root build pipeline onto the current implementation requires a separate reviewed integration; merging this archive alone does not change the root build entry.
