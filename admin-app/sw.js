// Lets the admin app install and open quickly. Always tries the network first, so updates arrive.
const CACHE="mimi-admin-v1";
const FILES=["./","manifest.webmanifest","icon-192.png","icon-512.png",
 "../fonts/bricolage-grotesque-latin-800-normal.woff2","../fonts/nunito-sans-latin-400-normal.woff2","../fonts/nunito-sans-latin-700-normal.woff2"]
 .map(f=>new URL(f,self.location).href);
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys()
 .then(k=>Promise.all(k.filter(n=>n.startsWith("mimi-admin-")&&n!==CACHE).map(n=>caches.delete(n))))
 .then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const r=e.request, url=r.mode==="navigate"?FILES[0]:r.url;
 if(r.method!=="GET"||!FILES.includes(url))return; // store data and GitHub calls are never cached
 e.respondWith(fetch(r,{cache:"no-cache"})
  .then(res=>{if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(url,copy))}return res})
  .catch(()=>caches.match(url)))});
