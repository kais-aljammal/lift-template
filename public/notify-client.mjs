import {CONFIG} from "./config.mjs";
import {defaults,validPrefs,categories,achievement,copy} from "./notification-rules.mjs";
const KEY="lift-template.notifications.v1";
let saved;try{saved=JSON.parse(localStorage.getItem(KEY)||"null")}catch{}
const config={device:saved?.device??crypto.randomUUID(),enabled:saved?.enabled===true,prefs:validPrefs(saved?.prefs)?saved.prefs:defaults(),pausedUntil:Number.isSafeInteger(saved?.pausedUntil)?saved.pausedUntil:0,wasPush:saved?.wasPush===true,removePending:saved?.removePending===true,prefsPending:saved?.prefsPending===true};
let remote=null,busy=false,error="",lastHeartbeat=0,lastRev=-1,lastDirty=null,subscribers=new Set(),fetchTask=null;
function persist(){try{localStorage.setItem(KEY,JSON.stringify(config))}catch{}}
persist();
const supported=()=>typeof Notification!=="undefined"&&"serviceWorker" in navigator;
const canPush=()=>supported()&&"PushManager" in window;
const permission=()=>supported()?Notification.permission:"unsupported";
const registration=()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error("App is still preparing. Try again.")),8000))]);
export const notificationState=()=>({...config,prefs:{...config.prefs},permission:permission(),pushSupported:canPush(),push:!!remote?.active,anotherDevice:!!remote?.anotherDevice,loading:busy,error,paired:!!remote?.publicKey});
function emit(){for(const fn of subscribers)try{fn(notificationState())}catch{}}
export function subscribeNotifications(fn){subscribers.add(fn);return()=>subscribers.delete(fn)}
async function api(action,data={}){
 const init=action?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,device:config.device,...data})}:{};
 const r=await fetch("/api/notifications"+(action?"":"?device="+encodeURIComponent(config.device)),{...init,credentials:"same-origin",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(9000)});
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw Error(r.status===401?"Connect private sync for background reminders.":r.status===429?"One test per minute.":"Background notifications aren't ready. Try again.");
 return j;
}
export function refreshNotifications(){
 if(!CONFIG.features.backgroundPush){remote=null;emit();return Promise.resolve()}if(fetchTask)return fetchTask;
 fetchTask=(async()=>{try{
  const j=await api();
  if(config.removePending){await api("disable");config.removePending=false;config.wasPush=false;persist();remote={...j,active:false}}
  else if(j.active&&permission()!=="granted"){await api("disable");remote={...j,active:false};config.enabled=false;config.wasPush=false;persist()}
  else{remote=j;if(j.active&&validPrefs(j.prefs)&&!config.prefsPending){config.prefs=j.prefs;config.pausedUntil=j.pausedUntil||0;persist()}}
  error="";
 }catch(e){remote=null;error=config.enabled?e.message:""}finally{fetchTask=null;emit()}})();
 return fetchTask;
}
function keyBytes(s){const p=s.replace(/-/g,"+").replace(/_/g,"/");return Uint8Array.from(atob(p+"=".repeat((4-p.length%4)%4)),c=>c.charCodeAt(0))}
export async function enableNotifications(rev,dirty){
 if(busy)return;busy=true;error="";emit();
 try{
  if(!supported())throw Error("Install the app on your Home Screen to enable alerts.");
  // The permission prompt is only invoked inside the owner's explicit tap.
  const perm=Notification.permission==="granted"?"granted":await Notification.requestPermission();
  if(perm!=="granted")throw Error("Notifications are off in your device settings.");
  config.enabled=true;persist();emit();if(!CONFIG.features.backgroundPush){error="";return}
  if(!canPush())throw Error("Device alerts enabled. Background push isn't supported here.");
  if(!remote?.publicKey)await refreshNotifications();
  if(!remote?.publicKey)throw Error("Device alerts enabled. Connect private sync for background reminders.");
  const reg=await registration(),sub=await reg.pushManager.getSubscription()??await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:keyBytes(remote.publicKey)});
  const j=await api("enable",{subscription:sub.toJSON(),prefs:config.prefs,rev,dirty});remote={...remote,...j};config.wasPush=!!j.active;config.removePending=false;config.prefsPending=false;lastRev=rev;lastDirty=dirty;lastHeartbeat=Date.now();persist();error="";
 }catch(e){error=e?.message||"Couldn't enable notifications."}finally{busy=false;emit()}
}
export async function disableNotifications(){
 if(busy)return;busy=true;error="";config.enabled=false;persist();emit();
 let ok=false;
 try{if(CONFIG.features.backgroundPush){const j=await api("disable");remote=remote?{...remote,...j}:null;config.wasPush=false;}ok=true}catch{config.removePending=config.wasPush;error=config.wasPush?"Local alerts off. Background removal will retry when connected.":""}
 if(canPush())try{const s=await (await registration()).pushManager.getSubscription();await s?.unsubscribe();if(!ok&&config.wasPush)error="Push subscription removed; server cleanup will retry."}catch{}
 persist();busy=false;emit();
}
export async function changeNotifications({category,pause},rev,dirty){
 if(busy)return;
 if(categories.includes(category))config.prefs[category]=!config.prefs[category];
 if(pause!==undefined)config.pausedUntil=pause===0?0:Date.now()+pause*3600000;
 persist();emit();
 config.prefsPending=true;persist();
 if(remote?.active)try{const j=await api("preferences",{prefs:config.prefs,pausedUntil:config.pausedUntil,rev,dirty});remote={...remote,...j};config.prefsPending=false;persist();error=""}catch(e){error="Saved on device. Background preferences will sync when connected."}
 emit();
}
export async function heartbeatNotifications(rev,dirty){
 if(!CONFIG.features.backgroundPush||!config.enabled||!config.wasPush||!navigator.onLine||busy)return;
 if(permission()!=="granted"){await disableNotifications();return}
 if(!config.prefsPending&&Date.now()-lastHeartbeat<600000&&lastRev===rev&&lastDirty===dirty)return;
 lastHeartbeat=Date.now();lastRev=rev;lastDirty=dirty;
 try{const j=await api("preferences",{prefs:config.prefs,pausedUntil:config.pausedUntil,rev,dirty});remote={...remote,...j};config.wasPush=!!j.active;config.prefsPending=false;persist();error=""}catch{}emit();
}
export async function testNotifications(){
 if(busy)return;busy=true;error="";emit();
 try{
  if(!config.enabled||permission()!=="granted")throw Error("Enable notifications first.");
  if(remote?.active){await api("test");error="Test sent to your device."}
  else{const r=await registration();await r.showNotification(CONFIG.brand.name,{body:copy("test",CONFIG.notifications.messages.test).body,tag:"lift-template-test",icon:CONFIG.brand.icon,data:{target:"today"}});error="Device test sent."}
 }catch(e){error=e.message}finally{busy=false;emit()}
}
// Atomic cross-tab event claim: no duplicate timer/achievement after refresh.
function claim(tag){
 return new Promise(resolve=>{
  try{const open=indexedDB.open("lift-template-notification-claims-v1",1);open.onupgradeneeded=()=>{const s=open.result.createObjectStore("claims",{keyPath:"tag"});s.createIndex("at","at")};open.onerror=()=>resolve(false);open.onsuccess=()=>{
   const db=open.result,tx=db.transaction("claims","readwrite"),store=tx.objectStore("claims");let added=false;
   const add=store.add({tag,at:Date.now()});add.onsuccess=()=>{added=true;const cursor=store.index("at").openCursor(IDBKeyRange.upperBound(Date.now()-14*86400000));cursor.onsuccess=()=>{const c=cursor.result;if(c){c.delete();c.continue()}}};add.onerror=e=>{e.preventDefault();e.stopPropagation();added=false};
   tx.oncomplete=()=>{db.close();resolve(added)};tx.onabort=()=>{db.close();resolve(false)};tx.onerror=()=>{db.close();resolve(false)};
  }}catch{resolve(false)}
 })
}
export async function localAlert(msg,category,guard=()=>true){
 if(!config.enabled||config.pausedUntil>Date.now()||!config.prefs[category]||permission()!=="granted")return false;
 try{if(!guard()||!await claim(msg.tag))return false;const reg=await registration();if(!guard()||!config.enabled||config.pausedUntil>Date.now()||!config.prefs[category]||permission()!=="granted")return false;await reg.showNotification(msg.title,{body:msg.body,tag:"lift-template-"+msg.tag,icon:CONFIG.brand.icon,badge:CONFIG.brand.icon,data:{target:msg.target},renotify:false});return true}catch{return false}
}
export function workoutAlert(s,before,result,session){const msg=achievement(s,before,result,session);if(msg)localAlert(msg,"achievement")}
export function timerAlert(kind,session,step,deadline,guard){
 const lag=Date.now()-deadline;if(!Number.isFinite(lag)||lag<0||lag>(kind==="rest"?90000:300000))return;
 const msg=copy(kind+":"+session+":"+step+":"+deadline,kind==="rest"?CONFIG.notifications.messages.restTimer:CONFIG.notifications.messages.cycleTimer,"workout");localAlert(msg,"timer",guard)
}
export function restAlert(day){localAlert(copy("restday:"+day,CONFIG.notifications.messages.restDay),"achievement")}
window.addEventListener("online",()=>{if(config.removePending)refreshNotifications()});
