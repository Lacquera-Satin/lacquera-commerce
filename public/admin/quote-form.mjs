const t=(key,values)=>window.AdminI18n ? window.AdminI18n.t(key,values) : key;
export async function mountQuoteForm(root, id, selection) {
  const params=new URLSearchParams(location.search),threadId=params.get('thread');
  if(params.get('quote-admin')!=='1'||window.parent===window)return;
  if (!window.AdminI18n) {
    await import('/admin/locales/zh-CN.js?v=1');
    await import('/admin/i18n.js?v=1');
  }
  root.dataset.quoteAdmin='true';
  const form=document.createElement('form'),status=document.createElement('p');
  status.setAttribute('role','status');
  form.innerHTML=`<h2>${t("Create a product quote")}</h2><p>${t("Select the product configuration and quantity, then enter the final product total in USD. Free delivery to supported destinations is included. Links expire after 7 days and are saved to this conversation.")}</p><label>${t("Product total (USD)")} <input name="amount" type="number" min="0.01" max="9999999" step="0.01" required></label> <button type="submit" disabled>${t("Generate link")}</button>`;
  form.append(status);root.before(form);
  const style=document.createElement('style');style.textContent='body{padding:20px!important}.lqx-cta,.lqx-trust,.cfg-mobile-bar,.cfg-add,.cfg-ask,#send-studio,#send-email,#send-whatsapp,.site-header,.site-footer,.studio-chat{display:none!important}';document.head.append(style);
  const samples=root.querySelector('[name=request] option[value=samples]');if(samples)samples.disabled=true;
  const button=form.querySelector('button');
  button.className='panel-button primary';
  const buttonStyle=document.createElement('style');buttonStyle.textContent='.panel-button{border:1px solid #12213f;background:#12213f;color:#fff;border-radius:3px;padding:8px 16px;min-height:36px;font:600 14px/1.4 Inter,Arial,"Microsoft YaHei",sans-serif;cursor:pointer}.panel-button:disabled{opacity:.5;cursor:not-allowed}';document.head.append(buttonStyle);
  const controlLabels=new Set(['Thickness','Surface','Quantity','Frosted','Matte','Gloss','Size','Corners','Finishes','Material','Paper','Lamination','Fold','Shape','Delivery','Print sides','Hot foil','Blind emboss','Deboss','Spot UV','Foil colours','Artwork','Standard','Square','Rounded','None']);
  const originals=new WeakMap();
  function translateControls(){
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let text;
    while((text=walker.nextNode())){
      const source=originals.get(text)||text.textContent.trim();
      if(!controlLabels.has(source))continue;
      originals.set(text,source);const translated=t(source);if(text.textContent.trim()!==translated)text.textContent=translated;
    }
  }
  translateControls();
  new MutationObserver(translateControls).observe(root,{childList:true,subtree:true,characterData:true});
  let attempt;
  try {
    if(!/^[\w-]{8,80}$/.test(threadId||''))throw Error(t("Open the quote from a customer conversation."));
    const response=await fetch('/api/studio/auth',{cache:'no-store'}),auth=await response.json();
    if(!response.ok||!auth.admin)throw Error(t("Administrator access is required. Please sign in again."));
    if(auth.role==='readonly')throw Error(t("This account has read-only access."));
    button.disabled=false;
  } catch(error) {status.textContent=window.AdminI18n.error(error.message);return;}
  form.addEventListener('submit',async event=>{
    event.preventDefault();button.disabled=true;status.textContent=t("Saving quote...");
    try {
      const sel=selection();
      const fingerprint=JSON.stringify({id,sel,amount:form.elements.amount.value});
      if(attempt?.fingerprint!==fingerprint)attempt={fingerprint,clientId:crypto.randomUUID()};
      const response=await fetch('/api/studio/admin/threads/'+encodeURIComponent(threadId)+'/product-quotes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({threadId,id,sel,amount:form.elements.amount.value,clientId:attempt.clientId})});
      const data=await response.json();if(!response.ok)throw Error(window.AdminI18n.error(data.error)||t("Unable to create quote."));
      window.parent.postMessage({type:'product-quote-created',...data},location.origin);
      status.textContent=t("Quote saved to this conversation. Review the link in your reply before sending.");
    } catch(error) {status.textContent=window.AdminI18n.error(error.message);} finally {button.disabled=false;}
  });
}
