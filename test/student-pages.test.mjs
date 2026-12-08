import test from 'node:test';
import assert from 'node:assert/strict';
import {header,footer} from '../src/public.mjs';
import {info,upcomingRows} from '../src/info.mjs';
import {parseRoute,routeTitle} from '../src/router.mjs';
import {defaults,media} from '../src/catalog.mjs';
const base={online:true,rows:[],settings:defaults,media,users:new Map(),session:'',saved:[],page:'index'};
test('saved link is stable from restored session through loaded bookmarks',()=>{
 const member={...base,session:'uid',authState:'member',accountName:'Student'};
 const a=header(member);assert.match(a,/class="savedlink"/);assert.match(a,/class="mobile-saved"/);
 assert.doesNotMatch(a,/Sign in|Sign up/);
 const verified={...member,users:new Map([['uid',{name:'Student',active:true,role:'student'}]])};
 assert.equal(header(verified),header({...verified,saved:['a','b','c']}));
 assert.doesNotMatch(header({...verified,users:new Map([['uid',{active:false}]])}),/class="savedlink"|class="mobile-saved"/);
 assert.doesNotMatch(header({...base,authState:'guest',saved:['a']}),/class="savedlink"|class="mobile-saved"/);
});
test('nav removes redundant categories and keeps Explore active on category and detail routes',()=>{
 for(const page of ['scholarships','opportunity']){
  const html=header({...base,page});assert.match(html,/href="explore.html" aria-current="page"/);assert.doesNotMatch(html,/cat-menu|Categories/);
 }
 for(const route of ['deadlines','resources','about']){assert.match(header(base),new RegExp(route+'\\.html'));assert.match(footer,new RegExp(route+'\\.html'));assert.equal(parseRoute('/'+route).page,route);assert.equal(parseRoute('/'+route+'.html').href,'/'+route);assert.ok(routeTitle(route));}
});
test('About and resources provide student context without claiming institutional endorsement',()=>{
 const about=info('about',base);assert.doesNotMatch(about,/<figcaption/);assert.match(about,/alt="Quezon City University campus/);assert.match(about,/CC BY-SA 4.0/);for(const term of ['Quezon City University','SBCS1A','Computer Science','not an official QCU service','fictional','Stock photography is illustrative'])assert.ok(about.includes(term));
 const resources=info('resources',base);for(const term of ['résumé','interview','Application checklist','Verify before applying'])assert.ok(resources.includes(term));
 assert.match(info('faq',base),/available when you sign in on another device/);assert.match(info('faq',{...base,online:false}),/stored in this browser/);
});
test('deadlines exclude closed and draft records and sort chronologically',()=>{
 const make=(id,deadline,status='published')=>({id,title:id,deadline,status,category:'Internship',organization:'Sample',location:'Quezon City',image:'campus'});
 const rows=[make('later','2099-03-01'),make('closed','2000-01-01'),make('draft','2099-01-01','draft'),make('soon','2099-02-03')];
 assert.deepEqual(upcomingRows(rows).map(r=>r.id),['soon','later']);
 const html=info('deadlines',{...base,rows});assert.match(html,/February 2099/);assert.match(html,/March 2099/);assert.ok(html.indexOf('listing-soon')<html.indexOf('listing-later'));assert.doesNotMatch(html,/listing-closed|listing-draft/);
 assert.match(info('deadlines',{...base,loading:true}),/Loading upcoming deadlines/);assert.match(info('deadlines',base),/No upcoming deadlines/);
});
