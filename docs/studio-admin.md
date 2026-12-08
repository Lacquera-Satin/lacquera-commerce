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

Messages explicitly shows that two-way email sync is not connected. Existing
inbound email records remain readable. Outgoing email uses the existing SMTP/
Resend integration and reports missing configuration or actual delivery
failures; it does not claim that an unsent message was delivered.

Run the focused checks with Node 22.13 or newer:

```sh
npm run check
node scripts/verify-admin-panel.mjs
node scripts/verify-studio-workflows.mjs
node scripts/verify-admin-browser.mjs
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

## Migration caution

`0050_admin_order_notes.sql` and `0051_studio_workflows.sql` are required for
the new UI and visitor proof approval. The production database has a legacy
migration ledger discrepancy, including tables from 0048/0049 already created
outside the ledger. The panel's additive dependency bootstrap does not repair
that ledger. Do not run a bulk production migration apply or repair the ledger
until its schema and ledger are reconciled and a separately authorized
migration plan has been reviewed.
