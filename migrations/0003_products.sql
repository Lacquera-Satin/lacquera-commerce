-- Products and Catalog Management Tables
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  subcategory TEXT,
  description TEXT,
  min_order INTEGER DEFAULT 50,
  recommended_order INTEGER DEFAULT 100,
  active INTEGER DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS product_sizes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id TEXT NOT NULL,
  size_mm TEXT NOT NULL,
  size_inch TEXT,
  base_price_usd REAL,
  double_sided_extra REAL DEFAULT 0,
  min_order INTEGER DEFAULT 50,
  notes TEXT,
  created_at INTEGER DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS papers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  gsm INTEGER,
  thickness_mil REAL,
  material_type TEXT,
  surface_finish TEXT,
  price_markup_percent REAL DEFAULT 0,
  notes TEXT,
  suitable_for TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS finishes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  price_markup_percent REAL DEFAULT 0,
  production_days INTEGER DEFAULT 2,
  notes TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  visitor_id TEXT,
  customer_name TEXT,
  customer_email TEXT,
  product_id TEXT,
  size_mm TEXT,
  quantity INTEGER,
  paper_id TEXT,
  finish_ids TEXT, -- JSON array of finish IDs
  notes TEXT,
  total_price_usd REAL,
  status TEXT DEFAULT 'pending', -- pending, confirmed, production, completed
  created_at INTEGER NOT NULL,
  updated_at INTEGER DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS order_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT NOT NULL,
  sender TEXT NOT NULL, -- customer, admin
  message TEXT,
  attachment_url TEXT,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(active);
