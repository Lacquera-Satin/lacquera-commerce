"""Build the isolated cotton content/photography study for owner review."""
from pathlib import Path
import html
import json
import re

root = Path(__file__).resolve().parent.parent
public = root / 'public'
source = (public / 'materials/cotton/index.html').read_text()
header = re.search(r'<header\b.*?</header>', source, re.S).group()
footer = re.search(r'<footer\b.*?</footer>', source, re.S).group()
head = re.search(r'<head>(.*?)</head>', source, re.S).group(1)
head = re.sub(r'<title>.*?</title>', '<title>Cotton letterpress · Content study — Lacquera</title>', head)
head = re.sub(r'<meta name="description"[^>]+>', '', head)
head += '<meta name="robots" content="noindex,nofollow"><link rel="stylesheet" href="/studies/cotton-review.css?v=1">'

def t(en, zh, tag='p', cls='', extra=''):
    return f'<{tag} class="{cls}" data-en="{html.escape(en, quote=True)}" data-zh="{html.escape(zh, quote=True)}" {extra}>{html.escape(en)}</{tag}>'

def picture(src, alt, caption, zh, cls=''):
    return f'<figure class="{cls}"><img src="{src}" alt="{html.escape(alt)}" loading="lazy" width="1536" height="1024">{t(caption,zh,"figcaption")}</figure>'

papers = [p for p in json.loads((root/'catalog.json').read_text())['papers'] if p['family']=='cotton']
papers.sort(key=lambda p: p['weight'])
paperbuttons = ''.join(t(f'{p["name"]} · {p["weight"]}',f'{p["name"]} · {p["weight"]}', 'button','stock-tab', f'type="button" role="tab" id="stock-{p["id"]}" aria-controls="stock-panel" aria-selected="{str(p["id"]=="m530").lower()}" data-stock="{p["id"]}"') for p in papers)

faqs = [
 ('Why does adding a colour change the price?', '为什么多印一种颜色，价格会变化？', 'Each additional colour means another ink mix and a separate printing pass. We quote the combination of colours, sides, paper and finishes in your specification.', '每增加一种颜色，都需要对应的调墨和单独的一遍印刷。报价会结合颜色数量、印刷面数、纸张和后加工一起确认。'),
 ('Can the impression be deeper?', '压印可以做得更深吗？', 'The impression needs to suit the paper and artwork. More pressure can affect fine detail and the reverse of the sheet. Share the effect you want; we can discuss the stock and whether a physical sample is useful.', '压印深浅需要结合纸张和图案调节。压力过大会影响细节，也可能在背面留下痕迹。你可以告诉我们想要的效果，再一起确认纸张与是否需要实物样品。'),
 ('Can I print both sides?', '可以双面印刷吗？', 'Yes, subject to the chosen paper and design. With deep impressions on two sides, paper thickness and the position of the artwork need particular attention. We review the combination before quoting.', '可以，但需要结合纸张和设计确认。双面都需要明显压痕时，纸张厚度与正反面图案的位置尤其重要，我们会先检查这些组合再报价。'),
 ('Which designs suit letterpress?', '什么设计更适合活版印刷？', 'Clear typography, logos, line work and considered areas of spot colour are useful starting points. Photographs, complex gradients and very large solid areas need a different discussion. Send the artwork so we can recommend a suitable process.', '清晰的文字、标志、线条，以及经过安排的专色块，都是比较好的起点。照片、复杂渐变和大面积实底，需要另外评估合适的制作方式。可以先把设计发给我们看。'),
 ('Will the colour match my screen?', '成品颜色会和屏幕上一样吗？', 'Screens emit light; ink is viewed on paper. Paper tone, texture and lighting all affect the result. Share your colour reference. Paper and finished samples can help you understand the material and finish in person.', '屏幕通过发光显示颜色，油墨则依附在纸张上。纸色、纹理和观看光线都会影响观感。你可以提供颜色参考；已有纸张与成品样品，可以帮助你了解材质和工艺在实物上的效果。'),
 ('Can I combine painted edges or foil?', '可以搭配刷边、烫金等工艺吗？', 'Many combinations are available, but compatibility depends on the stock.  is not offered with painted edges or full-bleed ink in the current range. We confirm the complete combination with your quotation.', '可以搭配多种工艺，但要看所选纸张是否适合。按照目前的产品资料， 不提供刷边与满版实底印刷。完整组合会在报价时再次确认。')
]
faqhtml=''.join('<details><summary>'+t(a,b,'span')+'<span aria-hidden="true">+</span></summary>'+t(c,d)+'</details>' for a,b,c,d in faqs)

