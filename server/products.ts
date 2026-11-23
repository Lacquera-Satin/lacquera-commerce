// Product Management API
import type { D1Database } from '@cloudflare/workers-types';

export interface Product {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  description: string;
  min_order: number;
  recommended_order: number;
  active: boolean;
}

export interface ProductSize {
  product_id: string;
  size_mm: string;
  size_inch: string;
  base_price_usd: number;
  double_sided_extra: number;
  min_order: number;
  notes: string;
}

export interface Paper {
  id: string;
  name: string;
  gsm: number;
  thickness_mil: number;
  material_type: string;
  surface_finish: string;
  price_markup_percent: number;
  notes: string;
  suitable_for: string;
}

export interface Finish {
  id: string;
  name: string;
  description: string;
  category: string;
  price_markup_percent: number;
  production_days: number;
  notes: string;
}

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store, private' } });

// ============ PRODUCTS ============
export async function getProducts(db: D1Database, category?: string) {
  let query = 'SELECT * FROM products WHERE active = 1';
  const params: any[] = [];

  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }

  query += ' ORDER BY category, subcategory, name';
  const result = await db.prepare(query).bind(...params).all<Product>();
  return result.results || [];
}

export async function getProductById(db: D1Database, id: string) {
  const result = await db.prepare('SELECT * FROM products WHERE id = ?').bind(id).first<Product>();
  if (!result) throw new ApiError(404, 'Product not found');
  return result;
}

export async function createProduct(db: D1Database, data: Partial<Product>) {
  const id = crypto.randomUUID();
  const { name, category, subcategory, description, min_order = 50, recommended_order = 100 } = data;

  if (!name || !category) throw new ApiError(400, 'Missing required fields');

  await db
    .prepare(
      `INSERT INTO products (id, name, category, subcategory, description, min_order, recommended_order, active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)`
    )
    .bind(id, name, category, subcategory || '', description || '', min_order, recommended_order, Date.now())
    .run();

  return { id };
}

export async function updateProduct(db: D1Database, id: string, data: Partial<Product>) {
  const updates: string[] = [];
  const values: any[] = [];

  if (data.name !== undefined) {
    updates.push('name = ?');
    values.push(data.name);
  }
  if (data.description !== undefined) {
    updates.push('description = ?');
    values.push(data.description);
  }
  if (data.category !== undefined) {
    updates.push('category = ?');
    values.push(data.category);
  }
  if (data.min_order !== undefined) {
    updates.push('min_order = ?');
    values.push(data.min_order);
  }

  if (updates.length === 0) return { ok: true };

  updates.push('updated_at = ?');
  values.push(Date.now());
  values.push(id);

  await db.prepare(`UPDATE products SET ${updates.join(', ')} WHERE id = ?`).bind(...values).run();
  return { ok: true };
}

// ============ PRODUCT SIZES ============
export async function getProductSizes(db: D1Database, productId: string) {
  const result = await db.prepare('SELECT * FROM product_sizes WHERE product_id = ?').bind(productId).all<ProductSize>();
  return result.results || [];
}

