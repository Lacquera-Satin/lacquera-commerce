CREATE TABLE studio_request_workflows (
  thread_id TEXT PRIMARY KEY NOT NULL REFERENCES chat_threads(id),
  kind TEXT NOT NULL CHECK(kind IN ('quote','sample')),
  quote_cents INTEGER,
  quote_currency TEXT,
  quoted_at INTEGER,
  address TEXT NOT NULL DEFAULT '',
  carrier TEXT NOT NULL DEFAULT '',
  tracking TEXT NOT NULL DEFAULT '',
  shipped_at INTEGER
);
CREATE TABLE studio_order_workflows (
  order_no TEXT PRIMARY KEY NOT NULL REFERENCES shop_orders(order_no),
  stage TEXT NOT NULL CHECK(stage IN ('proofing','awaiting_customer','approved','production','shipped')),
  proof TEXT NOT NULL DEFAULT '',
  proof_revision TEXT NOT NULL DEFAULT '',
  approved_at INTEGER,
  carrier TEXT NOT NULL DEFAULT '',
  tracking TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL
);
