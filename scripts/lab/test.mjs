import {chromium,webkit} from 'playwright'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {decode} from '../../src/game/storage.ts'
import {advance,create} from '../../src/game/life.ts'
import {birth} from '../../src/game/content.ts'
const online=process.argv.includes('--pages')
const home=online?process.env.URL:pathToFileURL(resolve('EarthOnline.html')).href
if(online)assert.equal(home,'https://chaoyuzhang001.github.io/EARTH-ONLINE/')
const href=online?new URL('reports/validation.html',home).href:pathToFileURL(resolve('reports/validation.html')).href
const root='.test-artifacts/lab'
mkdirSync(root,{recursive:true})
const report={checks:[],errors:[],passed:false}
function pass(s){console.log(s);report.checks.push(s)}
const original=JSON.parse(readFileSync('reports/stress-500.json','utf8')).rows
for(const phone of [false,true]){
 const browser=await (phone?webkit.launch():chromium.launch({channel:'chrome'}))
 try{
  const ctx=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1440,height:930},hasTouch:phone,isMobile:phone,acceptDownloads:true})
  const p=await ctx.newPage()
  p.setDefaultTimeout(150000)
  const click=async q=>phone?await p.locator(q).first().tap():await p.locator(q).first().click()
  const set=async(q,v)=>p.locator(q).selectOption(String(v))
  const replay=async()=>{
    await p.waitForFunction(()=>document.querySelector('#status').innerText.includes('已核对')||document.querySelector('#feedback.warn')||window.uiError)
    const msg=await p.locator('#feedback').innerText()
    assert.equal(await p.locator('#feedback.warn').count(),0,msg)
    assert.match(await p.locator('#status').innerText(),/已核对/)
    assert.equal(await p.locator('#readouts .path').count(),2)
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),await p.evaluate(()=>innerWidth))
  }
  p.on('pageerror',async e=>{report.errors.push(e.message);console.error(e);await p.evaluate(()=>{window.uiError=true}).catch(()=>{})})
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,200))})
  p.on('request',request=>{
    if(/^https?:/.test(request.url())&&(!online||!request.url().startsWith(home)))report.errors.push('Unexpected remote request')
  })
  await p.goto(href+'#1')
  await replay()
  assert.equal(await p.locator('#experiments tr').count(),5)
  await p.screenshot({path:root+'/'+(phone?'phone':'pc')+'.png',animations:'disabled',fullPage:true})
  pass((phone?'WebKit touch':'Chrome desktop')+' · '+(online?'Pages':'offline')+' replay verified two trajectories and matched the recorded ending, time, score, real wealth, 30-year CPI and all observations through month 216')
  await click('[data-cat=city]');await set('#metric','salaryRatio')
  await click('[data-cat=industry]');await set('#sector','4');await set('#metric','quote')
  await click('#curve')
  assert.match(await p.locator('.A label').innerText(),/建筑地产/)
  await set('#country','印度');await set('#policy','balanced')
  await p.locator('#find').fill(String(original[0].seed))
  assert.equal(await p.locator('#table tr').count(),1)
  await click('#reset')
  await click('#next');await click('#prev')
  pass((phone?'WebKit touch':'Chrome desktop')+' · time slider, sector and price filters, row search and pagination')
  if(!phone){
    const csv=p.waitForEvent('download')
    await click('#csv')
    await (await csv).saveAs(root+'/matrix.csv')
    assert.equal(readFileSync(root+'/matrix.csv','utf8').split('\r\n').length,501)
    pass('CSV export contains exactly 500 observations plus a header')
    await click('[data-cat=life]')
    await set('#branchTime',192)
    await set('#alternate','career')
    await replay()
    await p.locator('#at').fill('253')
    await click('#later')
    assert.equal(await p.locator('#at').inputValue(),'254')
    const get=p.waitForEvent('download')
    await click('[data-save=B]')
    const download=await get
    const path=root+'/adopt.json'
    await download.saveAs(path)
    const g=decode(readFileSync(path,'utf8')).game
    const expected=create(birth(original[0].seed),0)
    for(let m=0;m<254;m++)advance(expected,1,m<192?'balanced':'career')
    assert.deepEqual(g,expected,'Lab export diverges from the unmodified simulation')
    pass('Exported branch uses the same engine, including every worker, every month and the RNG state')
    await set('#policy','idle')
    await click('#table tr')
    await replay()
    await click('[data-cat=city]');await set('#metric','cpi')
    await p.locator('#at').fill('360')
    assert.equal(await p.locator('[data-save=A]').isDisabled(),true)
    assert.notEqual(await p.locator('.A strong').innerText(),'—')
    pass('An early death still shows comparable CPI at month 360, but cannot export an invalid posthumous save')
    await p.goto(home)
    await p.locator('.home').waitFor()
    await click('[aria-label="本地存档"]')
    await p.locator('input[type=file]').setInputFiles(path)
    await p.locator('.modal').waitFor({state:'hidden'})
    await p.locator('.character-head .name').filter({hasText:g.birth.name}).waitFor()
    const read=async()=>p.evaluate(()=>new Promise((ok,no)=>{
       const db=indexedDB.open('earth-online',1)
       db.onerror=()=>no(db.error)
       db.onsuccess=()=>{
        const t=db.result.transaction('slots').objectStore('slots').get('auto')
        t.onsuccess=()=>{const g=t.result.game;db.result.close();ok([g.m,g.rng,g.world.rng,g.cash,g.world.cpi,g.birth.seed])}
        t.onerror=()=>no(t.error)
       }
    }))
    const toView=g=>[g.m,g.rng,g.world.rng,g.cash,g.world.cpi,g.birth.seed]
    assert.deepEqual(await read(),toView(expected))
    await click('.advance')
    await p.locator('.busy-line').waitFor({state:'hidden'})
    advance(expected,1)
    for(let i=0;i<100&&(await read())[0]!==255;i++)await p.waitForTimeout(100)
    assert.deepEqual(await read(),toView(expected))
    pass('Imported via the '+(online?'Pages':'standalone')+' game UI, played one more manual month and matched the model again')
  }else{
    await set('#gameSelect','311')
    await replay()
    await click('details>summary')
    assert.equal(await p.locator('#endings>div').count(),10)
    await p.setViewportSize({width:320,height:568})
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320)
    pass('WebKit · second seed and interactive ending guide')
  }
 }catch(e){
   report.errors.push(String(e).slice(0,320))
   console.error(String(e).slice(0,700))
   process.exitCode=1
 }finally{
   await browser.close()
   writeFileSync('reports/lab.json',JSON.stringify(report,null,2)+'\n')
 }
}
assert.deepEqual(report.errors,[])
report.passed=true
writeFileSync('reports/lab.json',JSON.stringify(report,null,2)+'\n')
