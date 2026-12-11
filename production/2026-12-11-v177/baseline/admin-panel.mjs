const orderEnhancements=import('/admin/order-enhancements.mjs?v=20261211');
import {PRODUCTS} from '/shop/pricing.mjs?v=56';
import {quoteProducts} from '/shop/product-quotes.mjs?v=1';
import {designSummary,designUnit} from '/shop/design-quantities.mjs?v=1';
const labelResponse = await fetch('/admin/locales/statuses.json?v=1');
if (!labelResponse.ok) throw Error(window.AdminI18n.error('Unable to load data.'));
const statusLabels = await labelResponse.json();
const {t, error: errorText, date, money, language} = window.AdminI18n;
const $ = selector => document.querySelector(selector), content = $('#panel-content'), notice = $('#panel-status');
const dimensions = {
  quotation_status: ['pending_quotation','quoted','confirmed','rejected'],
  payment_status: ['pending_payment','paid','pending_verification'],
  file_status: ['pending_upload','partially_uploaded','files_complete'],
  production_status: ['pending_proof','awaiting_customer_confirmation','in_production','production_completed'],
  shipping_status: ['pending_shipment','shipped','delivered','cancelled'],
};
const titles = ['Quotation','Payment','Files','Production','Shipping'], fields = Object.keys(dimensions);
const navigation = [['dashboard','Dashboard'],['chats','Website chats'],['emails','Email inbox'],['orders','Orders'],['samples','Sample Kits'],['customers','Customers'],['stats','Insights'],['payments','Payments'],['shipping','Shipping'],['media','Media Library'],['settings','Settings']];
let actor, generation = 0, orderOffset = 0, customerOffset = 0, selectedEmail = '', selectedThread = '', threadState = 'open', threadCursor = null;
let orderQuery = new URLSearchParams({sort:'date_desc'}), customerQuery = new URLSearchParams(), threadSearch = '';
let messageTimer, conversationGeneration = 0, replyDrafts = new Map();
const channelRoutes={chat:'chats',email:'emails',unknown:'unclassified'},routeChannels={chats:'chat',emails:'email',unclassified:'unknown'};
const channelState=new Map();let activeChannel='chat',unreadOnly=false;
function channelCounts(channels){
  for(const item of channels||[]){const badge=document.querySelector('[data-channel-unread="'+item.channel+'"]');if(badge){badge.textContent=item.unread||'';badge.hidden=!item.unread;}}
}
const canWrite = () => actor?.role !== 'readonly';
const element = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = String(text);
  if (cls) node.className = cls;
  return node;
};
const labelElement = (tag, key, cls) => element(tag, t(key), cls);
const button = (key, action, primary = false, mutation = false) => {
  const b = labelElement('button', key, 'panel-button' + (primary ? ' primary' : ''));
  b.type = 'button'; b.disabled = mutation && !canWrite();
  b.addEventListener('click', action); return b;
};
const link = (text, href, cls = '') => { const a = element('a', text, cls); a.href = href; return a; };
const caption = key => labelElement('span', key, 'panel-caption');
const chip = value => {
  const color = ['confirmed','paid','files_complete','production_completed','delivered','active_customer','deal_closed'].includes(value) ? 'ok'
    : ['quoted','in_production','shipped','partially_uploaded','awaiting_customer_confirmation','inquiry_customer','contacted','in_follow_up'].includes(value) ? 'info'
    : ['pending_quotation','pending_payment','pending_verification','pending_upload','lead','to_contact'].includes(value) ? 'warn'
    : ['rejected','cancelled'].includes(value) ? 'bad' : 'mute';
  return element('span', value ? statusLabels[value]?.[language] || t(value) : '—', 'panel-chip ' + color);
};
const statusLabel = value => chip(value).textContent;
function status(message) { notice.textContent = message; }
async function api(path, data, options = {}) {
  const response = await fetch('/api/studio/' + path, {
    method:data === undefined ? 'GET' : 'POST', credentials:'same-origin', cache:'no-store',
    headers:data === undefined ? {} : {'Content-Type':'application/json'}, body:data === undefined ? undefined : JSON.stringify(data), ...options,
  });
  if (!response.ok) {
    let message = 'Unable to complete this action. Please try again.';
    let diagnostic='';
    try {
      const body = await response.json(); message = body.error || message;
      if(/^EMAIL_[A-Z_]{1,60}$/.test(body.code||'')){
        const fields=[body.code,'HTTP '+response.status];
        if(Number.isInteger(body.providerStatus)&&body.providerStatus>=400&&body.providerStatus<=599)fields.push('Resend '+body.providerStatus);
        if(/^[a-z_]{1,60}$/.test(body.providerCode||''))fields.push(body.providerCode);
        if(Array.isArray(body.providerFields)){
          const names=body.providerFields.filter(field=>typeof field==='string'&&/^(?:from|to|subject|reply_to|html|text|attachments(?:\.(?:filename|content|content_type))?)$/.test(field)).slice(0,10);
          if(names.length)fields.push('fields='+names.join(','));
        }
        if(/^[a-f0-9-]{36}$/.test(body.requestId||''))fields.push(body.requestId);
        diagnostic=' ['+fields.join(' · ')+']';
      }
    }
    catch { console.warn('Administrator API returned a non-JSON error.', response.status); }
    if (response.status === 401) location.replace('/admin/login/');
    throw Error(errorText(message)+diagnostic);
  }
  return options.binary ? response : response.json();
}
function heading(title, actions = [], lead = '') {
  const h = element('header', undefined, 'panel-heading'), left = element('div'), right = element('div', undefined, 'panel-actions');
  left.append(labelElement('h1', title)); if (lead) left.append(element('p', lead));
  right.append(...actions); h.append(left, right); return h;
}
function searchBox(key, value, handler) {
  const input = element('input'); input.type = 'search'; input.className = 'panel-input';
  input.placeholder = input.ariaLabel = t(key); input.value = value;
  let timer; input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => handler(input.value), 300); });
  return input;
}
function selectBox(title, values, value, change, all = true) {
  const select = element('select', undefined, 'panel-input'); select.ariaLabel = t(title);
  if (all) { const option = element('option', t(title) + ': ' + t('All')); option.value = ''; select.append(option); }
  for (const entry of values) { const [id, label] = Array.isArray(entry) ? entry : [entry, statusLabel(entry)]; const o = element('option', label); o.value = id; select.append(o); }
  select.value = value || '';
  select.addEventListener('change', () => change(select.value));
  return select;
}
function table(headers, rows) {
  const wrap = element('div', undefined, 'panel-table-wrap'), table = element('table', undefined, 'panel-table');
  const thead = element('thead'), row = element('tr'), body = element('tbody');
  for (const title of headers) row.append(labelElement('th', title));
  thead.append(row); table.append(thead, body); wrap.append(table);
  if (!rows.length) { const tr = element('tr'), td = labelElement('td','No records match these filters.','panel-empty'); td.colSpan = headers.length; tr.append(td); body.append(tr); }
  else body.append(...rows);
  return wrap;
}
function pager(offset, total, action) {
  const nav = element('nav', undefined, 'panel-pagination'); nav.ariaLabel = t('Orders');
  const previous = button('Previous', () => action(Math.max(0,offset - 50))), next = button('Next', () => action(offset + 50));
  previous.disabled = offset === 0; next.disabled = offset + 50 >= total;
  nav.append(previous, element('span', t('Page {page} · {count} records',{page:Math.floor(offset/50)+1,count:total})), next); return nav;
}
async function exportRows(path, query) {
  const q = path==='orders'?dateQuery(query):new URLSearchParams(query); q.delete('offset'); q.set('lang', language);
  if(path==='orders')q.set('time_zone',Intl.DateTimeFormat().resolvedOptions().timeZone);
  const response = await api('admin/panel/' + path + '/export?' + q, {}, {binary:true}), blob = await response.blob();
  const url = URL.createObjectURL(blob), a = link('', url); a.download = 'lacquera-' + path + '.xlsx';
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function run(fn) { return (...args) => Promise.resolve(fn(...args)).catch(e => status(e.message)); }
function dateQuery(query) {
  const q=new URLSearchParams(query);
  for(const key of ['from','to']){
    const value=q.get(key);if(!value){q.delete(key+'_offset');continue;}
    const utc=Date.parse(value)+(key==='to'?86400000:0);
    if(!Number.isFinite(utc))throw Error(errorText('Invalid date range.'));
    const boundary=new Date(new Date(utc).toISOString().slice(0,10)+'T00:00:00');
    q.set(key+'_offset',String((boundary.getTime()-utc)/60000));
  }
  return q;
}
async function orders(current) {
  const q = dateQuery(orderQuery); q.set('offset', orderOffset);
  const data = await api('admin/panel/orders?' + q); if (current !== generation) return;
  const summary = element('div', undefined, 'panel-grid panel-summary');
  for (const [title,key,lead,filter] of [
    ['All orders','total',t('Total received') + ': ' + money(data.summary.received),null],
    ['Pending payment','pending_payment',t('Placed, not paid'),{payment_status:'pending_payment'}],
    ['Awaiting files','awaiting_files',t('Paid, no artwork'),{payment_status:'paid',file_status:'pending_upload'}],
    ['Pending quotation','pending_quotation',t('Inquiries to quote'),{quotation_status:'pending_quotation'}],
  ]) {
    const card = button(title, run(() => { orderQuery = new URLSearchParams({sort:orderQuery.get('sort') || 'date_desc',...filter}); orderOffset = 0; return render(); }));
    card.className = 'panel-card'; card.replaceChildren(caption(title), element('strong',data.summary[key] || 0), element('p',lead)); summary.append(card);
  }
  const filters = element('div', undefined, 'panel-card panel-filters panel-order-filters');
  const update = (key,value) => { value ? orderQuery.set(key,value) : orderQuery.delete(key); orderOffset=0; return render(); };
  filters.append(searchBox('Order no., customer email or name',orderQuery.get('q') || '',run(value => update('q',value))));
  fields.forEach((field,index) => filters.append(selectBox(titles[index],dimensions[field],orderQuery.get(field),run(value => update(field,value)))));
  const dates = element('div', undefined, 'panel-date-tabs');
  const now = new Date(), day = new Date(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate()));
  const iso = d => d.toISOString().slice(0,10);
  for (const [title,count] of [['Today',1],['Last 7 days',7],['Last 30 days',30],['This month',0],['All dates',null]]) {
    const b = button(title,run(() => {
      if (count === null) { orderQuery.delete('from');orderQuery.delete('to'); }
      else { const from = count ? new Date(day.getTime()-(count-1)*86400000) : new Date(Date.UTC(now.getFullYear(),now.getMonth(),1)); orderQuery.set('from',iso(from));orderQuery.set('to',iso(day)); }
      orderOffset=0;return render();
    })); dates.append(b);
  }
  const custom = button('Custom range',() => { range.hidden = !range.hidden; }); dates.append(custom);
  const range = element('span',undefined,'panel-actions'); range.hidden = !orderQuery.has('from');
  for (const [key,title] of [['from','From'],['to','End date']]) { const input=element('input',undefined,'panel-input');input.type='date';input.ariaLabel=t(title);input.value=orderQuery.get(key)||'';input.onchange=run(()=>update(key,input.value));range.append(input); }
  dates.append(range,selectBox('Date',[['date_desc',t('Newest first')],['date_asc',t('Oldest first')],['amount_desc',t('Amount: high to low')],['amount_asc',t('Amount: low to high')]],orderQuery.get('sort'),run(value=>update('sort',value)),false));
  const rows = data.orders.map(order => {
    const tr=element('tr'), name=element('td');name.append(element('strong',order.name));name.title=order.email;
    const a=link(order.order_no, order.record_type==='inquiry' ? '#messages/'+encodeURIComponent(order.thread_id) : '#orders/'+encodeURIComponent(order.order_no));
    const first=element('td');first.append(a);tr.append(first,name,element('td',new Date(order.created_at).toLocaleDateString(language,{month:'short',day:'numeric'})),element('td',money(order.total)));
    for(const field of fields){const cell=element('td');cell.append(chip(order[field]));tr.append(cell);}return tr;
  });
  content.replaceChildren(heading('Orders',[button('Export to Excel',run(()=>exportRows('orders',orderQuery)),false,true),button('New order',newOrder,true,true)]),summary,filters,dates,
    table(['Order','Customer','Date','Total',...titles],rows),pager(orderOffset,Number(data.summary.total),run(offset=>{orderOffset=offset;return render();})));
}
function dialog(title, build, save) {
  const root=element('dialog',undefined,'panel-dialog'),form=element('form'),message=element('p');message.setAttribute('role','status');
  form.append(labelElement('h2',title));build(form);
  const actions=element('div',undefined,'panel-actions'),cancel=button('Cancel',()=>root.close()),submit=labelElement('button','Save','panel-button primary');
  submit.type='submit';actions.append(cancel,submit);form.append(message,actions);root.append(form);document.body.append(root);
  form.addEventListener('submit',async event=>{event.preventDefault();submit.disabled=true;message.textContent='';try{await save(form);root.close();}catch(e){message.textContent=e.message;}finally{submit.disabled=false;}});
  root.addEventListener('close',()=>root.remove());root.showModal();
}
function inputField(form,title,name,type='text',value='',required=false) {
  const label=labelElement('label',title),input=element(type==='textarea'?'textarea':'input',undefined,'panel-input');if(type!=='textarea')input.type=type;
  input.name=name;input.value=value;input.required=required;input.maxLength=2000;label.append(input);form.append(label);return input;
}
function newOrder() {
  dialog('New order',form=>{
    inputField(form,'Name','name','text','',true);inputField(form,'Email','email','email','',true);inputField(form,'Subject','subject','text','',true);inputField(form,'Message','message','textarea','',true);
    const amount=inputField(form,'Total','amount','number','',true);amount.min='0.01';amount.step='0.01';inputField(form,'Country','country');
  },async form=>{
    const data=Object.fromEntries(new FormData(form));const result=await api('admin/panel/new-order',data);location.hash='orders/'+result.orderNo;
  });
}
function logEntry(log) {
  const root=element('article',undefined,'panel-log');
  const who=log.operator==='system'?t('System'):log.operator==='customer'?t('Customer / website'):log.operator;
  root.append(element('time',date(log.created_at)+' · '+who),element('strong',t(log.action)));
  if(log.status_before!=null||log.status_after!=null)root.append(chip(statusLabel(log.status_before)+' → '+statusLabel(log.status_after)));
  if(log.private_note)root.append(element('p',t('Private')+': '+log.private_note,'panel-private'));
  let files=[];try{files=JSON.parse(log.attachments||'[]');}catch{console.warn('Administrator audit attachments could not be parsed.');}
  for(const file of files){const a=safeLink(file.url,file.name);if(a)root.append(a);}
  return root;
}
function safeLink(url,name) {
  if(typeof url!=='string')return null;
  let parsed;try{parsed=new URL(url,location.origin);}catch{return null;}
  if(parsed.protocol!=='https:'&&parsed.origin!==location.origin)return null;
  if(parsed.username||parsed.password)return null;
  const a=link(name || url,parsed.href,'panel-button');a.target='_blank';a.rel='noopener noreferrer';return a;
}
async function upload(file) {
  if(!file)return null;
  const response=await api('admin/panel/files?name='+encodeURIComponent(file.name),null,{method:'POST',headers:{'Content-Type':file.type||'application/octet-stream'},body:file});
  return response;
}
function filePicker() {
  const input=element('input',undefined,'panel-file-input');input.type='file';input.multiple=true;input.ariaLabel=t('Attach file');
  const label=labelElement('label','Attach file','panel-button panel-file-label'),name=element('span',undefined,'panel-file-name');
  label.append(input);input.addEventListener('change',()=>{
    name.replaceChildren();
    for(const [index,file] of [...input.files].entries()){
      const row=element('div'),remove=button('Remove',()=>{
        const selected=new DataTransfer();
        [...input.files].forEach((item,i)=>{if(i!==index)selected.items.add(item);});
        input.files=selected.files;input.dispatchEvent(new Event('change'));
      });
      row.append(element('span',file.name),remove);name.append(row);
    }
  });
  return {input,label,name};
}
function noteForm(path,refresh) {
  const form=element('form',undefined,'panel-note-form'),note=element('textarea',undefined,'panel-input');
  note.name='note';note.maxLength=2000;note.placeholder=t('Add a private note or attach a file…');note.ariaLabel=t('Private studio note');
  const {input:file,label,name}=filePicker();
  const save=labelElement('button','Save to log','panel-button primary');save.type='submit';const actions=element('div',undefined,'panel-actions');actions.append(label,save);
  form.append(note,labelElement('p','Private notes are never sent to customers.','panel-note-help'),name,actions);
  form.onsubmit=async event=>{event.preventDefault();save.disabled=true;try{const attachments=[];for(const selected of file.files)attachments.push(await upload(selected));await api(path,{note:note.value,attachments});await refresh();status(t('Saved.'));}catch(e){status(e.message);}finally{save.disabled=false;}};
  return form;
}
function specification(selection) {
  const labels={material:'Material',paper:'Paper',gsm:'Paper weight',shape:'Shape',size:'Size',width:'Width',height:'Height',finish:'Finish',finishes:'Finishes',color:'Colour',tone:'Paper colour',sides:'Print sides',printing:'Printing',variant:'Variant',lamination:'Lamination',fold:'Fold',corner:'Corners',notes:'Artwork notes',description:'Description'};
  const excluded=new Set(['qty','quantity','designQuantities','artworkLink','artworkName','designId']);
  const value=text=>{
    if(Array.isArray(text))return text.map(value).join(', ');
    if(text&&typeof text==='object')return Object.entries(text).map(([key,v])=>key+': '+value(v)).join('; ');
    return String(text??'');
  };
  return Object.entries(selection).filter(([key,v])=>!excluded.has(key)&&v!==''&&v!=null).map(([key,v])=>t(labels[key]||key.replace(/([a-z])([A-Z])/g,'$1 $2').replaceAll('_',' '))+': '+value(v)).join(' · ');
}
async function orderDetail(id,current) {
  const [data,rich]=await Promise.all([api('admin/panel/orders/'+encodeURIComponent(id)),api('admin/order-actions/'+encodeURIComponent(id)+'/details').catch(()=>null)]);if(current!==generation)return;
  const {order}=data,h=heading('Order details',[
    button('Add to Quote',run(()=>classify(order.thread_id,'quote')),false,true),
    button('Add to Sample Kit',run(()=>classify(order.thread_id,'sample')),false,true),
    button('Mark as resolved',run(async()=>{await api('admin/threads/'+order.thread_id+'/status',{status:'closed'});status(t('Saved.'));}),true,true),
  ],[order.name,order.email,order.country].filter(Boolean).join(' · '));
  h.querySelector('h1').textContent=order.order_no+' · '+money(order.total);
  const cards=element('div',undefined,'panel-grid panel-status-cards');
  fields.forEach((field,index)=>{
    const card=element('section',undefined,'panel-card');card.append(caption(titles[index]),chip(order[field]));
    if(canWrite()){
      const select=selectBox('Change status',dimensions[field],'',value=>{
        select.value='';if(!value||value===order[field])return;
        if(field==='shipping_status'&&value==='shipped'){const dispatch=h.querySelector('[data-dispatch-order]');if(dispatch)dispatch.click();else status(language==='zh-CN'?'请先确认付款、文件齐全和生产完成，再通过发货按钮操作。':'Confirm payment, complete artwork and production before using Dispatch order.');return;}
        dialog('Change status',form=>{
          form.append(element('p',t('Confirm {field}: {before} → {after}?',{field:t(titles[index]),before:statusLabel(order[field]),after:statusLabel(value)})));
          inputField(form,'Optional private note','note','textarea');
          if(field==='payment_status'&&value==='paid'){const label=labelElement('label','I have independently verified receipt of this payment.','inline'),check=element('input');check.type='checkbox';check.name='verified';check.required=true;label.prepend(check);form.append(label);}
        },async form=>{await api('admin/panel/orders/'+encodeURIComponent(id)+'/status',{field,value,previous:order[field],confirmed:true,independentlyVerified:form.elements.verified?.checked===true,note:form.elements.note.value});await render();});
      });select.options[0].textContent=t('Change status');card.append(select);
    }cards.append(card);
  });
  const columns=element('div',undefined,'panel-grid panel-order-columns'),left=element('div',undefined,'panel-stack'),right=element('section',undefined,'panel-card');
  const items=element('section',undefined,'panel-card');items.append(caption('Items'));
  let stored=[];try{stored=JSON.parse(order.items);}catch{status(errorText('Unable to load data.'));}
  const itemRows=Array.isArray(stored)?stored:[stored];
  const files=[];
  for(const [itemIndex,item] of itemRows.entries()){
    if(!item||typeof item!=='object')continue;
    const row=element('div',undefined,'panel-item'),description=element('div');description.append(element('strong',item.name||item.title||PRODUCTS[item.id]?.name||item.id||'—'));
    const selection=item.sel||item.spec||{},readable=rich?.order?.items?.[itemIndex]?.specifications;description.append(element('p',readable?.length?readable.filter(s=>s.label!=='Print specification').map(s=>t(s.label)+': '+s.value).join(' · '):specification(selection)));
    if(Array.isArray(selection.designQuantities))description.append(element('p',designSummary(selection.designQuantities,language,designUnit(item.id,language))));
    const quantity=Number(item.qty||item.quantity||selection.qty||(selection.designQuantities?selection.quantity:Number(selection.quantity||0)*Number(selection.designs||1))||0),amount=item.lineTotal??item.total??(Number(item.unit_price||0)*quantity);
    if(quantity)description.append(element('p',t('Quantity')+': '+quantity+' · '+t('Unit price')+': '+money(Number(item.unit_price??(Number(amount)/quantity)))));
    row.append(description,element('strong',Number.isFinite(Number(amount))?money(Number(amount)):'—'));items.append(row);
    if(selection.artworkLink)files.push({url:selection.artworkLink,name:selection.artworkName||t('Artwork')});
    for(const f of item.checkoutArtwork||[])if(/^[a-f0-9-]{36}$/.test(f.id))files.push({url:'/api/studio/admin/media/'+f.id,name:f.name});
    for(const f of item.artwork||[])files.push({url:f.link,name:f.name});
  }
  for(const [title,amount] of [['Shipping',order.shipping],['Total',order.total]]){const row=element('div',undefined,'panel-item panel-total');row.append(labelElement('span',title),element('strong',money(Number(amount||0))));items.append(row);}
  if(canWrite()&&!order.paid_at)items.append(button('Change amount',()=>dialog('Change amount',form=>{const input=inputField(form,'Total','amount','number',String(order.total),true);input.min='0.01';input.step='0.01';inputField(form,'Optional private note','note','textarea');},async form=>{await api('admin/panel/orders/'+id+'/amount',{amount:form.elements.amount.value,previous:order.total,confirmed:true,note:form.elements.note.value});await render();})));
  const artwork=element('section',undefined,'panel-card');artwork.append(caption('Artwork'));
  const validFiles=files.filter(f=>safeLink(f.url,f.name));
  if(!validFiles.length)artwork.append(labelElement('div','No artwork uploaded yet.','panel-preview'));
  for(const file of validFiles){
    const preview=element('div',undefined,'panel-preview'),url=new URL(file.url,location.origin);
    if(/^\/api\/studio\/admin\/media\/[a-f0-9-]{36}$/.test(url.pathname)){
      const node=element(/\.pdf$/i.test(file.name)?'iframe':'img');node.src=url.pathname+'?preview';node.title=node.alt=file.name;preview.append(node);
    }else preview.append(element('span',file.name));
    const a=safeLink(file.url,file.name),open=safeLink(file.url+'?preview',t('Open PDF/image preview'));artwork.append(preview);
    if(open)artwork.append(open);if(a){a.textContent=t('Download original');artwork.append(a);}
  }
  const address=String(data.context).split('\n').find(line=>line.startsWith('Ship to: '));
  const ship=element('section',undefined,'panel-card');ship.append(caption('Ship to'),element('p',address?address.slice(9):order.country||t('No project brief provided.'),'panel-address'));
  const title=element('div',undefined,'panel-detail-header');title.append(labelElement('h2','History log'),caption('Audit trail'));right.append(title);
  const timeline=element('div',undefined,'panel-timeline');
  timeline.append(...data.logs.map(logEntry));if(!data.logs.length)timeline.append(labelElement('p','No history entries yet.'));
  if(data.previousNote?.note)timeline.append(element('p',t('Legacy note')+': '+data.previousNote.note,'panel-private'));
  right.append(labelElement('p','Existing history predates the audit trail; it has not been reconstructed.','panel-caption'),timeline);
  if(canWrite())right.append(noteForm('admin/panel/orders/'+encodeURIComponent(id)+'/note',render));
  const orderTools=element('section',undefined,'panel-card');
  left.append(items,orderTools,artwork);columns.append(left,right);content.replaceChildren(h,cards,columns);
  const {enhanceOrder,canDispatchOrder}=await orderEnhancements;if(current!==generation)return;
  await enhanceOrder(orderTools,order,{api,reload:render,initialData:rich});if(current!==generation)return;
  if(canWrite()&&canDispatchOrder(order)){
    const dispatch=button('Dispatch order',()=>{const form=orderTools.querySelector('.order-dispatch-form');if(form){form.scrollIntoView({block:'center',behavior:'smooth'});form.querySelector('input[name=carrier]')?.focus();}},true,true);
    dispatch.textContent=language==='zh-CN'?'发货':'Dispatch order';dispatch.dataset.dispatchOrder='';h.querySelector('.panel-actions').prepend(dispatch);
  }
}
const sources=['website','email','yellow_pages','order','sample_request'],types=['lead','inquiry_customer','active_customer'],follows=['to_contact','contacted','in_follow_up','deal_closed'];
async function customers(current) {
  const q=new URLSearchParams(customerQuery);q.set('offset',customerOffset);const data=await api('admin/panel/customers?'+q);if(current!==generation)return;
  const filters=element('div',undefined,'panel-card panel-filters'),update=(field,value)=>{value?customerQuery.set(field,value):customerQuery.delete(field);customerOffset=0;return render();};
  filters.append(searchBox('Search name, company or email',customerQuery.get('q')||'',run(value=>update('q',value))));
  for(const [field,title,values] of [['source','Source',sources],['type','Type',types],['follow_up','Follow-up',follows],['country','Country',data.countries.map(c=>[c.country,c.country])]])filters.append(selectBox(title,values,customerQuery.get(field),run(value=>update(field,value))));
  const columns=element('div',undefined,'panel-grid panel-customer-columns'),left=element('div'),detail=element('aside',undefined,'panel-card panel-customer-card');detail.append(labelElement('p','Select a customer to view details.'));
  const rows=data.customers.map(customer=>{
    const row=element('tr');row.dataset.selected=String(customer.email===selectedEmail);const name=element('td'),a=link(customer.name||customer.email,'#customers');
    a.onclick=run(async event=>{event.preventDefault();selectedEmail=customer.email;await customerDetail(selectedEmail,detail,current);for(const tr of left.querySelectorAll('tr'))tr.dataset.selected=String(tr===row);});
    name.append(a,element('small',customer.company||customer.email));row.append(name,element('td',customer.country||'—'));
    for(const key of ['source','type','follow_up']){const cell=element('td');cell.append(chip(customer[key]));row.append(cell);}
    row.append(element('td',customer.orders+' · '+money(customer.spent)));return row;
  });
  left.append(table(['Customer','Country','Source','Type','Follow-up','Orders'],rows),pager(customerOffset,data.total,run(offset=>{customerOffset=offset;return render();})));
  columns.append(left,detail);content.replaceChildren(heading('Customers',[button('Export',run(()=>exportRows('customers',customerQuery)),false,true),button('Add customer',addCustomer,true,true)]),filters,columns);
  if(selectedEmail)await customerDetail(selectedEmail,detail,current);
}
function addCustomer() {
  dialog('Add customer',form=>{for(const [name,title,type] of [['name','Name','text'],['company','Company','text'],['email','Email','email'],['country','Country','text']])inputField(form,title,name,type,'',name==='email'||name==='name');
    for(const [name,title,values] of [['source','Source',sources],['type','Type',types],['follow_up','Follow-up',follows]]){const select=selectBox(title,values,values[0],()=>{},false);select.name=name;const label=labelElement('label',title);label.append(select);form.append(label);}},
  async form=>{await api('admin/panel/customer',Object.fromEntries(new FormData(form)));selectedEmail=form.elements.email.value.toLowerCase();await render();});
}
async function customerDetail(email,root,current,offset=0) {
  const data=await api('admin/panel/customer?'+new URLSearchParams({email,offset}));if(current!==generation||selectedEmail!==email)return;
  const {customer}=data,title=element('div',undefined,'panel-detail-header');title.append(element('h2',customer.name||customer.email,'panel-customer-title'),chip(customer.type));
  root.replaceChildren(title,element('p',customer.email+' · '+customer.country),chip(customer.source),chip(customer.follow_up));
  if(canWrite()){
    const follow=selectBox('Change follow-up status',follows,'',run(async follow_up=>{if(follow_up){await api('admin/panel/customer',{email,follow_up});await render();}}));
    follow.options[0].textContent=t('Change follow-up status');root.append(follow);
  }
  root.append(caption('Order history'));
  for(const order of data.orders){const a=link('','#orders/'+encodeURIComponent(order.order_no),'panel-order-link'),left=element('div'),right=element('div');left.append(element('strong',order.order_no),element('small',date(order.created_at)));right.append(element('strong',money(order.total)),chip(order.shipping_status));a.append(left,right);root.append(a);}
  if(data.orders.length===50)root.append(button('Load more orders',run(()=>customerDetail(email,root,current,offset+50))));
  if(offset)root.append(button('Previous',run(()=>customerDetail(email,root,current,Math.max(0,offset-50)))));
  root.append(caption('Contact log'));
  for(const thread of data.threads){const a=link(thread.subject,'#messages/'+encodeURIComponent(thread.id),'panel-order-link');a.prepend(element('small',date(thread.created_at)));root.append(a);}
  root.append(...data.notes.filter(n=>n.action==='customer_note'||n.action==='customer_updated').map(logEntry));
  if(canWrite()){
    const form=element('form',undefined,'panel-note-form'),note=element('textarea',undefined,'panel-input'),save=labelElement('button','Save note','panel-button primary');note.placeholder=t('Add internal note…');note.ariaLabel=t('Private studio note');note.maxLength=2000;note.required=true;save.type='submit';form.append(note,save);
    form.onsubmit=async event=>{event.preventDefault();save.disabled=true;try{await api('admin/panel/customer',{email,action:'note',note:note.value});await customerDetail(email,root,current);}catch(e){status(e.message);}finally{save.disabled=false;}};root.append(form);
  }
}
async function classify(thread,kind) { await api('admin/panel/threads/'+encodeURIComponent(thread)+'/classify',{kind});status(t('Saved.')); }
async function messages(current,id) {
  if(id)selectedThread=id;
  const query=new URLSearchParams({status:threadState,q:threadSearch,channel:activeChannel});if(unreadOnly)query.set('unread','1');
  const data=await api('admin/threads?'+query);if(current!==generation)return;
  channelCounts(data.channels);
  const actions=[];
  if(activeChannel==='email')actions.push(button('New email',newEmail,true,true));
  const frame=element('div',undefined,'panel-messages'),sidebar=element('aside',undefined,'panel-thread-sidebar'),search=element('div',undefined,'panel-thread-search'),list=element('div',undefined,'panel-thread-list');
  const center=element('section',undefined,'panel-message-center'),context=element('aside',undefined,'panel-message-context');
  search.append(searchBox('Search name, email or subject',threadSearch,run(value=>{threadSearch=value;threadCursor=null;return render();})));
  const tabs=element('div',undefined,'panel-thread-tabs');
  for(const [state,label,count] of [['open','Open',data.totals.open],['closed','Resolved',Number(data.totals.total)-Number(data.totals.open)],['all','All',data.totals.total]]){
    const b=button(label,run(()=>{threadState=state;threadCursor=null;return render();}));b.className='';b.textContent=t(label)+' '+Number(count||0);b.setAttribute('aria-pressed',String(threadState===state));tabs.append(b);
  }const unread=button('Unread only',run(()=>{unreadOnly=!unreadOnly;return render();}));unread.setAttribute('aria-pressed',String(unreadOnly));tabs.append(unread);search.append(tabs);sidebar.append(search,list);
  function appendThreads(threads) {
    for(const thread of threads){
      const b=element('button',undefined,'panel-thread');b.type='button';b.dataset.threadId=thread.id;b.setAttribute('aria-pressed',String(selectedThread===thread.id));
      b.append(element('time',new Date(thread.updated_at).toLocaleDateString(language,{month:'short',day:'numeric'})),element('strong',thread.name),element('p',thread.subject),element('small',thread.last_message||''));if(thread.unread)b.append(element('b',thread.unread));
      b.onclick=run(async()=>{selectedThread=thread.id;history.replaceState(null,'','#'+channelRoutes[activeChannel]+'/'+encodeURIComponent(thread.id));for(const row of list.querySelectorAll('button[data-thread-id]'))row.setAttribute('aria-pressed',String(row===b));await conversation(center,context,current);});list.append(b);
    }
    if(threads.length===50){const last=threads.at(-1),more=button('Load more',run(async()=>{more.disabled=true;const q=new URLSearchParams(query);q.set('before',last.updated_at);q.set('beforeId',last.id);try{const next=await api('admin/threads?'+q);if(current!==generation)return;more.remove();appendThreads(next.threads);}catch(e){more.disabled=false;throw e;}}));list.append(more);}
  }
  appendThreads(data.threads);if(!data.threads.length)list.append(labelElement('p','No conversations match this filter.','panel-empty'));
  center.append(labelElement('p','Select a conversation to view messages.','panel-empty'));
  frame.append(sidebar,center,context);
  const title=activeChannel==='chat'?'Website chats':activeChannel==='email'?'Email inbox':'Unclassified conversations';
  const nodes=[heading(title,actions)];
  if(activeChannel==='email'){
    const transport=await api('admin/email-status');if(current!==generation)return;
    const evidence=transport.evidence||{},info=element('section',undefined,'panel-card panel-email-status');
    const received=chip(null);received.textContent=t(evidence.last_received?'Inbound email received':'Inbound routing not yet observed');received.className='panel-chip '+(evidence.last_received?'ok':'warn');
    const sending=chip(null);sending.textContent=t(transport.outboundConfigured?'Outbound sending configured':'Outbound sending not configured');sending.className='panel-chip '+(transport.outboundConfigured?'info':'warn');
    info.append(received,sending,labelElement('p','Incoming: Cloudflare Email Routing. Replies: Resend. This is not a mailbox-history sync.'));
    if(evidence.last_received)info.append(element('p',t('Last received')+': '+date(evidence.last_received)));
    if(evidence.last_sent)info.append(element('p',t('Last accepted for sending')+': '+date(evidence.last_sent)));
    nodes.push(info);
  }
  const unknown=data.channels.find(item=>item.channel==='unknown');if(unknown?.total&&activeChannel!=='unknown')nodes.push(link(t('Unclassified conversations')+' ('+unknown.total+')','#unclassified','panel-unclassified'));
  if(activeChannel==='unknown')nodes.push(labelElement('p','These records have no verified channel. Replies are disabled; history is preserved.','panel-note-help'));
  content.replaceChildren(...nodes,frame);
  if(selectedThread)await conversation(center,context,current);
}
function hasReplyDraft(center){
  return Boolean(center.querySelector('.panel-reply input[type=file]')?.files.length
    ||center.querySelector('.panel-reply textarea')?.value
    ||center.querySelector('.panel-reply button[type=submit]')?.disabled);
}
async function conversation(center,context,current,background=false) {
  if(background&&hasReplyDraft(center))return;
  const selected=selectedThread,sequence=++conversationGeneration;
  const [data,extra]=await Promise.all([api('admin/threads/'+encodeURIComponent(selected)+'?channel='+activeChannel),api('admin/panel/threads/'+encodeURIComponent(selected))]);
  if(current!==generation||selected!==selectedThread||sequence!==conversationGeneration)return;
  if(background&&hasReplyDraft(center))return;
  const {thread}=data,mail=thread.channel==='email';
  const header=element('header',undefined,'panel-conversation-header'),identity=element('div'),linked=extra.orders[0];identity.append(element('h3',linked?t('Order')+' '+linked.order_no+' · '+money(linked.total):thread.subject),element('p',thread.name+' · '+thread.email));
  identity.append(chip(null));identity.lastChild.textContent=t(mail?'Email':thread.channel==='chat'?'Website chat':'Unknown channel');
  header.append(identity);if(canWrite())header.append(button(thread.status==='closed'?'Reopen':'Mark as resolved',run(async()=>{await api('admin/threads/'+selected+'/status?channel='+activeChannel,{status:thread.status==='closed'?'open':'closed'});await render();})));
  const list=element('div',undefined,'panel-message-list');
  const combined=[...data.messages.map(m=>({...m,message:true})),...extra.notes.filter(n=>n.action==='private_note')].sort((a,b)=>(a.created_at-b.created_at)||(a.id-b.id));
  for(const entry of combined){
    if(entry.message){
      const node=element('article',undefined,'panel-message'+(entry.sender==='studio'?' outgoing':''));node.append(element('time',(entry.sender==='studio'?'Lacquera':thread.name)+' · '+date(entry.created_at)),element('p',entry.body));
      for(const address of entry.body.matchAll(/https?:\/\/[^\s<>"']+|\/api\/studio\/admin\/media\/[a-f0-9-]{36}/g)){
        const a=safeLink(address[0],t('Download original'));if(!a)continue;
        const url=new URL(a.href);
        if(url.origin===location.origin&&!url.search&&!url.hash&&(
          url.pathname.startsWith('/api/studio/threads/'+encodeURIComponent(selected)+'/attachments/')&&/\/[a-f0-9-]{36}$/.test(url.pathname)
          ||/^\/api\/studio\/admin\/media\/[a-f0-9-]{36}$/.test(url.pathname))){
          const filename=entry.body.slice(0,address.index).trim().split('\n').at(-1);
          const legacy=filename?.startsWith('http')||!filename;
          if(legacy||/\.(?:pdf|png|jpe?g)$/i.test(filename))node.append(safeLink(url.href+'?preview',t('Open PDF/image preview')));
          if(!legacy)a.textContent=t('Download original')+' · '+filename;
          node.append(a);
        }
        else if(url.origin===location.origin&&url.pathname==='/checkout/'&&/^#product-quote=[a-f0-9]{64}$/.test(url.hash)){a.textContent=t('Payment link');node.append(a);}
      }
      if(mail&&/Sent (?:images|files):/.test(entry.body)&&!node.querySelector('a'))
        node.append(labelElement('p','Preview unavailable','panel-note-help'));
      list.append(node);
    }
    else{const node=logEntry(entry);node.className='panel-message private';list.append(node);}
  }
  center.replaceChildren(header,list);orderEnhancements.then(({decorateMessages})=>decorateMessages(list)).catch(()=>status(t('Unable to load data.')));list.scrollTop=list.scrollHeight;
  if(canWrite()&&thread.channel!=='unknown'){
    const form=element('form',undefined,'panel-reply'),text=element('textarea',undefined,'panel-input'),actions=element('div',undefined,'panel-actions'),draft=replyDrafts.get(selected)||{text:'',key:crypto.randomUUID()};
    const {input:file,label:fileLabel,name:fileName}=filePicker();
    text.placeholder=t('Reply to customer…');text.ariaLabel=t('Your reply');text.maxLength=mail?8000:2000;text.value=draft.text;text.required=true;
    text.oninput=()=>{replyDrafts.set(selected,{text:text.value,key:crypto.randomUUID()});};
    const sharedAttachments=new Map();
    file.addEventListener('change',()=>{
      text.required=!file.files.length;
      replyDrafts.set(selected,{text:text.value,key:crypto.randomUUID()});
    });
    const save=button('Save as private note',async()=>{save.disabled=true;try{const attachments=[];for(const selectedFile of file.files)attachments.push(await upload(selectedFile));await api('admin/panel/threads/'+selected+'/note',{note:text.value,attachments});replyDrafts.delete(selected);await conversation(center,context,current);}catch(e){status(e.message);}finally{save.disabled=false;}});
    const send=labelElement('button','Send reply','panel-button primary');send.type='submit';actions.append(fileLabel,save,button('Send payment link',()=>paymentLink(selected,mail,current)),send);form.append(text,fileName,actions);
    if(mail)form.append(labelElement('p','Sent from info@lacqueras.com.','panel-note-help'));
    form.append(labelElement('p',mail?'Any file type · multiple files · 8 MB total':'Any file type · multiple files · 4 MB per file','panel-note-help'));
    form.onsubmit=async event=>{event.preventDefault();send.disabled=true;file.disabled=true;text.disabled=true;for(const remove of fileName.querySelectorAll('button'))remove.disabled=true;try{
      const draft=replyDrafts.get(selected)||{text:text.value,key:crypto.randomUUID()},body={message:text.value,clientId:draft.key,...(mail?{branded:true}:{})};
      if(file.files.length){
        const selectedFiles=[...file.files];
        if(mail){
          body.attachments=await emailAttachments(selectedFiles);
        }else{
          if(selectedFiles.some(f=>f.size>4*1024*1024))throw Error(errorText('Each file must be 4 MB or smaller.'));
          for(const f of selectedFiles){
            let attachment=sharedAttachments.get(f);
            if(!attachment){attachment=await api('admin/panel/threads/'+selected+'/file?name='+encodeURIComponent(f.name),null,{method:'POST',headers:{'Content-Type':f.type||'application/octet-stream'},body:f});sharedAttachments.set(f,attachment);}
            body.message+='\n'+f.name+'\n'+location.origin+attachment.url;
          }
        }
      }
      await api('admin/threads/'+selected+'/messages?channel='+thread.channel,body);replyDrafts.delete(selected);if(current===generation){await conversation(center,context,current);status(t('Reply sent.'));}
    }catch(e){status(e.message);}finally{send.disabled=false;file.disabled=false;text.disabled=false;for(const remove of fileName.querySelectorAll('button'))remove.disabled=false;}};
    center.append(form);
  }
  const customer=element('section'),orderSection=element('section');customer.append(caption('Customer'),element('strong',extra.customer?.name||thread.name),element('p',thread.email),element('p',extra.customer?.country||''));if(extra.customer)customer.append(chip(extra.customer.type));
  orderSection.append(caption('Linked order'));for(const order of extra.orders){orderSection.append(link(order.order_no,'#orders/'+encodeURIComponent(order.order_no)));for(const field of fields)orderSection.append(chip(order[field]));}
  if(canWrite())orderSection.append(button('Add to Quote',run(()=>classify(selected,'quote'))),button('Add to Sample Kit',run(()=>classify(selected,'sample'))));
  context.replaceChildren(customer,orderSection);
  if(canWrite()&&data.messages.length){
    await api('admin/threads/'+selected+'/read?channel='+thread.channel,{id:data.messages.at(-1).id});
    const counts=await api('admin/threads?channel='+thread.channel);
    if(current===generation){channelCounts(counts.channels);const row=[...document.querySelectorAll('.panel-thread')].find(node=>node.dataset.threadId===selected);row?.querySelector('b')?.remove();if(unreadOnly)row?.remove();}
  }
}
function paymentLink(thread,mail,current){
  const root=element('dialog',undefined,'panel-dialog panel-payment-dialog'),select=element('select',undefined,'panel-input');
  select.ariaLabel=t('Product');
  for(const [id,product] of Object.entries(quoteProducts)){if(id==='sample-kit')continue;const option=element('option',product.name);option.value=id;select.append(option);}
  const frame=element('iframe',undefined,'panel-quote-frame');frame.title=t('Configure product quote');
  const result=element('div',undefined,'panel-payment-result'),notice=element('p');notice.setAttribute('role','status');
  let linkURL='',sendId=crypto.randomUUID();
  const send=button('Send payment link',async()=>{
    if(!linkURL||thread!==selectedThread||current!==generation)return;
    send.disabled=true;notice.textContent=t('Sending...');
    try{await api('admin/threads/'+thread+'/messages?channel='+activeChannel,{message:linkURL,clientId:sendId,...(mail?{branded:true}:{})});root.close();await render();status(t('Payment link sent.'));}
    catch(error){notice.textContent=error.message;send.disabled=false;}
  },true);send.disabled=true;
  const show=()=>{linkURL='';send.disabled=true;result.replaceChildren();notice.textContent='';const query=new URLSearchParams({'quote-admin':'1','payment-link':'1',thread,product:select.value});frame.src=(select.value==='card-config'?'/configure/':'/admin/quote-configure.html')+'?'+query;};
  const receive=event=>{
    if(event.origin!==location.origin||event.source!==frame.contentWindow||!root.open||thread!==selectedThread||current!==generation||event.data?.type!=='product-quote-created'||event.data.threadId!==thread)return;
    let url;try{url=new URL(event.data.url);}catch{return;}
    if(url.origin!==location.origin||url.pathname!=='/checkout/'||url.search||!/^#product-quote=[a-f0-9]{64}$/.test(url.hash))return;
    linkURL=url.href;sendId=crypto.randomUUID();result.replaceChildren(link(linkURL,linkURL),element('p',t('Total')+': '+money(event.data.cents/100)+' · '+t('Valid until')+': '+date(event.data.expires)));
    notice.textContent=t('Link saved. Review it, then send it to this conversation.');send.disabled=false;
  };
  const actions=element('div',undefined,'panel-actions');actions.append(button('Close',()=>root.close()),send);
  root.append(labelElement('h2','Send payment link'),labelElement('p','Choose existing materials and finishes, then enter your final USD total. Global prices are unchanged.'),select,frame,result,notice,actions);
  select.onchange=show;root.addEventListener('close',()=>{removeEventListener('message',receive);root.remove();});addEventListener('message',receive);
  document.body.append(root);root.showModal();show();
}
async function fileBase64(file) { const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=32768)binary+=String.fromCharCode(...bytes.subarray(i,i+32768));return btoa(binary); }
async function emailAttachments(files) {
  const selected=[...files];
  if(selected.reduce((size,file)=>size+file.size,0)>8*1024*1024)throw Error(errorText('Files must total at most 8 MB.'));
  const attachments=[];for(const file of selected)attachments.push({filename:file.name,content:await fileBase64(file)});
  return attachments;
}
function newEmail() {
  let key=crypto.randomUUID(),file;
  dialog('New email',form=>{
    form.append(element('p','info@lacqueras.com'));inputField(form,'To','to','email','',true);inputField(form,'Subject','subject','text','',true);
    const text=inputField(form,'Message','message','textarea','',true),picker=filePicker();file=picker.input;
    const changed=()=>{key=crypto.randomUUID();form.querySelector('[role=status]')?.replaceChildren();};
    form.addEventListener('input',changed);
    file.addEventListener('change',()=>{text.required=!file.files.length;changed();});
    form.append(picker.name,picker.label,labelElement('p','Any file type · multiple files · 8 MB total','panel-note-help'));
  },async form=>{
    const body={...Object.fromEntries(new FormData(form)),clientId:key},selected=[...file.files],controls=[...form.querySelectorAll('input,textarea,.panel-file-name button')];
    for(const control of controls)control.disabled=true;
    try{
      body.attachments=await emailAttachments(selected);
      body.branded=true;const result=await api('admin/compose-email',body);location.hash='messages/'+encodeURIComponent(result.id);
    }finally{for(const control of controls)control.disabled=false;}
  });
}
async function render() {
  for(const root of document.querySelectorAll('.panel-payment-dialog'))root.close();
  const current=++generation;clearInterval(messageTimer);status('');content.setAttribute('aria-busy','true');
  const [route='orders',encoded]=location.hash.slice(1).split('/'),id=encoded?decodeURIComponent(encoded):'';
  for(const a of $('#panel-navigation').querySelectorAll('a')){if(a.dataset.route===route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');}
  try {
    if(route==='orders'){if(id)await orderDetail(id,current);else await orders(current);}
    else if(route==='customers')await customers(current);
    else if(route==='messages'){
      if(id){const data=await api('admin/threads/'+encodeURIComponent(id));if(current===generation)location.hash=channelRoutes[data.thread.channel||'unknown']+'/'+encodeURIComponent(id);}
      else location.hash='chats';
    }
    else if(routeChannels[route]){
      const next=routeChannels[route];
      if(next!==activeChannel){channelState.set(activeChannel,{selectedThread,threadSearch,threadState,unreadOnly});const saved=channelState.get(next)||{};selectedThread=saved.selectedThread||'';threadSearch=saved.threadSearch||'';threadState=saved.threadState||'open';unreadOnly=saved.unreadOnly||false;activeChannel=next;}
      await messages(current,id);messageTimer=setInterval(()=>{if(current===generation&&!document.hidden&&selectedThread){const center=$('.panel-message-center'),context=$('.panel-message-context');if(center&&context&&!center.contains(document.activeElement))run(()=>conversation(center,context,current,true))();}},5000);
    }
    else {
      const allowed=navigation.find(([key])=>key===route);
      if(!allowed){location.hash='orders';return;}
      const legacy=route==='dashboard'?'workbench':route,frame=element('iframe',undefined,'panel-legacy');
      frame.title=t(allowed[1]);frame.src='/admin/legacy.html?embedded=1#'+legacy;
      content.replaceChildren(heading(allowed[1]),frame);
    }
  }catch(e){if(current===generation){status(e.message);content.replaceChildren(element('p',e.message,'panel-empty'));}}
  finally{if(current===generation)content.setAttribute('aria-busy','false');}
}
async function init() {
  $('#panel-language').value=language;$('#panel-language').onchange=run(event=>window.AdminI18n.setLanguage(event.target.value));
  actor=await api('auth');if(!actor.admin){location.replace('/admin/login/');return;}
  window.AdminReadOnly=!canWrite();
  $('#panel-identity').textContent=actor.email+(canWrite()?'':' · '+t('Read-only access'));
  for(const [id,title] of navigation){const a=link(t(title),'#'+id);a.dataset.route=id;if(routeChannels[id]){const unread=element('b');unread.dataset.channelUnread=routeChannels[id];unread.hidden=true;a.append(unread);}$('#panel-navigation').append(a);}
  const counts=await api('admin/threads?channel=chat');channelCounts(counts.channels);
  addEventListener('hashchange',()=>render());await render();
}
init().catch(e=>{status(e.message);content.setAttribute('aria-busy','false');});
