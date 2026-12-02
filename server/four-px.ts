import {md5} from '@noble/hashes/legacy.js';
import {bytesToHex} from '@noble/hashes/utils.js';
import {settingsKey} from './payment-settings';

type Env={DB?:D1Database;PAYMENT_SETTINGS_KEY?:string};
type Binding={appKey:string;iv:string;cipher:string};
const pack=(a:Uint8Array)=>btoa(String.fromCharCode(...a));
const unpack=(s:string)=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
export async function fourPxBinding(env:Env):Promise<Binding|null>{
 const row=await env.DB!.prepare("SELECT value FROM studio_settings WHERE key='4px_credentials'").first<{value:string}>();
 return row?JSON.parse(row.value):null;
}
export async function saveFourPx(env:Env, appKey:string, secret:string){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},await settingsKey(env),new TextEncoder().encode(secret));
 return env.DB!.prepare("INSERT OR REPLACE INTO studio_settings(key,value) VALUES('4px_credentials',?)").bind(JSON.stringify({appKey,iv:pack(iv),cipher:pack(new Uint8Array(cipher))}));
}
export class NoFourPxTracking extends Error {}

export async function fourPxEvents(env:Env,tracking:string){
 const binding=await fourPxBinding(env);
 if(!binding)return null;
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(binding.iv)},await settingsKey(env),unpack(binding.cipher));
 const params=new URLSearchParams({app_key:binding.appKey,format:'json',method:'tr.order.tracking.get',timestamp:String(Date.now()),v:'1.0.0'});
 const body=JSON.stringify({deliveryOrderNo:tracking});
 const signed=Array.from(params,([k,v])=>k+v).join('')+body+new TextDecoder().decode(raw);
 params.set('sign',bytesToHex(md5(new TextEncoder().encode(signed))));
 params.set('language','en');
 const res=await fetch('https://open.4px.com/router/api/service?'+params,{method:'POST',headers:{'Content-Type':'application/json'},body,signal:AbortSignal.timeout(7000)});
 if(!res.ok)throw Error('Carrier unavailable');
 const data=await res.json<{result:string;data?:{trackingList?:{occurDatetime:string;timeZone:string;occurLocation:string;trackingContent:string}[]}}>();
 if(String(data.result)==='AT014002')throw new NoFourPxTracking();
 if(String(data.result)!=='1')throw Error('Carrier rejected lookup');
 return (data.data?.trackingList||[]).map(e=>[e.occurDatetime,e.timeZone,e.occurLocation,e.trackingContent].filter(Boolean).join(' · '));
}
