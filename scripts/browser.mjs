// Black-box progression via visible controls. Storage assertions read the actual committed
// save independently of React; tests never mutate the game state or NPC data.
import { chromium,webkit } from 'playwright'
import assert from 'node:assert/strict'
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
const port=process.env.PORT||4173
const base=process.env.URL||'http://127.0.0.1:'+port+'/'
const mode=process.argv[2]||'all'
const suite=process.argv[3]||'full'
mkdirSync('.test-artifacts/browser',{recursive:true})
mkdirSync('reports',{recursive:true})
async function run(engine,device){
  const mobile=device==='mobile'
  const b=await (engine==='chrome'?chromium.launch({channel:'chrome'}):webkit.launch())
  const ctx=await b.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,locale:'zh-CN',acceptDownloads:true})
  const page=await ctx.newPage()
  const errors=[],checks=[]
  const name=engine+'-'+device+'-'+suite
  const link=suite==='file'?pathToFileURL(resolve('EarthOnline.html')).href:base
  const report={name,engine:b.version(),source:suite==='file'?'EarthOnline.html':link,checks,errors,passed:false}
  page.setDefaultTimeout(120000)
  page.on('pageerror',e=>{errors.push(e.message);console.error('Page error',e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,200));console.warn('Console error',m.text().slice(0,200))}})
  page.on('dialog',async d=>{errors.push(d.message());await d.dismiss()})
  const loc=s=>page.locator(s)
  const exact=(s,root=page)=>root.getByRole('button',{name:s,exact:true})
  const click=async s=>{const q=typeof s==='string'?loc(s).first():s;await q.scrollIntoViewIfNeeded();if(mobile)await q.tap();else await q.click()}
  const nav=async n=>{await click('nav button:nth-child('+n+')');await (n===1?loc('.home'):loc('.page-view')).waitFor()}
  const close=()=>click('.modal .close')
  const tab=(i)=>click('.page-view > .tabs button:nth-child('+i+')')
  const pass=msg=>{checks.push(msg);console.log(name,'PASS',msg)}
  const shot=async label=>page.screenshot({path:'.test-artifacts/browser/'+name+'-'+label+'.png',animations:'disabled',timeout:120000})
  async function read(slot='auto'){
    return page.evaluate(key=>new Promise((resolve,reject)=>{
      const q=indexedDB.open('earth-online',1)
      q.onerror=()=>reject(q.error)
      q.onsuccess=()=>{
        const db=q.result
        if(!db.objectStoreNames.contains('slots')){db.close();reject(new Error('missing storage'));return}
        const x=db.transaction('slots','readonly').objectStore('slots').get(key)
        x.onerror=()=>reject(x.error)
        x.onsuccess=()=>{
          const p=x.result,g=p?.game
          db.close()
          resolve(key==='profile'?{lives:p?.lives.length,perks:p?.perks,badges:p?.badges}:g?{saved:p.saved,seed:g.birth.seed,name:g.birth.name,perks:g.birth.talents,months:g.m,
            plan:g.plan,stats:g.stats,money:g.cash,units:g.units,loan:g.loan,checked:g.checked,certs:g.certs,job:g.job,attempts:g.attempts,
            card:g.pending?.id,queued:g.queue.map(v=>v.id),agentCount:g.world.agents.length/12,rng:g.world.rng,playerRng:g.rng,cpi:g.world.cpi,ending:g.ending?.id,
            social:g.socialUsed,company:g.company?.level,contacts:g.contacts.length,history:g.history.length}:null)
        }
      }
    }),slot)
  }
  async function until(pred,slot='auto',label=''){
    let snap
    for(let i=0;i<130;i++){
      snap=await read(slot)
      if(snap&&pred(snap))return snap
      await page.waitForTimeout(150)
    }
    throw new Error('Save assertion timed out '+label+' '+JSON.stringify(snap))
  }
  try{
    await page.goto(link,{waitUntil:'domcontentloaded'})
    await loc('.home,.loading button').first().waitFor()
    if(await loc('.loading button').count())throw Error('Startup error: '+await loc('.loading').innerText())
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(500)
    const first=await read()
    assert.equal(first.agentCount,3072);assert.equal(first.months,216);assert.equal(first.name,'林远')
    const bounds=await loc('.advance').boundingBox()
    assert.ok(bounds&&bounds.y+bounds.height<=page.viewportSize().height-(mobile?58:0),'CTA occluded')
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
    pass('Starter life, 3072 residents, unobscured CTA and horizontal fit')
    await shot('home')
    await click(exact('增加学习进修'))
    await until(s=>s.plan[0]===first.plan[0]+1)
    await click(exact('增加兼职打工'))
    await until(s=>s.plan[1]===first.plan[1]+1)
    await click(exact('增加运动健身'));assert.equal((await read()).plan[2],first.plan[2])
    await click(exact('减少学习进修'))
    await until(s=>s.plan[0]===first.plan[0])
    pass('Plan steppers, hard time cap and persisted adjustment')
    await click('.advance')
    await loc('.event-modal').waitFor()
    const turn=await until(s=>s.months===217)
    assert.equal(turn.card,'firstJob')
    assert.notEqual(turn.cpi,first.cpi);assert.notEqual(turn.money,first.money)
    await page.reload();await loc('.event-modal').waitFor()
    const again=await read()
    assert.equal(again.rng,turn.rng);assert.equal(again.card,turn.card);assert.equal(again.money,turn.money)
    await click(exact('接受邀请'))
    const choice=await until(s=>!s.card)
    assert.ok(choice.queued.includes('payout'))
    pass('Month settlement, suspended choice survives reload, delayed consequence created')
    if(suite==='file'||suite==='quick'){
      await nav(4);await loc('.plot').first().waitFor();await nav(1)
      assert.deepEqual(errors,[]);report.passed=true;return
    }
    await click('.scenic')
    await click('.cinema-toggle');await loc('.scene-only').waitFor()
    await click('.cinema-toggle');await click('.cinema-actions button:first-child')
    await click('.ticker');await loc('.patch-row').first().waitFor();await close()
    await click(exact('设置'));await click('.settings-list [role=switch]:nth-child(2)')
    assert.equal(await loc('.settings-list [role=switch]:nth-child(2)').getAttribute('aria-checked'),'true')
    await click('.settings-list [role=switch]:nth-child(2)')
    await click('.settings-list [role=switch]:nth-child(3)')
    await loc('html.reduce').waitFor()
    await click('.settings-list [role=switch]:nth-child(3)');await close()
    pass('Full-screen landscape, patch notes, synthesized music and motion switches')
    await click('.clinic')
    await click('.modal .primary')
    const examined=await until(s=>s.checked)
    assert.ok(examined.money<choice.money);await close()
    await click('.wallet');await loc('.money-line.total').waitFor();await close()
    pass('Medical diagnosis, charge and finance statement')
    await click(exact('本地存档'))
    await click(exact('保存').first());const saved=await until(s=>s.checked,'manual1')
    const downloadPromise=page.waitForEvent('download')
    await click(exact('导出全部进度'))
    const file=await downloadPromise;const filepath=await file.path()
    const raw=readFileSync(filepath)
    const portable=JSON.parse(raw.toString())
    assert.equal(portable.game.world.agents.length,36864)
    assert.equal(portable.manuals.manual1.game.rng,saved.playerRng)
    assert.equal(portable.manuals.manual1.game.world.rng,saved.rng)
    await close()
    pass('Manual slot and complete JSON export')
    await nav(2)
    await tab(3)
    await click(exact('参加考试').first())
    await until(s=>s.certs.length===1)
    await tab(1)
    await click(loc('.page-columns button.primary').first())
    await until(s=>s.attempts===1)
    pass('Certificate and job application')
    await nav(3);await loc('.network-map').waitFor()
    await click('.contact-node.inner')
    await click(exact('聊聊天'))
    await until(s=>s.social===1)
    await tab(3)
    const directory=loc('input[aria-label=搜索市民]')
    await directory.fill('科技')
    await click(exact('结识').first())
    const friends=await until(s=>s.social===2)
    assert.ok(friends.contacts>choice.contacts)
    pass('Network node conversation, industry filter, meet a live resident')
    await nav(4)
    await click('.metric:nth-child(3)')
    await click('.range button:nth-child(4)')
    await loc('svg[aria-label="基准利率历史曲线"]').waitFor()
    await click('.stock-table button:nth-of-type(1)')
    await loc('.trade').waitFor()
    const prior=await read()
    await loc('[aria-label=交易金额]').fill('888')
    await click(exact('确认买入'))
    const bought=await until(s=>s.units[0]>0)
    assert.ok(Math.abs(prior.money-bought.money-888)<.001)
    await click(exact('卖出'))
    await click(exact('全部'))
    await click(exact('确认卖出'))
    const sold=await until(s=>s.units[0]===0)
    assert.ok(sold.money<prior.money&&sold.money>bought.money)
    await tab(3);await loc('[aria-label=借贷金额]').fill('500')
    await click(exact('借入'));await until(s=>s.loan===500)
    await click(exact('偿还本金'));await until(s=>s.loan===0)
    pass('Market graph, cash reconciliation for buy and sell, borrowing and repayment')
    await click(exact('本地存档'))
    await click(exact('读取').first());await click(exact('确认读取'))
    await loc('.home').waitFor()
    const restored=await until(s=>s.certs.length===0)
    assert.equal(restored.money,saved.money);assert.equal(restored.rng,saved.rng)
    await click(exact('本地存档'))
    await loc('input[type=file]').setInputFiles({name:'save.json',mimeType:'application/json',buffer:raw})
    await loc('.modal').waitFor({state:'hidden'})
    const imported=await read()
    assert.equal(imported.seed,saved.seed);assert.equal(imported.rng,saved.rng);assert.equal(imported.playerRng,saved.playerRng)
    pass('Manual load and import preserve clock, finances and RNG')
    await click('.feed-heading button');await click(exact('播放人生'))
    await page.waitForTimeout(750)
    const pos=await loc('.replay-control input').evaluate(n=>[n.valueAsNumber,Number(n.max)])
    assert.ok(pos[0]<pos[1]);await close()
    await nav(5);await tab(2);assert.equal(await loc('.collectable').count(),10)
    await tab(3);assert.equal(await loc('.collectable').count(),16)
    await tab(4);assert.equal(await loc('.collectable').count(),5)
    pass('Timeline playback, 10 endings, 16 badges, 5 legacies')
    await nav(1)
    await click('.rush');await click(exact('AI 托管'))
    await click(exact('这一生'));await click(exact('托管至结局'));await click(exact('确认托管至人生结束'))
    await loc('.flight').waitFor()
    await click('.flight button')
    await loc('.flight').waitFor({state:'hidden'})
    const stopped=await until(s=>s.months>saved.months)
    assert.equal(stopped.ending,undefined);assert.ok(stopped.months<1200)
    assert.equal((await read('previous')).months,saved.months)
    await click(exact('本地存档'))
    await click(exact('读取').first());await click(exact('确认读取'))
    await loc('.home').waitFor()
    await until(s=>s.money===saved.money)
    pass('Long autopilot interrupted from the UI, auto backup and manual save retained')
    await click('.rush')
    await click(exact('AI 托管'))
    await loc('select[aria-label=托管策略]').selectOption('burn')
    await click(exact('这一生'));await click(exact('托管至结局'));await click(exact('确认托管至人生结束'))
    await loc('.ending-modal').waitFor()
    const final=await until(s=>s.ending!==undefined)
    const meta=await until(s=>s.lives===1,'profile')
    assert.ok(final.ending>=0&&final.ending<10);assert.equal(meta.perks.length,1)
    await shot('ending')
    await click(exact('下一人生'))
    await click(exact('换一批'));await loc('.birth-card.chosen').waitFor()
    await loc('[aria-label=角色名字]').fill('测试新星')
    await click(exact('从 0 岁开始'))
    await loc('.birth-modal').waitFor({state:'hidden'})
    const born=await until(s=>s.months===0)
    assert.equal(born.name,'测试新星');assert.ok(born.perks.includes(meta.perks[0]))
    assert.equal((await read('previous')).seed,final.seed)
    await click('.advance');await loc('.event-modal').waitFor()
    await click(exact('宣布散会'))
    await until(s=>s.months===1&&!s.card)
    pass('Autopilot to final score, new birth roll, inherited perk, infant event, previous backup')
    await nav(5);await tab(1)
    await click('.page-columns .choice-card')
    await loc('.timeline-modal').waitFor()
    assert.ok((await loc('.replay-panel h3').textContent()).includes('林远'));await close()
    pass('Prior life saved with independent timeline')
    if(engine==='chrome'){
      await page.evaluate(()=>navigator.serviceWorker.ready)
      await ctx.setOffline(true);await page.reload();await loc('.home').waitFor()
      const off=await read()
      assert.equal(off.seed,born.seed);assert.equal(off.months,1)
      await ctx.setOffline(false);pass('Offline service worker reload')
    }
    assert.deepEqual(errors,[]);pass('No page exceptions, console errors or unexpected dialogs')
    report.passed=true
  }catch(e){
    console.error(name,e.stack)
    report.failure=e.stack
    await shot('failed').catch(()=>{})
    process.exitCode=1
  }finally{
    writeFileSync('reports/browser-'+name+'.json',JSON.stringify(report,null,2)+'\n')
    await b.close()
  }
}
if(mode==='all'||mode==='chrome')await run('chrome','desktop')
if(mode==='all'||mode==='webkit')await run('webkit','mobile')
if(mode==='mobile')await run('chrome','mobile')
