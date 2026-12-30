// Isolated private operational record; never stored in a workout snapshot.
const PATH="lift-template-notifications-v1.json";
export function notificationDb(sdk){
 async function read(){
  const r=await sdk.get(PATH,{access:"private",useCache:false});if(!r)return {data:null,etag:null};
  if(r.statusCode!==200||!r.stream||!r.blob?.etag)throw Error("notification storage unavailable");
  const data=JSON.parse(await new Response(r.stream).text());return {data,etag:r.blob.etag};
 }
 async function change(fn){
  for(let i=0;i<4;i++){const cur=await read(),next=fn(cur.data);if(next===undefined)return {ok:false,data:cur.data};
   try{await sdk.put(PATH,JSON.stringify(next),{access:"private",addRandomSuffix:false,contentType:"application/json",cacheControlMaxAge:60,...(cur.etag?{ifMatch:cur.etag}:{allowOverwrite:false})});return {ok:true,data:next}}
   catch(e){if(sdk.BlobPreconditionFailedError&&e instanceof sdk.BlobPreconditionFailedError)continue;if(!cur.etag&&(await read()).etag)continue;throw e}
  }throw Error("notification state changed");
 }
 return {get:async()=>(await read()).data,change}
}
