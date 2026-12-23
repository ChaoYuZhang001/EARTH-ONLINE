// Local-only, same-origin <video> smoke test including HTTP byte range seeks.
import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
const trial=process.argv.includes('--trial')
const file=trial?'.test-artifacts/movie/edit/first39-check.mp4':'showcase.mp4'
const source=readFileSync(file),length=source.length,total=trial?39:80
const html='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>地球 Online · 影片播放自检</title><body style="margin:0;background:#101827;display:grid;place-items:center;height:100dvh"><video muted playsinline preload="auto" style="width:100%;height:auto" src="/showcase.mp4"></video></body></html>'
const report={sha256:createHash('sha256').update(source).digest('hex'),passed:false,results:[],errors:[]}
const server=createServer((req,res)=>{
 if(req.url==='/'){
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);return
 }
 if(req.url==='/favicon.ico'){res.writeHead(204);res.end();return}
 if(req.url!=='/showcase.mp4'){res.writeHead(404);res.end();return}
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)/)
 const start=range?+range[1]:0
 const end=range?.[2]?Math.min(+range[2],length-1):length-1
 if(start>=length||end<start){res.writeHead(416,{'Content-Range':'bytes */'+length});res.end();return}
 const headers={'Accept-Ranges':'bytes','Content-Type':'video/mp4','Content-Length':end-start+1}
 if(range)headers['Content-Range']='bytes '+start+'-'+end+'/'+length
 res.writeHead(range?206:200,headers)
 res.end(req.method==='HEAD'?undefined:source.subarray(start,end+1))
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/'
try{
 for(const mobile of [false,true]){
  const name=mobile?'WebKit':'Chrome'
  const browser=await (mobile?webkit.launch():chromium.launch({channel:'chrome'}))
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1366,height:768},isMobile:mobile,hasTouch:mobile})
  const p=await ctx.newPage()
  p.setDefaultTimeout(135000)
  p.on('pageerror',e=>report.errors.push(e.message))
  try{
   await p.goto(url,{waitUntil:'domcontentloaded'})
   await p.waitForFunction(()=>Boolean(document.querySelector('video').error)||document.querySelector('video').readyState>=2)
   const initial=await p.evaluate(async()=>{
    const v=document.querySelector('video')
    if(v.error)throw Error('Decoder error '+v.error.code+' '+v.error.message)
    v.muted=true
    await v.play()
    return {width:v.videoWidth,height:v.videoHeight,duration:v.duration}
   })
   assert.equal(initial.width,1920);assert.equal(initial.height,1080);assert(Math.abs(initial.duration-total)<.04)
   await p.waitForFunction(()=>document.querySelector('video').currentTime>.39)
   const progress=await p.evaluate(()=>{const v=document.querySelector('video');v.pause();return v.currentTime})
   const frames=[]
   for(const t of (trial?[1.75,9.2,20.3,32.89,37.99]:[1.75,9.2,20.3,32.89,45.71,51.22,53.48,58.11,64.22,71.52,74.73,78.56])){
     await p.evaluate(t=>{document.querySelector('video').currentTime=t},t)
     await p.waitForFunction(t=>{const el=document.querySelector('video');return !el.seeking&&el.readyState>=2&&Math.abs(el.currentTime-t)<.1},t)
     const pixel=await p.evaluate(async()=>{
       await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
       const v=document.querySelector('video'),c=document.createElement('canvas')
       c.width=160;c.height=90
       const ctx=c.getContext('2d')
       ctx.drawImage(v,0,0,160,90)
       const buf=ctx.getImageData(0,0,160,90).data
       let energy=0,high=0,low=255
       for(let i=0;i<buf.length;i+=4){
         const l=buf[i]*.2126+buf[i+1]*.7152+buf[i+2]*.0722
         high=Math.max(l,high);low=Math.min(l,low);energy+=l
       }
       return {position:v.currentTime,meanLuma:Math.round(energy/14400),dynamicRange:Math.round(high-low),code:v.error?.code||0}
     })
     assert(pixel.code===0&&pixel.meanLuma>8&&pixel.dynamicRange>100,JSON.stringify({name,t,pixel}))
     frames.push(pixel)
   }
   await p.evaluate(()=>document.querySelector('video').play())
   await p.waitForFunction(()=>document.querySelector('video').ended)
   report.results.push({name,engine:browser.version(),...initial,progress,frames,reachedEnd:true})
   console.log(name,browser.version(),initial.width,initial.height,initial.duration,'s',frames.length,'seeks, end event received')
  }catch(e){report.errors.push(name+' '+String(e).slice(0,500));console.error(e);process.exitCode=1}
  finally{await browser.close()}
 }
}finally{
 server.closeAllConnections();server.close()
 report.passed=report.results.length===2&&report.errors.length===0
 writeFileSync(trial?'.test-artifacts/playback-trial.json':'reports/playback.json',JSON.stringify(report,null,2)+'\n')
}
assert(report.passed)
