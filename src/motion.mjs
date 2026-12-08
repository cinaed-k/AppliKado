/* AppliKado 20.2 — optional motion layer. No network, data or router dependencies. */
const groups = {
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
  resources: [['.page-title,.page.prose > .lead,.project-note','reveal'],['.resource-grid > article','stagger']],
  cms: [['.ed-heading','reveal'],['.ed-kpis > .ed-kpi','stagger'],['.ed-charts > .ed-panel > h2','reveal'],['.ed-track > span,.ed-stack > span','bar'],['.ed-day-track > i','column']],
  match: [['.match-heading','reveal'],['.match-overview > *','stagger'],['.match-grid > .match-card','stagger']],
  dashboard: [['.student-welcome > div','intro'],['.student-welcome > img','photo'],['.student-stats > .student-stat','stagger'],['.student-grid > .account-panel > .sectionhead','reveal']],
};
// Movement is deliberately larger and slower on desktop, but never affects layout.
export function motionFrames(kind, compact=false) {
  if(kind==='bar') return [{transform:'scaleX(0)'},{transform:'scaleX(1)'}];
  if(kind==='column') return [{transform:'scaleY(0)'},{transform:'scaleY(1)'}];
  if(kind==='photo') return [{opacity:.18,transform:`translateY(${compact?18:36}px) scale(.965)`},{opacity:1,transform:'translateY(0) scale(1)'}];
  return [{opacity:kind==='intro'?.25:.32,transform:`translateY(${compact?16:kind==='intro'?32:28}px)`},{opacity:1,transform:'translateY(0)'}];
}
export function motionTiming(kind, index=0, compact=false) {
  const chart=kind==='bar'||kind==='column';
  const duration=compact?(chart?780:kind==='photo'?850:680):(chart?1150:kind==='photo'?1250:kind==='intro'?1000:900);
  const delay=kind==='intro'?Math.min(index,5)*(compact?55:105):kind==='stagger'?Math.min(index,4)*(compact?55:115):chart?Math.min(index,5)*(compact?25:45):kind==='photo'?(compact?40:120):0;
  // Backwards fill is essential: delayed animations must hold their first frame,
  // rather than display at rest, jump backwards, and then animate.
  return {duration,delay,easing:'cubic-bezier(.22,.61,.36,1)',fill:'backwards'};
}
export function installMotion(doc=document, win=window) {
  const main=doc.querySelector('main');
  if(!main||!win.IntersectionObserver||!win.MutationObserver||!win.matchMedia||!win.Element?.prototype.animate)return ()=>{};
  const reduced=win.matchMedia('(prefers-reduced-motion: reduce)'), compact=win.matchMedia('(max-width: 760px)');
  const active=new Map(), pending=new Map(), seen=new Set();
  let route='', frame=0, disposed=false;
  const stop=()=>{for(const animation of active.values())animation.cancel();active.clear();};
  const observer=new win.IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const el=entry.target, item=pending.get(el);observer.unobserve(el);pending.delete(el);
      if(!item||seen.has(item.key)||!el.isConnected||reduced.matches||doc.hidden)continue;
      seen.add(item.key);
      if(el.contains(doc.activeElement)||entry.boundingClientRect.bottom<=0||entry.boundingClientRect.top<0)continue;
      const animation=el.animate(motionFrames(item.kind,compact.matches),motionTiming(item.kind,item.index,compact.matches));
      active.set(el,animation);
      animation.onfinish=animation.oncancel=()=>{if(active.get(el)===animation)active.delete(el);};
    }
  },{threshold:0,rootMargin:'0px 0px 64px 0px'});
  function scan(){
    frame=0;if(disposed)return;
    const page=doc.body.dataset.page||'index';
    const next=page+'|'+win.location.pathname+(page==='cms'?win.location.search:'');
    if(route!==next){route=next;seen.clear();observer.disconnect();pending.clear();stop();}
    for(const el of pending.keys())if(!main.contains(el)){observer.unobserve(el);pending.delete(el);}
    for(const [el,animation] of active)if(!main.contains(el)){animation.cancel();active.delete(el);}
    if(reduced.matches||doc.hidden||!groups[page])return;
    for(const [selector,kind] of groups[page]){
      main.querySelectorAll(selector).forEach((el,i)=>{
        const key=selector+'|'+i;
        if(seen.has(key)||pending.has(el)||el.closest('[hidden]')||!el.getClientRects().length)return;
        if(el.getBoundingClientRect().bottom<=0){seen.add(key);return;}
        pending.set(el,{key,kind,index:i});
        observer.observe(el);
      });
    }
  }
  const schedule=()=>{if(!disposed&&!frame)frame=win.requestAnimationFrame(scan);};
  const mutation=new win.MutationObserver(schedule);
  mutation.observe(main,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  mutation.observe(doc.body,{attributes:true,attributeFilter:['data-page']});
  const preference=()=>{if(reduced.matches){observer.disconnect();pending.clear();stop();}else schedule();};
  const visibility=()=>{if(doc.hidden){observer.disconnect();pending.clear();stop();}else schedule();};
  const focus=e=>{for(const [el,animation] of active)if(el.contains(e.target)){animation.cancel();active.delete(el);}};
  reduced.addEventListener?.('change',preference);doc.addEventListener('visibilitychange',visibility);main.addEventListener('focusin',focus);win.addEventListener('popstate',schedule);
  schedule();
  return ()=>{disposed=true;if(frame)win.cancelAnimationFrame(frame);mutation.disconnect();observer.disconnect();pending.clear();stop();reduced.removeEventListener?.('change',preference);doc.removeEventListener('visibilitychange',visibility);main.removeEventListener('focusin',focus);win.removeEventListener('popstate',schedule);};
}
if(typeof document!=='undefined'&&typeof window!=='undefined')installMotion();
