/* AppliKado 20.1 — optional motion layer. No network, data or router dependencies. */
const groups = {
  index: [
    ['.herocopy > .eyebrow,.herocopy > h1,.herocopy > .lead,.hero-search,.hero-actions,.hero-note','intro'],
    ['.herofigure','photo'],
    ['.category-section .sectionhead,.featured-section .sectionhead,[data-home-section="show_steps"] .sectionhead','reveal'],
    ['.category-grid > .category-tile,.features > .feature,.steps-grid > article','stagger'],
    ['.final-cta','reveal'],
  ],
  about: [
    ['.about-hero > div,.about-image','intro'],
    ['.about-team,.about-purpose > .eyebrow,.about-purpose > h2,.about-purpose > p,.about-values > .eyebrow,.about-values > h2,.project-note','reveal'],
    ['.about-mission-grid > article,.about-journey > li,.about-values .guide-grid > article','stagger'],
  ],
  resources: [['.page-title,.page.prose > .lead,.project-note','reveal'],['.resource-grid > article','stagger']],
  cms: [['.ed-track > span,.ed-stack > span','bar'],['.ed-day-track > i','column']],
};
export function motionFrames(kind, compact=false) {
  if(kind==='bar') return [{transform:'scaleX(0.12)'},{transform:'scaleX(1)'}];
  if(kind==='column') return [{transform:'scaleY(0.12)'},{transform:'scaleY(1)'}];
  if(kind==='photo') return [{opacity:.78,transform:`translateY(${compact?8:14}px)`},{opacity:1,transform:'translateY(0)'}];
  return [{opacity:.72,transform:`translateY(${compact?8:16}px)`},{opacity:1,transform:'translateY(0)'}];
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
      if(el.contains(doc.activeElement)||entry.boundingClientRect.bottom<=0)continue;
      const animation=el.animate(motionFrames(item.kind,compact.matches),{duration:compact.matches?320:item.kind==='bar'||item.kind==='column'?560:480,delay:compact.matches?Math.min(item.delay,90):item.delay,easing:'cubic-bezier(.22,.75,.26,1)',fill:'none'});
      active.set(el,animation);
      animation.onfinish=animation.oncancel=()=>{if(active.get(el)===animation)active.delete(el);};
    }
  },{threshold:0.1});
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
        pending.set(el,{key,kind,delay:Math.min(i%5,4)*(kind==='intro'?55:kind==='stagger'?45:kind==='bar'||kind==='column'?25:0)});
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
