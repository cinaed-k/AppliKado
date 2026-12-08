import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {header,home,directory,directoryRows,guestGate,results} from '../src/public.mjs';
import {defaults,media} from '../src/catalog.mjs';
import {snapshot} from '../src/store.mjs';
import {safeNext,authError,validateForm} from '../src/validation.mjs';
const rows=JSON.parse(await readFile(new URL('./fixtures/legacy-opportunities.json',import.meta.url),'utf8'));
const guest={rows,settings:defaults,media,users:new Map(),session:'',saved:[rows[0].id]};
test('guest navigation and direct saved page never reveal a saved list',()=>{
 assert.doesNotMatch(header(guest),/class="savedlink"/);
 assert.match(header(guest),/Sign up/);
 assert.match(directory('saved',guest),/Create an account/);
 assert.doesNotMatch(directory('saved',guest),/class="listing"/);
 assert.equal(directoryRows('saved',guest).length,0);
 assert.match(results([rows[0]],guest),/aria-pressed="false"/);
});
test('signed-in navigation and saved page expose only the account shortlist',()=>{
 const s={...guest,session:'user',users:new Map([['user',{id:'user',name:'Student',active:true}]])};
 assert.match(header(s),/class="savedlink"/);
 assert.deepEqual(directoryRows('saved',s).map(r=>r.id),[rows[0].id]);
});
test('loading state keeps landing, directory form, and local results placeholder',()=>{
 const s={...guest,rows:[],saved:[],loading:true};
 assert.match(home(s),/hero-search/);assert.match(home(s),/home-featured/);assert.match(home(s),/Loading opportunities/);
 const html=directory('explore',s);
 assert.match(html,/id="filters"/);assert.match(html,/id="output" aria-busy="true"/);assert.match(html,/directory-tabs/);assert.doesNotMatch(html,/class="listing"/);
});
test('return destinations are restricted to safe same-site routes',()=>{
 const base='https://applikado.example/login.html';
 assert.equal(safeNext('/explore.html?query=design',base),'/explore.html?query=design');
 assert.equal(safeNext('https://evil.example/explore.html',base),'');
 assert.equal(safeNext('//evil.example/explore.html',base),'');
 assert.equal(safeNext('javascript:alert(1)',base),'');
 assert.equal(safeNext('/login.html',base),'');
});
test('blank trimmed values fail, valid values pass',()=>{
 let validity='';const el={value:'   ',required:true,minLength:2,maxLength:160,setCustomValidity:v=>validity=v};
 const form={querySelectorAll:()=>[el],reportValidity:()=>!validity};
 assert.equal(validateForm(form),false);assert.match(validity,/spaces/);el.value='Student';assert.equal(validateForm(form),true);
});
test('OTP and duplicate application errors are actionable',()=>{
 assert.match(authError({message:'Signups not allowed for otp'}),/Create an account/);
 assert.match(authError({code:'23505'}),/already submitted/);
});
test('offline bookmarks are private to each demo persona',()=>{
 const data=new Map([['applikado.v2.saved:student/'+rows[0].id,'true'],['applikado.v2.saved:editor/'+rows[1].id,'true'],['applikado.v2.saved:'+rows[2].id,'true']]);
 const storage={get length(){return data.size;},key:i=>[...data.keys()][i],getItem:k=>data.get(k)};
 assert.deepEqual(snapshot(rows,storage).saved,[]);
 data.set('applikado.v2.session:',JSON.stringify('student'));
 assert.deepEqual(snapshot(rows,storage).saved,[rows[0].id]);
 data.set('applikado.v2.session:',JSON.stringify('editor'));
 assert.deepEqual(snapshot(rows,storage).saved,[rows[1].id]);
});
