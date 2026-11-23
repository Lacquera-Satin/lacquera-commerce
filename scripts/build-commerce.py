from pathlib import Path
import html,json,re,runpy
root=Path(__file__).resolve().parents[1];public=root/'public';e=html.escape
# Rebuild the established experience before adding the commercial shell.
b=runpy.run_path(str(root/'scripts/build-expansion.py'))
write,intro,link,img,photoCard,libraryDialog,tray=[b[x] for x in ['write','intro','link','img','photoCard','libraryDialog','tray']]
data=b['data'];photos=b['photos'];photoMap=b['photoMap'];collections=b['collections']
prices=json.loads((root/'retail-prices.json').read_text())
casegroups=[g for g in json.loads((root/'case-studies.json').read_text()) if g['kind']=='same-design-views']
nav=[
 ('cards','Business cards',[
  ('BY MATERIAL',[('Cotton letterpress','/materials/cotton/'),('Uncoated fine paper','/materials/uncoated/'),('Coated & laminated','/materials/laminated/'),('PVC cards','/materials/pvc/'),('Metal cards','/materials/metal/')]),
  ('BY DETAIL',[('Foil stamping','/business-cards/foil/'),('Blind impressions','/business-cards/blind-deboss/'),('Painted edges','/business-cards/painted-edge/'),('Layered cards','/business-cards/duplex/'),('All business cards','/business-cards/')]),
  ('START HERE',[('Build & price your card','/configure/'),('Compare prices','/pricing/'),('Find your paper','/paper-finder/'),('Request samples','/samples/')])], 'forest-gold-edge','A small card. A lasting impression.','/business-cards/'),
 ('print','Other print',[
  ('CARDS & STATIONERY',[('Postcards','/print/postcards/'),('Invitations','/print/invitations/'),('Thank-you cards','/print/thank-you-cards/'),('Paper sleeves','/print/paper-sleeves/')]),
  ('LABELS & MARKETING',[('Stickers & labels','/print/stickers/'),('Flyers','/print/flyers/'),('Folded brochures','/print/brochures/'),('Explore all print','/print/')]),
  ('PLAN A COLLECTION',[('Matching brand materials','/design/'),('Artwork preparation','/guide/'),('Custom print enquiry','/contact/')])], 'paper-sleeve-pair','An identity, beyond the card.','/print/'),
 ('materials','Paper & craft',[
  ('THE MATERIAL LIBRARY',[(f['name'],'/materials/'+f['id']+'/') for f in data['families']]),
  ('THE FINISHING TOUCH',[('Foil & light','/craft/#foil'),('Deboss & emboss','/craft/#deboss'),('Colour at the edge','/craft/#edge'),('Shapes & cuts','/craft/#diecut'),('All finishes','/craft/')]),
  ('MAKE A CHOICE',[('Interactive paper finder','/paper-finder/'),('Material & price comparison','/pricing/'),('Physical sample requests','/samples/')])], 'quiet-relief','Begin with the way it feels.','/materials/'),
 ('inspiration','Work & samples',[
  ('LOOK CLOSER',[('Featured cases','/cases/'),('All 98 photographs','/work/'),('Foil & reflective details','/samples/dark-metallic-gallery/'),('Colour & graphic identity','/samples/expressive-colour-gallery/')]),
  ('FEEL THE DIFFERENCE',[('All sample collections','/samples/'),('Shapes & textures','/samples/shapes-and-textures-gallery/'),('Paper sleeves','/samples/paper-sleeves/'),('Your sample request','/configure/?request=samples')]),
  ('STUDIO NOTES',[('Choosing your first card','/journal/first-card/'),('A guide to finishing','/journal/finishing/'),('Print-ready checklist','/guide/')])], 'spectrum-letter-detail','Different angles. New possibilities.','/cases/'),
 ('studio','Studio & help',[
  ('LACQUERA',[('Our studio','/studio/'),('How it works','/process/'),('Design assistance','/design/'),('Contact us','/contact/')]),
  ('BEFORE YOU ORDER',[('Artwork & FAQs','/guide/'),('Delivery & ordering','/delivery/'),('Prices & quotations','/pricing/'),('Ordering terms','/terms/')]),
  ('LET’S TALK',[('Start your configuration','/configure/'),('Send a project enquiry','/contact/'),('Privacy','/privacy/')])], 'editorial-type','Thoughtful print starts with a conversation.','/contact/')]
