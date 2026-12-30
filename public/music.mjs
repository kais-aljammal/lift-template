// Optional local owner-provided audio only. No sound, URL, or external provider is bundled.
import {CONFIG} from './config.mjs';
const tracks=CONFIG.music.enabled?CONFIG.music.tracks:[],level=CONFIG.music.volume,key='lift-template.music.enabled.v1';
let enabled=false;try{enabled=tracks.length>0&&localStorage.getItem(key)==='on'}catch{}
let audio,ctx,gain,source,index=0,playing=false,loading=false,error=false,unlocked=false;
const subscribers=new Set();
export const musicState=()=>({enabled,playing,loading,error,ready:!!audio,unlocked});
const emit=()=>{for(const f of subscribers)try{f(musicState())}catch{}};
export function subscribeMusic(f){subscribers.add(f);return()=>subscribers.delete(f)}
function persist(){try{localStorage.setItem(key,enabled?'on':'off')}catch{}}
function player(){if(audio)return audio;audio=new Audio();audio.preload='none';audio.volume=level;audio.src=tracks[index];audio.loop=tracks.length===1;audio.addEventListener('playing',()=>{playing=true;loading=false;error=false;emit()});audio.addEventListener('pause',()=>{playing=false;emit()});audio.addEventListener('error',()=>{playing=false;loading=false;error=true;emit()});audio.addEventListener('ended',()=>{if(!enabled||tracks.length<2)return;index=(index+1)%tracks.length;audio.src=tracks[index];play()});return audio}
async function play(){if(!enabled||!tracks.length)return;const a=player();loading=true;error=false;emit();try{const C=window.AudioContext||window.webkitAudioContext;if(C&&!ctx){try{ctx=new C();gain=ctx.createGain();gain.gain.value=level;source=ctx.createMediaElementSource(a);source.connect(gain);gain.connect(ctx.destination);a.volume=1}catch{ctx?.close().catch(()=>{});ctx=null;a.volume=level}}if(ctx?.state==='suspended')await ctx.resume();if(!enabled)return;await a.play();unlocked=true}catch{loading=false;playing=false;error=true;emit()}}
export function unlockMusic(){if(enabled&&!playing&&!loading)play()}
export function autoMusic(){if(enabled)play()}
export function toggleMusic(){if(!tracks.length)return;enabled=!enabled;persist();if(enabled)play();else{audio?.pause();playing=false;loading=false;emit()}}
