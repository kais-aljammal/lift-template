import {CONFIG} from "./config.mjs";
const rid = () => globalThis.crypto.randomUUID();
const clone = x => structuredClone(x);
export const defaults=CONFIG.training.routines;
export const defaultTimezone=()=>CONFIG.training.timezone==="auto"?(Intl.DateTimeFormat().resolvedOptions().timeZone||"UTC"):CONFIG.training.timezone;
export const blank=()=>({schema:1,routines:clone(defaults),pref:{restSeconds:CONFIG.training.restSeconds,weeklyGoal:CONFIG.training.weeklyGoal,choices:{},consistencyTimezone:defaultTimezone()},history:[],body:[],restCheckIns:[],active:null});
const finite=(v,min,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
const int=(v,min,max)=>Number.isInteger(v)&&finite(v,min,max);
const short=(v,n=100)=>typeof v==="string"&&v.trim().length>0&&v.length<=n;
const validSet=s=>s&&short(s.id,100)&&finite(s.kg,0,1000)&&int(s.reps,1,100)&&finite(s.at,0,9e15);
const unique=xs=>xs.every(x=>x&&typeof x==="object"&&short(x.id,100))&&new Set(xs.map(x=>x.id)).size===xs.length;
function validSteps(steps,session=false){
 if(!Array.isArray(steps)||steps.length<1||steps.length>60||!unique(steps))return false;
 return steps.every(s=>s&&short(s.id)&&["lift","cycle","stretch"].includes(s.kind)&&(s.kind==="lift"?
 Array.isArray(s.options)&&s.options.length>=1&&s.options.length<=12&&unique(s.options)&&s.options.every(o=>o&&short(o.id)&&short(o.name))&&int(s.sets,1,12)&&int(s.min,1,100)&&int(s.max,s.min,100)&&typeof s.muscle==="string"&&s.muscle.length<=100&&(!session||(s.options.some(o=>o.id===s.choice)&&Array.isArray(s.logs)&&s.logs.length<=s.sets&&unique(s.logs)&&s.logs.every(validSet)&&typeof s.skipped==="boolean")):
 short(s.name)&&int(s.minutes,0,180)&&(!session||(["pending","done","skipped"].includes(s.status)&& (s.deadline===null||finite(s.deadline,0,9e15))))));
}
function validSession(s,active){
 const ok=s&&short(s.id)&&short(s.routineId)&&short(s.name)&&finite(s.start,0,9e15)&&short(s.day,10)&&/^\d{4}-\d{2}-\d{2}$/.test(s.day)&&validSteps(s.steps,true)&&int(s.index,0,s.steps.length)&&
 (active?s.end===null:finite(s.end,s.start,9e15))&&(s.restUntil===null||finite(s.restUntil,0,9e15))&&
 (s.draft===null||(s.draft&&short(s.draft.step)&&short(s.draft.choice)&&(s.draft.kg===null||finite(s.draft.kg,0,1000))&&int(s.draft.reps,1,100)));
 if(!ok)return false; if(s.choiceDrafts!==undefined&&(!Array.isArray(s.choiceDrafts)||s.choiceDrafts.length>720||!s.choiceDrafts.every(d=>d&&short(d.step)&&short(d.choice)&&(d.kg===null||finite(d.kg,0,1000))&&int(d.reps,1,100))))return false; const st=s.steps[s.index];return active&&st?.kind==="lift"?s.draft!==null&&s.draft.step===st.id&&s.draft.choice===st.choice&&st.logs.length<st.sets&&!st.skipped:s.draft===null;
}
export function validate(s){
 if(!s||s.schema!==1||!Array.isArray(s.routines)||s.routines.length<1||s.routines.length>12||!unique(s.routines)||!s.routines.every(r=>r&&short(r.id)&&short(r.name,40)&&validSteps(r.steps)))return false;
 const p=s.pref;if(!p||!int(p.restSeconds,15,600)||!int(p.weeklyGoal,1,7)||!p.choices||typeof p.choices!=="object"||Array.isArray(p.choices)||Object.entries(p.choices).length>500||!Object.entries(p.choices).every(([k,v])=>short(k)&&short(v)))return false;
 if(p.consistencyTimezone!==undefined&&!validTimezone(p.consistencyTimezone))return false;
 if(s.restCheckIns!==undefined&&(!Array.isArray(s.restCheckIns)||s.restCheckIns.length>10000||new Set(s.restCheckIns.map(r=>r?.day)).size!==s.restCheckIns.length||!s.restCheckIns.every(r=>r&&validDay(r.day)&&finite(r.recordedAt,0,8.64e15)&&finite(r.updatedAt,r.recordedAt,8.64e15)&&(r.late===undefined||typeof r.late==="boolean"))))return false;
 return Array.isArray(s.history)&&s.history.length<=10000&&unique(s.history)&&s.history.every(x=>validSession(x,false))&&Array.isArray(s.body)&&s.body.length<=10000&&unique(s.body)&&s.body.every(w=>w&&short(w.id)&&finite(w.kg,20,500)&&short(w.day,10)&&/^\d{4}-\d{2}-\d{2}$/.test(w.day)&&finite(w.at,0,9e15))&&(s.active===null||(validSession(s.active,true)&&!s.history.some(h=>h.id===s.active.id)));
}
// Legacy saved envelopes remain readable. Newly imported backups must have valid, unique civil dates.
export function validateImport(s){return validate(s)&&s.history.every(x=>validDay(x.day))&&(!s.active||validDay(s.active.day))&&s.body.every(w=>validDay(w.day))&&new Set(s.body.map(w=>w.day)).size===s.body.length}
export const dateKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
export const optionName=s=>s.options?.find(o=>o.id===s.choice)?.name??s.name??"Exercise";
export const counts=session=>({sets:session.steps.filter(s=>s.kind==="lift").reduce((n,s)=>n+s.logs.length,0),total:session.steps.filter(s=>s.kind==="lift").reduce((n,s)=>n+s.sets,0),done:session.steps.filter(s=>s.kind==="lift"?s.logs.length===s.sets:s.status==="done").length});
export const meaningful=session=>counts(session).sets>0||session.steps.some(st=>st.kind!=="lift"&&st.status==="done");
export function nextRoutine(s){
 const last=s.history.filter(meaningful).at(-1),i=s.routines.findIndex(r=>r.id===last?.routineId);return s.routines[(i+1)%s.routines.length];
}
export function lastSet(s,choice,index=0){
 for(const h of [...s.history].reverse())for(const st of [...h.steps].reverse())if(st.kind==="lift"&&st.choice===choice&&st.logs.length)return st.logs[Math.min(index,st.logs.length-1)];
 return null;
}
function fillDraft(s){const a=s.active,st=a?.steps[a.index];if(!st||st.kind!=="lift"){if(a)a.draft=null;return}const prior=lastSet(s,st.choice,st.logs.length)??st.logs.at(-1);a.draft={step:st.id,choice:st.choice,kg:prior?.kg??null,reps:prior?.reps??st.min};}
export function start(s,routineId,now=Date.now()){
 if(s.active)throw Error("Resume your current workout first.");
 const r=s.routines.find(r=>r.id===routineId);if(!r)throw Error("Routine not found.");
 s.active={id:rid(),routineId:r.id,name:r.name,start:now,end:null,day:trainingDay(s,now),index:0,restUntil:null,draft:null,steps:clone(r.steps).map(st=>st.kind==="lift"?{...st,choice:st.options.some(o=>o.id===s.pref.choices[st.id])?s.pref.choices[st.id]:st.options[0].id,logs:[],skipped:false}:{...st,status:"pending",deadline:null})};fillDraft(s);return s;
}
export function editDraft(s,key,value){const d=s.active?.draft;if(!d)throw Error("No active set");if(key==="kg"){if(value!==null&&!finite(value,0,1000))throw Error("Enter a valid weight.");d.kg=value;}else if(key==="reps"){if(!int(value,1,100))throw Error("Enter valid reps.");d.reps=value;}else throw Error("Invalid field");return s;}
export function changeChoice(s,id){const a=s.active,st=a?.steps[a.index];if(!st||st.kind!=="lift"||st.logs.length||!st.options.some(o=>o.id===id))throw Error("Exercise already started.");if(st.choice===id)return s;const drafts=a.choiceDrafts??(a.choiceDrafts=[]);const old=drafts.findIndex(d=>d.step===st.id&&d.choice===st.choice);if(old>=0)drafts[old]=clone(a.draft);else drafts.push(clone(a.draft));st.choice=id;s.pref.choices[st.id]=id;fillDraft(s);const saved=drafts.find(d=>d.step===st.id&&d.choice===id);if(saved)a.draft=clone(saved);return s;}
function advance(s){s.active.index++;fillDraft(s)}
export function logSet(s,expected,now=Date.now()){
 const a=s.active,st=a?.steps[a.index],d=a?.draft;
 if(!st||st.kind!=="lift"||!d||expected!==st.id+":"+st.logs.length||st.logs.length>=st.sets)throw Error("Set already logged or changed.");
 if(!finite(d.kg,0,1000)||!int(d.reps,1,100))throw Error("Enter weight and reps first.");
 st.logs.push({id:rid(),kg:d.kg,reps:d.reps,at:now});s.pref.choices[st.id]=st.choice;
 a.restUntil=now+s.pref.restSeconds*1000;
 if(st.logs.length===st.sets)advance(s);else {a.draft={step:st.id,choice:st.choice,kg:d.kg,reps:d.reps};}
 if(a.index===a.steps.length)a.restUntil=null;
 return s;
}
export function skipStep(s,expected){const a=s.active,st=a?.steps[a.index];if(!st||st.id!==expected)throw Error("Step changed.");if(st.kind==="lift")st.skipped=true;else st.status="skipped";advance(s);return s;}
export function startCycle(s,now=Date.now()){const a=s.active,st=a?.steps[a.index];if(!st||st.kind!=="cycle"||st.status!=="pending")throw Error("No cycling step.");if(st.deadline===null)st.deadline=now+st.minutes*60000;return s;}
export function completeStep(s,expected,now=Date.now()){const a=s.active,st=a?.steps[a.index];if(!st||st.id!==expected||st.kind==="lift")throw Error("Step changed.");st.status="done";if(st.kind==="cycle")st.completedSeconds=st.deadline===null?0:Math.max(0,Math.min(st.minutes*60,Math.round((now-(st.deadline-st.minutes*60000))/1000)));advance(s);return s;}
export function resumeEmpty(s){const a=s.active;if(!a||meaningful(a))throw Error("Only empty sessions can restart.");for(const st of a.steps){if(st.kind==="lift"){st.skipped=false;}else{st.status="pending";st.deadline=null;}}a.index=0;a.restUntil=null;fillDraft(s);return s;}
export function finish(s,now=Date.now()){
 const a=s.active;if(!a)throw Error("No active workout.");
 if(!counts(a).sets&&!a.steps.some(st=>st.kind!=="lift"&&st.status==="done"))throw Error("Nothing logged yet. Discard instead.");
 a.end=Math.max(a.start,now);a.restUntil=null;a.draft=null;delete a.choiceDrafts;s.history.push(a);s.active=null;return s;
}
export function canUndo(s){const a=s.active;if(!a)return false;for(let i=Math.min(a.index,a.steps.length-1);i>=0;i--){const st=a.steps[i];if(st.kind==="lift"&&st.logs.length)return !(i<a.index&&a.steps.slice(i+1,a.index+1).some(x=>x.kind==="lift"?x.logs.length:x.status==="done"));}return false;}
export function undoLast(s){const a=s.active;if(!a)throw Error("No workout.");for(let i=Math.min(a.index,a.steps.length-1);i>=0;i--){const st=a.steps[i];if(st.kind==="lift"&&st.logs.length){if(i<a.index&&a.steps.slice(i+1,a.index+1).some(x=>x.kind==="lift"?x.logs.length:x.status==="done"))throw Error("Cannot undo across completed steps.");const v=st.logs.pop();st.skipped=false;a.index=i;a.restUntil=null;a.draft={step:st.id,choice:st.choice,kg:v.kg,reps:v.reps};return s}}throw Error("No set to undo.");}
export function addBody(s,kg,now=Date.now()){if(!finite(kg,20,500))throw Error("Enter a weight between 20 and 500 kg.");const day=trainingDay(s,now),w=s.body.find(x=>x.day===day);if(w){w.kg=kg;w.at=now}else s.body.push({id:rid(),kg,day,at:now});return s;}
export function strengthHistory(s,choice){return s.history.flatMap(h=>h.steps.filter(st=>st.kind==="lift"&&st.choice===choice&&st.logs.length).map(st=>({day:h.day,kg:Math.max(...st.logs.map(x=>x.kg)),sets:st.logs})))}
export function weekDays(now=new Date()){const d=new Date(now);d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return Array.from({length:7},(_,i)=>{const x=new Date(d);x.setDate(d.getDate()+i);return {key:dateKey(x),label:x.toLocaleDateString("en",{weekday:"short"}).slice(0,1),date:x.getDate()}})}
export function saveRoutine(s,r){if(s.active)throw Error("Finish your active workout before editing routines.");const i=s.routines.findIndex(x=>x.id===r.id);if(i<0)throw Error("Routine not found");s.routines[i]=clone(r);if(!validate(s))throw Error("Invalid routine");return s;}
export function addExercise(r,name,muscle=""){if(!short(name))throw Error("Enter an exercise name.");const id=rid();r.steps.push({id,kind:"lift",options:[{id:rid(),name:name.trim()}],muscle,sets:2,min:8,max:10});return r;}
export const duration=(ms)=>{const n=Math.max(0,Math.floor(ms/1000));return Math.floor(n/60)+":"+String(n%60).padStart(2,"0")};

export function createRoutine(s,name,exercise){if(s.active)throw Error("Finish your active workout before editing the split.");if(!short(name,40)||s.routines.length>=12)throw Error("Enter a valid routine name.");const r={id:rid(),name:name.trim(),steps:[]};addExercise(r,exercise);s.routines.push(r);return s;}
export function reorderRoutine(s,id,offset){if(s.active)throw Error("Finish your active workout before editing the split.");const i=s.routines.findIndex(r=>r.id===id),j=i+offset;if(i<0||j<0||j>=s.routines.length)throw Error("Cannot move routine.");[s.routines[i],s.routines[j]]=[s.routines[j],s.routines[i]];return s;}
export function removeRoutine(s,id){if(s.active)throw Error("Finish your active workout first.");if(s.routines.length<=1||!s.routines.some(r=>r.id===id))throw Error("Keep at least one routine.");s.routines=s.routines.filter(r=>r.id!==id);return s;}

// Keep calendar arithmetic in UTC on civil-date keys. The selected home timezone
// only determines today's key; a stored workout day never changes on travel.
const HOME_TZ="UTC";
const formatters=new Map();
function validTimezone(tz){if(typeof tz!=="string"||!tz.length||tz.length>100)return false;try{new Intl.DateTimeFormat("en",{timeZone:tz});return true}catch{return false}}
const parseDay=key=>new Date(key+"T00:00:00.000Z");
function validDay(key){return typeof key==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(key)&&Number.isFinite(+parseDay(key))&&parseDay(key).toISOString().slice(0,10)===key;}
const stepDay=(key,offset)=>{const d=parseDay(key);d.setUTCDate(d.getUTCDate()+offset);return d.toISOString().slice(0,10)};
export function trainingDay(s,now=Date.now()){
 const tz=s.pref?.consistencyTimezone??HOME_TZ;
 let fmt=formatters.get(tz);if(!fmt){fmt=new Intl.DateTimeFormat("en-CA",{timeZone:tz,calendar:"gregory",numberingSystem:"latn",year:"numeric",month:"2-digit",day:"2-digit"});formatters.set(tz,fmt)}
 const p=Object.fromEntries(fmt.formatToParts(new Date(now)).map(x=>[x.type,x.value]));return `${p.year.padStart(4,"0")}-${p.month}-${p.day}`;
}
function weekKeys(day){const date=parseDay(day),start=stepDay(day,-((date.getUTCDay()+6)%7));return Array.from({length:7},(_,i)=>stepDay(start,i));}
function attendance(s,today){
 const sessions=s.history.filter(h=>validDay(h.day)&&h.day<=today&&meaningful(h));
 const trained=new Set(sessions.map(h=>h.day)),rest=new Set((s.restCheckIns??[]).filter(r=>validDay(r.day)&&r.day<=today).map(r=>r.day));
 const covered=new Set([...trained,...rest]),ordered=[...covered].sort();return {sessions,trained,rest,covered,ordered};
}
function statusFor(a,day,today){
 if(day>today)return "future";if(a.trained.has(day))return "training";if(a.rest.has(day))return "rest";if(day===today)return "pending";
 return a.ordered.length&&day>a.ordered[0]?"missed":"unmarked";
}
export function dayStatus(s,day,now=Date.now()){
 if(!validDay(day))throw Error("Invalid calendar date.");const today=trainingDay(s,now);return statusFor(attendance(s,today),day,today);
}
export function consistency(s,now=Date.now()){
 const today=trainingDay(s,now),a=attendance(s,today),keys=weekKeys(today),thisWeek=new Set(keys);
 let current=0,best=0,run=0,previous=null;
 for(const day of a.ordered){run=previous&&stepDay(previous,1)===day?run+1:1;best=Math.max(best,run);previous=day;}
 let cursor=a.covered.has(today)?today:stepDay(today,-1);while(a.covered.has(cursor)){current++;cursor=stepDay(cursor,-1);}
 const days=keys.map(key=>{const d=parseDay(key);return {key,label:["S","M","T","W","T","F","S"][d.getUTCDay()],date:d.getUTCDate(),status:statusFor(a,key,today),today:key===today}});
 return {today,current,best,todayStatus:statusFor(a,today,today),weekWorkouts:a.sessions.filter(h=>thisWeek.has(h.day)).length,trainingDays:days.filter(x=>x.status==="training").length,restDays:days.filter(x=>x.status==="rest").length,days};
}
export function canMarkRest(s,day,now=Date.now()){
 if(s.active||!validDay(day))return false;const today=trainingDay(s,now);if(day!==today&&day!==stepDay(today,-1))return false;
 const status=dayStatus(s,day,now);return status!=="training"&&status!=="rest";
}
export function markRest(s,day,now=Date.now()){
 if((s.restCheckIns??[]).some(r=>r.day===day))return s;
 if(!canMarkRest(s,day,now))throw Error("Rest can only be logged for today or yesterday, without an active or saved workout on that date.");
 const rests=s.restCheckIns??(s.restCheckIns=[]);if(rests.length>=10000)throw Error("Rest history limit reached.");
 const time=+new Date(now);rests.push({day,recordedAt:time,updatedAt:time,late:day!==trainingDay(s,now)});return s;
}
export function removeRest(s,day,now=Date.now()){
 if(!validDay(day)||day>trainingDay(s,now))throw Error("Invalid rest day.");
 if(s.active)throw Error("Finish your active workout first.");
 if(s.restCheckIns)s.restCheckIns=s.restCheckIns.filter(r=>r.day!==day);return s;
}
const bestSet=sets=>sets.reduce((best,set)=>!best||set.kg>best.kg||(set.kg===best.kg&&set.reps>best.reps)?set:best,null);
function newRecord(before,session,now){
 const previous=new Map(),today=trainingDay(before,now);
 for(const h of before.history.filter(h=>validDay(h.day)&&h.day<=today&&meaningful(h)))for(const st of h.steps){if(st.kind!=="lift"||!st.logs.length)continue;const best=bestSet(st.logs),prior=previous.get(st.choice);if(!prior||best.kg>prior.kg||(best.kg===prior.kg&&best.reps>prior.reps))previous.set(st.choice,best);}
 for(const st of session.steps){if(st.kind!=="lift"||!st.logs.length)continue;const prior=previous.get(st.choice);if(!prior)continue;
  const best=bestSet(st.logs.filter(x=>(x.kg>prior.kg&&x.reps>=prior.reps)||(x.kg===prior.kg&&x.reps>prior.reps)));
  if(best)return {name:optionName(st),kg:best.kg,reps:best.reps,priorKg:prior.kg,priorReps:prior.reps};
 }
 return undefined;
}
// Called only for a durable new finish transition, not on render or sync replay.
export function celebrationFor(before,after,sessionId,now=Date.now()){
 if(before.active?.id!==sessionId||after.active!==null||before.history.some(h=>h.id===sessionId))return null;
 const h=after.history.find(x=>x.id===sessionId);if(!h||!meaningful(h)||!validDay(h.day)||h.day>trainingDay(after,now))return null;
 const b=consistency(before,now),a=consistency(after,now),partial=h.steps.some(st=>st.kind==="lift"?st.logs.length!==st.sets:st.status!=="done");
 const keys=new Set(weekKeys(h.day)),weekly=s=>attendance(s,a.today).sessions.filter(x=>keys.has(x.day)).length;
 const record=newRecord(before,h,now),milestones=[3,7,14,30,60,100];let type=partial?"partial":"normal";
 if(!attendance(before,b.today).sessions.length)type="first";
 else if(milestones.some(n=>b.current<n&&a.current>=n))type="streak";
 else if(weekly(before)<after.pref.weeklyGoal&&weekly(after)>=after.pref.weeklyGoal)type="weekly";
 else if(record)type="record";
 return {type,streak:a.current,weekWorkouts:a.weekWorkouts,sessionWeekWorkouts:weekly(after),sessionWeekIsCurrent:keys.has(a.today),partial,...(record?{record}:{}),...(type==="streak"?{milestone:milestones.filter(n=>b.current<n&&a.current>=n).at(-1)}:{})};
}
