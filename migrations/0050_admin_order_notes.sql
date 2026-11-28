CREATE TABLE admin_order_notes (
  order_no TEXT PRIMARY KEY NOT NULL REFERENCES shop_orders(order_no),
  note TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  updated_by TEXT NOT NULL
);
