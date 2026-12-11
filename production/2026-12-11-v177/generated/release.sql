CREATE TABLE IF NOT EXISTS customer_password_credentials (
 customer_id TEXT PRIMARY KEY REFERENCES customer_accounts(id) ON DELETE CASCADE,
 password_hash TEXT NOT NULL,
 version TEXT NOT NULL,
 updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS customer_welcome_intents (
 customer_id TEXT PRIMARY KEY REFERENCES customer_accounts(id) ON DELETE CASCADE,
 return_to TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 lease_id TEXT,
 lease_until INTEGER
);
CREATE TABLE IF NOT EXISTS customer_auth_tokens_v2 (
 token_hash TEXT PRIMARY KEY,
 customer_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
 kind TEXT NOT NULL CHECK(kind IN ('confirm','magic','reset')),
 credential_version TEXT NOT NULL,
 return_to TEXT NOT NULL,
 created_at INTEGER NOT NULL,
 expires_at INTEGER NOT NULL,
 used_at INTEGER
);
CREATE INDEX IF NOT EXISTS customer_auth_tokens_v2_owner ON customer_auth_tokens_v2(customer_id,kind,expires_at);
CREATE TABLE IF NOT EXISTS customer_auth_send_limits (key TEXT PRIMARY KEY,count INTEGER NOT NULL,reset_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS customer_lifecycle_outbox (
 event_key TEXT PRIMARY KEY,
 customer_id TEXT NOT NULL REFERENCES customer_accounts(id) ON DELETE CASCADE,
 kind TEXT NOT NULL,
 payload_cipher TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','sending','sent','failed','review','superseded')),
 provider_id TEXT,
 created_at INTEGER NOT NULL,
 first_attempt_at INTEGER,
 attempt_at INTEGER,
 lease_until INTEGER,
 lease_id TEXT,
 uncertain INTEGER NOT NULL DEFAULT 0,
 last_error TEXT,
 attempts INTEGER NOT NULL DEFAULT 0,
 sent_at INTEGER
);
CREATE TABLE IF NOT EXISTS customer_cart_state (
 customer_id TEXT PRIMARY KEY REFERENCES customer_accounts(id) ON DELETE CASCADE,
 items TEXT NOT NULL DEFAULT '[]',
 revision INTEGER NOT NULL DEFAULT 0,
 updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS storefront_categories (
 id TEXT PRIMARY KEY,
 name TEXT NOT NULL,
 description TEXT NOT NULL,
 href TEXT NOT NULL,
 image TEXT NOT NULL,
 visible INTEGER NOT NULL DEFAULT 1 CHECK(visible IN (0,1)),
 sort_order INTEGER NOT NULL DEFAULT 0,
 updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS customer_welcome_redemptions (
 customer_id TEXT PRIMARY KEY REFERENCES customer_accounts(id),
 order_no TEXT NOT NULL UNIQUE,
 reserved_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS shop_order_discounts (
 order_no TEXT PRIMARY KEY REFERENCES shop_orders(order_no),
 customer_id TEXT NOT NULL REFERENCES customer_accounts(id),
 code TEXT NOT NULL,
 gross_subtotal REAL NOT NULL,
 discount REAL NOT NULL,
 net_subtotal REAL NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS customer_google_return_paths (
 state_hash TEXT PRIMARY KEY,
 return_to TEXT NOT NULL,
 expires_at INTEGER NOT NULL
);

-- Only seed missing categories; preserve owner settings on repeat migrations.
INSERT OR IGNORE INTO storefront_categories(id,name,description,href,image,visible,sort_order,updated_at) VALUES('business-cards','Business Cards','Cotton, specialty paper, PVC and metal cards, made for a lasting introduction.','/business-cards/','/images/home-cotton-cardstock.jpg',1,10,0);
INSERT OR IGNORE INTO storefront_categories(id,name,description,href,image,visible,sort_order,updated_at) VALUES('stickers','Stickers & Labels','Custom shapes, packaging labels and expressive paper textures.','/stickers-and-labels/','/shop/img/stickers/scenes/thank-you-parcel.webp',1,20,0);
INSERT OR IGNORE INTO storefront_categories(id,name,description,href,image,visible,sort_order,updated_at) VALUES('cards','Cards & Postcards','Thoughtful invitations, thank-you notes and printed keepsakes.','/cards-and-postcards/','/shop/img/postcards.webp',1,30,0);
INSERT OR IGNORE INTO storefront_categories(id,name,description,href,image,visible,sort_order,updated_at) VALUES('flyers','Flyers & Brochures','From a single page to a carefully folded story.','/flyers-and-brochures/','/shop/img/flyers.webp',1,40,0);
INSERT OR IGNORE INTO storefront_categories(id,name,description,href,image,visible,sort_order,updated_at) VALUES('sleeves','Sleeves & Envelopes','Printed wraps, card sleeves and finishing touches for your stationery.','/sleeves-envelopes-invitations/','/shop/img/card-sleeves.png',1,50,0);
INSERT OR IGNORE INTO studio_settings(key,value) VALUES('shop_all_url','https://lacqueras.com/products/');
