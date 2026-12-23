// Real mobile touch input via Chromium's DevTools transport. Browser contexts run
// without a seeded database. Viewport tests also check hit targets below the fold.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdirSync,writeFileSync } from 'node:fs'
const root='.test-artifacts/sizes'
mkdirSync(root,{recursive:true});mkdirSync('reports',{recursive:true})
const base=process.env.URL||'http://127.0.0.1:4173/'
const b=await chromium.launch({channel:'chrome'})
const report={engine:b.version(),runs:[],gestures:[],errors:[],passed:false}
let p
try{
 for(const touch of [true,false]){
  const ctx=await b.newContext({isMobile:touch,hasTouch:touch,viewport:touch?{width:390,height:844}:{width:1440,height:900},locale:'zh-CN'})
  p=await ctx.newPage()
  p.setDefaultTimeout(150000)
  p.on('pageerror',e=>report.errors.push(e.message.slice(0,250)))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,250))})
  await p.goto(base)
  await p.locator('.home').waitFor()
  await p.evaluate(()=>document.fonts.ready)
  const sizes=touch?[[320,568],[360,800],[375,667],[393,852],[412,915],[428,926],[768,1024],[820,1180],[844,390],[390,844]]:
   [[1024,768],[1100,720],[1152,768],[1280,720],[1280,800],[1366,768],[1440,810],[1536,864],[1920,1080]]
  for(const [width,height] of sizes){
    await p.setViewportSize({width,height})
    await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
    const frame=await p.evaluate(async()=>{
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      const check=selector=>{
        const q=document.querySelector(selector)
        const r=q.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
        return {visible:q.contains(document.elementFromPoint(x,y)),top:Math.round(r.y),bottom:Math.round(r.bottom)}
      }
      const tests=['.advance','.rush','.draw-btn','.character-head','.clinic',...Array.from(document.querySelectorAll('.activity'),(_,i)=>'.activity:nth-child('+(i+1)+') .stepper button:last-child')]
      const bounds=tests.map(check)
      const overflow=[...document.querySelectorAll('button,.stat-box,.activity,.vital,.card,.top,.bar,.stepper')].filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+4&&getComputedStyle(n).overflowX!=='hidden').map(n=>n.className)
      return {pageWidth:document.documentElement.scrollWidth,overflow,cta:bounds[0],hidden:tests.filter((_,i)=>!bounds[i].visible)}
    })
    if([320,375,390,820,844,1024,1366,1536,1920].includes(width))await p.screenshot({path:root+'/'+width+'x'+height+'.png',animations:'disabled'})
    const unreachable=await p.evaluate(selectors=>{
      const missed=[]
      for(const selector of selectors){
        const q=document.querySelector(selector);q.scrollIntoView({block:'center',behavior:'instant'})
        const r=q.getBoundingClientRect()
        if(!q.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)))missed.push(selector)
      }
      return missed
    },frame.hidden)
    const row={width,height,touch,...frame,unreachable}
    report.runs.push(row)
    console.log('viewport',width,height,'CTA',frame.cta.visible,'overflow',frame.overflow,'unreachable',unreachable)
    if(frame.pageWidth>width||unreachable.length||frame.overflow.length)report.errors.push('Check size '+width+'x'+height)
  }
  if(touch){
    await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}))
    const client=await ctx.newCDPSession(p)
    const tap=async selector=>p.locator(selector).first().tap()
    async function swipe(selector,dist){
      const q=p.locator(selector).first()
      await q.waitFor()
      await p.waitForTimeout(350)
      const r=await q.boundingBox()
      const start=r.x+r.width/2-dist/2,y=r.y+r.height*.43
      const tx=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1,radiusX:6,radiusY:6,force:.68}]})
      await tx('touchStart',start)
      for(let i=1;i<=11;i++){await tx('touchMove',start+i/11*dist);await p.waitForTimeout(12)}
      await tx('touchEnd')
    }
    await tap('.draw-btn')
    await swipe('.deck',-149)
    await p.locator('.birth-card:nth-child(2).chosen').waitFor()
    await swipe('.deck',156)
    await p.locator('.birth-card:nth-child(1).chosen').waitFor()
    report.gestures.push('Both birth carousel directions')
    await tap('.modal .close');await tap('.advance')
    await swipe('.event-scene',-168)
    await p.locator('.event-modal').waitFor({state:'hidden'})
    assert.ok((await p.locator('.feed').textContent()).includes('接受邀请'))
    await tap('.advance')
    await p.locator('.month-feedback').waitFor()
    await tap('.advance')
    await p.locator('.event-body').filter({hasText:'天使投资人来了'}).waitFor()
    await swipe('.event-scene',155)
    await p.locator('.event-modal').waitFor({state:'hidden'})
    assert.ok((await p.locator('.feed').textContent()).includes('负责团队运营'))
    report.gestures.push('Left swipe commits A, two real months later right swipe commits B')
    await tap('nav button:nth-child(2)')
    await tap('.page-view>.tabs button:nth-child(4)')
    await tap('.business-options button:nth-child(3)')
    await tap('.page-columns .primary')
    const policy=p.getByRole('button',{name:'高薪留才'})
    await policy.tap();await p.locator('[aria-label="员工薪资策略"] button.sel').filter({hasText:'高薪留才'}).waitFor()
    await tap('nav button:first-child')
    await tap('.advance');await p.locator('.month-feedback').waitFor()
    await tap('nav button:nth-child(2)')
    await tap('.page-view>.tabs button:nth-child(4)')
    const payroll=await p.locator('.page-columns .money-line').filter({hasText:'本期实付工资'}).innerText()
    assert.match(payroll,/¥[1-9]/)
    report.gestures.push('Touch-only business setup, high wage policy, recruitment, payroll')
    await p.screenshot({path:root+'/mobile-team.png',fullPage:true,animations:'disabled'})
  }
  await ctx.close()
 }
 assert.deepEqual(report.errors,[])
 report.passed=true
}catch(e){
 report.errors.push(e.stack);console.error(e)
 await p?.screenshot({path:root+'/failure.png'}).catch(()=>{})
 process.exitCode=1
}finally{
 writeFileSync('reports/responsive.json',JSON.stringify(report,null,2)+'\n')
 await b.close()
}
