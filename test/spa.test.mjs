import test from 'node:test';
import assert from 'node:assert/strict';
import {parseRoute,routeTitle,sameRoute} from '../src/router.mjs';
import {header} from '../src/public.mjs';
import {safeNext} from '../src/validation.mjs';
const base='https://applikado.example/';
const guest={users:new Map(),session:'',saved:[],page:'index'};
test('clean paths and legacy links resolve to the same virtual route',()=>{
 assert.equal(parseRoute('/explore.html?query=design',base).href,'/explore?query=design');
 assert.equal(parseRoute('/listing-test-id.html',base).href,'/opportunity?id=test-id');
 assert.equal(parseRoute('/login.html#access_token=example',base).page,'login');
 assert.equal(parseRoute('/cms?tab=drafts',base).params.get('tab'),'drafts');
 assert.equal(parseRoute('/profile',base).page,'profile');
 assert.equal(routeTitle('profile'),'Your profile');
});
test('route equality ignores query ordering but detects relevant query and listing changes',()=>{
 const first=parseRoute('/explore?query=design&category=Scholarship',base);
 const reordered=parseRoute('/explore?category=Scholarship&query=design',base);
 const changedQuery=parseRoute('/explore?query=internship&category=Scholarship',base);
 assert.equal(sameRoute(first,reordered),true);
 assert.equal(sameRoute(first,changedQuery),false);
 assert.equal(sameRoute(parseRoute('/opportunity?id=real-benilde-honors-2027',base),parseRoute('/opportunity?id=real-benilde-hope-2027',base)),false);
 assert.equal(sameRoute(first,parseRoute('/about',base)),false);
});
test('reject external, asset and unknown route destinations',()=>{
 for(const href of ['https://other.example/explore','/assets/test.js','/unknown','/nested/explore'])assert.equal(parseRoute(href,base),null);
 assert.equal(safeNext('/opportunity?id=test-id',base),'/opportunity?id=test-id');
 assert.equal(safeNext('/profile',base),'');
});
test('initial pending auth never flashes login, signup or saved links',()=>{
 const html=header({...guest,authState:'pending'});
 assert.match(html,/Checking account/);assert.doesNotMatch(html,/Sign in|Sign up|class="savedlink"/);
 assert.doesNotMatch(header({...guest,authState:'error'}),/Sign in|Sign up/);
});
test('resolved session displays identity before account data and never displays guest buttons',()=>{
 const html=header({...guest,authState:'member',session:'uid',accountName:'Kenth'});
 assert.match(html,/Kenth/);assert.match(html,/My profile/);assert.match(html,/class="savedlink"/);assert.doesNotMatch(html,/Sign in|Sign up/);
});
test('verified member sees appropriate role links and signout',()=>{
 const state={...guest,authState:'member',session:'uid',saved:['one'],users:new Map([['uid',{name:'A Student',role:'student',active:true}]])};
 assert.match(header(state),/class="savedlink"/);assert.match(header(state),/Sign out/);assert.doesNotMatch(header(state),/Editorial desk/);
 state.users.get('uid').role='editor';assert.match(header(state),/Editorial desk/);
});