cases = [
 ('gold-crest','Gold, seen from two distances.','远看整体，近看金色细节。','gold-crest-pair','gold-crest-closeup','The paired view shows the layout. The close view reveals the reflective crest and the surface around it.','成对照片展示整体版式，近景展示金色标记的反光与周围纸面。'),
 ('copper-edge','Colour at the edge.','侧边，也能成为细节。','copper-edge-columns','copper-edge-overlap','Two views of the same copper-coloured edges: tall stacks show the side profile; overlapping stacks show the finished card.','同一款铜色侧边的两种视角：竖向堆叠看侧边，交错摆放看成品。'),
 ('teal-mark','A mark on a textured surface.','在有纹理的纸上，留下标记。','teal-type','teal-mark-closeup','Move from the two card faces to a closer view of the small mark and visible paper texture.','从名片正反面，再看到小标记与纸面纹理的近景。')
]
casehtml=''
for idx,(cid,title,zh,a,b,desc,desczh) in enumerate(cases):
    casehtml += f'''<article class="archive-case" data-case="{cid}"><figure><img id="case-image-{idx}" src="/library/{a}.jpg" alt="{html.escape(title)} Photographed work from the supplied archive." loading="lazy" width="1600" height="1066"></figure><div class="case-topline">{t('PHOTOGRAPHED WORK','实拍作品','span','eyeline')}<div class="case-views" role="group" aria-label="Choose a case view"><button type="button" data-case-image="/library/{a}.jpg" aria-pressed="true" aria-controls="case-image-{idx}">{t('Overall','整体','span')}</button><button type="button" data-case-image="/library/{b}.jpg" aria-pressed="false" aria-controls="case-image-{idx}">{t('Detail','细节','span')}</button></div></div>{t(title,zh,'h3')}{t(desc,desczh)}<a class="study-link" href="/cases/{cid}/">{t('See the photographs','查看这组实拍','span')}<span aria-hidden="true">↗</span></a></article>'''

