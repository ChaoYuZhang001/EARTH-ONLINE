// Production verification in fresh browser contexts, with output isolated from
// the original test reports. This script never writes to the remote repository.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import { chromium, webkit } from 'playwright'

const base='https://chaoyuzhang001.github.io/EARTH-ONLINE/'
mkdirSync('.test-artifacts',{recursive:true})
const work=mkdtempSync(resolve('.test-artifacts/pages-'))
console.log('Site checks:',work)
const report={base,started:new Date().toISOString(),assets:[],browsers:[],media:[],passed:false}
const digest=data=>createHash('sha256').update(data).digest('hex')
const readReport=file=>JSON.parse(readFileSync(join(work,'reports',file+'.json'),'utf8'))
const run=(script,...flags)=>{
  const p=spawnSync(process.execPath,[resolve('scripts',script),...flags],{cwd:work,env:{...process.env,URL:base},stdio:'inherit',timeout:600000})
  if(p.error)throw p.error
  assert.equal(p.status,0,script+' failed, see '+work)
}
async function compare(local,remote){
  const url=new URL(remote,base)
  const res=await fetch(url,{signal:AbortSignal.timeout(120000)})
  assert.equal(res.status,200,'HTTP '+res.status+' at '+url)
  const bytes=Buffer.from(await res.arrayBuffer())
  const sha256=digest(bytes)
  assert.equal(sha256,digest(readFileSync(local)),remote+' differs from '+local)
  report.assets.push({remote,bytes:bytes.length,sha256})
}
async function extras(mobile){
  const browser=await (mobile?webkit.launch():chromium.launch({channel:'chrome'}))
  const errors=[]
  try{
    const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},locale:'zh-CN',hasTouch:mobile,isMobile:mobile})
    p.setDefaultTimeout(90000)
    p.on('pageerror',err=>errors.push(err.message))
    p.on('console',event=>{if(event.type()==='error')errors.push(event.location().url+' '+event.text().slice(0,200))})
    p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
    await p.goto(base+'Start.html',{waitUntil:'domcontentloaded'})
    await p.locator('.play').click()
    await p.waitForFunction(()=>document.querySelector('video').currentTime>.1)
    const movie=await p.locator('video').evaluate(v=>({width:v.videoWidth,height:v.videoHeight,duration:v.duration,sound:!v.muted&&!v.paused}))
    assert(movie.width===1920&&movie.height===1080&&Math.abs(movie.duration-80)<.04&&movie.sound)
    await p.locator('.chapters button[data-time="62"]').click()
    await p.waitForFunction(()=>{const v=document.querySelector('video');return !v.seeking&&v.readyState>=2&&v.currentTime>=62})
    await p.locator('video').evaluate(v=>v.pause())
    await p.screenshot({path:join(work,mobile?'film-mobile.png':'film-desktop.png'),fullPage:true})
    await p.locator('a[href="reports/validation.html"]').click()
    await p.waitForFunction(()=>document.querySelector('#gameSelect')?.options.length===500)
    await p.locator('#status').filter({hasText:'已核对'}).waitFor()
    await p.screenshot({path:join(work,mobile?'lab-mobile.png':'lab-desktop.png')})
    await p.locator('a.game').click()
    await p.locator('.home .advance').waitFor()
    assert.equal(p.url(),base)
    assert.deepEqual(errors,[])
    report.media.push({mobile,version:browser.version(),movie,seek:62,samples:500,returnedToGame:true,errors})
    console.log(mobile?'WebKit mobile':'Chrome desktop','passed video, chapter seek, 500-life lab and return to game')
  }finally{await browser.close()}
}
try{
  const dist=readdirSync('dist',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name).replaceAll('\\','/')).sort()
  for(const file of dist)await compare(file,file==='dist/index.html'?'':file.slice(5))
  for(const file of ['showcase.mp4','examples/studio.json','examples/newborn.json','EarthOnline.html','reports/showcase.srt','reports/stress-500.json','reports/endings.json','reports/sensitivity.json','public/earth.svg','docs/cover.jpg','THIRD_PARTY.txt'])await compare(file,file)
  console.log(report.assets.length,'production files match the local release')
  cpSync('dist',join(work,'dist'),{recursive:true})
  run('browser.mjs','all','full')
  for(const name of ['browser-chrome-desktop-full','browser-webkit-mobile-full']){
    const result=readReport(name)
    assert(result.passed&&result.source===base)
    report.browsers.push(result)
  }
  run('offline-check.mjs')
  report.offline=readReport('offline')
  assert(report.offline.passed)
  for(const mobile of [false,true])await extras(mobile)
  cpSync('reports/stress-500.json',join(work,'reports/stress-500.json'))
  run('lab/test.mjs','--pages')
  report.lab=readReport('lab')
  assert(report.lab.passed)
  report.passed=true
}finally{
  report.finished=new Date().toISOString()
  writeFileSync(join(work,'production.json'),JSON.stringify(report,null,2)+'\n')
  console.log('Results:',join(work,'production.json'))
}