export async function addProductSize(db: D1Database, data: ProductSize) {
  const { product_id, size_mm, size_inch, base_price_usd, double_sided_extra = 0, min_order = 50, notes = '' } = data;

  if (!product_id || !size_mm) throw new ApiError(400, 'Missing required fields');

  await db
    .prepare(
      `INSERT INTO product_sizes (product_id, size_mm, size_inch, base_price_usd, double_sided_extra, min_order, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(product_id, size_mm, size_inch || '', base_price_usd || 0, double_sided_extra, min_order, notes)
    .run();

  return { ok: true };
}

// ============ PAPERS ============
export async function getPapers(db: D1Database) {
  const result = await db.prepare('SELECT * FROM papers ORDER BY category, name').all<Paper>();
  return result.results || [];
}

export async function addPaper(db: D1Database, data: Paper) {
  const id = crypto.randomUUID();
  const { name, gsm, thickness_mil, material_type, surface_finish, price_markup_percent = 0, notes = '', suitable_for = '' } = data;

  if (!name) throw new ApiError(400, 'Paper name is required');

  await db
    .prepare(
      `INSERT INTO papers (id, name, gsm, thickness_mil, material_type, surface_finish, price_markup_percent, notes, suitable_for, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(id, name, gsm || 0, thickness_mil || 0, material_type || '', surface_finish || '', price_markup_percent, notes, suitable_for, Date.now())
    .run();

  return { id };
}

// ============ FINISHES ============
export async function getFinishes(db: D1Database) {
  const result = await db.prepare('SELECT * FROM finishes ORDER BY category, name').all<Finish>();
  return result.results || [];
}

export async function addFinish(db: D1Database, data: Finish) {
  const id = crypto.randomUUID();
  const { name, description, category, price_markup_percent = 0, production_days = 2, notes = '' } = data;

  if (!name || !category) throw new ApiError(400, 'Missing required fields');

  await db
    .prepare(
      `INSERT INTO finishes (id, name, description, category, price_markup_percent, production_days, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(id, name, description || '', category, price_markup_percent, production_days, notes, Date.now())
    .run();

  return { id };
}

// ============ PRICING CALCULATION ============
export async function calculatePrice(
  db: D1Database,
  productId: string,
  sizeMm: string,
  quantity: number,
  paperId?: string,
  finishIds: string[] = []
) {
  // Get product size base price
  const size = await db
    .prepare('SELECT base_price_usd FROM product_sizes WHERE product_id = ? AND size_mm = ?')
    .bind(productId, sizeMm)
    .first<{ base_price_usd: number }>();

  if (!size) throw new ApiError(404, 'Size not found');

  let price = size.base_price_usd || 0;

  // Apply paper markup
  if (paperId) {
    const paper = await db.prepare('SELECT price_markup_percent FROM papers WHERE id = ?').bind(paperId).first<{ price_markup_percent: number }>();
    if (paper) {
      price *= 1 + paper.price_markup_percent / 100;
    }
  }

  // Apply finish markups
  for (const finishId of finishIds) {
    const finish = await db.prepare('SELECT price_markup_percent FROM finishes WHERE id = ?').bind(finishId).first<{ price_markup_percent: number }>();
    if (finish) {
      price *= 1 + finish.price_markup_percent / 100;
    }
  }

  // Apply quantity discounts
  let discount = 0;
  if (quantity >= 1001) discount = 0.25;
  else if (quantity >= 501) discount = 0.2;
  else if (quantity >= 101) discount = 0.15;
  else if (quantity >= 51) discount = 0.1;

  price = price * quantity * (1 - discount);

  return {
    base_price_per_unit: size.base_price_usd,
    quantity,
    discount_percent: discount * 100,
    total_usd: Math.round(price * 100) / 100,
  };
}

// ============ ADMIN API ============
export async function handleProductsAdmin(request: Request, db: D1Database, action: string) {
  try {
    if (action === 'products/list' && request.method === 'GET') {
      const category = new URL(request.url).searchParams.get('category');
      const products = await getProducts(db, category || undefined);
      return json({ products });
    }

    if (action === 'products/create' && request.method === 'POST') {
      const data = (await request.json()) as Partial<Product>;
      const result = await createProduct(db, data);
      return json(result, 201);
    }

    if (action === 'products/update' && request.method === 'POST') {
      const data = (await request.json()) as any;
      const id = data.id;
      await updateProduct(db, id, data);
      return json({ ok: true });
    }

    if (action === 'papers/list' && request.method === 'GET') {
      const papers = await getPapers(db);
      return json({ papers });
    }

    if (action === 'papers/add' && request.method === 'POST') {
      const data = (await request.json()) as Paper;
      const result = await addPaper(db, data);
      return json(result, 201);
    }

    if (action === 'finishes/list' && request.method === 'GET') {
      const finishes = await getFinishes(db);
      return json({ finishes });
    }

    if (action === 'finishes/add' && request.method === 'POST') {
      const data = (await request.json()) as Finish;
      const result = await addFinish(db, data);
      return json(result, 201);
    }

    if (action === 'pricing/calculate' && request.method === 'POST') {
      const { product_id, size_mm, quantity, paper_id, finish_ids } = (await request.json()) as any;
      const result = await calculatePrice(db, product_id, size_mm, quantity, paper_id, finish_ids);
      return json(result);
    }

    return Response.json({ error: 'Not found' }, { status: 404 });
  } catch (e) {
    if (e instanceof ApiError) {
      return json({ error: e.message }, e.status);
    }
    console.error('Product API error', e);
    return json({ error: 'Internal server error' }, 500);
  }
}
