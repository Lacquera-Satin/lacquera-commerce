type Json = Record<string, unknown>;
class WorkflowError extends Error { constructor(public status: number, message: string) { super(message); } }
const reply = (data: unknown, status = 200) => Response.json(data, {status, headers: {'Cache-Control': 'no-store, private'}});
const text = (value: unknown, max: number, required = false) => {
  if (typeof value !== 'string') { if (required) throw new WorkflowError(400, 'Please complete the required fields.'); return ''; }
  const result = value.trim();
  if (result.length > max || (required && !result)) throw new WorkflowError(400, 'Please check the required fields and text length.');
  return result;
};
function messageKey(data: Json) {
  const key = text(data.clientId,80);
  if (key && !/^[\w-]{8,80}$/.test(key)) throw new WorkflowError(400,'Invalid request identifier.');
  return key || crypto.randomUUID();
}
async function duplicate(db:D1Database,threadId:string,key:string,message:string) {
  const previous=await db.prepare('SELECT sender,body FROM chat_messages WHERE thread_id=? AND client_id=?').bind(threadId,key).first<{sender:string;body:string}>();
  if (!previous) return false;
  if (previous.sender!=='studio'||previous.body!==message) throw new WorkflowError(409,'This request identifier was already used for a different message.');
  return true;
}
async function saveMessage(db:D1Database,statement:D1PreparedStatement,threadId:string,message:string,now:number,key:string) {
  if (await duplicate(db,threadId,key,message)) return;
  const count=await db.prepare('SELECT count(*) n FROM chat_messages WHERE thread_id=?').bind(threadId).first<{n:number}>();
  if((count?.n||0)>=500)throw new WorkflowError(409,'This conversation is full; contact the customer in a new conversation.');
  try {
    const results=await db.batch([statement,
      db.prepare("INSERT INTO chat_messages(thread_id,sender,body,created_at,client_id) SELECT ?,'studio',?,?,? WHERE changes()>0").bind(threadId,message,now,key),
      db.prepare("UPDATE chat_threads SET status='open',updated_at=? WHERE id=? AND EXISTS (SELECT 1 FROM chat_messages WHERE thread_id=? AND client_id=?)").bind(now,threadId,threadId,key)]);
    if (!results[0].meta.changes || !results[1].meta.changes) throw new WorkflowError(409,'This action requires the correct current state. Refresh and try again.');
  } catch (error) {
    if (await duplicate(db,threadId,key,message)) return;
    throw error;
  }
}
async function body(request: Request): Promise<Json> {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new WorkflowError(415, 'Please send JSON.');
  const reader=request.body?.getReader();if(!reader)throw new WorkflowError(400,'Missing request.');
  const chunks:Uint8Array[]=[];let size=0;
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>12000){await reader.cancel();throw new WorkflowError(413,'Request is too large.');}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  const raw=new TextDecoder().decode(bytes);
  try { const data = JSON.parse(raw); if (data && typeof data === 'object' && !Array.isArray(data)) return data; } catch {}
  throw new WorkflowError(400, 'Invalid request.');
}
const requestKind = `CASE WHEN w.kind IS NOT NULL THEN w.kind
  WHEN t.subject IN ('Free Sample Kit request','Material sample request') THEN 'sample'
  WHEN t.subject IN ('Business card quotation','Cards + design assistance') OR lower(t.subject) LIKE '% quotation' THEN 'quote' END`;

