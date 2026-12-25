const cacheName='shadebook-3'
const files=['./','index.html','icons.js','chart.js','io.js','model.js','ui.js','manage.js','events.js','style.css','400.ttf','700.ttf','photos.webp','cloth.webp','mark.svg','manifest.webmanifest','192.png','512.png']
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(store=>store.addAll(files.map(file=>new Request(new URL(file,self.registration.scope),{cache:"reload"})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(list=>Promise.all(list.filter(k=>k.startsWith('shadebook-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return
 event.respondWith(caches.match(req,{ignoreSearch:true}).then(r=>r||fetch(req)))
})
