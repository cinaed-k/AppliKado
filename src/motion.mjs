/* AppliKado 20.3 — optional motion layer. No network, data or router dependencies. */
const directoryGroups = [
  ['.directory-page > .page-title,.directory-page > .description','intro'],
  ['.directory-tabs','reveal'],
  ['#output .listing','stagger'],
  ['#split-detail .detailgrid .page-title','reveal'],
  ['#split-detail .detailphoto','photo'],
  ['#split-detail .facts > div','stagger'],
  ['#output .illustrated-empty,.source-directory-note','reveal'],
  ['.source-resources .sectionhead','reveal'],['.source-resource-grid > article','stagger'],
];
const proseGroups = [['.page > .page-title,.page > h1','intro'],['.page > .lead,.page > .description','reveal']];
const groups = {
  ...Object.fromEntries(['explore','saved','scholarships','internships','competitions','events','courses'].map(page=>[page,directoryGroups])),
  deadlines: [...proseGroups,['.deadline-summary,.deadline-group > h2','reveal'],['.deadline-list > .deadline-item','stagger'],['#deadline-results .illustrated-empty','reveal']],
  opportunity: [['.detailgrid .page-title,.detailgrid .org,.detailgrid .lead','intro'],['.detailphoto','photo'],['.listing-gallery .image-zoom','stagger'],['.facts > div','stagger'],['.page > .illustrated-empty','reveal']],
  calendar: [['.calendar-heading','intro'],['.calendar-board .calendar-month,.calendar-agenda > h2','reveal'],['.calendar-agenda .agenda-item','stagger'],['.calendar-agenda .calendar-empty','reveal']],
  profile: [['.student-space > h1,.profile-layout > aside','reveal']],
  onboarding: [['.student-space > h1,.profile-layout > aside','reveal']],
  applications: [['.student-space > h1,.student-space > p:not(.eyebrow)','intro'],['.student-space > .account-panel > h2','reveal'],['.application-row,.illustrated-empty','stagger']],
  notifications: [...proseGroups,['.push-settings > h2','reveal'],['.notifications-list > .account-panel','stagger'],['.notifications-list .illustrated-empty','reveal']],
  toolkit: [['.toolkit > h1,.toolkit > p','intro'],['.toolkit-grid > .account-panel > h2','reveal']],
  organizations: [...proseGroups,['.page > .account-panel','stagger']],
  faq: [...proseGroups,['.question','stagger']],
  contact: proseGroups, privacy: proseGroups, terms: proseGroups, credits: proseGroups,
  login: [...proseGroups,['.auth-aside > .eyebrow,.auth-aside > h1,.auth-aside > p:not(.eyebrow)','intro'],['.auth-aside > img','photo']],
  register: [...proseGroups,['.auth-aside > .eyebrow,.auth-aside > h1,.auth-aside > p:not(.eyebrow)','intro'],['.auth-aside > img','photo']],
  'forgot-password': proseGroups, 'reset-password': proseGroups, 'not-found': proseGroups,
  index: [
    ['.herocopy > .eyebrow,.herocopy > h1,.herocopy > .lead,.hero-search,.hero-actions,.hero-note','intro'],
    ['.herofigure','photo'],
    ['.category-section .sectionhead,.featured-section .sectionhead,[data-home-section="show_steps"] .sectionhead','reveal'],
    ['.category-grid > .category-tile','stagger'],
    ['.features > .feature','stagger'],
    ['.steps-grid > article','stagger'],
    ['.final-cta > div','reveal'],['.final-cta > .button','stagger'],
  ],
  about: [
    ['.about-hero > div > .eyebrow,.about-hero > div > h1,.about-hero > div > p:not(.eyebrow),.about-hero > div > .actions','intro'],
    ['.about-image','photo'],
    ['.about-team,.about-purpose > .eyebrow,.about-purpose > h2,.about-purpose > p,.about-values > .eyebrow,.about-values > h2,.project-note','reveal'],
    ['.about-mission-grid > article','stagger'],['.about-journey > li','stagger'],['.about-values .guide-grid > article','stagger'],
  ],
  resources: [['.page-title,.page.prose > .lead,.project-note,.source-resources .sectionhead','reveal'],['.resource-grid > article,.source-resource-grid > article','stagger']],
  cms: [['.page > .page-title,.admincontent > h2,.admincontent > .sectionhead > h2','reveal'],['.ed-heading','reveal'],['.ed-kpis > .ed-kpi','stagger'],['.ed-charts > .ed-panel > h2,.ed-charts > .ed-panel > h3','reveal'],['.ed-track > span,.ed-stack > span','bar'],['.ed-day-track > i','column']],
  match: [['.match-heading','reveal'],['.match-overview > *','stagger'],['.match-grid > .match-card','stagger']],
  dashboard: [['.student-welcome > div','intro'],['.student-welcome > img','photo'],['.student-stats > .student-stat','stagger'],['.student-grid > .account-panel > .sectionhead','reveal'],['.dashboard-cards > .dashboard-card,.student-space .account-list-row','stagger']],
};
export function motionGroups(page) { return Object.hasOwn(groups,page)?groups[page]:[]; }
// Interactive regions stay still after an explicit filter, selection or save action.
export function quietRegion(target) {
  if(!target?.closest)return '';
  if(target.closest('#filters,[data-clear],#output [data-save],.split-list .listing,#split-detail'))return '#output';
  if(target.closest('.match-filters,.match-pagination,.match-card [data-save]'))return '.match-grid';
  if(target.closest('.calendar-toolbar,.calendar-controls'))return '.calendar-layout';
  return '';
}
// Movement is deliberately larger and slower on desktop, but never affects layout.
export function motionFrames(kind, compact=false) {
  if(kind==='bar') return [{transform:'scaleX(0)'},{transform:'scaleX(1)'}];
  if(kind==='column') return [{transform:'scaleY(0)'},{transform:'scaleY(1)'}];
  if(kind==='photo') return [{transform:`translateY(${compact?18:36}px) scale(.965)`},{transform:'translateY(0) scale(1)'}];
  return [{transform:`translateY(${compact?16:kind==='intro'?32:28}px)`},{transform:'translateY(0)'}];
}
/** @returns {{duration: number, delay: number, easing: string, fill: FillMode}} */
export function motionTiming(kind, index=0, compact=false) {
  const chart=kind==='bar'||kind==='column';
  const duration=compact?(chart?780:kind==='photo'?850:680):(chart?1150:kind==='photo'?1250:kind==='intro'?1000:900);
  const delay=kind==='intro'?Math.min(index,5)*(compact?55:105):kind==='stagger'?Math.min(index,4)*(compact?55:115):chart?Math.min(index,5)*(compact?25:45):kind==='photo'?(compact?40:120):0;
  // Backwards fill is essential: delayed animations must hold their first frame,
  // rather than display at rest, jump backwards, and then animate.
  return {duration,delay,easing:'cubic-bezier(.22,.61,.36,1)',fill:'backwards'};
}
export function installMotion(doc=globalThis.document, win=globalThis.window) {
  if(!doc||!win)return ()=>{};
  const main=doc.querySelector('main');
  if(!main||!win.IntersectionObserver||!win.MutationObserver||!win.matchMedia||!win.Element?.prototype.animate)return ()=>{};
  const reduced=win.matchMedia('(prefers-reduced-motion: reduce)'), compact=win.matchMedia('(max-width: 760px)');
  const active=new Map(), pending=new Map(), seen=new Set(), quiet=new Set();
  const isQuiet=el=>[...quiet].some(selector=>el.closest(selector));
  let route='', frame=0, disposed=false;
  const stop=()=>{for(const animation of active.values())animation.cancel();active.clear();};
  const observer=new win.IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const el=entry.target, item=pending.get(el);observer.unobserve(el);pending.delete(el);
      if(!item||seen.has(item.key)||!el.isConnected||reduced.matches||doc.hidden||isQuiet(el))continue;
      seen.add(item.key);
      if(el.contains(doc.activeElement)||entry.boundingClientRect.bottom<=0||entry.boundingClientRect.top<0||active.size>=12)continue;
      const animation=el.animate(motionFrames(item.kind,compact.matches),motionTiming(item.kind,item.index,compact.matches));
      active.set(el,animation);
      animation.onfinish=animation.oncancel=()=>{if(active.get(el)===animation)active.delete(el);};
    }
  },{threshold:0,rootMargin:'0px 0px 64px 0px'});
  function scan(){
    frame=0;if(disposed)return;
    const page=doc.body.dataset.page||'index';
    const next=page+'|'+win.location.pathname+(page==='cms'?win.location.search:page==='opportunity'?'|'+(doc.body.dataset.id||new URLSearchParams(win.location.search).get('id')||''):'');
    if(route!==next){route=next;seen.clear();quiet.clear();observer.disconnect();pending.clear();stop();}
    for(const el of pending.keys())if(!main.contains(el)){observer.unobserve(el);pending.delete(el);}
    for(const [el,animation] of active)if(!main.contains(el)){animation.cancel();active.delete(el);}
    if(reduced.matches||doc.hidden)return;
    for(const [selector,kind] of motionGroups(page)){
      main.querySelectorAll(selector).forEach((el,i)=>{
        const key=selector+'|'+i;
        if(seen.has(key)||pending.has(el)||isQuiet(el)||el.closest('[hidden]')||!el.getClientRects().length)return;
        if(el.getBoundingClientRect().bottom<=0){seen.add(key);return;}
        pending.set(el,{key,kind,index:i});
        observer.observe(el);
      });
    }
  }
  const schedule=()=>{if(!disposed&&!frame)frame=win.requestAnimationFrame(scan);};
  const mutation=new win.MutationObserver(schedule);
  mutation.observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  mutation.observe(doc.body,{attributes:true,attributeFilter:['data-page','data-id']});
  const preference=()=>{if(reduced.matches){observer.disconnect();pending.clear();stop();}else schedule();};
  const visibility=()=>{if(doc.hidden){observer.disconnect();pending.clear();stop();}else schedule();};
  const focus=e=>{for(const [el,animation] of active)if(el.contains(e.target)||e.target.contains?.(el)){animation.cancel();active.delete(el);}};
  const interact=e=>{
    const selector=quietRegion(e.target);if(!selector)return;
    quiet.add(selector);
    for(const [el,item] of pending)if(isQuiet(el)){seen.add(item.key);observer.unobserve(el);pending.delete(el);}
    for(const [el,animation] of active)if(isQuiet(el)){animation.cancel();active.delete(el);}
  };
  for(const event of ['input','change','click','submit'])main.addEventListener(event,interact,true);
  reduced.addEventListener?.('change',preference);doc.addEventListener('visibilitychange',visibility);main.addEventListener('focusin',focus);win.addEventListener('popstate',schedule);
  schedule();
  return ()=>{disposed=true;if(frame)win.cancelAnimationFrame(frame);mutation.disconnect();observer.disconnect();pending.clear();stop();reduced.removeEventListener?.('change',preference);doc.removeEventListener('visibilitychange',visibility);main.removeEventListener('focusin',focus);for(const event of ['input','change','click','submit'])main.removeEventListener(event,interact,true);win.removeEventListener('popstate',schedule);};
}
if(typeof document!=='undefined'&&typeof window!=='undefined')installMotion();
