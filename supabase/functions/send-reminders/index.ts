import {createClient} from 'npm:@supabase/supabase-js@2.49.8';
import webpush from 'npm:web-push@3.6.7';
// Only a trusted scheduler may invoke this worker. Never expose these secrets in Vercel browser configuration.
const allowed=(value:string)=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.hash&&/^(fcm\.googleapis\.com|[a-z0-9-]+\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(u.hostname);}catch{return false;}};
type ClaimedPush={endpoint:string;p256dh:string;auth_key:string;event_count:number};
Deno.serve(async req=>{
 const secret=Deno.env.get('AK_PUSH_CRON_SECRET');
 if(req.method!=='POST'||!secret||req.headers.get('x-ak-cron-secret')!==secret)return new Response('Unauthorized',{status:401});
 const pub=Deno.env.get('AK_VAPID_PUBLIC_KEY'),priv=Deno.env.get('AK_VAPID_PRIVATE_KEY'),subject=Deno.env.get('AK_VAPID_SUBJECT');
 if(!pub||!priv||!subject)return new Response('Push configuration missing',{status:503});
 webpush.setVapidDetails(subject,pub,priv);
 const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await db.rpc('ak_push_claim');if(error)return new Response('Unable to claim notifications',{status:500});
 let sent=0,expired=0,failed=0;
 const rows=(data??[]) as ClaimedPush[];
 for(let i=0;i<rows.length;i+=10)await Promise.all(rows.slice(i,i+10).map(async row=>{
  if(!allowed(row.endpoint)){failed++;return;}
  try{await webpush.sendNotification({endpoint:row.endpoint,keys:{p256dh:row.p256dh,auth:row.auth_key}},JSON.stringify({title:'AppliKado',body:'You have new opportunity updates. Open AppliKado to view them.'}),{TTL:3600,timeout:6000,urgency:'normal'});sent++;}
  catch(e){const status=(e as {statusCode?:number}).statusCode;if(status===404||status===410){const result=await db.from('ak_push_devices').delete().eq('endpoint',row.endpoint);if(result.error)failed++;else expired++;}else failed++;}
 }));
 return Response.json({claimed:rows.length,sent,expired,failed});
});
