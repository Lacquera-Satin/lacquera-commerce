from pathlib import Path
import json

def apply_payments(out,replace):
 p=out/'worker.js';s=p.read_text(encoding='utf-8')
 s="import {PayPalFundingError,fundingError} from './paypal-failure.mjs';\n"+s
 s=replace(s,'  const promotion = await promotionPreview(db,account,subtotal,customer.email);','  const promotion = await promotionPreview(db,freeProductQuote?null:account,subtotal,customer.email);')
 s=replace(s,"      const actor=env.CUSTOMER_ACCOUNTS_ENABLED==='true'?await accountSession(request,env.DB):null;","      const fixedQuote=input.items.some(it=>it?.productQuoteToken||it?.pvcQuoteToken);\n      const actor=!fixedQuote&&env.CUSTOMER_ACCOUNTS_ENABLED==='true'?await accountSession(request,env.DB):null;")
 s=replace(s,'  let d = await lookup();\n  if (!validOrder(d))', '  let captureFundingError=null;\n  let d = await lookup();\n  if (!validOrder(d))')
 s=replace(s,'      await logPayment(env.DB, o.order_no, "Capture payment", r);\n      d = r.ok ? await r.json() : await lookup();','      await logPayment(env.DB, o.order_no, "Capture payment", r);\n      if(!r.ok)captureFundingError=fundingError(await r.clone().json().catch(()=>null));\n      d = r.ok ? await r.json() : await lookup();')
 s=replace(s,'  const captures = d.purchase_units?.[0]?.payments?.captures, cap = captures?.[0];','  if(captureFundingError && d.status!=="COMPLETED")throw captureFundingError;\n  const captures = d.purchase_units?.[0]?.payments?.captures, cap = captures?.[0];')
 s=replace(s,'      await reconcilePayPal(await checkoutEnv(env), ctx, local, id, true);\n      return json2({ paid: true, order });','''      try{
        await reconcilePayPal(await checkoutEnv(env), ctx, local, id, true);
      }catch(error){
        if(error instanceof PayPalFundingError)return json2({paid:false,code:error.code,retryable:true,error:error.message,order},422);
        console.error("PayPal capture confirmation unavailable");
        return json2({paid:false,code:"PAYMENT_UNCONFIRMED",retryable:false,error:`Payment could not be confirmed. Check your PayPal activity and contact the studio with order ${order} before trying again.`,order},502);
      }
      return json2({ paid: true, order });''')
 s=replace(s,'      } catch {\n        console.error("PayPal return failed");','      } catch (error) {\n        console.error("PayPal return failed");')
 s=replace(s,'encodeURIComponent(u2.searchParams.get("order") || "")}&paid=0`, 302);','encodeURIComponent(u2.searchParams.get("order") || "")}&paid=0${error instanceof PayPalFundingError ? "&reason=instrument_declined" : ""}`, 302);')
 p.write_text(s,encoding='utf-8',newline='\n')

 p=out/'storefront-base.mjs';text=p.read_text(encoding='utf-8');base=json.loads(text.split('=',1)[1].strip().removesuffix(';'));s=base['shopScript']
 s=replace(s,'    btn.hidden = !!(mark.paypal && !mark.card);','    btn.hidden = !!(mark.paypal && !mark.card && !paypalRedirectFallback);')
 s=replace(s,'    if (liveButtons) liveButtons.hidden = waiting || !mark.paypal;','    if (liveButtons) liveButtons.hidden = waiting || !mark.paypal || paypalRedirectFallback;')
 s=replace(s,'  let liveButtons = null;','  let liveButtons = null;\n  let paypalRedirectFallback = false;')
 s=replace(s,"    sdk.onerror = () => report('PayPal could not load. Refresh checkout to try again.');", "    sdk.onerror = () => {paypalRedirectFallback=true;report('The PayPal buttons could not load. Use the secure PayPal checkout button below to continue.');render();};")
 old='''          onApprove:async data => {
            const response = await fetch('/api/shop/paypal-capture',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order:order.order,paypalOrderId:data.orderID})});
            if (!response.ok || !(await response.json()).paid) {
              report('Payment confirmation is pending. Contact the studio with order '+order.order+'.');
              return;
            }
            checkoutCart.set([]); delete sessionStorage[orderKeyName];
            location.assign('/order/thanks/?paid=1&order='+encodeURIComponent(order.order));
          },'''
 new='''          onApprove:async (data,actions) => {
            try{
              const response = await fetch('/api/shop/paypal-capture',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order:order.order,paypalOrderId:data.orderID})});
              const result=await response.json().catch(()=>({}));
              if(result.code==='INSTRUMENT_DECLINED' && result.retryable===true){
                report('Your payment method was declined. Choose a different card or payment method in PayPal. Your order '+order.order+' is saved.');
                return actions.restart();
              }
              if (!response.ok || result.paid!==true) {
                report(result.error || 'Payment could not be confirmed. Check your PayPal activity and contact the studio with order '+order.order+' before trying again.');
                return;
              }
              checkoutCart.set([]); delete sessionStorage[orderKeyName];
              sessionStorage.removeItem('lqx-payment-checkout');
              location.assign('/order/thanks/?paid=1&order='+encodeURIComponent(order.order));
            }catch{
              report('Payment could not be confirmed. Check your PayPal activity and contact the studio with order '+order.order+' before trying again.');
            }
          },'''
 s=replace(s,old,new)
 s=replace(s,"    if (!popup && provider==='paypal') return;\n",'')
 s=replace(s,'    const fd = Object.fromEntries(new FormData(form));',"    const fd = Object.fromEntries(new FormData(form));\n    try{sessionStorage.setItem('lqx-payment-checkout',location.pathname+location.search+location.hash);}catch{}")
 old="    notice.textContent = 'Payment was not confirmed. If PayPal shows a charge, please contact the studio with your order number before trying again.';"
 new="""    const declined=new URLSearchParams(location.search).get('reason')==='instrument_declined';
    notice.textContent = declined ? 'Your payment method was declined. Your order is saved. Return to checkout and choose a different card or payment method in PayPal.' : 'Payment was not confirmed. If PayPal shows a charge, please contact the studio with your order number before trying again.';
    if(declined){try{const path=sessionStorage.getItem('lqx-payment-checkout'),url=new URL(path||'',location.origin);if(path&&url.origin===location.origin&&url.pathname==='/checkout/'){const link=document.createElement('a');link.href=url.href;link.textContent='Return to checkout';notice.append(document.createTextNode(' '),link);}}catch{}}"""
 s=replace(s,old,new)
 base['shopScript']=s;p.write_text('export const storefrontBase='+json.dumps(base,ensure_ascii=False)+';\n',encoding='utf-8',newline='\n')
