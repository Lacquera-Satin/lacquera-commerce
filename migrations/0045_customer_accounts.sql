-- Customer identities are separate from the administrator and anonymous visitors.
CREATE TABLE customer_accounts (
  id TEXT PRIMARY KEY NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  password_iterations INTEGER NOT NULL,
  email_verified_at INTEGER,
  name TEXT NOT NULL DEFAULT '',
  company TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE customer_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  customer_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX customer_sessions_owner ON customer_sessions(customer_id);
CREATE INDEX customer_sessions_expiry ON customer_sessions(expires_at);

CREATE TABLE customer_email_tokens (
  token_hash TEXT PRIMARY KEY NOT NULL,
  customer_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK(purpose IN ('verify', 'reset')),
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
CREATE INDEX customer_email_tokens_owner ON customer_email_tokens(customer_id, purpose);
CREATE INDEX customer_email_tokens_expiry ON customer_email_tokens(expires_at);

-- Explicit links avoid granting access solely because a guest supplied an email.
CREATE TABLE customer_order_links (
  order_no TEXT PRIMARY KEY NOT NULL REFERENCES shop_orders(order_no),
  customer_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  linked_at INTEGER NOT NULL
);
CREATE INDEX customer_order_links_owner ON customer_order_links(customer_id);

CREATE TABLE customer_request_links (
  thread_id TEXT PRIMARY KEY NOT NULL REFERENCES chat_threads(id),
  customer_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  linked_at INTEGER NOT NULL
);
CREATE INDEX customer_request_links_owner ON customer_request_links(customer_id);

CREATE TABLE customer_saved_photos (
  customer_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
  photo_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY(customer_id, photo_id)
);
CREATE TRIGGER customer_saved_photos_limit BEFORE INSERT ON customer_saved_photos
WHEN (SELECT COUNT(*) FROM customer_saved_photos WHERE customer_id=NEW.customer_id) >= 50
  AND NOT EXISTS (SELECT 1 FROM customer_saved_photos WHERE customer_id=NEW.customer_id AND photo_id=NEW.photo_id)
BEGIN
  SELECT RAISE(ABORT, 'customer photo limit exceeded');
END;
