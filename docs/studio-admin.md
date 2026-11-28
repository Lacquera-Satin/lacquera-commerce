# Studio administration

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
outside the ledger. Do not run a production migration apply or write to the
production D1 until its schema and ledger are reconciled and a separately
authorized migration plan has been reviewed.
