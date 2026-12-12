import json,re
def integrate(w,read,write,replace):
 # Every hook below targets the actual current v175 entry point and fails closed
 # when its baseline anchor changes.
 w=replace(w,"import {authAction,accountSession,startSession,safeReturnTo}","import {authAction,accountSession,startSession,safeReturnTo,welcomeNewAccount}")
 w="import {resolveGoogleAccount} from './google-account.mjs';\nimport {lifecycleAsset} from './lifecycle-static.mjs';\n"+w
 w=replace(w,'["login", "register", "forgot"].includes(flow)','["login", "register", "forgot", "magic"].includes(flow)')
 w=replace(w,'["register", "forgot", "login", "verify", "reset"].includes(action)','["register", "forgot", "login", "verify", "reset", "magic", "confirm", "magic-consume", "resend-confirm"].includes(action)')
 w=replace(w,'["login", "register", "forgot"].includes(action)','["login", "register", "forgot", "magic"].includes(action)')
 w=replace(w,'    if (action === "session" && request.method === "GET") {','''    if(action==='benefits'&&request.method==='GET'){const benefit=await promotionPreview(db,await accountSession(request,db),0);return reply({eligible:benefit.eligible,reason:benefit.reason,percent:15});}
    if(action==='cart'){
      const actor=await accountSession(request,db);
      if(request.method==='POST'&&request.headers.get('Origin')!==url.origin)return reply({error:'Please use the Lacquera website.'},403);
      let input;if(request.method==='POST'){const text=await request.text();if(text.length>120000)return reply({error:'Please keep your cart to 20 items or fewer.'},413);try{input=JSON.parse(text);}catch{return reply({error:'Please check your cart.'},400);}}
      return cartAction(request,env,actor,input,{validate:async item=>{const priced=await priceCheckoutItems([item],db);return {...item,name:priced[0].name,image:PRODUCTS[item.id]?.image||'/shop/img/placeholder.jpg'};}});
    }
    if(action==='session'&&request.method==='GET')return authAction(request,env,action);
    if (action === "session" && request.method === "GET") {''')
 auth_marker='    if (action === "register" || action === "forgot") {'
 w=replace(w,auth_marker,"    const modern=await authAction(request,env,action,data,{legacyVerify:verifyCustomerPassword,notify:queueAccountMail});\n    if(modern)return modern;\n"+auth_marker)
 # Legacy links remain usable; delete sidecar credentials if an older password
 # reset changes the main PBKDF2 record, then sign in without a second login.
 w=replace(w,'        db.prepare("DELETE FROM customer_sessions WHERE customer_id=(SELECT id FROM customer_accounts WHERE password_hash=? AND password_salt=?)").bind(hash2, salt),','        db.prepare("DELETE FROM customer_password_credentials WHERE customer_id=(SELECT id FROM customer_accounts WHERE password_hash=? AND password_salt=?)").bind(hash2,salt),\n        db.prepare("DELETE FROM customer_sessions WHERE customer_id=(SELECT id FROM customer_accounts WHERE password_hash=? AND password_salt=?)").bind(hash2, salt),')
 w=replace(w,'      return reply({ ok: true, message: "Your password is ready. Please sign in." });', '''      const owner=await db.prepare('SELECT * FROM customer_accounts WHERE password_hash=? AND password_salt=?').bind(hash2,salt).first();
      if(!owner)throw new CustomerError(400,'This link is invalid or expired.');
      if(action==='verify')await welcomeNewAccount(request,env,owner,{notify:queueAccountMail},data.returnTo);
      return startSession(request,db,owner,{returnTo:data.returnTo});''')
 # Google keeps the established state, PKCE, nonce and signed JWT verification.
 w=replace(w,'scope: "openid email"','scope: "openid email profile"')
 w=replace(w,'      db.prepare("DELETE FROM customer_google_attempts WHERE expires_at<=?").bind(now),','      db.prepare("DELETE FROM customer_google_return_paths WHERE expires_at<=?").bind(now),\n      db.prepare("INSERT INTO customer_google_return_paths(state_hash,return_to,expires_at) VALUES(?,?,?)").bind(await customerTokenHash(state2),safeReturnTo(input2.returnTo),now+ATTEMPT_SECONDS*1000),\n      db.prepare("DELETE FROM customer_google_attempts WHERE expires_at<=?").bind(now),')
 w=replace(w,'  const view = attempt.session_hash ? "details" : "login";',"  const target=await db.prepare('DELETE FROM customer_google_return_paths WHERE state_hash=? RETURNING return_to').bind(await customerTokenHash(state)).first();\n  attempt.return_to=safeReturnTo(target?.return_to);\n  const view = attempt.session_hash ? \"details\" : \"login\";")
 w=replace(w,'  if (!code || code.length > 4096 || url.searchParams.getAll("code").length !== 1 || url.searchParams.has("error")) return fail();', '''  if(url.searchParams.get('error')==='access_denied')return redirect(attempt.session_hash?destination2(attempt.language,'details'):attempt.return_to==='/account/'?'/account/login/'+(attempt.language==='fr'?'?lang=fr':''):attempt.return_to,expiredCookie);
  if (!code || code.length > 4096 || url.searchParams.getAll("code").length !== 1 || url.searchParams.has("error")) return fail();''')
 a=w.index('    if (!customerId) {\n      const existing = ',w.index('async function handleCustomerGoogle('))
 b=w.index('    const responseHeaders = new Headers(session.headers);',a)
 w=w[:a]+'''    const resolved=await resolveGoogleAccount(db,payload);
    const account=resolved.account;
    if(resolved.created)await welcomeNewAccount(request,env,account,{notify:queueAccountMail},attempt.return_to);
    const session=await startSession(request,db,account,{returnTo:attempt.return_to});
'''+w[b:]
 w=replace(w,'    responseHeaders.set("Location", destination2(attempt.language, "details"));','    responseHeaders.set("Location", attempt.return_to);')
 # Admin categories use the existing identity/read-only and Origin guards.
 w=replace(w,'      const operation = await adminOrderActions',"""      if(path==='admin/categories')return categoriesAction(request,db,{canWrite:user.role!=='readonly'});
      if(path==='admin/account-mail'&&request.method==='GET'){const rows=await db.prepare('SELECT e.event_key,e.kind,e.status,e.attempts,e.created_at,e.sent_at,e.last_error,a.email FROM customer_lifecycle_outbox e JOIN customer_accounts a ON a.id=e.customer_id ORDER BY e.created_at DESC LIMIT 50').all();return json4({events:rows.results});}
      if(path==='admin/account-mail'&&request.method==='POST'){const input=await body2(request);if(typeof input.eventKey!=='string'||input.eventKey.length>160)throw new ApiError(400,'Choose a saved email event.');try{return json4(await retryAccountMail(env,input.eventKey));}catch{throw new ApiError(503,'Account email retry is unavailable. Please try again.');}}
      const operation = await adminOrderActions""")
 w=replace(w,'      return json4({ ...values, quickReply: quick?.value || "" });',"      const shop=await db.prepare(\"SELECT value FROM studio_settings WHERE key='shop_all_url'\").first();\n      return json4({ ...values, quickReply: quick?.value || \"\",shopAllUrl:shop?.value||'https://lacqueras.com/products/' });")
 w=replace(w,'      const b2 = await body2(request), statements = [];','''      const b2 = await body2(request), statements = [];
      if(b2.shopAllUrl!==undefined){let u;try{u=new URL(b2.shopAllUrl);}catch{throw new ApiError(400,'Choose a valid website URL.');}if(u.origin!=='https://lacqueras.com'||!u.pathname.startsWith('/products/')||u.username||u.password)throw new ApiError(400,'Use the Lacquera All products URL.');statements.push(db.prepare("INSERT INTO studio_settings(key,value) VALUES('shop_all_url',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(u.href));}''')
 # Display saved discount in all modern order details and shipment notices.
 operations=read('baseline/order-operations.mjs')
 operations=replace(operations,'SELECT o.*,t.context','SELECT o.*,d.discount,d.code discount_code,t.context')
 operations=replace(operations,'FROM shop_orders o JOIN chat_threads','FROM shop_orders o LEFT JOIN shop_order_discounts d ON d.order_no=o.order_no JOIN chat_threads')
 write('order-operations.mjs',operations)
 model=replace(read('baseline/order-model.mjs'),'subtotal:row.subtotal,shipping:row.shipping','subtotal:row.subtotal,discount:Number(row.discount)||0,discount_code:row.discount_code||null,shipping:row.shipping');write('order-model.mjs',model)
 email=replace(read('baseline/order-email.mjs'),"['Shipping',input.shipping==null?'Billed separately':money(input.shipping)]","...(input.discount?[['First-order saving (15%)','−'+money(input.discount)]]:[]),['Shipping',input.shipping==null?'Billed separately':money(input.shipping)]");write('order-email.mjs',email)
 # Customer-facing HTML and actual account client.
 html=read('baseline/login.html')
 html=re.sub(r'<label for="confirm-password">.*?<input[^>]*name="confirm"[^>]*>','',html)
 html=replace(html,'<p class="account-hint">We will email a verification link. Set your password after opening it.</p>','<label for="register-password">Password</label><input id="register-password" name="password" type="password" autocomplete="new-password" minlength="8" maxlength="72" required><p class="account-hint">Use at least 8 characters. Confirm your email afterwards to activate your first-order gift.</p>')
 html=replace(html,'Send verification link ↗','Create account ↗')
 html=replace(html,'Use at least 8 characters. Longer passwords are welcome. The link can only be used once.','Use at least 8 characters, up to 72 bytes. This link can only be used once.')
 magic='<form data-auth-form="magic" method="post" action="/api/customer/magic" hidden><label for="magic-email">Email address</label><input id="magic-email" name="email" type="email" autocomplete="email" required maxlength="254"><p class="account-hint">We will email a one-time sign-in link, valid for 15 minutes.</p><button type="submit" class="sc-button">Email me a sign-in link</button><button type="button" class="account-text-button" data-auth-view="login">Back to sign in</button></form>'
 html=replace(html,'<form data-auth-form="forgot"',magic+'<form data-auth-form="forgot"')
 html=replace(html,'Forgot password?</button>','Forgot password?</button><button type="button" class="account-text-button" data-auth-view="magic">Email me a sign-in link</button>')
 client=read('baseline/customer-account.js')
 client="import {syncAccountCart,clearAccountCart} from '/account/cart-sync.mjs?v=20261211';\n"+client
 client=replace(client,"const login=$('.account-login'),dashboard=$('.account-dashboard');", "const login=$('.account-login'),dashboard=$('.account-dashboard');\nconst returnTo=sessionStorage.getItem('lacquera:auth-return')||new URLSearchParams(location.search).get('returnTo')||'/account/';\nasync function finishSignIn(result){await syncAccountCart();sessionStorage.removeItem('lacquera:auth-return');location.assign(result.returnTo||returnTo);}\nfor(const input of $$('input[type=password]')){const toggle=node('button','Show password','account-password-toggle');toggle.type='button';toggle.setAttribute('aria-label','Show password');toggle.onclick=()=>{const show=input.type==='password';input.type=show?'text':'password';toggle.textContent=show?'Hide password':'Show password';toggle.setAttribute('aria-label',toggle.textContent);};input.after(toggle);}")
 client=replace(client,"flow:googleButton.dataset.googleFlow,language:french?'fr':'en'","flow:googleButton.dataset.googleFlow,language:french?'fr':'en',returnTo:login?returnTo:location.pathname+location.search+location.hash")
 client=replace(client,"for(const flow of ['login','register','forgot'])","for(const flow of ['login','register','forgot','magic'])")
 client=replace(client,"/^#(verify|reset)=([a-f0-9]{64})$/","/^#(verify|reset|confirm|magic)=([a-f0-9]{64})$/")
 client=replace(client,"show('password');return true;", "show('password');if(purpose==='confirm'||purpose==='magic'){const form=$('[data-auth-form=password]');form.querySelector('[name=password]').required=false;form.querySelector('[name=password]').hidden=true;form.querySelector('.account-password-toggle').hidden=true;form.querySelector('label').hidden=true;form.querySelector('[type=submit]').textContent=purpose==='confirm'?'Confirm your email':'Sign in securely';$('#account-token-intro').textContent=purpose==='confirm'?'Confirm your email to activate your account benefits.':'Use your one-time link to sign in.';}return true;")
 client=replace(client,"        if(form.elements.password.value!==form.elements.confirm.value)throw Error(tr('Passwords do not match.','Les mots de passe ne correspondent pas.'));\n",'')
 client=replace(client,"        if([...form.elements.password.value].length<8)","        if(!['confirm','magic'].includes(purpose)&&[...form.elements.password.value].length<8)")
 client=replace(client,"const result=await api(purpose,{token,password:form.elements.password.value});", "const result=await api(purpose==='magic'?'magic-consume':purpose,{token,password:form.elements.password.value||undefined,returnTo});\n        if(result.requiresPassword){const input=form.elements.password;input.hidden=false;input.required=true;form.querySelector('label').hidden=false;form.querySelector('.account-password-toggle').hidden=false;form.querySelector('[type=submit]').textContent='Confirm & save password';status.textContent=result.message;input.focus();return;}\n        if(result.signedIn){await finishSignIn(result);return;}")
 client=replace(client,"const data={email:form.elements.email.value,language:french?'fr':'en'};if(type==='login')data.password=form.elements.password.value;","const data={email:form.elements.email.value,language:french?'fr':'en',returnTo};if(type==='login'||type==='register')data.password=form.elements.password.value;")
 client=replace(client,"if(type==='login'){location.assign('/account/'+suffix);return;}","if(result.signedIn){await finishSignIn(result);return;}")
 client=replace(client,"if(result.signedIn&&!token)location.replace('/account/'+suffix);","if(result.signedIn&&!token)finishSignIn({returnTo});")
 client=replace(client,"await api('logout',{});location.assign", "await api('logout',{});clearAccountCart();location.assign")
 pending="""if(result.verified===false){const banner=node('section',undefined,'account-verify-banner');banner.append(node('h1','Confirm your email'),node('p','Your account is ready. Confirm '+result.email+' to activate your eligible 15% first-order gift and access your orders.'));const resend=node('button','Resend confirmation email');resend.type='button';resend.dataset.resendConfirm='';resend.onclick=()=>run(resend,status,async()=>{const sent=await api('resend-confirm',{returnTo:'/account/'});status.textContent=sent.message;});const shop=node('a','Explore all products');shop.href='/products/';banner.append(resend,document.createTextNode(' · '),shop);workspace.before(banner);status.textContent='';return syncAccountCart();}return syncAccountCart().then(()=>refresh()).then(()=>{status.textContent='';workspace.hidden=false;});"""
 client=replace(client,"return refresh().then(()=>{status.textContent='';workspace.hidden=false;});",pending)
 # Decode existing overlay assets to retain current order UI and admin enhancements.
 ops=read('baseline/operations-static.mjs');entries=json.loads(ops[ops.index('new Map(')+8:ops.index(');\n')]);existing=dict(entries)
 orders=existing['/customer-orders.mjs'];orders=replace(orders,"box.append(el('h4','Shipping address')", "if(o.discount)box.append(el('p','First-order saving (15%): −'+money(o.discount)));\n  box.append(el('h4','Shipping address')")
 enhancements=existing['/admin/order-enhancements.mjs'];enhancements=replace(enhancements,"  const payment=el('details'", "  if(order.discount)root.append(el('p',tr('First-order saving (15%): −','首单优惠（15%）：−')+'$'+Number(order.discount).toFixed(2)));\n  const payment=el('details'")
 panel="const lifecycleStyle=document.createElement('link');lifecycleStyle.rel='stylesheet';lifecycleStyle.href='/account/lifecycle.css?v=20261211';document.head.append(lifecycleStyle);\n"+read('baseline/admin-panel.mjs');panel=replace(panel,'      content.replaceChildren(heading(allowed[1]),frame);',"      content.replaceChildren(heading(allowed[1]),frame);\n      if(route==='settings'){const {mountCategorySettings}=await import('/admin/category-settings.mjs?v=20261211');if(current===generation)await mountCategorySettings(content,{canWrite:canWrite()});}")
 # Modify the preserved base shop script; v175 sticker transformations still run.
 base=json.loads(read('baseline/storefront-base.mjs').split('=',1)[1].strip().removesuffix(';'))
 shop=base['shopScript'];shop="import {syncAccountCart,requestCartSync} from '/account/cart-sync.mjs?v=20261211';\nimport {createPromotionController} from '/account/checkout-promotion.mjs?v=20261211';\n"+shop
 shop=replace(shop,'} catch {} updateCount(); },','} catch {} updateCount(); requestCartSync(); },')
 shop=replace(shop,"  const root = $('#lqx-checkout'); if (!root) return;","  const root = $('#lqx-checkout'); if (!root) return;\n  await syncAccountCart();")
 shop=replace(shop,'  function render() {\n    const L = lines();',"  const promotion=createPromotionController({getItems:()=>checkoutCart.get().map(i=>({id:i.id,sel:i.sel,...(i.pvcQuoteToken?{pvcQuoteToken:i.pvcQuoteToken}:{}),...(i.productQuoteToken?{productQuoteToken:i.productQuoteToken}:{})})),getEmail:()=>form.elements.email.value,onChange:()=>render(),root:freightSummary});\n  const giftRow=document.createElement('div');giftRow.innerHTML='<dt>First-order saving (15%)</dt><dd data-saving></dd>';freightSummary.querySelector('dl').append(giftRow);\n  form.elements.email.addEventListener('input',()=>render());\n  fetch('/api/customer/session').then(r=>r.json()).then(s=>{if(s.signedIn&&!form.elements.email.value){form.elements.email.value=s.email;render();}}).catch(()=>{});\n  window.addEventListener('lacquera:cart-synced',()=>{updateCount();render();});\n  function render() {\n    const L = lines();")
 shop=replace(shop,'    const waiting=freightPending||!!freightError||ship==null;',"    const offer=promotion.update(sub);giftRow.hidden=!offer.discount;giftRow.querySelector('[data-saving]').textContent='−'+money(offer.discount);\n    const waiting=freightPending||!!freightError||ship==null||offer.pending||!!offer.error;")
 shop=replace(shop,'money(sub+(ship||0))','money(sub-(promotion.state.discount||0)+(ship||0))')
 shop=replace(shop,'    const total = sub + (ship || 0);','    const total = sub - (promotion.state.discount||0) + (ship || 0);')
 shop=replace(shop,'if (!form.reportValidity() || freightPending || freightError ||','if (!form.reportValidity() || promotion.state.pending || promotion.state.error || freightPending || freightError ||')
 shop=replace(shop,'Math.round((subtotal+(expectedShipping||0))*100)/100','Math.round((subtotal-(promotion.state.discount||0)+(expectedShipping||0))*100)/100')
 shop=replace(shop,'return (subtotal + (shipping(subtotal) || 0)).toFixed(2);','return (subtotal - (promotion.state.discount||0) + (shipping(subtotal) || 0)).toFixed(2);')
 shop=replace(shop,'    const amount = () => {',"    const amount = () => {\n      if(promotion.state.pending||promotion.state.error)throw Error('Wait for the first-order offer check.');")
 # Global cart counts and deferred persistence work on product pages as well.
 shop+="\nwindow.addEventListener('lacquera:cart-synced',updateCount);if(!document.querySelector('#lqx-checkout'))syncAccountCart();import('/account/benefits.mjs?v=20261211');\n"
 base['shopScript']=shop;write('storefront-base.mjs','export const storefrontBase='+json.dumps(base,ensure_ascii=False)+';\n')
 assets={'/account/login/':html,'/account/':read('baseline/account.html'),'/customer-account.js':client,'/admin/panel.mjs':panel,'/customer-orders.mjs':orders,'/admin/order-enhancements.mjs':enhancements,'/server/order-model.mjs':model}
 for filename in ['cart-sync.mjs','checkout-promotion.mjs','benefits.mjs']:assets['/account/'+filename]=read('public/'+filename)
 assets['/admin/category-settings.mjs']=read('public/category-settings.mjs');assets['/account/lifecycle.css']=read('public/lifecycle.css')
 for path in ['/account/login/','/account/']:
  assets[path]=assets[path].replace('</head>','<link rel="stylesheet" href="/account/lifecycle.css?v=20261211"></head>').replace('/customer-account.js?v=13','/customer-account.js?v=20261211')
 write('lifecycle-assets.json',json.dumps(assets,ensure_ascii=False))
 product=read('baseline/products.html').replace('</body>','<script type="module" src="/account/benefits.mjs?v=20261211"></script></body>');a=product.index('<main');b=product.index('</main>',a)
 product_head=product[:a]+'<main id="main">';product_tail='</main>'+product[b+7:]
 static="import {renderCategories} from './shop-categories.mjs';\nconst assets=new Map("+json.dumps(list(assets.items()),ensure_ascii=False)+");\n"
 static+='export async function lifecycleAsset(request,env){if(!["GET","HEAD"].includes(request.method))return null;const u=new URL(request.url),path=u.pathname;if(path==="/products/"){try{return new Response(request.method==="HEAD"?null:'+json.dumps(product_head)+'+await renderCategories(env.DB)+'+json.dumps(product_tail)+',{headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store"}});}catch{return new Response("Products are temporarily unavailable. Please contact the studio.",{status:503});}}if(!assets.has(path))return null;let body=assets.get(path);if(path.endsWith("/"))body=body.replace("</head>","<link rel=\\"stylesheet\\" href=\\"/account/lifecycle.css?v=20261211\\"></head>");return new Response(request.method==="HEAD"?null:body,{headers:{"Content-Type":(path.endsWith(".css")?"text/css":/\\.(?:mjs|js)$/.test(path)?"text/javascript":"text/html")+"; charset=utf-8","Cache-Control":"no-store","X-Lacquera-Accounts":"20261211"}});}\n'
 # Simpler literal replacement keeps JS attribute quoting valid.
 static=static.replace('body=body.replace("</head>","<link rel=\\"stylesheet\\" href=\\"/account/lifecycle.css?v=20261211\\"></head>");','body=body.replace("</head>",\'<link rel="stylesheet" href="/account/lifecycle.css?v=20261211"></head>\');')
 static=static.replace(json.dumps(product_head),json.dumps(product_head.replace('</head>','<link rel="stylesheet" href="/account/lifecycle.css?v=20261211"></head>')))
 write('lifecycle-static.mjs',static)
 w=replace(w,'response = stickerStorefront.asset(request) || cottonAsset(request)', 'response = await lifecycleAsset(request,env) || stickerStorefront.asset(request) || cottonAsset(request)')
 return w
