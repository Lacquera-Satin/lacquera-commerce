# Customer Google sign-in

Google sign-in is disabled unless `CUSTOMER_ACCOUNTS_ENABLED` is `true`, customer email is configured, and all three Google settings below are present. Deploy migration `0047_customer_google.sql` before enabling it.

Create a Google Cloud OAuth client of type **Web application**, with the authorized redirect URI exactly:

`https://lacqueras.com/api/customer/google/callback`

Configure `GOOGLE_OAUTH_CLIENT_ID` and `GOOGLE_OAUTH_CLIENT_SECRET` as Worker secrets and set `GOOGLE_OAUTH_ENABLED` to `true` only after configuring and testing the Google client. Never commit or send the secret in chat. Complete Google's consent-screen and publishing requirements for the intended users. The sign-in button stays hidden without these settings.

Google's official button icon is loaded from `developers.google.com` only when sign-in is enabled. While the Google consent screen is in testing mode, only permitted test users can authorize the application.

An existing email account is never merged automatically. Sign in with email first, then choose **Connect Google** under Personal details. A Google identity can belong to only one customer account. New Google users receive an independent customer account and can use password reset to set an email password. Google sign-in does not grant administrator access.

Disable Google sign-in by setting `GOOGLE_OAUTH_ENABLED` to `false`; existing email sign-in and customer data remain intact.

The local integration fixture uses a separate database and simulated Google keys. Apply the migrations locally with `npx wrangler d1 migrations apply lacquera-google-local-test --local --config scripts/wrangler-google-test.jsonc`, start the fixture with `npx wrangler dev --config scripts/wrangler-google-test.jsonc --port 19246`, and run `node scripts/verify-customer-google.mjs`. It does not replace a real Google authorization test.
