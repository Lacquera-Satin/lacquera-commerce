const t=(key,values)=>window.AdminI18n ? window.AdminI18n.t(key,values) : key;
import {quoteProducts} from '/shop/product-quotes.mjs?v=1';

export function initProductQuotes({api,node,status,selected,insert}) {
  const button=node('button','secondary',t("Product quote"));button.type='button';
  document.querySelector('.reply-tools').append(button);
  const dialog=document.createElement('dialog');dialog.style.cssText='width:min(900px,95vw);max-height:90vh;padding:16px';
  const close=node('button','secondary',t("Close"));close.type='button';
  const label=node('label','',t("Product ")),select=document.createElement('select');
  select.style.cssText='max-width:100%;margin:12px 0';
  for(const [id,product] of Object.entries(quoteProducts)){const option=node('option','',product.name);option.value=id;select.append(option);}
  label.append(select);
  const frame=document.createElement('iframe');frame.title=t("Configure product quote");frame.style.cssText='display:block;width:100%;height:65vh;border:0';
  const sample=node('p','',t("Free sample kits are not paid custom products. Use the existing sample request page; sample availability and shipping rules still apply."));
  const sampleLink=node('a','',t("Open free sample request"));sampleLink.href='/sample-kit/';sampleLink.target='_blank';sampleLink.rel='noopener';sample.append(' ',sampleLink);sample.hidden=true;
  dialog.append(close,label,sample,frame);document.body.append(dialog);
  const history=node('details','product-quote-history'),summary=node('summary','',t("Saved product quotes")),list=node('div'),load=node('button','secondary',t("Load more quotes"));
  history.style.cssText='flex:none;max-height:30vh;overflow:auto;padding:8px 0';
  load.type='button';load.hidden=true;history.append(summary,list,load);document.querySelector('#admin-messages').before(history);
  let activeThread=null,after=null,revision=0;
  function showProduct(){
    sample.hidden=select.value!=='sample-kit';frame.hidden=!sample.hidden;
    if(!sample.hidden){frame.src='about:blank';return;}
    const query=new URLSearchParams({'quote-admin':'1',thread:activeThread,product:select.value});
    frame.src=(select.value==='card-config'?'/configure/':'/admin/quote-configure.html')+'?'+query;
  }
  async function refresh(append=false){
    const id=selected(),read=++revision;if(!id)return;
    try {
      const data=await api('admin/threads/'+encodeURIComponent(id)+'/product-quotes'+(append&&after?'?after='+after:''));
      if(id!==selected()||read!==revision)return;
      if(!append)list.replaceChildren();
      for(const quote of data.quotes){
        const row=node('section','saved-product-quote'),expired=quote.expires<=Date.now();
        row.style.cssText='padding:12px 0;border-bottom:1px solid #ddd;overflow-wrap:anywhere';
        row.append(node('h4','',quote.name),node('p','',t("{qty} items · USD {amount} total · free delivery",{qty:quote.quote.qty,amount:(quote.cents/100).toFixed(2)})));
        row.append(node('p','',quote.quote.lines.map(line=>line.label).join('\n')));
        row.append(node('p','',`${t("Created")} ${window.AdminI18n.date(quote.created)} · ${expired?t("Expired"):t("Valid until")} ${window.AdminI18n.date(quote.expires)}`));
        const link=node('a','',quote.url);link.href=quote.url;row.append(link);
        const copy=node('button','secondary',t("Copy link")),add=node('button','secondary',t("Insert in reply"));copy.type=add.type='button';
        copy.onclick=async()=>{try{await navigator.clipboard.writeText(quote.url);status(t("Quote link copied."));}catch{status(t("Clipboard unavailable. Select and copy the displayed quote link."));}};
        add.disabled=expired;add.onclick=()=>{if(selected()===id)insert(quote.url);};row.append(copy,add);list.append(row);
      }
      if(!list.children.length)list.append(node('p','',t("No saved product quotes in this conversation.")));
      after=data.next;load.hidden=!after;
    }catch(error){if(id===selected()){status(t("Quote history could not be loaded: ")+window.AdminI18n.error(error.message));}}
  }
  button.onclick=()=>{if(!selected())return;activeThread=selected();showProduct();dialog.showModal();};
  select.onchange=showProduct;close.onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{activeThread=null;frame.src='about:blank';});
  load.onclick=()=>refresh(true);
  history.addEventListener('toggle',()=>{if(history.open)refresh();});
  window.addEventListener('studio-thread-selected',()=>{revision++;if(dialog.open)dialog.close();list.replaceChildren();after=null;load.hidden=true;refresh();});
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==frame.contentWindow||!dialog.open||activeThread!==selected()||event.data?.type!=='product-quote-created'||event.data.threadId!==activeThread)return;
    let url;try{url=new URL(event.data.url);}catch{return;}
    if(url.origin!==location.origin||url.pathname!=='/checkout/'||url.search||!/^#product-quote=[a-f0-9]{64}$/.test(url.hash))return;
    insert(url.href);history.open=true;refresh();dialog.close();
  });
  if(selected())refresh();
}
