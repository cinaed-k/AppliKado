import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css=readFileSync(new URL('../src/styles.css',import.meta.url),'utf8');

function luminance(hex){
 const rgb=hex.slice(1).match(/.{2}/g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
}
function contrast(foreground,background){
 const a=luminance(foreground),b=luminance(background);
 return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}

test('placeholders use the verified muted token at full opacity on light and dark controls',()=>{
 assert.match(css,/input::placeholder,\s*textarea::placeholder\s*\{\s*color:\s*var\(--muted\);\s*opacity:\s*1;/);
 for(const background of ['#fffef9','#f9fafc','#ffffff'])assert.ok(contrast('#4f5d72',background)>=4.5,`light placeholder on ${background}`);
 for(const background of ['#202a39','#151b27'])assert.ok(contrast('#b6c2d5',background)>=4.5,`dark placeholder on ${background}`);
 assert.match(css,/\.filters select:disabled\{opacity:\.65\}/);
});

test('necessary text-control boundaries and visible focus indicators meet non-text contrast',()=>{
 assert.match(css,/--control-border:\s*#78859a/i);
 assert.match(css,/input:not\(\[type=checkbox\],\[type=radio\],\[type=hidden\]\),\s*select,\s*textarea\s*\{\s*border-color:\s*var\(--control-border\);/);
 assert.match(css,/html\[data-theme=dark\] input:not\(\[type=checkbox\],\[type=radio\],\[type=hidden\]\),\s*html\[data-theme=dark\] select,\s*html\[data-theme=dark\] textarea\s*\{\s*border-color:\s*var\(--control-border\);/);
 assert.ok(/\.filters :is\(input,select\),\s*\.filter-options>div>button,\s*\.match-filters :is\(input,select\),[\s\S]{0,180}border-color:\s*var\(--control-border\);/.test(css),'filter and matching controls use the shared boundary token');
 for(const background of ['#fffef9','#f9fafc','#ffffff','#202a39','#151b27'])assert.ok(contrast('#78859a',background)>=3,`control boundary on ${background}`);
 assert.match(css,/:focus-visible\s*\{\s*outline:\s*3px solid #147caa/);
 assert.match(css,/html\[data-theme=dark\] :focus-visible\s*\{\s*outline-color:\s*#82c7f0/);
 assert.ok(contrast('#147caa','#f9fafc')>=3);
 for(const background of ['#202a39','#344769'])assert.ok(contrast('#82c7f0',background)>=3,`dark focus indicator on ${background}`);
 assert.match(css,/input:user-invalid,\s*textarea:user-invalid\s*\{\s*border-color:\s*#c94343/);
 assert.match(css,/html\[data-theme=dark\] \.filters input:user-invalid,[\s\S]{0,180}border-color:\s*#c94343/);
 for(const background of ['#fffef9','#f9fafc','#202a39','#151b27'])assert.ok(contrast('#c94343',background)>=3,`invalid border on ${background}`);
});

test('dark selected navigation text meets normal-text contrast without changing the verified muted tokens',()=>{
 assert.match(css,/html\[data-theme=dark\]\s*\{[^}]*--blue:\s*#c5d3ff/);
 assert.ok(contrast('#c5d3ff','#344769')>=4.5);
 assert.match(css,/--muted:#4f5d72/);
 assert.match(css,/--muted:#b6c2d5/);
 assert.match(css,/\.nav-person small,\.profile-heading small\{[^}]*color:#536176/);
});

test('editorial chart segments contrast with their light and dark tracks',()=>{
 const light={published:'#3854b5',draft:'#5f719c',scheduled:'#9b6e00',trash:'#637286'};
 const dark={published:'#91a8ff',draft:'#b6c2d5',scheduled:'#e6c75e',trash:'#a9b6c7'};
 const darkTheme=[...css.matchAll(/html\[data-theme=dark\]\s*\{([^}]*)\}/g)].at(-1)?.[1]||'';
 for(const [name,color] of Object.entries(light)){
  assert.ok(new RegExp(`--chart-${name}:\\s*${color}`,'i').test(css),`light ${name} token`);
  assert.ok(contrast(color,'#dce2ec')>=3,`${name} against light chart track`);
  assert.ok(contrast(color,'#ffffff')>=3,`${name} against light panel`);
  assert.ok(new RegExp(`\\.ed-${name} \\{ background: var\\(--chart-${name}\\) !important; \\}`).test(css),`${name} class uses its token`);
 }
 for(const [name,color] of Object.entries(dark)){
  assert.ok(new RegExp(`--chart-${name}:\\s*${color}`,'i').test(darkTheme),`dark ${name} token`);
  assert.ok(contrast(color,'#435169')>=3,`${name} against dark chart track`);
  assert.ok(contrast(color,'#202a39')>=3,`${name} against dark panel`);
 }
});
