(()=>{
'use strict';const t=(key,values)=>window.AdminI18n ? window.AdminI18n.t(key,values) : key;

const root=document.querySelector('#orders-view');
const style=document.createElement('link');style.rel='stylesheet';style.href='/admin/orders.css?v=1';document.head.append(style);
const card=root.querySelector('.orders-card');
const heading=root.querySelector('.orders-heading p');
heading.textContent=t("Search the latest orders and keep private studio notes.");
const controls=document.createElement('div');
controls.className='order-controls';
const search=document.createElement('input');
search.type='search';search.placeholder=t("Search order, customer or product");search.setAttribute('aria-label',t("Search orders"));
const filter=document.createElement('select');
filter.setAttribute('aria-label',t("Order status"));
for(const [value,label] of [['',t("All statuses")],['sandbox',t("Sandbox")],['awaiting_payment',t("Awaiting payment")],['proofing',t("Proofing")],['awaiting_customer',t("Awaiting customer")],['approved',t("Approved")],['production',t("In production")],['shipped',t("Shipped")],['cancelled',t("Cancelled")]]){
 const option=document.createElement('option');option.value=value;option.textContent=label;filter.append(option);
}
controls.append(search,filter);
const result=document.createElement('div');result.className='order-results';result.setAttribute('aria-live','polite');
card.replaceChildren(controls,result);
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
async function api(path,data){
 const response=await fetch('/api/studio/'+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
 const body=await response.json();if(!response.ok)throw Error(window.AdminI18n.error(body.error)||t("Unable to complete this action."));return body;
}
let sequence=0,timer,shown=0;
async function load(append=false){
 const current=++sequence;
 const previousMore=result.querySelector('.order-more');
 if(append&&previousMore)previousMore.disabled=true;
 if(!append){shown=0;result.replaceChildren(el('p',t("Loading orders…"),'orders-state'));}
 try{
  const params=new URLSearchParams({q:search.value,status:filter.value,offset:String(append?shown:0)});
  const data=await api('admin/order-search?'+params);
  if(current!==sequence)return;
  if(append)previousMore?.remove();else result.replaceChildren();
  if(!data.orders.length&&!append){result.append(el('p',t("No orders match this search."),'orders-state'));return;}
  for(const order of data.orders){
   const article=el('article',undefined,'order-entry');
   let stored;
   try{stored=JSON.parse(order.items);}catch{stored=null;}
   const files=Array.isArray(stored)?stored.flatMap(item=>[
     {link:item?.sel?.artworkLink,name:item?.sel?.artworkName},
     ...(Array.isArray(item?.checkoutArtwork)?item.checkoutArtwork.filter(f=>f&&/^[a-f0-9-]{36}$/.test(f.id)).map(f=>({link:location.origin+'/api/studio/admin/media/'+f.id,name:(f.side==='back'?t("Back: "):t("Front: "))+f.name})):[])
   ]):Array.isArray(stored?.artwork)?stored.artwork:[];
   const artwork=el('div');
   for(const file of files){
     const url=window.AdminArtwork.path(file?.link);
     if(!url)continue;
     const row=el('p');row.append(window.AdminArtwork.controls(url,file.name));artwork.append(row);
   }
   if(Array.isArray(stored)&&stored[0]?.checkoutArtworkNotes)artwork.append(el('p',t("Artwork notes: ")+stored[0].checkoutArtworkNotes));
   if(order.sandbox){
    const title=el('h3',order.order_no);
    title.append(el('span',t("Sandbox"),'order-sandbox-badge'));
    const amount=new Intl.NumberFormat(window.AdminI18n.language === 'zh-CN' ? 'zh-CN' : 'en-US',{style:'currency',currency:'USD'}).format(order.total);
    article.append(title,el('p',new Date(order.created_at).toLocaleString(window.AdminI18n.language === 'zh-CN' ? 'zh-CN' : 'en-US')),el('p',amount+' · '+(order.verified?t("Payment verified by PayPal"):t("Payment reported by sandbox checkout"))));
    if(order.items)article.append(el('p',stored?.summary||order.items));
    article.append(artwork);result.append(article);
    continue;
   }
   const title=el('h3',order.order_no),meta=el('p',`${order.name} · ${order.email} · ${new Date(order.created_at).toLocaleString(window.AdminI18n.language === 'zh-CN' ? 'zh-CN' : 'en-US')}`);
   const amount=el('p',`${new Intl.NumberFormat(window.AdminI18n.language === 'zh-CN' ? 'zh-CN' : 'en-US',{style:'currency',currency:'USD'}).format(order.total)} · ${order.status==='cancelled'?t('cancelled'):t(order.stage)} · ${order.paid_at?t("payment recorded"):t("payment not recorded")}`);
   const details=el('details');details.append(el('summary',t("Order details and studio note")));
   const brief=el('pre',t("Loading project details…"));details.append(brief);
   let loaded=false;
   details.addEventListener('toggle',async()=>{
    if(!details.open||loaded)return;
    try{const data=await api('admin/threads/'+encodeURIComponent(order.thread_id));brief.textContent=data.thread.context||t("No project brief provided.");loaded=true;}catch(error){brief.textContent=window.AdminI18n.error(error.message);}
   });
   const form=el('form');const label=el('label',t("Private studio note"));const note=el('textarea');note.maxLength=2000;note.rows=3;note.value=order.note;label.append(note);
   const save=el('button',t("Save note"),'primary');save.type='submit';const message=el('span');message.setAttribute('role','status');
   form.append(label,save,message);form.addEventListener('submit',async event=>{
    event.preventDefault();save.disabled=true;message.textContent=t("Saving…");
    try{await api('admin/order-note/'+encodeURIComponent(order.order_no),{note:note.value});message.textContent=t("Note saved.");}catch(error){message.textContent=window.AdminI18n.error(error.message);}finally{save.disabled=false;}
   });
   const chat=el('button',t("Open conversation"),'secondary');chat.type='button';chat.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('studio-order-conversation',{detail:order.thread_id})));
   details.append(form,chat);
   const actionMessage=el('p');actionMessage.setAttribute('role','status');details.append(actionMessage);
   function actionForm(action,label,fields){
    const form=el('form');for(const [key,title,type] of fields){const field=el('label',title),input=el('input');input.name=key;if(key==='carrier')input.value=order.carrier||'4PX';if(key==='tracking')input.value=order.tracking||'';input.type=type||'text';input.required=true;input.maxLength=key==='proof'?1000:150;field.append(input);form.append(field);}
    const button=el('button',label,'primary');button.type='submit';form.append(button);
    form.addEventListener('input',()=>{delete form.dataset.requestId;});
    form.addEventListener('submit',async event=>{event.preventDefault();if(!confirm(label+t(" for ")+order.order_no+'?'))return;button.disabled=true;actionMessage.textContent=t("Saving…");form.dataset.requestId||=crypto.randomUUID();try{await api('admin/workflows/order/'+encodeURIComponent(order.order_no)+'/'+action,{...Object.fromEntries(new FormData(form)),clientId:form.dataset.requestId});await load();}catch(error){actionMessage.textContent=window.AdminI18n.error(error.message);button.disabled=false;}});
    details.append(form);
   }
   if(order.status!=='cancelled'){
    details.append(el('h4',t("Shipment tracking")));
    actionForm('tracking',t("Save tracking number"),[['carrier',t("Carrier")],['tracking',t("Tracking number")]]);
   }
   if(order.status!=='cancelled'&&['proofing','awaiting_customer','approved'].includes(order.stage))actionForm('proof',t("Send proof to customer chat"),[['proof',t("HTTPS proof link"),'url']]);
   if(order.status!=='cancelled'&&order.stage==='awaiting_customer')actionForm('reminder',t("Send proof reminder to chat"),[]);
   if(order.status!=='cancelled'&&order.stage==='approved'&&order.paid_at)actionForm('production',t("Start production"),[]);
   if(order.status!=='cancelled'&&order.stage==='production')actionForm('ship',t("Mark shipped and notify chat"),[['carrier',t("Carrier")],['tracking',t("Tracking number")]]);
   if(order.status!=='cancelled'&&order.stage==='approved'&&!order.paid_at)details.append(el('p',t("Production is unavailable until payment is recorded.")));
   if(order.stage==='shipped')details.append(el('p',`${t("Carrier")}: ${order.carrier} · ${t("Tracking number")}: ${order.tracking}`));
   if(!order.paid_at&&order.status!=='cancelled'){
    const paid=el('button',t("Record verified payment"),'secondary');paid.type='button';
    paid.addEventListener('click',async()=>{
     if(!confirm(t("Only continue if you have independently verified that payment was received for ")+order.order_no+t(". Record payment?")))return;
     paid.disabled=true;
     try{await api('admin/orders/'+encodeURIComponent(order.order_no)+'/paid',{});await load();}catch(error){message.textContent=window.AdminI18n.error(error.message);paid.disabled=false;}
    });
    details.append(paid);
   }
   article.append(title,meta,amount,artwork,details);result.append(article);
  }
  shown+=data.orders.length;
  if(data.hasMore){const more=el('button',t("Load more orders"),'secondary order-more');more.type='button';more.addEventListener('click',()=>load(true));result.append(more);}
 }catch(error){if(current===sequence){if(append){if(previousMore)previousMore.disabled=false;result.append(el('p',window.AdminI18n.error(error.message),'orders-state'));}else result.replaceChildren(el('p',window.AdminI18n.error(error.message),'orders-state'));}}
}
search.addEventListener('input',()=>{clearTimeout(timer);sequence++;shown=0;result.replaceChildren(el('p',t("Searching…"),'orders-state'));timer=setTimeout(load,300);});
filter.addEventListener('change',()=>load());
document.querySelector('#refresh-orders').addEventListener('click',()=>load());
window.addEventListener('studio-orders-open',()=>load());
window.addEventListener('studio-orders-filter',event=>{filter.value=event.detail||'';load();});
window.addEventListener('studio-orders-search',event=>{clearTimeout(timer);filter.value='';search.value=event.detail||'';load();});
if(document.querySelector('[data-view="orders"]').getAttribute('aria-pressed')==='true')load();
})();
