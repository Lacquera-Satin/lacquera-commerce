from pathlib import Path
import json,re,shutil,os
ROOT=Path(__file__).parent
OUT=ROOT/'generated';OUT.mkdir(exist_ok=True)
import subprocess
node=os.environ.get('NODE_BINARY') or shutil.which('node') or str(Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe')
subprocess.run([str(node),str(ROOT/'deployment/extract-sticker-content.mjs')],check=True,cwd=ROOT)
subprocess.run([str(node),str(ROOT/'deployment/make-privacy-page.mjs')],check=True,cwd=ROOT)
def read(p):return (ROOT/p).read_text(encoding='utf-8')
def write(p,s):(OUT/p).write_text(s,encoding='utf-8',newline='\n')
def replace(s,a,b,count=1):
 n=s.count(a)
 if n!=count:raise ValueError(f'Expected {count} anchors, found {n}: {a[:110]}')
 return s.replace(a,b)
preserved=['worker.js','sticker-entry.mjs','sticker-routing.mjs','operations-static.mjs','order-model.mjs','order-email.mjs','order-operations.mjs','cotton-static.mjs','sticker-catalog.mjs','sticker-storefront.mjs','storefront-base.mjs']
allowed=set(preserved)|{f.name for f in (ROOT/'src').glob('*.mjs')}|{'lifecycle-static.mjs'}
for f in OUT.glob('*'):
 if f.is_file() and f.suffix in ['.mjs','.js'] and f.name not in allowed:
  assert f.resolve().parent==OUT.resolve()
  f.unlink()
for name in preserved:write(name,read('baseline/'+name))
for f in (ROOT/'src').glob('*.mjs'):write(f.name,f.read_text(encoding='utf-8'))
w=read('baseline/worker.js')
w="import {authAction,accountSession,startSession,safeReturnTo} from './customer-auth.mjs';\nimport {queueAccountMail,retryAccountMail} from './lifecycle-mail.mjs';\nimport {cartAction} from './customer-cart.mjs';\nimport {promotionPreview,promotionStatements,paymentLines} from './welcome-promotion.mjs';\nimport {categoriesAction} from './shop-categories.mjs';\n"+w
# Extract the real quote validation, retaining cotton/PVC/manual quotes unchanged.
start=w.index('  await ensureSamplesEnabled(db, items);',w.index('async function createOrder('))
end=w.index('  const subtotal = ',start)
pricing=w[start:end]
w=w[:start]+'  const priced = await priceCheckoutItems(items,db);\n'+w[end:]
helper='async function priceCheckoutItems(items,db){\n'+pricing+'  return priced;\n}\n'
w=replace(w,'async function createOrder(request, env, ctx) {',helper+'async function createOrder(request, env, ctx) {')
w=replace(w,'b2.items.length > 20 && (hasCotton(b2.items) || hasPvc(b2.items) || hasSamples(b2.items))','b2.items.length > 20')
saved_start=w.index('  const saved = await db.prepare(',w.index('async function createOrder('))
saved_end=w.index('  const existing = ',saved_start)
saved=w[saved_start:saved_end].replace(', cookieHeaders', '').replace('200, cookieHeaders','200').replace('409, cookieHeaders','409')
w=w[:saved_start]+w[saved_end:]
w=replace(w,'  const requestDigest = await sha(JSON.stringify(b2));','  const requestDigest = await sha(JSON.stringify(b2));\n'+saved)
account='  const account = env.CUSTOMER_ACCOUNTS_ENABLED === "true" && env.CUSTOMER_EMAIL_FROM && env.RESEND_API_KEY ? await customerIdentity(request, db) : null;'
w=replace(w,account,'')
w=replace(w,'  const total = Math.round((subtotal + (ship || 0)) * 100) / 100;',account+'\n  const promotion = await promotionPreview(db,account,subtotal,customer.email);\n  const total = Math.round((promotion.netSubtotal + (ship || 0)) * 100) / 100;')
w=replace(w,'    `Products: ${money(subtotal)}`,','    `Products: ${money(subtotal)}`,\n    ...(promotion.discount ? [`First-order saving (15%): -${money(promotion.discount)}`] : []),')
w=replace(w,'  const threadId = crypto.randomUUID(), now = Date.now();','  const threadId = crypto.randomUUID(), now = Date.now();\n  const giftStatements=promotionStatements(db,account,orderNo,promotion,now);')
w=replace(w,'      db.prepare("INSERT INTO chat_threads (id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key)', '      ...giftStatements.before,\n      db.prepare("INSERT INTO chat_threads (id,visitor_id,name,email,subject,context,status,created_at,updated_at,request_key)')
w=replace(w,'      ...account ? [','      ...giftStatements.after,\n      ...account ? [')
w=replace(w,'    throw e;\n  }\n  const alert = notifyOwner','    if(promotion.discount)throw new HttpError(409,"Your first-order offer changed. Reload checkout and review the total.");\n    throw e;\n  }\n  const alert = notifyOwner')
w=replace(w,'    const lines = priced.map((p2) => ({ name: `${p2.name}: ${p2.q.lines[0]?.label || ""}`, amount: p2.q.total }));\n    if (ship) lines.push({ name: `Shipping (${customer.speed})`, amount: ship });','    const lines = paymentLines(priced,promotion,ship,customer.speed);')
# Same validated products drive the checkout preview; the posted amount is never trusted.
anchor='    if (path === "/api/shop/order") return await createOrder(request, env, ctx);'
w=replace(w,anchor,'''    if (path === "/api/shop/promotion") {
      if(request.headers.get('Origin')!==new URL(request.url).origin)throw new HttpError(403,'Please use the Lacquera website.');
      await rate(env.DB,'promotion:'+await sha(request.headers.get('cf-connecting-ip')||'local'),120,36e5);
      const input=await readJson(request);
      if(!Array.isArray(input.items)||!input.items.length||input.items.length>20)throw new HttpError(400,'Please check your cart.');
      if(input.items.some(it=>it?.productQuoteToken!==undefined)&&input.items.length!==1)throw new HttpError(400,'Product quotes must be checked out separately.');
      const priced=await priceCheckoutItems(input.items,env.DB),gross=priced.reduce((sum,p)=>sum+p.q.total,0);
      const actor=env.CUSTOMER_ACCOUNTS_ENABLED==='true'?await accountSession(request,env.DB):null;
      return json2(await promotionPreview(env.DB,actor,gross,input.email));
    }
'''+anchor)
from integrate import integrate
w=integrate(w,read,write,replace)
from harden import harden
w=harden(w,read,write,replace,OUT)
write('worker.js',w)
from content_updates import apply_content
apply_content(OUT,replace)
from payment_updates import apply_payments
apply_payments(OUT,replace)
import subprocess
node=os.environ.get('NODE_BINARY') or shutil.which('node') or str(Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe')
subprocess.run([str(node),str(ROOT/'deployment/make-release.mjs')],check=True,cwd=ROOT)
print('Built current guarded production overlay with preserved content and payment recovery.')
