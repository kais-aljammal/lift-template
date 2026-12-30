import * as webpush from 'web-push';
import {validSubscription} from './notify-api.mjs';
export function pushReady(env){return typeof env.LIFT_VAPID_PUBLIC==="string"&&typeof env.LIFT_VAPID_PRIVATE==="string"&&typeof env.LIFT_VAPID_SUBJECT==="string"&&/^(https:\/\/|mailto:)/.test(env.LIFT_VAPID_SUBJECT)}
export function createSender(env,fetcher=fetch){
 return async (sub,msg)=>{
  if(!pushReady(env)||!validSubscription(sub))throw Error("Push not configured");
  const details=webpush.generateRequestDetails(sub,JSON.stringify(msg),{vapidDetails:{subject:env.LIFT_VAPID_SUBJECT,publicKey:env.LIFT_VAPID_PUBLIC,privateKey:env.LIFT_VAPID_PRIVATE},TTL:msg.tag.startsWith('test:')?60:1800,urgency:'normal'});
  const headers=new Headers(details.headers);headers.delete('Content-Length');headers.delete('Host');
  const r=await fetcher(details.endpoint,{method:'POST',headers,body:details.body,redirect:'error',signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Object.assign(Error('Push gateway rejected delivery'),{statusCode:r.status});
 };
}