def navlinks(items):return ''.join(f'<a href="{url}">{label}<span aria-hidden="true">↗</span></a>' for label,url in items)
def header(home=False):
 s='<a class="skip-link" href="#'+('top' if home else 'main')+'">Skip to content</a><header class="inner-header commerce-header'+(' site-header home-header' if home else '')+'"><a class="inner-brand" href="/" aria-label="Lacquera 漆域 home"><img src="/icons/'+('crane-light' if home else 'crane-blue')+'.svg" alt=""><span>Lacquera</span><span>漆域</span></a><nav class="desktop-nav" aria-label="Main navigation">'
 for id,label,cols,pic,caption,url in nav:
  s+=f'<div class="nav-group"><button class="nav-trigger" aria-expanded="false" aria-controls="mega-{id}">{label}<span aria-hidden="true">⌄</span></button><section id="mega-{id}" class="mega-panel" aria-label="{label}" hidden><div class="mega-inner">'
  for title,items in cols:s+='<div class="mega-column"><span class="kicker">'+title+'</span>'+navlinks(items)+'</div>'
  s+=f'<a class="mega-feature" href="{url}"><img src="/library/{photoMap[pic]["thumbnail"]}" alt="{e(photoMap[pic]["description"])}"><span>{caption} ↗</span></a></div><div class="mega-bottom"><span>SELECT THE DETAILS. MAKE THEM YOURS.</span><a href="/configure/">Create your card ↗</a><a href="/samples/">Start with a sample ↗</a></div></section></div>'
 s+='</nav><div class="header-actions"><a class="header-quote" href="/configure/">Build & price <span>↗</span></a><button type="button" class="menu-toggle" aria-expanded="false" aria-controls="site-menu">Menu <span>＋</span></button></div></header><nav id="site-menu" class="site-menu commerce-mobile" aria-label="All pages" hidden>'
 for id,label,cols,*_ in nav:s+='<details><summary>'+label+'<span>＋</span></summary>'+''.join('<div><span class="kicker">'+t+'</span>'+navlinks(items)+'</div>' for t,items in cols)+'</details>'
 return s+'<a class="solid-link" href="/configure/">Build & price your card ↗</a></nav>'
def social():
 names={'instagram':'Instagram · @lacquera_01','facebook':'Facebook · Tin Sa','xiaohongshu':'小红书 · Lacquera 漆域','x':'X · @Satin_wg','telegram':'Telegram · @Satinoo1'}
 return '<div class="social-icons">'+''.join(f'<a href="{e(url)}" data-social="{id}" target="_blank" rel="noopener noreferrer" aria-label="{names[id]}" title="{names[id]}"><span class="social-glyph" style="--icon:url(/icons/{id}.svg)" aria-hidden="true"></span></a>' for id,url in data['socials'].items())+'<a href="https://wa.me/8615729216219" data-social="whatsapp" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp"><span class="social-glyph" style="--icon:url(/icons/whatsapp.svg)" aria-hidden="true"></span></a></div>'
def footer(home=False):
 cols=[('BUSINESS CARDS',nav[0][2][0][1]),('EXPLORE PRINT',[('Postcards & invitations','/print/postcards/'),('Stickers & labels','/print/stickers/'),('Flyers & brochures','/print/flyers/'),('Paper sleeves','/print/paper-sleeves/'),('All printed pieces','/print/')]),('FIND YOUR DIRECTION',[('Materials & finishes','/materials/'),('Featured cases','/cases/'),('Sample collections','/samples/'),('Paper finder','/paper-finder/'),('Prices & configuration','/pricing/')]),('THE STUDIO',[('About Lacquera','/studio/'),('Design assistance','/design/'),('How it works','/process/'),('Artwork & FAQs','/guide/'),('Delivery & ordering','/delivery/')])]
 return '<footer class="inner-footer commerce-footer"><div class="footer-top"><div><span class="kicker">PAPER. CRAFT. POSSIBILITY.</span><h2>Something worth<br><em>holding on to.</em></h2>'+link('/configure/','Create your next impression','light-button')+'</div><div class="footer-origami"><button class="crane-play" aria-label="Let the paper crane fly"><img src="/icons/crane-light.svg" alt=""></button><span>A LITTLE PAPER. A LITTLE POSSIBILITY.</span></div></div><div class="commerce-footer-columns">'+''.join('<section><h3>'+title+'</h3>'+navlinks(items)+'</section>' for title,items in cols)+'</div><div class="footer-contact"><div><span class="kicker">A PROJECT IN MIND?</span><a href="mailto:lacqueras@gmail.com">lacqueras@gmail.com ↗</a><button data-open-chat>Talk to the studio ↗</button></div><div><span class="kicker">FOLLOW THE DETAILS</span>'+social()+'<p>Material studies, print details and work from the studio.</p></div></div><div class="footer-wordmark" aria-hidden="true">Lacquera<span>漆域</span></div><div class="footer-small"><span>© Lacquera · Paper & impression</span><a href="/privacy/">Privacy</a><a href="/terms/">Ordering terms</a><a href="/contact/">Contact</a><a href="/admin/">Studio login</a>'+('<button type="button" id="replay-intro">Replay the opening ↗</button>' if home else '')+'</div></footer>'
