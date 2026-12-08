(()=>{
'use strict';const t=(key,values)=>window.AdminI18n ? window.AdminI18n.t(key,values) : key;

const mediaPath=/^\/api\/studio\/admin\/media\/[a-f0-9-]{36}$/;
function path(value){
 if(typeof value!=='string'||!value.trim())return null;
 try{
  const url=new URL(value,location.origin);
  if((url.origin!==location.origin&&url.origin!=='https://lacqueras.com')||url.username||url.password||url.search||url.hash||!mediaPath.test(url.pathname))return null;
  return url.pathname;
 }catch{return null;}
}
function controls(url,name){
 const root=document.createElement('span'),label=document.createElement('strong');
 label.textContent=name||t("Uploaded artwork");root.append(label,document.createTextNode(' · '));
 const preview=document.createElement('a');preview.href=url+'?preview';preview.target='_blank';preview.rel='noopener noreferrer';preview.textContent=t("Open PDF/image preview");
 const download=document.createElement('a');download.href=url;download.download='';download.textContent=t("Download original");
 root.append(preview,document.createTextNode(' · '),download);
 return root;
}
function fromText(text){
 const urls=String(text||'').match(/(?:https?:\/\/[^\s<>"']+|\/api\/studio\/admin\/media\/[^\s<>"']+)/g)||[];
 return [...new Set(urls.map(path).filter(Boolean))];
}
window.AdminArtwork={path,controls,fromText};
})();
