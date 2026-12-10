# Studio administration

## Orders, customers and messages

`/admin/` now uses the four-screen PDF layout: the filtered Orders table,
order detail with five independent status dimensions, Customer Center and
three-column Messages. English is the default; the sidebar and login language
selectors switch to Simplified Chinese. The preference is stored locally.
Owned labels and known API errors are localized explicitly; customer text,
product descriptions, identifiers, currencies and API enum values are not
translated. Quick-reply options have localized operation labels but retain
their original English customer-message values.

The remaining studio tools are retained at `/admin/legacy.html` and embedded
from the new navigation: Dashboard, sample kits, Insights, Payments, Shipping,
Media Library and Settings. The public `/studio/` introduction is not rebuilt.

Status changes require confirmation and an optional private note. Recording
payment additionally requires independent verification. Production still
requires recorded payment and customer proof approval; paid amounts cannot
be edited or removed. Status tracking does not silently send customer messages.
Existing proof and shipment workflow actions retain their notification behavior.
Manual orders use actual administrator input and start unpaid; no PDF example
orders or messages are written into production.

Before creating audit triggers, the authenticated API also ensures its three
direct dependencies (`admin_order_notes`, `studio_request_workflows`,
`studio_order_workflows`) with the exact definitions from 0050/0051 and
`CREATE TABLE IF NOT EXISTS`. Existing tables and records are not altered.
The authenticated API initializes additive `admin_order_state`,
`admin_audit`, `admin_contacts` and `admin_shared_files` tables and audit
triggers idempotently. It does not rewrite original orders or apply the legacy
migration ledger. Audit entries are append-only, including status/amount
changes, new orders, workflow/file updates, quotes, exports and private notes.
Old history is not fabricated: an existing private note is labeled separately.
Private notes and audit records are served only through administrator APIs;
customer APIs do not join them. Shared chat files are separately bound to a
conversation and require that conversation's visitor cookie to download.

Exports are genuine `.xlsx` workbooks covering **all current filtered rows**,
not the visible page. Both headers and status/source/follow-up labels use the
selected language. Date ranges include both dates in the viewer's local time
zone, including daylight-saving boundary changes; exported dates use that
same browser time zone. Direct API calls without offsets retain UTC boundaries.
The export is explicitly limited to 10,000 rows to bound Worker memory;
larger requests fail with an instruction to narrow filters. Per-order export
audit entries are inserted with one set-based SQL statement, not one D1
query per order.

The current authentication model remains a single designated administrator.
Set the server-side Worker variable `ADMIN_ROLE=readonly` to make that account
read-only; omit it for normal administrator access. This is a deployment-wide
role, not a new multi-staff login system. The role is determined from trusted
server configuration, never request headers/body. Read-only users can view
records but cannot change statuses, send messages, export audited workbooks,
or use private-note composers; the server rejects all administrator POSTs.
Do not change the production role or credentials merely to run tests.

Website chats (`#chats`) and Email inbox (`#emails`) are separate pages with
independent searches, status/unread filters, pagination, selected conversations
and sidebar unread counts. Old `#messages/<id>` links resolve to the record's
verified channel. Existing Email Routing records are identified by their
`email-inbox` visitor metadata, not their ID prefix; website records require a
known visitor with a valid session-token hash. Unverified legacy records remain
accessible through Unclassified conversations, with replies disabled rather
than guessing their channel. Customer/order links and all message history remain.

The old fixed “Email sync: not connected” label was inaccurate. The Worker
already receives mail through Cloudflare Email Routing and sends inbox replies
through the Resend HTTP API. The email page now reports last recorded inbound
mail, last provider-accepted outbound mail, and whether a sending credential
is configured, without exposing credentials or customer text. These observations
do not certify provider delivery or Cloudflare routing configuration; no mailbox
history synchronization is implemented. SMTP settings control a separate
notification transport, not the inbox HTTP sender. Missing credentials or
provider rejection leave the reply unsent and retain the draft for retry.

