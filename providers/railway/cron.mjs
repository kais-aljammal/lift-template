// Run as a separate short-lived scheduled service, sharing only the owner-provisioned cron secret.
const site=new URL(process.env.LIFT_PUBLIC_ORIGIN??'');
const secret=process.env.LIFT_CRON_SECRET??'';
if(site.protocol!=='https:'||site.pathname!=='/'||site.username||site.password||site.search||site.hash||secret.length<32)throw Error('Configure your exact HTTPS origin and cron secret.');
const r=await fetch(new URL('/api/notify-hourly',site),{headers:{Authorization:'Bearer '+secret},redirect:'error',signal:AbortSignal.timeout(20000)});
if(!r.ok)throw Error('Scheduled request failed: '+r.status);
console.log('Scheduled request accepted.');
