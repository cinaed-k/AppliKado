import {dashboard,dashboardStats,dashboardRecommendations,dashboardDeadlines,dashboardRecent,applicationList,applicationsPage,profilePage} from "../src/account.mjs";
import {connect} from "./backend.mjs";
import {esc,btn,sectionTitle,categories,closed,defaults,media,option} from "../src/catalog.mjs";
import {home,homeFeatured,header,directory,detail,filtered,resultBody,directoryRows,guestGate,loadingResults} from "../src/public.mjs";
import {info,field,area} from "../src/info.mjs";
import {cms} from "../src/admin.mjs";
import {validateForm,authError,safeNext} from "../src/validation.mjs";
import {prepareImages,previewMedia,clearPreviews,installImageFallback} from "../src/uploads.mjs";
import {parseRoute,routeTitle,rewriteLinks} from "../src/router.mjs";
const $=selector=>document.querySelector(selector);
installImageFallback(document);
let initial=parseRoute(location.href,location.href)||parseRoute("/",location.href),page=initial.page,params=initial.params;
document.body.dataset.page=page;document.body.dataset.id=initial.id;
const service=connect(document.body.dataset.url,document.body.dataset.key);
let state={online:true,rows:[],settings:{...defaults},media:{...media},saved:[],applications:[],applicationRecords:[],accountLoading:true,recent:[],session:"",users:new Map(),submissions:[],loading:true,authState:"pending",page},working=false,formRevision,timer,routeVersion=0,identityReady=false,identityPromise,identityVersion=0;
let catalogCache=null,catalogTask=null;
const publicDir=p=>p!=="saved"&&isDir(p);
const staticPage=p=>["about","resources","faq"].includes(p);
const filters={};
const filterKeys=["query","category","location","sort"];
function readFilters(){for(const k of filterKeys)filters[k]=params.get(k)||"";}
readFilters();
const isDir=p=>p==="explore"||p==="saved"||categories.some(c=>c[0]===p);
const active=()=>state.users.get(state.session)?.active===true;
const currentUrl=()=>location.pathname+location.search;
function toast(message){$("#toast").textContent=message;clearTimeout(timer);timer=setTimeout(()=>$("#toast").textContent="",4000);}
function pane(title,body){return '<section class="wrap page prose">'+sectionTitle("AppliKado",title)+body+'</section>';}
function authLink(kind){return kind+".html?next="+encodeURIComponent(currentUrl());}
function askAuth(action){
 formDialog("Sign in to continue",'<p>'+esc(action)+' is available to registered students. Create a free account or sign in to pick up where you left off.</p><div class="actions auth-actions">'+btn(authLink("login"),"Sign in")+'<a class="secondary-button" href="'+esc(authLink("register"))+'">Create an account</a></div>');
}
async function membership(action){
 if(!identityReady)await (identityPromise||loadIdentity());
 if(!state.session){askAuth(action);return false;}
 if(!active())throw Error("Your account is inactive or unavailable. Contact the editorial team.");return true;
}
const accountPages=["dashboard","profile","applications"];
function authPage(){
 const user=state.users.get(state.session);
 if(state.session&&!user)return pane("Your account",'<p>Your account profile is unavailable. Please retry or contact the editorial team.</p><button data-retry>Retry</button><button data-logout>Sign out</button>');
 if(user)return pane("Your account",'<p>Signed in as <strong>'+esc(user.name)+'</strong> · '+esc(user.role)+'</p><div class="actions">'+(user.active?btn("saved.html","Saved opportunities"):"<p>This account is inactive.</p>")+(user.active&&user.role==="editor"?btn("cms.html","Editorial desk"):"")+'<button data-logout>Sign out</button></div>');
 const reg=page==="register",next=safeNext(params.get("next"),location.href),suffix=next?"?next="+encodeURIComponent(next):"";
 return '<section class="wrap page auth-layout"><div class="auth-aside"><p class="eyebrow">Your next step</p><h1>Make opportunity<br>yours.</h1><p>Save programs you love, practise applying and keep your shortlist across devices.</p><img src="media/studio.webp" alt="Students collaborating at a library table"></div><div class="auth-card"><p class="eyebrow">Student account</p><h2>'+(reg?"Create your account":"Welcome back")+'</h2><p>Enter your email to receive a secure sign-in link. No password needed.</p><form class="stack" id="email">'+(reg?'<label>Display name<input name="name" required minlength="2" maxlength="160" autocomplete="name" placeholder="Your name"></label>':"")+'<label>Email address<input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@example.com"></label><button class="button">Email my sign-in link</button></form><p class="form-note">'+(reg?'Already registered? <a href="login.html'+esc(suffix)+'">Sign in</a>':'New to AppliKado? <a href="register.html'+esc(suffix)+'">Create an account</a>')+'</p></div></section>';
}
function formDialog(title,body){const d=$("#dialog");d.innerHTML='<h2 id="dialog-title">'+esc(title)+'</h2>'+body+'<form method="dialog"><button autofocus>Cancel</button></form>';rewriteLinks(d);if(!d.open)d.showModal();}
let previousNav="";
function updateHeader(){state.page=page;const nav=header(state);if(previousNav!==nav){const open=$("header details[open]")?.className;$("header").innerHTML=nav;rewriteLinks($("header"));previousNav=nav;if(open){const d=$("header details."+open.split(" ")[0]);if(d)d.open=true;}}}
function syncFilterControls(){
 const f=$("#filters");if(!f)return;
 const cat=categories.find(c=>c[0]===page);
 for(const k of filterKeys){const el=f.elements.namedItem(k);if(!el)continue;if(k==="category"){el.disabled=!!cat;el.value=cat?.[2]||filters.category;}else if(k!=="location")el.value=filters[k]||(k==="sort"?"soon":"");}
 const loc=f.elements.namedItem("location");
 const locations=[...new Set(directoryRows(page,state).map(r=>r.location))].sort();
 if(filters.location&&!locations.includes(filters.location))locations.push(filters.location);
 loc.innerHTML=option("","All locations")+locations.map(v=>option(v,v,filters.location)).join("");
}
function output(){
 const el=$("#output");if(!el)return;
 el.setAttribute("aria-busy",String(state.loading));
 if(state.loading)return;
 el.innerHTML=resultBody(filtered(directoryRows(page,state),filters),state,page==="saved");rewriteLinks(el);
}
function directoryShell(){
 if(page==="saved"&&!identityReady){$("#main").innerHTML=pane("Your saved opportunities",loadingResults("Loading your shortlist…"));return;}
 if(page==="saved"&&!active()){$("#main").innerHTML=guestGate("Your saved opportunities","Sign in or create an account to access your own shortlist.");for(const a of $("#main").querySelectorAll('a[href="login.html"],a[href="register.html"]'))a.href=authLink(a.getAttribute("href").split(".")[0]);return;}
 if(!$("#filters")){$("#main").innerHTML=directory(page,state,filters);const panel=$("#filters details");if(panel)panel.open=!matchMedia("(max-width:650px)").matches;}
 else{
  const cat=categories.find(c=>c[0]===page);$(".directory-page h1").textContent=cat?.[1]||(page==="saved"?"Saved opportunities":"Explore opportunities");
  $(".directory-page .description").textContent=cat?.[3]||(page==="saved"?"Your personal shortlist, all in one place.":"Find programs by interest, location or field. All sample listings are fictional.");
  document.querySelectorAll(".directory-tabs a").forEach(a=>{if(parseRoute(a.href,location.href)?.page===page)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
 }
 syncFilterControls();
 if(state.loading){$("#output").setAttribute("aria-busy","true");$("#output").innerHTML=loadingResults();}else output();
}
function renderContent(){
 updateHeader();const member=state.users.get(state.session);let content;
 if(page==="index"){
  if(!$("#home-featured"))$("#main").innerHTML=home(state);
  $("#hero-intro").textContent=state.settings.intro;$("#home-featured").innerHTML=state.loading?loadingResults():homeFeatured(state);return;
 }
 if(isDir(page)){directoryShell();return;}
 if(page==="opportunity"){
  const id=document.body.dataset.id||params.get("id");content=detail(id,state);
  if(state.applications.includes(id))content=content.replace(/<button class="button" data-apply="[^"]*"[^>]*>.*?<\/button>/,'<button class="button" disabled>Application submitted</button>');
  document.title=(state.rows[0]?.title||"Opportunity details")+" | AppliKado";
 }else if(accountPages.includes(page)){
  if(!state.session)content=guestGate("Your student space","Sign in to access your dashboard, profile and applications.");
  else if(!member?.active)content=authPage();
  else content=page==="dashboard"?dashboard(state):page==="applications"?applicationsPage(state):profilePage(state);
 }else if(page==="login"||page==="register")content=authPage();
 else if(page==="cms"){
  formRevision=state.rows.find(r=>r.id===params.get("id"))?.revision;
  content=member?.active&&member.role==="editor"?cms(state,params):state.session?pane("Editor access required",'<p>Only authorized editors can manage the shared directory.</p>'+btn("login.html","View account")):guestGate("Editorial desk","Sign in with an authorized editor account to manage listings.");
 }else if(page==="contact")content=member?.active?pane("Message the editors",'<form class="stack" id="contact">'+field("Display name","name",member.name)+field("Subject","title")+area("Message","message")+'<button class="button">Send message</button></form>'):guestGate("Message the editors","Sign in or create an account before sending a message to the editorial team.");
 else content=info(page,state);
 $("#main").innerHTML=content;
 // Keep a safe same-site destination on account-gate links.
 if(!active()&&["saved","contact","cms",...accountPages].includes(page))for(const a of $("#main").querySelectorAll('a[href="login.html"],a[href="register.html"]'))a.href=authLink(a.getAttribute("href").split(".")[0]);
}
function render(){renderContent();rewriteLinks($("main"));}
function readRecent(id){try{return JSON.parse(localStorage.getItem("applikado.recent."+id)||"[]").filter(v=>typeof v==="string").slice(0,5);}catch{return [];}}
function trackRecent(id){if(!state.session||!id)return;state.recent=[id,...readRecent(state.session).filter(v=>v!==id)].slice(0,5);try{localStorage.setItem("applikado.recent."+state.session,JSON.stringify(state.recent));}catch{}}
function refreshDashboard(){if(page!=="dashboard"||!$("#dashboard-stats"))return;for(const [id,html] of [["dashboard-stats",dashboardStats(state)],["dashboard-recs",dashboardRecommendations(state)],["dashboard-deadlines",dashboardDeadlines(state)],["dashboard-apps",state.accountLoading?'<p role="status">Loading applications…</p>':applicationList((state.applicationRecords||[]).slice(0,3))],["dashboard-recent",dashboardRecent(state)]]){const el=$("#"+id);if(el){el.innerHTML=html;rewriteLinks(el);}}}
let profilePromise;
function loadIdentity(){
 const version=++identityVersion;identityReady=false;state.accountLoading=true;
 let resolveProfile,rejectProfile;profilePromise=new Promise((resolve,reject)=>{resolveProfile=resolve;rejectProfile=reject;});profilePromise.catch(()=>{});
 if(!state.session)state.authState="pending";updateHeader();
 const task=service.identity(user=>{
  if(version!==identityVersion)return;
  const id=user?.id||"";
  if(id!==state.session){state.users=new Map();state.saved=[];state.applications=[];state.applicationRecords=[];state.recent=[];}
  state.session=id;state.accountEmail=user?.email||"";state.recent=id?readRecent(id):[];if(!id)resolveProfile();state.accountName=user?.user_metadata?.display_name||user?.email?.split("@")[0]||"Your account";state.authState=id?"member":"guest";updateHeader();
 },profile=>{if(version===identityVersion){Object.assign(state,profile);updateHeader();resolveProfile();}}).then(auth=>{
  if(version===identityVersion){Object.assign(state,auth);state.accountLoading=false;identityReady=true;resolveProfile();state.authState=auth.session?"member":"guest";updateHeader();}return auth;
 }).catch(error=>{rejectProfile(error);if(version===identityVersion){identityPromise=undefined;identityReady=false;state.authState="error";updateHeader();}throw error;});
 identityPromise=task;task.catch(()=>{});return task;
}
function publicCatalog(){
 if(catalogCache&&Date.now()-catalogCache.at<60000)return Promise.resolve(catalogCache.rows);
 if(!catalogTask)catalogTask=service.catalog("explore",state,"").then(rows=>{catalogCache={rows,at:Date.now()};return rows;}).finally(()=>{catalogTask=null;});
 return catalogTask;
}
function pageShell(){
 if(page==="index"){$("#main").innerHTML=home(state);}
 else if(publicDir(page))directoryShell();
 else if(staticPage(page)||page==="deadlines")render();
 else $("#main").innerHTML=pane(routeTitle(page),loadingResults("Loading content…"));
 rewriteLinks($("main"));
}
async function loadRoute({reloadIdentity=false}={}){
 const version=++routeVersion,p=page,id=document.body.dataset.id||params.get("id");
 state.loading=true;state.rows=[];$("#warning").textContent="";
 if(isDir(p)&&p!=="saved")directoryShell();
 if(p==="saved"&&identityReady)directoryShell();
 if(p==="saved"&&!identityReady)$("#main").innerHTML=pane("Your saved opportunities",loadingResults("Checking your account…"));
 if(p==="index"&&$("#home-featured"))$("#home-featured").innerHTML=loadingResults();
 try{
  if(reloadIdentity||!identityPromise)loadIdentity();
  const authTask=identityPromise;
  if(staticPage(p)){state.loading=false;return;}
  if(accountPages.includes(p)){
   const catalogResult=p==="dashboard"?publicCatalog().then(rows=>({rows}),error=>({error})):Promise.resolve({rows:[]});
   await profilePromise;if(version!==routeVersion)return;
   if(!state.session||!active()){state.loading=false;render();return;}
   if(p==="profile"){state.loading=false;render();return;}
   render();
   const accountUpdate=authTask.then(()=>{if(version===routeVersion){if(p==="dashboard")refreshDashboard();else render();}});
   const catalogUpdate=catalogResult.then(result=>{if(version!==routeVersion)return;state.loading=false;if(result.error){$("#warning").textContent="Recommendations unavailable. Try refreshing.";state.rows=[];}else state.rows=result.rows;refreshDashboard();});
   await Promise.all([accountUpdate,catalogUpdate]);return;
  }
  if(p==="deadlines"){
   const rows=await publicCatalog();if(version!==routeVersion)return;Object.assign(state,{rows,loading:false});render();return;
  }
  // Public catalog requests do not wait for account or CMS data.
  const authNeeded=["saved","cms"].includes(p);
  const rowsTask=authNeeded?authTask.then(()=>service.catalog(p,state,id)):publicDir(p)?publicCatalog():p==="opportunity"&&catalogCache&&Date.now()-catalogCache.at<60000&&catalogCache.rows.some(r=>r.id===id)?Promise.resolve(catalogCache.rows.filter(r=>r.id===id)):service.catalog(p,state,id);
  const publicResults=p==="index"||(isDir(p)&&p!=="saved");
  if(publicResults){const rows=await rowsTask;if(version!==routeVersion)return;Object.assign(state,{rows,loading:false});render();}
  const [rows]=await Promise.all([rowsTask,authTask]);
  if(version!==routeVersion)return;
  Object.assign(state,{rows,loading:false});
  if(p==="cms"&&active()&&state.users.get(state.session)?.role==="editor"){
   const data=await service.editorial();if(version!==routeVersion)return;Object.assign(state,data);
  }
  if((p==="login"||p==="register")&&active()){
   let next=safeNext(params.get("next"),location.href);try{next=next||safeNext(sessionStorage.getItem("applikado.auth.next"),location.href);sessionStorage.removeItem("applikado.auth.next");}catch{}
   navigate(next||"/dashboard",{replace:true});return;
  }
  if(p==="opportunity"&&state.rows.length)trackRecent(id);
  if(publicResults){updateHeader();document.querySelectorAll("[data-save]").forEach(b=>{const saved=state.saved.includes(b.dataset.save);b.setAttribute("aria-pressed",String(saved));const r=state.rows.find(r=>r.id===b.dataset.save);b.setAttribute("aria-label",(saved?"Unsave ":"Save ")+(r?.title||"opportunity"));});}else render();
 }catch(error){
  if(version!==routeVersion)return;const hadRows=!state.loading;state.loading=false;
  if(hadRows&&(p==="index"||isDir(p)&&p!=="saved")){identityReady=false;$("#warning").textContent="Account data is unavailable. You can still browse; reload before signing in or saving.";return;}
  const message=esc(authError(error));const retry='<div class="empty error-state" role="alert"><h2>Could not load this content</h2><p>'+message+'</p><button data-retry>Try again</button></div>';
  const region=isDir(p)?$("#output"):p==="index"?$("#home-featured"):p==="deadlines"?$("#deadline-results"):null;
  if(region){region.setAttribute("aria-busy","false");region.innerHTML=retry;if(p==="deadlines")$(".deadline-summary span").textContent="Directory unavailable";}else $("#main").innerHTML=pane("Content unavailable",retry);
 }
}
function navigate(href,{replace=false,pop=false}={}){
 const route=parseRoute(href,document.baseURI);if(!route)return;
 clearPreviews();
 const previous=page,keepDirectory=publicDir(previous)&&publicDir(route.page)&&$("#filters");
 if(!pop){if(replace)history.replaceState(null,"",route.href);else if(route.href!==location.pathname+location.search+location.hash)history.pushState(null,"",route.href);}
 page=route.page;params=route.params;document.body.dataset.page=page;document.body.dataset.id=route.id;readFilters();
 document.title=routeTitle(page)+" | AppliKado";if($("#dialog").open)$("#dialog").close();
 document.querySelectorAll("header details[open]").forEach(d=>d.open=false);
 state.loading=true;state.rows=[];updateHeader();
 if(!keepDirectory){pageShell();window.scrollTo(0,0);}else directoryShell();
 loadRoute();
}
function update(f){
 const data=new FormData(f);for(const k of filterKeys)filters[k]=String(data.get(k)||"");
 const q=new URLSearchParams(Object.entries(filters).filter(([,v])=>v&&v!=="soon"));history.replaceState(null,"",location.pathname+(q.size?"?"+q:""));output();
}
function updateSaveButtons(id){
 const saved=state.saved.includes(id);
 document.querySelectorAll("[data-save]").forEach(b=>{if(b.dataset.save!==id)return;b.setAttribute("aria-pressed",String(saved));const r=state.rows.find(r=>r.id===id);b.setAttribute("aria-label",(saved?"Unsave ":"Save ")+(r?.title||"opportunity"));});
 updateHeader();if(page==="saved"&&!saved)output();
}
async function run(action,button){
 if(working)return;working=true;
 const editButtons=button?.closest("#edit")?.querySelectorAll("button[type=submit],button:not([type])");editButtons?.forEach(b=>b.disabled=true);
 if(button){button.disabled=true;button.setAttribute("aria-busy","true");}
 try{$("#warning").textContent="";$("#dialog [role=alert]")?.remove();await action();}
 catch(error){const message=authError(error);if($("#media-status"))$("#media-status").textContent=message;if($("#dialog").open){let alert=document.createElement("p");alert.setAttribute("role","alert");alert.className="form-error";alert.textContent=message;$("#dialog").prepend(alert);}else if($("#email")){let alert=$("#email .form-error");if(!alert){alert=document.createElement("p");alert.className="form-error";alert.setAttribute("role","alert");$("#email").prepend(alert);}alert.textContent=message;}else{$("#warning").textContent=message;toast(message);}}
 finally{working=false;editButtons?.forEach(b=>b.disabled=false);if(button?.isConnected){button.disabled=false;button.removeAttribute("aria-busy");}}
}
document.addEventListener("input",e=>{e.target.setCustomValidity?.("");if(e.target.closest("#filters"))update($("#filters"));});
document.addEventListener("change",e=>{
 if(e.target.closest("#filters"))update($("#filters"));
 if(e.target.closest("#edit")&&["media_files","image","remove_media"].includes(e.target.name))previewMedia(e.target);
});
document.addEventListener("click",e=>{
 const a=e.target.closest("a[href]");if(a?.getAttribute("href")==="#main"){e.preventDefault();const main=$("#main");main.tabIndex=-1;main.focus();main.scrollIntoView();return;}if(a&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&!a.target&&!a.hasAttribute("download")&&!a.getAttribute("href").startsWith("#")){const route=parseRoute(a.href,location.href);if(route){e.preventDefault();navigate(route.href);return;}}
 if(!e.target.closest("header details"))document.querySelectorAll("header details[open]").forEach(d=>d.open=false);
 const b=e.target.closest("button");if(!b||!Object.keys(b.dataset).length)return;
 const d=b.dataset;
 if("clear" in d){const f=$("#filters");for(const el of f.querySelectorAll("input,select"))if(!el.disabled)el.value=el.name==="sort"?"soon":"";update(f);return;}
 if("retry" in d){catalogCache=null;loadRoute({reloadIdentity:true});return;}
 run(async()=>{
  if("logout" in d){await service.signOut();++identityVersion;Object.assign(state,{session:"",users:new Map(),saved:[],applications:[],applicationRecords:[],recent:[],accountLoading:false,authState:"guest",accountName:"",accountEmail:""});identityReady=true;identityPromise=Promise.resolve({session:""});profilePromise=Promise.resolve();navigate("/",{replace:true});return;}
  if(!await membership(d.save?"Saving opportunities":d.apply?"Applying for opportunities":"This action"))return;
  if(d.save){const enabled=!state.saved.includes(d.save);await service.save(d.save,state.session,enabled);state.saved=enabled?[...new Set([...state.saved,d.save])]:state.saved.filter(id=>id!==d.save);updateSaveButtons(d.save);toast(enabled?"Saved to your account.":"Removed from saved opportunities.");return;}
  if(d.apply){const r=state.rows.find(r=>r.id===d.apply);if(!r||closed(r.deadline))throw Error("This opportunity has closed.");if(state.applications.includes(r.id))throw Error("You have already applied for this opportunity.");formDialog("Practice application",'<p>'+esc(r.title)+' · Your response goes to the editorial team.</p><form class="stack" id="apply" data-id="'+esc(r.id)+'">'+field("Display name","name",state.users.get(state.session).name)+'<label>Why would you like to join?<textarea name="message" required minlength="10" maxlength="1800" rows="5" placeholder="Tell us about your interest in this opportunity."></textarea></label><button class="button">Submit application</button></form>');return;}
  if(state.users.get(state.session)?.role!=="editor")throw Error("Editor access required.");
  if(d.toggle){const r=state.rows.find(r=>r.id===d.toggle);const {revision,created_at,...record}=r;record.status=r.status==="draft"?"published":"draft";await service.listing(record,r.id,revision);catalogCache=null;await loadRoute();toast("Publication updated.");}
  if(d.delete){const r=state.rows.find(r=>r.id===d.delete);if(!r)throw Error("Listing unavailable.");formDialog("Permanently delete opportunity?",'<p><strong>'+esc(r.title)+'</strong> will be removed from the shared database for every visitor. Saved bookmarks will be removed; submitted application records will be retained without a listing link. This cannot be undone.</p><p>To hide it temporarily, cancel and choose Unpublish instead.</p><form id="delete" data-id="'+esc(r.id)+'" data-revision="'+r.revision+'"><button class="danger-button">Permanently delete</button></form>');}
 },b);
});
document.addEventListener("submit",e=>{
 const f=e.target;if(f.method==="dialog")return;
 if(f.classList.contains("hero-search")){e.preventDefault();navigate("explore.html?"+new URLSearchParams(new FormData(f)));return;}
 e.preventDefault();if(!validateForm(f))return;
 if(f.id==="filters"){update(f);return;}
 const data=Object.fromEntries([...new FormData(f)].filter(([,v])=>typeof v==="string").map(([k,v])=>[k,String(v).trim()]));
 run(async()=>{
  if(f.id==="email"){
   const next=safeNext(params.get("next"),location.href);if(next)try{sessionStorage.setItem("applikado.auth.next",next);}catch{}
   await service.email(data.email,data.name,page==="register");f.innerHTML='<div class="form-success" role="status"><strong>Check your inbox.</strong><p>We sent a secure sign-in link to '+esc(data.email)+'. Open it to continue. Check spam if needed.</p><a href="'+esc(location.pathname+location.search)+'">Use a different email</a></div>';return;
  }
  if(!await membership("Submitting this form"))return;
  if(f.id==="profile-settings"){
   const profile=await service.updateProfile({p_name:data.name,p_university:data.university,p_course:data.course,p_year_level:data.year_level,p_interests:new FormData(f).getAll("interests")});
   state.users.set(state.session,profile);state.accountName=profile.name;updateHeader();if(page==="profile")render();toast("Profile saved to your account.");return;
  }
  if(f.id==="apply"||f.id==="contact"){
   const r=f.id==="apply"?state.rows.find(r=>r.id===f.dataset.id):null;
   if(f.id==="apply"&&(!r||closed(r.deadline)||state.applications.includes(r.id)))throw Error("This opportunity is unavailable or already applied for.");
   await service.submit({kind:r?"Practice application":"Contact message",title:r?.title||data.title,listing_id:r?.id||null,name:data.name,message:data.message});
   if(r){state.applicationRecords=[{id:"pending-local",listing_id:r.id,title:r.title,status:"Pending",date:new Date().toISOString()},...(state.applicationRecords||[])];state.applications.push(r.id);const b=document.querySelector("[data-apply]");if(b){b.disabled=true;b.textContent="Application submitted";}}
   if($("#dialog").open)$("#dialog").close();f.reset();toast("Received by the editorial team.");return;
  }
  if(state.users.get(state.session)?.role!=="editor")throw Error("Editor access required.");
  if(f.id==="edit"){
   const id=f.dataset.id||"entry-"+crypto.randomUUID(), old=state.rows.find(r=>r.id===id), revision=formRevision;
   const {remove_media,image_alt,...fields}=data;
   let paths=old?.image_paths||[];
   const files=Array.from(f.elements.namedItem("media_files")?.files||[]);
   const status=f.querySelector("#media-status");
   if(files.length){
    if(status)status.textContent="Checking and optimizing photos…";
    const prepared=await prepareImages(files);paths=[];
    for(const [i,blob] of prepared.entries()){if(status)status.textContent=`Uploading image ${i+1} of ${prepared.length}…`;paths.push(await service.uploadImage(blob));}
   }else if(remove_media==="yes")paths=[];
   const record={...fields,id,tags:data.tags.split(",").map(x=>x.trim()).filter(Boolean),status:e.submitter?.value==="published"?"published":"draft"};
   // Keep compatibility with 3.0 until an editor uses uploaded media.
   if(paths.length||old?.image_paths!==undefined||files.length){record.image_paths=paths;record.image_alt=paths.length?(image_alt||""):"";}
   if(status)status.textContent="Saving opportunity…";
   await service.listing(record,id,revision);catalogCache=null;if(f.isConnected)navigate("cms.html?tab="+(record.status==="draft"?"drafts":"listings"));else toast("Opportunity saved.");return;
  }
  if(f.id==="delete"){await service.listing(null,f.dataset.id,Number(f.dataset.revision));catalogCache=null;state.saved=state.saved.filter(id=>id!==f.dataset.id);state.applicationRecords=(state.applicationRecords||[]).map(a=>a.listing_id===f.dataset.id?{...a,listing_id:null}:a);$("#dialog").close();navigate("/cms?tab=listings");toast("Opportunity permanently deleted.");return;}
  else if(f.dataset.review)await service.review(f.dataset.review,data.status);
  else if(f.dataset.user)await service.user(f.dataset.user,data.role,data.active==="yes");
  else if(f.dataset.media){await service.values([{kind:"media",id:f.dataset.media,value:data.description}]);Object.assign(state,await service.site());}
  else if(f.id==="settings"){await service.values(["edition","intro"].map(id=>({kind:"setting",id,value:data[id]})));Object.assign(state,await service.site());}
  else return;await loadRoute();toast("Changes saved.");
 },e.submitter);
});
window.addEventListener("popstate",()=>navigate(location.href,{pop:true}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll("header details[open]").forEach(d=>d.open=false);});
window.addEventListener("pageshow",e=>{if(e.persisted)loadRoute({reloadIdentity:true});});
service.auth.onAuthStateChange((event,session)=>{if(["SIGNED_OUT","SIGNED_IN","USER_UPDATED"].includes(event)&&(session?.user.id||"")!==state.session){setTimeout(()=>{if((session?.user.id||"")!==state.session){Object.assign(state,{session:"",users:new Map(),saved:[],applications:[],applicationRecords:[],recent:[],accountName:"",accountEmail:"",authState:"pending"});updateHeader();loadRoute({reloadIdentity:true});}},0);}});
const authFailure=new URLSearchParams(location.hash.slice(1));if(authFailure.has("error_code")){history.replaceState(null,"","/login");page="login";params=new URLSearchParams();document.body.dataset.page=page;document.body.dataset.id="";}
// Resolve the URL and paint the proper shell, even on a direct deep link.
rewriteLinks(document);document.title=routeTitle(page)+" | AppliKado";if(page!=="index")pageShell();delete document.documentElement.dataset.deepLink;
service.site().then(values=>{Object.assign(state,values);if(page==="index"&&$("#hero-intro"))$("#hero-intro").textContent=state.settings.intro;}).catch(()=>{});
await loadRoute();

if(authFailure.has("error_code"))$("#warning").textContent="That email sign-in link is no longer valid. Request a new link and use the latest email.";
