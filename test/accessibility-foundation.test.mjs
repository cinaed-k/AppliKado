import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL(`../${path}`,import.meta.url),'utf8');
function luminance(hex){const digits=hex.slice(1);const full=digits.length===3?[...digits].map(c=>c+c).join(''):digits;const rgb=full.match(/.{2}/g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]}
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
test('both SPA editions focus the programmatic main landmark only after route changes',()=>{
 const render=read('src/render.mjs'),router=read('src/router.mjs'),offline=read('src/app.mjs'),online=read('online/client.mjs');
 assert.match(render,/<main id="main" tabindex="-1">/);
 assert.match(router,/export function sameRoute\(current,next\)/);
 assert.match(offline,/const changed=!sameRoute\(current,next\)/);
 assert.match(offline,/if\(!changed\)return;/);
 assert.match(offline,/if\(changed&&!dialog\.open\)\$\("#main"\)\.focus\(\{preventScroll:true\}\)/);
 assert.match(online,/const routeChanged=!sameRoute\(current,route\)/);
 assert.match(online,/if\(!routeChanged\)return true;/);
 assert.match(online,/routeChanged&&main\?\.isConnected\)main\.focus\(\{preventScroll:true\}\)/);
 assert.match(offline,/addEventListener\("popstate",\(\)=>navigate\(location\.href,true\)\)/);
 assert.match(online,/addEventListener\("popstate",\(\)=>navigate\(location\.href,\{pop:true\}\)\)/);
 assert.match(offline,/if\(href==="#main"\)[\s\S]{0,220}main\.focus\(\)/);
});
test('shared light-theme muted text and account labels meet AA over all shared light surfaces',()=>{
 const css=read('src/styles.css');
 const muted=css.match(/--muted:#([\da-f]{6})/i)?.[1];
 const account=css.match(/\.nav-person small,\.profile-heading small\{[^}]*color:#([\da-f]{6})/i)?.[1];
 assert.ok(muted);assert.ok(account);
 for(const bg of ['#eef1fa','#f7f8fc','#ffffff'])assert.ok(contrast(`#${muted}`,bg)>=4.5,`${muted} on ${bg}`);
 assert.ok(contrast(`#${account}`,'#ffffff')>=4.5);
 assert.match(css,/html\[data-theme=dark\]\{[^}]*--muted:#b6c2d5/);
 assert.ok(contrast('#b6c2d5','#202a39')>=4.5);
});
