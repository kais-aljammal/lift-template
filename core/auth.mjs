import {createHmac,timingSafeEqual,randomBytes} from "node:crypto";
const name="__Host-lift_template_session",age=60*60*24*90;
const sign=(key,msg)=>createHmac("sha256",key).update(msg).digest("base64url");
const validKey=k=>typeof k==="string"&&k.length>=32&&k.length<=128;
const eq=(a,b)=>{const x=Buffer.from(a??""),y=Buffer.from(b??"");return x.length===y.length&&timingSafeEqual(x,y)};
export function pairCodeValid(key,candidate){return validKey(key)&&typeof candidate==="string"&&candidate.length<=128&&eq(sign(key,candidate.trim()),sign(key,key))}
export function issueSession(key,now=Date.now()){if(!validKey(key))throw Error("Not configured");const p=String(Math.floor(now/1000)+age)+"."+randomBytes(18).toString("base64url");return p+"."+sign(key,p)}
export function sessionValid(req,key,now=Date.now()){
 if(!validKey(key))return false;
 const cookie=req.headers.get("cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="))?.slice(name.length+1);if(!cookie||cookie.length>200)return false;
 const [exp,nonce,sig,...extra]=cookie.split(".");if(extra.length||!/^\d{10,12}$/.test(exp)||!/^[A-Za-z0-9_-]{24}$/.test(nonce??"")||!sig||Number(exp)<=Math.floor(now/1000)||Number(exp)>Math.floor(now/1000)+age+60)return false;
 return eq(sig,sign(key,exp+"."+nonce));
}
export async function pair(req,key,accessCode){
 const headers={"Cache-Control":"no-store","Content-Type":"application/json","X-Content-Type-Options":"nosniff"};
 const out=(error,status)=>new Response(JSON.stringify({error}),{status,headers});
 if(req.method!=="POST")return out("method",405);
 if(req.headers.get("origin")!==new URL(req.url).origin)return out("origin",403);
 if(Number(req.headers.get("content-length")??0)>512)return out("body",413);
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get("content-type")??""))return out("content_type",415);
 let raw;try{
  const reader=req.body?.getReader();if(!reader)return out("body",400);
  let length=0,bytes=[];for(;;){const r=await reader.read();if(r.done)break;length+=r.value.length;if(length>512){await reader.cancel();return out("body",413)}bytes.push(r.value)}
  raw=JSON.parse(Buffer.concat(bytes.map(x=>Buffer.from(x))).toString("utf8"));
 }catch{return out("body",400)}
 if(!validKey(key)||!validKey(accessCode)||key===accessCode||!pairCodeValid(accessCode,raw?.code))return out("Invalid access code",403);
 return new Response(JSON.stringify({ok:true}),{headers:{...headers,"Set-Cookie":name+"="+issueSession(key)+"; Max-Age="+age+"; Path=/; Secure; HttpOnly; SameSite=Strict"}});
}
