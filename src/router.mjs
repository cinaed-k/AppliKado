// All routes are virtual: one index.html serves the application.
import {categories} from './catalog.mjs';
export const routePages=['index','explore',...categories.map(c=>c[0]),'opportunity','saved','about','resources','deadlines','faq','contact','login','register','profile','dashboard','applications','cms','match','notifications','calendar','organizations','privacy','terms','credits','forgot-password','reset-password','not-found','onboarding','toolkit'];
export function parseRoute(input,base='https://applikado.invalid/'){
 try{
  const u=new URL(input,base);if(u.origin!==new URL(base).origin)return null;
  const slug=u.pathname.replace(/^\//,'').replace(/\/$/,'').replace(/\.html$/,'');
  if(slug.includes('/'))return null;
  const params=new URLSearchParams(u.search);let page=slug||'index',id='';
  if(/^listing-[a-z0-9-]+$/.test(page)){id=page.slice(8);page='opportunity';params.set('id',id);}
  if(!routePages.includes(page))return null;
  if(page==='opportunity')id=params.get('id')||'';
  return {page,id,params,href:(page==='index'?'/':'/'+page)+(params.size?'?'+params:'')+u.hash};
 }catch{return null;}
}
export const routeTitle=p=>categories.find(c=>c[0]===p)?.[1]||({index:'Find your next opportunity',explore:'Explore opportunities',saved:'Saved opportunities',opportunity:'Opportunity details',login:'Sign in',register:'Create an account',profile:'Your profile',dashboard:'Student dashboard',applications:'My applications',cms:'Editorial desk',contact:'Contact',about:'About us',resources:'Student resources',deadlines:'Upcoming deadlines',faq:'FAQs',match:'AppliMatch',notifications:'Notifications',calendar:'Opportunity calendar',organizations:'Organizations',privacy:'Privacy notice',terms:'Terms of use',credits:'Copyright & media credits','forgot-password':'Reset your password','reset-password':'Choose a new password','not-found':'Page not found',onboarding:'Set up your profile',toolkit:'Application toolkit'}[p]);
function sortedParams(params){
 return [...params].sort(([leftKey,leftValue],[rightKey,rightValue])=>leftKey<rightKey?-1:leftKey>rightKey?1:leftValue<rightValue?-1:leftValue>rightValue?1:0);
}
export function sameRoute(current,next){
 if(!current||!next||current.page!==next.page||current.id!==next.id)return false;
 const left=sortedParams(current.params),right=sortedParams(next.params);
 return left.length===right.length&&left.every(([key,value],index)=>key===right[index][0]&&value===right[index][1]);
}
export function rewriteLinks(root,base=document.baseURI){
 for(const a of root.querySelectorAll('a[href]')){
  const href=a.getAttribute('href');if(!href||href.startsWith('#')||a.hasAttribute('download'))continue;
  const route=parseRoute(href,base);if(route)a.setAttribute('href',route.href);
 }
}
