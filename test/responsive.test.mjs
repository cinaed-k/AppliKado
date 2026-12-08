import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {calendar} from '../src/enhancements.mjs';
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
