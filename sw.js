const CACHE='voy27-handbook-v3';
const files=['./','index.html','help.html','vendor/leaflet.css','vendor/leaflet.js','assets/italia.css',...['termini','leonardo','ticket-machine','fco-platform'].map(k=>'assets/rail-photos/'+k+'.webp'),...['3-1','3-2','3-3','3-alt'].map(k=>'assets/city-photos/'+k+'.webp'),...['app','maps','cities','shared-plan','ship','prep','guide'].map(k=>'assets/'+k+'.js'),...['trip','transport','ship','checklist','routes',...Array.from({length:9},(_,i)=>'cities/b'+(i+1))].map(k=>'data/'+k+'.enc')].map(p=>new URL(p,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!files.includes(e.request.url))return;
 e.respondWith((async()=>{let cache=await caches.open(CACHE);try{let r=await fetch(e.request,{cache:'no-cache'});if(r.ok)await cache.put(e.request,r.clone());return r}catch{return (await cache.match(e.request))||Response.error()}})())
});
