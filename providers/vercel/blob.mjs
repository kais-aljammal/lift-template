import {validate} from "../../public/model.mjs";
const FILE="lift-template-state-v1.json";
const empty=()=>({rev:0,changeId:null,data:null});
export function blobDb(sdk){
 const {get,put,head,BlobPreconditionFailedError}=sdk;
 async function read(){
  const result=await get(FILE,{access:"private",useCache:false});if(!result)return {value:empty(),etag:null};
  if(result.statusCode!==200||!result.stream||!result.blob?.etag)throw Error("Unreadable cloud snapshot");
  const value=JSON.parse(await new Response(result.stream).text());
  if(!Number.isSafeInteger(value.rev)||value.rev<1||typeof value.changeId!=="string"||!validate(value.data))throw Error("Invalid cloud snapshot");
  return {value,etag:result.blob.etag}
 }
 return {get:async()=>(await read()).value,cas:async(rev,id,data)=>{const cur=await read();if(cur.value.rev!==rev)return false;
 const next={rev:rev+1,changeId:id,data};
 try{await put(FILE,JSON.stringify(next),{access:"private",addRandomSuffix:false,contentType:"application/json",cacheControlMaxAge:60,...(cur.etag?{ifMatch:cur.etag}:{allowOverwrite:false})});return true}
 catch(e){if(BlobPreconditionFailedError&&e instanceof BlobPreconditionFailedError)return false;
  if(!cur.etag){const reread=await read();if(reread.value.rev!==rev)return false}
  throw e}}
 }
}
