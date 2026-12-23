import {chromium,webkit} from 'playwright'
import {mkdirSync} from 'node:fs'
const engine=process.argv[2]||'chrome'
const widths=process.argv.slice(3).map(Number)
if(!widths.length)widths.push(1400,390)
const root='.test-artifacts/views'
mkdirSync(root,{recursive:true})
const browser=await (engine==='chrome'?chromium.launch({channel:'chrome'}):webkit.launch())
try{
  const p=await browser.newPage({viewport:{width:1400,height:900},locale:'zh-CN',deviceScaleFactor:1})
  p.setDefaultTimeout(90000)
  p.on('pageerror',e=>console.error(e))
  p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  await p.goto(process.env.URL??'http://127.0.0.1:4173/')
  await p.locator('.home').waitFor()
  await p.evaluate(()=>document.fonts.ready)
  let size=0
  const shot=async name=>{
    await p.waitForTimeout(220)
    const overflow=await p.evaluate(()=>[...document.querySelectorAll('button,.card,.activity,.stat-box,.plot,.row,.feed-copy,.choice-card,.rung,.contact-node,.stepper,.metric,.vital,.action-grid,.time-meter,.cash-tools')].filter(n=>n.clientWidth&&n.scrollWidth-n.clientWidth>3&&!['hidden','auto'].includes(getComputedStyle(n).overflowX)).map(n=>[n.className,n.textContent.slice(0,11),n.scrollWidth-n.clientWidth]))
    const doc=await p.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight])
    await p.screenshot({path:root+'/'+engine+size+'-'+name+'.png',fullPage:true,animations:'disabled'})
    console.log(engine,size,name,doc,JSON.stringify(overflow))
  }
  function click(q){return p.locator(q).first().click({timeout:30000})}
  for(size of widths){
    const h=size<600?844:size===1280?800:900
    await p.setViewportSize({width:size,height:h})
    await click('nav button:nth-child(1)');await shot('home')
    for(const [i,n,tabs] of [[2,'growth',4],[3,'social',3],[4,'market',3],[5,'archive',4]]){
      await click('nav button:nth-child('+i+')');await shot(n+'1')
      for(let k=2;k<=tabs;k++){
        await click('.page-view > .tabs button:nth-child('+k+')')
        await shot(n+k)
      }
    }
    await click('nav button:nth-child(1)')
    for(const [s,n] of [['.draw-btn','birth'],['.feed-heading button','timeline'],['.rush','fast'],['.clinic','clinic'],['.wallet','wallet'],['.character-head','person']]){
      await click(s);await shot(n);await click('.modal .close')
    }
  }
}finally{await browser.close()}