# Publicly approved prior project experience; not an endorsement claim.
brandData=json.loads((root/'brand-experience.json').read_text())
def brandwall():
 return '<section class="brand-experience wrap" aria-labelledby="brand-experience-title"><div class="brand-experience-intro"><div><span class="kicker">EXPERIENCE / ACROSS IDENTITIES</span><h2 id="brand-experience-title">A considered touch.<br><em>A familiar name.</em></h2></div><div><h3>'+e(brandData['heading'])+'</h3><p>'+e(brandData['scope'])+'</p></div></div><ul class="brand-experience-grid">'+''.join('<li><img src="'+e(x['image'])+'" alt="'+e(x['name'])+'" loading="lazy" decoding="async"></li>' for x in brandData['brands'])+'</ul></section>'
# Eight photographed designs, each shown from more than one angle.
caseDescriptions={
 'spectrum-lettering':('Colour, caught in the light.','Reflective lettering changes character as the card turns. Compare the wider composition with the close view of its oversized letterforms.','Keep the surrounding space quiet so a reflective detail can lead.'),
 'gold-crest':('A mark, given room.','A pale surface, fine lettering and a reflective crest. These two views bring the overall layout and the small details together.','A small emblem can create a focal point without filling the surface.'),
 'dark-map':('Pattern meets restraint.','Dark patterned faces sit alongside quieter pale faces. The arrangement shows how repetition can build a visual identity.','Let one face carry expression and the other carry information.'),
 'blue-white-emblem':('A fine balance.','A blue and white pairing with a detailed outlined emblem. Look from the overall composition to the light face and its fine lines.','Contrast can come from colour, scale and the amount of space around a mark.'),
 'copper-edge':('A third surface.','Copper-coloured edges catch the light in upright stacks and overlapping arrangements. The edge becomes part of the design.','Consider how the cards look in a stack as well as one at a time.'),
 'teal-mark':('Quiet, with character.','Teal colour, a small round mark and a visible surface texture. A closer view reveals the interplay between the mark and the paper.','Choose a focused colour palette and let the surface add another layer.'),
 'rounded-contrast':('Soft corners. Strong contrast.','Dark and light faces are brought together by rounded corners. A second view brings the overlapping edges into focus.','Repeat a corner treatment across the collection for a consistent feel.'),
 'illustrated-colour':('Make room for expression.','Lime and orange bring energy to an illustrated identity. The close view follows the black linework and typography on orange.','Use a clear hierarchy so a playful design remains easy to read.')}
def casecard(g):
 ids=g['existingPhotos']+g['newPhotos'];title,desc,tip=caseDescriptions[g['id']]
 return f'<article class="case-card"><a href="/cases/{g["id"]}/"><div>{img(ids[0])}<span>EXPLORE THE DETAILS ↗</span></div><small>PRINT STUDY / {len(ids)} VIEWS</small><h2>{title}</h2></a><p>{desc}</p></article>'
write('cases','Print cases',intro('THE DETAILS / IN CONTEXT','One design.<br><em>Another perspective.</em>','Eight photographed print studies. Explore the composition, turn to the detail, and save what speaks to you.')+'<section class="case-grid wrap">'+''.join(casecard(g) for g in casegroups)+'</section><div class="wrap commerce-endnote">'+link('/work/','Explore all 98 photographs')+'</div>','work')
for n,g in enumerate(casegroups):
 ids=g['existingPhotos']+g['newPhotos'];title,desc,tip=caseDescriptions[g['id']];nextg=casegroups[(n+1)%len(casegroups)]
 body=f'<div class="breadcrumbs wrap"><a href="/cases/">Print cases</a><span>/</span>{g["title"]}</div>'+intro('PRINT STUDY / '+str(n+1).zfill(2),title,desc)
 body+='<section class="case-viewer wrap"><div class="case-stage">'+''.join(f'<img data-case-image="{i}" src="/library/{photoMap[id]["filename"]}" alt="{e(photoMap[id]["description"])}"'+(' hidden' if i else '')+'>' for i,id in enumerate(ids))+'</div><div class="case-switcher" role="group" aria-label="Choose a view">'+''.join(f'<button data-case-view="{i}" aria-pressed="{str(i==0).lower()}"><img src="/library/{photoMap[id]["thumbnail"]}" alt=""><span>0{i+1} / '+('The composition' if i==0 else 'A closer look')+'</span></button>' for i,id in enumerate(ids))+'</div></section><section class="case-notes wrap"><div><span class="kicker">A DETAIL TO CONSIDER</span><h2>Let the material<br><em>do some talking.</em></h2></div><div><p>'+tip+'</p><p class="small-note">Photographed examples are visual references. We will confirm the paper, process and artwork requirements for your own design.</p>'+''.join(f'<button class="outline-link" data-sample="{id}" aria-pressed="false">Save view {i+1} ＋</button>' for i,id in enumerate(ids))+link('/configure/','Create your own direction','solid-link')+'</div></section><section class="two-paths wrap"><div><h2>Feel it first.</h2><p>Save the details you like and request a physical sample selection.</p>'+link('/samples/','Explore sample collections')+'</div><div><h2>Keep looking.</h2><p>'+nextg['title']+'</p>'+link('/cases/'+nextg['id']+'/','Next print study')+'</div></section>'+tray()
 write('cases/'+g['id'],g['title'],body,'work')
