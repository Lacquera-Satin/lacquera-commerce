import {spreadsheet} from './admin-xlsx';
// @ts-ignore shared, non-executable quantity labels
import {designSummary,designUnit} from '../public/shop/design-quantities.mjs';
import {uploadArtwork, mediaLibrary} from './artwork';
import {attachmentMime} from './attachment-format';
import statusLabels from '../public/admin/locales/statuses.json';
const labels: Record<string, {en:string; 'zh-CN':string}> = statusLabels;
const display = (value: unknown, locale: 'en' | 'zh-CN') => value == null ? '—' : labels[String(value)]?.[locale] || String(value);

export const statuses = {
  quotation_status: ['pending_quotation', 'quoted', 'confirmed', 'rejected'],
  payment_status: ['pending_payment', 'paid', 'pending_verification'],
  file_status: ['pending_upload', 'partially_uploaded', 'files_complete'],
  production_status: ['pending_proof', 'awaiting_customer_confirmation', 'in_production', 'production_completed'],
  shipping_status: ['pending_shipment', 'shipped', 'delivered', 'cancelled'],
} as const;
type Field = keyof typeof statuses;
type Row = Record<string, string | number | null>;
function exportDesigns(record: Row, zh: boolean) {
  try {
    const items = JSON.parse(String(record.items));
    if (!Array.isArray(items)) throw Error('Stored item details must be an array.');
    return items.filter(item => Array.isArray(item?.sel?.designQuantities)).map(item =>
      (item.name || item.id || '') + ': ' + designSummary(item.sel.designQuantities, zh ? 'zh-CN' : 'en', designUnit(item.id, zh ? 'zh-CN' : 'en'))).join('\n');
  } catch (error) {
    console.warn('Order design details could not be exported.', record.order_no, error instanceof Error ? error.name : 'Invalid data');
    return zh ? '无法读取已存储的款式明细' : 'Stored design details could not be read.';
  }
}
type Actor = {email: string; role?: 'admin' | 'readonly'};
class PanelError extends Error { constructor(public status: number, message: string) { super(message); } }
const json = (data: unknown, status = 200) => Response.json(data, {status, headers: {'Cache-Control': 'no-store, private'}});
const string = (value: unknown, max = 2000, required = false) => {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) {
    if (!required && value == null) return '';
    throw new PanelError(400, 'Please check the required fields and text length.');
  }
  return value.trim();
};
const integer = (value: string | null, max: number) => {
  const n = Number(value || 0);
  if (!Number.isSafeInteger(n) || n < 0 || n > max) throw new PanelError(400, 'Invalid page.');
  return n;
};
const fields = Object.keys(statuses) as Field[];
export const panelSchema = [
  `CREATE TABLE IF NOT EXISTS admin_order_notes (
    order_no TEXT PRIMARY KEY NOT NULL REFERENCES shop_orders(order_no),
    note TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS studio_request_workflows (
    thread_id TEXT PRIMARY KEY NOT NULL REFERENCES chat_threads(id),
    kind TEXT NOT NULL CHECK(kind IN ('quote','sample')), quote_cents INTEGER, quote_currency TEXT, quoted_at INTEGER,
    address TEXT NOT NULL DEFAULT '', carrier TEXT NOT NULL DEFAULT '', tracking TEXT NOT NULL DEFAULT '', shipped_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS studio_order_workflows (
    order_no TEXT PRIMARY KEY NOT NULL REFERENCES shop_orders(order_no),
    stage TEXT NOT NULL CHECK(stage IN ('proofing','awaiting_customer','approved','production','shipped')),
    proof TEXT NOT NULL DEFAULT '', proof_revision TEXT NOT NULL DEFAULT '', approved_at INTEGER,
    carrier TEXT NOT NULL DEFAULT '', tracking TEXT NOT NULL DEFAULT '', updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_order_state (
    order_no TEXT PRIMARY KEY REFERENCES shop_orders(order_no),
    quotation_status TEXT NOT NULL CHECK(quotation_status IN ('pending_quotation','quoted','confirmed','rejected')),
    payment_status TEXT NOT NULL CHECK(payment_status IN ('pending_payment','paid','pending_verification')),
    file_status TEXT NOT NULL CHECK(file_status IN ('pending_upload','partially_uploaded','files_complete')),
    production_status TEXT NOT NULL CHECK(production_status IN ('pending_proof','awaiting_customer_confirmation','in_production','production_completed')),
    shipping_status TEXT NOT NULL CHECK(shipping_status IN ('pending_shipment','shipped','delivered','cancelled')),
    updated_by TEXT NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_audit (
    id INTEGER PRIMARY KEY AUTOINCREMENT, order_no TEXT, thread_id TEXT, customer_email TEXT,
    operator TEXT NOT NULL, action TEXT NOT NULL, status_field TEXT, status_before TEXT, status_after TEXT,
    private_note TEXT NOT NULL DEFAULT '', attachments TEXT NOT NULL DEFAULT '[]', created_at INTEGER NOT NULL,
    request_id TEXT UNIQUE)`,
  'CREATE INDEX IF NOT EXISTS admin_audit_order ON admin_audit(order_no,id)',
  'CREATE INDEX IF NOT EXISTS admin_audit_thread ON admin_audit(thread_id,id)',
  'CREATE INDEX IF NOT EXISTS admin_audit_customer ON admin_audit(customer_email,id)',
  `CREATE TABLE IF NOT EXISTS admin_contacts (
    email TEXT PRIMARY KEY COLLATE NOCASE, name TEXT NOT NULL DEFAULT '', company TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '',
    source TEXT NOT NULL CHECK(source IN ('website','email','yellow_pages','order','sample_request')),
    type TEXT NOT NULL CHECK(type IN ('lead','inquiry_customer','active_customer')),
    follow_up TEXT NOT NULL CHECK(follow_up IN ('to_contact','contacted','in_follow_up','deal_closed')),
    updated_at INTEGER NOT NULL)`,
  'CREATE TABLE IF NOT EXISTS admin_shared_files(thread_id TEXT NOT NULL REFERENCES chat_threads(id),file_id TEXT NOT NULL,PRIMARY KEY(thread_id,file_id))',
  "CREATE TRIGGER IF NOT EXISTS admin_audit_no_update BEFORE UPDATE ON admin_audit BEGIN SELECT RAISE(ABORT,'Audit entries are append-only'); END",
  "CREATE TRIGGER IF NOT EXISTS admin_audit_no_delete BEFORE DELETE ON admin_audit BEGIN SELECT RAISE(ABORT,'Audit entries are append-only'); END",
  `CREATE TRIGGER IF NOT EXISTS admin_order_created AFTER INSERT ON shop_orders BEGIN
    INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,created_at)
    VALUES(NEW.order_no,NEW.thread_id,lower(NEW.email),'customer','order_submitted',NEW.created_at); END`,
  `CREATE TRIGGER IF NOT EXISTS admin_order_amount AFTER UPDATE OF total ON shop_orders WHEN OLD.total != NEW.total BEGIN
    INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,status_before,status_after,created_at)
    VALUES(NEW.order_no,NEW.thread_id,lower(NEW.email),'system','amount_changed',CAST(OLD.total AS TEXT),CAST(NEW.total AS TEXT),NEW.updated_at); END`,
  `CREATE TRIGGER IF NOT EXISTS admin_order_payment AFTER UPDATE OF paid_at ON shop_orders WHEN OLD.paid_at IS NOT NEW.paid_at BEGIN
    INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,status_field,status_before,status_after,created_at)
    VALUES(NEW.order_no,NEW.thread_id,lower(NEW.email),coalesce(NEW.paid_by,'system'),'payment_recorded','payment_status',
    CASE WHEN OLD.paid_at IS NULL THEN 'pending_payment' ELSE 'paid' END,CASE WHEN NEW.paid_at IS NULL THEN 'pending_payment' ELSE 'paid' END,NEW.updated_at);
    UPDATE admin_order_state SET payment_status=CASE WHEN NEW.paid_at IS NULL THEN 'pending_payment' ELSE 'paid' END WHERE order_no=NEW.order_no; END`,
  `CREATE TRIGGER IF NOT EXISTS admin_order_artwork AFTER UPDATE OF items ON shop_orders WHEN OLD.items != NEW.items BEGIN
    INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,created_at)
    VALUES(NEW.order_no,NEW.thread_id,lower(NEW.email),'customer','artwork_or_items_changed',NEW.updated_at); END`,
  `CREATE TRIGGER IF NOT EXISTS admin_order_workflow_updated AFTER UPDATE ON studio_order_workflows BEGIN
    INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,status_field,status_before,status_after,attachments,created_at)
    SELECT NEW.order_no,o.thread_id,lower(o.email),'system','workflow_changed','legacy_stage',OLD.stage,NEW.stage,
    CASE WHEN NEW.proof != '' THEN json_array(json_object('url',NEW.proof,'name','Proof')) ELSE '[]' END,NEW.updated_at FROM shop_orders o WHERE o.order_no=NEW.order_no;
    UPDATE admin_order_state SET production_status=CASE NEW.stage WHEN 'awaiting_customer' THEN 'awaiting_customer_confirmation' WHEN 'production' THEN 'in_production' WHEN 'shipped' THEN 'production_completed' ELSE 'pending_proof' END,
    shipping_status=CASE WHEN NEW.stage='shipped' THEN 'shipped' ELSE shipping_status END WHERE order_no=NEW.order_no; END`,
  `CREATE TRIGGER IF NOT EXISTS admin_order_workflow_created AFTER INSERT ON studio_order_workflows BEGIN
    INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,status_field,status_after,attachments,created_at)
    SELECT NEW.order_no,o.thread_id,lower(o.email),'system','workflow_changed','legacy_stage',NEW.stage,
    CASE WHEN NEW.proof != '' THEN json_array(json_object('url',NEW.proof,'name','Proof')) ELSE '[]' END,NEW.updated_at FROM shop_orders o WHERE o.order_no=NEW.order_no; END`,
  `CREATE TRIGGER IF NOT EXISTS admin_quote_sent AFTER INSERT ON studio_settings WHEN NEW.key LIKE 'product_quote_thread:%' BEGIN
    INSERT INTO admin_audit(thread_id,operator,action,attachments,created_at)
    SELECT json_extract(NEW.value,'$.threadId'),'system','quote_created',
    json_array(json_object('url','/checkout/#product-quote='||json_extract(NEW.value,'$.token'),'name','Product quote')),
    coalesce(json_extract(NEW.value,'$.created'),CAST(strftime('%s','now') AS INTEGER)*1000)
    WHERE json_valid(NEW.value); END`,
];
const initialized = new WeakMap<D1Database, Promise<void>>();
export async function initializePanel(db: D1Database) {
  let pending = initialized.get(db);
  if (!pending) {
    pending = db.batch(panelSchema.map(sql => db.prepare(sql))).then(() => undefined);
    initialized.set(db, pending);
  }
  try { await pending; } catch (error) { initialized.delete(db); throw error; }
}
function selectOrders() {
  return `SELECT o.order_no,o.thread_id,o.name,o.email,o.country,o.items,o.subtotal,o.shipping,o.total,o.status,o.paid_at,o.created_at,o.updated_at,
    w.stage,w.proof,w.approved_at,w.carrier,w.tracking,
    coalesce(s.quotation_status,CASE WHEN o.paid_at IS NOT NULL THEN 'confirmed' ELSE 'quoted' END) quotation_status,
    coalesce(s.payment_status,CASE WHEN o.paid_at IS NOT NULL THEN 'paid' ELSE 'pending_payment' END) payment_status,
    coalesce(s.file_status,CASE WHEN EXISTS(SELECT 1 FROM json_each(CASE WHEN json_valid(o.items) THEN o.items ELSE '[]' END) item
      WHERE coalesce(json_extract(CASE WHEN json_valid(item.value) THEN item.value ELSE '{}' END,'$.sel.artworkLink'),'')!=''
      OR coalesce(json_array_length(CASE WHEN json_valid(item.value) THEN item.value ELSE '{}' END,'$.checkoutArtwork'),0)>0
      OR coalesce(json_array_length(CASE WHEN json_valid(item.value) THEN item.value ELSE '{}' END,'$.artwork'),0)>0) THEN 'partially_uploaded' ELSE 'pending_upload' END) file_status,
    coalesce(s.production_status,CASE w.stage WHEN 'awaiting_customer' THEN 'awaiting_customer_confirmation' WHEN 'production' THEN 'in_production' WHEN 'shipped' THEN 'production_completed' ELSE 'pending_proof' END) production_status,
    coalesce(s.shipping_status,CASE WHEN o.status='cancelled' THEN 'cancelled' WHEN w.stage='shipped' THEN 'shipped' ELSE 'pending_shipment' END) shipping_status,
    'order' record_type
    FROM shop_orders o LEFT JOIN studio_order_workflows w ON w.order_no=o.order_no LEFT JOIN admin_order_state s ON s.order_no=o.order_no`;
}
function inquiryOrders() {
  return `SELECT t.id order_no,t.id thread_id,t.name,t.email,'' country,'[]' items,
    coalesce(w.quote_cents,0)/100.0 subtotal,0 shipping,coalesce(w.quote_cents,0)/100.0 total,t.status,NULL paid_at,t.created_at,t.updated_at,
    NULL stage,NULL proof,NULL approved_at,NULL carrier,NULL tracking,
    CASE WHEN w.quoted_at IS NULL THEN 'pending_quotation' ELSE 'quoted' END quotation_status,
    NULL payment_status,NULL file_status,NULL production_status,NULL shipping_status,'inquiry' record_type
    FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id
    WHERE NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)
    AND (w.kind='quote' OR lower(t.subject) LIKE '%quotation%' OR t.subject='Cards + design assistance')`;
}
function orderFilters(url: URL) {
  const clauses: string[] = [], values: (string | number)[] = [];
  const q = string(url.searchParams.get('q') || '', 100);
  if (q) { clauses.push("instr(lower(order_no||' '||name||' '||email),lower(?))>0"); values.push(q); }
  for (const field of fields) {
    const value = url.searchParams.get(field);
    if (!value) continue;
    if (!(statuses[field] as readonly string[]).includes(value)) throw new PanelError(400, 'Invalid order status.');
    clauses.push(field + '=?'); values.push(value);
  }
  for (const [key, compare] of [['from', '>='], ['to', '<']] as const) {
    const value = url.searchParams.get(key);
    if (!value) continue;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) throw new PanelError(400, 'Invalid date range.');
    const offset=Number(url.searchParams.get(key+'_offset')||0);
    if(!Number.isSafeInteger(offset)||Math.abs(offset)>840)throw new PanelError(400,'Invalid date range.');
    clauses.push('created_at' + compare + '?'); values.push(Date.parse(value) + (key === 'to' ? 86400000 : 0)+offset*60000);
  }
  if (url.searchParams.get('from') && url.searchParams.get('to') && url.searchParams.get('from')! > url.searchParams.get('to')!) throw new PanelError(400, 'Invalid date range.');
  const sort = url.searchParams.get('sort') || 'date_desc';
  const sorts: Record<string, string> = {date_desc: 'created_at DESC,order_no DESC', date_asc: 'created_at,order_no', amount_desc: 'total DESC,order_no DESC', amount_asc: 'total,order_no'};
  if (!sorts[sort]) throw new PanelError(400, 'Invalid sort.');
  return {where: clauses.length ? ' WHERE ' + clauses.join(' AND ') : '', values, sort: sorts[sort]};
}
async function input(request: Request): Promise<Record<string, unknown>> {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new PanelError(415, 'Please send JSON.');
  const reader = request.body?.getReader();
  if (!reader) throw new PanelError(400, 'Missing request.');
  const chunks: Uint8Array[] = []; let length = 0;
  while (true) {
    const {done, value} = await reader.read(); if (done) break;
    length += value.length;
    if (length > 16000) { await reader.cancel(); throw new PanelError(413, 'Request is too large.'); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(length); let offset = 0;
  for (const c of chunks) { bytes.set(c, offset); offset += c.length; }
  try {
    const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (data && typeof data === 'object' && !Array.isArray(data)) return data as Record<string, unknown>;
  } catch { /* Return a specific validation error below. */ }
  throw new PanelError(400, 'Invalid request.');
}
function attachments(value: unknown) {
  if (value == null) return '[]';
  if (!Array.isArray(value) || value.length > 8) throw new PanelError(400, 'Invalid attachments.');
  return JSON.stringify(value.map(item => {
    if (!item || typeof item !== 'object') throw new PanelError(400, 'Invalid attachments.');
    const entry = item as Record<string, unknown>;
    const url = string(entry.url, 200, true), name = string(entry.name, 160, true);
    if (!/^\/api\/studio\/admin\/panel\/files\/[a-f0-9-]{36}$/.test(url)) throw new PanelError(400, 'Invalid attachments.');
    return {url, name};
  }));
}
function audit(db: D1Database, actor: Actor, entry: {order?: Row; thread?: string; email?: string; action: string; field?: string; before?: string; after?: string; note?: string; files?: string; requestId?: string}) {
  return db.prepare('INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,status_field,status_before,status_after,private_note,attachments,created_at,request_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(entry.order?.order_no ?? null, entry.order?.thread_id ?? entry.thread ?? null, String(entry.order?.email ?? entry.email ?? '').toLowerCase() || null,
      actor.email, entry.action, entry.field ?? null, entry.before ?? null, entry.after ?? null, entry.note ?? '', entry.files ?? '[]', Date.now(), entry.requestId ?? null);
}
const sources = ['website', 'email', 'yellow_pages', 'order', 'sample_request'];
const types = ['lead', 'inquiry_customer', 'active_customer'];
const followUps = ['to_contact', 'contacted', 'in_follow_up', 'deal_closed'];
const contactQuery = `WITH emails AS (
    SELECT lower(email) email FROM shop_orders WHERE email!='' UNION SELECT lower(email) FROM chat_threads WHERE email!=''
    UNION SELECT lower(email) FROM customer_accounts UNION SELECT lower(email) FROM admin_contacts),
  customers AS (SELECT e.email,coalesce(nullif(c.name,''),(SELECT name FROM customer_accounts WHERE lower(email)=e.email),
    (SELECT name FROM shop_orders WHERE lower(email)=e.email ORDER BY created_at DESC LIMIT 1),
    (SELECT name FROM chat_threads WHERE lower(email)=e.email ORDER BY created_at DESC LIMIT 1),'') name,
    coalesce(c.company,'') company,coalesce(nullif(c.country,''),(SELECT country FROM shop_orders WHERE lower(email)=e.email ORDER BY created_at DESC LIMIT 1),'') country,
    coalesce(c.source,CASE WHEN EXISTS(SELECT 1 FROM shop_orders WHERE lower(email)=e.email) THEN 'order'
      WHEN EXISTS(SELECT 1 FROM chat_threads WHERE lower(email)=e.email AND id LIKE 'mail-%') THEN 'email'
      WHEN EXISTS(SELECT 1 FROM chat_threads WHERE lower(email)=e.email AND subject LIKE '%sample%') THEN 'sample_request' ELSE 'website' END) source,
    coalesce(c.type,CASE WHEN EXISTS(SELECT 1 FROM shop_orders WHERE lower(email)=e.email AND paid_at IS NOT NULL) THEN 'active_customer' ELSE 'inquiry_customer' END) type,
    coalesce(c.follow_up,'to_contact') follow_up,
    (SELECT count(*) FROM shop_orders WHERE lower(email)=e.email) orders,
    coalesce((SELECT sum(total) FROM shop_orders WHERE lower(email)=e.email AND paid_at IS NOT NULL),0) spent
    FROM emails e LEFT JOIN admin_contacts c ON c.email=e.email)`;
export async function handleAdminPanel(request: Request, db: D1Database, path: string, actor: Actor) {
  try {
    if (actor.role === 'readonly' && request.method !== 'GET') throw new PanelError(403, 'This account has read-only access.');
    await initializePanel(db);
    const url = new URL(request.url), route = path.slice('admin/panel/'.length);
    if (route === 'new-order' && request.method === 'POST') {
      const data = await input(request), name = string(data.name, 200, true), email = string(data.email,160,true).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new PanelError(400,'Please enter a valid email address.');
      const amount = string(data.amount,20,true);
      if (!/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(amount) || Number(amount)<=0) throw new PanelError(400,'Enter a valid USD amount with at most two decimal places.');
      const subject=string(data.subject,200,true),context=string(data.message,2000,true),country=string(data.country,100),now=Date.now(),threadId=crypto.randomUUID(),visitor=crypto.randomUUID();
      const orderNo='LQ-'+new Date(now).toISOString().slice(2,10).replaceAll('-','')+'-'+crypto.randomUUID().slice(0,6).toUpperCase();
      const token=crypto.getRandomValues(new Uint8Array(32)),hash=[...token].map(x=>x.toString(16).padStart(2,'0')).join('');
      await db.batch([
        db.prepare('INSERT INTO chat_visitors(id,token_hash,created_at) VALUES(?,?,?)').bind(visitor,hash,now),
        db.prepare("INSERT INTO chat_threads(id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key) VALUES(?,?,?,?,?,?,'open',?,?,?)").bind(threadId,visitor,name,email,subject,context,now,now,threadId),
        db.prepare("INSERT INTO shop_orders(order_no,thread_id,email,name,country,items,subtotal,shipping,total,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,0,?,'awaiting_payment',?,?)").bind(orderNo,threadId,email,name,country,JSON.stringify([{name:subject,qty:1,unit_price:Number(amount),spec:{description:context}}]),Number(amount),Number(amount),now,now),
        audit(db,actor,{thread:threadId,email,action:'manual_order_created',note:context}),
      ]);
      return json({threadId,orderNo},201);
    }
    if (route === 'orders' && request.method === 'GET' || route === 'orders/export' && request.method === 'POST') {
      const filters = orderFilters(url), base = `WITH records AS (${selectOrders()} UNION ALL ${inquiryOrders()})`;
      const summary = await db.prepare(base + ` SELECT count(*) total,coalesce(sum(CASE WHEN paid_at IS NOT NULL THEN total ELSE 0 END),0) received,
        sum(CASE WHEN record_type='order' AND payment_status!='paid' THEN 1 ELSE 0 END) pending_payment,
        sum(CASE WHEN payment_status='paid' AND file_status='pending_upload' THEN 1 ELSE 0 END) awaiting_files,
        sum(CASE WHEN quotation_status='pending_quotation' THEN 1 ELSE 0 END) pending_quotation FROM records` + filters.where).bind(...filters.values).first();
      if (route.endsWith('/export')) {
        const timeZone=string(url.searchParams.get('time_zone')||'UTC',100);
        try{new Intl.DateTimeFormat('en',{timeZone});}catch{throw new PanelError(400,'Invalid date range.');}
        const count = Number((summary as Row | null)?.total || 0);
        if (count > 10000) throw new PanelError(413, 'Too many records to export. Narrow the filters.');
        const rows: Row[] = [];
        for (let offset = 0; offset < count; offset += 500) {
          const page = await db.prepare(base + ' SELECT * FROM records' + filters.where + ' ORDER BY ' + filters.sort + ' LIMIT 500 OFFSET ?').bind(...filters.values, offset).all<Row>();
          rows.push(...page.results);
        }
        const exportedOrders = JSON.stringify(rows.filter(r => r.record_type === 'order').map(r => r.order_no));
        await db.batch([audit(db, actor, {action: 'orders_exported', note: JSON.stringify({filters: [...url.searchParams], count: rows.length})}),
          db.prepare(`INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,created_at)
            SELECT order_no,thread_id,lower(email),?,'order_exported',? FROM shop_orders
            WHERE order_no IN (SELECT value FROM json_each(?))`).bind(actor.email, Date.now(), exportedOrders)]);
        const zh = url.searchParams.get('lang') === 'zh-CN';
        const columns = zh ? ['订单','客户','日期','总额（USD）','报价','付款','文件','生产','物流','客户邮箱','收货国家','款式数量明细'] : ['Order','Customer','Date','Total (USD)','Quotation','Payment','Files','Production','Shipping','Customer email','Shipping country','Design quantities'];
        return new Response(spreadsheet(columns, rows.map(r => [r.order_no, r.name, new Date(Number(r.created_at)).toLocaleString(zh?'zh-CN':'en-US',{timeZone}), Number(r.total), ...fields.map(f => display(r[f],zh?'zh-CN':'en')), r.email, r.country,
          exportDesigns(r,zh)])), {
          headers: {'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': 'attachment; filename="lacquera-orders.xlsx"', 'Cache-Control': 'no-store, private'},
        });
      }
      const offset = integer(url.searchParams.get('offset'), 1000000);
      const rows = await db.prepare(base + ' SELECT * FROM records' + filters.where + ' ORDER BY ' + filters.sort + ' LIMIT 50 OFFSET ?').bind(...filters.values, offset).all<Row>();
      return json({orders: rows.results, summary, offset});
    }
    const orderMatch = route.match(/^orders\/([\w-]+)(?:\/(status|note|amount))?$/);
    if (orderMatch) {
      const order = await db.prepare(selectOrders() + ' WHERE o.order_no=?').bind(orderMatch[1]).first<Row>();
      if (!order) throw new PanelError(404, 'Order not found.');
      if (!orderMatch[2] && request.method === 'GET') {
        const logs = await db.prepare('SELECT * FROM admin_audit WHERE order_no=? OR (thread_id=? AND order_no IS NULL) ORDER BY id').bind(order.order_no, order.thread_id).all();
        const brief = await db.prepare('SELECT context FROM chat_threads WHERE id=?').bind(order.thread_id).first<Row>();
        const oldNote = await db.prepare('SELECT note,updated_by,updated_at FROM admin_order_notes WHERE order_no=?').bind(order.order_no).first();
        return json({order, logs: logs.results, context: brief?.context || '', previousNote: oldNote, role: actor.role || 'admin'});
      }
      if (request.method !== 'POST') throw new PanelError(405, 'Method not allowed.');
      const data = await input(request), note = string(data.note), files = attachments(data.attachments);
      if (orderMatch[2] === 'note') {
        if (!note && files === '[]') throw new PanelError(400, 'Write a note or attach a file.');
        await audit(db, actor, {order, action: 'private_note', note, files}).run();
        return json({ok: true});
      }
      if (data.confirmed !== true) throw new PanelError(400, 'Confirm this change before saving.');
      if (orderMatch[2] === 'amount') {
        const amount = string(data.amount, 20, true);
        if (!/^(?:0|[1-9]\d{0,6})(?:\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) throw new PanelError(400, 'Enter a valid USD amount with at most two decimal places.');
        if (order.paid_at) throw new PanelError(409, 'Paid order amounts cannot be changed.');
        if (Number(data.previous) !== Number(order.total)) throw new PanelError(409, 'The order changed; refresh before saving.');
        const result = await db.batch([
          db.prepare('UPDATE shop_orders SET total=?,updated_at=? WHERE order_no=? AND total=? AND paid_at IS NULL').bind(Number(amount), Date.now(), order.order_no, order.total),
          db.prepare("INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,private_note,created_at) SELECT ?,?,?,?,'amount_change_note',?,? WHERE changes()>0").bind(order.order_no, order.thread_id, order.email, actor.email, note, Date.now()),
        ]);
        if (!result[0].meta.changes) throw new PanelError(409, 'The order changed; refresh before saving.');
        return json({ok: true});
      }
      const field = string(data.field, 40, true);
      if (!fields.includes(field as Field) || !(statuses[field as Field] as readonly string[]).includes(String(data.value))) throw new PanelError(400, 'Invalid order status.');
      const value = string(data.value, 40, true), key = field as Field;
      if (data.previous !== order[key]) throw new PanelError(409, 'The order changed; refresh before saving.');
      if (field === 'payment_status' && value === 'paid' && data.independentlyVerified !== true) throw new PanelError(400, 'Independently verify payment before marking it paid.');
      if (field === 'payment_status' && order.paid_at && value !== 'paid') throw new PanelError(409, 'Recorded payments cannot be removed here.');
      if (field === 'production_status' && value === 'in_production' && (!order.paid_at || !order.approved_at)) throw new PanelError(409, 'Production requires recorded payment and customer proof approval.');
      const now = Date.now();
      const statements = [db.prepare(`INSERT OR IGNORE INTO admin_order_state VALUES(?,?,?,?,?,?,?,?)`).bind(order.order_no, ...fields.map(f => order[f]), actor.email, now),
        db.prepare(`UPDATE admin_order_state SET ${key}=?,updated_by=?,updated_at=? WHERE order_no=? AND ${key}=?`).bind(value, actor.email, now, order.order_no, order[key]),
        db.prepare("INSERT INTO admin_audit(order_no,thread_id,customer_email,operator,action,status_field,status_before,status_after,private_note,created_at) SELECT ?,?,?,?,'status_changed',?,?,?,?,? WHERE changes()>0")
          .bind(order.order_no, order.thread_id, order.email, actor.email, key, order[key], value, note, now)];
      if (field === 'payment_status' && value === 'paid') statements.push(db.prepare("UPDATE shop_orders SET paid_at=?,paid_by=?,updated_at=? WHERE order_no=? AND paid_at IS NULL AND EXISTS(SELECT 1 FROM admin_order_state WHERE order_no=? AND payment_status='paid')").bind(now, actor.email, now, order.order_no, order.order_no));
      const result = await db.batch(statements);
      if (!result[1].meta.changes) throw new PanelError(409, 'The order changed; refresh before saving.');
      return json({ok: true});
    }
    if (route === 'customers' && request.method === 'GET' || route === 'customers/export' && request.method === 'POST') {
      const clauses: string[] = [], values: string[] = [], q = string(url.searchParams.get('q') || '', 100);
      if (q) { clauses.push("instr(lower(name||' '||company||' '||email),lower(?))>0"); values.push(q); }
      for (const [field, legal] of [['source', sources], ['type', types], ['follow_up', followUps], ['country', null]] as const) {
        const value = string(url.searchParams.get(field) || '', 100);
        if (value) { if (legal && !legal.includes(value)) throw new PanelError(400, 'Invalid customer filter.'); clauses.push(field + '=?'); values.push(value); }
      }
      const where = clauses.length ? ' WHERE ' + clauses.join(' AND ') : '';
      const count = await db.prepare(contactQuery + ' SELECT count(*) total FROM customers' + where).bind(...values).first<Row>();
      const total = Number(count?.total || 0), offset = integer(url.searchParams.get('offset'), 1000000);
      if (route.endsWith('/export') && total > 10000) throw new PanelError(413, 'Too many records to export. Narrow the filters.');
      const customers: Row[] = [];
      const limit = route.endsWith('/export') ? total : 50;
      for (let start = route.endsWith('/export') ? 0 : offset; start < (route.endsWith('/export') ? total : offset + 1); start += 500) {
        customers.push(...(await db.prepare(contactQuery + ' SELECT * FROM customers' + where + ' ORDER BY name,email LIMIT ? OFFSET ?').bind(...values, Math.min(limit, 500), start).all<Row>()).results);
      }
      if (route.endsWith('/export')) {
        await audit(db, actor, {action: 'customers_exported', note: JSON.stringify({filters: [...url.searchParams], count: customers.length})}).run();
        const locale=url.searchParams.get('lang')==='zh-CN'?'zh-CN':'en';
        const headers=locale==='zh-CN'?['姓名','公司','邮箱','国家','来源','类型','跟进状态','订单数','已付金额（USD）']:['Name','Company','Email','Country','Source','Type','Follow-up','Orders','Paid total (USD)'];
        return new Response(spreadsheet(headers, customers.map(c => [c.name,c.company,c.email,c.country,display(c.source,locale),display(c.type,locale),display(c.follow_up,locale),c.orders,c.spent])), {headers: {'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':'attachment; filename="lacquera-customers.xlsx"','Cache-Control':'no-store, private'}});
      }
      const countries = await db.prepare(contactQuery + " SELECT DISTINCT country FROM customers WHERE country!='' ORDER BY country").all();
      return json({customers, total, countries: countries.results});
    }
    if (route === 'customer' && request.method === 'GET') {
      const email = string(url.searchParams.get('email'), 160, true).toLowerCase();
      const customer = await db.prepare(contactQuery + ' SELECT * FROM customers WHERE email=?').bind(email).first<Row>();
      if (!customer) throw new PanelError(404, 'Customer not found.');
      const orders = await db.prepare(selectOrders() + ' WHERE lower(o.email)=? ORDER BY o.created_at DESC LIMIT 50 OFFSET ?').bind(email, integer(url.searchParams.get('offset'), 1000000)).all<Row>();
      const threads = await db.prepare('SELECT id,subject,created_at,status FROM chat_threads WHERE lower(email)=? ORDER BY created_at DESC LIMIT 100').bind(email).all();
      const notes = await db.prepare('SELECT * FROM admin_audit WHERE customer_email=? ORDER BY id').bind(email).all();
      return json({customer, orders: orders.results, threads: threads.results, notes: notes.results});
    }
    if (route === 'customer' && request.method === 'POST') {
      const data = await input(request), email = string(data.email, 160, true).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new PanelError(400, 'Please enter a valid email address.');
      const previous = await db.prepare(contactQuery + ' SELECT * FROM customers WHERE email=?').bind(email).first<Row>();
      if (data.action === 'note') {
        if (!previous) throw new PanelError(404, 'Customer not found.');
        await audit(db, actor, {email, action: 'customer_note', note: string(data.note, 2000, true)}).run();
      } else {
        const follow = string(data.follow_up || previous?.follow_up || 'to_contact', 40), source = string(data.source || previous?.source || 'website', 40), type = string(data.type || previous?.type || 'lead', 40);
        if (!followUps.includes(follow) || !sources.includes(source) || !types.includes(type)) throw new PanelError(400, 'Invalid customer filter.');
        await db.batch([
          db.prepare('INSERT INTO admin_contacts(email,name,company,country,source,type,follow_up,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(email) DO UPDATE SET name=excluded.name,company=excluded.company,country=excluded.country,source=excluded.source,type=excluded.type,follow_up=excluded.follow_up,updated_at=excluded.updated_at')
            .bind(email, string(data.name ?? previous?.name, 200), string(data.company ?? previous?.company, 200), string(data.country ?? previous?.country, 100), source, type, follow, Date.now()),
          audit(db, actor, {email, action: previous ? 'customer_updated' : 'customer_created', before: String(previous?.follow_up || ''), after: follow, note: string(data.note)}),
        ]);
      }
      return json({ok: true});
    }
    const threadMatch = route.match(/^threads\/([\w-]+)(?:\/(note|classify))?$/);
    if (threadMatch) {
      const thread = await db.prepare('SELECT id,name,email,subject,status FROM chat_threads WHERE id=?').bind(threadMatch[1]).first<Row>();
      if (!thread) throw new PanelError(404, 'Conversation not found.');
      if (request.method === 'GET' && !threadMatch[2]) {
        const orders = await db.prepare(selectOrders() + ' WHERE o.thread_id=? ORDER BY o.created_at DESC').bind(thread.id).all();
        const notes = await db.prepare('SELECT * FROM admin_audit WHERE thread_id=? ORDER BY id').bind(thread.id).all();
        const customer = thread.email ? await db.prepare(contactQuery + ' SELECT * FROM customers WHERE email=?').bind(String(thread.email).toLowerCase()).first() : null;
        return json({orders: orders.results, notes: notes.results, customer});
      }
      if (request.method === 'POST' && threadMatch[2]) {
        const data = await input(request), note = string(data.note), files = attachments(data.attachments);
        if (threadMatch[2] === 'note') {
          if (!note && files === '[]') throw new PanelError(400, 'Write a note or attach a file.');
          await audit(db, actor, {thread: String(thread.id), email: String(thread.email), action: 'private_note', note, files}).run();
        } else {
          const kind = string(data.kind, 10, true);
          if (!['quote','sample'].includes(kind)) throw new PanelError(400, 'Invalid request type.');
          const previous=await db.prepare('SELECT kind FROM studio_request_workflows WHERE thread_id=?').bind(thread.id).first<Row>();
          if(previous && previous.kind!==kind)throw new PanelError(409,'This request already has a different workflow.');
          await db.batch([
            db.prepare('INSERT OR IGNORE INTO studio_request_workflows(thread_id,kind) VALUES(?,?)').bind(thread.id, kind),
            audit(db, actor, {thread: String(thread.id), email: String(thread.email), action: kind === 'quote' ? 'added_to_quote' : 'added_to_sample'}),
          ]);
        }
        return json({ok: true});
      }
    }
    const sharedUpload = route.match(/^threads\/([\w-]+)\/file$/);
    if ((route === 'files' || sharedUpload) && request.method === 'POST') {
      if(sharedUpload && !await db.prepare('SELECT id FROM chat_threads WHERE id=?').bind(sharedUpload[1]).first())throw new PanelError(404,'Conversation not found.');
      const length = Number(request.headers.get('content-length'));
      if (length > 4 * 1024 * 1024) throw new PanelError(413, 'Each file must be 4 MB or smaller.');
      const reader = request.body?.getReader();
      if (!reader) throw new PanelError(400, 'Select a file.');
      const parts: Uint8Array[] = []; let size = 0;
      while (true) { const {done, value} = await reader.read(); if (done) break; size += value.length; if (size > 4 * 1024 * 1024) { await reader.cancel(); throw new PanelError(413, 'Each file must be 4 MB or smaller.'); } parts.push(value); }
      const bytes = new Uint8Array(size); let offset = 0; for (const p of parts) { bytes.set(p, offset); offset += p.length; }
      const name = string(url.searchParams.get('name'), 160, true), mime = await attachmentMime(name, bytes) || 'application/octet-stream';
      const response = await uploadArtwork(new Request(request.url, {method:'POST', body:bytes}), db, mime);
      if (!response.ok) return response;
      const file = await response.json<{id: string}>();
      if(sharedUpload){
        await db.batch([db.prepare('INSERT INTO admin_shared_files(thread_id,file_id) VALUES(?,?)').bind(sharedUpload[1],file.id),
          audit(db,actor,{thread:sharedUpload[1],action:'shared_attachment_uploaded',files:JSON.stringify([{url:'/api/studio/admin/media/'+file.id,name}])})]);
        return json({url:'/api/studio/threads/'+sharedUpload[1]+'/attachments/'+file.id,name},201);
      }
      await audit(db, actor, {action:'private_attachment_uploaded', files:JSON.stringify([{url:'/api/studio/admin/panel/files/'+file.id,name}])}).run();
      return json({url:'/api/studio/admin/panel/files/'+file.id,name},201);
    }
    const fileMatch = route.match(/^files\/([a-f0-9-]{36})$/);
    if (fileMatch && request.method === 'GET') return mediaLibrary(db, fileMatch[1], url.searchParams.has('preview'));
    throw new PanelError(404, 'Not found.');
  } catch (error) {
    if (error instanceof PanelError) return json({error:error.message},error.status);
    console.error('Administrator panel request failed', error);
    return json({error:'Unable to complete this request. Please try again.'},500);
  }
}
