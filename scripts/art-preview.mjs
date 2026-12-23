import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
mkdirSync('.test-artifacts/art',{recursive:true})
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:1536,height:960},deviceScaleFactor:1})
try{
  await p.goto(process.env.URL||'http://127.0.0.1:5173/')
  await p.waitForSelector('.home')
  await p.evaluate(async()=>{
    const {Pixel,surface}=await import('/src/art/pixels.ts')
    const {makeScene}=await import('/src/art/scene.ts')
    const {SCENE_W:w,SCENE_H:h}=await import('/src/art/skyline.ts')
    const grid=document.createElement('div')
    grid.style.cssText='display:grid;grid-template-columns: repeat(2,1fr);width:'+w*2+'px'
    document.body.replaceChildren(grid)
    ;['sunset','night','summer','blossom','dusk','night','sunset','summer','blossom','dusk'].forEach((m,i)=>{
      const c=surface(w,h)
      const render=makeScene(i%8,m)
      render(new Pixel(c),1270,i,i*9,i%2,i===9?0:8,i===5)
      grid.append(c)
    })
  })
  await p.locator('body > div').screenshot({path:'.test-artifacts/art/scene-grid.png'})
}finally{await b.close()}
