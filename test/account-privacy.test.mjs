import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {accountManagement,accountDeletionForm} from '../src/account.mjs';
import {policyPage} from '../src/enhancements.mjs';
const sql=readFileSync(new URL('../supabase/migrations/202612080011_account_privacy.sql',import.meta.url),'utf8');
const privateAvatars=readFileSync(new URL('../supabase/migrations/202612090012_private_avatars_and_hope_grant.sql',import.meta.url),'utf8');
test('account privacy controls require password and exact confirmation; protect editors',()=>{
 assert.match(accountManagement({role:'student'}),/data-export-account/);
 assert.match(accountManagement({role:'student'}),/data-delete-account/);
 assert.doesNotMatch(accountManagement({role:'editor'}),/data-delete-account/);
 assert.doesNotMatch(accountManagement({role:'student',is_admin:true}),/data-delete-account/);
 assert.match(accountManagement({role:'student',deletion_pending:true}),/Retry account deletion/);
 assert.match(accountDeletionForm(),/type="password"/);assert.match(accountDeletionForm(),/pattern="DELETE"/);
 assert.match(policyPage('privacy'),/JSON export/);
 assert.match(policyPage('privacy'),/temporary links that expire after one hour/);
 assert.match(privateAvatars,/update storage\.buckets set public=false where id='ak-avatars'/i);
 assert.match(privateAvatars,/create policy ak_avatar_read on storage\.objects for select to authenticated using/i);
 assert.match(privateAvatars,/bucket_id='ak-avatars'[\s\S]*active_account\(\)[\s\S]*auth\.uid\(\)/i);
 assert.match(policyPage('privacy'),/photographs are bundled locally/);
 assert.doesNotMatch(policyPage('privacy'),/photographs load from Wikimedia Commons/);
 assert.match(accountDeletionForm(),/id="dialog-description"/);
});
test('export is caller-scoped; deletion preparation only granted to service role',()=>{
 assert.match(sql,/uid uuid := auth.uid\(\)/);
 assert.match(sql,/grant execute on function public.ak_begin_account_deletion\(uuid\) to service_role/);
 assert.match(sql,/revoke all on function public.ak_begin_account_deletion\(uuid\) from public,anon,authenticated/);
 assert.match(sql,/p.role <> 'student' or p.is_admin/);
 assert.match(sql,/active=false,deletion_pending=true/);
 assert.match(sql,/set actor=null where actor=old.id/);
 assert.doesNotMatch(sql,/delete from storage.objects/i);
});
// Execute the real handler with a mocked Supabase client; no actual user or database is modified.
test('delete endpoint validates caller, confirmation and password, then removes only avatar objects before auth deletion',async()=>{
 let handle;let events=[];let mode='success';
 globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'https://example.invalid':k==='SUPABASE_ANON_KEY'?'anon':'admin'},serve:f=>{handle=f;}};
 globalThis.__akMock=(_url,key)=>key==='anon'?{auth:{getUser:async token=>({data:{user:token==='good'?{id:'me',email:'me@example.invalid'}:null}}),signInWithPassword:async()=>{events.push('password');return {data:{user:{id:mode==='wrong'?'other':'me'}}};},signOut:async()=>({})}}:{rpc:async(name,args)=>{events.push([name,args]);return mode==='editor'?{error:{message:'Editorial accounts require project-owner assistance before deletion'}}:{data:['me/avatar.webp']};},storage:{from:bucket=>({remove:async paths=>{events.push([bucket,paths]);return mode==='storage'?{error:{message:'failed'}}:{};}})},auth:{admin:{deleteUser:async(...args)=>{events.push(['delete',...args]);return {};}}}};
 const source=readFileSync(new URL('../supabase/functions/delete-account/index.ts',import.meta.url),'utf8').replace(/^import .*?;$/m,'const createClient = globalThis.__akMock;');
 try{
 await import('data:text/javascript;base64,'+Buffer.from(stripTypeScriptTypes(source)).toString('base64'));
 const call=(body,token='good')=>handle(new Request('https://example.invalid',{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify(body)}));
 const good={password:'password',confirmation:'DELETE',user_id:'other'};
 assert.equal((await call(good,'invalid')).status,401);assert.deepEqual(events,[]);
 assert.equal((await call({...good,confirmation:'delete'})).status,400);assert.deepEqual(events,[]);
 mode='wrong';assert.equal((await call(good)).status,403);assert.deepEqual(events,['password']);events=[];
 mode='editor';assert.equal((await call(good)).status,409);assert.equal(events.length,2);events=[];
 mode='storage';assert.equal((await call(good)).status,503);assert.equal(events.length,3);events=[];
 mode='success';assert.equal((await call(good)).status,200);assert.deepEqual(events,['password',['ak_begin_account_deletion',{p_user:'me'}],['ak-avatars',['me/avatar.webp']],['delete','me',false]]);
 }finally{delete globalThis.Deno;delete globalThis.__akMock;}
});
