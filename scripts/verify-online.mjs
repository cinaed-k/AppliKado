import {readFile,readdir,access} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('dist');
const html=await readFile(resolve(root,'index.html'),'utf8');
assert.match(html,/src="online\.mjs"/);
for(const name of ['online.mjs','online/client.mjs','online/backend.mjs','online/supabase.mjs','src/reliability.mjs','src/push.mjs','src/editorial-dashboard.mjs','sw.js','styles.css','manifest.webmanifest'])await access(resolve(root,name));
for(const dir of ['src','online'])for(const file of await readdir(resolve(root,dir))){if(!file.endsWith('.mjs')||file==='supabase.mjs')continue;const path=resolve(root,dir,file),source=await readFile(path,'utf8');for(const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*)["'](\.\.?\/[^"']+)["']/g))await access(resolve(dirname(path),match[1]));}
console.log('Online build files and relative module imports verified.');
