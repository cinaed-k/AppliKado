import {boundedFetch,sameSubmission} from "../src/reliability.mjs";
import {createClient} from "@supabase/supabase-js";
import {defaults,media,validate,categories,configureMediaOrigin,MEDIA_BUCKET,imagePathPattern,MAX_MEDIA_BYTES} from "../src/catalog.mjs";
function checked({data,error}) { if(error)throw error;return data; }
async function pages(query) {
 const all=[];
 for(let offset=0;;offset+=250){const data=checked(await query().range(offset,offset+249));all.push(...data);if(data.length<250)return all;}
}
export function connect(url,key) {
 const db=createClient(url,key,{global:{fetch:boundedFetch()}});
 configureMediaOrigin(url);
 async function identity(onSession=()=>{},onProfile=()=>{}){
  const {session}=checked(await db.auth.getSession());
  const id=session?.user.id||"";
  onSession(session?.user||null);
  if(!id)return {accountError:false,session:"",users:new Map(),saved:[],applications:[],applicationRecords:[]};
  const profile=checked(await db.from("ak_profiles").select("*").eq("id",id).maybeSingle());
  onProfile({session:id,users:new Map(profile?[[id,profile]]:[])});
  const results=profile?.active?await Promise.allSettled([
   pages(()=>db.from("ak_saved").select("listing_id").eq("user_id",id).order("listing_id")),
   pages(()=>db.from("ak_submissions").select("id,listing_id,title,status,date").eq("user_id",id).eq("kind","Practice application").order("date",{ascending:false}).order("id")),
   pages(()=>db.from("ak_application_tracker").select("submission_id,stage,notes").eq("user_id",id).order("submission_id"))
  ]):[];
  const [saved,applications,tracker]=[0,1,2].map(i=>results[i]?.status==="fulfilled"?results[i].value:[]);
  const accountError=results.some(r=>r.status==="rejected");
  return {accountError,session:id,users:new Map(profile?[[id,profile]]:[]),saved:saved.map(r=>r.listing_id),applications:applications.map(r=>r.listing_id).filter(Boolean),applicationRecords:applications.map(a=>({...a,...(tracker.find(t=>t.submission_id===a.id)||{})}))};
 }
 async function catalog(page,auth,id){
  const cat=categories.find(c=>c[0]===page);
  const editor=page==="cms"&&auth.users.get(auth.session)?.active&&auth.users.get(auth.session)?.role==="editor";
  if(page==="saved"&&!auth.saved.length||page==="cms"&&!editor||!["index","explore","saved","opportunity","cms",...categories.map(c=>c[0])].includes(page))return [];
  if(page==="opportunity"&&!id)return [];
  const query=()=>{
   let q=db.from("ak_opportunities").select("*").order("created_at").order("id");
   if(!editor)q=q.eq("status","published").is("trashed_at",null).or("publish_at.is.null,publish_at.lte."+new Date().toISOString());
   if(cat)q=q.eq("category",cat[2]);
   if(page==="opportunity")q=q.eq("id",id);
   if(page==="saved")q=q.in("id",auth.saved);
   return q;
  };
  const rows=page==="index"?checked(await query().gte("deadline",new Date(Date.now()+8*3600000).toISOString().slice(0,10)).limit(30)):await pages(query);
  validate(rows);return rows;
 }
 async function site(){
  const values=await pages(()=>db.from("ak_site_values").select("*").order("kind").order("id"));
  const state={settings:{...defaults},media:{...media}};
  for(const item of values){const target=item.kind==="setting"?state.settings:state.media;if(Object.hasOwn(target,item.id))target[item.id]=item.value;}
  return state;
 }
 async function editorial(){const [people,submissions]=await Promise.all([pages(()=>db.from("ak_profiles").select("*").order("id")),pages(()=>db.from("ak_submissions").select("*").order("id"))]);const [metrics,history]=await Promise.all([db.rpc("ak_editor_metrics").then(checked),db.from("ak_listing_history").select("id,listing_id,actor,action,occurred_at,snapshot").order("id",{ascending:false}).limit(100).then(checked)]);return {users:new Map(people.map(p=>[p.id,p])),submissions,metrics,history};}
 async function listing(row,id,revision){
  const table=db.from("ak_opportunities");if(row)validate([row]);
  if(revision==null){if(!row)throw Error("Listing unavailable.");checked(await table.insert(row));return;}
  const changed=checked(await (row?table.update(row):table.delete()).eq("id",id).eq("revision",revision).select("id"));
  if(!changed.length)throw Error("Another editor changed this listing. Reload before saving.");
 }
 return {identity,catalog,site,editorial,listing,auth:db.auth,
  async exportAccount(){return checked(await db.rpc("ak_export_my_data"));},
  async deleteAccount(password,confirmation){const {data,error}=await db.functions.invoke("delete-account",{body:{password,confirmation}});if(error){let message="Could not complete account deletion. Check your account or contact the project team.";try{const body=await error.context?.json();if(typeof body?.message==="string")message=body.message;}catch{/* Keep the generic fallback when the function error body is unreadable. */}throw Error(message);}if(data?.ok!==true)throw Error("Deletion was not confirmed. Check your account before retrying.");},
  async pushRegister(sub){checked(await db.rpc('ak_push_register',{p_endpoint:sub.endpoint,p_p256dh:sub.keys?.p256dh,p_auth:sub.keys?.auth}));},
  async pushRemove(endpoint){checked(await db.rpc('ak_push_remove',{p_endpoint:endpoint}));},
  async pushRemoveAll(){checked(await db.rpc('ak_push_remove_all'));},
  async pushStatus(endpoint){return checked(await db.rpc('ak_push_status',{p_endpoint:endpoint}));},
  async contentBackup(){return checked(await db.rpc("ak_content_backup"));},
  async mediaAudit(){return pages(()=>db.rpc("ak_media_inventory").order("path"));},
  async avatarUrl(path){if(!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/.test(path||''))return '';const {signedUrl}=checked(await db.storage.from('ak-avatars').createSignedUrl(path,3600));return signedUrl;},
  async avatar(blob,id){if(blob.type!=='image/webp'||blob.size>MAX_MEDIA_BYTES)throw Error('Invalid image.');const path=id+'/'+crypto.randomUUID()+'.webp';checked(await db.storage.from('ak-avatars').upload(path,blob,{contentType:'image/webp',upsert:false}));checked(await db.rpc('ak_set_avatar',{p_path:path}));return path;},
  async view(id){checked(await db.rpc("ak_record_view",{p_id:id}));},
  async preferences(location){checked(await db.rpc("ak_set_preferences",{p_location:location}));},
  async track(id,user,stage,notes){checked(await db.from("ak_application_tracker").upsert({submission_id:id,user_id:user,stage,notes},{onConflict:"user_id,submission_id"}));},
  async password(email,password,name,register){return checked(register?await db.auth.signUp({email,password,options:{data:{display_name:name},emailRedirectTo:new URL("/login.html",location.origin).href}}):await db.auth.signInWithPassword({email,password}));},
  async recovery(email){checked(await db.auth.resetPasswordForEmail(email,{redirectTo:new URL("/reset-password",location.origin).href}));},
  async reset(password){checked(await db.auth.updateUser({password}));},
  async google(){checked(await db.auth.signInWithOAuth({provider:"google",options:{redirectTo:new URL("/login.html",location.origin).href}}));},

  async updateProfile(data){const row=checked(await db.rpc("ak_save_my_profile",data));const profile=Array.isArray(row)?row[0]:row;if(!profile?.id)throw Error("Profile update did not return an account.");return profile;},
  async uploadImage(blob){
   if(blob.type!=="image/webp"||blob.size<1||blob.size>MAX_MEDIA_BYTES)throw Error("Invalid image size or format.");
   const path=crypto.randomUUID()+".webp";
   if(!imagePathPattern.test(path))throw Error("Invalid image path.");
   checked(await db.storage.from(MEDIA_BUCKET).upload(path,blob,{contentType:"image/webp",cacheControl:"31536000",upsert:false}));
   return path;
  },
  async email(email,name,register){checked(await db.auth.signInWithOtp({email,options:{shouldCreateUser:register,emailRedirectTo:new URL("/login.html",location.origin).href,...(register?{data:{display_name:name}}:{})}}));},
  async signOut(){checked(await db.auth.signOut({scope:"local"}));},
  async save(id,user,enabled){const q=db.from("ak_saved");checked(enabled?await q.upsert({user_id:user,listing_id:id},{onConflict:"user_id,listing_id",ignoreDuplicates:true}):await q.delete().eq("user_id",user).eq("listing_id",id));},
  async submit(row){
   const result=await db.from("ak_submissions").insert(row).select("id,listing_id,title,status,date").single();
   if(result.error?.code==="23505"&&row.id){
    const existing=checked(await db.from("ak_submissions").select("id,kind,listing_id,title,name,message,status,date").eq("id",row.id).maybeSingle());
    if(sameSubmission(existing,row))return existing;
   }
   return checked(result);
  },
  async review(id,status){checked(await db.from("ak_submissions").update({status}).eq("id",id).select("id").single());},
  async user(id,role,active){checked(await db.from("ak_profiles").update({role,active}).eq("id",id).select("id").single());},
  async values(rows){checked(await db.from("ak_site_values").upsert(rows));}
 };
}
