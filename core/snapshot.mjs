import {validate} from "../public/model.mjs";
export const MAX_BYTES=1800000;
export const headers={"Cache-Control":"no-store","Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff"};
export const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers});
const isId=s=>typeof s==="string"&&/^[a-zA-Z0-9-]{10,100}$/.test(s);
async function readBody(req){
 const len=Number(req.headers.get("Content-Length")??0);if(len>MAX_BYTES)throw Error("too_large");
 if(!req.body)throw Error("invalid");
 let n=0;const rd=req.body.getReader(),chunks=[];for(;;){const {done,value}=await rd.read();if(done)break;n+=value.length;if(n>MAX_BYTES){await rd.cancel();throw Error("too_large")}chunks.push(value)}const buf=new Uint8Array(n);let i=0;for(const c of chunks){buf.set(c,i);i+=c.length;}return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(buf));
}
export async function snapshot(req,db,{demo=false}={}){
 const url=new URL(req.url);
 if(req.method==="GET"){const v=await db.get();return json({...v,...(demo?{demo:true}:{})})}
 if(req.method!=="PUT")return json({error:"method_not_allowed"},405);
 if(req.headers.get("Origin")!==url.origin)return json({error:"origin"},403);
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get("Content-Type")??""))return json({error:"content_type"},415);
 let body;try{body=await readBody(req)}catch(e){return json({error:e.message==="too_large"?"too_large":"invalid_json"},e.message==="too_large"?413:400)}
 if(!body||!Number.isSafeInteger(body.rev)||body.rev<0||!isId(body.changeId)||!validate(body.data))return json({error:"invalid_snapshot"},400);
 const current=await db.get();
 if(current.changeId===body.changeId){if(current.rev===body.rev+1&&JSON.stringify(current.data)===JSON.stringify(body.data))return json(current);return json({error:"mutation_id_reused"},409)}
 const applied=await db.cas(body.rev,body.changeId,body.data);
 if(!applied)return json(await db.get(),409);
 return json({rev:body.rev+1,changeId:body.changeId,data:body.data});
}
export function memoryDb(){let data={rev:0,changeId:null,data:null};return {get:async()=>structuredClone(data),cas:async(rev,id,state)=>{if(data.rev!==rev)return false;data={rev:rev+1,changeId:id,data:structuredClone(state)};return true}}}
