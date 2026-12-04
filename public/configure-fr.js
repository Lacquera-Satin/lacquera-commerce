(()=>{
'use strict';
if(new URLSearchParams(location.search).get('lang')!=='fr')return;
document.documentElement.lang='fr';
const words={
'Card configuration':'Configuration de votre carte','Configure your business card.':'Configurez votre carte de visite.','Select paper, print and finishing. Review the estimate,':'Choisissez le papier, l’impression et les finitions. Consultez le prix,','then send your configuration to the studio.':'puis envoyez votre configuration au studio.',
'Illustrative material preview':'Aperçu indicatif du matériau','Your details.':'Vos coordonnées.','Your contact details':'Vos coordonnées','View reverse ↻':'Voir le verso ↻','View front ↻':'Voir le recto ↻','Move to inspect the surface':'Déplacez pour observer la surface','Illustrative material preview. Your artwork and final print colours are confirmed separately.':'Aperçu indicatif. Votre création et les couleurs finales seront confirmées séparément.',
'Selected specification':'Votre sélection','Cards per design':'Cartes par création','Price breakdown':'Détail du prix','USD · tax and shipping excluded.':'USD · taxes et livraison non comprises.','Final artwork and production suitability are reviewed before order confirmation.':'La création et la faisabilité sont vérifiées avant confirmation.','How pricing works ↗':'Comprendre nos tarifs ↗','Reset selections ↺':'Réinitialiser ↺',
'Material and size':'Matériau et format','Choose the paper and size.':'Choisissez le papier et le format.','Material family':'Type de matériau','Cotton Cardstock':'Papier coton','Uncoated fine paper':'Papier non couché','Coated & laminated':'Papier couché et pelliculé','PVC cards':'Cartes PVC','Metal cards':'Cartes métal','Stock & thickness':'Papier et épaisseur','Compare all materials ↗':'Comparer les matériaux ↗','Paper texture / surface':'Texture / surface','Colour preference':'Couleur souhaitée','Available shade and finish are confirmed with your quotation.':'La teinte et la finition sont confirmées dans votre devis.',
'Finished size':'Format fini','Standard':'Standard','Square':'Carré','Custom':'Sur mesure','Your dimensions':'Vos dimensions','Width / mm':'Largeur / mm','Height / mm':'Hauteur / mm','Corners':'Coins','Square corners':'Coins carrés','Rounded corners':'Coins arrondis',
'Print and finishes':'Impression et finitions','Select print and finishes.':'Choisissez l’impression et les finitions.','Front · printing':'Impression · recto','Reverse · printing':'Impression · verso','Additional finishes':'Finitions supplémentaires','Hot foil':'Dorure à chaud','Blind deboss':'Débossage à sec','Emboss':'Gaufrage','Painted edges':'Tranches colorées','Duplexing':'Contrecollage','Custom shape':'Forme personnalisée','Cold foil':'Dorure à froid','Raised spot UV':'Vernis sélectif en relief','Flat spot UV':'Vernis sélectif plat','Domed detail':'Dôme en résine','Laser cutting':'Découpe laser','NFC chip':'Puce NFC','Laser engraving':'Gravure laser','Etching':'Gravure chimique','Print on metal':'Impression sur métal','Screen colour':'Couleur sérigraphiée','Ink coating':'Couche d’encre','Laser numbering':'Numérotation laser','Printed numbering':'Numérotation imprimée',
'Foil direction':'Couleur de dorure','Warm gold':'Or chaud','Silver':'Argent','Rose gold':'Or rose','Matte gold':'Or mat','Other / to discuss':'Autre / à discuter','Edge colour':'Couleur des tranches','Navy blue':'Bleu marine','Black':'Noir','Red':'Rouge','Gold tone':'Ton doré','Custom colour':'Couleur personnalisée','Finish placement':'Emplacement de la finition','Front':'Recto','Reverse':'Verso','Both sides':'Les deux faces','For different finishes on each side, describe the arrangement in your notes.':'Pour des finitions différentes sur chaque face, précisez-les dans vos notes.',
'Project details':'Détails du projet','Add your project details.':'Ajoutez les détails de votre projet.','Request type':'Type de demande','Business card quotation':'Devis de cartes de visite','Cards + design assistance':'Cartes et aide à la création','Material sample request':'Demande d’échantillons','Another quantity':'Autre quantité','Number of designs':'Nombre de créations','Your quantity':'Votre quantité','Your sample references':'Vos références d’échantillons','Add or change references ↗':'Ajouter ou modifier les références ↗','Artwork status':'Votre création','Print-ready artwork':'Fichier prêt à imprimer','Designed online (free)':'Création en ligne (gratuite)','I am exploring materials first':'Je découvre d’abord les matériaux','Your name':'Votre nom','Email / optional':'E-mail / facultatif','Brand / company':'Marque / entreprise','Delivery country / region':'Pays / région de livraison','Required by / optional':'Date souhaitée / facultatif','Artwork or reference link / optional':'Lien vers la création / facultatif','Add a share link, or attach your artwork when sending your email or WhatsApp message.':'Ajoutez un lien ou joignez votre création à votre e-mail ou message WhatsApp.','Project notes':'Notes du projet',
'Review your request':'Votre demande','Review your specification.':'Vérifiez votre sélection.','Check your preferences, then send them directly to the studio. Pricing, stock and timing will be confirmed in your quotation.':'Vérifiez vos choix puis envoyez-les au studio. Le prix, la disponibilité et les délais seront confirmés dans votre devis.','Quotation status':'État du devis','Final quote confirmed by the studio.':'Devis final confirmé par le studio.','No payment is taken here.':'Aucun paiement ici.','Submit to the studio':'Envoyer au studio','Send with WhatsApp':'Envoyer par WhatsApp','Open email draft':'Ouvrir un brouillon d’e-mail','Copy brief':'Copier le descriptif','Download brief':'Télécharger le descriptif','How your information is handled ↗':'Utilisation de vos informations ↗',
'Paper':'Papier','Print & finishes':'Impression et finitions','More options & project details':'Autres options et détails','Ask the studio':'Contacter le studio','Add to cart':'Ajouter au panier','Price to confirm':'Prix à confirmer','PRICE TO CONFIRM':'PRIX À CONFIRMER','YOUR CONFIGURED PRICE':'PRIX DE VOTRE CONFIGURATION','Let’s confirm':'À confirmer','Known items only · this is not the full quotation':'Éléments connus uniquement · ce n’est pas le devis complet','Your selected details will be reviewed by the studio.':'Le studio examinera votre sélection.','Have artwork? Share a link or send it to the studio later. Online design is free.':'Vous avez une création ? Partagez un lien ou envoyez-la plus tard. La création en ligne est gratuite.','Open the free online designer ↗':'Ouvrir l’outil de création gratuit ↗','Upload artwork (currently unavailable)':'Importer une création (actuellement indisponible)','Remove file':'Retirer le fichier','Your file has not been uploaded. Remove it and share a link or send it to the studio later.':'Votre fichier n’a pas été importé. Retirez-le et partagez un lien ou envoyez-le plus tard au studio.','Added to cart.':'Ajouté au panier.','View cart ↗':'Voir le panier ↗','This selection needs a quotation. Ask the studio for the full price.':'Cette sélection nécessite un devis. Demandez le prix complet au studio.'
};
Object.assign(words,{'Printing':'Impression','Add a finish':'Ajouter une finition',
'Required':'Obligatoire','Optional':'Facultatif','Quantity':'Quantité','Your design':'Votre création',
'Paper details & materials':'Détails du papier et matériaux','Artwork details':'Détails de la création',
'Upload artwork':'Importer une création','Foil, impression, edges and more':'Dorure, relief, tranches et plus',
'Ink & coverage guidance':'Conseils sur les encres et les aplats','On the design':'Sur le visuel','On the whole card':'Sur toute la carte'});
Object.assign(words,{
'Explore more':'À découvrir','More to print':'D’autres idées à imprimer',
'Discover other printed pieces for your project.':'Découvrez d’autres imprimés pour votre projet.','Explore product →':'Découvrir le produit →',
'Cards & postcards':'Cartes et cartes postales','Stickers & labels':'Autocollants et étiquettes','Flyers & brochures':'Dépliants et brochures',
'Card sleeves, envelopes & invitations':'Étuis pour cartes, enveloppes et invitations',
'Invitation Cards':'Cartes d’invitation','Logo Stickers':'Autocollants avec logo','Flyers':'Dépliants','Card Sleeves':'Étuis pour cartes',
'Weddings, birthdays, corporate events, launches and save-the-dates.':'Mariages, anniversaires, événements professionnels, lancements et annonces.',
'Packaging seals, bags, boxes, coffee cups and giveaways.':'Fermetures d’emballages, sacs, boîtes, gobelets et cadeaux promotionnels.',
'Events, promotions, handouts, price lists and leaflets.':'Événements, promotions, documents à distribuer et listes de prix.',
'Business cards, product cards, membership cards and presentation pieces.':'Cartes de visite, fiches produit, cartes de membre et supports de présentation.'
});
Object.assign(words,{
'Explore printing and finishing':'Découvrez les techniques et finitions',
'Compare techniques. Availability depends on your chosen material and artwork; some examples use other stocks.':'Comparez les techniques. Leur disponibilité dépend du matériau et de la création ; certains exemples utilisent d’autres papiers.',
'Letterpress':'Impression typographique','Hot foil':'Dorure à chaud','Blind deboss':'Débossage à sec','Emboss':'Gaufrage',
'Painted edges':'Tranches colorées','Duplexing':'Contrecollage','Die cutting':'Découpe à la forme','Raised spot UV':'Vernis sélectif en relief',
'Ink and impression on paper.':'Encre et impression sur papier.','Metallic detail applied with heat and pressure.':'Détail métallisé appliqué à chaud sous pression.',
'A recessed impression without ink.':'Une impression en creux sans encre.','A raised detail on the surface.':'Un détail en relief sur la surface.',
'Colour along the edge of a card.':'De la couleur sur la tranche de la carte.','Two layers joined together.':'Deux couches assemblées.',
'An outline shaped for the design.':'Un contour adapté à la création.','A raised gloss detail on compatible stock.':'Un détail brillant en relief sur un support compatible.',
'Explore →':'Découvrir →','Prepare your design':'Préparez votre création',
'Choose how to prepare and share your artwork.':'Choisissez comment préparer et transmettre votre création.',
'Design online':'Créer en ligne','Choose an existing business-card design or start blank.':'Choisissez un modèle de carte de visite ou partez d’une page vierge.',
'Add your artwork to the configuration above.':'Ajoutez votre création dans la configuration ci-dessus.',
'Artwork guide':'Guide de création','Prepare your file before printing.':'Préparez votre fichier avant l’impression.',
'Ask the studio':'Contacter le studio','Discuss your project with our team.':'Discutez de votre projet avec notre équipe.',
'Browse templates →':'Voir les modèles →','Colour band':'Bande colorée',
'Online designer templates use the standard business-card size.':'Les modèles de l’outil en ligne utilisent le format standard de carte de visite.',
'The online designer uses 0.125 in bleed per side; the guides below use 3 mm per side.':'L’outil en ligne utilise un fond perdu de 0,125 pouce par côté ; les gabarits ci-dessous utilisent 3 mm par côté.',
'Size and artwork guides':'Formats et gabarits de création',
'For these business-card sizes, the guides allow 3 mm bleed and 3 mm safety inside the trim on each side. The square guide is 65 mm; confirm exact dimensions with the studio.':'Pour ces formats de cartes, les gabarits prévoient 3 mm de fond perdu et 3 mm de marge de sécurité par côté. Le gabarit carré mesure 65 mm ; confirmez les dimensions exactes avec le studio.',
'Download the guide':'Télécharger le gabarit','Extend backgrounds to the outer edge, keep important content inside the safe area, and remove guides before exporting artwork.':'Étendez les fonds jusqu’au bord extérieur, gardez les éléments importants dans la zone de sécurité et retirez les repères avant l’export.',
'Download SVG guide':'Télécharger le gabarit SVG','Download PNG guide · 300 dpi':'Télécharger le gabarit PNG · 300 ppp',
'Questions about your cards':'Questions sur vos cartes','Find more information in our artwork guide or ask the studio.':'Consultez notre guide de création ou contactez le studio.',
'How should I prepare my artwork?':'Comment préparer ma création ?','Review the artwork guide and use the size guide that matches your card.':'Consultez le guide de création et utilisez le gabarit correspondant à votre carte.',
'Are all finishes available on every paper?':'Toutes les finitions sont-elles disponibles sur chaque papier ?','Availability depends on the selected material and your artwork.':'La disponibilité dépend du matériau choisi et de votre création.',
'What if my selection needs a quotation?':'Que faire si ma sélection nécessite un devis ?','Ask the studio to confirm the full price before ordering.':'Demandez au studio de confirmer le prix total avant de commander.',
'Are shipping and tax included in the configured price?':'La livraison et les taxes sont-elles comprises dans le prix configuré ?','Shipping and applicable tax are shown separately at checkout.':'La livraison et les taxes applicables sont indiquées séparément au paiement.'
});
Object.assign(words,{
'Helpful guides':'Guides pratiques','Read practical information for your project.':'Découvrez des informations utiles pour votre projet.',
'Preparing print-ready artwork →':'Préparer un fichier prêt à imprimer →','Business card thickness →':'Épaisseur des cartes de visite →',
'Letterpress business cards →':'Cartes de visite typographiques →','Foil colours →':'Couleurs de dorure →',
'Support for your project':'Un accompagnement pour votre projet','Choose the help that fits your project.':'Choisissez l’accompagnement adapté à votre projet.',
'Explore samples':'Découvrir les échantillons','See the available sample options.':'Découvrez les options d’échantillons disponibles.',
'Design assistance':'Aide à la création','Discuss your design needs with the studio.':'Discutez de vos besoins de création avec le studio.',
'Larger orders':'Commandes en plus grande quantité','Ask the studio about larger quantities.':'Contactez le studio pour les grandes quantités.',
'Time-sensitive projects':'Projets urgents','Discuss your required date with the studio.':'Discutez de la date souhaitée avec le studio.'
});
Object.assign(words,{
'A metallic accent':'Un accent métallique','An uninked impression':'Une impression sans encre','A raised detail':'Un détail en relief','Colour in the profile':'Couleur sur la tranche','Two surfaces, joined':'Deux surfaces assemblées','A different silhouette':'Une silhouette différente','Metallic detail, in colour':'Un détail métallique coloré','Gloss with dimension':'Un brillant en relief','A selective gloss':'Un brillant sélectif','A clear dimensional accent':'Un accent transparent en relief','A fine cut outline':'Un contour finement découpé','A digital connection':'Une connexion numérique','A precise surface mark':'Une marque précise en surface','A recessed metal detail':'Un détail creusé dans le métal','Colour on a rigid surface':'De la couleur sur une surface rigide','A deliberate colour layer':'Une couche de couleur choisie','An overall colour direction':'Une teinte générale','Each card, identified':'Une identification pour chaque carte','Variable identifiers':'Identifiants variables',
'No ink':'Sans encre','1 spot colour':'1 couleur Pantone','2 spot colours':'2 couleurs Pantone','3 spot colours':'3 couleurs Pantone','No printed colour':'Sans couleur imprimée','Full-colour printing':'Impression quadrichromie','Screen colour':'Couleur sérigraphiée',
'Submit to the studio to save your brief and chat here, or open WhatsApp / email to send it through your preferred app.':'Envoyez votre descriptif au studio ici, ou utilisez WhatsApp ou votre messagerie.','Your file has not been uploaded. Remove it and share a link or send it later.':'Votre fichier n’a pas été importé. Retirez-le et partagez un lien ou envoyez-le plus tard.','Could not save your cart. Please check browser storage and try again.':'Impossible d’enregistrer votre panier. Vérifiez le stockage du navigateur et réessayez.','Artwork links must start with https://.':'Les liens vers les créations doivent commencer par https://.'
});
Object.assign(words,{
'White / shade to confirm':'Blanc / teinte à confirmer','Matte':'Mat','Gloss':'Brillant','Sparkle':'Scintillant','Soft Touch':'Toucher doux',
'Configured price (USD)':'Prix configuré (USD)','Known items subtotal (USD)':'Sous-total des éléments connus (USD)','Pending confirmation':'À confirmer','Pending':'À confirmer',
'Printed colours and artwork coverage are confirmed with your quotation.':'Les couleurs et la couverture sont confirmées dans votre devis.',
'Choose up to three spot colours per side. White ink and large solid areas need an artwork review.':'Choisissez jusqu’à trois couleurs par face. L’encre blanche et les grands aplats nécessitent une vérification.',
'Full-colour printing on both sides is included in this PVC direction.':'L’impression quadrichromie recto verso est comprise pour ce PVC.',
'Options shown suit this material direction. Final combinations are confirmed after artwork review.':'Les options proposées conviennent à ce matériau. La combinaison finale sera confirmée après vérification.',
'Studio design assistance: price and scope pending confirmation.':'Aide à la création par le studio : prix et prestation à confirmer.',
'This size or quantity needs a custom quotation.':'Ce format ou cette quantité nécessite un devis.',
'Custom dimensions and any size-dependent finishing: price pending confirmation.':'Dimensions et finitions sur mesure : prix à confirmer.',
'Artwork direction and any additional design scope are confirmed by the studio.':'La création et toute prestation supplémentaire seront confirmées par le studio.',
'Cotton stock and spot-colour printing: price pending confirmation.':'Papier coton et impression en tons directs : prix à confirmer.',
'Metal surface, printing and production specification: price pending confirmation.':'Surface métallique, impression et fabrication : prix à confirmer.',
'NFC stock and chip specification: price pending confirmation.':'Matériau et puce NFC : prix à confirmer.',
'Choose a valid quantity and number of designs.':'Choisissez une quantité et un nombre de créations valides.',
'Sending your brief…':'Envoi de votre demande…',
'Your request is saved. The studio can reply in the chat on this browser.':'Votre demande est enregistrée. Le studio pourra vous répondre dans la conversation sur ce navigateur.'
});
function translated(value){
 if(words[value])return words[value];
 let guide=value.match(/^(Bleed|Trim|Safe area): (.+)$/);if(guide)return `${{Bleed:'Fond perdu',Trim:'Format fini','Safe area':'Zone de sécurité'}[guide[1]]} : ${guide[2]}`;
 guide=value.match(/^(Standard|Square) · (.+)$/);if(guide)return `${guide[1]==='Square'?'Carré':'Standard'} · ${guide[2]}`;
 let m=value.match(/^USD · ([\d,]+) cards total$/);if(m)return `USD · ${m[1]} cartes au total`;
 m=value.match(/^([\d,]+) cards × ([\d,]+) designs? = ([\d,]+) cards total\.$/);if(m)return `${m[1]} cartes × ${m[2]} création(s) = ${m[3]} cartes au total.`;
 m=value.match(/^([\d,]+) cards × ([\d,]+) designs? · stock & full-colour print$/);if(m)return `${m[1]} cartes × ${m[2]} création(s) · papier et impression quadrichromie`;
 m=value.match(/^(\d+) design\(s\)$/);if(m)return `${m[1]} création(s)`;
 m=value.match(/^This stock starts at (\d+) cards per design\. Ask the studio about smaller runs\.$/);if(m)return `Ce papier commence à ${m[1]} cartes par création. Contactez le studio pour un tirage plus petit.`;
 return value.replace(/White \/ shade to confirm/g,'Blanc / teinte à confirmer').replace(/Full-colour printing/g,'Impression quadrichromie').replace(/No printed colour/g,'Sans couleur imprimée').replace(/\bMatte\b/g,'Mat').replace(/\bGloss\b/g,'Brillant').replace(/ · Paper shade and availability confirmed in your quote\./,' · Teinte et disponibilité confirmées dans votre devis.');
}
function translate(root){
 for(const option of root.querySelectorAll?.('option:not([value])')||[])option.value=option.textContent;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
 while((n=walker.nextNode())){const value=n.nodeValue.trim(),result=translated(value);if(value&&result!==value)n.nodeValue=n.nodeValue.replace(value,result);}
}
const root=document.querySelector('main');translate(root);
const observer=new MutationObserver(records=>{for(const r of records){if(r.type==='characterData'){const n=r.target,v=n.nodeValue.trim(),result=translated(v);if(v&&result!==v)n.nodeValue=n.nodeValue.replace(v,result);}else for(const n of r.addedNodes)if(n.nodeType===Node.ELEMENT_NODE)translate(n);else if(n.nodeType===Node.TEXT_NODE){const v=n.nodeValue.trim(),result=translated(v);if(v&&result!==v)n.nodeValue=n.nodeValue.replace(v,result);}}});
observer.observe(root,{childList:true,subtree:true,characterData:true});
const bar=document.querySelector('.cfg-mobile-bar');if(bar){translate(bar);observer.observe(bar,{childList:true,subtree:true,characterData:true});}
})();