export async function handleStudioWorkflows(request: Request, db: D1Database, path: string): Promise<Response | null> {
  if (!path.startsWith('admin/workflows')) return null;
  try {
    const url = new URL(request.url);
    if (path === 'admin/workflows/requests' && request.method === 'GET') {
      const kind = url.searchParams.get('kind');
      if (kind !== 'quote' && kind !== 'sample') throw new WorkflowError(400, 'Invalid request type.');
      const state=url.searchParams.get('state')||'all',offset=Number(url.searchParams.get('offset')||0),id=text(url.searchParams.get('id'),80);
      if(id&&!/^[\w-]{8,80}$/.test(id))throw new WorkflowError(400,'Invalid request identifier.');
      if(!['all','pending','done'].includes(state)||!Number.isSafeInteger(offset)||offset<0||offset>1000000)throw new WorkflowError(400,'Invalid request filter.');
      const rows = await db.prepare(`SELECT t.id,t.name,t.email,t.subject,t.context,t.status,t.created_at,t.updated_at,
        w.quote_cents,w.quote_currency,w.quoted_at,w.address,w.carrier,w.tracking,w.shipped_at
        FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id
        WHERE (${requestKind})=? AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)
        AND (?='' OR t.id=?) AND (?='all' OR (?='pending' AND t.status='open' AND (CASE WHEN ?='quote' THEN w.quoted_at ELSE w.shipped_at END) IS NULL) OR (?='done' AND (CASE WHEN ?='quote' THEN w.quoted_at ELSE w.shipped_at END) IS NOT NULL))
        ORDER BY t.updated_at DESC,t.id DESC LIMIT 101 OFFSET ?`).bind(kind,id,id,state,state,kind,state,kind,offset).all();
      return reply({requests: rows.results.slice(0,100),hasMore:rows.results.length>100});
    }
    if (path === 'admin/workflows/overview' && request.method === 'GET') {
      const counts = await db.prepare(`SELECT
        (SELECT COUNT(*) FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE (${requestKind})='quote' AND w.quoted_at IS NULL AND t.status='open' AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)) quotes,
        (SELECT COUNT(*) FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE (${requestKind})='sample' AND w.shipped_at IS NULL AND t.status='open' AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)) samples,
        (SELECT COUNT(*) FROM shop_orders o LEFT JOIN studio_order_workflows w ON w.order_no=o.order_no WHERE coalesce(w.stage,'proofing')='proofing' AND o.status!='cancelled') proofs,
        (SELECT COUNT(*) FROM shop_orders o JOIN studio_order_workflows w ON w.order_no=o.order_no WHERE w.stage='production' AND o.status!='cancelled') shipments,
        (SELECT COUNT(*) FROM chat_threads t WHERE t.status='open' AND EXISTS (SELECT 1 FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='visitor' AND m.id>t.admin_seen_id)) chats`).first();
      const filter=url.searchParams.get('kind')||'all',offset=Number(url.searchParams.get('offset')||0);
      if(!['all','quotes','samples','proofs','shipments','chats'].includes(filter)||!Number.isSafeInteger(offset)||offset<0||offset>1000000)throw new WorkflowError(400,'Invalid task filter.');
      const tasks=await db.prepare(`WITH tasks AS (
        SELECT 'quotes' kind,t.id id,t.subject title,t.name detail,t.updated_at updated FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE (${requestKind})='quote' AND w.quoted_at IS NULL AND t.status='open' AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)
        UNION ALL SELECT 'samples',t.id,t.subject,t.name,t.updated_at FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE (${requestKind})='sample' AND w.shipped_at IS NULL AND t.status='open' AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)
        UNION ALL SELECT 'proofs',o.order_no,o.order_no,o.name,o.updated_at FROM shop_orders o LEFT JOIN studio_order_workflows w ON w.order_no=o.order_no WHERE coalesce(w.stage,'proofing')='proofing' AND o.status!='cancelled'
        UNION ALL SELECT 'shipments',o.order_no,o.order_no,o.name,w.updated_at FROM shop_orders o JOIN studio_order_workflows w ON w.order_no=o.order_no WHERE w.stage='production' AND o.status!='cancelled'
        UNION ALL SELECT 'chats',t.id,t.subject,t.name,t.updated_at FROM chat_threads t WHERE t.status='open' AND EXISTS (SELECT 1 FROM chat_messages m WHERE m.thread_id=t.id AND m.sender='visitor' AND m.id>t.admin_seen_id)
        ) SELECT * FROM tasks WHERE (?='all' OR kind=?) ORDER BY updated DESC,id DESC LIMIT 101 OFFSET ?`).bind(filter,filter,offset).all();
      return reply({counts,tasks:tasks.results.slice(0,100),hasMore:tasks.results.length>100});
    }
    if (path === 'admin/workflows/customers' && request.method === 'GET') {
      const offset=Number(url.searchParams.get('offset')||0);
      if(!Number.isSafeInteger(offset)||offset<0||offset>1000000)throw new WorkflowError(400,'Invalid page.');
      const rows = await db.prepare(`SELECT 'account' type,c.id id,c.email,c.name,COUNT(o.order_no) orders,coalesce(SUM(CASE WHEN o.paid_at IS NOT NULL THEN o.total ELSE 0 END),0) spent,max(o.created_at) last_order
        FROM customer_accounts c LEFT JOIN customer_order_links l ON l.customer_id=c.id LEFT JOIN shop_orders o ON o.order_no=l.order_no GROUP BY c.id
        UNION ALL
        SELECT 'guest' type,lower(o.email) id,lower(o.email) email,(SELECT g.name FROM shop_orders g WHERE lower(g.email)=lower(o.email) AND NOT EXISTS (SELECT 1 FROM customer_order_links gl WHERE gl.order_no=g.order_no) ORDER BY g.created_at DESC,g.order_no DESC LIMIT 1) name,count(*) orders,SUM(CASE WHEN o.paid_at IS NOT NULL THEN o.total ELSE 0 END) spent,max(o.created_at) last_order
        FROM shop_orders o WHERE NOT EXISTS (SELECT 1 FROM customer_order_links l WHERE l.order_no=o.order_no) GROUP BY lower(o.email)
        ORDER BY last_order DESC,type,id LIMIT 101 OFFSET ?`).bind(offset).all();
      return reply({customers: rows.results.slice(0,100),hasMore:rows.results.length>100,currency: 'USD'});
    }
    if (path === 'admin/workflows/customer-orders' && request.method === 'GET') {
      const type=url.searchParams.get('type'),id=text(url.searchParams.get('id'),160,true),offset=Number(url.searchParams.get('offset')||0);
      if ((type !== 'account' && type !== 'guest')||!Number.isSafeInteger(offset)||offset<0||offset>1000000) throw new WorkflowError(400,'Invalid customer type or page.');
      const statement=type==='account'
        ? db.prepare('SELECT o.order_no,o.total,o.paid_at,o.created_at FROM shop_orders o JOIN customer_order_links l ON l.order_no=o.order_no WHERE l.customer_id=? ORDER BY o.created_at DESC,o.order_no DESC LIMIT 101 OFFSET ?')
        : db.prepare('SELECT o.order_no,o.total,o.paid_at,o.created_at FROM shop_orders o WHERE lower(o.email)=? AND NOT EXISTS (SELECT 1 FROM customer_order_links l WHERE l.order_no=o.order_no) ORDER BY o.created_at DESC,o.order_no DESC LIMIT 101 OFFSET ?');
      const orders=await statement.bind(id,offset).all();
      return reply({orders:orders.results.slice(0,100),hasMore:orders.results.length>100});
    }
    if (path === 'admin/workflows/insights' && request.method === 'GET') {
      const now = new Date(), quarter = Math.floor(now.getUTCMonth()/3)*3;
      const start = Date.UTC(now.getUTCFullYear(), quarter, 1);
      const counts = await db.prepare(`SELECT (SELECT count(*) FROM shop_orders WHERE created_at>=?) orders,
        (SELECT count(*) FROM studio_order_workflows WHERE stage='shipped' AND updated_at>=?) shipped,
        (SELECT count(*) FROM studio_request_workflows WHERE kind='sample' AND shipped_at>=?) samples`).bind(start,start,start).first();
      const monday = Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())-((now.getUTCDay()+6)%7)*86400000;
      const since = monday-11*7*86400000;
      const rows = await db.prepare("SELECT date(created_at/1000,'unixepoch','weekday 0','-6 days') week,count(*) count FROM shop_orders WHERE created_at>=? GROUP BY week ORDER BY week").bind(since).all<{week:string;count:number}>();
      const byWeek=new Map(rows.results.map(row=>[row.week,row.count]));
      const weeks=Array.from({length:12},(_,i)=>{const week=new Date(since+i*7*86400000).toISOString().slice(0,10);return {week,count:byWeek.get(week)||0};});
      return reply({counts,weeks,start});
    }
    const classifyMatch=path.match(/^admin\/workflows\/classify\/([\w-]+)$/);
    if(classifyMatch&&request.method==='POST'){
      const id=classifyMatch[1],data=await body(request),kind=text(data.kind,10,true);
      if(kind!=='quote'&&kind!=='sample')throw new WorkflowError(400,'Invalid request type.');
      const t=await db.prepare("SELECT t.id,w.kind FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE t.id=? AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)").bind(id).first<{id:string;kind:string|null}>();
      if(!t)throw new WorkflowError(404,'Request not found or already belongs to an order.');
      if(t.kind&&t.kind!==kind)throw new WorkflowError(409,'This request already has a different workflow.');
      await db.prepare("INSERT OR IGNORE INTO studio_request_workflows(thread_id,kind) VALUES(?,?)").bind(id,kind).run();
      const saved=await db.prepare('SELECT kind FROM studio_request_workflows WHERE thread_id=?').bind(id).first<{kind:string}>();
      if(saved?.kind!==kind)throw new WorkflowError(409,'This request changed; reload and try again.');
      return reply({ok:true});
    }
    const orderMatch = path.match(/^admin\/workflows\/order\/([\w-]+)\/(proof|production|ship|reminder|tracking)$/);
    if (orderMatch && request.method === 'POST') {
      const [,orderNo,action] = orderMatch, data = await body(request);
      const order = await db.prepare('SELECT thread_id,paid_at,status FROM shop_orders WHERE order_no=?').bind(orderNo).first<{thread_id:string;paid_at:number|null;status:string}>();
      if (!order) throw new WorkflowError(404,'Order not found.');
      if (order.status==='cancelled') throw new WorkflowError(409,'This order is cancelled.');
      if(action==='tracking'){
        const carrier=text(data.carrier,100,true),tracking=text(data.tracking,150,true);
        const saved=await db.prepare("INSERT INTO studio_order_workflows(order_no,stage,carrier,tracking,updated_at) SELECT order_no,'proofing',?,?,? FROM shop_orders WHERE order_no=? AND status!='cancelled' ON CONFLICT(order_no) DO UPDATE SET carrier=excluded.carrier,tracking=excluded.tracking,updated_at=excluded.updated_at").bind(carrier,tracking,Date.now(),orderNo).run();
        if(!saved.meta.changes)throw new WorkflowError(409,'Order is no longer editable.');
        return reply({ok:true});
      }
      const now=Date.now(),key=messageKey(data);
      let statement:D1PreparedStatement, message:string;
      if (action === 'proof') {
        const proof=text(data.proof,1000,true);
        let link:URL;
        try { link=new URL(proof); } catch { throw new WorkflowError(400,'Enter a valid HTTPS proof link.'); }
        if (link.protocol!=='https:' || link.username || link.password) throw new WorkflowError(400,'Enter a valid HTTPS proof link.');
        statement=db.prepare("INSERT INTO studio_order_workflows(order_no,stage,proof,proof_revision,updated_at) SELECT ?,'awaiting_customer',?,?,? WHERE EXISTS (SELECT 1 FROM shop_orders WHERE order_no=? AND status!='cancelled') ON CONFLICT(order_no) DO UPDATE SET stage='awaiting_customer',proof=excluded.proof,proof_revision=excluded.proof_revision,approved_at=NULL,updated_at=excluded.updated_at WHERE stage IN ('proofing','awaiting_customer','approved')").bind(orderNo,proof,key,now,orderNo);
        message=`Your proof for ${orderNo} is ready: ${proof}\nPlease review it carefully and approve it using the button in this conversation.`;
      } else if (action === 'production') {
        statement=db.prepare("UPDATE studio_order_workflows SET stage='production',updated_at=? WHERE order_no=? AND stage='approved' AND approved_at IS NOT NULL AND EXISTS (SELECT 1 FROM shop_orders WHERE order_no=? AND paid_at IS NOT NULL AND status!='cancelled')").bind(now,orderNo,orderNo);
        message=`Your approved and paid order ${orderNo} has entered production.`;
      } else if (action === 'ship') {
        const carrier=text(data.carrier,100,true),tracking=text(data.tracking,150,true);
        statement=db.prepare("UPDATE studio_order_workflows SET stage='shipped',carrier=?,tracking=?,updated_at=? WHERE order_no=? AND stage='production' AND EXISTS (SELECT 1 FROM shop_orders WHERE order_no=? AND status!='cancelled')").bind(carrier,tracking,now,orderNo,orderNo);
        message=`Your order ${orderNo} has shipped. Carrier: ${carrier}. Tracking: ${tracking}.`;
      } else {
        statement=db.prepare("UPDATE studio_order_workflows SET updated_at=? WHERE order_no=? AND stage='awaiting_customer' AND EXISTS (SELECT 1 FROM shop_orders WHERE order_no=? AND status!='cancelled')").bind(now,orderNo,orderNo);
        message=`A reminder to review and approve the proof for ${orderNo} in this conversation.`;
      }
      await saveMessage(db,statement,order.thread_id,message,now,key);
      return reply({ok:true});
    }
    const addressMatch=path.match(/^admin\/workflows\/sample\/([\w-]+)\/address$/);
    if(addressMatch&&request.method==='POST'){
      const id=addressMatch[1],data=await body(request),address=text(data.address,1000,true);
      const t=await db.prepare(`SELECT ${requestKind} kind FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE t.id=? AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)`).bind(id).first<{kind:string|null}>();
      if(!t||t.kind!=='sample')throw new WorkflowError(404,'Sample request not found.');
      const result=await db.prepare("INSERT INTO studio_request_workflows(thread_id,kind,address) VALUES(?,'sample',?) ON CONFLICT(thread_id) DO UPDATE SET address=excluded.address WHERE kind='sample' AND shipped_at IS NULL").bind(id,address).run();
      if(!result.meta.changes)throw new WorkflowError(409,'This sample has already shipped.');
      return reply({ok:true});
    }
    const match = path.match(/^admin\/workflows\/(quote|sample)\/([\w-]+)$/);
    if (match && request.method === 'POST') {
      const [,kind,id] = match, data = await body(request);
      const t = await db.prepare(`SELECT t.id,${requestKind} kind FROM chat_threads t LEFT JOIN studio_request_workflows w ON w.thread_id=t.id WHERE t.id=? AND NOT EXISTS (SELECT 1 FROM shop_orders o WHERE o.thread_id=t.id)`).bind(id).first<{id:string;kind:string|null}>();
      if (!t || t.kind !== kind) throw new WorkflowError(404, 'Request not found.');
      const now = Date.now(), key = messageKey(data);
      let statement: D1PreparedStatement, message: string;
      if (kind === 'quote') {
        const amount = text(data.amount, 20, true);
        if (!/^(?:0|[1-9]\d{0,7})(?:\.\d{1,2})?$/.test(amount)) throw new WorkflowError(400, 'Enter a valid USD amount with at most two decimal places.');
        const cents = Math.round(Number(amount)*100);
        if (cents <= 0 || !Number.isSafeInteger(cents)) throw new WorkflowError(400, 'Quote must be greater than zero.');
        statement = db.prepare("INSERT INTO studio_request_workflows(thread_id,kind,quote_cents,quote_currency,quoted_at) VALUES(?,'quote',?,'USD',?) ON CONFLICT(thread_id) DO UPDATE SET quote_cents=excluded.quote_cents,quote_currency='USD',quoted_at=excluded.quoted_at WHERE kind='quote'").bind(id,cents,now);
        message = `Quotation: USD ${(cents/100).toFixed(2)}. Please reply here if you have any questions.`;
      } else {
        const address=text(data.address,1000,true), carrier=text(data.carrier,100,true), tracking=text(data.tracking,150,true);
        statement = db.prepare("INSERT INTO studio_request_workflows(thread_id,kind,address,carrier,tracking,shipped_at) VALUES(?,'sample',?,?,?,?) ON CONFLICT(thread_id) DO UPDATE SET address=excluded.address,carrier=excluded.carrier,tracking=excluded.tracking,shipped_at=excluded.shipped_at WHERE kind='sample' AND shipped_at IS NULL").bind(id,address,carrier,tracking,now);
        message = `Your sample kit has been shipped to: ${address}\nCarrier: ${carrier}. Tracking: ${tracking}.`;
      }
      await saveMessage(db,statement,id,message,now,key);
      return reply({ok:true});
    }
    throw new WorkflowError(404, 'Not found.');
  } catch (error) {
    if (error instanceof WorkflowError) return reply({error:error.message},error.status);
    console.error('Studio workflow request failed');
    return reply({error:'Unable to complete this request. Please try again.'},500);
  }
}
