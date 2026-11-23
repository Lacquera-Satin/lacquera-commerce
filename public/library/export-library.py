from pathlib import Path
import json, subprocess, concurrent.futures, re, collections
root=Path('/Users/m4/Documents/Codex/2026-10-08/h-e/work')
out=root/'expanded-photo-library'
manifest={kind:dict(line.split('\t',1) for line in (root/'photo-index'/f'{kind}-manifest.tsv').read_text().splitlines()) for kind in ('classic','xhs')}
# Selection based on visual review of all eight existing contact sheets, with detailed review of representative originals.
# Categories describe visible effects, not unverified fibre composition or stock product names.
rows=[
('classic',0,'quiet-relief','Quiet relief','impression',['blind relief','ivory','texture'],'A close view of pale cards with a recessed letterform and a softly textured surface.'),
('classic',2,'gold-monogram','Gold monogram','foil',['gold','white','monogram'],'White cards with a reflective gold monogram and fine gold text.'),
('classic',4,'charcoal-contrast','Charcoal contrast','colour',['charcoal','dark stock','gloss contrast'],'A charcoal card pair with dark glossy lettering against a matte-looking surface.'),
('classic',9,'red-and-gold','Red and gold','foil',['gold','red','pattern'],'Deep red cards with a detailed reflective gold emblem and lettering.'),
('classic',16,'botanical-relief','Botanical relief','impression',['blind relief','white','botanical'],'A white card pair with a large tone-on-tone botanical relief across the front.'),
('classic',17,'citron-fibre','Citron fibre','texture',['yellow','visible fibres','minimal'],'Yellow-green cards with visible flecks and fibres and a restrained dark inscription.'),
('classic',20,'orange-letterform','Orange letterform','print',['orange ink','white','minimal'],'Minimal white cards with a small orange wordmark and black contact typography.'),
('classic',21,'editorial-type','Editorial type','print',['black ink','white','typography'],'White business cards with large black editorial typography and fine contact text.'),
('classic',23,'gold-serif','Gold serif','foil',['gold','white','typography'],'A white card pair with large reflective gold serif lettering.'),
('classic',26,'iridescent-wordmark','Iridescent wordmark','foil',['iridescent','white','holographic look'],'A light card pair with a wordmark reflecting several metallic colours.'),
('classic',27,'mountain-ink','Mountain ink','texture',['white','texture','black ink'],'Textured pale cards with a black mountain illustration and vertical typography.'),
('classic',32,'peach-surface','Peach surface','texture',['peach','texture','warm tone'],'Peach-coloured cards with a visible irregular surface and fine pale lettering.'),
('classic',35,'arched-red','Arched red','shape',['arched edge','red','gold'],'Red cards with a curved upper edge and gold-coloured lettering.'),
('classic',36,'geometric-relief','Geometric relief','impression',['blind relief','pattern','white'],'A pale card with a repeating geometric relief border and black central text.'),
('classic',41,'floral-outline','Floral outline','foil',['rose gold','white','botanical'],'White cards with reflective floral linework and matching fine lettering.'),
('classic',43,'mountain-contour','Mountain contour','impression',['blind relief','colour ink','white'],'Pale cards combining a coloured mountain silhouette with a tone-on-tone mountain contour.'),
('classic',44,'white-on-white','White on white','impression',['blind relief','white','minimal'],'A light card pair using large white-on-white lettering and small dark details.'),
('classic',49,'warm-ivory','Warm ivory','texture',['ivory','warm tone','minimal'],'Warm ivory cards photographed together with small dark typography.'),
('classic',58,'silver-on-charcoal','Silver on charcoal','foil',['silver','charcoal','dark stock'],'Dark textured cards with metallic silver lettering and subtle tone-on-tone type.'),
('classic',65,'blush-pair','Blush pair','colour',['pink','white','minimal'],'A blush pink and white card pair against a soft pink background.'),
('classic',73,'navy-linework','Navy linework','impression',['navy','blind relief','dark stock'],'Navy cards with large tone-on-tone curved linework and pale contact text.'),
('classic',75,'red-circle-stack','Red circle stack','edges',['thick appearance','white','red ink'],'Two substantial card stacks, one showing large red circles on a white face.'),
('classic',77,'pill-shaped-cards','Pill-shaped cards','shape',['pill shape','white','gold'],'Two elongated rounded cards with a gold outline illustration and black contact text.'),
('classic',80,'sage-impression','Sage impression','colour',['sage','white','blind relief'],'A sage green card with a large subtle monogram beside its white companion card.'),
('classic',81,'grey-impression','Grey impression','texture',['grey','texture','dark ink'],'Grey textured cards with a dark floral mark and indented-looking fine text.'),
('classic',83,'orange-charcoal','Orange and charcoal','colour',['orange','charcoal','white ink'],'An orange and charcoal card pairing with pale lettering on both faces.'),
('classic',87,'soft-grey-corners','Soft grey corners','shape',['rounded corners','grey','ivory'],'Grey and ivory cards with softly rounded corners and restrained linework.'),
('classic',91,'red-edge-dark','Red edge on dark','edges',['red edge','charcoal','thick appearance'],'Dark card stacks with vivid red edges and light lettering on the faces.'),
('classic',93,'gold-edge-white','Gold edge on white','edges',['gold edge','white','rounded corners'],'White cards and a stack with reflective gold-coloured edges.'),
('classic',98,'navy-silver-line','Navy and silver','foil',['navy','silver','illustration'],'Deep blue cards with fine pale metallic-looking linework and lettering.'),
('classic',101,'blue-edge-white','Blue edge on white','edges',['blue edge','white','rounded corners'],'A white card stack with blue edges, blue typography and rounded corners.'),
('classic',103,'silver-edge-stack','Silver edge stack','edges',['silver edge','white','stack'],'Two pale card stacks showing bright reflective silver-coloured edges.'),
('classic',106,'rounded-black','Rounded black','shape',['rounded corners','black','gold'],'Black cards with strongly rounded upper corners and gold-coloured text.'),
('classic',112,'gold-field','Gold field','foil',['gold','white','large metallic area'],'A close view of a white card with a broad metallic gold area and a large reverse-out mark.'),
('classic',118,'playful-silhouette','Playful silhouette','shape',['custom silhouette','yellow','illustration'],'Bright yellow cards cut into playful animal-like silhouettes.'),
('classic',120,'pink-oval','Pink oval','shape',['oval','pink','pattern'],'A pale pink oval card with a dotted border and small central lettering.'),
('classic',131,'architectural-relief','Architectural relief','impression',['blind relief','white','rounded corners'],'White rounded cards with a large geometric tone-on-tone relief on one face.'),
('classic',159,'oval-type-study','Oval type study','shape',['oval','colour ink','typography'],'White oval cards with multicoloured display typography and pink lettering.'),
('classic',161,'forest-gold-edge','Forest gold edge','edges',['gold edge','green','pattern'],'Illustrated forest-green cards with reflective gold frames and gold-coloured edges.'),
('classic',181,'landscape-colour','Landscape in colour','print',['colour illustration','white','landscape'],'White cards with a layered landscape illustration in warm and green colours.'),
('xhs',1,'blue-white-pair','Blue and white','colour',['navy','white','texture'],'A navy and white business-card pair with a fine outlined emblem.'),
('xhs',7,'natural-green-pair','Natural and green','texture',['natural tone','green','visible fibres'],'Natural-coloured cards with green geometric artwork photographed with a green companion card.'),
('xhs',24,'copper-edge-columns','Copper edge columns','edges',['copper edge','white','stack'],'Two white card stacks photographed as tall columns with reflective copper-coloured edges.'),
('xhs',30,'black-calligraphy','Black calligraphy','colour',['black','tone-on-tone','vertical'],'A vertical black card with dark calligraphic marks and small pale lettering.'),
('xhs',43,'white-gold-stack','White and gold stack','foil',['white','gold','stack'],'White card stacks with a gold geometric mark and delicate gold details.'),
('xhs',45,'blue-print-stack','Blue print stack','print',['blue','white','stack'],'A blue-and-white card design shown as two substantial stacks.'),
('xhs',54,'ivory-sleeve','Ivory sleeve','shape',['sleeve','ivory','stationery'],'An ivory stationery sleeve with a small dark mark, photographed on white fabric.'),
('xhs',91,'lime-orange-study','Lime and orange','colour',['lime','orange','illustration'],'Lime and orange cards with bold black illustrated faces arranged on a teal background.'),
('xhs',120,'grace-rounded-pair','Rounded contrast','shape',['rounded corners','black','white'],'A black and white rounded card pair with a reflective gold name on the dark face.'),
('xhs',84,'teal-type','Teal type','colour',['teal','texture','gold'],'A teal card pair combining a small outlined round mark with gold-coloured contact text.')
]
assert len(rows)==50
records=[]
for kind,index,id,title,category,tags,description in rows:
    records.append(dict(id=id,title=title,category=category,tags=tags,filename=id+'.jpg',sourcePath=manifest[kind][str(index)],description=description,sourceCollection=kind,sourceIndex=index))
def export(record):
    target=out/record['filename']
    subprocess.run(['sips','--resampleHeightWidthMax','1600','-s','format','jpeg','-s','formatOptions','82',record['sourcePath'],'--out',str(target)],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
    meta=subprocess.check_output(['sips','-g','pixelWidth','-g','pixelHeight',str(target)],text=True)
    record['width']=int(re.search(r'pixelWidth:\s+(\d+)',meta).group(1))
    record['height']=int(re.search(r'pixelHeight:\s+(\d+)',meta).group(1))
    record['bytes']=target.stat().st_size
    assert max(record['width'],record['height'])<=1600
    return record
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    records=list(pool.map(export,records))
(out/'library.json').write_text(json.dumps(records,ensure_ascii=False,indent=2))
print(json.dumps({'count':len(records),'bytes':sum(r['bytes'] for r in records),'categories':dict(collections.Counter(r['category'] for r in records)),'maxImageBytes':max(r['bytes'] for r in records)},ensure_ascii=False))
