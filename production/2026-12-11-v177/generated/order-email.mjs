import {money,safePaymentUrl,trackingUrl} from './order-model.mjs';
export const escapeHtml=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escapeHtml;
function button(label,url){return `<table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#14213e" style="border-radius:5px"><a href="${e(url)}" style="display:inline-block;padding:16px 24px;color:#fff;text-decoration:none;font-weight:700">${e(label)}</a></td></tr></table>`;}
function shell(title,content,preheader='An update from Lacquera',support='info@lacqueras.com'){
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(title)}</title></head><body style="margin:0;background:#edf0f5;color:#14213e;font-family:Arial,sans-serif"><div style="display:none;max-height:0;overflow:hidden">${e(preheader)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#fff;border-radius:8px;overflow:hidden"><tr><td bgcolor="#14213e" style="padding:26px 30px;color:#fff"><img src="https://lacqueras.com/icons/crane-180.png?v=13" width="38" height="38" alt="" style="vertical-align:middle;margin-right:12px;background:#fff;border-radius:5px;padding:5px"><strong style="font-family:Georgia,serif;font-size:25px;letter-spacing:3px">LACQUERA</strong></td></tr><tr><td bgcolor="#e5decd" style="padding:30px"><h1 style="margin:0;font:30px Georgia,serif;line-height:1.3">${e(title)}</h1></td></tr><tr><td style="padding:30px;line-height:1.7;overflow-wrap:anywhere">${content}</td></tr><tr><td bgcolor="#f5f6f9" style="padding:24px 30px;color:#526078;font-size:12px;line-height:1.8">Questions? Reply to this email or contact <a style="color:#14213e" href="mailto:${e(support)}">${e(support)}</a>.<br><a style="color:#14213e" href="https://lacqueras.com">Lacquera Studio</a></td></tr></table></td></tr></table></body></html>`;
}
function rows(values){return `<table role="presentation" width="100%" cellpadding="8" cellspacing="0" style="border:1px solid #e0e5ec;border-collapse:collapse;margin:20px 0">${values.map(([k,v])=>`<tr><td style="border-bottom:1px solid #e0e5ec;color:#526078;width:36%">${e(k)}</td><td style="border-bottom:1px solid #e0e5ec">${e(v)}</td></tr>`).join('')}</table>`;}
export function paymentEmail(input){
  const url=safePaymentUrl(input.url);
  if(!url||!Number.isFinite(input.amount)||input.amount<=0)throw Error('Enter a valid payment link and USD amount.');
  const balance=input.kind==='balance',title=balance?'Your balance payment':'Your order payment',label=`Pay ${money(input.amount)}${balance?' balance':''}`;
  const subject=`${input.order_no}: ${money(input.amount)} ${balance?'balance to pay':'payment request'}`;
  const text=`Hi ${input.name||'there'},\n\n${balance?'An additional payment is requested':'Your payment is requested'} for order ${input.order_no}.\nCustomer: ${input.name||''} (${input.email})\nAmount due: ${money(input.amount)} USD\n${!balance&&input.discount?'First-order saving (15%): -'+money(input.discount)+'\n':''}Reason: ${input.reason}\n\n${label}: ${url}\n\nPlease reply if you have a question before paying.\nLacquera Studio`;
  const html=shell(title,`<p>Hi ${e(input.name||'there')},</p><p><span style="color:#b83835;font-weight:bold">&#9888; Payment needed</span></p>${rows([['Order',input.order_no],['Customer',input.name||'Customer'],['Email',input.email],...(!balance&&input.discount?[['Products',money(input.subtotal)],['First-order saving (15%)','−'+money(input.discount)],['Shipping',input.shipping==null?'Billed separately':money(input.shipping)]]:[]),['Amount due',money(input.amount)+' USD'],['Payment for',input.reason]])}<p>${balance?'This request covers only the additional amount shown above.':'Please complete payment using the secure button below.'}</p>${button(label,url)}<p style="font-size:13px;color:#526078">Have a question about this request? Reply to this email before paying.</p>`,subject);
  return {subject,text,html};
}
export function shipmentEmail(input){
  const subject=`Your order ${input.order_no} is on its way`,url=trackingUrl(input.carrier,input.tracking);
  const lines=[['Order',input.order_no],['Carrier',input.carrier],['Tracking number',input.tracking],['Shipping to',input.address||'As confirmed with the studio']];
  if(input.estimated_delivery)lines.push(['Estimated delivery',input.estimated_delivery]);
  const items=(input.items||[]).map(i=>`<p><strong>${e(i.name)}</strong><br><span style="font-size:13px;color:#526078">${(i.specifications||[]).map(s=>e(s.label)+': '+e(s.value)).join(' · ')}</span></p>`).join('');
  const text=`Hi ${input.name||'there'},\n\nYour order ${input.order_no} has shipped.\n${lines.map(([k,v])=>k+': '+v).join('\n')}\n${url?'Track your package: '+url:'Check the tracking number with your carrier.'}\nOrder total: ${money(input.total)}\n\nQuestions? Reply to this email.\nLacquera Studio`;
  const html=shell('Your order is on its way!',`<p>Hi ${e(input.name||'there')},</p><p>Your order has been handed to the carrier. Thank you for printing with Lacquera.</p>${rows(lines)}${url?button('Track your package',url):'<p>Use the tracking number above on your carrier’s website.</p>'}${items}${rows([['Products',money(input.subtotal??input.total)],...(input.discount?[['First-order saving (15%)','−'+money(input.discount)]]:[]),['Shipping',input.shipping==null?'Billed separately':money(input.shipping)],['Order total',money(input.total)]])}<p>If anything needs our attention, just reply to this email.</p>`,subject);
  return {subject,text,html};
}
export function conversationEmail({subject,body,name}){
  const safe=String(body||''),content=safe.split('\n').map(l=>e(l)).join('<br>');
  // Only trusted payment links get a button; arbitrary body text remains escaped.
  const links=[...safe.matchAll(/https:\/\/[^\s<>"']+/g)].map(m=>safePaymentUrl(m[0].replace(/[).,;]+$/,''))).filter(Boolean);
  return shell(subject||'A message from Lacquera',`${name?`<p>Hi ${e(name)},</p>`:''}<div>${content}</div>${links.length?`<div style="margin-top:24px">${button('Review and pay securely',links[0])}</div>`:''}`);
}
