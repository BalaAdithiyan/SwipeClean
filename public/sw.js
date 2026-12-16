const cacheName='swipeclean-BUILD_ID'
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(ASSET_LIST)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('swipeclean-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))
 e.respondWith(caches.open(cacheName).then(async c=>(await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreVary:true}))||fetch(e.request)))
})

