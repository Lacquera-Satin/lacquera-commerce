# PayPal checkout

The shop uses a PayPal-hosted checkout link, not a merchant QR code. API app
credentials do not create or identify a QR code. The amount is calculated by
the Worker in USD; quoted options and shipping can still be billed after proof.
Ready-stock pages remain enquiry-only while their prices are unconfirmed.

## Status and prerequisites

PayPal is disabled unless `PAYPAL_ENABLED` is exactly `true`. This change does
not deploy the Worker, set credentials, or enable live payments. Apply D1
migrations `0048_checkout_requests.sql` and `0049_paypal_webhook_events.sql`
before deploying this Worker. These migrations create the checkout idempotency
and webhook-event tables; do not replay older migrations or change existing
order data.

The production migration history could not be inspected without Cloudflare
authorization. Before applying anything, an authorized operator must inspect
both the D1 migration ledger and the actual schema. Earlier releases may have
applied SQL directly instead of recording it in the ledger; do not blindly
rerun historical migrations or assume `0048` and `0049` are unused.

Before enabling live payments, test on a separate, non-public HTTPS staging
Worker and isolated D1 database using PayPal sandbox credentials and sandbox
buyer accounts. Confirm the full checkout and capture, amount, USD currency,
cancel, repeat return, webhook delivery/retry, and studio order status. Verify
the PayPal business account and settlement currency.

Configure a PayPal app webhook at `https://<checkout-origin>/api/shop/paypal-webhook`
for `CHECKOUT.ORDER.APPROVED` and `PAYMENT.CAPTURE.COMPLETED`. The Worker asks
PayPal to verify each signature and fetches the order from PayPal before
capturing or recording a payment. Approved events allow capture even when the
buyer does not return; completed events recover captures that were not saved
locally. Failed processing returns a non-success status for PayPal to retry,
and processed event IDs are persisted to prevent replays. The capture request
uses the same idempotency key as the browser return.

`PAYPAL_WEBHOOK_ID` is optional for enabling checkout. Until it is configured,
PayPal webhooks return 503 and cannot recover an approved payment when the
buyer does not return; browser-return capture and server-side verification
remain active. Configure the matching live webhook ID as soon as it is
available.

PayPal retries are finite, and there is no scheduled reconciliation or refund
and reversal handling. Staff must monitor failed webhooks and PayPal against
studio orders, and reconcile unresolved cases manually. Do not charge again
until the PayPal status is established. A saved order whose payment link could
not be created also requires staff follow-up. Establish and test this process
before enabling live payments.

## Cloudflare configuration

In the Cloudflare dashboard, open **Workers & Pages**, select the correct Worker
and environment, then **Settings → Variables and Secrets**. Add the values
below for that environment. Store the client secret as a **Secret**, never in
the repository, screenshots, chat, logs, or a plain-text variable.

| Name | Value |
| --- | --- |
| `PAYPAL_CLIENT_ID` | Client ID for the corresponding PayPal app/environment |
| `PAYPAL_CLIENT_SECRET` | Matching client secret, stored as a Cloudflare Secret |
| `PAYPAL_ENV` | `sandbox` for staging, `live` for production; other values disable checkout |
| `PAYPAL_RETURN_ORIGIN` | Exact public HTTPS origin used by checkout, without a trailing slash or path, e.g. `https://lacqueras.com` |
| `PAYPAL_WEBHOOK_ID` | ID of the webhook registered on the matching PayPal app; optional initially, but required for webhook verification and recovery |
| `PAYPAL_ENABLED` | `true` only after the above checks; omit or use `false` to disable new PayPal checkout |

Use separate PayPal apps and matching secrets for sandbox and live. The origin
must match the checkout URL exactly; another hostname will not show the PayPal
button. The return URL is `/api/shop/paypal-return` on that origin. The
dashboard cannot verify a secret after entry: check it privately in PayPal
Developer and re-enter it there if necessary.

Wrangler deployments may replace dashboard-defined plain-text variables.
Preserve the selected environment's variables on deployment (for example
with `wrangler deploy --keep-vars`), or manage the non-secret values in that
environment's Wrangler configuration. Never put the secret in Wrangler config.
Disabling new checkout does not prevent an already approved order from
returning or reconciling via webhook while the corresponding credentials,
webhook ID and environment remain set.

For local, offline verification, run `node scripts/verify-paypal.mjs`; it
uses an in-memory database and intercepts all PayPal requests.
