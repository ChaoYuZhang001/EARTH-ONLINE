
const key="earth-online-fe67d0ed25ed"
const paths=["./","./earth.svg","./icon-180.png","./icon-192.png","./icon-512.png","./index.html","./manifest.webmanifest","./assets/index-80oPRwf5.js","./assets/index-BgF1Wy5m.css","./assets/press-start-2p-latin-400-normal-KLytu4cr.woff","./assets/press-start-2p-latin-400-normal-_wFEWmAB.woff2","./assets/space-grotesk-latin-ext-wght-normal-D9tNdqV9.woff2","./assets/space-grotesk-latin-wght-normal-BhU9QXUp.woff2","./assets/space-grotesk-vietnamese-wght-normal-D0rl6rjA.woff2","./assets/worker-Dk2Rqope.js"]
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(cache=>cache.addAll(paths)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('earth-online-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',event=>{
  const r=event.request
  if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return
  event.respondWith(caches.open(key).then(async cache=>{
    if(r.mode==='navigate'){
      try{return await fetch(r)}catch{return await cache.match('./index.html')}
    }
    // Static same-origin release assets have content-hashed URLs. Vite preview
    // emits Vary: Origin. A module's navigation request and a response precached by
    // the worker can otherwise miss each other while offline.
    return await cache.match(r,{ignoreVary:true})||fetch(r)
  }))
})
