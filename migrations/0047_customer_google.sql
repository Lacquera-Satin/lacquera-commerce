CREATE TABLE customer_google_identities (
  google_sub TEXT PRIMARY KEY NOT NULL,
  customer_id TEXT NOT NULL UNIQUE REFERENCES customer_accounts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);

CREATE TABLE customer_google_attempts (
  state_hash TEXT PRIMARY KEY NOT NULL,
  nonce TEXT NOT NULL,
  verifier TEXT NOT NULL,
  session_hash TEXT,
  language TEXT NOT NULL CHECK(language IN ('en', 'fr')),
  expires_at INTEGER NOT NULL
);
CREATE INDEX customer_google_attempts_expiry ON customer_google_attempts(expires_at);
