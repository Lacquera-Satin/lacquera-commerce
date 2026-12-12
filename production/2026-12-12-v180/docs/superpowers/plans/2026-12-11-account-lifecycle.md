# Account and Lifecycle Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Complete email account flows, durable welcome messages, real first-order discount and the all-products entry while preparing Google for final owner configuration.

**Architecture:** An additive auth/lifecycle module integrates with existing customer authentication, verified ownership boundaries and checkout. Keep account identities and legacy password checks; add sidecar bcrypt credentials, token/outbox/cart/category/promotion state. Public UI overrides transform the actual current login/account/checkout/admin entry points rather than older snapshots.

**Tech Stack:** Current Cloudflare Worker ES modules, D1 SQLite, Web Crypto, pinned bcryptjs 3.0.3, existing vanilla JS and Node 24/jsdom tests.

**Spec:** `docs/superpowers/specs/account-lifecycle.md`

## Global Constraints

- v175 is current baseline; preserve 11 modules unless specifically integrated.
- No account/order deletion or identity migration; no secrets in code/files/tool output.
- Email/magic/reset responses must not reveal account existence; historical data remains verified-only.
- 30-day sessions; 24-hour confirmation; 15-minute login/reset; max 5 mail sends/email/IP/hour.
- Promotion is 15% of goods, never freight/tax, server enforced and concurrency safe.
- No real customer emails/payments/orders during tests. No image generation until website work done.

## Review Focus

- Pending signup using another person's email cannot read/claim historical orders or spend verified promotions.
- Concurrent one-time token use, password resets and session insertion cannot mint a stale session.
- Provider timeout/retries cannot send an old or duplicate welcome after idempotency expiration.
- Concurrent carts, checkout retries and two first-order requests cannot lose items or redeem twice.
- Unconfigured Google, legacy links/hashes, localized return paths and cancelled OAuth preserve usable access.

### Task 1: Core email auth and password/session compatibility

**Files:** `src/customer-auth.mjs`, `src/passwords.mjs`, `schema.sql`, `tests/database.mjs`, `tests/customer-auth.test.mjs`; package pinned bcrypt vendor through builder.

**Interfaces:** `authAction(request,env,action,input,deps)` → Response|null; `accountSession(request,db)` → minimal identity with verified flag; `startSession(request,db,account,expectedCredential)`; dependencies provide existing cookie/hash/password/legacy functions and controlled delivery.

- [ ] Write failing SQLite tests for one-page signup, pending session, no overwrite, hourly limits, single-use confirm/magic/reset, legacy password compatibility and reset/login races. Expect failures before code.
- [ ] Implement additive tables and bcrypt sidecar; secure token/session transitions and legacy fallback. New unverified session never weakens existing verified identity helper.
- [ ] Run auth tests including real bcrypt verify and replay/concurrency cases; expect green. Commit and ledger.

### Task 2: Durable branded lifecycle and cart merge

**Files:** `src/lifecycle-mail.mjs`, `src/customer-cart.mjs`, `public/cart-sync.mjs`, `tests/lifecycle-mail.test.mjs`, `tests/cart.test.mjs`.

**Interfaces:** queue/send welcome or auth event under a unique event key; immutable encrypted payload and provider-idempotency key; cart read/merge/replace carries revision and stable item keys.

- [ ] Write failing tests for once-only welcome/conditional verification, encrypted payload, sender failure/timeout, retry cutoff and cart merge/removal/revision conflicts.
- [ ] Implement outbox with a new inherited secret, and three-way optimistic cart sync; keep pricing server-side.
- [ ] Run auth/mail/cart tests; expect pass. Commit and ledger.

### Task 3: Real first-order discount and products/category source

**Files:** `src/welcome-promotion.mjs`, `src/shop-categories.mjs`, `public/category-settings.mjs`, `public/checkout-promotion.mjs`, `tests/promotion.test.mjs`, `tests/categories.test.mjs`; guarded Worker createOrder integration.

**Interfaces:** preview eligibility/goods discount; atomic order reservation tied to existing order idempotency; visible category rows and writer-authorized CRUD. Preserve actual shipping rules and quote tokens.

- [ ] Write failing tests for verified/no-history eligibility, past guest orders, shipping excluded, cancelled/paid cases, two concurrent checkouts and retry; visible category CRUD and invalid links.
- [ ] Hook discount into real order creation and display saved discount data on admin/My Orders/email. Seed and render DB categories in `/products/`; configure welcome URL and UTM.
- [ ] Run full server tests; expect matching preview/order/display amounts and no changed unrelated prices. Commit and ledger.

### Task 4: Actual UI and Google preparation

**Files:** actual current customer-account.js/login/account/admin panel transforms in `build.py`, public auth UI CSS, Google start/callback hooks; `tests/actual-account.test.mjs`, `tests/actual-checkout.test.mjs`, `tests/google.test.mjs`.

**Interfaces:** session verified/onboarding state, safe return path, cart sync and promotion APIs. Google remains disabled without external credentials.

- [ ] Write failing DOM tests for register/magic/reset/confirmation and verification banner, one password, show/hide/autofill; actual checkout discount and category settings. Mock signed Google token/PKCE responses for registration/link/cancel/return scenarios.
- [ ] Implement English forms using existing style; retain My Orders and profile functionality; safe Google flow and once-only welcome.
- [ ] Run whole suite plus current stickers/cotton/operations preservation checks. Commit and ledger.

### Task 5: Review, additive migration, publish and final blockers

- [ ] Independent whole-branch review against spec/focus; reproduce and fix important findings with red→green tests.
- [ ] Read active/latest Cloudflare; verify v175 baseline or rebase. Apply tested additive schema and seed visible category rows, no real account/order business mutation.
- [ ] Stage current complete modules with retained assets/bindings and one fresh secret generated inside the Cloudflare tool. Preserve all existing secret bindings without reading values. Compare staged resources and publish.
- [ ] Run public assets, auth boundaries, quote/promotion preview with anonymous fixtures and existing price/image checks; no real mail/order/payment tests. Record release and exact remaining Google owner setup and delivery/visual limits.
- [ ] Update root tasks before any image work. If owner Google action remains necessary, list it and keep image gate pending rather than pretending all website work is complete.
