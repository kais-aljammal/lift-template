import {randomBytes} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import * as webpush from 'web-push';
const keys=webpush.generateVAPIDKeys(),rand=()=>randomBytes(32).toString('base64url');
const values={LIFT_SESSION_SECRET:rand(),LIFT_PAIR_CODE:rand(),LIFT_CRON_SECRET:rand(),LIFT_VAPID_PUBLIC:keys.publicKey,LIFT_VAPID_PRIVATE:keys.privateKey};
values.CRON_SECRET=values.LIFT_CRON_SECRET;
const path=new URL('../.env.local',import.meta.url);
await writeFile(path,Object.entries(values).map(([k,v])=>k+'='+v).join('\n')+'\n',{mode:0o600,flag:'wx'});
console.log('Created .env.local with private credentials (not printed). Set LIFT_PUBLIC_ORIGIN and LIFT_VAPID_SUBJECT for your own HTTPS deployment; never commit this file.');
