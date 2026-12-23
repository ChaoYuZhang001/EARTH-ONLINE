// Check two portable saves against each other, then import and play them through
// an actual browser. Never write progress to a user's existing browser profile.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium,webkit} from 'playwright'
import {decode} from '../src/game/storage.ts'
import {advance} from '../src/game/life.ts'
import {archive} from '../src/game/core.ts'
import {ENDINGS} from '../src/game/content.ts'

const generate=process.argv.includes('--generate')
const digest=buffer=>createHash('sha256').update(buffer).digest('hex')
const movie=process.env.MOVIE_DIR||'.test-artifacts/movie'
const handoff=join(movie,'transfer.json')
const paths=generate?{
 studio:'.test-artifacts/demo-replay/studio.json',
 newborn:existsSync(handoff)?handoff:'examples/newborn.json'
}:{studio:'examples/studio.json',newborn:'examples/newborn.json'}
const data=Object.fromEntries(Object.entries(paths).map(([k,p])=>[k,readFileSync(p)]))
const a=decode(data.studio.toString()),b=decode(data.newborn.toString())
const previous=b.profile.lives[0],start=a.game.m
assert.equal(start,220)
assert.equal(a.game.company.policy,1)
assert.deepEqual(a.game.company.team,[1063])
assert(a.game.company.payroll>0&&a.game.units[0]>0&&a.game.certs.length)
assert.equal(b.game.m,0)
assert.equal(b.profile.lives.length,1)
assert.equal(b.profile.perks[0],'time')
assert(b.game.birth.talents.includes(b.profile.perks[0]))
assert.deepEqual(a.game.birth,previous.birth)
assert.equal(a.profile.lives.length,0)
const studio={month:start,player:a.game.birth.name,employee:a.game.company.team[0]+1,payroll:a.game.company.payroll}
const newborn={month:b.game.m,player:b.game.birth.name,inherited:b.profile.perks[0]}
while(!a.game.ending&&a.game.m<1200){
 const before=a.game.m
 advance(a.game,Math.min(12,1200-before),'business',a.profile.perks)
 assert(a.game.m>before)
}
archive(a.profile,a.game)
const replayed=a.profile.lives[0]
assert.equal(replayed.score,970)
assert.equal(replayed.age,90)
assert.equal(ENDINGS[replayed.id][0],'大器晚成')
assert.equal(replayed.timeline.at(-1).m,1082)
assert.equal(replayed.timeline.length,previous.timeline.length)
assert.equal(replayed.history.length,previous.history.length)
for(const field of ['history','timeline'])for(const [i,entry] of replayed[field].entries())
 assert.deepEqual(entry,previous[field][i],field+' diverged at '+i)
assert.deepEqual(replayed,previous)
const report={studio,newborn,continued:{policy:'business',months:a.game.m-start,ageMonths:a.game.m,ending:ENDINGS[replayed.id][0],
 score:replayed.score,history:replayed.history.length,milestones:replayed.timeline.length,identical:true},
 sha256:Object.fromEntries(Object.entries(data).map(([k,v])=>['examples/'+k+'.json',digest(v)])),checks:[],errors:[]}
console.log('Replay matches the filmed life.',report.continued)
for(const [key,engine] of [['studio',chromium],['newborn',webkit]]){
 const phone=key==='newborn'
 const browser=await engine.launch(phone?{}:{channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1440,height:810},locale:'zh-CN',isMobile:phone,hasTouch:phone})
  page.setDefaultTimeout(90000)
  page.on('pageerror',e=>report.errors.push(e.message))
  page.on('dialog',async dialog=>{report.errors.push(dialog.message());await dialog.dismiss()})
  await page.goto(pathToFileURL(resolve('EarthOnline.html')).href)
  await page.locator('.home').waitFor()
  await page.locator('button[aria-label="本地存档"]').click()
  await page.locator('input[type=file]').setInputFiles({name:key+'.json',mimeType:'application/json',buffer:data[key]})
  await page.locator('.modal').waitFor({state:'hidden'})
  await page.locator('.character-head .name').filter({hasText:report[key].player}).waitFor({state:'attached'})
  const nav=i=>page.locator('nav button:nth-child('+i+')').click()
  if(phone){
   await nav(5)
   await page.locator('.page-columns .choice-card').filter({hasText:replayed.name+' · 大器晚成'}).click()
   await page.locator('.timeline-modal .replay-panel h3').filter({hasText:replayed.name}).waitFor()
   await page.locator('.timeline-modal .close').click()
   await nav(1)
   await page.locator('.advance').click()
   await page.locator('[aria-label="宣布散会"]').click()
   await page.locator('.event-modal').waitFor({state:'hidden'})
   await page.locator('.feed').filter({hasText:'宣布散会'}).waitFor({state:'attached'})
  }else{
   await nav(2)
   await page.locator('.page-view > .tabs button:nth-child(4)').click()
   await page.locator('.money-line').filter({hasText:'#1064'}).waitFor()
   await nav(1)
   await page.locator('.advance').click()
   await page.locator('.busy-line').waitFor({state:'hidden'})
  }
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  report.checks.push({key,engine:engine.name(),version:browser.version(),action:phone?'archive and first decision':'payroll and advance'})
  console.log('Imported and played',key,engine.name())
 }finally{await browser.close()}
}
assert.deepEqual(report.errors,[])
if(generate){
 mkdirSync('examples',{recursive:true})
 for(const [key,buffer] of Object.entries(data))writeFileSync('examples/'+key+'.json',buffer)
}
report.passed=true
writeFileSync('reports/examples.json',JSON.stringify(report,null,2)+'\n')

