// No persistent drafts or credentials. No automatic write retries.
export const REQUEST_TIMEOUT=20000;
export const trackedForm='form:is(#edit,#settings,#profile-settings,#avatar-settings,#contact,#apply,#report,#resume-worksheet,#checklist,#email,#recovery,#reset-password,#delete-account,[data-track],[data-media],[data-review],[data-user])';
export function boundedFetch(fetcher=globalThis.fetch,ms=REQUEST_TIMEOUT){
 return async(input,init={})=>{
  const original=init.signal||(typeof Request!=='undefined'&&input instanceof Request?input.signal:null);
  const timerController=new AbortController();
  const timeout=typeof AbortSignal.timeout==='function'?AbortSignal.timeout(ms):timerController.signal;
  if(timeout===timerController.signal)setTimeout(()=>timerController.abort(new DOMException('Request timed out','TimeoutError')),ms);
  let signal=timeout;
  if(original){if(typeof AbortSignal.any==='function')signal=AbortSignal.any([original,timeout]);else{const merged=new AbortController();const cancel=source=>merged.abort(source.reason);if(original.aborted)cancel(original);else original.addEventListener('abort',()=>cancel(original),{once:true});timeout.addEventListener('abort',()=>cancel(timeout),{once:true});signal=merged.signal;}}
  try{return await fetcher(input,{...init,signal});}
  catch(error){if(timeout.aborted&&!original?.aborted)throw new Error('Request timed out. Check your connection and verify whether any changes were saved before retrying.');throw error;}
 };
}
export function deadline(promise,ms=60000){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('Request timed out. Please retry.')),ms);})]).finally(()=>clearTimeout(timer));}
export function sameSubmission(existing,requested){return !!existing&&['id','kind','listing_id','title','name','message'].every(k=>(existing[k]??null)===(requested[k]??null));}
export function createDirtyTracker(root){
 const dirty=new Set();const tracked=f=>!!f?.matches?.(trackedForm);
 const change=e=>{const form=e.target?.form||e.target?.closest?.('form');if(tracked(form))dirty.add(form);};
 root.addEventListener('input',change);root.addEventListener('change',change);
 const forms=()=>{for(const f of dirty)if(!f.isConnected)dirty.delete(f);return [...dirty];};
 return {has:()=>forms().length>0,inside:el=>forms().some(f=>el.contains(f)),clean:f=>dirty.delete(f),clearInside:el=>{for(const f of forms())if(el.contains(f))dirty.delete(f);},clear:()=>dirty.clear()};
}
export function submissionIds(){const ids=new WeakMap();return {get(form){if(!ids.has(form))ids.set(form,crypto.randomUUID());return ids.get(form);},clear(form){ids.delete(form);}};}
