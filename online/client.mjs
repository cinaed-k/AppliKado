import {enablePush,disablePush,devicePushStatus} from "../src/push.mjs";
import {createDirtyTracker,deadline,submissionIds} from "../src/reliability.mjs";
import {settingsRows,homepagePreview,syncHomepage} from "../src/cms-tools.mjs";
import {installGlobalSearch,showFeedback} from "../src/polish.mjs";
import {toolkitPage,calendarFile,downloadText,listingCsv,checklistKey,resumeHtml} from "../src/toolkit.mjs";
import {matchingPage,notificationsPage,calendar,organizationPage,policyPage,formattedText} from "../src/enhancements.mjs";
import {dashboard,dashboardStats,dashboardRecommendations,dashboardDeadlines,dashboardRecent,applicationList,applicationsPage,profilePage,accountManagement,accountDeletionForm} from "../src/account.mjs";
import {connect} from "./backend.mjs";
import {hydrateOpportunityContent} from "../src/opportunity-content.mjs";
import {canRestoreFocus,dismissHeaderDisclosures,focusElement,wrapModalTab} from "../src/keyboard.mjs";
import {mediaRightsForSave,esc,btn,sectionTitle,categories,closed,defaults,media,option,officialUrl,resourceLinks} from "../src/catalog.mjs";
import {home,homeFeatured,homeAccountAction,header,directory,detail,filtered,resultBody,directoryRows,guestGate,loadingResults} from "../src/public.mjs";
import {info,field,area} from "../src/info.mjs";
import {cms} from "../src/admin.mjs";
import {validateForm,authError,safeNext} from "../src/validation.mjs";
import {prepareImages,previewMedia,clearPreviews,installImageFallback} from "../src/uploads.mjs";
import {parseRoute,routeTitle,rewriteLinks,sameRoute} from "../src/router.mjs";
const $=selector=>document.querySelector(selector);
installImageFallback(document);
let initial=parseRoute(location.href,location.href)||parseRoute("/not-found",location.href),page=initial.page,params=initial.params;
document.body.dataset.page=page;document.body.dataset.id=initial.id;
const service=connect(document.body.dataset.url,document.body.dataset.key);
let state={online:true,rows:[],settings:{...defaults},media:{...media},saved:[],applications:[],applicationRecords:[],accountLoading:true,recent:[],session:"",users:new Map(),submissions:[],loading:true,authState:"pending",page,avatarUrl:""},working=false,formRevision,timer,routeVersion=0,identityReady=false,identityPromise,identityVersion=0;
const dirty=createDirtyTracker(document),submissionKeys=submissionIds();
let lastRoute=location.pathname+location.search+location.hash;
const leaveMessage="You have unsaved changes. Leave this page and discard them?";
function allowLeave(){return !dirty.has()||confirm(leaveMessage);}
function allowDialogClose(d){if(working)return false;if(dirty.inside(d)&&!confirm(leaveMessage))return false;dirty.clearInside(d);return true;}
window.addEventListener('beforeunload',e=>{if(working||dirty.has()){e.preventDefault();e.returnValue='';}});
const connection=document.createElement('div');connection.className='connection-notice';connection.setAttribute('role','status');connection.hidden=true;document.querySelector('#warning').before(connection);
function syncConnection(){connection.hidden=navigator.onLine!==false;connection.textContent=connection.hidden?'':'You are offline. Reconnect before saving changes. Your current form stays open.';}
window.addEventListener('online',syncConnection);window.addEventListener('offline',syncConnection);syncConnection();
let catalogCache=null,catalogTask=null,catalogGeneration=0;
function invalidateCatalog(){catalogCache=null;catalogTask=null;catalogGeneration++;}
let recoverySession=false,dialogOpener=null,pendingDialogOpener=null;
const publicDir=p=>p!=="saved"&&isDir(p);
const staticPage=p=>["about","resources","faq","privacy","terms","credits","not-found","forgot-password","reset-password"].includes(p);
const filters={};
const filterKeys=["query","category","location","sort"];
function readFilters(){for(const k of filterKeys)filters[k]=params.get(k)||"";}
readFilters();
const isDir=p=>p==="explore"||p==="saved"||categories.some(c=>c[0]===p);
const active=()=>state.users.get(state.session)?.active===true;
const currentUrl=()=>location.pathname+location.search;
function toast(message,kind="success"){showFeedback($("#toast"),message,kind);clearTimeout(timer);timer=setTimeout(()=>$("#toast").textContent="",kind==="error"?6500:4000);}
function pane(title,body){return '<section class="wrap page prose">'+sectionTitle("AppliKado",title)+body+'</section>';}
function hasSeededOpportunity(id){
 const main=$("#main");
 return Boolean(id&&main?.querySelector(".detailgrid .page-title h1")&&[...main.querySelectorAll("[data-apply]")].some(button=>button.dataset.apply===id));
}
function updateRouteTitle(){
 const id=document.body.dataset.id||params.get("id");
 if(page==="opportunity"&&hasSeededOpportunity(id))return;
 document.title=routeTitle(page)+" | AppliKado";
}
function disableStaleOpportunityActions(){
 document.querySelectorAll("#main [data-apply],#main [data-save],#main [data-share],#main [data-report]").forEach(button=>{button.disabled=true;});
}
function authLink(kind){return kind+".html?next="+encodeURIComponent(currentUrl());}
function accountGate(title,description){if(state.session)return pane(title,'<p>Your account is inactive or its profile is unavailable. Please retry or contact the editorial team.</p><button data-retry>Retry account</button> <button data-logout>Sign out</button>');if(state.authState==="error")return pane(title,'<p>Could not verify your account. Please retry.</p><button data-retry>Retry account</button>');return guestGate(title,description);}
function askAuth(action){
 formDialog("Sign in to continue",'<p id="dialog-description">'+esc(action)+' is available to registered students. Create a free account or sign in to pick up where you left off.</p><div class="actions auth-actions">'+btn(authLink("login"),"Sign in")+'<a class="secondary-button" href="'+esc(authLink("register"))+'">Create an account</a></div>',{descriptionIds:["dialog-description"]});
}
async function membership(action){
 if(!identityReady)await (identityPromise||loadIdentity());
 if(!state.session){askAuth(action);return false;}
 if(!active())throw Error("Your account is inactive or unavailable. Contact the editorial team.");if(state.accountError)throw Error("Your account data could not be fully loaded. Use Retry account before changing account data.");return true;
}
const accountPages=["dashboard","profile","applications","onboarding","match","notifications","toolkit"];
function authPage(){
 const user=state.users.get(state.session);
 if(state.session&&!user)return pane("Your account",'<p>Your account profile is unavailable. Please retry or contact the editorial team.</p><button data-retry>Retry</button><button data-logout>Sign out</button>');
 if(user)return pane("Your account",'<p>Signed in as <strong>'+esc(user.name)+'</strong> · '+esc(user.role)+'</p><div class="actions">'+(user.active?btn("saved.html","Saved opportunities"):"<p>This account is inactive.</p>")+(user.active&&user.role==="editor"?btn("cms.html","Editorial desk"):"")+'<button data-logout>Sign out</button></div>'+(!user.active?accountManagement(user):''));
 const reg=page==="register",next=safeNext(params.get("next"),location.href),suffix=next?"?next="+encodeURIComponent(next):"";
 return '<section class="wrap page auth-layout"><div class="auth-aside"><p class="eyebrow">Your next step</p><h1>Make opportunity<br>yours.</h1><p>Save programs you love, practise applying and keep your shortlist across devices.</p><img src="media/studio.webp" alt="Students collaborating at a library table"></div><div class="auth-card"><p class="eyebrow">Student account</p><h2>'+(reg?"Create your account":"Welcome back")+'</h2><p>Sign in with a password, or request a secure email link.</p><form class="stack" id="email">'+(reg?'<label>Display name<input name="name" required minlength="2" maxlength="160" autocomplete="name" placeholder="Your name"></label>':"")+'<label>Email address<input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@example.com"></label><label>Password<input id="auth-password" type="password" name="password" minlength="8" maxlength="128" autocomplete="'+(reg?"new-password":"current-password")+'" aria-describedby="password-error"></label><p class="form-error" id="password-error" hidden></p><button class="button" name="method" value="password">'+(reg?'Create account':'Sign in')+'</button><button type="submit" name="method" value="link" formnovalidate>Email my sign-in link</button></form><p><a href="/forgot-password">Forgot password?</a></p>'+(document.body.dataset.google==="true"?'<button data-google>Continue with Google</button>':"")+'<p class="form-note">'+(reg?'Already registered? <a href="login.html'+esc(suffix)+'">Sign in</a>':'New to AppliKado? <a href="register.html'+esc(suffix)+'">Create an account</a>')+'</p></div></section>';
}
/** @param {{descriptionIds?: string[], focusSelector?: string}} [options] */
function formDialog(title,body,{descriptionIds=[],focusSelector=""}={}){
 const d=$("#dialog");
 d.removeAttribute("aria-describedby");
 d.innerHTML='<h2 id="dialog-title">'+esc(title)+'</h2>'+body+'<form method="dialog"><button autofocus>Cancel</button></form>';
 const validDescriptionIds=descriptionIds.filter(id=>[...d.querySelectorAll("[id]")].some(element=>element.id===id));
 if(validDescriptionIds.length)d.setAttribute("aria-describedby",validDescriptionIds.join(" "));
 if(!d.open)dialogOpener=pendingDialogOpener||((document.activeElement instanceof HTMLElement)?document.activeElement:null);
 rewriteLinks(d);
 if(!d.open)d.showModal();
 const target=focusSelector?d.querySelector(focusSelector):null;
 if(target instanceof HTMLElement)focusElement(target);
 pendingDialogOpener=null;
}
const dialog=$("#dialog");
dialog.addEventListener("close",()=>{
 const opener=dialogOpener;dialogOpener=null;
 if(opener instanceof HTMLElement&&canRestoreFocus(opener))focusElement(opener);
});
function passwordError(input,message){
 if(!(input instanceof HTMLInputElement))return;
 const error=$("#password-error");
 input.setAttribute("aria-invalid","true");
 if(error){error.hidden=false;error.textContent=message;}
}
function passwordTooShort(input){return input.value.length>0&&input.value.length<input.minLength;}
function clearPasswordError(input){
 if(!(input instanceof HTMLInputElement))return;
 input.removeAttribute("aria-invalid");
 const error=$("#password-error");
 if(error){error.hidden=true;error.textContent="";}
}
let successId=0;
function omitKeys(value,keys){const result={...value};for(const key of keys)delete result[key];return result;}
function successRegion(title,message,linkText=""){
 const id="interaction-success-"+(++successId),region=document.createElement("section");region.className="form-success";region.tabIndex=-1;region.setAttribute("role","region");
 const heading=document.createElement("h3");heading.textContent=title;region.setAttribute("aria-labelledby",id+"-title");heading.id=id+"-title";
 const description=document.createElement("p");description.textContent=message;description.id=id+"-description";region.setAttribute("aria-describedby",id+"-description");region.append(heading,description);
 if(linkText){const link=document.createElement("a");link.href=location.pathname+location.search;link.textContent=linkText;region.append(link);rewriteLinks(region);}
 return region;
}
let previousNav="",avatarRefreshVersion=0,avatarRefreshTimer;
function syncTheme(){const dark=document.documentElement.dataset.theme==="dark";const label=dark?"Switch to light mode":"Switch to dark mode";document.querySelectorAll("button.theme-toggle[data-theme]").forEach(b=>{b.setAttribute("aria-label",label);b.title=label;});}
function updateHomeAccount(){const el=$("#home-account-action");const content=homeAccountAction(state);if(el&&el.dataset.content!==content){el.innerHTML=content;el.dataset.content=content;rewriteLinks(el);}}
function updateHeader(){state.page=page;const nav=header(state);if(previousNav!==nav){const open=$("header details[open]")?.className;$("header").innerHTML=nav;rewriteLinks($("header"));previousNav=nav;if(open){const d=$("header details."+open.split(" ")[0]);if(d)d.open=true;}}syncTheme();updateHomeAccount();}
function clearAvatarUrl(){avatarRefreshVersion++;clearTimeout(avatarRefreshTimer);avatarRefreshTimer=undefined;state.avatarUrl="";}
async function refreshAvatarUrl(){const version=++avatarRefreshVersion,session=state.session,path=state.users.get(session)?.avatar_path||"";clearTimeout(avatarRefreshTimer);avatarRefreshTimer=undefined;if(!session||!path){state.avatarUrl="";updateHeader();if(["profile","onboarding"].includes(page))render();return;}try{const url=await service.avatarUrl(path);if(version!==avatarRefreshVersion||state.session!==session||state.users.get(session)?.avatar_path!==path)return;state.avatarUrl=url;updateHeader();if(["profile","onboarding"].includes(page))render();if(url)avatarRefreshTimer=setTimeout(()=>{void refreshAvatarUrl();},50*60*1000);}catch{if(version===avatarRefreshVersion&&state.session===session&&state.users.get(session)?.avatar_path===path){state.avatarUrl="";updateHeader();if(["profile","onboarding"].includes(page))render();}}}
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
 const listScroll=$(".split-list")?.scrollTop||0;const detailScroll=$("#split-detail")?.scrollTop||0;const prior=state.selected;const shown=filtered(directoryRows(page,state),filters);const list=resultBody(shown,state,page==="saved");
 const suggestions=$("#search-suggestions");if(suggestions)suggestions.innerHTML=[...new Set(state.rows.flatMap(r=>[r.title,r.organization,...r.tags]))].slice(0,120).map(v=>`<option value="${esc(v)}"></option>`).join("");
 if(page!=="saved"&&shown.length){const id=shown.some(r=>r.id===state.selected)?state.selected:shown[0].id;state.selected=id;el.innerHTML=`<div class="split-directory"><div class="split-list">${list}</div><div id="split-detail" tabindex="-1">${detail(id,state)}</div></div>`;el.querySelectorAll('.split-list .listing').forEach(r=>{if(r.dataset.id===id)r.classList.add('selected-listing');});}else el.innerHTML=list;rewriteLinks(el);if($(".split-list"))$(".split-list").scrollTop=listScroll;if(prior===state.selected&&$("#split-detail"))$("#split-detail").scrollTop=detailScroll;
}
function directoryShell(){
 if(page==="saved"&&!identityReady){$("#main").innerHTML=pane("Your saved opportunities",loadingResults("Loading your shortlist…"));return;}
 if(page==="saved"&&!active()){$("#main").innerHTML=accountGate("Your saved opportunities","Sign in or create an account to access your own shortlist.");for(const a of $("#main").querySelectorAll('a[href="login.html"],a[href="register.html"]'))a.href=authLink(a.getAttribute("href").split(".")[0]);return;}
 if(!$("#filters")){$("#main").innerHTML=directory(page,state,filters);const panel=$("#filters details");if(panel)panel.open=!matchMedia("(max-width:650px)").matches;}
 else{
  const cat=categories.find(c=>c[0]===page);$(".directory-page h1").textContent=cat?.[1]||(page==="saved"?"Saved opportunities":"Explore opportunities");
  $(".directory-page .description").textContent=cat?.[3]||(page==="saved"?"Your personal shortlist, all in one place.":"Find programs by interest, location or field. Review the official source and current eligibility before applying.");
  document.querySelectorAll(".directory-tabs a").forEach(a=>{if(parseRoute(a.href,location.href)?.page===page)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");});
 }
 const resources=$("#directory-resource-links");if(resources&&resources.dataset.page!==page){resources.dataset.page=page;resources.innerHTML=categories.some(c=>c[0]===page)?resourceLinks(page):page==='explore'?'<p class="source-directory-note">Looking for ongoing programs or courses without a published deadline? <a href="/resources#official-resources">Browse official resources</a>.</p>':'';}
 syncFilterControls();
 if(state.loading){$("#output").setAttribute("aria-busy","true");$("#output").innerHTML=loadingResults();}else output();
}
function renderContent(){
 updateHeader();const member=state.users.get(state.session);let content;
 if(page==="index"){
  if(!$("#home-featured"))$("#main").innerHTML=home(state);updateHomeAccount();
  syncHomepage($("#main"),state);$("#home-featured").innerHTML=state.loading?loadingResults():homeFeatured(state);return;
 }
 if(isDir(page)){directoryShell();return;}
 if(page==="opportunity"){
  const id=document.body.dataset.id||params.get("id");content=detail(id,state);
  if(state.applications.includes(id))content=content.replace(/<button class="button" data-apply="[^"]*"[^>]*>.*?<\/button>/,'<button class="button" disabled>Application submitted</button>');
  document.title=(state.rows.find(r=>r.id===id)?.title||"Listing unavailable")+" | AppliKado";
 }else if(accountPages.includes(page)){
  if(!state.session)content=accountGate("Your student space","Sign in to access your dashboard, profile and applications.");
  else if(!member?.active)content=authPage();
  else content=page==="toolkit"?toolkitPage(state,params):page==="dashboard"?dashboard(state):page==="applications"?applicationsPage(state):page==="match"?matchingPage(state,params):page==="notifications"?notificationsPage(state):profilePage(state);
 }else if(page==="login"||page==="register")content=authPage();
 else if(page==="cms"){
  formRevision=state.rows.find(r=>r.id===params.get("id"))?.revision;
  content=member?.active&&member.role==="editor"?cms(state,params):state.session?pane("Editor access required",'<p>Only authorized editors can manage the shared directory.</p>'+btn("login.html","View account")):accountGate("Editorial desk","Sign in with an authorized editor account to manage listings.");
 }else if(page==="contact")content=member?.active?pane(params.get("copyright")==="1"?"Report a copyright concern":params.get("suggest")==="1"?"Suggest an opportunity":"Message the editors",'<p>Include the affected AppliKado URL and original source. For copyright concerns, explain your rights and requested action. Do not include sensitive records. Messages are reviewed by the editorial team.</p><form class="stack" id="contact">'+field("Display name","name",member.name)+field("Subject","title",params.get("copyright")==="1"?"Copyright concern: ":params.get("suggest")==="1"?"Opportunity suggestion":"")+area("Message","message")+'<button class="button">Send message</button></form>'):accountGate("Message the editors","Sign in or create an account before sending a message to the editorial team.");
 else if(page==="calendar")content=params.get("saved")==="1"&&!active()?accountGate("Saved deadlines","Sign in to see your saved deadlines."):calendar(state.rows,params.get("month"),params.get("category"),params.get("saved")==="1"?state.saved:null,!!state.session);
 else if(page==="organizations")content=organizationPage(state.rows,params.get("name"));
 else if(["privacy","terms","credits"].includes(page))content=policyPage(page);
 else if(page==="not-found")content=pane("Page not found",'<p>This page may have moved or been removed.</p>'+btn("/explore","Explore opportunities"));
 else if(page==="forgot-password")content=pane("Reset your password",'<form id="recovery" class="stack"><label>Email<input type="email" name="email" required autocomplete="email"></label><button class="button">Send recovery email</button></form>');
 else if(page==="reset-password")content=pane("Choose a new password",recoverySession?'<form id="reset-password" class="stack"><label>New password<input type="password" name="password" minlength="8" maxlength="128" required autocomplete="new-password"></label><label>Confirm password<input type="password" name="confirm" required autocomplete="new-password"></label><button class="button">Update password</button></form>':'<p>Open a valid password recovery link to continue.</p><a href="/forgot-password">Request recovery email</a>');
 else content=info(page,state);
 if(page==="opportunity"&&$("#main").innerHTML===content)return;
 $("#main").innerHTML=content;
 // Keep a safe same-site destination on account-gate links.
 if(!active()&&["saved","contact","cms",...accountPages].includes(page))for(const a of $("#main").querySelectorAll('a[href="login.html"],a[href="register.html"]'))a.href=authLink(a.getAttribute("href").split(".")[0]);
}
function refreshPushStatus(){const el=$("#push-status");if(!el)return;if(!document.body.dataset.pushKey){el.textContent="Device notifications are not configured by the editorial team yet.";$("[data-push-enable]").disabled=true;return;}devicePushStatus(service).then(text=>{if(el.isConnected)el.textContent=text;}).catch(()=>{if(el.isConnected)el.textContent="Could not verify this device. Try again.";});}
function render(){if(dirty.inside($("main")))return;renderContent();rewriteLinks($("main"));refreshPushStatus();}
function readRecent(id){try{return JSON.parse(localStorage.getItem("applikado.recent."+id)||"[]").filter(v=>typeof v==="string").slice(0,5);}catch{return [];}}
function trackRecent(id){if(!state.session||!id)return;service.view(id).catch(()=>{/* View tracking must not block navigation. */});state.recent=[id,...readRecent(state.session).filter(v=>v!==id)].slice(0,5);try{localStorage.setItem("applikado.recent."+state.session,JSON.stringify(state.recent));}catch{/* Recent views remain available in memory when storage is blocked. */}}
function refreshDashboard(){if(page!=="dashboard"||!$("#dashboard-stats"))return;for(const [id,html] of [["dashboard-stats",dashboardStats(state)],["dashboard-recs",dashboardRecommendations(state)],["dashboard-deadlines",dashboardDeadlines(state)],["dashboard-apps",state.accountLoading?'<p role="status">Loading applications…</p>':applicationList((state.applicationRecords||[]).slice(0,3))],["dashboard-recent",dashboardRecent(state)]]){const el=$("#"+id);if(el){el.innerHTML=html;rewriteLinks(el);}}}
let profilePromise;
function loadIdentity(){
 const version=++identityVersion;identityReady=false;state.accountLoading=true;
 let resolveProfile,rejectProfile;profilePromise=new Promise((resolve,reject)=>{resolveProfile=resolve;rejectProfile=reject;});profilePromise.catch(()=>{});
 if(!state.session)state.authState="pending";updateHeader();
 const task=deadline(service.identity(user=>{
  if(version!==identityVersion)return;
  const id=user?.id||"";
  if(id!==state.session){clearAvatarUrl();state.users=new Map();state.saved=[];state.applications=[];state.applicationRecords=[];state.recent=[];}
  state.session=id;state.accountEmail=user?.email||"";state.recent=id?readRecent(id):[];if(!id)resolveProfile();state.accountName=user?.user_metadata?.display_name||user?.email?.split("@")[0]||"Your account";state.authState=id?"member":"guest";updateHeader();
 },profile=>{if(version===identityVersion){Object.assign(state,profile);updateHeader();resolveProfile();}})).then(auth=>{
  if(version===identityVersion){Object.assign(state,auth);state.accountLoading=false;identityReady=true;resolveProfile();state.authState=auth.accountError?"error":auth.session?"member":"guest";updateHeader();void refreshAvatarUrl();}return auth;
 }).catch(error=>{rejectProfile(error);if(version===identityVersion){++identityVersion;identityPromise=undefined;identityReady=false;state.accountLoading=false;state.accountError=true;state.authState="error";updateHeader();}throw error;});
 identityPromise=task;task.catch(()=>{});return task;
}
function publicCatalog(){
 if(catalogCache&&Date.now()-catalogCache.at<60000)return Promise.resolve(catalogCache.rows);
 if(!catalogTask){const generation=catalogGeneration;const task=deadline(service.catalog("explore",state,"")).then(rows=>{if(generation===catalogGeneration)catalogCache={rows,at:Date.now()};return rows;}).finally(()=>{if(catalogTask===task)catalogTask=null;});catalogTask=task;}
 return catalogTask;
}
function pageShell(){
 if(page==="index"){$("#main").innerHTML=home(state);}
 else if(publicDir(page))directoryShell();
 else if(staticPage(page)||page==="deadlines")render();
 else if(page==="opportunity"){
  const id=document.body.dataset.id||params.get("id");
  if(!hasSeededOpportunity(id))$("#main").innerHTML=pane(routeTitle(page),loadingResults("Loading content…"));
 }
 else $("#main").innerHTML=pane(routeTitle(page),loadingResults("Loading content…"));
 rewriteLinks($("main"));
}
async function loadRoute({reloadIdentity=false}={}){
 const version=++routeVersion,p=page,id=document.body.dataset.id||params.get("id");
 const cached=publicDir(p)&&catalogCache&&Date.now()-catalogCache.at<60000?catalogCache.rows:null;state.loading=!cached;state.rows=cached||[];$("#warning").textContent="";
 if(p==="opportunity"&&hasSeededOpportunity(id)){
  disableStaleOpportunityActions();
  $("#warning").textContent="Checking the current listing. Actions are temporarily unavailable.";
 }
 if(isDir(p)&&p!=="saved")directoryShell();
 if(p==="saved"&&identityReady)directoryShell();
 if(p==="saved"&&!identityReady)$("#main").innerHTML=pane("Your saved opportunities",loadingResults("Checking your account…"));
 if(p==="index"&&$("#home-featured"))$("#home-featured").innerHTML=loadingResults();
 try{
  if(reloadIdentity||!identityPromise)loadIdentity();
  const authTask=identityPromise;
  if(staticPage(p)){state.loading=false;render();return;}
  if(accountPages.includes(p)){
   const catalogResult=["dashboard","match","notifications","toolkit"].includes(p)?publicCatalog().then(rows=>({rows}),error=>({error})):Promise.resolve({rows:[]});
   await profilePromise;if(version!==routeVersion)return;
   if(!state.session||!active()){state.loading=false;render();return;}
   if(p==="profile"||p==="onboarding"){state.loading=false;render();return;}
   render();
   const accountUpdate=authTask.then(()=>{if(version===routeVersion){if(p==="dashboard")refreshDashboard();else if(p==="applications")render();}});
   const catalogUpdate=catalogResult.then(result=>{if(version!==routeVersion)return;state.loading=false;if(result.error){$("#warning").textContent="Recommendations unavailable. Try refreshing.";state.rows=[];}else state.rows=result.rows;if(p==="dashboard")refreshDashboard();else render();});
   await Promise.all([accountUpdate,catalogUpdate]);if(version===routeVersion&&["match","notifications","toolkit"].includes(p))render();return;
  }
  if(["deadlines","calendar","organizations"].includes(p)){
   if(p==="calendar"&&params.get("saved")==="1")await authTask;
   const rows=await publicCatalog();if(version!==routeVersion)return;Object.assign(state,{rows,loading:false});render();if(p==="calendar"&&params.get("saved")!=="1"){await authTask;if(version===routeVersion)render();}return;
  }
  // Public catalog requests do not wait for account or CMS data.
  const authNeeded=["saved","cms"].includes(p);
  const rowsTask=authNeeded?authTask.then(()=>service.catalog(p,state,id)):publicDir(p)?publicCatalog():p==="opportunity"&&catalogCache&&Date.now()-catalogCache.at<60000&&catalogCache.rows.some(r=>r.id===id)?Promise.resolve(catalogCache.rows.filter(r=>r.id===id)):service.catalog(p,state,id);
  if(p==="opportunity"){
   const seeded=hasSeededOpportunity(id);
   const result=await hydrateOpportunityContent({id,hasSeededContent:seeded,load:()=>deadline(rowsTask),apply:update=>{
    if(version!==routeVersion)return;
    state.loading=false;
    if(update.kind==="live")state.rows=[update.row];
    else state.rows=[];
   }});
   if(version!==routeVersion)return;
   state.loading=false;
   if(result.kind!=="seeded")$("#warning").textContent="";
   if(result.kind==="seeded"){
    disableStaleOpportunityActions();
    $("#warning").innerHTML="Live opportunity details could not be refreshed. Showing the published snapshot. "+esc(authError(result.error))+" <button type=\"button\" data-retry>Try again</button>";
    return;
   }
   if(result.kind==="failed"){
    const retry='<div class="empty error-state" role="alert"><h2>Could not load this content</h2><p>'+esc(authError(result.error))+'</p><button data-retry>Try again</button></div>';
    $("#main").innerHTML=pane("Content unavailable",retry);
    document.title="Content unavailable | AppliKado";
    return;
   }
   render();
   if(result.kind==="unavailable")document.title="Listing unavailable | AppliKado";
   if(state.accountError)$("#warning").textContent="Some account information is unavailable. Retry before modifying saved items or applications.";
   if(result.kind==="live")authTask.then(()=>{
    if(version!==routeVersion||page!=="opportunity"||(document.body.dataset.id||params.get("id"))!==id)return;
    render();trackRecent(id);
    if(state.accountError)$("#warning").textContent="Some account information is unavailable. Retry before modifying saved items or applications.";
   }).catch(()=>{});
   return;
  }
  const publicResults=p==="index"||(isDir(p)&&p!=="saved");
  if(publicResults){const rows=await deadline(rowsTask);if(version!==routeVersion)return;Object.assign(state,{rows,loading:false});render();}
  const [rows]=await Promise.all([deadline(rowsTask),authTask]);
  if(version!==routeVersion)return;
  Object.assign(state,{rows,loading:false});
  if(p==="cms"&&active()&&state.users.get(state.session)?.role==="editor"){
   const [data,site]=await deadline(Promise.all([service.editorial(),service.site()]));if(version!==routeVersion)return;Object.assign(state,data,site,{mediaAudit:null});
  }
  if((p==="login"||p==="register")&&active()){
   let next=safeNext(params.get("next"),location.href);try{next=next||safeNext(sessionStorage.getItem("applikado.auth.next"),location.href);sessionStorage.removeItem("applikado.auth.next");}catch{/* Continue with the current route when session storage is unavailable. */}
   navigate(next||(state.users.get(state.session)?.course?"/dashboard":"/onboarding"),{replace:true});return;
  }
  if(state.accountError)$("#warning").textContent="Some account information is unavailable. Retry before modifying saved items or applications.";
  if(p==="opportunity"&&state.rows.length)trackRecent(id);
  if(publicResults){updateHeader();document.querySelectorAll("[data-apply]").forEach(b=>{if(state.applications.includes(b.dataset.apply)){b.disabled=true;b.textContent="Application submitted";}});document.querySelectorAll("[data-save]").forEach(b=>{const saved=state.saved.includes(b.dataset.save);b.setAttribute("aria-pressed",String(saved));const r=state.rows.find(r=>r.id===b.dataset.save);b.setAttribute("aria-label",(saved?"Unsave ":"Save ")+(r?.title||"opportunity"));});}else render();
 }catch(error){
  if(version!==routeVersion)return;if(dirty.inside($("main"))){$("#warning").textContent=authError(error);return;}const hadRows=!state.loading;state.loading=false;
  if(hadRows&&(p==="index"||isDir(p)&&p!=="saved")){identityReady=false;$("#warning").textContent="Account data is unavailable. You can still browse; reload before signing in or saving.";return;}
  if(p==="opportunity"&&hasSeededOpportunity(id)){
   disableStaleOpportunityActions();
   $("#warning").innerHTML="Live opportunity details could not be refreshed. Showing the published snapshot. "+esc(authError(error))+" <button type=\"button\" data-retry>Try again</button>";
   return;
  }
  const message=esc(authError(error));const retry='<div class="empty error-state" role="alert"><h2>Could not load this content</h2><p>'+message+'</p><button data-retry>Try again</button></div>';
  const region=isDir(p)?$("#output"):p==="index"?$("#home-featured"):p==="deadlines"?$("#deadline-results"):null;
  if(region){region.setAttribute("aria-busy","false");region.innerHTML=retry;if(p==="deadlines")$(".deadline-summary span").textContent="Directory unavailable";}else $("#main").innerHTML=pane("Content unavailable",retry);
 }
}
function navigate(href,{replace=false,pop=false}={}){
 const route=parseRoute(href,document.baseURI)||parseRoute("/not-found",document.baseURI);
 const current={page,id:document.body.dataset.id||params.get("id")||"",params};
 const routeChanged=!sameRoute(current,route);
 if((pop&&working)||(!working&&routeChanged&&!allowLeave())){if(pop)history.pushState(null,"",lastRoute);return false;}
 if(!pop){if(replace)history.replaceState(null,"",route.href);else if(route.href!==location.pathname+location.search+location.hash)history.pushState(null,"",route.href);}
 lastRoute=location.pathname+location.search+location.hash;
 if(!routeChanged)return true;
 clearPreviews();
 const previous=page,keepDirectory=publicDir(previous)&&publicDir(route.page)&&$("#filters");
 dirty.clear();
 page=route.page;params=route.params;document.body.dataset.page=page;document.body.dataset.id=route.id;readFilters();
 updateRouteTitle();if($("#dialog").open)$("#dialog").close();
 document.querySelectorAll("header details[open]").forEach(d=>d.open=false);
 const cached=publicDir(page)&&catalogCache&&Date.now()-catalogCache.at<60000?catalogCache.rows:null;state.loading=!cached;state.rows=cached||[];updateHeader();
 if(!keepDirectory){pageShell();if(!pop)window.scrollTo(0,0);}else directoryShell();
 const main=$("#main"),task=loadRoute();if(routeChanged&&main?.isConnected)main.focus({preventScroll:true});
 if(location.hash==="#official-resources")task.finally(()=>{if(location.hash==="#official-resources")document.getElementById("official-resources")?.scrollIntoView({block:"start"});}).catch(()=>{});
}
function update(f){
 const data=new FormData(f);for(const k of filterKeys)filters[k]=String(data.get(k)||"");
 const q=new URLSearchParams(Object.entries(filters).filter(([,v])=>v&&v!=="soon"));history.replaceState(null,"",location.pathname+(q.size?"?"+q:""));params=q;lastRoute=location.pathname+location.search+location.hash;output();
}
function updateSaveButtons(id){
 const saved=state.saved.includes(id);
 document.querySelectorAll("[data-save]").forEach(b=>{if(b.dataset.save!==id)return;b.setAttribute("aria-pressed",String(saved));const r=state.rows.find(r=>r.id===id);b.setAttribute("aria-label",(saved?"Unsave ":"Save ")+(r?.title||"opportunity"));});
 updateHeader();if(page==="saved"&&!saved)output();
}
async function run(action,button,{local=false}={}){
 if(working)return;if(!local&&navigator.onLine===false){toast("You are offline. Reconnect before saving or sending requests.","warning");return;}working=true;
 pendingDialogOpener=button instanceof HTMLElement?button:null;
 const editButtons=button?.closest("#edit")?.querySelectorAll("button[type=submit],button:not([type])");editButtons?.forEach(b=>b.disabled=true);
 if(button){button.disabled=true;button.setAttribute("aria-busy","true");}
 try{$("#warning").textContent="";$("#dialog [role=alert]")?.remove();await action();}
 catch(error){const message=authError(error);if($("#dialog").open){let alert=document.createElement("p");alert.setAttribute("role","alert");alert.className="form-error";alert.textContent=message;$("#dialog").prepend(alert);}else if($("#email")){let alert=$("#email .form-error[role=alert]");if(!alert){alert=document.createElement("p");alert.className="form-error";alert.setAttribute("role","alert");$("#email").prepend(alert);}alert.textContent=message;}else toast(message,"error");}
 finally{working=false;if(button===pendingDialogOpener)pendingDialogOpener=null;editButtons?.forEach(b=>b.disabled=false);if(button?.isConnected){button.disabled=false;button.removeAttribute("aria-busy");}}
}
document.addEventListener("invalid",e=>{const input=e.target;if(input instanceof HTMLInputElement&&input.id==="auth-password"&&passwordTooShort(input))passwordError(input,"Use at least 8 characters for password sign-in.");},true);
document.addEventListener("input",e=>{e.target.setCustomValidity?.("");if(e.target instanceof HTMLInputElement&&e.target.id==="auth-password"&&e.target.getAttribute("aria-invalid")==="true"){if(!passwordTooShort(e.target))clearPasswordError(e.target);else passwordError(e.target,"Use at least 8 characters for password sign-in.");}if(e.target.closest("#filters"))update($("#filters"));});
document.addEventListener("change",e=>{
 if(e.target.matches('[data-select-all],input[name="selected"][form="bulk-listings"]')){const all=[...document.querySelectorAll('input[name="selected"][form="bulk-listings"]')],master=$('[data-select-all]');if(e.target===master)all.forEach(c=>c.checked=master.checked);const count=all.filter(c=>c.checked).length;if(master){master.checked=all.length>0&&count===all.length;master.indeterminate=count>0&&count<all.length;}if($('#selection-count'))$('#selection-count').textContent=`(${count} selected)`;}

 if(e.target.closest("#filters"))update($("#filters"));
 if(e.target.closest("#edit")&&["media_files","image","remove_media"].includes(e.target.name))previewMedia(e.target);
});
document.addEventListener("click",e=>{
 const a=e.target.closest("a[href]");if(a?.getAttribute("href")==="#main"){e.preventDefault();const main=$("#main");main.tabIndex=-1;main.focus();main.scrollIntoView();return;}if(a&&e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&!a.target&&!a.hasAttribute("download")&&!a.getAttribute("href").startsWith("#")){const route=parseRoute(a.href,location.href);if(route){e.preventDefault();if(working){toast("A request is in progress. Please wait until it finishes.","info");return;}if(a.closest('.split-list')&&route.page==='opportunity'&&matchMedia('(min-width:1100px)').matches){state.selected=route.id;const r=state.rows.find(r=>r.id===route.id);if(r){$('#split-detail').innerHTML=detail(r.id,state);rewriteLinks($('#split-detail'));document.querySelectorAll('.split-list .listing').forEach(x=>x.classList.toggle('selected-listing',x.dataset.id===r.id));trackRecent(r.id);$('#split-detail').scrollTop=0;$('#split-detail').focus({preventScroll:true});return;}}navigate(route.href);return;}}
 if(!e.target.closest("header details"))document.querySelectorAll("header details[open]").forEach(d=>d.open=false);
 const image=e.target.closest('.image-zoom')?.querySelector("img")||e.target.closest('.detailphoto img,.listing-gallery img');if(image){formDialog("Image preview",`<img class="lightbox-image" src="${esc(image.currentSrc||image.src)}" alt="${esc(image.alt)}">`);return;}
 const b=e.target.closest("button");if(!b||!Object.keys(b.dataset).length)return;
 const d=b.dataset;
 if("pushEnable" in d||"pushDisable" in d||"pushAll" in d){run(async()=>{if(!active())throw Error("Active account required.");if("pushEnable" in d){await enablePush(service,document.body.dataset.pushKey);toast("Device notifications enabled.");}else if("pushAll" in d){if(!confirm("Turn off notifications on every device linked to this account?"))return;await service.pushRemoveAll();try{await disablePush(service);}catch{/* The server-side revocation already succeeded. */}toast("Account device notifications disabled.");}else{await disablePush(service);toast("Device notifications disabled.");}refreshPushStatus();},b);return;}
 if("theme" in d){const dark=document.documentElement.dataset.theme!=="dark";document.documentElement.dataset.theme=dark?"dark":"light";try{localStorage.setItem("ak.theme",dark?"dark":"light");}catch{/* Theme changes still apply for this page view. */}syncTheme();return;}
 if(d.calendarExport){const r=state.rows.find(r=>r.id===d.calendarExport);if(r)downloadText(calendarFile(r),"applikado-deadline.ics","text/calendar");return;}
 if("homePreview" in d){const f=$("#settings");if(f&&validateForm(f))$("#homepage-preview").innerHTML=homepagePreview(Object.fromEntries(new FormData(f)));return;}
 if("contentBackup" in d||"mediaAudit" in d){run(async()=>{if(!active()||state.users.get(state.session)?.role!=="editor"||page!=="cms")throw Error("Editor access required.");const version=routeVersion,session=state.session;if("contentBackup" in d){const backup=await service.contentBackup();if(state.session!==session||routeVersion!==version)return;downloadText(JSON.stringify(backup,null,2),"applikado-content-"+new Date().toISOString().slice(0,10)+".json","application/json");toast("Content snapshot downloaded.");}else{const rows=await service.mediaAudit();if(state.session!==session||routeVersion!==version)return;state.mediaAudit=rows;render();toast("Media inventory refreshed.");}},b);return;}
 if("exportListings" in d){if(active()&&state.users.get(state.session)?.role==="editor")downloadText(listingCsv(state.rows),"applikado-listings.csv","text/csv");return;}
 if("printResume" in d){const f=$("#resume-worksheet");if(f)downloadText(resumeHtml(Object.fromEntries(new FormData(f))),"AppliKado-Resume.html","text/html");return;}
 if(d.share){const url=new URL('/opportunity?id='+encodeURIComponent(d.share),location.origin).href;run(async()=>{if(navigator.share){await navigator.share({url});}else{await navigator.clipboard.writeText(url);toast("Link copied.");}},b);return;}
 if("preview" in d){const f=$('#edit'),data=Object.fromEntries(new FormData(f));formDialog("Listing preview",`<h2>${esc(data.title)}</h2><p>${esc(data.organization)} · ${esc(data.category)}</p><p>${formattedText(data.summary)}</p><h3>Eligibility</h3><p>${formattedText(data.audience)}</p><h3>Requirements</h3><p>${formattedText(data.details)}</p>`);return;}

 if("clear" in d){const f=$("#filters");for(const el of f.querySelectorAll("input,select"))if(!el.disabled)el.value=el.name==="sort"?"soon":"";update(f);return;}
 if("retry" in d){if(working||!allowLeave())return;dirty.clear();if($("#dialog").open)$("#dialog").close();invalidateCatalog();loadRoute({reloadIdentity:true});return;}
 if("exportAccount" in d){run(async()=>{if(!state.session)throw Error("Sign in first.");const data=await service.exportAccount();downloadText(JSON.stringify(data,null,2),"applikado-my-data.json","application/json");toast("Your data export is ready.");},b);return;}
 if("deleteAccount" in d){if(working||!allowLeave())return;if(!state.session)return;formDialog("Delete your account?",accountDeletionForm(),{descriptionIds:["dialog-description"]});return;}
 run(async()=>{
  if("google" in d){if(!allowLeave())return;const next=safeNext(params.get("next"),location.href);if(next)sessionStorage.setItem("applikado.auth.next",next);await service.google();dirty.clear();return;}
  if("logout" in d){if(!allowLeave())return;try{await disablePush(service);}catch{toast("Could not fully remove device notifications. Check browser notification settings.","warning");}await service.signOut();dirty.clear();clearAvatarUrl();++identityVersion;Object.assign(state,{session:"",users:new Map(),saved:[],applications:[],applicationRecords:[],recent:[],accountLoading:false,authState:"guest",accountName:"",accountEmail:""});identityReady=true;identityPromise=Promise.resolve({session:""});profilePromise=Promise.resolve();navigate("/",{replace:true});return;}
  if(!await membership(d.save?"Saving opportunities":d.apply?"Applying for opportunities":"This action"))return;
  if(d.report){const r=state.rows.find(r=>r.id===d.report);if(!r)return;formDialog("Report inaccurate listing",`<form id="report" class="stack" data-id="${esc(r.id)}"><label>Reason<textarea name="message" required maxlength="1800"></textarea></label><button class="button">Send report</button></form>`,{focusSelector:"#report textarea"});return;}
  if(d.save){const enabled=!state.saved.includes(d.save);await service.save(d.save,state.session,enabled);state.saved=enabled?[...new Set([...state.saved,d.save])]:state.saved.filter(id=>id!==d.save);updateSaveButtons(d.save);toast(enabled?"Saved to your account.":"Removed from saved opportunities.");return;}
  if(d.apply){const r=state.rows.find(r=>r.id===d.apply);if(!r||closed(r.deadline))throw Error("This opportunity has closed.");if(state.applications.includes(r.id))throw Error("You have already applied for this opportunity.");formDialog("Practice application",'<p id="dialog-description">'+esc(r.title)+' · This is a practice submission to the AppliKado editorial team, not an application to the organizer. Do not include confidential documents.</p><form class="stack" id="apply" data-id="'+esc(r.id)+'">'+field("Display name","name",state.users.get(state.session).name)+'<label>Why would you like to join?<textarea name="message" required minlength="10" maxlength="1800" rows="5" placeholder="Tell us about your interest in this opportunity."></textarea></label><button class="button">Submit application</button></form>',{descriptionIds:["dialog-description"],focusSelector:"#apply textarea"});return;}
  if(state.users.get(state.session)?.role!=="editor")throw Error("Editor access required.");
  if(d.requestReview||d.approve||d.requestChanges){const id=d.requestReview||d.approve||d.requestChanges;const r=state.rows.find(r=>r.id===id&&!r.trashed_at&&r.status==="draft");if(!r)throw Error("Draft unavailable.");if(!d.requestReview&&!state.users.get(state.session)?.is_admin)throw Error("Administrator access required.");const review_state=d.requestReview?"requested":d.approve?"approved":"changes_requested";const revision=r.revision,record=omitKeys(r,["revision","created_at"]);await service.listing({...record,review_state},id,revision);invalidateCatalog();await loadRoute();toast("Editorial review updated.");return;}
  if(d.toggle){const r=state.rows.find(r=>r.id===d.toggle);const revision=r.revision,record=omitKeys(r,["revision","created_at"]);record.status=r.status==="draft"?"published":"draft";if(record.status==="published")record.publish_at=null;await service.listing(record,r.id,revision);invalidateCatalog();await loadRoute();toast("Publication updated.");}
  if(d.restore){const r=state.rows.find(r=>r.id===d.restore);if(!r)return;const revision=r.revision,record=omitKeys(r,["revision","created_at"]);await service.listing({...record,status:"draft",trashed_at:null,publish_at:null},r.id,revision);invalidateCatalog();await loadRoute();toast("Restored as draft.");return;}
  if(d.revision){const v=state.history.find(v=>String(v.id)===d.revision),r=state.rows.find(r=>r.id===v?.listing_id);if(!r||!confirm("Restore this revision as a draft?"))return;const record=omitKeys(v.snapshot,["revision","created_at"]);record.image_rights=record.image_rights||{};await service.listing({...record,status:"draft",review_state:r.review_state,trashed_at:null,publish_at:null},r.id,r.revision);invalidateCatalog();await loadRoute();toast("Revision restored as draft.");return;}
  if(d.delete){const r=state.rows.find(r=>r.id===d.delete);if(!r)return;formDialog("Move opportunity to trash?",`<p id="dialog-description">${esc(r.title)} will be hidden from visitors. You can restore it later.</p><form id="trash" data-id="${esc(r.id)}"><button class="danger-button">Move to trash</button></form>`,{descriptionIds:["dialog-description"]});return;}
  if(d.permanent){const r=state.rows.find(r=>r.id===d.permanent);if(!r)throw Error("Listing unavailable.");formDialog("Permanently delete opportunity?",'<p id="dialog-description"><strong>'+esc(r.title)+'</strong> will be removed from the shared database for every visitor. Saved bookmarks will be removed; submitted application records will be retained without a listing link. This cannot be undone.</p><p id="dialog-alternative">To hide it temporarily, cancel and choose Unpublish instead.</p><form id="delete" data-id="'+esc(r.id)+'" data-revision="'+r.revision+'"><button class="danger-button">Permanently delete</button></form>',{descriptionIds:["dialog-description","dialog-alternative"]});}
 },b);
});
document.addEventListener("submit",e=>{
 const f=e.target;if(f.method==="dialog"){if(!allowDialogClose(f.closest("dialog")))e.preventDefault();return;}
 if(f.classList.contains("hero-search")){e.preventDefault();navigate("explore.html?"+new URLSearchParams(new FormData(f)));return;}
 e.preventDefault();if(working)return;if(f.id==="match-filters"){navigate("/match?"+new URLSearchParams(new FormData(f)));return;}if(f.id==="cms-list-search"){navigate("/cms?"+new URLSearchParams(new FormData(f)));return;}if(f.id==="calendar-filter"){navigate('/calendar?'+new URLSearchParams(new FormData(f)));return;}if(f.id==="email"){const password=f.elements.namedItem("password");if(e.submitter?.value==="link"&&password instanceof HTMLInputElement){password.value="";clearPasswordError(password);}}if(!validateForm(f))return;
 if(f.id==="filters"){update(f);return;}
 const data=Object.fromEntries([...new FormData(f)].filter(([,v])=>typeof v==="string").map(([k,v])=>[k,String(v).trim()]));
 run(async()=>{
  if(f.id==="delete-account"){
   const id=state.session,raw=new FormData(f);if(!id||raw.get("confirmation")!=="DELETE")throw Error("Type DELETE to confirm.");
   const password=raw.get("password");f.elements.password.value="";
   let ownSubscription=null;try{const reg=await navigator.serviceWorker?.getRegistration("/");const sub=await reg?.pushManager.getSubscription();if(sub&&await service.pushStatus(sub.endpoint))ownSubscription=sub;}catch{/* Account deletion can proceed; the server removes the subscription. */}
   await service.deleteAccount(password,"DELETE");dirty.clear();clearAvatarUrl();
   // Only remove data belonging to this account on this device; leave shared preferences alone.
   try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k==="applikado.recent."+id||k?.startsWith("applikado.checklist."+id+"."))localStorage.removeItem(k);}sessionStorage.removeItem("applikado.auth.next");}catch{/* Device-only cleanup is best-effort after server deletion. */}
   try{await ownSubscription?.unsubscribe();}catch{/* The server subscription is already revoked. */}
   try{await service.signOut();}catch{/* The authentication account has already been deleted. */}++identityVersion;Object.assign(state,{session:"",users:new Map(),saved:[],applications:[],applicationRecords:[],recent:[],accountLoading:false,authState:"guest",accountName:"",accountEmail:"",avatarUrl:""});identityReady=true;identityPromise=Promise.resolve({session:""});profilePromise=Promise.resolve();if($("#dialog").open)$("#dialog").close();navigate("/",{replace:true});toast("Your account has been deleted.");return;
  }
  if(f.id==="checklist"){if(!await membership("Saving a checklist"))return;try{localStorage.setItem(checklistKey(state.session,f.dataset.id),JSON.stringify(new FormData(f).getAll("done")));dirty.clean(f);toast("Checklist saved on this device.");}catch{toast("Device storage unavailable.","warning");}return;}
  if(f.id==="recovery"){await service.recovery(data.email);dirty.clean(f);toast("If this account exists, check your email for a recovery link.","info");return;}
  if(f.id==="reset-password"){if(!recoverySession)throw Error("Request a new password recovery email first.");const raw=new FormData(f);if(raw.get("password")!==raw.get("confirm"))throw Error("Passwords do not match.");await service.reset(raw.get("password"));dirty.clean(f);recoverySession=false;navigate("/dashboard",{replace:true});toast("Password updated.");return;}
  if(f.id==="email"){
   const next=safeNext(params.get("next"),location.href);if(next)try{sessionStorage.setItem("applikado.auth.next",next);}catch{/* Continue without preserving the requested return route. */}
   if(e.submitter?.value==="password"){const password=new FormData(f).get("password");if(typeof password!=="string"||password.length<8){const control=f.elements.namedItem("password");passwordError(control,"Enter a password with at least 8 characters to sign in with a password.");focusElement(control);return;}const authResult=await service.password(data.email,password,data.name,page==="register");dirty.clean(f);if(authResult.session){await loadIdentity();navigate(next||(state.users.get(state.session)?.course?"/dashboard":"/onboarding"),{replace:true});return;}const result=successRegion("Check your inbox.","Check your inbox to verify your email.");f.replaceChildren(result);focusElement(result);return;}
   await service.email(data.email,data.name,page==="register");dirty.clean(f);const result=successRegion("Check your inbox.","We sent a secure sign-in link to "+data.email+". Open it to continue. Check spam if needed.","Use a different email");f.replaceChildren(result);focusElement(result);return;
  }
  if(!await membership("Submitting this form"))return;
  if(f.id==='avatar-settings'){const files=Array.from(f.elements.avatar.files);if(files.length!==1)throw Error('Choose a photo.');const [blob]=await prepareImages(files);const path=await service.avatar(blob,state.session);state.users.get(state.session).avatar_path=path;dirty.clean(f);await refreshAvatarUrl();render();toast('Profile photo saved.');return;}
  if(f.dataset.track){await service.track(f.dataset.track,state.session,data.stage,data.notes);const record=state.applicationRecords.find(r=>r.id===f.dataset.track);if(record)Object.assign(record,{stage:data.stage,notes:data.notes});dirty.clean(f);toast("Progress saved.");return;}
  if(f.id==="report"){const r=state.rows.find(r=>r.id===f.dataset.id);if(!r)throw Error("Listing unavailable.");await service.submit({id:submissionKeys.get(f),kind:"Contact message",title:"Report: "+r.title.slice(0,150),listing_id:null,name:state.users.get(state.session).name,message:data.message});dirty.clean(f);submissionKeys.clear(f);$("#dialog").close();toast("Report sent to the editorial team.");return;}
  if(f.id==="profile-settings"){
   const profile=await service.updateProfile({p_name:data.name,p_university:data.university,p_course:data.course,p_year_level:data.year_level,p_interests:new FormData(f).getAll("interests"),p_location:data.preferred_location||""});
   dirty.clean(f);state.users.set(state.session,profile);state.accountName=profile.name;updateHeader();if(page==="onboarding")navigate("/dashboard");else if(page==="profile")render();toast("Profile saved to your account.");return;
  }
  if(f.id==="apply"||f.id==="contact"){
   const r=f.id==="apply"?state.rows.find(r=>r.id===f.dataset.id):null;
   if(f.id==="apply"&&(!r||closed(r.deadline)||state.applications.includes(r.id)))throw Error("This opportunity is unavailable or already applied for.");
   const submitted=await service.submit({id:submissionKeys.get(f),kind:r?"Practice application":"Contact message",title:r?.title||(params.get("copyright")==="1"?"Copyright concern: "+data.title.replace(/^Copyright concern:\s*/i, "").slice(0,140):data.title),listing_id:r?.id||null,name:data.name,message:data.message});
   let applicationResult=null;
   if(r){state.applicationRecords=[submitted,...(state.applicationRecords||[])];state.applications.push(r.id);let applyButton=null;document.querySelectorAll("[data-apply]").forEach(b=>{if(b.dataset.apply===r.id){applyButton=applyButton||b;b.disabled=true;b.textContent="Application submitted";}});applicationResult=successRegion("Practice application received.","Your practice submission was received by the AppliKado editorial team. It was not sent to the opportunity organizer.");const anchor=applyButton?.closest(".actions")||applyButton?.parentElement;if(anchor)anchor.insertAdjacentElement("afterend",applicationResult);else $("#main")?.prepend(applicationResult);}
   dirty.clean(f);submissionKeys.clear(f);if($("#dialog").open){if(r)dialogOpener=null;$("#dialog").close();}f.reset();if(applicationResult)focusElement(applicationResult);else toast("Received by the editorial team.");return;
  }
  if(state.users.get(state.session)?.role!=="editor")throw Error("Editor access required.");
  if(f.id==="edit"){
   const id=f.dataset.id||"entry-"+crypto.randomUUID(), old=state.rows.find(r=>r.id===id), revision=formRevision;
   const fields=omitKeys(data,["remove_media","image_alt","publish_at","reuse_media","status","source_reviewed","rights_author","rights_source","rights_license","rights_confirm"]);const {remove_media,image_alt,publish_at,reuse_media,source_reviewed,rights_author,rights_source,rights_license,rights_confirm}=data;
   let paths=old?.image_paths||[];
   const files=Array.from(f.elements.namedItem("media_files")?.files||[]);
   const status=f.querySelector("#media-status");
   const rightsInput={rights_author,rights_source,rights_license,rights_confirm};
   if(files.length||reuse_media||rights_confirm==="yes")mediaRightsForSave(["new"],{},rightsInput,true);
   if(files.length){
    if(status)status.textContent="Checking and optimizing photos…";
    const prepared=await prepareImages(files);paths=[];
    for(const [i,blob] of prepared.entries()){if(status)status.textContent=`Uploading image ${i+1} of ${prepared.length}…`;paths.push(await service.uploadImage(blob));}
   }else if(remove_media==="yes")paths=[];else if(reuse_media){if(!state.rows.some(r=>r.image_paths?.includes(reuse_media)))throw Error("Choose an available library image.");paths=[reuse_media];}
   if(fields.source_url&&!officialUrl(fields.source_url))throw Error("Use an HTTPS source URL.");
   const record={...fields,id,source_checked_at:fields.source_url&&source_reviewed==="yes"?new Date().toISOString():fields.source_url===old?.source_url?old.source_checked_at||null:null,publish_at:publish_at?new Date(publish_at+":00+08:00").toISOString():null,tags:data.tags.split(",").map(x=>x.trim()).filter(Boolean),status:e.submitter?.value==="published"?"published":"draft"};
   // Keep compatibility with 3.0 until an editor uses uploaded media.
   if(paths.length||old?.image_paths!==undefined||files.length){record.image_paths=paths;record.image_alt=paths.length?(image_alt||""):"";record.image_rights=mediaRightsForSave(paths,old?.image_rights||{},rightsInput,Boolean(files.length||reuse_media||rights_confirm==="yes"));}
   if(status)status.textContent="Saving opportunity…";
   await service.listing(record,id,revision);dirty.clean(f);invalidateCatalog();if(f.isConnected)navigate("cms.html?tab="+(record.status==="draft"?"drafts":"listings"));else toast("Opportunity saved.");return;
  }
  if(f.id==="trash"){const r=state.rows.find(r=>r.id===f.dataset.id);if(!r)throw Error("Listing unavailable.");const revision=r.revision,record=omitKeys(r,["revision","created_at"]);await service.listing({...record,status:"draft",trashed_at:new Date().toISOString()},r.id,revision);invalidateCatalog();$("#dialog").close();navigate("/cms?tab=trash");toast("Moved to trash.");return;}
  if(f.id==="bulk-listings"){const ids=new FormData(f).getAll("selected");if(!ids.length)throw Error("Select at least one listing.");if(!confirm(`Apply ${data.operation} to ${ids.length} listings?`))return;let completed=0;try{for(const id of ids){const r=state.rows.find(r=>r.id===id&&!r.trashed_at);if(!r)continue;const revision=r.revision,record=omitKeys(r,["revision","created_at"]);await service.listing({...record,status:data.operation==="publish"?"published":"draft",...(data.operation==="trash"?{trashed_at:new Date().toISOString()}:{}),...(data.operation==="publish"?{publish_at:null}:{})},r.id,revision);completed++;}}finally{invalidateCatalog();await loadRoute();toast(`${completed} listing changes saved.`);}return;}
  if(f.id==="delete"){await service.listing(null,f.dataset.id,Number(f.dataset.revision));invalidateCatalog();state.saved=state.saved.filter(id=>id!==f.dataset.id);state.applicationRecords=(state.applicationRecords||[]).map(a=>a.listing_id===f.dataset.id?{...a,listing_id:null}:a);$("#dialog").close();navigate("/cms?tab=listings");toast("Opportunity permanently deleted.");return;}
  else if(f.dataset.review)await service.review(f.dataset.review,data.status);
  else if(f.dataset.user){if(!state.users.get(state.session)?.is_admin)throw Error("Administrator access required.");await service.user(f.dataset.user,data.role,data.active==="yes");}
  else if(f.dataset.media){await service.values([{kind:"media",id:f.dataset.media,value:data.description}]);Object.assign(state,await service.site());}
  else if(f.id==="settings"){await service.values(settingsRows(data));Object.assign(state,await service.site());}
  else return;dirty.clean(f);await loadRoute();toast("Changes saved.");
 },e.submitter,{local:f.id==="checklist"});
});
if("serviceWorker" in navigator)navigator.serviceWorker.register("/sw.js").catch(()=>{});
window.addEventListener("popstate",()=>navigate(location.href,{pop:true}));
document.addEventListener("keydown",e=>{const target=e.target;if(target instanceof HTMLElement&&target.matches(".ed-trend-scroll")){const step=Math.max(40,Math.round(target.clientWidth*.75));if(e.key==="ArrowLeft"){target.scrollLeft-=step;e.preventDefault();}else if(e.key==="ArrowRight"){target.scrollLeft+=step;e.preventDefault();}else if(e.key==="Home"){target.scrollLeft=0;e.preventDefault();}else if(e.key==="End"){target.scrollLeft=target.scrollWidth;e.preventDefault();}}wrapModalTab(e);dismissHeaderDisclosures(e);});
window.addEventListener("pageshow",e=>{if(e.persisted&&!dirty.has()&&!working)loadRoute({reloadIdentity:true});});
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&state.session)void refreshAvatarUrl();});
$("#dialog").addEventListener("cancel",e=>{if(!allowDialogClose($("#dialog")))e.preventDefault();});
service.auth.onAuthStateChange((event,session)=>{if(event==="PASSWORD_RECOVERY"){recoverySession=true;setTimeout(()=>navigate("/reset-password",{replace:true}),0);return;}if(["SIGNED_OUT","SIGNED_IN","USER_UPDATED"].includes(event)&&(session?.user.id||"")!==state.session){setTimeout(()=>{if((session?.user.id||"")!==state.session){dirty.clear();if($("#dialog").open)$("#dialog").close();clearAvatarUrl();Object.assign(state,{session:"",users:new Map(),saved:[],applications:[],applicationRecords:[],recent:[],accountName:"",accountEmail:"",authState:"pending"});updateHeader();pageShell();loadRoute({reloadIdentity:true});}},0);}});
try{document.documentElement.dataset.theme=localStorage.getItem("ak.theme")==="dark"?"dark":"light";}catch{/* Use the default theme when storage is blocked. */}syncTheme();
const authFailure=new URLSearchParams(location.hash.slice(1));if(authFailure.has("error_code")){history.replaceState(null,"","/login");page="login";params=new URLSearchParams();document.body.dataset.page=page;document.body.dataset.id="";}
// Resolve the URL and paint the proper shell, even on a direct deep link.
rewriteLinks(document);updateRouteTitle();if(page!=="index")pageShell();delete document.documentElement.dataset.deepLink;
service.site().then(values=>{Object.assign(state,values);if(page==="index"&&$("#hero-intro"))syncHomepage($("#main"),state);}).catch(()=>{});
installGlobalSearch({getRows:publicCatalog,getContext:()=>({member:active(),online:true}),navigate:href=>{if(working){toast("A request is in progress.","info");return;}navigate(href);}});
await loadRoute();

lastRoute=location.pathname+location.search+location.hash;
if(authFailure.has("error_code"))$("#warning").textContent="That email sign-in link is no longer valid. Request a new link and use the latest email.";
