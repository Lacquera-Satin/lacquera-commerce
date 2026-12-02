(()=>{
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const french=new URLSearchParams(location.search).get('lang')==='fr',suffix=french?'?lang=fr':'';
const tr=(en,fr)=>french?fr:en;
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const errors={'Please sign in.':'Veuillez vous connecter.','Customer accounts are not available yet.':'Les comptes clients ne sont pas encore disponibles.','Customer accounts are temporarily unavailable. Please try again later.':'Les comptes clients sont temporairement indisponibles. Veuillez réessayer plus tard.','The email or password is incorrect, or the email has not been verified.':'L’adresse ou le mot de passe est incorrect, ou l’adresse n’a pas été vérifiée.','This link is invalid or expired.':'Ce lien est invalide ou expiré.','Too many attempts. Please wait 15 minutes.':'Trop de tentatives. Veuillez patienter 15 minutes.','Please enter a valid email address.':'Veuillez saisir une adresse e-mail valide.','Your account can hold up to 50 references.':'Votre compte peut contenir jusqu’à 50 références.'};
async function api(path,data){const response=await fetch('/api/customer/'+path,{method:data===undefined?'GET':'POST',credentials:'same-origin',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});const result=await response.json();if(!response.ok)throw Error(french?(errors[result.error]||'Impossible de terminer la demande. Veuillez réessayer.'):result.error||'Please try again.');return result;}
async function run(button,status,work){button.disabled=true;status.textContent=tr('Please wait…','Veuillez patienter…');try{await work();}catch(e){status.textContent=e.message||tr('Unable to complete the request.','Impossible de terminer la demande.');}finally{button.disabled=false;}}
const login=$('.account-login'),dashboard=$('.account-dashboard');
let googleAvailable=false,authView='login';
const googleButton=$('[data-google-flow]');
function showGoogle(){if(googleButton)googleButton.hidden=!googleAvailable||(!!login&&!['login','register'].includes(authView));}
if(googleButton){
  if(french)googleButton.lastChild.textContent=login?' Continuer avec Google':' Associer Google';
  api('google/status').then(result=>{googleAvailable=result.enabled===true;if(googleAvailable)googleButton.querySelector('img').src='https://developers.google.com/static/identity/images/g-logo.png';showGoogle();}).catch(error=>console.error('Google sign-in availability check failed',error.message));
  googleButton.addEventListener('click',()=>run(googleButton,login?$('#account-auth-status'):$('#account-google-status'),async()=>{
    const result=await api('google/start',{flow:googleButton.dataset.googleFlow,language:french?'fr':'en'});
    const target=new URL(result.url);if(target.origin!=='https://accounts.google.com')throw Error(tr('Unable to start Google sign-in.','Impossible de démarrer la connexion Google.'));
    location.assign(target.href);
  }));
}
if(french){
  const root=login||dashboard;
  root.lang='fr';
  const words={
    'Your Lacquera account':'Votre compte Lacquera','A space for':'Un espace pour','your projects.':'vos projets.',
    'Cotton paper.':'Papier coton.','Your card starts here.':'Votre carte commence ici.',
    'Sign in to see your linked orders, requests and saved references.':'Connectez-vous pour voir vos commandes, demandes et références enregistrées.',
    'Sign in':'Connexion','Create account':'Créer un compte','Email address':'Adresse e-mail','Password':'Mot de passe',
    'Sign in ↗':'Se connecter ↗','Forgot password?':'Mot de passe oublié ?','We will email a verification link. Set your password after opening it.':'Nous vous enverrons un lien de vérification. Choisissez votre mot de passe après l’avoir ouvert.',
    'Send verification link ↗':'Envoyer le lien de vérification ↗','If the address is eligible, we will send a password reset link.':'Si cette adresse est admissible, nous enverrons un lien de réinitialisation.',
    'Send reset link ↗':'Envoyer le lien de réinitialisation ↗','Back to sign in':'Retour à la connexion',
    'New password':'Nouveau mot de passe','Confirm password':'Confirmer le mot de passe','Use at least 8 characters. Longer passwords are welcome. The link can only be used once.':'Utilisez au moins 8 caractères. Vous pouvez en utiliser davantage. Le lien ne peut être utilisé qu’une seule fois.',
    'Save password ↗':'Enregistrer le mot de passe ↗','← Continue exploring cotton paper':'← Continuer à découvrir le papier coton',
    'Loading your account…':'Chargement de votre compte…','Overview':'Aperçu','Orders':'Commandes','Requests':'Demandes','Saved references':'Références enregistrées','Personal details':'Informations personnelles',
    'Sign out ↗':'Déconnexion ↗','Your studio space':'Votre espace studio','Your projects,':'Vos projets,','in one place.':'au même endroit.',
    'See orders and requests linked to this account and keep your favourite references together.':'Retrouvez les commandes, les demandes et les références liées à votre compte.',
    'Configure a cotton card ↗':'Configurer une carte en coton ↗','Review your linked orders.':'Consultez vos commandes associées.','Keep photographic references for your project.':'Conservez des références photographiques pour votre projet.',
    'Have an earlier order or request?':'Vous avez une commande ou une demande antérieure ?','Link orders and requests made in this browser to this account. Items already linked to another account remain there. Contact the studio if an earlier order or request is missing.':'Associez à ce compte les commandes et demandes faites dans ce navigateur. Les éléments déjà associés à un autre compte y restent. Contactez le studio si une commande ou demande antérieure manque.',
    "Link this browser's items ↗":'Associer les éléments de ce navigateur ↗','Your projects':'Vos projets','Orders.':'Commandes.',
    'Orders placed while signed in, or linked from this browser.':'Commandes passées après connexion ou associées depuis ce navigateur.',
    'Quotes and samples':'Devis et échantillons','Requests.':'Demandes.','Conversations linked to your account. Contact the studio if an earlier request is not shown.':'Conversations associées à votre compte. Contactez le studio si une ancienne demande ne figure pas ici.',
    'Your collection':'Votre collection','Saved references.':'Références enregistrées.','Keep references in your account for use on other devices.':'Conservez vos références dans votre compte pour les retrouver sur d’autres appareils.',
    'Explore photographs ↗':'Explorer les photographies ↗',"Add this browser's selection":'Ajouter la sélection de ce navigateur',
    'Your profile':'Votre profil','Personal details.':'Informations personnelles.','These details are saved to your account.':'Ces informations sont enregistrées dans votre compte.',
    'Name':'Nom','Company':'Entreprise','Country or region':'Pays ou région','(optional)':'(facultatif)','Save details ↗':'Enregistrer ↗',
    'Configure cotton cards':'Configurer des cartes en coton','Start a custom project.':'Commencer un projet sur mesure.','Ready Stock':'Stock disponible','Coming soon.':'Bientôt disponible.','Free sample kit':'Kit d’échantillons gratuit','Explore papers and finishes.':'Découvrir les papiers et les finitions.','Contact the studio':'Contacter le studio','Ask about your project.':'Poser une question sur votre projet.',
  };
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);while(walker.nextNode()){const n=walker.currentNode,v=n.nodeValue.trim();if(words[v])n.nodeValue=n.nodeValue.replace(v,words[v]);}
  $$('.account-main [aria-label]').forEach(e=>{if(e.getAttribute('aria-label')==='Account options')e.setAttribute('aria-label','Options du compte');if(e.getAttribute('aria-label')==='Account navigation'||e.getAttribute('aria-label')==='Your account')e.setAttribute('aria-label','Navigation du compte');});
}
if(login){
  const status=$('#account-auth-status');let purpose='',token='';
  const sliderChecks=new Map();

  for(const flow of ['login','register','forgot']){
    const form=login.querySelector('[data-auth-form="'+flow+'"]'),box=node('section',undefined,'account-puzzle');
    const prompt=tr('Slide the piece into the cutout','Glissez la pièce dans la découpe');
    const head=node('div'),hint=node('span',prompt),refresh=node('button',tr('New image','Autre image'));
    refresh.type='button';hint.setAttribute('aria-live','polite');head.append(hint,refresh);
    const scene=node('div',undefined,'puzzle-scene'),board=node('img'),piece=node('img');
    board.alt=tr('Lacquera stationery with a puzzle cutout','Papeterie Lacquera avec une découpe');piece.alt='';scene.append(board,piece);
    const range=node('input');range.type='range';range.min='0';range.max='416';range.step='1';range.value='0';range.setAttribute('aria-label',prompt);
    const dialog=node('dialog',undefined,'puzzle-dialog'),title=node('h2',tr('Security check','Vérification de sécurité'));
    title.id='puzzle-title-'+flow;dialog.setAttribute('aria-labelledby',title.id);
    const cancel=node('button',tr('Cancel','Annuler'),'account-text-button');cancel.type='button';
    box.append(head,scene,range);dialog.append(title,box,cancel);document.body.append(dialog);
    cancel.onclick=()=>dialog.close();
    let challenge=null,finish=null,generation=0,busy=false;
    async function load(message=prompt){
      const seq=++generation;busy=true;challenge=null;range.disabled=true;range.value='0';piece.style.left='0';box.dataset.ready='false';hint.textContent=message;
      try{
        const next=await api('slider',{flow});if(seq!==generation)return;
        board.src='/account/puzzles/'+next.image+'.webp';piece.src='/account/puzzles/'+next.image+'-piece.webp';piece.style.top=(next.y/180*100)+'%';
        await Promise.all([board.decode(),piece.decode()]);if(seq!==generation)return;
        challenge=next;range.disabled=false;box.dataset.ready='true';
      }catch(e){if(seq===generation){box.dataset.ready='error';hint.textContent=tr('Could not load puzzle. Choose New image.','Impossible de charger le puzzle. Changez d’image.');}}finally{if(seq===generation)busy=false;}
    }
    refresh.onclick=()=>load();
    range.oninput=()=>{piece.style.left=(Number(range.value)/480*100)+'%';};
    async function verify(){
      if(!dialog.open||!challenge||busy||!finish)return;
      busy=true;range.disabled=true;const seq=generation;
      try{
        const result=await api('puzzle-check',{flow,id:challenge.id,x:Number(range.value)});
        if(seq!==generation)return;
        if(!dialog.open)return;
        const resolve=finish;finish=null;dialog.close();resolve(result.token);
      }catch(e){if(seq===generation)await load(tr('Try again with this image','Réessayez avec cette image'));}finally{if(seq===generation)busy=false;}
    }
    range.onpointerup=()=>setTimeout(verify,0);
    range.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();verify();}};
    range.setAttribute('aria-description',tr('Use the arrow keys to position the piece and Enter to check.','Utilisez les flèches puis Entrée.'));
    dialog.onclose=()=>{generation++;challenge=null;busy=false;if(finish){finish(null);finish=null;}form.querySelector('[type=submit]').focus();};
    sliderChecks.set(flow,()=>new Promise(resolve=>{finish=resolve;dialog.showModal();load();}));
  }
  function show(view){authView=view;showGoogle();$$('[data-auth-form]').forEach(form=>form.hidden=form.dataset.authForm!==view);$$('.account-auth-tabs [data-auth-view]').forEach(button=>button.setAttribute('aria-current',String(button.dataset.authView===view)));status.textContent='';}
  function consumeHash(){const match=location.hash.match(/^#(verify|reset)=([a-f0-9]{64})$/);if(!match)return false;purpose=match[1];token=match[2];history.replaceState(null,'',location.pathname+location.search);$('#account-token-intro').textContent=purpose==='verify'?tr('Verify your email by choosing a password.','Vérifiez votre adresse en choisissant un mot de passe.'):tr('Choose a new password for your account.','Choisissez un nouveau mot de passe.');show('password');return true;}
  $$('[data-auth-view]').forEach(button=>button.addEventListener('click',()=>show(button.dataset.authView)));
  if(!consumeHash())show('login');
  const googleResult=new URLSearchParams(location.search).get('google');
  if(googleResult){status.textContent=googleResult==='conflict'?tr('This Google account cannot be linked automatically. Sign in with your existing account and connect Google in Personal details.','Ce compte Google ne peut pas être associé automatiquement. Connectez-vous à votre compte existant et associez Google dans Informations personnelles.'):tr('Google sign-in could not be completed. Please try again.','La connexion Google n’a pas abouti. Veuillez réessayer.');history.replaceState(null,'',location.pathname+suffix+location.hash);}
  addEventListener('hashchange',consumeHash);
  $$('[data-auth-form]').forEach(form=>form.addEventListener('submit',event=>{
    event.preventDefault();if(form.querySelector('[type=submit]').disabled||!form.reportValidity())return;
    const type=form.dataset.authForm,button=form.querySelector('button[type=submit]');
    run(button,status,async()=>{
      if(type==='password'){
        if([...form.elements.password.value].length<8)throw Error(tr('Use at least 8 characters.','Utilisez au moins 8 caractères.'));
        if(form.elements.password.value!==form.elements.confirm.value)throw Error(tr('Passwords do not match.','Les mots de passe ne correspondent pas.'));
        const result=await api(purpose,{token,password:form.elements.password.value});
        form.reset();purpose='';token='';show('login');status.textContent=tr(result.message,'Votre mot de passe est prêt. Vous pouvez vous connecter.');return;
      }
      const data={email:form.elements.email.value,language:french?'fr':'en'};if(type==='login')data.password=form.elements.password.value;
      const verified=await sliderChecks.get(type)();
      if(!verified){status.textContent='';button.disabled=false;button.focus();return;}
      data.sliderId=verified;
      const result=await api(type,data);
      if(type==='login'){location.assign('/account/'+suffix);return;}
      status.textContent=tr(result.message,'Si l’adresse est admissible, un e-mail contenant la prochaine étape a été envoyé.');
    });
  }));
  api('session').then(result=>{if(result.signedIn&&!token)location.replace('/account/'+suffix);}).catch(e=>{
    status.textContent=tr('Customer registration and sign-in are temporarily unavailable. Please contact the studio for help.','L’inscription et la connexion sont temporairement indisponibles. Contactez le studio pour obtenir de l’aide.');
    login.querySelectorAll('form input, form button, [data-auth-view]').forEach(control=>control.disabled=true);
    console.error('Customer account availability check failed',e.message);
  });
}
if(dashboard){
  const status=$('#account-load-status'),workspace=$('.account-workspace'),photosById=new Map((window.LacqueraPhotos||[]).map(photo=>[photo.id,photo]));
  const googleResult=new URLSearchParams(location.search).get('google');
  if(googleResult){$('#account-google-status').textContent=googleResult==='linked'?tr('Google connected.','Compte Google associé.'):tr('Google could not be connected. It may already be linked to another account.','Impossible d’associer Google. Il est peut-être déjà associé à un autre compte.');history.replaceState(null,'',location.pathname+suffix+location.hash);}
  let state;
  const date=value=>new Date(value).toLocaleDateString(french?'fr-FR':undefined,{year:'numeric',month:'short',day:'numeric'});
  const empty=(title,text)=>{const box=node('div',undefined,'account-empty');box.append(node('h2',title),node('p',text));return box;};
  function render(){
    const profile=state.profile;$$('[data-account-name]').forEach(e=>e.textContent=profile.name||tr('Your account','Votre compte'));$$('[data-account-email]').forEach(e=>e.textContent=profile.email);
    for(const key of ['name','company','country'])$('#account-'+key).value=profile[key]||'';
    for(const [selector,count] of [['[data-order-count]',state.counts.orders],['[data-request-count]',state.counts.requests],['[data-reference-count]',state.photos.length]])$$(selector).forEach(e=>e.textContent=String(count));
    const orders=$('#account-orders');orders.replaceChildren();if(!state.orders.length)orders.append(empty(tr('No linked orders yet.','Aucune commande associée pour le moment.'),tr('Orders placed while signed in will appear here. Earlier orders can be linked from this browser.','Les commandes passées après connexion apparaîtront ici. Les commandes antérieures peuvent être associées depuis ce navigateur.')));
    function appendTracking(detail,order){
      if(!order.tracking){
        if(order.status==='cancelled')return;
        const form=node('form'),label=node('label',tr('4PX tracking number','Numéro de suivi 4PX')),input=node('input');
        input.required=true;input.maxLength=50;label.append(input);
        const save=node('button',tr('Add tracking number','Ajouter le numéro de suivi')),message=node('p');
        message.setAttribute('role','status');form.append(label,save,message);detail.append(form);
        form.addEventListener('submit',event=>{event.preventDefault();run(save,message,async()=>{
          await api('order/'+order.order_no+'/tracking',{tracking:input.value});
          const updated=await api('order/'+order.order_no);form.remove();appendTracking(detail,updated.order);
        });});
        return;
      }
      detail.append(node('h3',tr('Shipment tracking','Suivi du colis')),node('p',[order.carrier,order.tracking].filter(Boolean).join(' · ')));
      if(order.tracking_setting==='false'||!/^4px$/i.test((order.carrier||'').trim()))return;
      if(order.tracking.startsWith('DEMO-')){
        detail.append(node('p',tr('Demo shipment · sample events','Envoi de démonstration · étapes simulées')));
        const events=node('ol');
        for(const step of [tr('Shipment information received','Informations reçues'),tr('Parcel collected','Colis pris en charge'),tr('Departed sorting facility','Départ du centre de tri')])events.append(node('li',step));
        detail.append(events);return;
      }
      if(Array.isArray(order.events)){
        const list=node('ol');for(const event of order.events)list.append(node('li',event));
        detail.append(list.childElementCount?list:node('p',tr('No carrier scans yet.','Aucun suivi disponible.')));
      }else if(order.trackingUnavailable)detail.append(node('p',tr('Tracking updates are temporarily unavailable.','Le suivi est temporairement indisponible.')));
      const link=node('a',tr('Track shipment with 4PX','Suivre le colis avec 4PX'));
      link.href='https://track.4px.com/#/result/0/'+encodeURIComponent(order.tracking);
      link.target='_blank';link.rel='noopener noreferrer';detail.append(link);
    }
    for(const order of state.orders){const card=node('article',undefined,'account-record'),button=node('button',tr('View details','Voir les détails'),'account-text-button');button.type='button';card.append(node('h2',order.order_no),node('p',`${date(order.created_at)} · ${order.status.replaceAll('_',' ')}`),node('p',new Intl.NumberFormat(french?'fr-FR':'en-US',{style:'currency',currency:'USD'}).format(Number(order.total))),button);button.addEventListener('click',()=>run(button,$('#account-load-status'),async()=>{const result=await api('order/'+order.order_no),detail=$('#account-order-detail');detail.replaceChildren(node('h2',result.order.order_no));appendTracking(detail,result.order);if(result.order.context)detail.append(node('pre',result.order.context));detail.hidden=false;detail.tabIndex=-1;detail.focus({preventScroll:true});detail.scrollIntoView({block:'start'});}));orders.append(card);}
    if(state.counts.orders>state.orders.length)orders.append(node('p',tr('Showing the 100 most recent orders. Contact the studio for earlier orders.','Les 100 commandes les plus récentes sont affichées. Contactez le studio pour les commandes antérieures.'),'account-hint'));
    const requests=$('#account-requests');requests.replaceChildren();if(!state.requests.length)requests.append(empty(tr('No linked requests yet.','Aucune demande associée pour le moment.'),tr('Messages sent while signed in will appear here. You can also link this browser’s requests from the overview.','Les messages envoyés après connexion apparaîtront ici. Vous pouvez aussi associer les demandes de ce navigateur depuis l’aperçu.')));
    for(const request of state.requests){const card=node('article',undefined,'account-record'),button=node('button',tr('View conversation','Voir la conversation'),'account-text-button');button.type='button';card.append(node('h2',request.subject),node('p',`${date(request.updated_at)} · ${request.status}`),button);button.addEventListener('click',()=>run(button,$('#account-load-status'),async()=>{const result=await api('request/'+request.id),detail=$('#account-request-detail');detail.replaceChildren(node('h2',result.thread.subject));if(result.thread.context)detail.append(node('pre',result.thread.context));for(const message of result.messages){const entry=node('article',undefined,'account-record');entry.append(node('strong',message.sender==='studio'?'Lacquera studio':tr('You','Vous')),node('p',message.body),node('small',date(message.created_at)));detail.append(entry);}detail.hidden=false;detail.scrollIntoView({block:'start'});}));requests.append(card);}
    if(state.counts.requests>state.requests.length)requests.append(node('p',tr('Showing the 100 most recent requests. Contact the studio for earlier requests.','Les 100 demandes les plus récentes sont affichées. Contactez le studio pour les demandes antérieures.'),'account-hint'));
    const grid=$('#account-reference-grid');grid.replaceChildren();const visible=state.photos.map(id=>photosById.get(id)).filter(Boolean);if(!visible.length)grid.append(empty(tr('No saved references yet.','Aucune référence enregistrée pour le moment.'),tr('Add your browser selection or explore the photo archive.','Ajoutez votre sélection ou explorez la galerie.')));
    for(const photo of visible){const card=node('article'),img=node('img'),remove=node('button',tr('Remove','Retirer'),'account-text-button');img.src=photo.src||'/library/'+photo.thumbnail;img.alt=photo.title;remove.type='button';remove.addEventListener('click',()=>run(remove,$('#account-reference-status'),async()=>{await api('photo-remove',{id:photo.id});await refresh();$('#account-reference-status').textContent=tr('Reference removed.','Référence retirée.');}));card.append(img,node('h2',photo.title),remove);grid.append(card);}
  }
  function show(){const key=['overview','orders','requests','references','details'].includes(location.hash.slice(1))?location.hash.slice(1):'overview';$$('[data-account-panel]').forEach(e=>e.hidden=e.dataset.accountPanel!==key);$$('[data-account-tab]').forEach(e=>{if(e.dataset.accountTab===key)e.setAttribute('aria-current','page');else e.removeAttribute('aria-current');});}
  async function refresh(){state=await api('summary');render();show();}
  addEventListener('hashchange',()=>{show();$('[data-account-panel]:not([hidden]) h1')?.focus({preventScroll:true});});
  $('[data-account-signout]').addEventListener('click',event=>run(event.currentTarget,status,async()=>{await api('logout',{});location.assign('/account/login/'+suffix);}));
  $('#account-details-form').addEventListener('submit',event=>{event.preventDefault();const form=event.currentTarget;run(form.querySelector('button'),$('#account-details-status'),async()=>{await api('profile',{name:form.elements.name.value,company:form.elements.company.value,country:form.elements.country.value});await refresh();$('#account-details-status').textContent=tr('Details saved.','Informations enregistrées.');});});
  $('#account-claim').addEventListener('click',event=>run(event.currentTarget,$('#account-claim-status'),async()=>{const result=await api('claim-browser',{});await refresh();$('#account-claim-status').textContent=tr(`Linked ${result.orders} orders and ${result.requests} requests.`,`${result.orders} commandes et ${result.requests} demandes associées.`);}));
  $('#account-import').addEventListener('click',event=>run(event.currentTarget,$('#account-reference-status'),async()=>{let saved;try{saved=JSON.parse(localStorage.getItem('lacquera-samples-v1')||'[]');}catch{throw Error(tr('Unable to read this browser’s selection.','Impossible de lire la sélection de ce navigateur.'));}if(!Array.isArray(saved))throw Error(tr('Unable to read this browser’s selection.','Impossible de lire la sélection de ce navigateur.'));const ids=[...new Set(saved.filter(id=>photosById.has(id)))];if(ids.length>50)throw Error(tr('Your selection exceeds 50 references. Remove some before importing.','Votre sélection dépasse 50 références. Retirez-en avant de l’importer.'));await api('photo-add',{ids});await refresh();$('#account-reference-status').textContent=tr('Browser selection added to your account.','Sélection du navigateur ajoutée à votre compte.');}));
  api('session').then(result=>{if(!result.signedIn){location.replace('/account/login/'+suffix);return;}return refresh().then(()=>{status.textContent='';workspace.hidden=false;});}).catch(e=>{status.textContent=e.message;});
}
})();