main = f'''
<main id="main" class="cotton-study">
 <div class="review-strip"><span>LACQUERA / PRODUCT STUDY 01</span>{t('Content & image draft for review','产品文案与图片样稿 · 供确认','span')}<div class="review-languages" role="group" aria-label="Review language"><button type="button" data-language="en" aria-pressed="true">EN</button><button type="button" data-language="zh" aria-pressed="false">中文校稿</button></div></div>
 <section class="study-hero study-wrap">
  <div class="study-hero-copy">{t('COTTON LETTERPRESS BUSINESS CARDS','棉纸 · 活版名片','p','eyeline')}<h1>{t('Colour,','把颜色，','span')}{t('pressed into cotton.','一色一色印进棉纸。','span')}</h1>{t('Ink mixed by hand. Each colour printed in a separate pass. Cotton paper brings the impression into view — and makes it something you can feel.','手工调配油墨，每种颜色单独印制。棉纸承接油墨与压力，让设计留下可以看见、也可以触摸的印痕。','p','study-lede')}
  <div class="study-actions"><a class="study-button" href="/configure/?material=cotton">{t('Build your cotton card','配置棉纸名片','span')}<span aria-hidden="true">↗</span></a><a class="study-link" href="/samples/">{t('Start with a sample','先看看实物样品','span')}<span aria-hidden="true">↗</span></a></div>
  <dl class="hero-facts"><div>{t('PRINTING','印刷方式','dt')}{t('Spot-colour letterpress','专色活版印刷','dd')}</div><div>{t('PAPER RANGE','纸张范围','dt')}<dd>300–700 gsm</dd></div><div>{t('YOUR DESIGN','你的设计','dt')}{t('Custom artwork & finishes','按设计搭配工艺','dd')}</div></dl></div>
  <div class="study-gallery"><figure id="study-hero-photo" class="has-lens"><img id="study-main-image" src="/studies/cotton/hero.webp" width="1536" height="1024" alt="Illustrative ivory cotton business cards with navy letterpress on a navy surface" fetchpriority="high"><span class="study-lens" aria-hidden="true"></span></figure><div class="gallery-caption">{t('AI material study · hover to inspect','AI 材质示意 · 移动鼠标查看细节','span','eyeline', 'id="hero-caption"')}</div><div class="study-thumbs" role="group" aria-label="Choose a material view"><button type="button" data-hero="hero" aria-pressed="true"><img src="/studies/cotton/hero.webp" alt="">{t('The whole card','整体效果','span')}</button><button type="button" data-hero="impression" aria-pressed="false"><img src="/studies/cotton/impression.webp" alt="">{t('Paper & impression','纸纹与印痕','span')}</button><button type="button" data-hero="archive" aria-pressed="false"><img src="/library/quiet-relief.jpg" alt="">{t('From the archive','实拍参考','span')}</button></div></div>
 </section>
 <section class="study-intro study-wrap">{t('WHAT MAKES IT DIFFERENT','它的不同，从制作方式开始','p','eyeline')}<div>{t('The work starts before the first card.','第一张名片印出来之前，调试已经开始。','h2')}{t('With letterpress, colour is prepared for the job and printed one colour at a time. Position, ink and pressure need to work together. That setup is part of the finished card: clean type, deliberate colour and an impression suited to the paper.','活版印刷需要为订单调配油墨，并逐色印刷。位置、上墨与压力需要相互配合。这些调试最终体现在成品上：清晰的文字、经过控制的颜色，以及适合纸张的印痕。')}</div></section>
 <section class="craft-spread study-wrap">
  {picture('/studies/cotton/ink.webp','AI-generated illustration of navy printing ink being mixed with a spatula.','AI process illustration / hand-mixed ink','AI 工艺示意 / 手工调墨','craft-photo')}
  <div class="craft-copy">{t('01 / MIX & PRINT','01 / 手工调墨，逐色印刷','p','eyeline')}{t('A colour needs its own preparation.','每一种颜色，都要单独准备。','h2')}{t('We mix and adjust the ink by hand. Each colour in the artwork is printed separately, so a two-colour design involves two printing passes.','我们手工调配、调试颜色。设计中的每一种颜色都单独印制，两色设计就需要分两遍完成印刷。')}{t('Share the colour reference you want to work towards. Paper and finished samples help you compare the surface and impression.','你可以提供希望参考的颜色；纸张与成品样品能帮助你了解纸感和工艺效果。')}<a class="study-link" href="/samples/">{t('Explore samples','了解样品','span')}<span aria-hidden="true">↗</span></a></div>
 </section>
 <section class="pass-section"><div class="study-wrap pass-grid"><div>{t('02 / ONE COLOUR AT A TIME','02 / 一色一印','p','eyeline')}{t('Two colours. Two printing passes.','两种颜色，两次印刷。','h2')}{t('The navy type and the warm-coloured rule in this example are printed separately. Each pass needs its own setup and alignment. Tap the steps to see how the design builds.','示意中的蓝色文字与暖色线条分别印制。每一遍印刷都需要相应的调试与套准。点击下面的步骤，看看设计怎样逐步完成。')}
  <div class="pass-controls" role="group" aria-label="Printing pass"><button type="button" data-pass="0" aria-pressed="false">{t('Paper','纸张','span')}</button><button type="button" data-pass="1" aria-pressed="false">{t('First colour','第一色','span')}</button><button type="button" data-pass="2" aria-pressed="true">{t('Second colour','第二色','span')}</button></div></div>
  <div class="pass-visual" data-current-pass="2"><div class="pass-card"><span class="pass-navy">Lacquera</span><span class="pass-ochre"></span><span class="pass-card-note">PAPER & IMPRESSION</span></div>{t('Process illustration · two-colour result','工艺示意 · 两色叠加后的效果','p','eyeline','id="pass-note" aria-live="polite"')}</div></div></section>
 <section class="impression-spread study-wrap"><div class="impression-copy">{t('03 / THE IMPRESSION','03 / 油墨与压力留下的细节','p','eyeline')}{t('The paper is part of the image.','纸张，也是设计的一部分。','h2')}{t('Cotton paper compresses under printing pressure. The inked design can sit gently below the surface, with light catching the edge of the impression.','棉纸在印刷压力下发生轻微压缩。着墨的图案可以微微低于纸面，侧光掠过时，印痕边缘就会显现出来。')}{t('The right depth depends on the paper and the artwork. A stronger impression is a choice to discuss, especially when both sides are printed.','合适的压印深度取决于纸张与图案。需要更明显的印痕时，可以提前沟通，双面印刷尤其需要一起考虑。')}<div class="material-points">{t('Soft, uncoated surface','柔软、无涂层的纸面','span')}{t('A visible cut edge','可以看见的纸张厚度','span')}{t('A tactile impression','可以触摸的印刷细节','span')}</div></div>{picture('/studies/cotton/impression.webp','Illustrative close view of a navy mark pressed into ivory cotton paper.','AI material illustration / texture and impression','AI 材质示意 / 纸纹与压印','impression-photo')}</section>
 <section class="paper-section study-wrap" id="paper-range"><div class="section-heading"><div>{t('THE COTTON RANGE','先选适合设计的棉纸','p','eyeline')}{t('Weight is only one part of the choice.','克重之外，还有纸色与工艺。','h2')}</div>{t('Compare the current cotton stocks, then choose a finish that suits the artwork. The final specification is confirmed with your quotation.','对比目前的棉纸，再按设计选择适合的工艺。完整规格会在报价时确认。')}</div>
 <div class="stock-tabs" role="tablist" aria-label="Cotton paper stocks">{paperbuttons}</div><div class="stock-panel" id="stock-panel" role="tabpanel" aria-labelledby="stock-m530"><div><span class="eyeline">COTTON / <span id="stock-weight">530 gsm</span></span><h3 id="stock-name"></h3>{t('Paper colour','纸张颜色','p','stock-label')}<div id="stock-tones" class="stock-tones"></div></div><div class="stock-specs"><div>{t('Approx. thickness','参考厚度','span')}<strong id="stock-thickness">0.85 mm</strong></div><div>{t('Painted edges','刷边','span')}<strong id="stock-edge"></strong></div><div>{t('Planning note','选择提示','span')}<p id="stock-note"></p></div></div><a class="study-button" id="stock-cta" href="/configure/?material=cotton&paper=m530">{t('Configure this stock','用这款纸开始配置','span')}<span aria-hidden="true">↗</span></a></div>
 <div class="paper-footnote">{t('Gsm describes paper weight; it does not measure thickness on its own. Compare the named stock as well as the number.','gsm 表示单位面积的纸张重量，不能单独代表厚度。选择时请结合具体纸种一起比较。')}</div></section>
 <section class="archive-section"><div class="study-wrap"><div class="section-heading"><div>{t('FROM THE PHOTO ARCHIVE','回到真实成品','p','eyeline')}{t('A whole design. A closer look.','先看整体，再看细节。','h2')}</div>{t('See the complete card, then the details that change with the light. Switch views to explore the surface, the edge and the printed form.','先看成品全貌，再看光线下的反光、纸面与侧边。切换视角，找到你想要的细节。')}</div><div class="archive-grid">{casehtml}</div></div></section>
 <section class="cost-section study-wrap"><div>{t('UNDERSTANDING THE QUOTATION','让客户理解报价','p','eyeline')}{t('More colours mean more press work.','多一种颜色，就多一份印刷准备。','h2')}</div><div>{t('Each colour adds ink preparation, setup and a separate printing pass. The price also depends on the paper, quantity, printed sides and any finishing. A clear specification lets us quote the actual job.','每一种颜色都涉及调墨、调试和单独的一遍印刷。纸张、数量、印刷面数与后加工，也会共同影响价格。明确这些选择后，我们才能按实际制作内容报价。')}{t('A one-colour design can be beautifully complete. Add another colour where it gives the design something useful.','一色设计也可以很完整。第二种颜色，应该加在真正能帮助设计表达的位置。')}</div></section>
 <section class="faq-section study-wrap"><div>{t('BEFORE YOU CHOOSE','选之前，先了解这些','p','eyeline')}{t('A few practical questions.','几个实际问题。','h2')}</div><div>{faqhtml}</div></section>
 <section class="study-next"><div class="study-wrap"><div>{t('SEE IT. FEEL IT. THEN CHOOSE.','看过、摸过，再做决定。','p','eyeline')}{t('Let’s find the right impression.','为你的设计，找到合适的纸与印。','h2')}{t('Bring your artwork or a starting idea. We can help turn it into a clear paper, colour and finish specification.','带着完成的设计，或一个初步想法来聊。我们会帮你把纸张、颜色与工艺，整理成可以制作的明确方案。')}</div><div class="study-actions"><a class="study-button" href="/configure/?material=cotton">{t('Build a quote request','整理我的询价配置','span')}<span aria-hidden="true">↗</span></a><a class="study-link" href="/samples/">{t('Choose physical samples','选择实物样品','span')}<span aria-hidden="true">↗</span></a></div></div></section>
</main>'''

paperjson = json.dumps(papers,ensure_ascii=False).replace('<','\\u003c')
page = f'<!doctype html><html lang="en"><head>{head}</head><body class="interior-page cotton-review-page"><a class="skip-link" href="#main">Skip to content</a>{header}{main}{footer}<script id="cotton-stock-data" type="application/json">{paperjson}</script><script src="/catalog.js?v=13" defer></script><script src="/library-data.js?v=13" defer></script><script src="/interiors.js?v=13" defer></script><script src="/studio-chat.js?v=13" defer></script><script src="/commerce.js?v=13" defer></script><script src="/studies/cotton-review.js?v=1" defer></script></body></html>'
out=public/'preview/cotton-letterpress/index.html'
out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(page)
print(f'Built {out.relative_to(root)}: bilingual content draft, 3 AI illustrations, 3 photographed case groups.')
