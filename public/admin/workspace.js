(()=>{
'use strict';
const $=s=>document.querySelector(s),app=$('#admin-app'),nav=$('.admin-tabs');
const style=document.createElement('link');style.rel='stylesheet';style.href='/admin/workspace.css?v=4';document.head.append(style);
const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const api=async(path,data)=>{const r=await fetch('/api/studio/'+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});const result=await r.json();if(!r.ok)throw Error(result.error||'Unable to complete this action.');return result;};
const btn=(label,fn,cls='workspace-button')=>{const b=make('button',label,cls);b.type='button';b.addEventListener('click',fn);return b;};
let settingsForm,settingsPromise,settingsLoaded=false;
const views=[['workbench','Workbench'],['inbox','Inbox'],['orders','Orders'],['quotes','Quotes'],['samples','Sample kits'],['customers','Customers'],['stats','Insights'],['payments','Payments'],['shipping','Shipping'],['media','Media library'],['settings','Settings']];
const extras=new Map();
for(const [id,label] of views){
 let button=nav.querySelector(`[data-view="${id}"]`);
 if(!button){button=make('button',label);button.type='button';button.dataset.view=id;}
 if(id==='settings')button.textContent=label;
 nav.append(button);
 if(!['inbox','orders','settings'].includes(id)){const section=make('section',undefined,'workspace-view');section.hidden=true;section.dataset.panel=id;app.append(section);extras.set(id,section);}
}
extras.get('payments').append($('#payments-template').content.cloneNode(true));
const paypalForm = $('#paypal-form');
$('.admin-brand span').textContent=' / Studio';
const theme=make('button','Theme','theme-toggle');theme.type='button';theme.setAttribute('aria-label','Toggle dark mode');$('.admin-header').append(theme);
const unreadOption=make('option','Unread open conversations');unreadOption.value='unread';$('#thread-filter').append(unreadOption);
const classify=make('div',undefined,'workspace-classify'),classifyStatus=make('span');classifyStatus.setAttribute('role','status');let activeThread='';
window.addEventListener('studio-thread-selected',event=>{activeThread=event.detail;classifyStatus.textContent='';});
for(const [kind,label] of [['quote','Add to quotes'],['sample','Add to sample kits']])classify.append(btn(label,async()=>{if(!activeThread)return;const id=activeThread;classifyStatus.textContent='Saving…';try{await api('admin/workflows/classify/'+encodeURIComponent(id),{kind});if(activeThread===id)classifyStatus.textContent='Request classified.';}catch(e){if(activeThread===id)classifyStatus.textContent=e.message;}},'workspace-ghost'));
classify.append(classifyStatus);$('.conversation-header').after(classify);
try{const savedTheme=localStorage.getItem('studio-theme');if(savedTheme)document.documentElement.dataset.theme=savedTheme;}catch(e){console.warn('Theme preference unavailable',e);}
theme.addEventListener('click',()=>{const dark=document.documentElement.dataset.theme?document.documentElement.dataset.theme==='dark':matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=dark?'light':'dark';try{localStorage.setItem('studio-theme',document.documentElement.dataset.theme);}catch(e){console.warn('Theme preference unavailable',e);}});
const page=(root,title,lead)=>{root.replaceChildren(make('h1',title),make('p',lead,'workspace-lead'));};
const error=(root,e)=>root.append(make('p',e.message||'Unable to load data.','workspace-error'));
const date=n=>new Date(n).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'});
let route='workbench',ready=false,token=0,taskFilter='all',selectedTask='all',pendingTarget='',requestSequence=0,requestShown=0;
async function loadShipping(){
 const root=extras.get('shipping');
 page(root,'Shipping settings','Manage shipment tracking in customer order details.');
 const settings=await api('admin/shipping-settings');
 const label=make('label'), enabled=make('input'), status=make('p');
 enabled.type='checkbox';enabled.checked=settings.enabled;
 label.append(enabled,document.createTextNode(' Show 4PX shipment tracking'));
 const keyLabel=make('label','4PX App Key'),secretLabel=make('label','4PX App Secret');
 const key=make('input'),secret=make('input');key.value=settings.appKey;secret.type='password';secret.autocomplete='new-password';
 secret.placeholder=settings.configured?'Saved securely':'Enter app secret';
 keyLabel.append(key);secretLabel.append(secret);
 status.setAttribute('role','status');
 const save=btn('Save changes',async()=>{
   save.disabled=true;
   try{await api('admin/shipping-settings',{enabled:enabled.checked,appKey:key.value,secret:secret.value});settings.appKey=key.value.trim();result.textContent='';if(secret.value)secret.placeholder='Saved securely';secret.value='';status.textContent='Shipping settings saved.';}
   catch(e){status.textContent=e.message;}finally{save.disabled=false;}
 });
 const card=make('section',undefined,'workspace-panel shipping-card');
 const title=make('h2','4PX tracking');
 title.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 5h12v12H2z M14 9h4l4 4v4h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/></svg>');
 label.className='shipping-enable';
 const fields=make('div',undefined,'shipping-fields');fields.append(keyLabel,secretLabel);
 key.placeholder='Enter app key';key.spellcheck=false;
 const footer=make('div',undefined,'shipping-actions');footer.append(save,status);
 card.append(title,label,fields,make('p','When marking an order as shipped, enter 4PX as the carrier and add its tracking number.'),footer);
 const testArea=make('section',undefined,'shipping-card workspace-panel');
 const testFields=make('div',undefined,'shipping-fields'),numberLabel=make('label','4PX tracking number'),number=make('input');
 number.maxLength=50;numberLabel.append(number);testFields.append(numberLabel);
 const result=make('p');result.setAttribute('role','status');
 const test=btn('Test connection',async()=>{
   result.textContent='';
   if(!number.value.trim()){number.focus();result.textContent='Enter a real tracking number.';return;}
   if(secret.value||key.value.trim()!==settings.appKey){result.textContent='Save your credentials before testing.';return;}
   test.disabled=true;result.textContent='Contacting 4PX…';
   try{const response=await api('admin/shipping-test',{tracking:number.value.trim()});
     result.textContent='Live connection verified. Tracking updates returned: '+response.scans+'.';
   }catch(e){result.textContent=e.message;}finally{test.disabled=false;}
 });
 const actions=make('div',undefined,'shipping-actions');actions.append(test,result);
 testArea.append(make('h2','Test live connection'),make('p','Look up an existing shipment using the saved credentials.'),testFields,actions);
 const freight=make('form',undefined,'workspace-panel shipping-card');
 const parcelFields=make('div',undefined,'shipping-fields');
 for(const [name,title] of [['country','Destination country code'],['postcode','Postal code'],['weight','Packed weight (g)'],['length','Length (cm)'],['width','Width (cm)'],['height','Height (cm)']]){
   const label=make('label',title),input=make('input');input.name=name;
   if(name==='country'){input.maxLength=2;input.placeholder='US';}
   if(!['country','postcode'].includes(name)){input.type='number';input.min='0.01';input.step=name==='weight'?'1':'0.01';}
   input.required=['weight','country'].includes(name);label.append(input);parcelFields.append(label);
 }
 const estimate=make('button','Estimate freight','workspace-button'),quotes=make('div');quotes.setAttribute('role','status');
 freight.append(make('h2','4PX freight estimate'),parcelFields,estimate,quotes);
 freight.addEventListener('submit',async e=>{
   e.preventDefault();estimate.disabled=true;quotes.textContent='Requesting rates…';
   try{const {rates}=await api('admin/freight-estimate',Object.fromEntries(new FormData(freight)));
     quotes.replaceChildren(...rates.map(r=>make('p',r.channel+' · CNY '+r.cny.toFixed(2)+(r.days?' · '+r.days:''))));
     if(!rates.length)quotes.textContent='No available rates for this parcel.';
   }catch(e){quotes.textContent=e.message;}finally{estimate.disabled=false;}
 });
 root.append(card,testArea,freight);
}
async function loadMedia(){
 const root=extras.get('media');page(root,'Media library','Website photography and artwork uploaded through the product configurator.');
 root.append(make('h2','Website photography'));
 const photographs=make('div',undefined,'media-grid');root.append(photographs);
 for(const photo of window.LacqueraPhotos){
   const src=photo.src||'/library/'+photo.filename;
   const card=make('article',undefined,'media-card');
   const preview=make('a',undefined,'media-preview');preview.href=src;preview.target='_blank';preview.rel='noopener';preview.setAttribute('aria-label','Preview '+photo.title);
   const image=make('img');image.alt=photo.description;image.loading='lazy';image.src=src;preview.append(image);
   const link=make('a','Download image');link.href=src;link.download=src.split('/').pop();
   card.append(preview,make('strong',photo.title),make('small',photo.description),link);photographs.append(card);
 }
 root.append(make('h2','Customer artwork'));
 const {files}=await api('admin/media');
 if(!files.length)root.append(make('p','No artwork uploaded yet.'));
 const grid=make('div',undefined,'media-grid');root.append(grid);
 for(const file of files){
   const url='/api/studio/admin/media/'+file.id,card=make('article',undefined,'media-card');
   const preview=make('a',undefined,'media-preview');preview.href=url+'?preview';preview.target='_blank';preview.rel='noopener';preview.setAttribute('aria-label','Preview '+file.name);
   const fallback=()=>{const tile=make('div',(file.name.split('.').pop()||'File').toUpperCase(),'media-preview media-format');preview.replaceWith(tile);};
   card.append(preview);
   if(/\.(png|jpe?g|webp|gif)$/i.test(file.name)){
     const image=make('img');image.alt=file.name;image.loading='lazy';image.onerror=fallback;image.src=preview.href;preview.append(image);
   }else if(/\.pdf$/i.test(file.name)){preview.textContent='Open PDF preview ↗';}else fallback();
   const link=make('a','Download original');link.href=url;link.download=file.name;
   card.append(make('strong',file.name),make('small',Math.ceil(file.size/1024)+' KB · '+date(file.created)),link);grid.append(card);
 }

}
function go(id){if(location.hash==='#'+id)show();else location.hash=id;}
function show(){
 if(!ready)return;
 route=views.some(([id])=>'#'+id===location.hash)?location.hash.slice(1):'workbench';
 nav.querySelectorAll('[data-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===route)));
 for(const [id,section] of extras)section.hidden=id!==route;
 window.dispatchEvent(new CustomEvent('studio-view-change',{detail:route}));
 const current=++token;
 const loader={workbench,quotes:()=>requests('quote'),samples:()=>requests('sample'),customers,stats,shipping:loadShipping,media:loadMedia,payments:loadPayments,settings:loadSettings}[route];
 if(loader)Promise.resolve(loader(current)).catch(e=>{if(current===token){const root=extras.get(route)||$('#settings-view');error(root,e);}});
}
nav.addEventListener('click',e=>{const button=e.target.closest('[data-view]');if(button){taskFilter='all';go(button.dataset.view);}});
addEventListener('hashchange',show);
function start(){ready=true;loadSettings().catch(e=>{$('#admin-status').textContent=e.message;});show();}
new MutationObserver(()=>{if(!ready&&!app.hidden)start();}).observe(app,{attributes:true,attributeFilter:['hidden']});
if(!app.hidden)start();
async function workbench(current){
 const root=extras.get('workbench');page(root,'Workbench','Everything waiting on you today.');
 const loading=make('p','Loading tasks…','workspace-lead');root.append(loading);
 const data=await api('admin/workflows/overview?kind='+selectedTask);if(current!==token)return;loading.remove();const {counts}=data;
 const cards=make('div',undefined,'workspace-grid');
 const entries=[['Quotes to send',counts.quotes,'quotes'],['Proofs to review',counts.proofs,'proofs'],['Orders to ship',counts.shipments,'shipments'],['Sample kits to send',counts.samples,'samples'],['Chats to answer',counts.chats,'chats']];
 const all=entries.reduce((sum,row)=>sum+Number(row[1]||0),0);
 const filterCard=(label,count,kind)=>{const card=btn('',()=>{selectedTask=kind;workbench(++token).catch(e=>error(root,e));},'workspace-stat'+(selectedTask===kind?' is-active':''));card.setAttribute('aria-pressed',String(selectedTask===kind));card.append(make('span',label),make('strong',String(count||0)));return card;};
 cards.append(filterCard('All tasks',all,'all'));
 const list=make('div',undefined,'workspace-task-list');
 for(const [label,count,kind] of entries)cards.append(filterCard(label,count,kind));
 let shown=0;
 function appendTasks(result){
 for(const task of result.tasks){const row=make('div',undefined,'workspace-row'),info=make('div');info.append(make('h3',task.title),make('p',`${task.detail} · ${date(task.updated)} · ${task.kind}`,'workspace-meta'));const open=()=>{
   if(task.kind==='chats'){go('inbox');window.dispatchEvent(new CustomEvent('studio-order-conversation',{detail:task.id}));}
   else if(task.kind==='quotes'||task.kind==='samples'){pendingTarget=task.id;taskFilter='pending';go(task.kind);}
   else{go('orders');setTimeout(()=>window.dispatchEvent(new CustomEvent('studio-orders-search',{detail:task.id})),0);}
  };row.append(info,btn('Open ↗',open,'workspace-ghost'));list.append(row);}
 shown+=result.tasks.length;
 if(!shown)list.append(make('p','No tasks match this filter.','workspace-empty'));
 if(result.hasMore){const more=btn('Load more tasks',async()=>{more.disabled=true;try{const next=await api('admin/workflows/overview?'+new URLSearchParams({kind:selectedTask,offset:String(shown)}));if(current!==token)return;more.remove();appendTasks(next);}catch(e){more.disabled=false;error(list,e);}},'workspace-ghost');list.append(more);}
 }
 appendTasks(data);
 root.append(cards,list);
}
async function requests(kind,append=false){
 const current=++requestSequence,root=extras.get(kind==='quote'?'quotes':'samples'),state=taskFilter,target=append?'':pendingTarget;
 const previousMore=root.querySelector('[data-request-more]');if(append&&previousMore)previousMore.disabled=true;
 if(!append){requestShown=0;page(root,kind==='quote'?'Quotes':'Sample kits',kind==='quote'?'Quotation requests received in customer conversations.':'Requests received for physical sample kits.');
  const tabs=make('div',undefined,'workspace-tabs');
  for(const [value,label] of [['all','All'],['pending',kind==='quote'?'To quote':'To ship'],['done',kind==='quote'?'Quoted':'Shipped']]){const tab=btn(label,()=>{pendingTarget='';taskFilter=value;requests(kind).catch(e=>error(root,e));},state===value?'workspace-button':'workspace-ghost');tab.setAttribute('aria-pressed',String(state===value));tabs.append(tab);}root.append(tabs);
  if(target)root.append(btn('Show all requests',()=>{pendingTarget='';taskFilter='all';requests(kind).catch(e=>error(root,e));},'workspace-ghost'));
  root.append(make('p','Loading requests…','workspace-lead'));
 }
 let data;
 try{const params=new URLSearchParams({kind,state,offset:String(append?requestShown:0),id:target});data=await api('admin/workflows/requests?'+params);}
 catch(e){if(append&&previousMore)previousMore.disabled=false;throw e;}
 if(root.hidden||current!==requestSequence)return;
 if(append)previousMore?.remove();else root.querySelector('.workspace-lead:last-child')?.remove();
 if(!data.requests.length&&!append){root.append(make('p','No requests match this filter.','workspace-empty'));return;}
 for(const item of data.requests){
  const row=make('article',undefined,'workspace-row'),head=make('div');row.dataset.threadId=item.id;
  head.append(make('h3',item.subject),make('p',`${item.name} · ${item.email||'No email'} · ${date(item.created_at)}`,'workspace-meta'));
  const detail=make('details');detail.append(make('summary','View request'),make('pre',item.context||'No project brief provided.'));
  head.append(detail);row.append(head);
  const right=make('div',undefined,'workspace-right');
  right.append(make('span',kind==='quote'?(item.quoted_at?`Quoted · USD ${(item.quote_cents/100).toFixed(2)}`:'To quote'):(item.shipped_at?'Shipped':'To ship'),'workspace-chip'));
  right.append(btn('Open conversation',()=>{go('inbox');window.dispatchEvent(new CustomEvent('studio-order-conversation',{detail:item.id}));},'workspace-ghost'));
  row.append(right);
  if(kind==='sample'&&item.shipped_at)row.append(make('p',`${item.address} · ${item.carrier} · ${item.tracking}`,'workspace-note'));
  if(kind==='quote'||!item.shipped_at){
   if(kind==='sample'){
    const addressForm=make('form',undefined,'workspace-form workspace-note'),label=make('label','Complete delivery address'),input=make('input');input.name='address';input.required=true;input.maxLength=1000;input.value=item.address||'';label.append(input);
    const save=make('button','Save address','workspace-ghost');save.type='submit';const feedback=make('span');feedback.setAttribute('role','status');addressForm.append(label,save,feedback);
    addressForm.addEventListener('submit',async event=>{event.preventDefault();save.disabled=true;feedback.textContent='Saving…';try{await api(`admin/workflows/sample/${encodeURIComponent(item.id)}/address`,{address:input.value});feedback.textContent='Address saved.';form.elements.address.value=input.value;}catch(e){feedback.textContent=e.message;}finally{save.disabled=false;}});
    row.append(addressForm);
   }
   const form=make('form',undefined,'workspace-form workspace-note');
   const fields=kind==='quote'?[['amount','Quotation amount (USD)','number']]:[['address','Complete delivery address','text'],['carrier','Carrier','text'],['tracking','Tracking number','text']];
   for(const [name,label,type] of fields){const field=make('label',label),input=make('input');input.name=name;input.type=type;input.required=true;if(name==='address')input.value=item.address||'';if(name==='amount'){input.min='0.01';input.step='0.01';}input.maxLength=name==='address'?1000:150;field.append(input);form.append(field);}
   const submit=make('button',kind==='quote'?'Send quote to chat':'Mark shipped and notify chat','workspace-button');submit.type='submit';const message=make('span');message.setAttribute('role','status');form.append(submit,message);
   form.addEventListener('input',()=>{delete form.dataset.requestId;});
   form.addEventListener('submit',async event=>{event.preventDefault();if(!confirm(kind==='quote'?'Send this quotation to the customer conversation?':'Confirm the kit has shipped to this address?'))return;submit.disabled=true;message.textContent='Saving…';form.dataset.requestId||=crypto.randomUUID();try{await api(`admin/workflows/${kind}/${encodeURIComponent(item.id)}`,{...Object.fromEntries(new FormData(form)),clientId:form.dataset.requestId});await requests(kind);}catch(e){message.textContent=e.message;submit.disabled=false;}});
   row.append(form);
  }
  root.append(row);
  if(pendingTarget===item.id){row.tabIndex=-1;row.focus({preventScroll:true});row.scrollIntoView({block:'center'});pendingTarget='';}
 }
 requestShown+=data.requests.length;
 if(data.hasMore){const more=btn('Load more requests',()=>requests(kind,true).catch(e=>error(root,e)),'workspace-ghost');more.dataset.requestMore='';root.append(more);}
}
async function customers(current){
 const root=extras.get('customers');page(root,'Customers','Registered accounts use verified links; unlinked guest orders are grouped separately by checkout email.');
 const data=await api('admin/workflows/customers');if(root.hidden||current!==token)return;
 if(!data.customers.length){root.append(make('p','No checkout customers yet.','workspace-empty'));return;}
 const wrap=make('div',undefined,'workspace-table-wrap'),table=make('table',undefined,'workspace-table'),thead=make('thead'),header=make('tr');
 for(const title of ['Name','Email','Orders','Paid spend (USD)','Last order'])header.append(make('th',title));thead.append(header);table.append(thead);
 const body=make('tbody'),details=make('section',undefined,'workspace-panel');details.hidden=true;let shown=0,detailSequence=0;
 async function customerOrders(c){
  const seq=++detailSequence;let orderCount=0;details.hidden=false;details.replaceChildren(make('h2',c.email),make('p','Loading…'));
  async function loadOrders(more){
   if(more)more.disabled=true;
   try{const p=new URLSearchParams({type:c.type,id:c.id,offset:String(orderCount)}),result=await api('admin/workflows/customer-orders?'+p);if(seq!==detailSequence||current!==token)return;
    if(more)more.remove();else details.replaceChildren(make('h2',c.email));
    if(!result.orders.length&&!orderCount)details.append(make('p','No linked orders.'));
    for(const o of result.orders)details.append(btn(`${o.order_no} · ${date(o.created_at)} · USD ${Number(o.total).toFixed(2)}`,()=>{go('orders');setTimeout(()=>window.dispatchEvent(new CustomEvent('studio-orders-search',{detail:o.order_no})),0);},'workspace-ghost'));
    orderCount+=result.orders.length;
    if(result.hasMore){const next=btn('Load more orders',()=>loadOrders(next),'workspace-ghost');details.append(next);}
   }catch(e){if(more)more.disabled=false;error(details,e);}
  }
  await loadOrders();
 }
 function appendCustomers(result){
  for(const c of result.customers){const tr=make('tr');for(const value of [c.name||'—',`${c.email} (${c.type})`,String(c.orders),new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c.spent),c.last_order?date(c.last_order):'—'])tr.append(make('td',value));const cell=make('td');cell.append(btn('Orders ↗',()=>customerOrders(c),'workspace-ghost'));tr.append(cell);body.append(tr);}
  shown+=result.customers.length;
  if(result.hasMore){const more=btn('Load more customers',async()=>{more.disabled=true;try{const next=await api('admin/workflows/customers?offset='+shown);if(current!==token)return;more.remove();appendCustomers(next);}catch(e){more.disabled=false;error(root,e);}},'workspace-ghost');root.append(more);}
 }
 table.append(body);wrap.append(table);root.append(wrap,details,make('p','Paid spend excludes unpaid orders.','workspace-meta'));appendCustomers(data);
}
async function stats(){
 const root=extras.get('stats');page(root,'Insights','Orders and shipments in the current calendar quarter.');
 const data=await api('admin/workflows/insights');if(root.hidden)return;
 const grid=make('div',undefined,'workspace-grid');
 for(const [label,value] of [['Orders this season',data.counts.orders],['Shipped',data.counts.shipped],['Sample kits sent',data.counts.samples],['Sample kit to order rate','Unavailable']]){const card=make('div',undefined,'workspace-stat');card.append(make('span',label),make('strong',String(value)));grid.append(card);}root.append(grid,make('p','Conversion is unavailable because sample requests are not reliably linked to later orders.','workspace-meta'));
 const panel=make('section',undefined,'workspace-panel');panel.append(make('h2','Orders per week'),make('p','Last 12 weeks, including this week.','workspace-meta'));
 const chart=make('div',undefined,'workspace-bars'),max=Math.max(1,...data.weeks.map(w=>w.count));
 for(const w of data.weeks){const col=make('div',undefined,'workspace-bar-col'),bar=make('div',undefined,'workspace-bar');bar.style.height=Math.max(4,w.count/max*130)+'px';bar.title=`${w.week}: ${w.count}`;col.append(make('span',String(w.count)),bar,make('small',w.week.slice(5)));chart.append(col);}panel.append(chart);root.append(panel);
}
let sandboxOrderId;
const sandboxForm = $('#sandbox-form');
sandboxForm.addEventListener('submit', async event => {
  event.preventDefault();
  const action = event.submitter.value;
  const buttons = sandboxForm.querySelectorAll('button');
  buttons.forEach(button => button.disabled = true);
  const status = $('#sandbox-status'), approval = $('#sandbox-approve'), capture = $('#sandbox-capture');
  try {
    const result = await api('admin/paypal-sandbox', {...Object.fromEntries(new FormData(sandboxForm)), action, orderId:sandboxOrderId});
    if (action === 'create') {
      sandboxOrderId = result.orderId;
      approval.href = result.approval;
      approval.hidden = capture.hidden = false;
      status.textContent = 'Open PayPal Sandbox, approve the order, then return to this tab to capture it.';
    } else {
      approval.hidden = capture.hidden = true;
      sandboxForm.elements.secret.value = '';
      status.textContent = 'Sandbox payment completed. Capture ID: ' + result.captureId;
    }
  } catch (error) { status.textContent = error.message; }
  finally { buttons.forEach(button => button.disabled = false); }
});
function showPayPal(data) {
  $('#paypal-state').textContent = data.connected ? 'Connected · ' + data.mode : 'Not connected';
  paypalForm.elements.clientId.value = data.clientId;
}
paypalForm.addEventListener('submit', async event => {
  event.preventDefault();
  event.submitter.disabled = true;
  try {
    showPayPal(await api('admin/payment-settings', Object.fromEntries(new FormData(paypalForm))));
    paypalForm.elements.secret.value = '';
  } catch (error) { $('#paypal-state').textContent = error.message; }
  finally { event.submitter.disabled = false; }
});
async function loadPayments(){
 try {
   const {clientId, storefrontUrl} = await import('/shop/paypal-sandbox.mjs');
   $('#sandbox-config-id').value = clientId;
   if (!sandboxForm.elements.clientId.value) sandboxForm.elements.clientId.value = clientId;
   $('#sandbox-config-state').textContent = 'Configured for storefront testing';
   const link = $('#sandbox-storefront');
   link.href = storefrontUrl;
   link.hidden = false;
 } catch { $('#sandbox-config-state').textContent = 'Unable to load sandbox configuration.'; }
 showPayPal(await api('admin/payment-settings'));
 const root=extras.get('payments');
 let log=root.querySelector('[data-payment-log]');
 if(!log){log=make('section',undefined,'workspace-panel');log.dataset.paymentLog='';root.append(log);}
 const list=make('div');list.setAttribute('aria-live','polite');
 const refresh=btn('Refresh logs',async()=>{
   refresh.disabled=true;
   try{const {events}=await api('admin/payment-log');
     list.replaceChildren(...events.map(e=>make('p',[new Date(e.at).toLocaleString(),e.order_no,e.stage,e.http&&'HTTP '+e.http,e.issue,e.debug_id&&'Debug ID '+e.debug_id].filter(Boolean).join(' · '))));
     if(!events.length)list.textContent='No PayPal API events recorded yet.';
   }catch(e){list.textContent=e.message;}finally{refresh.disabled=false;}
 });
 const lookup=make('form'),label=make('label','Website order number'),input=make('input'),check=make('button','Check PayPal status','workspace-button'),result=make('p');
 input.placeholder='LQ-…';input.required=true;label.append(input);result.setAttribute('role','status');lookup.append(label,check,result);
 lookup.addEventListener('submit',async e=>{
   e.preventDefault();const order=input.value.trim().toUpperCase();
   if(!/^LQ-[0-9]{6}-[A-F0-9]{6}$/.test(order)){result.textContent='Enter a valid Lacquera order number.';return;}
   check.disabled=true;result.textContent='Checking…';
   try{const data=await api('admin/payment-status/'+order);
     result.textContent=[order,data.status,...(data.captures||[]).map(s=>'Capture: '+s),data.recorded?'Payment recorded in Studio':'No payment recorded in Studio'].join(' · ');
   }catch(e){result.textContent=e.message;}finally{check.disabled=false;refresh.click();}
 });
 log.replaceChildren(make('h2','PayPal payment logs'),lookup,refresh,list);refresh.click();
}
async function updateSmtp(action) {
 const form=$('#smtp-settings'), mode=form.elements.mode, test=form.elements.test;
 mode.disabled=test.disabled=true;
 try {
   const data=await api('admin/smtp',action==='test'?{action,recipient:form.elements.recipient.value}:action?{action}:undefined);
   $('#smtp-state').textContent=action==='test'?'Test message accepted by the SMTP server.':data.enabled?'SMTP enabled':'Existing API delivery active';
   $('#smtp-credential').textContent=data.credential?'Password supplied by the Resend Worker secret.':'Resend Worker secret missing.';
   mode.value=data.enabled?'disable':'enable';mode.textContent=data.enabled?'Disable SMTP':'Enable SMTP';
   mode.disabled=!data.credential&&!data.enabled;test.disabled=!data.credential;
 } catch(e) { $('#smtp-state').textContent=e.message;mode.disabled=!mode.value;test.disabled=false; }
}
$('#smtp-settings').addEventListener('submit',e=>{e.preventDefault();updateSmtp(e.submitter.value);});
$('#smtp-settings').elements.test.addEventListener('click',()=>updateSmtp('test'));
async function loadSettings(){
 if(!settingsLoaded)updateSmtp();
 const root=$('#settings-view');
 if(!settingsForm){
  settingsForm=make('form',undefined,'workspace-panel workspace-settings');settingsForm.append(make('h2','Store, samples and shipping'));
  const fields=[['contactEmail','Contact email','email'],['announcement','Announcement banner','text'],['freeShipping','Free shipping above (USD; blank disables)','number'],['quickReply','Default quick reply','textarea']];
  for(const [name,label,type] of fields){const l=make('label',label),input=make(type==='textarea'?'textarea':'input');input.name=name;if(type!=='textarea')input.type=type;if(name==='freeShipping'){input.min='0.01';input.step='0.01';}if(name==='contactEmail')input.required=true;input.maxLength=name==='quickReply'?2000:name==='announcement'?300:160;l.append(input);settingsForm.append(l);}
  for(const [name,label] of [['available','Available for chat'],['samplesEnabled','Free sample kit requests enabled']]){const l=make('label',undefined,'workspace-check'),input=make('input');input.type='checkbox';input.name=name;l.append(input,document.createTextNode(label));settingsForm.append(l);}
  const submit=make('button','Save changes','workspace-button');submit.type='submit';const message=make('p');message.setAttribute('role','status');settingsForm.append(submit,message);root.append(settingsForm);
  settingsForm.addEventListener('submit',async event=>{event.preventDefault();submit.disabled=true;message.textContent='Saving…';const data=Object.fromEntries(new FormData(settingsForm));data.available=settingsForm.elements.available.checked;data.samplesEnabled=settingsForm.elements.samplesEnabled.checked;try{await api('admin/settings',data);$('#availability').checked=data.available;$('#availability').dispatchEvent(new Event('change'));settingsLoaded=false;await loadSettings();message.textContent='Settings saved.';}catch(e){message.textContent=e.message;}finally{submit.disabled=false;}});
 }
 if(settingsLoaded)return;
 if(settingsPromise)return settingsPromise;
 settingsForm.querySelectorAll('input,textarea,button').forEach(e=>e.disabled=true);
 settingsPromise=(async()=>{try{
  const data=await api('admin/settings');for(const key of ['contactEmail','announcement','quickReply'])settingsForm.elements[key].value=data[key]||'';settingsForm.elements.freeShipping.value=data.freeShipping??'';settingsForm.elements.available.checked=data.available;settingsForm.elements.samplesEnabled.checked=data.samplesEnabled;$('#availability').checked=data.available;
  const select=$('#quick-reply');let option=select.querySelector('[data-custom-reply]');if(!option){option=make('option');option.dataset.customReply='';select.insertBefore(option,select.options[1]);}option.hidden=!data.quickReply;option.value=data.quickReply;option.textContent=data.quickReply||'';settingsLoaded=true;
 }finally{if(settingsLoaded)settingsForm.querySelectorAll('input,textarea,button').forEach(e=>e.disabled=false);settingsPromise=null;}})();
 return settingsPromise;
}
})();