# Product extensions use actual material specifications; other-print samples are not invented.
products=[
 ('postcards','Postcards','A message worth keeping.','Cards for a launch, a small announcement, or a thoughtful note. Choose a coated or natural surface to suit the design.','cards',['4 × 6, 5 × 7 and 6 × 9 in','A6, A5, 5.5 in square and DL','Coated 300 / 320 / 640 gsm','Uncoated 300 / 350 / 700 gsm','Full-colour printing on both sides','Selected foil, UV and shape options by stock']),
 ('invitations','Invitations','Set the tone.','An introduction to an occasion, made through format, typography and the feeling of paper.','cards',['Flat cards in 7 standard formats','Coated and uncoated stock options','Full-colour printing on both sides','Foil options depend on the chosen stock','Custom cuts are quoted after artwork review','Envelopes and sets can be discussed with the studio']),
 ('thank-you-cards','Thank-you cards','A small gesture, well made.','Give a delivery, a purchase or a personal moment a more considered ending.','cards',['Flat cards in standard and square formats','Uncoated options for a natural surface','Coated options for a smooth presentation','50 or 200 minimum by stock','Full-colour printing on both sides','Match your card to the rest of your identity']),
 ('stickers','Stickers & labels','The finishing touch.','From a small seal to a colourful label. Explore paper, textured stocks and film for the detail that ties your packaging together.','stickers',['20 priced material options across 4 price groups','Round, square, rounded or custom outlines','Full-colour front printing; no white ink','Standard formats from 1 in to 4 × 6 in','50-piece minimum per design','Lamination and sticker sheets quoted separately']),
 ('flyers','Flyers','Make the message travel.','Give a launch, a menu or a collection enough room to tell its story. Explore flat printed pieces in practical formats.','flyers',['7 standard formats from 4 × 6 to 11 × 17 in','Coated paper: 157 / 200 / 300 gsm','Pearl paper 240 gsm and white card 250 gsm','Fine ultra-white stock: specification to confirm','Full-colour printing on both sides','200-piece minimum per design']),
 ('brochures','Folded brochures','A story, unfolding.','Build a sequence through panels, pauses and a deliberate reveal. Start with your content and choose the fold around it.','brochures',['Bi-fold, Z-fold and roll-fold','Gate-fold, four- and five-panel accordion options','Advanced folds: 157 / 200 gsm coated stock','Heavier paper needs scoring before folding','Soft-touch on multiple folds needs review','200-piece minimum; fold and surface pricing to confirm']),
 ('paper-sleeves','Paper sleeves','A thoughtful enclosure.','A quiet frame for your card or a small printed piece. Explore photographed examples, then discuss the fit, opening and finishing.','sleeves',['Custom sizing around your contents','Thumb notches and opening shapes to discuss','Paper colour and thickness by quotation','Plain, printed or finished directions','Artwork and cutting layout reviewed together','Minimum quantity and pricing confirmed per project'])]
