import {CONFIG} from './config.mjs';
import {consistency,meaningful,validate} from './model.mjs';
const settings=CONFIG.notifications;
export const categories=["training","checkin","recap","timer","achievement"];
export const defaults=()=>Object.fromEntries(categories.map(k=>[k,true]));
export function validPrefs(p){return p&&typeof p==="object"&&Object.keys(p).length===categories.length&&categories.every(k=>typeof p[k]==="boolean")}
const personalize=body=>String(body).replaceAll('{name}',CONFIG.brand.displayName).replaceAll('{app}',CONFIG.brand.name).slice(0,120);
export const copy=(tag,body,target="today")=>({title:CONFIG.brand.name,body:personalize(body),tag,target});
const delta=(a,b)=>Math.round((Date.parse(a+"T00:00:00Z")-Date.parse(b+"T00:00:00Z"))/86400000);
const choose=(key,hour)=>settings.messages[key][hour%settings.messages[key].length];
function currentHour(s,now){return Number(new Intl.DateTimeFormat("en-GB",{timeZone:s.pref.consistencyTimezone??"UTC",hour:"2-digit",hourCycle:"h23"}).format(new Date(now)))}
export function candidate(s,record,slot,now=Date.now()){
 if(!validate(s)||!record||!validPrefs(record.prefs)||slot!=="hourly"||settings.frequency==="off")return null;
 if(record.pausedUntil>now||record.dirty||!Number.isFinite(record.lastSeen)||record.lastSeen>now+60000)return null;
 const hour=currentHour(s,now);
 if(hour<settings.startHour||hour>settings.endHour)return null;
 if(settings.frequency==="daily"?hour!==settings.dailyHour:(hour-settings.startHour)%settings.intervalHours!==0)return null;
 const p=record.prefs,i=consistency(s,now),day=i.today,tag=settings.frequency==="daily"?"daily:"+day:"hourly:"+day+":"+hour;
 if(record.sent?.includes(tag))return null;
 const valid=s.history.filter(x=>meaningful(x)&&x.day<=day),current=s.active,logged=i.todayStatus==="training"||i.todayStatus==="rest",stale=now-record.lastSeen>48*3600000;
 if(current){
  if(stale||!p.training||logged)return null;
  const st=current.steps[current.index],lastSet=Math.max(current.start,...current.steps.flatMap(x=>x.kind==="lift"?x.logs.map(y=>y.at):[]));
  if(current.restUntil>now||st?.kind==="cycle"&&st.deadline>now||now-lastSet<45*60000)return null;
  return copy(tag,choose("idle",hour),"workout");
 }
 if(hour===settings.dailyHour&&p.recap&&!stale){
  const date=new Date(day+"T00:00:00Z"),lastDay=new Date(date.getTime()+86400000).getUTCMonth()!==date.getUTCMonth();
  if(lastDay&&valid.some(x=>x.day.slice(0,7)===day.slice(0,7)))return copy(tag,"Your monthly summary is ready.","progress");
  if(date.getUTCDay()===0&&i.weekWorkouts>0)return copy(tag,"Your weekly training recap is ready.","progress");
  if(CONFIG.features.bodyWeight&&date.getUTCDay()===0&&!s.body.some(w=>delta(day,w.day)>=0&&delta(day,w.day)<7))return copy(tag,"Quick weight check, when you're ready.","progress");
 }
 if(logged)return null;
 if(stale||i.weekWorkouts>=s.pref.weeklyGoal||!p.training){return p.checkin?copy(tag,choose("checkin",hour)):null}
 const body=settings.tone==="direct"?"Time to check in, {name}. Training or rest?":settings.tone==="coach"?"Let's make today count, {name}. "+choose("training",hour):choose("training",hour);
 return copy(tag,body);
}
export function achievement(s,previous,result,session){
 if(!CONFIG.features.celebrations||!session||!meaningful(session)||!result)return null;
 const tag="workout:"+session.id;
 if(result.type==="first")return copy(tag,"First workout done. That's a start!","progress");
 if(result.type==="record")return copy(tag,"New personal record! Nice work.","progress");
 if(result.type==="weekly")return copy(tag,"Weekly goal reached. You did it!","progress");
 if(result.type==="streak"&&CONFIG.features.streaks)return copy(tag,"Another streak milestone!","progress");
 const n=s.history.filter(meaningful).length;
 if([5,10,25,50,100,200].includes(n))return copy(tag,n+" workouts logged. Great consistency!","progress");
 return copy(tag,settings.messages.achievement,"progress");
}
