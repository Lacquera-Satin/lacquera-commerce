import json,re
def harden(w,read,write,replace,out):
 w="import {cartImage} from './cart-image.mjs';\n"+w
 w=replace(w,"PRODUCTS[item.id]?.image||'/shop/img/placeholder.jpg'",'cartImage(item,{products:PRODUCTS,gallery:storefrontBase.gallery})')
 w=replace(w,'safeReturnTo,welcomeNewAccount}', 'safeReturnTo,welcomeNewAccount,reconcileWelcome}')
 w=replace(w,'legacyVerify:verifyCustomerPassword,notify:queueAccountMail}', 'legacyVerify:verifyCustomerPassword,notify:queueAccountMail,retry:retryAccountMail}')
 w=replace(w,'    if(modern)return modern;',"    if(modern){if(modern.ok&&action==='login'){try{const user=await modern.clone().json();await reconcileWelcome(request,env,user.id,{notify:queueAccountMail,retry:retryAccountMail});}catch{}}return modern;}")
 w=replace(w,'const resolved=await resolveGoogleAccount(db,payload);','const resolved=await resolveGoogleAccount(db,payload,{returnTo:attempt.return_to});')
 # Welcome intents are inserted in the same transactions as email/Google signup.
 # The old verification flow also records one before acknowledging completion.
 anchor='db.prepare("UPDATE customer_email_tokens SET used_at=? WHERE customer_id=(SELECT id FROM customer_accounts WHERE password_hash=? AND password_salt=?) AND used_at IS NULL").bind(now, hash2, salt)'
 w=replace(w,anchor,anchor+",\n        db.prepare(\"INSERT OR IGNORE INTO customer_welcome_intents(customer_id,return_to,created_at) SELECT id,?,? FROM customer_accounts WHERE password_hash=? AND password_salt=? AND ?='verify'\").bind(safeReturnTo(data.returnTo),now,hash2,salt,action)")
 query='SELECT e.event_key,e.kind,e.status,e.attempts,e.created_at,e.sent_at,e.last_error,a.email FROM customer_lifecycle_outbox e JOIN customer_accounts a ON a.id=e.customer_id ORDER BY e.created_at DESC LIMIT 50'
 new_query="SELECT * FROM (SELECT e.event_key,e.kind,e.status,e.attempts,e.created_at,e.sent_at,e.last_error,a.email FROM customer_lifecycle_outbox e JOIN customer_accounts a ON a.id=e.customer_id UNION ALL SELECT 'welcome:'||i.customer_id,'welcome','pending',0,i.created_at,NULL,'preparing_welcome',a.email FROM customer_welcome_intents i JOIN customer_accounts a ON a.id=i.customer_id WHERE NOT EXISTS(SELECT 1 FROM customer_lifecycle_outbox e WHERE e.event_key='welcome:'||i.customer_id)) ORDER BY created_at DESC LIMIT 50"
 w=replace(w,"db.prepare('"+query+"')",'db.prepare('+json.dumps(new_query)+')')
 w=replace(w,'try{return json4(await retryAccountMail(env,input.eventKey));}',"try{const event=await db.prepare('SELECT event_key FROM customer_lifecycle_outbox WHERE event_key=?').bind(input.eventKey).first();return json4(!event&&input.eventKey.startsWith('welcome:')?await reconcileWelcome(request,env,input.eventKey.slice(8),{notify:queueAccountMail,retry:retryAccountMail}):await retryAccountMail(env,input.eventKey));}")
 assets=json.loads((out/'lifecycle-assets.json').read_text(encoding='utf-8'))
 assets['/privacy/']=read('public/privacy-updated.html');assets['/privacy/index.html']=read('public/privacy-updated.html')
 client=assets['/customer-account.js'];client=replace(client,"import {syncAccountCart,clearAccountCart} from '/account/cart-sync.mjs?v=20261211';\n",'')
 auth=read('src/customer-auth.mjs');safe=auth[auth.index('export function safeReturnTo'):auth.index('export async function accountSession')].replace('export ','',1)
 prelude="\n"+safe+"\nlet cartSyncModule;const syncAccountCart=async id=>(await(cartSyncModule ||= import('/account/cart-sync.mjs?v=20261211'))).syncAccountCart(id);const clearAccountCart=async()=>(await(cartSyncModule ||= import('/account/cart-sync.mjs?v=20261211'))).clearAccountCart();\n"
 client=replace(client,"'use strict';","'use strict';"+prelude)
 client=replace(client,"const returnTo=sessionStorage.getItem('lacquera:auth-return')||new URLSearchParams(location.search).get('returnTo')||'/account/';", "const returnTo=safeReturnTo(sessionStorage.getItem('lacquera:auth-return')||new URLSearchParams(location.search).get('returnTo')||'/account/');")
 client=replace(client,'await syncAccountCart();sessionStorage.removeItem','await syncAccountCart(result.id);sessionStorage.removeItem')
 client=replace(client,'location.assign(result.returnTo||returnTo);','location.assign(safeReturnTo(result.returnTo||returnTo));')
 client=replace(client,"await api('logout',{});clearAccountCart();", "await api('logout',{});await clearAccountCart();")
 client=replace(client,"banner.append(resend,document.createTextNode(' · '),shop);", "const pendingSignout=node('button','Sign out');pendingSignout.type='button';pendingSignout.onclick=()=>run(pendingSignout,status,async()=>{await api('logout',{});await clearAccountCart();location.assign('/');});banner.append(resend,document.createTextNode(' · '),shop,document.createTextNode(' · '),pendingSignout);")
 assets['/customer-account.js']=client
 for path in ['/account/','/account/login/']:assets[path]=re.sub(r'/customer-account\.js\?v=[^"\s]+','/customer-account.js?v=20261211',assets[path])
 static=(out/'lifecycle-static.mjs').read_text(encoding='utf-8');start=static.index('const assets=new Map(');end=static.index(');\n',start)
 static=static[:start]+'const assets=new Map('+json.dumps(list(assets.items()),ensure_ascii=False)+static[end:]
 write('lifecycle-assets.json',json.dumps(assets,ensure_ascii=False));write('lifecycle-static.mjs',static)
 operations=(out/'order-operations.mjs').read_text(encoding='utf-8')
 operations=replace(operations,'total:row.total,amount,reason,url:link,kind','total:row.total,subtotal:row.subtotal,discount:row.discount||0,shipping:row.shipping,amount,reason,url:link,kind');write('order-operations.mjs',operations)
 email=(out/'order-email.mjs').read_text(encoding='utf-8')
 email=replace(email,"['Amount due',money(input.amount)+' USD']","...(!balance&&input.discount?[['Products',money(input.subtotal)],['First-order saving (15%)','−'+money(input.discount)],['Shipping',input.shipping==null?'Billed separately':money(input.shipping)]]:[]),['Amount due',money(input.amount)+' USD']")
 email=replace(email,'Amount due: ${money(input.amount)} USD\\nReason:',"Amount due: ${money(input.amount)} USD\\n${!balance&&input.discount?'First-order saving (15%): -'+money(input.discount)+'\\n':''}Reason:")
 write('order-email.mjs',email)
 return w
