import {makeRouter} from '../../core/router.mjs';
import {d1State,d1Notifications} from './db.mjs';
import {headers} from '../../core/headers.mjs';
const router=env=>makeRouter({env,stateDb:d1State(env.DB),notifyDb:d1Notifications(env.DB)});
export default {
 async fetch(req,env){
  if(new URL(req.url).pathname.startsWith('/api/'))return router(env).request(req);
  const res=await env.ASSETS.fetch(req),h=new Headers(res.headers);
  for(const [k,v] of Object.entries(headers))h.set(k,v);
  h.set('Cache-Control','no-cache');
  return new Response(res.body,{status:res.status,headers:h})
 },
 async scheduled(_event,env,ctx){ctx.waitUntil(router(env).scheduled())}
};