CREATE INDEX IF NOT EXISTS idx_product_sizes_product ON product_sizes(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_visitor ON orders(visitor_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_messages_order ON order_messages(order_id);

-- ===== PRODUCTS DATA =====
INSERT OR IGNORE INTO products (id, name, category, subcategory, description, min_order, recommended_order, active, created_at) VALUES
('postcard-a6', 'Postcard A6', 'Stationery', 'Postcards', '4.1" × 5.8" classic postcards for announcements, greetings, and marketing', 50, 100, 1, strftime('%s', 'now') * 1000),
('postcard-a5', 'Postcard A5', 'Stationery', 'Postcards', '5.8" × 8.3" larger format for premium announcements', 50, 100, 1, strftime('%s', 'now') * 1000),
('business-card-standard', 'Business Card Standard', 'Business Cards', 'Standard Cards', '3.5" × 2" classic business card format', 100, 250, 1, strftime('%s', 'now') * 1000),
('business-card-square', 'Business Card Square', 'Business Cards', 'Square Cards', '3" × 3" modern square business card', 100, 250, 1, strftime('%s', 'now') * 1000),
('greeting-card-folded', 'Greeting Card Folded', 'Greeting Cards', 'Folded Cards', '4.25" × 5.5" folded greeting cards', 25, 50, 1, strftime('%s', 'now') * 1000),
('greeting-card-flat', 'Greeting Card Flat', 'Greeting Cards', 'Flat Cards', '5" × 7" flat greeting cards', 25, 50, 1, strftime('%s', 'now') * 1000),
('invitation-card', 'Invitation Card', 'Stationery', 'Invitations', '5" × 7" premium invitation cards', 50, 100, 1, strftime('%s', 'now') * 1000),
('bookmark', 'Bookmark', 'Marketing Materials', 'Bookmarks', '2" × 5" bookmarks with cutout', 100, 500, 1, strftime('%s', 'now') * 1000),
('label-sheet', 'Product Label Sheet', 'Marketing Materials', 'Labels & Stickers', '8.5" × 11" label sheets (16 labels per sheet)', 50, 100, 1, strftime('%s', 'now') * 1000),
('sticker-roll', 'Die-Cut Stickers', 'Marketing Materials', 'Stickers & Labels', 'Custom die-cut stickers in rolls (1" - 4" size)', 100, 500, 1, strftime('%s', 'now') * 1000),
('packaging-box-small', 'Packaging Box Small', 'Packaging', 'Boxes', '4" × 4" × 2" small custom packaging box', 50, 250, 1, strftime('%s', 'now') * 1000),
('packaging-box-large', 'Packaging Box Large', 'Packaging', 'Boxes', '8" × 6" × 4" large custom packaging box', 25, 100, 1, strftime('%s', 'now') * 1000);

-- ===== PRODUCT SIZES DATA =====
INSERT OR IGNORE INTO product_sizes (product_id, size_mm, size_inch, base_price_usd, double_sided_extra, min_order, created_at) VALUES
-- Postcards
('postcard-a6', '105 × 148mm', '4.1" × 5.8"', 34.00, 8.00, 50, strftime('%s', 'now') * 1000),
('postcard-a5', '148 × 210mm', '5.8" × 8.3"', 42.00, 10.00, 50, strftime('%s', 'now') * 1000),
-- Business Cards
('business-card-standard', '89 × 51mm', '3.5" × 2"', 36.00, 4.00, 100, strftime('%s', 'now') * 1000),
('business-card-square', '76 × 76mm', '3" × 3"', 40.00, 5.00, 100, strftime('%s', 'now') * 1000),
-- Greeting Cards
('greeting-card-folded', '108 × 140mm', '4.25" × 5.5"', 38.00, 0.00, 25, strftime('%s', 'now') * 1000),
('greeting-card-flat', '127 × 178mm', '5" × 7"', 44.00, 0.00, 25, strftime('%s', 'now') * 1000),
-- Invitations
('invitation-card', '127 × 178mm', '5" × 7"', 42.00, 0.00, 50, strftime('%s', 'now') * 1000),
-- Bookmarks
('bookmark', '51 × 127mm', '2" × 5"', 28.00, 0.00, 100, strftime('%s', 'now') * 1000),
-- Labels
('label-sheet', '216 × 279mm', '8.5" × 11"', 18.00, 0.00, 50, strftime('%s', 'now') * 1000),
('sticker-roll', 'Custom', 'Custom', 45.00, 0.00, 100, strftime('%s', 'now') * 1000),
-- Packaging
('packaging-box-small', '102 × 102 × 51mm', '4" × 4" × 2"', 52.00, 0.00, 50, strftime('%s', 'now') * 1000),
('packaging-box-large', '203 × 152 × 102mm', '8" × 6" × 4"', 85.00, 0.00, 25, strftime('%s', 'now') * 1000);

-- ===== PAPERS DATA =====
INSERT OR IGNORE INTO papers (id, name, gsm, thickness_mil, material_type, surface_finish, price_markup_percent, suitable_for, created_at) VALUES
('paper-250-glossy', '250gsm Glossy Cardstock', 250, 10, 'Cardstock', 'Glossy', 0, 'Business cards, postcards, general use', strftime('%s', 'now') * 1000),
('paper-300-matte', '300gsm Matte Cardstock', 300, 12, 'Cardstock', 'Matte', 15, 'Premium postcards, invitations', strftime('%s', 'now') * 1000),
('paper-350-silk', '350gsm Silk Cardstock', 350, 14, 'Premium Paper', 'Silk/Satin', 35, 'High-end business cards, luxury items', strftime('%s', 'now') * 1000),
('paper-130-art', '130gsm Art Paper', 130, 5, 'Art Paper', 'Matte', 5, 'Bookmarks, tags, inserts', strftime('%s', 'now') * 1000),
('paper-170-coated', '170gsm Coated Paper', 170, 7, 'Coated Paper', 'Glossy', 8, 'Postcards, flyers, general printing', strftime('%s', 'now') * 1000),
('paper-200-premium', '200gsm Premium Paper', 200, 8, 'Premium Paper', 'Smooth', 20, 'Greeting cards, premium invitations', strftime('%s', 'now') * 1000),
('paper-400-ultra', '400gsm Ultra Premium', 400, 16, 'Premium Paper', 'Textured', 50, 'Luxury packaging, premium cards', strftime('%s', 'now') * 1000),
('paper-kraft-natural', 'Natural Kraft Paper', 280, 11, 'Kraft Paper', 'Natural', 12, 'Eco-friendly packaging, labels', strftime('%s', 'now') * 1000),
('paper-100-thin', '100gsm Thin Cardstock', 100, 4, 'Cardstock', 'Glossy', -10, 'Budget bookmarks, tags', strftime('%s', 'now') * 1000),
('paper-linen-white', 'White Linen Paper', 300, 12, 'Specialty Paper', 'Linen/Embossed', 45, 'Premium stationery, luxury cards', strftime('%s', 'now') * 1000),
('paper-metallic', 'Metallic Gold Paper', 350, 14, 'Specialty Paper', 'Metallic', 60, 'Premium invitations, luxury packaging', strftime('%s', 'now') * 1000),
('paper-translucent', 'Translucent Vellum', 110, 4, 'Specialty Paper', 'Translucent', 25, 'Overlays, invitations', strftime('%s', 'now') * 1000);

-- ===== FINISHES DATA =====
INSERT OR IGNORE INTO finishes (id, name, description, category, price_markup_percent, production_days, created_at) VALUES
('finish-matte', 'Matte Lamination', 'Matte protective coating for a soft, elegant look', 'Lamination', 20, 2, strftime('%s', 'now') * 1000),
('finish-gloss', 'Gloss Lamination', 'Shiny protective coating for vibrant colors', 'Lamination', 25, 2, strftime('%s', 'now') * 1000),
('finish-soft-touch', 'Soft Touch Lamination', 'Premium velvet-like finish with tactile appeal', 'Lamination', 35, 3, strftime('%s', 'now') * 1000),
('finish-uv-spot', 'Spot UV Coating', 'High-gloss selective UV coating on specific areas', 'Special Coating', 40, 3, strftime('%s', 'now') * 1000),
('finish-full-uv', 'Full UV Coating', 'Complete glossy UV coating for maximum protection', 'Special Coating', 45, 3, strftime('%s', 'now') * 1000),
('finish-hot-foil-gold', 'Hot Foil Stamping - Gold', 'Premium gold metallic stamping for luxury branding', 'Foil Stamping', 50, 4, strftime('%s', 'now') * 1000),
('finish-hot-foil-silver', 'Hot Foil Stamping - Silver', 'Elegant silver metallic stamping', 'Foil Stamping', 50, 4, strftime('%s', 'now') * 1000),
('finish-emboss', 'Embossing', 'Raised design for tactile premium effect', 'Embossing', 45, 3, strftime('%s', 'now') * 1000),
('finish-deboss', 'Debossing', 'Recessed design for sophisticated appearance', 'Embossing', 40, 3, strftime('%s', 'now') * 1000),
('finish-die-cut', 'Die-Cutting', 'Custom shape cutting for unique designs', 'Cutting', 30, 2, strftime('%s', 'now') * 1000),
('finish-perforation', 'Perforation', 'Precision perforated lines for easy tear-off', 'Cutting', 15, 2, strftime('%s', 'now') * 1000);
