import {chromium} from 'playwright'
import {readFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {button,nav,Rig,tab,takes} from './rig.mjs'
import {file,dry,fps,fr,duration} from './shared.mjs'
const studioSave=process.argv.includes('--studio-save')
const openingOnly=process.argv.includes('--opening-only')
if(openingOnly)assert(process.env.MOVIE_DIR&&!dry,'Use a separate MOVIE_DIR for the new take')
if(studioSave)assert(dry,'Run --studio-save together with --preview, in an isolated output directory')

// All decisions below use visible live controls. No game-state constructor, seed
// override, injected bank balance, save rewrite or replacement rendering is used.
async function desktop(c){
  const page=c.page
  const go=(t,q,d=.62,x=.5,y=.5)=>c.click(t,q,d,x,y)
  const hold=(t,tag)=>c.until(t).then(()=>tag?c.shot(tag):null)
  const begin=key=>c.start(key,...takes[key])
  const text=async (q,terms,timeout=45000)=>{
    const end=Date.now()+timeout
    do{
      const found=await page.evaluate(({q,terms})=>[...document.querySelectorAll(q)].some(n=>n.textContent.includes(terms)),{q,terms})
      if(found)return
      await wait(30)
    }while(Date.now()<end)
    throw Error('Expected '+q+' to contain '+terms+' at '+c.frame)
  }
  const move=(t,q,d,dx=.5,dy=.5)=>c.move(t,q,d,dx,dy)
  const quickClick=async sel=>{
    const [x,y]=await c.position(sel,.5,.5,true)
    await page.mouse.click(x,y)
  }
  const exportSave=async name=>{
    await quickClick('button[aria-label="本地存档"]')
    await c.ready('.save-row')
    await page.evaluate(()=>{for(const a of document.getAnimations())if(a.effect?.target?.classList?.contains('modal'))a.currentTime=350})
    const download=page.waitForEvent('download')
    await quickClick('.modal-foot .primary')
    await (await download).saveAs(file(name+'.json'))
    await c.settled()
    await quickClick('.modal .close')
    await c.ready('.modal',false)
  }
  // Open the actual full-screen landscape from the September home scene.
  await quickClick('.scenic')
  await c.ready('.landscape-modal .scenic-art')
  await c.prepare()
  await begin('opening')
  await hold(0,'sunrise')
  await hold(1.6,'title')
  await go(3.50,'.cinema-actions .primary',.89)
  await c.ready('.home')
  await hold(4.5,'baseline')
  await go(5.60,button('增加兼职打工'),.84)
  await go(6.45,button('增加副业创作'),.46)
  await text('.time-left','0')
  await hold(7.15,'budget')
  await go(8.10,'.advance',.68,.59)
  await c.ready('.event-modal')
  await text('.event-body','有前途')
  await hold(9.38,'invitation')
  await go(11.05,button('接受邀请'),.82,.73)
  await c.ready('.event-modal',false)
  await hold(11.74,'impact')
  await go(12.45,'.advance',.61)
  await c.settled()
  await hold(13.10,'passage')
  await go(13.8,'.advance',.32,.56)
  await c.ready('.event-modal')
  await text('.event-body','天使投资人')
  await hold(15.1,'payoff')
  await go(16.6,button('负责团队运营'),.73,.68)
  await c.ready('.event-modal',false)
  await hold(17.15,'winter')
  await move(18,nav(3),.81)
  await c.finish()
  if(openingOnly)return

  await begin('career')
  await go(18,nav(3),0)
  await c.ready('.network-map')
  await go(19.05,'.contact-node.inner:nth-of-type(4)',.78)
  await hold(19.30,'ties')
  await go(19.76,'.contact-node.inner:nth-of-type(2)',.44)
  await go(20.35,button('求内推'),.63)
  await text('.toast','愿意内推')
  await hold(21.05,'referral')
  await go(21.90,nav(2),.81)
  await c.ready('.ladder')
  await hold(22.51,'career')
  await go(23.15,tab(2),.52)
  await hold(23.79,'education')
  await go(24.45,tab(3),.42)
  await go(25.36,'.cert-row + .cert-row button',.62)
  await text('.toast','数据分析师')
  await hold(25.83,'diploma')
  await go(26.36,tab(1),.52)
  await c.scroll(27.04,'.page-columns .primary',.77,.52)
  await go(27.52,'.page-columns .primary',.48)
  await text('.toast','入职成功')
  await hold(28.24,'work')
  await move(29,nav(4),.70)
  await c.finish()

  await begin('markets')
  await go(29,nav(4),0)
  await c.ready('.line-plot')
  await hold(29.84,'city')
  await go(30.55,'.metric:nth-child(4)',.51)
  await go(31.35,'.range button:nth-child(4)',.52)
  await move(32.12,'.line-plot',.62,.08,.7)
  await move(33.57,'.line-plot',1.45,.91,.39)
  await hold(33.76,'price')
  await go(34.46,'.metric:nth-child(3)',.67)
  await c.scroll(35.36,'.stock-table button:nth-of-type(1)',.62,.66)
  await hold(35.71,'sectors')
  await go(36.37,'.stock-table button:nth-of-type(1)',.59,.48)
  await c.ready('.trade')
  await c.scroll(36.89,'.trade .primary',.72,.44)
  await go(37.63,button('确认买入'),.64)
  await text('.toast','买入智能科技')
  await hold(38.34,'fund')
  await move(39,nav(2),.63)
  await c.finish()

  await begin('studio')
  await go(39,nav(2),0)
  await go(39.63,tab(4),.55)
  await c.ready('.business-options')
  await c.scroll(40.37,'.page-columns .primary',.77,.49)
  await hold(40.60,'pitch')
  await go(41.23,'.page-columns .primary',.6)
  await c.ready('[aria-label="员工薪资策略"]')
  await c.scroll(41.83,'[aria-label="员工薪资策略"]',.54,.48)
  await go(42.42,button('高薪留才'),.45)
  await text('.toast','高薪留才')
  await go(43.15,nav(1),.66)
  await go(43.94,'.advance',.68)
  await c.settled()
  await go(44.69,nav(2),.61)
  await go(45.14,tab(4),.36)
  await text('.money-line','#1064')
  await hold(45.74,'payroll')
  await c.finish()
  // Optional re-run of the exact same interactions to export a playable branch.
  // Never interrupt the primary capture or introduce a menu in the film.
  if(studioSave){await exportSave('studio');return}

  await begin('future')
  await go(46.43,nav(1),.41)
  await go(47.00,'.rush',.52)
  await go(47.69,button('AI 托管'),.49)
  const select='[aria-label="托管策略"]'
  await c.ready(select)
  await move(48.14,select,.39)
  await page.locator(select).selectOption('business',{force:true})
  c.log('select',{value:'创业经营'})
  await go(48.62,button('这一生'),.38)
  await hold(48.97,'autoplay')
  await go(49.39,button('托管至结局'),.4)
  await go(50.13,button('确认托管至人生结束'),.37,.54)
  await c.ready('.flight,.ending-modal')
  c.present=false
  // The real worker reports every year. Wait for each new projection if the
  // machine is unusually busy, allowing two display refreshes per simulated year.
  let flights=0,prevAge='',lastSeen=0
  while(c.frame<fr(54.14)){
    const status=await page.evaluate(()=>({age:document.querySelector('.flight h2')?.textContent,finished:!!document.querySelector('.ending-award')}))
    if(status.finished)break
    if(status.age&&status.age!==prevAge){
      flights++;prevAge=status.age;lastSeen=c.frame
      if(flights%10===0)c.log('autopilot',{progress:prevAge})
    }
    if(c.frame===fr(51.17))await c.shot('warp')
    await c.until((c.frame+1)/fps,undefined,true)
    if(c.frame-lastSeen>=2&&prevAge&&!dry){
      const until=Date.now()+1600
      while(Date.now()<until&&await page.evaluate(age=>document.querySelector('.flight h2')?.textContent===age,prevAge))await wait(10)
    }
  }
  // Stabilize very fast preview-only playback without discarding any captured frames.
  if(dry){
    let loops=0
    while(!(await page.locator('.ending-modal').count())&&loops++<400){await c.paint();await wait(20)}
  }
  await c.ready('.ending-modal')
  const score=await page.locator('.score strong').textContent()
  const title=await page.locator('.ending-award h1').textContent()
  const age=await page.locator('.ending-award > span').textContent()
  c.log('result',{flights,age,title,score})
  assert.equal(title,'大器晚成')
  assert.ok(Number(score)>0,'a real final score was not displayed')
  await hold(54.62,'score')
  await move(56,button('回放'),.71)
  await c.finish()

  await begin('memories')
  await go(56,button('回放'),0)
  await c.ready('.replay-panel')
  await go(56.79,'.replay-speed button:nth-child(3)',.69)
  await go(57.37,button('播放人生'),.53)
  await hold(58.28,'young')
  await move(59.15,'.life-graph',.73,.67,.84)
  await hold(59.4,'replay')
  await move(60.63,'.timeline-modal .close',1.09)
  await go(61.05,'.timeline-modal .close',.21)
  await c.ready('.timeline-modal',false)
  await move(62,'.draw-btn',.8)
  await c.finish()

  await begin('rebirth')
  await go(62,'.draw-btn',0)
  await c.ready('.birth-card')
  await hold(63.01,'deck')
  await go(63.78,button('换一批'),.60)
  await hold(64.76,'redraw')
  await go(65.48,'.birth-card:nth-child(2)',.68)
  await c.scroll(66.03,'[aria-label="选择永久天赋"]',.8,.47,'.birth-modal .modal-scroll')
  await hold(66.33,'inherited')
  await go(67.03,button('从 0 岁开始'),.65)
  await c.ready('.birth-modal',false)
  await text('.scene-data','0 岁')
  await hold(67.64,'born')
  await c.finish()

  // The split-screen cut bridges a real save export/import. The game is not
  // advanced off camera. Both devices will now confront the same decision.
  const before=await page.evaluate(()=>[window.__film.cues.length,window.__film.events.length])
  await exportSave('transfer')
  const transfer=JSON.parse(readFileSync(file('transfer.json'),'utf8'))
  assert.equal(transfer.game.m,0);assert.ok(transfer.profile.lives.length>0)
  await page.evaluate(([n,m])=>{window.__film.cues.splice(n);window.__film.events.splice(m)},before)
  c.log('transfer',{file:'local JSON',newborn:transfer.game.birth.name,perks:transfer.profile.perks})
  await begin('desktop')
  await hold(68.73,'split-PC')
  await go(69.48,'.advance',.70)
  await c.ready('.event-scene')
  await hold(70.43,'first')
  await go(72.14,button('再来一首'),.76)
  await c.ready('.event-modal',false)
  await hold(72.88,'choice-a')
  await go(73.65,'.ticker',.7,.54)
  await hold(74.44,'patch')
  await go(75.35,'.modal .close',.64)
  await c.finish()
  await begin('closing')
  await go(76.08,'.scenic',.40)
  c.present=false
  await c.ready('.landscape-modal')
  await hold(77.78,'end')
  await c.finish()
  assert.equal(c.frame,fr(duration))
}
async function mobile(c){
  const p=c.page
  c.frame=0
  await c.paint()
  const [x,y]=await c.position('button[aria-label="本地存档"]')
  await p.touchscreen.tap(x,y);await c.ready('.save-row')
  await p.locator('input[type=file]').setInputFiles(file('transfer.json'))
  await c.ready('.modal',false)
  await c.settled()
  c.frame=fr(66);await c.paint();await wait(200)
  c.frame=fr(67);await c.paint()
  const active=await p.locator('.character-head .name').textContent()
  assert.equal(active,JSON.parse(readFileSync(file('transfer.json'),'utf8')).game.birth.name)
  await p.evaluate(()=>{window.__film.cues.length=0;window.__film.events.length=0})
  await c.start('phone',68,76)
  await c.until(68.7);await c.shot('split-mobile')
  await c.click(69.75,'.advance')
  await c.ready('.event-scene')
  await c.until(70.78);await c.shot('event')
  await c.swipe(72.42,'.event-scene',171,.66)
  await c.ready('.event-modal',false)
  assert.ok((await p.locator('.feed').textContent()).includes('宣布散会'))
  await c.until(73.02);await c.shot('choice-b')
  await c.click(73.75,'.draw-btn')
  await c.ready('.deck')
  await c.until(74.78);await c.shot('touch-deck')
  await c.swipe(75.43,'.deck',-150,.53)
  await c.ready('.birth-card:nth-child(2).chosen')
  await c.finish()
}

const browser=await chromium.launch({channel:'chrome',args:['--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--hide-scrollbars','--force-color-profile=srgb']})
try{
  const rigs=studioSave||openingOnly?[false]:process.env.PHONE_ONLY?[true]:[false,true]
  for(const isMobile of rigs){
    const c=new Rig(browser,isMobile)
    try{
      await c.open()
      await (isMobile?mobile(c):desktop(c))
      await c.saveTrace()
      console.log('Completed',c.name,c.frame,'at',fps,'fps')
    }catch(e){
      await c.fail(e);throw e
    }finally{await c.stop()}
  }
}finally{await browser.close()}