Replies can contain attachments without text. Selecting files removes the
composer's text requirement; empty replies without a file remain invalid.
The New email window uses the same multiple-file picker, per-file removal,
encoding, size check and authenticated send endpoint. Its existing Save action
still sends the email; it is not a draft-only save. A failed send keeps the
dialog, fields, selected files and unchanged-draft idempotency key for retry.
For attachment-only emails, the provider payload includes an empty HTML
container with empty plain text, satisfying the body contract without adding
customer-facing wording. Nonempty administrator text remains unchanged.
Validation diagnostics expose only allowlisted field names, never field values.
Chat uploads retain their conversation-bound download authorization and
4 MB per-file limit. Email attachments retain their
8 MB total limit. Failed chat sends reuse uploaded attachments on retry;
failed email sends retain the same provider idempotency key.
Email failures display an allowlisted diagnostic code, HTTP/provider status,
and draft reference in both languages. Provider response text is never shown or
logged: quota, rate limits, credentials/domain, attachment and field rejections
use fixed actionable messages. A network failure leaves delivery unconfirmed;
provider acceptance followed by a failed local save explicitly warns not to send
a new copy. Retry the unchanged draft to reuse the provider idempotency key
(Resend retains keys for 24 hours); if delayed beyond that window, check the
provider's send history before retrying. Configuration/previous accepted sends
do not establish the outcome of the current attempt.
The conversation renders preview/download controls for both legacy
administrator media links and conversation-bound shared uploads. New email
images are retained as administrator-only originals after provider acceptance,
with links in the persisted sent message. Older filename-only email records
remain visible; missing historical image bytes are not fabricated.
The file chooser and sending APIs accept any file type, including files without
an extension, and support multiple files in one message. Selected files are
listed individually and can be removed before sending. Existing size, role,
private-file and conversation authorization restrictions still apply.
Background conversation polling does not replace a composer containing selected
files, unsent text or a pending send, even after focus leaves the reply area.
Recognized PNG/JPEG/PDF signatures and validated bounded XLSX packages use their
specific MIME types. Other files use application/octet-stream with attachment
disposition, nosniff and sandbox headers; they are never offered inline preview.
Spreadsheet records also show filename/download only, not an image/PDF preview.

The **Send payment link** dialog reuses the existing product configurators and
validated material/finish combinations. The administrator sets only the final
USD total; global price tables are unchanged. The seven-day product quote
persists the actual selection and amount on the server. Generating a link does
not send it: review the saved link and use the dialog's Send payment link
button. Failed sending retains the link and can be retried. Generation retries
reuse the same token/expiry; changed specifications or amounts with the same
request ID are rejected. Creation and successful channel submission are
append-only audited under the administrator's identity. Customer checkout
still verifies the token, exact selection, expiry and server-stored amount;
browser totals cannot override the payable amount.

Run the focused checks with Node 22.13 or newer:

```sh
npm run check
node scripts/verify-admin-panel.mjs
node scripts/verify-studio-workflows.mjs
node scripts/verify-admin-browser.mjs
node scripts/verify-message-channels.mjs
node scripts/verify-product-quotes.mjs
node scripts/verify-inbox-email-attachments.mjs
```

The browser check uses installed Microsoft Edge with an in-memory SQLite
fixture and a loopback-only temporary server. It never signs in to production,
changes real customer/payment data, or sends external mail. Set
`ADMIN_SCREENSHOTS` to a local output directory to save its EN/zh-CN four-page
screenshots. The server and browser close after the check.

The Studio uses administrator sessions and D1. Workbench tasks link to real
requests, orders and unread conversations. Quotes and shipment notices are
saved to the customer's existing website conversation; they are not emails.
Sample addresses must be confirmed before shipment. Orders can enter production
only after the current proof has been approved in the customer's browser and
payment has been recorded. Manual payment confirmation is for independently
verified payments, not a way to advance an unpaid order.

The customer view separates explicitly linked accounts from guest checkout
email groups. Current checkout amounts are USD; paid spend excludes unpaid
orders. Sample-to-order conversion is unavailable because there is no reliable
link between a sample request and a subsequent order. Lists show their stated
limits. An administrator can classify an existing conversation as a quote or
sample request from Inbox when its original subject is ambiguous.

## Isolated local preview

Use Node 22.13 or newer. The following uses an ignored, disposable local D1
directory, not the production database:

