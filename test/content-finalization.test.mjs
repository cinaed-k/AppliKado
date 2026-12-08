import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validate,sourceStatus,resourceLinks,sourceResources,listingPhoto,campusPhoto,campusCredit,defaults,media} from '../src/catalog.mjs';
import {detail,directory,homeFeatured} from '../src/public.mjs';
import {info,upcomingRows} from '../src/info.mjs';
import {searchItems} from '../src/polish.mjs';
import {organizationPage} from '../src/enhancements.mjs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const rows=JSON.parse(read('src/opportunities.json'));
const old=JSON.parse(read('test/fixtures/legacy-opportunities.json'));
const state={online:true,rows,settings:defaults,media,session:'',users:new Map(),saved:[],applications:[]};
test('real catalog has complete records and source review, distinct from legacy demo IDs',()=>{
 validate(rows);assert.equal(rows.length,8);assert.ok(rows.every(r=>r.id.startsWith('real-')&&r.source_url.startsWith('https://')&&r.source_checked_at.startsWith('2026-12-08')&&r.status==='published'));assert.ok(rows.every(r=>!old.some(x=>x.id===r.id)));assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
});
test('migration uses same real content, archives exact unchanged legacy rows, and does not delete records',()=>{
 const sql=read('supabase/migrations/202612080008_real_content.sql');assert.deepEqual(JSON.parse(sql.match(/\$ak_real\$([\s\S]+?)\$ak_real\$/)[1]),rows);assert.deepEqual(JSON.parse(sql.match(/\$ak_old\$([\s\S]+?)\$ak_old\$/)[1]),old);assert.match(sql,/set status='draft'/i);assert.match(sql,/o\.summary is not distinct from r\.summary/);assert.match(sql,/o\.source_checked_at is null/);assert.match(sql,/cardinality\(o\.image_paths\)/);assert.match(sql,/on conflict \(id\) do nothing/);assert.doesNotMatch(sql,/\b(delete from|truncate|drop table|update public\.ak_profiles|update public\.ak_submissions)\b/i);
});
test('source-linked detail uses the official source and retains distinctly labeled practice action',()=>{const r=rows[2];for(const online of [false,true]){const html=detail(r.id,{...state,online});assert.ok(html.includes(r.source_url));assert.match(html,/Visit official source|View official notice/);assert.match(html,/Practice application|Deadline passed/);assert.match(html,/do not reach the organizer/);assert.doesNotMatch(html,/11:59 pm Manila time/);}assert.equal(sourceStatus({source_url:'javascript:alert(1)'}),'No official source provided');});
test('source resources are links with no fictional dates or calendar rows',()=>{assert.equal(sourceResources.length,11);assert.ok(sourceResources.every(r=>r.url.startsWith('https://')&&!Object.hasOwn(r,'deadline')));const html=resourceLinks('courses');assert.match(html,/TESDA Online Program/);assert.match(html,/UP Open University MODeL/);assert.doesNotMatch(html,/Benilde|CineMilenia/);assert.match(directory('courses',state),/official-resources/);assert.match(info('resources',state),/QC Scholars/);assert.ok(searchItems([], 'TESDA').some(r=>r.detail.includes('Official resource')));assert.ok(upcomingRows(rows).every(r=>r.deadline));});
test('real location photos render locally with attribution and uploaded media can override them',()=>{assert.match(campusPhoto('qcu'),/src="\/media\/location-qcu\.jpg"/);assert.doesNotMatch(campusPhoto('qcu'),/upload\.wikimedia\.org/);assert.match(campusPhoto('qcu'),/this\.src='\/media\/campus\.webp'/);assert.match(campusCredit('qcu'),/Gdfrdymldo1999/);assert.match(campusCredit('benilde'),/CC BY-SA 4.0/);assert.match(listingPhoto(rows[0]),/src="\/media\/location-benilde\.jpg"/);assert.match(listingPhoto(rows[7]),/src="\/media\/location-sanjuan\.jpg"/);assert.doesNotMatch(listingPhoto({...rows[0],organization:'Other'}),/wikimedia/);assert.doesNotMatch(campusPhoto('https://evil.invalid'),/evil/);});
test('public pages hide drafts and feature only currently open opportunities',()=>{const draft={...rows[0],status:'draft',title:'Archived fake item',deadline:'2099-01-01'},live={...rows[2],deadline:'2099-01-01'};assert.doesNotMatch(organizationPage([draft],null),/Archived fake item|Benilde/);assert.doesNotMatch(homeFeatured({...state,rows:[draft,live]}),/Archived fake item/);assert.match(homeFeatured({...state,rows:[draft,live]}),/BI and Automation Intern/);assert.doesNotMatch(upcomingRows([draft]).join('') ,/Archived fake item/);});
