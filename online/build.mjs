import {readFile,writeFile,mkdir,cp,rm} from "node:fs/promises";
import {existsSync} from "node:fs";
import {fileURLToPath} from "node:url";

import {brand,esc,defaults,media,categories,campusImages,validate} from "../src/catalog.mjs";
import {home,header,directory,loadingResults,footer} from "../src/public.mjs";
import {publicRoutes} from "../src/render.mjs";
const root=new URL("../",import.meta.url);
if(existsSync(new URL(".env",root)))process.loadEnvFile(fileURLToPath(new URL(".env",root)));
const key=process.env.SUPABASE_PUBLISHABLE_KEY?.trim()||"";
const url=new URL(process.env.SUPABASE_URL||"https://missing.invalid");
if(!process.env.SUPABASE_URL||url.username||url.password||url.pathname!=="/"||url.search||url.hash||!(url.protocol==="https:"||(["localhost","127.0.0.1"].includes(url.hostname)&&url.protocol==="http:")))throw Error("Set SUPABASE_URL in .env or the hosting build environment.");
if(!/^sb_publishable_[A-Za-z0-9_-]{12,}$/.test(key)||key.includes("REPLACE_ME"))throw Error("Set a valid SUPABASE_PUBLISHABLE_KEY. Only browser publishable keys are accepted.");
const seededRows=JSON.parse(await readFile(new URL("src/opportunities.json",root),"utf8"));
validate(seededRows);
await Promise.all(Object.values(campusImages).map(({file})=>readFile(new URL("src/media/"+file,root))));
const dist=new URL("dist/",root);
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
for(const dir of ["fonts","media"])await cp(new URL("src/"+dir,root),new URL(dir,dist),{recursive:true});
await cp(new URL("src/styles.css",root),new URL("styles.css",dist));
// Transform the original presentation for the live bundle without changing offline files.
const words={
 "public":[['"Demo login"','"Sign in"'],['Your shortlist stays in this browser.','Your shortlist follows your account.']],
 "info":[['Changes are stored on this device.','The editorial team manages the shared directory.']],
 "admin":[['Browser-local CMS','AppliKado CMS'],['Demo editor · Changes affect this browser only.','Published updates are shared with visitors.'],['Demo users','Accounts'],['Demo user management','Account management'],['The built-in editor stays available for the classroom walkthrough.','Manage student and editor access.'],['Current or built-in editor','Current editor'],['Update persona','Update account'],['Demo role','Account role']]
};
// Use native browser modules and the official browser distribution of Supabase JS.
// No platform-specific bundler or runtime CDN is required.
await mkdir(new URL("online/",dist),{recursive:true});
await mkdir(new URL("src/",dist),{recursive:true});
for(const name of ["catalog","public","filter","info","admin","validation","router","uploads","account","enhancements","toolkit","polish","cms-tools","reliability","editorial-dashboard","push","motion","opportunity-content","keyboard"]){
 let source=await readFile(new URL("src/"+name+".mjs",root),"utf8");
 for(const [before,after] of words[name]||[])source=source.replaceAll(before,after);
 await writeFile(new URL("src/"+name+".mjs",dist),source);
}
const vendor=await readFile(new URL("node_modules/@supabase/supabase-js/dist/umd/supabase.js",root),"utf8");
await writeFile(new URL("online/supabase.mjs",dist),vendor.replace(/\/\/# sourceMappingURL=.*$/m,"")+"\nexport const createClient = supabase.createClient;\n");
const backend=await readFile(new URL("online/backend.mjs",root),"utf8");
await writeFile(new URL("online/backend.mjs",dist),backend.replace('"@supabase/supabase-js"','"./supabase.mjs"'));
await cp(new URL("online/client.mjs",root),new URL("online/client.mjs",dist));
await writeFile(new URL("online.mjs",dist),'import "./online/client.mjs";\n');

const guest={online:true,rows:[],saved:[],settings:defaults,media,users:new Map(),session:"",submissions:[],loading:true,authState:"pending",page:"index"};
function shell(page,id=""){
 const title=categories.find(c=>c[0]===page)?.[1]||({index:"Find your next opportunity",explore:"Explore opportunities",saved:"Saved opportunities",opportunity:"Opportunity details",login:"Sign in",register:"Create an account",cms:"Editorial desk",contact:"Contact",about:"About",faq:"FAQs"}[page]);
 const dir=page==="explore"||categories.some(c=>c[0]===page);
 const content=page==="index"?home(guest):dir?directory(page,guest):'<section class="wrap page"><h1 class="shell-title">'+esc(title)+'</h1>'+loadingResults("Checking access and loading content…")+'</section>';
 return '<!doctype html><html lang="en-PH"><head><meta charset="utf-8"><base href="/"><script>try{document.documentElement.dataset.theme=localStorage.getItem("ak.theme")==="dark"?"dark":"light";}catch{}if(!["/","/index","/index.html"].includes(location.pathname))document.documentElement.dataset.deepLink="true";</script><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+' | AppliKado</title><link rel="stylesheet" href="styles.css"><link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#1b1558"><meta name="description" content="Discover scholarships, internships and other opportunities for Filipino students."><meta property="og:site_name" content="AppliKado"><link rel="icon" type="image/png" sizes="64x64" href="media/favicon.png"><link rel="apple-touch-icon" href="media/app-192.png"></head><body data-page="'+esc(page)+'" data-id="'+esc(id)+'" data-url="'+esc(url.origin)+'" data-key="'+esc(key)+'" data-push-key="'+esc(process.env.AK_VAPID_PUBLIC_KEY||"")+'" data-google="'+(process.env.ENABLE_GOOGLE_AUTH==="true")+'"><a class="skip" href="#main">Skip to content</a><header>'+header(guest)+'</header><div id="warning" role="alert"></div><main id="main" tabindex="-1">'+content+'<noscript>Enable JavaScript to browse online opportunities.</noscript></main><footer>'+footer+'</footer><dialog id="dialog" aria-labelledby="dialog-title"></dialog><div id="toast" role="status"></div><script type="module" src="online.mjs"></script><script type="module" src="src/motion.mjs"></script></body></html>';
}
await writeFile(new URL("index.html",dist),shell("index"));
for(const {path,html} of publicRoutes(seededRows,{
 online:true,
 publicConfig:{
  url:url.origin,
  key,
  pushKey:process.env.AK_VAPID_PUBLIC_KEY||"",
  google:process.env.ENABLE_GOOGLE_AUTH==="true"
 }
})){
 const output=new URL(path,dist);await mkdir(new URL("./",output),{recursive:true});await writeFile(output,html);
}
// Static hosts can use this marker to identify the single-page build.
await writeFile(new URL("_redirects",dist),"/* /index.html 200\n");
await cp(new URL("src/manifest.webmanifest",root),new URL("manifest.webmanifest",dist));
await cp(new URL("src/sw.js",root),new URL("sw.js",dist));
await cp(new URL("src/offline.html",root),new URL("offline.html",dist));
console.log("Online edition ready in dist/ with pre-rendered public routes.");
