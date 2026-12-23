// Direct-file playback matters after extraction, independent of the HTTP range test.
import {chromium,webkit} from 'playwright'
import {readFileSync,writeFileSync,existsSync,mkdirSync,copyFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const trial=process.argv.includes('--trial'),temp='.test-artifacts/theater'
mkdirSync(temp,{recursive:true})
const source=trial?'.test-artifacts/movie/edit/first39-check.mp4':'showcase.mp4'
const path=trial?join(temp,'Start.html'):'Start.html'
if(trial){
 mkdirSync(join(temp,'public'),{recursive:true})
 mkdirSync(join(temp,'docs'),{recursive:true})
 copyFileSync('Start.html',path)
 copyFileSync('public/earth.svg',join(temp,'public/earth.svg'))
 copyFileSync('docs/cover.jpg',join(temp,'docs/cover.jpg'))
 copyFileSync(source,join(temp,'showcase.mp4'))
}
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const report={passed:false,files:{'Start.html':digest(path),'showcase.mp4':digest(source),'docs/cover.jpg':digest('docs/cover.jpg')},checks:[],errors:[]}
for(const engine of [chromium,webkit]){
 const mobile=engine===webkit,name=engine.name()
 const browser=await engine.launch(mobile?{}:{channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,locale:'zh-CN'})
  p.setDefaultTimeout(110000)
  p.on('pageerror',e=>report.errors.push(e.message))
  // WebKit uses private blob URLs for part of its native player chrome.
  p.on('request',q=>{if(!/^(file:|blob:(null\/|file:)|data:)/.test(q.url()))report.errors.push('Unexpected request '+q.url().slice(0,80))})
  await p.goto(pathToFileURL(resolve(path)).href,{waitUntil:'domcontentloaded'})
  const v=p.locator('video')
  await p.waitForFunction(()=>document.querySelector('video').readyState>=1||document.querySelector('video').error)
  assert.equal(await v.evaluate(e=>e.error?.message||null),null)
  assert(await v.evaluate(async e=>{const img=new Image();img.src=e.poster;await img.decode();return img.naturalWidth===1920&&img.naturalHeight===1080}))
  assert(await p.locator('.play').isVisible())
  const hrefs=await p.locator('a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href')))
  for(const h of hrefs)if(!trial||!['showcase.mp4','reports/showcase.srt'].includes(h))assert(existsSync(h),h)
  await p.screenshot({path:temp+'/'+name+'-load.jpg',fullPage:true,type:'jpeg',quality:92})
  await p.locator('.play').click()
  await p.waitForFunction(()=>document.querySelector('video').currentTime>.12)
  const timeout=trial?39:80
  const initial=await v.evaluate(e=>({w:e.videoWidth,h:e.videoHeight,duration:e.duration,position:e.currentTime,active:!e.paused,sound:!e.muted}))
  assert(initial.active&&initial.sound&&initial.w===1920&&initial.h===1080&&Math.abs(initial.duration-timeout)<.04)
  await v.evaluate(e=>e.pause())
  const chapters=await p.locator('.chapters button').evaluateAll(nodes=>nodes.map(b=>Number(b.dataset.time)))
  assert.deepEqual(chapters,[0,4,18,29,39,46,56,62,68,76])
  const resolutions=mobile?[[390,844],[320,568],[430,932],[844,390]]:[[1440,900],[1024,768],[768,1024],[1920,1080]]
  for(const [width,height] of resolutions){
   await p.setViewportSize({width,height})
   const dim=await p.evaluate(()=>{
    const box=document.querySelector('video').getBoundingClientRect()
    return {total:document.documentElement.scrollWidth,width:innerWidth,ratio:box.width/box.height}
   })
   assert.equal(dim.total,dim.width)
   assert(Math.abs(dim.ratio-16/9)<.002)
  }
  const [width,height]=resolutions[0]
  await p.setViewportSize({width,height})
  const visited=[]
  for(const selector of (trial?['.chapters button[data-time="4"]','.chapters button[data-time="29"]']:
     ['.chapters button[data-time="18"]','.jump[data-time="45.2"]','.chapters button[data-time="62"]','.jump[data-time="68"]','.chapters button[data-time="76"]'])){
    const target=p.locator(selector)
    const t=Number(await target.getAttribute('data-time'))
    await target.click()
    await p.waitForFunction(time=>{
      const v=document.querySelector('video')
      return !v.seeking&&!v.paused&&v.readyState>=2&&v.currentTime>=time-.03&&v.currentTime<time+3
    },t)
    await v.evaluate(e=>e.pause())
    const time=await v.evaluate(e=>e.currentTime)
    const current=await p.locator('.chapters button[aria-current]').getAttribute('data-time')
    assert.equal(+current,chapters.filter(s=>s<=time+.001).at(-1))
    visited.push({t,time})
    if(t===(trial?29:68))await p.screenshot({path:temp+'/'+name+'-seek.jpg',fullPage:true,type:'jpeg',quality:92})
  }
  const journey=[]
  if(!trial){
    // Exercise the linked application, including its worker, via a plain file URL.
    await p.locator('a[href="reports/validation.html"]').click()
    await p.locator('#gameSelect').waitFor()
    await p.waitForFunction(()=>document.querySelector('#gameSelect').options.length===500)
    journey.push('lab')
    await p.locator('a.game').click()
    await p.locator('.home .advance').waitFor()
    assert(await p.locator('.character-head').textContent().then(v=>v.includes('林远')))
    journey.push('game')
    await p.locator('[aria-label="增加兼职打工"]').click()
    await p.locator('[aria-label="增加副业创作"]').click()
    await p.locator('.time-left').filter({hasText:'0'}).waitFor({state:'attached'})
    await p.locator('.home .advance').click()
    await p.locator('.event-modal [aria-label="接受邀请"]').click()
    await p.locator('.event-modal').waitFor({state:'hidden'})
    journey.push('first decision')
  }
  report.checks.push({name,version:browser.version(),initial,resolutions,visited,links:hrefs.length,journey})
  console.log(name,initial.duration+' s · '+visited.length+' chapter/save seeks · '+resolutions.length+' sizes')
 }catch(e){
  report.errors.push(e.message.slice(0,480))
  console.error(e)
 }finally{await browser.close()}
}
report.passed=report.checks.length===2&&report.errors.length===0
writeFileSync(trial?join(temp,'trial.json'):'reports/theater.json',JSON.stringify(report,null,2)+'\n')
assert(report.passed)

