const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const str=(x,max=80)=>typeof x==='string'&&x.length<=max&&!/[\u0000-\u001f\u007f]/.test(x);
const num=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const int=(v,min,max)=>Number.isInteger(v)&&num(v,min,max);
const luminance=x=>{const v=x.slice(1).match(/../g).map(y=>parseInt(y,16)/255).map(y=>y<=.04045?y/12.92:((y+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
const hex=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const asset=x=>typeof x==='string'&&/^\/[a-zA-Z0-9][a-zA-Z0-9_./-]*\.(png|webp|jpe?g|svg|mp3|m4a|ogg|wav)$/i.test(x)&&!x.includes('..')&&!x.includes('//');
const id=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(x);
const keys=(x,ks)=>obj(x)&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k));
const unique=arr=>new Set(arr).size===arr.length;
const message=x=>str(x,100)&&x.trim().length>0;
export function validateConfig(c){
 check(keys(c,['schema','brand','training','notifications','music','features','hosting'])&&c.schema===1,'Invalid top-level configuration');
 const b=c.brand,t=c.training,n=c.notifications,m=c.music,f=c.features,h=c.hosting;
 check(keys(b,['name','mark','displayName','tagline','logo','icon','background','accent','rest','backgroundColor','surface','text','font','motion']),'Invalid branding configuration');
 check(str(b.name,24)&&b.name.trim()&&str(b.mark,3)&&str(b.displayName,24)&&b.displayName.trim()&&str(b.tagline,90),'Invalid name, mark or tagline');
 check((b.logo===''||asset(b.logo)&&/\.(png|webp|jpe?g)$/i.test(b.logo))&&asset(b.icon)&&/\.png$/i.test(b.icon)&&asset(b.background)&&/\.(png|webp|jpe?g)$/i.test(b.background),'Use an existing local artwork path; the icon must be PNG');
 check(['accent','rest','backgroundColor','surface','text'].every(k=>hex(b[k]))&&['system','rounded','mono','humanist'].includes(b.font)&&typeof b.motion==='boolean','Invalid appearance settings');
 check(luminance(b.accent)>=.31&&contrast(b.text,b.backgroundColor)>=4.5&&contrast(b.text,b.surface)>=4.5&&luminance(b.backgroundColor)<.16&&luminance(b.surface)<.20,'Choose a bright accent and contrasting dark-theme surfaces/text');
 check(keys(t,['timezone','restSeconds','weeklyGoal','routines'])&&int(t.restSeconds,15,600)&&int(t.weeklyGoal,1,7),'Invalid training settings');
 if(t.timezone!=='auto'){check(str(t.timezone,100),'Invalid timezone');new Intl.DateTimeFormat('en',{timeZone:t.timezone})}
 check(Array.isArray(t.routines)&&t.routines.length>=1&&t.routines.length<=12&&unique(t.routines.map(r=>r?.id)),'Invalid routines');
 for(const r of t.routines){
  check(id(r.id)&&str(r.name,40)&&r.name.trim()&&Array.isArray(r.steps)&&r.steps.length>=1&&r.steps.length<=60&&unique(r.steps.map(s=>s?.id)),'Invalid routine');
  for(const s of r.steps){check(id(s.id)&&['lift','cycle','stretch'].includes(s.kind),'Invalid exercise');
   if(s.kind==='lift'){check(Array.isArray(s.options)&&s.options.length>=1&&s.options.length<=12&&unique(s.options.map(o=>o?.id))&&s.options.every(o=>id(o.id)&&str(o.name,100)&&o.name.trim())&&str(s.muscle,100)&&int(s.sets,1,12)&&int(s.min,1,100)&&int(s.max,s.min,100),'Invalid lift')}
   else check(str(s.name,100)&&s.name.trim()&&int(s.minutes,0,180)&&(s.kind==='stretch'?s.minutes===0:s.minutes>0),'Invalid timed step');
  }
 }
 check(keys(n,['tone','frequency','startHour','endHour','dailyHour','intervalHours','messages'])&&['gentle','coach','direct'].includes(n.tone)&&['daily','hourly','off'].includes(n.frequency)&&int(n.startHour,0,23)&&int(n.endHour,n.startHour,23)&&int(n.dailyHour,n.startHour,n.endHour)&&int(n.intervalHours,1,12),'Invalid notification schedule');
 check(keys(n.messages,['training','checkin','idle','restTimer','cycleTimer','restDay','achievement','test']),'Invalid notification messages');
 for(const k of ['training','checkin','idle'])check(Array.isArray(n.messages[k])&&n.messages[k].length>=1&&n.messages[k].length<=24&&n.messages[k].every(message),'Invalid notification copy');
 for(const k of ['restTimer','cycleTimer','restDay','achievement','test'])check(message(n.messages[k]),'Invalid notification copy');
 check(keys(m,['enabled','volume','tracks'])&&typeof m.enabled==='boolean'&&num(m.volume,0,.7)&&Array.isArray(m.tracks)&&m.tracks.length<=10&&m.tracks.every(x=>asset(x)&&/\.(mp3|m4a|ogg|wav)$/i.test(x)),'Invalid music settings');
 check(keys(f,['cloudSync','backgroundPush','streaks','celebrations','bodyWeight'])&&Object.values(f).every(x=>typeof x==='boolean')&&(!f.backgroundPush||f.cloudSync),'Invalid feature settings');
 check(keys(h,['provider'])&&['static','vercel','cloudflare','railway'].includes(h.provider)&&!(h.provider==='static'&&(f.cloudSync||f.backgroundPush)),'Cloud features need a backend provider');
 return c;
}
