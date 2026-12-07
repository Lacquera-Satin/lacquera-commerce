export async function mountQuoteForm(root, id, selection) {
  const params=new URLSearchParams(location.search),threadId=params.get('thread');
  if(params.get('quote-admin')!=='1'||window.parent===window)return;
  root.dataset.quoteAdmin='true';
  const form=document.createElement('form'),status=document.createElement('p');
  status.setAttribute('role','status');
  form.innerHTML='<h2>Create a product quote</h2><p>Select the product configuration and quantity, then enter the final product total in USD. Free delivery to supported destinations is included. Links expire after 7 days and are saved to this conversation.</p><label>Product total (USD) <input name="amount" type="number" min="0.01" max="9999999" step="0.01" required></label> <button type="submit" disabled>Generate link</button>';
  form.append(status);root.before(form);
  const style=document.createElement('style');style.textContent='body{padding:20px!important}.lqx-cta,.lqx-trust,.cfg-mobile-bar,.cfg-add,.cfg-ask,#send-studio,#send-email,#send-whatsapp,.site-header,.site-footer,.studio-chat{display:none!important}';document.head.append(style);
  const samples=root.querySelector('[name=request] option[value=samples]');if(samples)samples.disabled=true;
  const button=form.querySelector('button');
  try {
    if(!/^[\w-]{8,80}$/.test(threadId||''))throw Error('Open the quote from a customer conversation.');
    const response=await fetch('/api/studio/auth',{cache:'no-store'}),auth=await response.json();
    if(!response.ok||!auth.admin)throw Error('Administrator access is required. Please sign in again.');
    button.disabled=false;
  } catch(error) {status.textContent=error.message;return;}
  form.addEventListener('submit',async event=>{
    event.preventDefault();button.disabled=true;status.textContent='Saving quote...';
    try {
      const sel=selection();
      const response=await fetch('/api/studio/admin/threads/'+encodeURIComponent(threadId)+'/product-quotes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({threadId,id,sel,amount:form.elements.amount.value})});
      const data=await response.json();if(!response.ok)throw Error(data.error||'Unable to create quote.');
      window.parent.postMessage({type:'product-quote-created',...data},location.origin);
      status.textContent='Quote saved to this conversation. Review the link in your reply before sending.';
    } catch(error) {status.textContent=error.message;} finally {button.disabled=false;}
  });
}