for slug,title,headline,desc,kind,specs in products:
 visual=('<div class="print-paper-art art-'+kind+'" aria-label="Illustrative '+title.lower()+' format"><div><img src="/icons/crane-blue.svg" alt=""><span>Lacquera</span><small>PAPER & IMPRESSION</small></div><i></i><b></b><span class="art-caption">FORMAT STUDY · ILLUSTRATION</span></div>') if kind!='sleeves' else img('paper-sleeve-pair','',False)
 body=f'<div class="breadcrumbs wrap"><a href="/print/">Other print</a><span>/</span>{title}</div><section class="print-product wrap"><div class="print-visual">{visual}</div><div><span class="kicker">LACQUERA / {title.upper()}</span><h1>{headline}</h1><p>{desc}</p><ul>'+''.join('<li>'+x+'</li>' for x in specs)+f'</ul><button class="solid-link" data-open-chat data-subject="{title} enquiry">Plan this piece ↗</button></div></section>'
 if kind in ['cards','stickers','flyers']:
  note={'cards':'Uncoated flat cards · full-colour printing included. Coated cards and finishes are quoted separately while surface pricing is confirmed.','stickers':'No lamination · full-colour front printing · one design. On clear, silver or kraft materials, unprinted areas show the underlying material.','flyers':'Uncoated pearl paper or white card · flat format · full-colour printing on both sides. Coated surfaces and folding are quoted separately.'}[kind]
  body+=f'<section class="print-price-builder wrap" data-print-kind="{kind}" data-print-title="{title}"><div><span class="kicker">BUILD A STARTING POINT</span><h2>See the <em>price.</em></h2><p>{note}</p><p class="small-note">Prices in USD, excluding tax and shipping. Custom sizes, finishes and design assistance are confirmed with your quotation.</p></div><div class="print-price-controls"><label>Material<select data-print-material></select></label><label>Format<select data-print-size></select></label><label>Quantity / one design<select data-print-quantity></select></label><div class="print-price-result" aria-live="polite"><small>CONFIGURED BASE PRICE / USD</small><strong data-print-total></strong><span data-print-unit></span></div><button class="solid-link" data-print-enquire>Enquire about this configuration ↗</button></div></section>'
 else:body+='<section class="material-notes wrap"><h2>Made to <em>your brief.</em></h2><div><p>Share the finished size, quantity, artwork and destination. We will confirm the production details and a complete quotation.</p><button class="text-link" data-open-chat data-subject="'+title+' custom quotation">Talk through the specification ↗</button></div></section>'
 if kind=='stickers':body+='<section class="commerce-faq wrap"><h2>Before you <em>stick.</em></h2><details><summary>Choosing the material</summary><p>Paper options include coated paper, kraft and writable stocks. Textured options include cotton-like, linen, woodgrain and laid surfaces. Film options include white PP, clear and matte silver.</p></details><details><summary>White areas and light colours</summary><p>White ink is not printed. On clear or silver film, white areas show the film; on kraft, they show the brown paper. Light colours may appear translucent or darker.</p></details><details><summary>Shapes and cut edges</summary><p>Round designs are priced by their bounding square. Laser-cut edges may show slight browning, especially on light materials. Lamination and sticker-sheet layouts are confirmed separately.</p></details></section>'
 body+='<section class="two-paths wrap"><div><h2>A joined-up identity.</h2><p>Bring your business cards and printed pieces into one material direction.</p>'+link('/design/','Explore design assistance')+'</div><div><h2>Bring a reference.</h2><p>Use photographed work to show the colours, details and surfaces you have in mind.</p>'+link('/work/','Explore the print archive')+'</div></section>'
 write('print/'+slug,title,body)
productcards=''.join(f'<a class="print-category" href="/print/{slug}/"><span class="kicker">0{i+1} / {title.upper()}</span><h2>{headline}</h2><p>{desc}</p><span class="text-link">Explore {title.lower()} ↗</span></a>' for i,(slug,title,headline,desc,*_) in enumerate(products))
write('print','Other printed pieces',intro('AN IDENTITY / IN MANY FORMS','Beyond the<br><em>business card.</em>','Extend your material direction across cards, labels, marketing pieces and thoughtful enclosures. Explore the specifications, then shape a brief with the studio.')+'<section class="print-category-grid wrap">'+productcards+'</section>')
# Price comparison avoids ambiguous starting prices and exposes exact quantities.
rows=''
for p in data['papers']:
 v=prices['variants'][p['id']];table=next(iter(v['tables'].values()),{});qty=v['quantities'][0];amount=table.get(str(qty));name=p['name']+(f' · {p["weight"]} gsm' if p['weight'] else '')
 rows+=f'<tr><td><a href="/materials/{p["family"]}/">{name}</a></td><td>{qty}</td><td>'+('$'+format(amount,'.2f') if amount is not None else 'Pending confirmation')+'</td><td>'+('85.5 × 54 mm · rounded' if p['family']=='pvc' else 'Standard format')+'</td><td>'+link('/configure/?paper='+p['id'],'Configure')+'</td></tr>'
