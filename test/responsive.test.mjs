import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendar} from '../src/enhancements.mjs';
import {editorialDashboard} from '../src/editorial-dashboard.mjs';
const read = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('split-view click behavior uses the same breakpoint as the stylesheet',()=>{
 const css=read('src/styles.css'), client=read('online/client.mjs');
 assert.match(css,/@media \(min-width: 1100px\)/);
 assert.match(css,/@media \(width < 1100px\)/);
 assert.match(client,/matchMedia\('\(min-width:1100px\)'\)/);
 assert.doesNotMatch(client,/matchMedia\('\(min-width:900px\)'\)/);
});
test('mobile calendar dates link to their agenda without removing desktop event links',()=>{
 const row={id:'r',title:'An open opportunity',deadline:'2099-04-18',category:'Internship',organization:'Example',status:'published'};
 const html=calendar([row],'2099-04');
 assert.match(html,/class="calendar-day-jump tone-internship" href="#agenda-2099-04-18" aria-label="View 1 deadline on 2099-04-18"/);
 assert.match(html,/id="agenda-2099-04-18"/);
 assert.match(html,/class="calendar-event tone-internship" href="\/opportunity\?id=r"/);
 assert.doesNotMatch(calendar([row],'2099-03'),/class="calendar-day-jump/);
});
test('14-day editorial chart keeps readable date labels in a keyboard-scrollable region',()=>{
 const days=Array.from({length:14},(_,i)=>({day:`2026-12-${String(i+1).padStart(2,'0')}`,count:i}));
 const html=editorialDashboard({online:true,rows:[],submissions:[],metrics:{daily_views:days}});
 const css=read('src/styles.css');
 assert.match(html,/class="ed-trend-scroll" role="region" aria-label="Scrollable 14-day analytics" tabindex="0"/);
 assert.equal((html.match(/class="ed-day"/g)||[]).length,14);
 const chartLabel=html.match(/role="img" aria-label="([^"]*)"/)?.[1]||'';
 for(const day of days){assert.ok(html.includes(day.day.slice(5)));assert.ok(chartLabel.includes(`${day.day}: ${day.count}`));}
 assert.match(css,/\.ed-trend-scroll\{[^}]*overflow-x:auto/);
 assert.match(css,/\.ed-trend\{[^}]*min-width:560px/);
 assert.match(css,/\.ed-day small\{font-size:\.72rem\}/);
 assert.doesNotMatch(css,/\.ed-day:nth-child\(even\) small\{visibility:hidden\}/);
});
