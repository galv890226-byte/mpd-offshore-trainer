/* MPD Offshore Trainer · funciona sin internet una vez abierta */
const V='mpd-trainer-v2';
const FILES=['./','index.html','shop.html','rigup3d.html','eq3d.html','cor3d.html','gas3d.html','pt3d.html','mpd3d-lib.js','mpd3d-lib2.js','iwcf3d.js','vendor/three.min.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
/* red primero (para recibir actualizaciones); si no hay red, copia guardada */
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
