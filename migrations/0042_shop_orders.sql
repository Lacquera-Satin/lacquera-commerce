-- v42 shop: one row per website order. Threads and messages stay in the existing chat tables.
CREATE TABLE IF NOT EXISTS shop_orders (
  order_no TEXT PRIMARY KEY,
  thread_id TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  country TEXT,
  items TEXT NOT NULL,
  subtotal REAL NOT NULL,
  shipping REAL,
  total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'awaiting_proof',
  stripe_session TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS shop_orders_thread ON shop_orders(thread_id);
CREATE INDEX IF NOT EXISTS shop_orders_created ON shop_orders(created_at);