```sh
npm ci
npx wrangler d1 migrations apply DB --local --persist-to .wrangler/studio-preview
npx wrangler dev --ip 127.0.0.1 --port 8788 --inspector-port 0 --persist-to .wrangler/studio-preview
```

Open `http://127.0.0.1:8788/admin/`. For a new local database, configure
local-only `ADMIN_SETUP_HASH` and `ADMIN_SETUP_EXPIRES` in ignored `.dev.vars`,
then use the local one-time activation code, the configured `ADMIN_EMAIL` and
a local-only password on the login page. For example, generate a fresh local
activation code, its SHA-256 hash and an expiry one hour ahead with:

```sh
node -e "const c=require('node:crypto');const code=c.randomBytes(32).toString('hex');console.log('Local activation:',code,'\\nADMIN_SETUP_HASH=',c.createHash('sha256').update(code).digest('hex'),'\\nADMIN_SETUP_EXPIRES=',Date.now()+3600000)"
```

Enter the hash and expiry as `KEY=value` lines in `.dev.vars`. Do not reuse
production activation codes or credentials, expose the preview publicly, or
commit `.dev.vars`. The local database starts empty; create test requests
through the local storefront. A remote host requires a private port forward to
view this loopback-only server.

Run `npm run test:studio-workflows` for isolated workflow regression checks.

## Per-design quantities

Selections may carry `designQuantities: [100, 200]`; `qty` (or
`quantity` for `card-config`) is the sum and `designs` is the row count.
Missing arrays retain the old quantity-per-design representation. Checkout
revalidates every row and stores the complete selection; order details and
the XLSX export display those rows using product-specific units.

The existing sticker engine prices the combined quantity using its exact
coefficient tiers (an unsupported sum still needs a quote). `/configure/`
prices each design with the existing independent quantity tier. Other shop
engines, including PVC, price each design independently at its existing
single-design quantity tier and sum those prices: two equal designs cost
twice the single-design price, and three cost three times that price.
The aggregate quantity is never charged again or used for a new discount.
Existing proof-priced products remain proof-priced. Administrator-set quotes
keep their fixed, server-stored amount without multiplying by the design count.

Run `node scripts/verify-design-quantities.mjs` for all registry default-price
comparisons, split validation and known pricing rules. Set
`VERIFY_DESIGN_QUANTITIES=1` when running
`node scripts/verify-admin-browser.mjs` to include real local browser
add/remove/reload, checkout, stored order, bilingual detail and XLSX checks.
Only local databases and mocked payment/email providers are used.

## Sample payment checkout

The sample page's primary action opens `/checkout/?sample-kit=1`; add
`&country=KE` to preselect a real destination. This isolated checkout does not
replace an existing shopping cart. Customers can also choose 1-20 kits on the
sample page and add them to the normal cart.

Samples remain free products. Shipping uses **300 g per kit**, multiplied by
quantity, and the existing destination/total-weight tariff in
`public/shop/pvc-freight.mjs`, with the existing live CNY/USD conversion. There
is no fixed USD12 charge. Pure sample orders accept actual ISO 3166-1
destinations and reuse the existing non-US tariff (including its 5% adjustment).
`OTHER` has no numeric fallback and remains invalid. Carrier/service
availability is still a dispatch constraint, not a worldwide delivery guarantee.

Mixed carts retain the original ordinary-product country eligibility and
combined-weight calculation; a sample cannot unlock an unsupported destination
for an ordinary item. Other product weights, packaging rules, rates and design
pricing are unchanged. The server recomputes shipping and the order total before
creating payment, and preserves sample quantity and actual destination in orders.

Run the isolated browser/API/SQLite/payment-mock checks with
`VERIFY_SAMPLE_CHECKOUT=1 node scripts/verify-admin-browser.mjs`. These checks
never create a production order or payment.

## Migration caution

`0050_admin_order_notes.sql` and `0051_studio_workflows.sql` are required for
the new UI and visitor proof approval. The production database has a legacy
migration ledger discrepancy, including tables from 0048/0049 already created
outside the ledger. The panel's additive dependency bootstrap does not repair
that ledger. Do not run a bulk production migration apply or repair the ledger
until its schema and ledger are reconciled and a separately authorized
migration plan has been reviewed.
