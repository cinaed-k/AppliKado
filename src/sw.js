// Do not cache account data, API responses, HTML sessions or authentication links.
const CACHE='applikado-offline-v2';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.add('/offline.html')).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('applikado-offline-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.mode==='navigate'&&new URL(e.request.url).origin===self.location.origin)e.respondWith(fetch(e.request).catch(()=>caches.match('/offline.html')));});
// Generic text protects private application details on shared lock screens.
self.addEventListener('push',e=>{e.waitUntil(self.registration.showNotification('AppliKado',{body:'You have new opportunity updates. Open AppliKado to view them.',icon:'/media/app-192.png',tag:'applikado-updates',data:{url:'/notifications'}}));});
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{const url=new URL('/notifications',self.location.origin).href;const list=await self.clients.matchAll({type:'window',includeUncontrolled:true});const exact=list.find(c=>c.url===url);if(exact)return exact.focus();return self.clients.openWindow(url);})());});
