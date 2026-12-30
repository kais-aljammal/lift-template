import {readFile,readdir,lstat} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
const root=resolve(import.meta.dirname,'..');
const manifest=JSON.parse(await readFile(join(root,'release-files.json'),'utf8'));
if(!Array.isArray(manifest)||new Set(manifest).size!==manifest.length)throw Error('Invalid release manifest');
const ignored=new Set(['node_modules','dist','.git','.vercel','.wrangler','test-results','playwright-report']);
async function walk(dir,rel=''){let out=[];for(const e of await readdir(dir,{withFileTypes:true})){const f=rel?rel+'/'+e.name:e.name;if(!rel&&ignored.has(e.name))continue;if(e.isSymbolicLink())throw Error('Unexpected symlink: '+f);if(e.isDirectory())out.push(...await walk(join(root,f),f));else out.push(f)}return out}
const actual=(await walk(root)).sort(),expected=[...manifest].sort();
if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error("Release scope mismatch: "+JSON.stringify({extra:actual.filter(x=>!expected.includes(x)),missing:expected.filter(x=>!actual.includes(x))}));
const config=JSON.parse(await readFile(join(root,'config/lift.config.json'),'utf8'));
if(config.brand.name!=='LIFT'||config.brand.displayName!=='Athlete'||config.brand.mark!==''||config.brand.logo!==''||config.features.cloudSync||config.features.backgroundPush||config.music.enabled||config.music.tracks.length||config.hosting.provider!=='static')throw Error('Public upstream must retain generic, local-only, silent defaults');
const secretPatterns=[/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,/\b(?:gh[pousr]_|github_pat_|sk_live_|sk-proj-|AKIA)[A-Za-z0-9_-]{12,}/,/\b(?:dpl|prj|team)_[A-Za-z0-9]{15,}\b/,/https?:\/\/[^\s/]+\.vercel\.app\b/,/\/workspace\/scratch\/|\/home\/agent\/|[A-Za-z]:\\\\Users\\\\/];
let bytes=0;
for(const f of expected){
 const file=join(root,f),st=await lstat(file);if(!st.isFile()||st.isSymbolicLink())throw Error('Non-regular file: '+f);
 if(/\.(m4a|mp3|wav|ogg|zip|sqlite|db|mp4|mov)$/i.test(f))throw Error('Private/media file prohibited: '+f);
 const data=await readFile(file);bytes+=data.length;
 if(f==='.env.example'){if(data.toString().split('\n').some(line=>line.trim()&&!line.startsWith('#')&&!/^[A-Z_]+=$/.test(line)))throw Error('Example environment contains values');}
 if(!/\.(png|webp)$/i.test(f)){const s=data.toString('utf8');if(secretPatterns.some(re=>re.test(s))&&f!=='scripts/audit.mjs')throw Error('Potential sensitive data in '+f)}
}
console.log('Release audit passed: '+expected.length+' exact allowlisted files, '+bytes+' bytes, generic configuration, no bundled media or provider identity.');
