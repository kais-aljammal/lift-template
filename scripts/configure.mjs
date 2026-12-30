import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {validateConfig} from '../core/config-schema.mjs';
const path=resolve(import.meta.dirname,'../config/lift.config.json'),c=JSON.parse(await readFile(path,'utf8')),args=process.argv.slice(2);
if(args[0]==='--help'||!args.length){console.log('npm run configure -- --provider static|vercel|cloudflare|railway [--cloud] [--push]\nEdit config/lift.config.json for branding, routines and copy. No deployment or billing changes are performed.');process.exit(0)}
const i=args.indexOf('--provider');if(i<0||!args[i+1])throw Error('Provide --provider');const allowed=new Set(['--provider',args[i+1],'--cloud','--push']);if(args.some(a=>!allowed.has(a)))throw Error('Unknown option');
c.hosting.provider=args[i+1];c.features.cloudSync=args.includes('--cloud')||args.includes('--push');c.features.backgroundPush=args.includes('--push');validateConfig(c);await writeFile(path,JSON.stringify(c,null,2)+'\n');console.log('Updated configuration for '+c.hosting.provider+'; run npm run build. No provider resources created.');
