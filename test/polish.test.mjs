import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {searchItems} from '../src/polish.mjs';
import {profileCompletion,profileCompletionCard,applicationList} from '../src/account.mjs';
import {emptyArt,emptyState,defaults,media} from '../src/catalog.mjs';
import {homeAccountAction,header,resultBody} from '../src/public.mjs';
import {notificationsPage,calendar} from '../src/enhancements.mjs';
import {deadlineContent} from '../src/info.mjs';
const row={id:'published',title:'Design internship',organization:'Studio Example',category:'Internship',status:'published',summary:'Design and résumé skills',tags:['creative'],deadline:'2099-04-01'};
test('search ranks published titles, includes organizations and excludes hidden listings',()=>{
 const rows=[row,{...row,id:'draft',status:'draft',title:'Hidden Design'},{...row,id:'trash',trashed_at:'2026-01-01',title:'Trashed Design'},{...row,id:'future',publish_at:'2099-01-01',title:'Future Design'}];
 const items=searchItems(rows,'design');assert.equal(items[0].href,'/opportunity?id=published');assert.ok(items.every(x=>!/(draft|trash|future)/.test(x.href)));assert.ok(searchItems(rows,'Studio Example').some(x=>x.href==='/organizations?name=Studio%20Example'));assert.ok(searchItems(rows,'resume').some(x=>x.href==='/opportunity?id=published'));
});
test('search offers member shortcuts only for appropriate editions',()=>{assert.ok(!searchItems([],'profile').some(x=>x.href==='/profile'));assert.ok(searchItems([],'profile',{member:true,online:true}).some(x=>x.href==='/profile'));assert.ok(!searchItems([],'profile',{member:true,online:false}).some(x=>x.href==='/profile'));assert.ok(searchItems([],'saved',{member:true,online:false}).some(x=>x.href==='/saved'));});
test('profile score measures only six preferences, does not require an avatar',()=>{assert.equal(profileCompletion({name:'A'}).percent,17);assert.equal(profileCompletion({name:' ',interests:[]}).percent,0);const u={name:'A',university:'QCU',course:'CS',year_level:'1st year',preferred_location:'Quezon City',interests:['Internship']};assert.equal(profileCompletion(u).percent,100);assert.match(profileCompletionCard(u),/100% complete/);assert.match(profileCompletionCard(u,true),/empty-profile.webp/);});
test('six image assets are bundled, decorative and path-safe',()=>{for(const kind of ['saved','applications','notifications','search','calendar','profile']){assert.ok(existsSync(new URL('../src/media/empty-'+kind+'.webp',import.meta.url)));assert.match(emptyArt(kind),/alt=""/);}assert.match(emptyArt('../brand-primary'),/empty-search.webp/);assert.match(emptyState('<script>','body'),/&lt;script&gt;/);});
test('appropriate empty illustrations and account action are retained',()=>{const s={online:true,session:'u',saved:[],rows:[],settings:defaults,media,applicationRecords:[],users:new Map([['u',{name:'Student',active:true}]])};assert.match(resultBody([],s,true),/empty-saved.webp/);assert.match(resultBody([],s,false),/empty-search.webp/);assert.match(applicationList([]),/empty-applications.webp/);assert.match(notificationsPage(s),/empty-notifications.webp/);assert.match(calendar([],'2099-04'),/empty-calendar.webp/);assert.match(deadlineContent(s),/empty-calendar.webp/);assert.match(homeAccountAction(s),/My dashboard/);assert.match(header(s),/data-global-search/);});
test('online build includes search module and retains original exports',()=>{const build=readFileSync(new URL('../online/build.mjs',import.meta.url),'utf8');assert.match(build,/"toolkit","polish"/);const client=readFileSync(new URL('../online/client.mjs',import.meta.url),'utf8');assert.match(client,/installGlobalSearch\(\{getRows:publicCatalog/);assert.match(client,/homeAccountAction/);});