write('pricing','Prices & quotations',intro('MATERIAL / QUANTITY / DETAIL','A clearer way<br><em>to choose.</em>','Compare base prices, then add the details in the card builder. See a breakdown of priced items and any options that still need confirmation.')+'<section class="price-comparison wrap"><div class="price-explainer"><span>USD · TAX & SHIPPING EXCLUDED</span><p>Base prices below are for one design, standard format, full-colour printing on up to two sides and no additional finishes. PVC includes rounded corners. For cotton and metal, we confirm the complete specification and price personally.</p></div><div class="table-scroll"><table><thead><tr><th>Stock</th><th>Cards / design</th><th>Base order price</th><th>Format</th><th>Next step</th></tr></thead><tbody>'+rows+'</tbody></table></div></section><section class="commerce-faq wrap"><h2>Good to <em>know.</em></h2>'+''.join('<details><summary>'+q+'</summary><p>'+a+'</p></details>' for q,a in [('What does the configured price include?','The card builder lists each priced component. Standard printing and surfaces are included where specified. Selected compatible finishes are added at the documented quantity tier.'),('Why do some options say pending confirmation?','Some materials, combinations and custom requests need an individual production review. You can still send the configuration to the studio. A known subtotal is not a complete quotation.'),('Are tax and shipping included?','No. All displayed prices are in USD and exclude tax and shipping. We confirm these for your destination with your quotation.'),('Can I use several designs?','Quantities are per design. The builder multiplies the selected quantity and component prices by the number of designs. Different specifications should be requested separately.'),('Can I place an order immediately?','Submit your configuration to request a quotation. The studio confirms artwork, availability, production suitability, final price and delivery before you approve the order.')])+'</section>')
# A small, useful interaction: a material recommendation based on three choices.
write('paper-finder','Find your paper',intro('A SMALL MATERIAL EXPLORATION','What should your<br><em>card feel like?</em>','Three simple choices to find a starting point. There is no single right answer—just a material direction to explore.')+'''<section class="paper-finder wrap"><form id="paper-finder"><fieldset><legend><span>01</span> The first touch</legend><label><input type="radio" name="feel" value="soft" checked><span>Soft & tactile</span></label><label><input type="radio" name="feel" value="smooth"><span>Smooth & precise</span></label><label><input type="radio" name="feel" value="distinct"><span>Unexpected & distinctive</span></label></fieldset><fieldset><legend><span>02</span> The main detail</legend><label><input type="radio" name="detail" value="impression" checked><span>A quiet impression</span></label><label><input type="radio" name="detail" value="colour"><span>Expressive colour</span></label><label><input type="radio" name="detail" value="light"><span>A flash of light</span></label></fieldset><fieldset><legend><span>03</span> The starting point</legend><label><input type="radio" name="priority" value="feel" checked><span>Material comes first</span></label><label><input type="radio" name="priority" value="price"><span>Compare clear prices</span></label><label><input type="radio" name="priority" value="sample"><span>I need to feel a sample</span></label></fieldset></form><aside id="paper-result" aria-live="polite"><span class="kicker">YOUR STARTING POINT</span><div class="finder-swatch"><img src="/icons/crane-blue.svg" alt=""></div><h2></h2><p></p><a class="solid-link" href="/materials/cotton/">Explore this material ↗</a><a class="text-link" href="/samples/">Feel it first · request samples ↗</a><small>A direction to explore; the final stock and process depend on your artwork.</small></aside></section>''')
articles=[('first-card','Choosing your first card','Start with what matters.', [('Begin with the use','A card for a conversation, a product package or an event may need a different balance of size, quantity and detail. Think about how it will be given and kept.'),('Give the material a job','Cotton offers a tactile direction for impressions. Uncoated paper gives a natural surface. A laminated card introduces a smoother finish; PVC and metal create a different kind of object.'),('Choose one leading detail','A considered first card can begin with one colour, an expressive typeface or a small reflective mark. Give that detail room and keep essential information readable.'),('Compare in your hands','A photograph can suggest colour and texture; a physical sample helps you judge weight and touch. Save references from the archive and request a suitable selection.')]),('finishing','A guide to finishing','A little detail. A different feeling.', [('Foil and reflected light','A reflective mark changes with the angle of light. Consider a logo, a short line of type or a controlled area of pattern. Share the intended placement when requesting a quotation.'),('Impressions and relief','A recessed or raised detail works with the surface of the card. The paper, linework, coverage and reverse-side design need to be considered together.'),('Colour at the edge','The edge is another visible surface, especially in a stack. A thicker stock gives this detail more presence. Painted edges are offered on selected compatible stocks.'),('Prepare the artwork','Keep finishing areas separate from printed artwork, with clear labels for each process. The studio reviews suitability and confirms final production requirements before the job proceeds.')])]
for slug,title,headline,sections in articles:write('journal/'+slug,title,intro('STUDIO NOTES',headline,'A practical starting point for your next printed piece.')+'<section class="journal-body wrap">'+''.join(f'<article><span class="kicker">0{i+1}</span><h2>{t}</h2><p>{d}</p></article>' for i,(t,d) in enumerate(sections))+'</section><div class="wrap commerce-endnote">'+link('/paper-finder/','Find a material direction')+link('/configure/','Create your card')+'</div>')
# Show the paper variants within each uncoated thickness, using the supplied table.
profileSection='<section class="paper-profile-library wrap"><span class="kicker">18 PAPER / WEIGHT COMBINATIONS</span><h2>Find the right <em>surface.</em></h2><p>Compare named paper options within each thickness. Printed colour, pen performance and final availability are reviewed with your sample.</p>'
from urllib.parse import quote
for stock in data['papers']:
 if not stock.get('paperProfiles'):continue
 profileSection+='<h3>'+stock['name']+'</h3><div class="paper-profile-grid">'
 for profile in stock['paperProfiles']:
  texture=profile['texture'];label='Texture to confirm' if texture=='To be confirmed' else texture
  profileSection+='<a href="/configure/?paper='+stock['id']+'&amp;surface='+quote(profile['name'])+'"><span class="paper-chip '+('chip-linen' if texture=='Linen weave' else 'chip-eggshell' if texture=='Eggshell' else 'chip-kraft' if texture=='Kraft' else '')+'"></span><strong>'+profile['name']+'</strong><small>'+str(profile['weight'])+' gsm · '+label+'</small><span class="mini-link">Choose this paper ↗</span></a>'
 profileSection+='</div>'
