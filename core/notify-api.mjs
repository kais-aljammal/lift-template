import {CONFIG} from "../public/config.mjs";
import {timingSafeEqual} from "node:crypto";
import {json} from "./snapshot.mjs";
import {blank} from "../public/model.mjs";
import {validPrefs,copy,candidate} from "../public/notification-rules.mjs";
const idOk=id=>typeof id==="string"&&/^[A-Za-z0-9-]{18,80}$/.test(id);
export function validSubscription(x){
 try{
  if(!x||typeof x.endpoint!=="string"||x.endpoint.length>2048)return false;
  const u=new URL(x.endpoint);
  if(u.protocol!=="https:"||u.port||u.username||u.password||u.hash||!u.pathname||u.pathname==="/")return false;
  const host=u.hostname;
  if(!["fcm.googleapis.com","updates.push.services.mozilla.com","web.push.apple.com"].includes(host)&&!host.endsWith(".web.push.apple.com"))return false;
  const k=x.keys;
  return typeof k?.p256dh==="string"&&/^[A-Za-z0-9_-]{87}$/.test(k.p256dh)&&Buffer.from(k.p256dh,"base64url").length===65&&Buffer.from(k.p256dh,"base64url")[0]===4&&typeof k?.auth==="string"&&/^[A-Za-z0-9_-]{22}$/.test(k.auth)&&Buffer.from(k.auth,"base64url").length===16;
 }catch{return false}
}
const subOnly=s=>({endpoint:s.endpoint,keys:{p256dh:s.keys.p256dh,auth:s.keys.auth}});
async function body(req){
 if(Number(req.headers.get("content-length")??0)>8192||!/^application\/json(?:\s*;|$)/i.test(req.headers.get("content-type")??""))throw Error("invalid");
 const r=req.body?.getReader();if(!r)throw Error("invalid");let n=0,ch=[];for(;;){const x=await r.read();if(x.done)break;n+=x.value.length;if(n>8192){await r.cancel();throw Error("large")}ch.push(x.value)}
 return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(ch)));
}
const summary=(r,id)=>({active:!!r?.subscription&&r.device===id,prefs:r?.device===id?r.prefs:null,pausedUntil:r?.device===id?r.pausedUntil??0:0,anotherDevice:!!r?.subscription&&r.device!==id});
function secureEq(a,b){if(typeof a!=="string"||typeof b!=="string"||b.length<24)return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}
export async function dispatch(db,rec,msg,send,now=Date.now(),{test=false}={}){
 const claim=await db.change(r=>{
  if(!r?.subscription||r.device!==rec.device||r.subscription.endpoint!==rec.subscription.endpoint||r.sent?.includes(msg.tag)||!test&&r.pausedUntil>now)return undefined;
  if(!test&&(r.lastSeen!==rec.lastSeen||r.lastRev!==rec.lastRev||r.dirty!==rec.dirty||JSON.stringify(r.prefs)!==JSON.stringify(rec.prefs)))return undefined;
  if(test&&now-(r.lastTest??0)<60000)return undefined;
  return {...r,sent:test?r.sent??[]:[...(r.sent??[]),msg.tag].slice(-80),...(test?{lastTest:now}:{})}
 });
 if(!claim.ok)return "suppressed";
 // At-most-once even on ambiguous transport failure. Never send to unverified URL.
 if(!validSubscription(claim.data.subscription))return "invalid";
 try{await send(claim.data.subscription,msg);return "accepted"}catch(e){
  if([404,410].includes(e?.statusCode))await db.change(r=>r?.device===rec.device&&r.subscription?.endpoint===rec.subscription.endpoint?{...r,subscription:null}:undefined).catch(()=>{});
  return "unavailable";
 }
}
export async function notificationApi(req,{authorized,db,publicKey,send,now=Date.now()}){
 if(!authorized)return json({error:"pair_required"},401);
 if(!publicKey)return json({error:"not_configured"},503);
 const u=new URL(req.url),id=u.searchParams.get("device");
 if(req.method==="GET"){if(!idOk(id))return json({error:"invalid_device"},400);return json({...summary(await db.get(),id),publicKey})}
 if(req.method!=="POST")return json({error:"method"},405);
 if(req.headers.get("origin")!==u.origin)return json({error:"origin"},403);
 let b;try{b=await body(req)}catch{return json({error:"invalid_body"},400)}
 if(!idOk(b?.device))return json({error:"invalid_device"},400);
 const device=b.device;
 if(b.action==="enable"){
  if(!validSubscription(b.subscription)||!validPrefs(b.prefs)||!Number.isSafeInteger(b.rev)||b.rev<0||typeof b.dirty!=="boolean")return json({error:"invalid_subscription"},400);
  const r=await db.change(old=>({...old,device,subscription:subOnly(b.subscription),prefs:b.prefs,pausedUntil:0,lastSeen:now,lastRev:b.rev,dirty:b.dirty,sent:old?.sent??[]}));
  return json(summary(r.data,device));
 }
 if(b.action==="disable"){
  const r=await db.change(old=>old?.device===device?{...old,subscription:null}:undefined);return json(summary(r.data,device))
 }
 if(b.action==="heartbeat"||b.action==="preferences"){
  if(!Number.isSafeInteger(b.rev)||b.rev<0||typeof b.dirty!=="boolean")return json({error:"invalid_revision"},400);
  if(b.action==="preferences"&&(!validPrefs(b.prefs)||!Number.isSafeInteger(b.pausedUntil)||b.pausedUntil<0||b.pausedUntil>now+8*86400000))return json({error:"invalid_preferences"},400);
  const r=await db.change(old=>old?.device===device&&old.subscription?{...old,lastSeen:now,...(b.rev>=old.lastRev?{lastRev:b.rev,dirty:b.rev===old.lastRev?old.dirty||b.dirty:b.dirty}:{}),...(b.action==="preferences"?{prefs:b.prefs,pausedUntil:b.pausedUntil}:{})}:undefined);
  return json(summary(r.data,device));
 }
 if(b.action==="test"){
  const r=await db.get();if(!r?.subscription||r.device!==device)return json({error:"not_enabled"},409);
  const status=await dispatch(db,r,copy("test:"+Math.floor(now/60000),CONFIG.notifications.messages.test),send,now,{test:true});
  return json({status},status==="accepted"?200:status==="suppressed"?429:503);
 }
 return json({error:"invalid_action"},400);
}
export async function cronApi(req,{secret,db,readSnapshot,send,slot,now=Date.now()}){
 if(req.method!=="GET"||!secureEq(req.headers.get("authorization"),"Bearer "+(secret??""))||!secret)return json({error:"unauthorized"},401);
 return scheduledDispatch({db,readSnapshot,send,slot,now});
}
export async function scheduledDispatch({db,readSnapshot,send,slot="hourly",now=Date.now()}){
 const rec=await db.get();if(!rec?.subscription)return json({status:"off"});
 const snap=await readSnapshot();if(!snap||snap.rev!==rec.lastRev||(!snap.data&&snap.rev!==0))return json({status:"stale"});
 const msg=candidate(snap.data??blank(),rec,slot,now);if(!msg)return json({status:"ineligible"});
 // Read current snapshot again before making the durable claim.
 const confirm=await readSnapshot();if(confirm.rev!==snap.rev||confirm.changeId!==snap.changeId)return json({status:"changed"});
 return json({status:await dispatch(db,rec,msg,send,now)});
}
