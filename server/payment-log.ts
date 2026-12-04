async function prepareLog(db:D1Database){
  await db.prepare('CREATE TABLE IF NOT EXISTS studio_payment_log (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, order_no TEXT NOT NULL, stage TEXT NOT NULL, http INTEGER, issue TEXT, debug_id TEXT)').run();
}
export async function logPayment(db:D1Database|undefined,order:string,stage:string,response?:Response){
  if(!db)return;
  try{
    const detail=response&&!response.ok?await response.clone().json<{details?:{issue?:string}[];name?:string}>().catch(()=>null):null;
    const safe=(value:unknown)=>typeof value==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(value)?value:null;
    const issue=safe(detail?.details?.[0]?.issue)||safe(detail?.name);
    await prepareLog(db);
    await db.batch([db.prepare('INSERT INTO studio_payment_log(at,order_no,stage,http,issue,debug_id) VALUES(?,?,?,?,?,?)').bind(Date.now(),order,stage,response?.status??null,issue,safe(response?.headers.get('paypal-debug-id'))),
      db.prepare('DELETE FROM studio_payment_log WHERE id <= (SELECT MAX(id)-2000 FROM studio_payment_log)')]);
  }catch{console.error('Payment diagnostic unavailable');}
}
export async function paymentLog(db:D1Database){
  await prepareLog(db);
  return (await db.prepare('SELECT at,order_no,stage,http,issue,debug_id FROM studio_payment_log ORDER BY id DESC LIMIT 100').all()).results;
}
