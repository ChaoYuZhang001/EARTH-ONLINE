import {readdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
const files=['./',...readdirSync('dist',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&f.name!=='sw.js').map(f=>'.'+(f.parentPath+'/'+f.name).replaceAll('\\','/').slice(4))]
const name='earth-online-'+createHash('sha256').update(files.map(s=>s.length>2?s+readFileSync('dist/'+s):s).join('')).digest('hex').slice(0,12)
writeFileSync('dist/sw.js',`
const key=${JSON.stringify(name)}
const paths=${JSON.stringify(files)}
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
`)
console.log('Offline cache',name,'includes',files.length,'resources')
