import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,readFile,writeFile,cp,mkdir,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {CONFIG} from '../public/config.mjs';
const root=new URL('../',import.meta.url).pathname;
test('clean build supports custom name, monogram, logo, icon, typography and provider choices',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'lift-build-'));
 try{
  for(const f of ['scripts','core','public','config'])await cp(join(root,f),join(dir,f),{recursive:true});
  const cfg=structuredClone(CONFIG);cfg.brand.name='Iron Lab';cfg.brand.mark='M';cfg.brand.displayName='Demo';cfg.brand.logo='/assets/icon.png';cfg.brand.accent='#9BE0FF';cfg.brand.font='rounded';cfg.brand.motion=false;cfg.training.timezone='Pacific/Auckland';cfg.features.streaks=false;cfg.features.bodyWeight=false;
  for(const provider of ['static','vercel','cloudflare','railway']){
   cfg.hosting.provider=provider;cfg.features.cloudSync=provider!=='static';cfg.features.backgroundPush=provider!=='static';cfg.notifications.frequency='hourly';await writeFile(join(dir,'config/lift.config.json'),JSON.stringify(cfg));execFileSync(process.execPath,['scripts/build.mjs'],{cwd:dir,stdio:'pipe'});
   const manifest=JSON.parse(await readFile(join(dir,'dist/manifest.webmanifest'),'utf8')),index=await readFile(join(dir,'dist/index.html'),'utf8'),theme=await readFile(join(dir,'dist/theme.css'),'utf8'),config=await readFile(join(dir,'dist/config.mjs'),'utf8'),sw=await readFile(join(dir,'dist/sw.js'),'utf8'),vercel=JSON.parse(await readFile(join(dir,'vercel.json'),'utf8'));
   assert.equal(manifest.name,'Iron Lab');assert.equal(manifest.icons[0].src,'/assets/icon.png');assert(index.includes('<title>Iron Lab</title>'));assert(theme.includes('#9BE0FF'));assert(theme.includes('animation:none!important'));assert(config.includes('Pacific/Auckland'));assert(sw.includes('Iron Lab'));assert.equal(Boolean(vercel.schedules),provider==='vercel');
   const files=await readdir(join(dir,'dist'));assert(!files.includes('.env.local'));assert(!files.includes('core'));assert(!files.includes('providers'));
  }
 }finally{await rm(dir,{recursive:true,force:true})}
});
