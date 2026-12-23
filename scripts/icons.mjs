// Rebuild the install and home screen icons directly from the game's procedural globe.
// Supply the dev server URL with URL=... when using a different port.
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage()
  page.setDefaultTimeout(150000)
  await page.goto(process.env.URL||'http://127.0.0.1:5173/')
  const rasters=await page.evaluate(async()=>{
    const {iconURL}=await import('/src/art/icons.ts')
    const globe=new Image();globe.src=iconURL('earth');await globe.decode()
    return [180,192,512].map(size=>{
      const c=document.createElement('canvas')
      c.width=c.height=size
      const ctx=c.getContext('2d')
      ctx.imageSmoothingEnabled=false
      ctx.fillStyle='#0c1324';ctx.fillRect(0,0,size,size)
      const bg=ctx.createRadialGradient(size/2,size/2,0,size/2,size/2,.65*size)
      bg.addColorStop(0,'#20435a');bg.addColorStop(1,'#0c1324')
      ctx.fillStyle=bg;ctx.fillRect(0,0,size,size)
      const width=Math.floor(.8*size/32)*32
      ctx.drawImage(globe,(size-width)/2,(size-width)/2,width,width)
      return {size,body:c.toDataURL().split(',')[1]}
    })
  })
  for(const {size,body} of rasters)writeFileSync('public/icon-'+size+'.png',Buffer.from(body,'base64'))
  console.log('Wrote',rasters.map(p=>p.size).join(', '),'install icons')
}finally{await browser.close()}
