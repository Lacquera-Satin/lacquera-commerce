// Keep the order in the confirmed materials table. Use checkout prices directly.
const groups=[
 ['Everyday paper',0,6,0,'Coated, kraft and writable papers for dry packaging and everyday use.'],
 ['Textured paper',6,14,1,'Compare visible fibres, woven patterns and subtle shimmer.'],
 ['Gold flakes & shimmer',14,17,1,'Decorative papers for seals, gifts and special editions.'],
 ['Film',17,20,2,'White PP, clear and matte silver. White areas on clear and silver show the film beneath.']
];
const money=n=>'$'+n.toFixed(2);
export function materialDirectory({catalog,gallery,quote,publicCatalog,collections,escapeHtml}){
 const quantities=Object.keys(catalog.stickers.coef).map(Number).sort((a,b)=>a-b);
 const qty=quantities[0],rows=[];
 const materialMap=new Map(catalog.stickers.materials.map(m=>[m.id,m]));
 const sections=groups.map(([name,start,end,collection,tip])=>{
  const [slug,,id]=collections[collection];
  const seed=publicCatalog.defaults[id];
  const items=[];
  for(let idx=start;idx<end;idx++){
   const material='m'+idx,m=materialMap.get(material),sample=gallery.materials[material];
   const sel={...seed,material,qty,designs:1,lamination:'none',size:'s1_5in'};
   const cost=count=>{
    const q=quote(catalog,id,{...sel,qty:count});
    if(!q.ok||q.quoted?.length||!(q.total>0))throw Error('Invalid sticker tier '+material);
    return money(q.total)
   };
   if(idx===start)rows.push('<tr><th scope="row">'+escapeHtml(name)+'</th>'+quantities.map(count=>'<td>'+cost(count)+'</td>').join('')+'</tr>');
   const title=escapeHtml(m.id==='m19'?'Matte Silver':m.name);
   const href='/stickers-and-labels/'+slug+'/?material='+material+'&amp;size=s1_5in&amp;qty='+qty+'&amp;from=materials';
   items.push('<a class="lm-stock" data-stock="'+material+'" href="'+href+'"><img src="'+escapeHtml(sample.thumb)+'" alt="" width="108" height="88" loading="lazy" decoding="async"><span class="lm-info"><small>'+String(idx+1).padStart(2,'0')+'</small><b>'+title+'</b><span>From <strong>'+cost(qty)+'</strong> for '+qty+'</span></span><span aria-hidden="true">↗</span></a>');
  }
  return '<section class="lm-row"><div class="lm-intro"><h3>'+escapeHtml(name)+'</h3><p>'+escapeHtml(tip)+'</p></div><div class="lm-options">'+items.join('')+'</div></section>';
 });
 return '<section class="lm-directory" id="materials" aria-labelledby="lm-title"><div class="lm-head"><h2 id="lm-title">All 20 sticker materials</h2><p>Prices are in USD for '+qty+' stickers, one design, 1.5 × 1.5 in, before tax and shipping. Select a material to see your price for other sizes and quantities.</p></div>'+
 '<details class="lm-prices"><summary>Compare prices by quantity</summary><div tabindex="0" role="region" aria-label="Sticker order prices"><table><caption>Order totals in USD for one 1.5 × 1.5 in design</caption><thead><tr><th scope="col">Material</th>'+quantities.map(q=>'<th scope="col">'+q.toLocaleString('en-US')+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div></details>'+sections.join('')+'</section>';
}
export const materialCSS=[
'.lm-directory{scroll-margin-top:135px;margin:64px auto 50px;color:#172542;line-height:1.5}',
'.lm-head{display:flex;align-items:center;justify-content:space-between;gap:15px 48px;flex-wrap:wrap;margin:0 0 24px}',
'.lm-directory .lm-head h2{margin:0;font:400 clamp(30px,3vw,41px)/1.12 Georgia,serif;letter-spacing:-.025em}',
'.lm-directory .lm-head p,.lm-directory .lm-intro p{max-width:530px;font:500 13px/1.65 Manrope,sans-serif;margin:0;color:#47546b}',
'.lm-directory .lm-row{display:grid;grid-template-columns:minmax(168px,1fr) minmax(0,3.65fr);gap:24px;padding:26px 0;margin:0;border-top:1px solid #cfd3db}',
'.lm-intro h3{margin:0 0 9px;font:400 25px/1.18 Georgia,serif}',
'.lm-options{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}',
'.lm-directory .lm-stock{display:grid;grid-template-columns:clamp(58px,5vw,84px) minmax(0,1fr) 14px;gap:11px;align-items:center;border:1px solid #dbdee4;background:#fff;border-radius:8px;padding:10px;text-decoration:none;color:inherit;line-height:1.3;transition:border-color .18s}',
'.lm-stock:hover,.lm-stock:focus-visible{border-color:#172542;box-shadow:0 4px 12px #1725420c}',
'.lm-directory .lm-stock img{width:100%;height:auto;aspect-ratio:1;object-fit:cover;border-radius:4px}',
'.lm-info{display:grid;gap:4px}.lm-info b{font:700 13px/1.35 Manrope,sans-serif}.lm-info small{color:#866132;font:700 11px Manrope,sans-serif}.lm-info span{font:500 12px Manrope,sans-serif;color:#44506a}.lm-stock>span:last-child{align-self:start;font-size:14px}',
'.lm-prices{margin:0 0 24px;background:#fff;border:1px solid #d1d6df;border-radius:8px}.lm-prices summary{cursor:pointer;padding:14px 18px;color:#172542;font:700 14px Manrope,sans-serif}.lm-prices>div{overflow:auto;padding:0 14px 14px}',
'.lm-prices table{width:100%;border-collapse:collapse;text-align:right;font:500 13px Manrope,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}.lm-prices th,.lm-prices td{border-bottom:1px solid #e1e5eb;padding:10px 9px;text-align:right}.lm-prices th:first-child{position:sticky;left:0;text-align:left;background:#fff}.lm-prices caption{padding:6px;text-align:left;font-size:12px}',
'@media(max-width:1160px){.lm-options{grid-template-columns:repeat(2,minmax(0,1fr))}}',
'@media(max-width:860px){.lm-directory .lm-row{grid-template-columns:minmax(0,1fr);gap:15px}.lm-directory{scroll-margin-top:260px}}',
'@media(max-width:590px){.lm-options{gap:9px}.lm-directory .lm-stock{display:flex;flex-direction:column;position:relative;align-items:stretch;gap:6px;padding:8px}.lm-directory .lm-stock img{aspect-ratio:1.5}.lm-stock>span:last-child{display:none}.lm-prices th:first-child{max-width:105px;white-space:normal}.lm-info{height:100%;grid-template-rows:auto 1fr auto}.lm-info b{font-size:12px}.lm-info span{font-size:11px}.lm-directory .lm-head h2{font-size:29px}}'
].join('\n');