profileSection+='</section>'
p=public/'materials/uncoated/index.html';s=p.read_text().replace('</main>',profileSection+'</main>');p.write_text(s)
# Display the starting configuration beside each stock, with its exact quantity.
for family in data['families']:
 p=public/'materials'/family['id']/'index.html';s=p.read_text()
 for stock in [x for x in data['papers'] if x['family']==family['id']]:
  v=prices['variants'][stock['id']];q=v['quantities'][0];table=next(iter(v['tables'].values()),{});amount=table.get(str(q))
  price=('$'+format(amount,'.2f')+'<small> / '+str(q)+' cards · standard format<br>Base price in USD · tax &amp; shipping excluded</small>') if amount is not None else 'Price to confirm<small>Send your specification for a quotation.</small>'
  marker='<a class="text-link" href="/configure/?material='+family['id']+'&paper='+stock['id']+'"'
  s=s.replace(marker,'<p class="stock-price">'+price+'</p>'+marker)
 p.write_text(s)
# Inject shell and pricing assets after all generated pages exist.
for p in public.rglob('index.html'):
 if 'admin' in p.parts:continue
 s=p.read_text();home=p==public/'index.html'
 start=s.find('<a class="skip-link"');end=s.find('<main ',start)
 if start>=0 and end>=0:s=s[:start]+header(home)+s[end:]
 start=s.find('<footer class="inner-footer');end=s.find('</footer>',start)
 if start>=0:s=s[:start]+footer(home)+s[end+9:]
 s=re.sub(r'<link rel="apple-touch-icon"[^>]*>','',s)
 s=re.sub(r'<link rel="(?:shortcut )?icon"[^>]*>','',s)
 s=s.replace('</head>','<link rel="icon" type="image/png" sizes="32x32" href="/icons/crane-32.png?v=13"><link rel="icon" type="image/svg+xml" href="/icons/crane-blue.svg?v=13"><link rel="apple-touch-icon" href="/icons/crane-180.png?v=13"></head>')
 s=re.sub(r'<div class="social-links">.*?</div>',''+social(),s,flags=re.S)
 s=s.replace('50 REFERENCES','98 REFERENCES').replace('50 STUDIES','98 STUDIES').replace('Browse 50 print studies','Browse 98 print studies').replace('one of seven studies','one of eleven studies')
 s=s.replace('TBC mm','thickness to confirm').replace('TBC MM','THICKNESS TO CONFIRM')
 if p.parent.name in [c['id'] for c in collections]:
  c=next(c for c in collections if c['id']==p.parent.name);s=s.replace('Add all six references',f'Add all {len(c["photos"])} references')
 if 'commerce.css' not in s:s=s.replace('</head>','<link rel="stylesheet" href="/commerce.css?v=13"></head>')
 # Prices must be available before the existing configurator executes.
 if p.parent.name=='configure':
  panel='''<section id="live-price" class="live-price" aria-label="Configuration pricing"><span class="kicker" data-price-label></span><strong data-price-total></strong><p data-price-caption></p><label class="quick-quantity">Cards per design<select id="price-quantity" aria-label="Quick quantity selection"></select></label><details open><summary>Price breakdown <span>＋</span></summary><div data-price-lines></div></details><small>USD · tax and shipping excluded.<br>Final artwork and production suitability are reviewed before order confirmation.</small><a class="mini-link" href="/pricing/">How pricing works ↗</a></section>'''
  s=s.replace('<button type="button" class="reset-config"',panel+'<button type="button" class="reset-config"')
  s=s.replace('<script src="/configure.js', '<script src="/retail-prices.js?v=13" defer></script><script src="/pricing.js?v=13" defer></script><script src="/configure.js')
  s=s.replace('65 × 65 mm','65.024 × 65.024 mm').replace('Surface preference','Paper texture / surface')
  s=s.replace('Choose the details. We’ll consider the paper,<br>artwork and finish together in your quotation.','Choose the details. See the price breakdown,<br>then send your configuration to the studio.')
 if 'data-print-kind' in s:s=s.replace('</body>','<script src="/print-prices.js?v=13" defer></script></body>')
 if 'commerce.js' not in s:s=s.replace('</body>','<script src="/commerce.js?v=13" defer></script></body>')
 for asset in ['catalog.js','library-data.js','interiors.js','expansion.js','configure.js','studio-chat.js']:s=re.sub(asset.replace('.','\\.')+r'\?v=\d+',asset+'?v=13',s)
 s=re.sub(r'<section class="brand-experience wrap".*?</section>','',s,flags=re.S)
 if home:s=s.replace('<section class="home-commerce-links wrap">',brandwall()+'<section class="home-commerce-links wrap">')
 elif p.parent.name=='studio':s=s.replace('</main>',brandwall()+'</main>')
 s=re.sub(r'/commerce\.css\?v=\d+','/commerce.css?v=14',s)
 # Home: a restrained onward path to new case studies; preserve opening and chapters.
 if home and 'home-commerce-links' not in s:s=s.replace('<section class="home-config-cta">','<section class="home-commerce-links wrap"><div><span class="kicker">A CLOSER LOOK</span><h2>Behind every detail,<br><em>a different direction.</em></h2></div><div>'+link('/cases/','Explore eight print cases')+link('/paper-finder/','Find your paper')+link('/pricing/','Compare materials & prices')+'</div></section><section class="home-config-cta">')
 if home:
  hero=(root/'snippets/paper-theatre.html').read_text().strip()
  carousel=(root/'snippets/editorial-home.html').read_text().strip()
  held=(root/'snippets/held-study.html').read_text().strip()
  story=(root/'snippets/letterpress-story.html').read_text().strip()
  s=re.sub(r'<section class="editorial-carousel".*?</section>','',s,flags=re.S)
  s=re.sub(r'<section class="paper-theatre".*?</section>',hero+'\n'+carousel,s,count=1,flags=re.S)
  s=re.sub(r'<section class="editorial-hero".*?</section>',hero+'\n'+carousel,s,count=1,flags=re.S)
  s=re.sub(r'<section class="held-study".*?</section>','',s,flags=re.S)
  s=re.sub(r'<section class="press-story".*?</section>','',s,flags=re.S)
  s=s.replace('<section class="process-section',held+'<section class="process-section',1)
  s=s.replace('<section class="process-section',story+'<section class="process-section',1)
  s=s.replace('Every impression<br><em>begins with intention.</em>','From a file<br><em>to a finished card.</em>')
  s=s.replace('Share the identity, essential details and feeling your card should leave behind.','Tell us the size, quantity, destination and the work the card needs to do.')
  s=s.replace('Find a paper tone and print finish that serve the design.','Compare real paper and finish samples before deciding what suits the artwork.')
  s=s.replace('Review type, spacing, colour and finishing before production.','Check layout, colour, print layers and any foil or cutting artwork in a digital proof.')
  s=s.replace('Bring the final card to life with care in every surface and edge.','Confirm the final specification, production details and delivery before we make it.')
  s=re.sub(r'<button type="button" id="finish-zoom".*?</button>','',s,count=1,flags=re.S)
  s=s.replace('Choose a finish. Move across the photograph to inspect the surface, then open the full study.','Choose a finish. Move across the photograph to see the ink and paper up close.')
  s=s.replace('Objects.<br><em>With feeling.</em>','Selected<br><em>print work.</em>')
  s=s.replace('A collection of real printed work.<br>Open a piece. Get closer.','Real printed cards, photographed from different angles.')
  s=s.replace('A whole world<br><em>of material.</em>','Start with<br><em>the paper.</em>')
  s=s.replace('Behind every detail,<br><em>a different direction.</em>','Find a finish<br><em>that fits.</em>')
  s=s.replace('From a feeling.<br><em>To your card.</em>','Choose your paper.<br><em>Build your card.</em>')
  s=re.sub(r'<link rel="stylesheet" href="/?editorial\.css\?v=\d+">','',s)
  s=re.sub(r'<link rel="stylesheet" href="/?interiors\.css\?v=\d+">','',s)
  s=s.replace('<link rel="stylesheet" href="experience.css?v=9">','<link rel="stylesheet" href="experience.css?v=9"><link rel="stylesheet" href="/interiors.css?v=12">',1)
  s=s.replace('</head>','<link rel="stylesheet" href="/editorial.css?v=18"></head>')
  s=re.sub(r'<script src="/?(?:paper-engine|editorial|intro-particles|theatre-story|press-story)\.js\?v=\d+" defer></script>','',s)
  s=re.sub(r'<script src="intro-motion\.js\?v=\d+" defer></script>','<script src="/paper-engine.js?v=18" defer></script><script src="/theatre-story.js?v=18" defer></script><script src="/editorial.js?v=18" defer></script><script src="intro-motion.js?v=18" defer></script><script src="/press-story.js?v=18" defer></script>',s)
 if p.parent.name=='process':
  story=(root/'snippets/letterpress-story.html').read_text().strip()
  s=s.replace('<section class="process-roadmap wrap">',story+'<section class="process-roadmap wrap">',1)
  s=s.replace('</head>','<link rel="stylesheet" href="/editorial.css?v=17"></head>')
  s=s.replace('</body>','<script src="/press-story.js?v=17" defer></script></body>')
 if p.parent.name=='work':s=s.replace('<section class="photo-library-grid', '<div class="archive-case-link wrap">'+link('/cases/','Explore featured cases · multiple views of each design')+'</div><section class="photo-library-grid',1)
 p.write_text(s)
print('Commerce pages built:',len(list(public.rglob('index.html'))),'pages;',len(photos),'photos;',len(collections),'collections;',len(casegroups),'cases.')
