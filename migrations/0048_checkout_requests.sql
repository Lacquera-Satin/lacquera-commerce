CREATE TABLE checkout_requests (
  request_hash TEXT PRIMARY KEY,
  order_no TEXT NOT NULL UNIQUE,
  request_digest TEXT NOT NULL,
  mode TEXT NOT NULL,
  provider TEXT NOT NULL,
  payment_url TEXT
);
