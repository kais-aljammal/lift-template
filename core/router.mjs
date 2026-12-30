import {CONFIG} from '../public/config.mjs';
import {pair,sessionValid} from './auth.mjs';
import {json,snapshot} from './snapshot.mjs';
import {notificationApi,cronApi,scheduledDispatch} from './notify-api.mjs';
import {createSender,pushReady} from './push.mjs';
export function makeRouter({env,stateDb,notifyDb,config=CONFIG,send=createSender(env)}){
 const ready=()=>config.features.cloudSync&&typeof env.LIFT_SESSION_SECRET==='string'&&env.LIFT_SESSION_SECRET.length>=32&&typeof env.LIFT_PAIR_CODE==='string'&&env.LIFT_PAIR_CODE.length>=32&&env.LIFT_PAIR_CODE!==env.LIFT_SESSION_SECRET;
 const push=()=>ready()&&config.features.backgroundPush&&pushReady(env);
 async function request(req){
  try{
   const path=new URL(req.url).pathname;
   if(!ready())return json({error:"cloud_disabled_or_not_configured"},503);
   if(path==="/api/pair")return pair(req,env.LIFT_SESSION_SECRET,env.LIFT_PAIR_CODE);
   if(path==="/api/notify-hourly"){
    if(!push())return json({error:"notifications_not_configured"},503);
    const result=await cronApi(req,{secret:env.CRON_SECRET??env.LIFT_CRON_SECRET,db:notifyDb,readSnapshot:()=>stateDb.get(),send,slot:"hourly"});
    if(result.ok){const data=await result.clone().json();console.info("LIFT schedule result:",data.status)}return result;
   }
   const authorized=sessionValid(req,env.LIFT_SESSION_SECRET);
   if(!authorized)return json({error:"pair_required"},401);
   if(path==="/api/snapshot")return snapshot(req,stateDb);
   if(path==="/api/notifications"){
    if(!push())return json({error:"notifications_not_configured"},503);
    return notificationApi(req,{authorized,db:notifyDb,publicKey:env.LIFT_VAPID_PUBLIC,send});
   }
   return json({error:"not_found"},404);
  }catch{return json({error:"unavailable"},503)}
 }
 async function scheduled(){if(!push())return json({status:"disabled"});try{const r=await scheduledDispatch({db:notifyDb,readSnapshot:()=>stateDb.get(),send,slot:"hourly"});console.info("LIFT schedule result:",(await r.clone().json()).status);return r}catch{return json({error:"unavailable"},503)}}
 return {request,scheduled};
}
