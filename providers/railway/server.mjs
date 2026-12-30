import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
import {CONFIG} from '../../public/config.mjs';
import {headers} from '../../core/headers.mjs';
import {json,memoryDb} from '../../core/snapshot.mjs';
import {makeRouter} from '../../core/router.mjs';
import {sqliteStore} from './db.mjs';
const args=process.argv,flag=k=>args.includes(k)?args[args.indexOf(k)+1]:null,port=Number(flag('--port')??process.env.PORT??4173),host=flag('--host')??process.env.HOST??(process.env.PORT?'0.0.0.0':'127.0.0.1');
const dist=resolve(import.meta.dirname,'../../dist'),env=process.env,cloud=CONFIG.features.cloudSync;
if(cloud&&(!env.LIFT_DATA_DIR||!env.LIFT_PUBLIC_ORIGIN))throw Error('Cloud mode requires LIFT_DATA_DIR (persistent mounted volume) and LIFT_PUBLIC_ORIGIN (your HTTPS origin)');
let origin=cloud?new URL(env.LIFT_PUBLIC_ORIGIN):new URL('http://127.0.0.1:'+port);
if(cloud&&(origin.protocol!=='https:'||origin.pathname!=='/'||origin.search||origin.hash||origin.username||origin.password))throw Error('LIFT_PUBLIC_ORIGIN must be your exact HTTPS origin');
const db=cloud?sqliteStore(env.LIFT_DATA_DIR):null,router=makeRouter({env,stateDb:db?.stateDb??memoryDb(),notifyDb:db?.notifyDb});
const type={'.mjs':'text/javascript; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.m4a':'audio/mp4','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav'};
const server=http.createServer(async(req,res)=>{
 try{
  if(!req.url?.startsWith('/')||req.url.startsWith('//')){res.writeHead(400);return res.end()}
  const u=new URL(req.url,origin);if(u.origin!==origin.origin){res.writeHead(400);return res.end()}
  if(u.pathname.startsWith('/api/')){
   if(!cloud){res.writeHead(404,{...headers,'Cache-Control':'no-store'});return res.end()}
   const h=new Headers();for(const [k,v] of Object.entries(req.headers))if(v!==undefined)h.set(k,Array.isArray(v)?v.join(','):v);
   const r=await router.request(new Request(u,{method:req.method,headers:h,...(['GET','HEAD'].includes(req.method)?{}:{body:req,duplex:'half'})}));
   res.writeHead(r.status,{...headers,...Object.fromEntries(r.headers)});return res.end(await r.text());
  }
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end()}
  const path=decodeURIComponent(u.pathname==='/'?'/index.html':u.pathname);
  if(!/^\/[a-zA-Z0-9][a-zA-Z0-9_./-]*$/.test(path)||path.includes('..')||path.includes('//')||!type[extname(path)]){res.writeHead(404);return res.end()}
  const f=join(dist,path.slice(1)),st=await stat(f);if(!st.isFile()){res.writeHead(404);return res.end()}
  const bytes=await readFile(f);res.writeHead(200,{...headers,'Content-Type':type[extname(path)],'Cache-Control':'no-cache'});return res.end(req.method==='HEAD'?undefined:bytes)
 }catch{res.writeHead(404,{...headers,'Cache-Control':'no-store'});res.end('Not found')}
});
server.listen(port,host,()=>console.log('LIFT app ready on port '+port));
process.on('SIGTERM',()=>server.close(()=>{db?.close();process.exit(0)}));
