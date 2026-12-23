// Exercise the bundled static server or an explicitly selected preview origin.
// Validate the browser's cache byte-for-byte, then play a turn without a network.
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve, relative } from 'node:path'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
const source=process.env.URL||'http://127.0.0.1:4173/'
const b=await chromium.launch({channel:'chrome'})
const report={source,engine:b.version(),assets:[],errors:[],passed:false}
mkdirSync('reports',{recursive:true})
try{
 const ctx=await b.newContext({viewport:{width:1152,height:768},locale:'zh-CN'})
 const p=await ctx.newPage()
 p.setDefaultTimeout(120000)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,200))})
 await p.goto(source,{waitUntil:'domcontentloaded'})
 await p.locator('.home').waitFor()
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller)
 const bytes=await p.evaluate(async()=>{
   await navigator.serviceWorker.ready
   const [name]=(await caches.keys()).filter(k=>k.startsWith('earth-online-'))
   const cache=await caches.open(name)
   return Promise.all((await cache.keys()).map(async k=>{
     const response=await cache.match(k)
     const data=await response.arrayBuffer()
     const hex=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),c=>c.toString(16).padStart(2,'0')).join('')
     return {name:new URL(k.url).pathname.slice(1),bytes:data.byteLength,hash:hex,mime:response.headers.get('content-type')}
   }))
 })
 report.assets=bytes
 const prefix=new URL('./',source).pathname.slice(1)
 for(const asset of bytes){
   assert(asset.name.startsWith(prefix),'Cached asset outside application path: '+asset.name)
   asset.name=asset.name.slice(prefix.length)
 }
 const expected=readdirSync('dist',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&f.name!=='sw.js').map(f=>relative(resolve('dist'),resolve(f.parentPath,f.name)).replaceAll('\\','/'))
 assert.deepEqual(bytes.map(v=>v.name).sort(),['',...expected].sort())
 for(const a of bytes){
   assert.equal(a.hash,createHash('sha256').update(readFileSync('dist/'+(a.name||'index.html'))).digest('hex'))
   if(a.name.endsWith('.png'))assert.match(a.mime,/^image\/png/)
 }
 await ctx.setOffline(true)
 await p.reload({waitUntil:'domcontentloaded'})
 await p.locator('.home').waitFor()
 await p.locator('.advance').click()
 await p.locator('.event-modal').waitFor()
 await p.getByRole('button',{name:'接受邀请',exact:true}).click()
 await p.locator('.event-modal').waitFor({state:'hidden'})
 await p.locator('.busy-line').waitFor({state:'hidden'})
 await p.reload({waitUntil:'domcontentloaded'})
 await p.locator('.home').waitFor()
 assert.match((await p.locator('.home').innerText()).replaceAll(/\s/g,''),/2026年10月/)
 assert.deepEqual(report.errors,[])
 report.passed=true
 console.log(bytes.length,'cached requests match local build. Offline advance, event and second reload passed')
}finally{
 writeFileSync('reports/offline.json',JSON.stringify(report,null,2)+'\n')
 await b.close()
}
