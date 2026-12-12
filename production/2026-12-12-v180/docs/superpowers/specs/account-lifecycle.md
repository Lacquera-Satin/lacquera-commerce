# Account and lifecycle requirements

User requests the remaining website work be completed autonomously while away. Required Google Cloud owner setup is left until the end, without interrupting them for credentials. No new image generation until all website work is complete; then prioritize original spreadsheet T15–T19 and F05. Preserve current v175 stickers, +5%/minimum pricing, cotton prices, actual admin dispatch, My Orders, all approved imagery and payment integrations.

Source requirements are the owner's development brief (parsed at `work/customer-operations/references/lacqueras-dev-instructions.txt`) and email reference. Owner already authorized website changes and publishing. They want English customer UI, existing navy/beige style and incremental admin changes.

## Customer flows

- Register using email and one password, minimum 8 characters, immediately create an HTTP-only secure 30-day session. Show/hide password and appropriate autofill; no repeated confirmation or login.
- Email verification is not a browsing/checkout blocker, but is required for welcome discount and for access to historical orders/profile data tied to email. An unverified signup must never reveal a victim's existing orders.
- Existing accounts and existing PBKDF2 hashes continue to work. Production schema constrains password_algorithm to PBKDF2; use an additive bcrypt credentials sidecar for new/reset passwords rather than rebuild the account table and foreign keys. Reject oversized bcrypt passwords instead of truncating them.
- New email verification tokens last 24 hours; magic/reset tokens 15 minutes. Store token hashes, not plaintext. One-time consume, clean expired/used errors with resend, generic email-login/reset responses, max 5 sends per email and IP per hour.
- Password setup/reset and magic link consumption automatically create a session. Existing pending verify/reset links continue to work.
- Merge guest cart into the signed-in account and retain local selections on navigation. Cart sync must not lose concurrent items or resurrect an intentional removal.
- Google uses existing signed state/nonce/PKCE/JWT verification. Prepare current names, welcome lifecycle, silent cancellation and safe return-to behavior; keep disabled until real Client ID/Secret and consent screen are configured. Verified authoritative Google email can link a same-email account; a non-authoritative third-party Google email must retain explicit account linking to prevent takeover.

## Welcome and store

- One registration welcome event/email per customer, including Google registrations. Email contains branding, English copy, 15% first-order gift, and a Start your first order button.
- Configure shop_all_url in studio settings; append welcome UTM values. Reuse `/products/` as All Products, driven by visible DB categories, with usable card links, representative images/descriptions and mobile controls.
- Only unverified customers see Confirm your email in welcome. Existing Google verified email needs no confirmation button.
- Persist outbox encrypted under a new Worker secret; use durable unique events and provider idempotency. Ambiguous sends older than provider idempotency window require review, never automatic duplicate welcome.
- Admin can maintain visible categories through existing Settings view. Do not require JSON editing.

## First order promotion

- A verified signed-in customer with no prior noncancelled order is eligible for 15% off product subtotal. Exclude freight/tax. Eligibility and amount are server-authoritative, not a banner/coupon-only UI.
- Client checkout preview, actual order, saved totals, emails, admin and My Orders show the same discount and final amount.
- At most one noncancelled first order uses the offer, including concurrent submissions; retries reuse their existing saved order. A cancelled unpaid reservation can release; a paid order never releases.
- Unverified checkout explains email confirmation and offers resend. Customers may still order without discount.

## Verification and deployment

Use real SQLite semantics for auth tokens, sessions, rate windows, cart revisions, welcome claims and discount races. Exercise actual deployed UI scripts with jsdom, plus public read/quote endpoints after publish. No real customer emails, orders or payments as test side effects. Additive migrations only; preserve old account IDs and order links. Stage full current modules, retain original ASSETS/Worker-first/handlers/bindings, deliberately add one outbox secret without exposing its value. Google credentials remain unset if owner action is necessary.
