/* works offline: newest page when online, saved copy otherwise */
const C='rashidi-tests-1',CORE=['./','manifest.webmanifest','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('rashidi-tests-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.pathname.endsWith('.apk'))return;
  if(/^fonts\.(googleapis|gstatic)\.com$/.test(u.host))return e.respondWith(caches.match(r).then(h=>h||fetch(r).then(x=>{const y=x.clone();caches.open(C).then(c=>c.put(r,y));return x})));
  if(u.origin!==location.origin)return;
  const key=r.mode==='navigate'?'./':r;
  e.respondWith(fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(C).then(c=>c.put(key,y))}return x}).catch(()=>caches.match(key)));
});
