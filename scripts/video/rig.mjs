// A frame-accurate Playwright operator. Captures actual Chromium surfaces, including
// CSS, Web Worker updates, the procedural canvas, pointer movement and touch gestures.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {writeFileSync,renameSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {cinemaClock} from './clock.mjs'
import {clips,ff,file,fps,fr,dry,json,probe} from './shared.mjs'

class Encoder{
  constructor(name,width,height){
    this.name=name;this.count=0;this.error=''
    this.path=file(name+'.part.mp4')
    this.width=width;this.height=height
    this.start=Date.now()
    this.child=spawn(ff,['-hide_banner','-loglevel','error','-y','-threads','2','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an',
      '-vf','scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
      '-c:v','libx264','-threads','3','-crf','10','-preset','veryfast','-g','120','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-vsync','0',this.path],{stdio:['pipe','ignore','pipe']})
    this.child.stderr.on('data',b=>this.error=(this.error+b).slice(-1600))
    this.child.stdin.on('error',e=>{this.error+=e.message})
    this.done=once(this.child,'close')
  }
  async push(buffer){
    if(this.error)throw Error(this.error)
    if(!this.child.stdin.write(buffer))await once(this.child.stdin,'drain')
    this.count++
    if(this.count%120===0)console.log(this.name,this.count,'frames |',Math.round((Date.now()-this.start)/1000),'s capture time')
  }
  async close(){
    this.child.stdin.end()
    const [code]=await this.done
    if(code!==0)throw Error('ffmpeg '+this.error)
    const s=probe(this.path).streams[0]
    assert.equal(s.width,this.width);assert.equal(s.height,this.height)
    assert.equal(Number(s.nb_frames),this.count);assert.equal(s.r_frame_rate,'60/1')
    renameSync(this.path,file(this.name+'.mp4'))
    const sha256=createHash('sha256').update(readFileSync(file(this.name+'.mp4'))).digest('hex')
    return {name:this.name,width:s.width,height:s.height,frameCount:this.count,averageFps:s.avg_frame_rate,codec:s.codec_name,wallSeconds:(Date.now()-this.start)/1000,sha256}
  }
}
const ease=t=>t*t*(3-2*t)
export const button=(name)=>({name})
export const nav=i=>'nav button:nth-child('+i+')'
export const tab=i=>'.page-view > .tabs button:nth-child('+i+')'

export class Rig{
  constructor(browser,mobile=false){
    this.browser=browser;this.mobile=mobile;this.frame=0;this.trace=[];this.errors=[];this.clips=[]
    this.v=mobile?{width:390,height:844}:{width:1440,height:810}
    this.x=mobile?195:590;this.y=mobile?605:660
    this.present=false;this.name=mobile?'phone':'pc'
    this.tap=false;this.finger=false
    this.selected=process.env.TAKES?.split(',')
  }
  async open(){
    const ctx=this.ctx=await this.browser.newContext({viewport:this.v,deviceScaleFactor:this.mobile?2:4/3,isMobile:this.mobile,hasTouch:this.mobile,locale:'zh-CN',acceptDownloads:true,reducedMotion:'no-preference'})
    await ctx.addInitScript(cinemaClock,{mobile:this.mobile})
    const page=this.page=await ctx.newPage()
    page.setDefaultTimeout(180000)
    this.cdp=await ctx.newCDPSession(page)
    page.on('pageerror',e=>{this.errors.push(e.message);console.error(e.message)})
    page.on('dialog',async d=>{this.errors.push(d.message());await d.dismiss()})
    page.on('console',m=>{if(m.type()==='error')this.errors.push(m.text().slice(0,300))})
    await page.goto(process.env.URL||'http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'})
    await this.ready('.home')
    await page.evaluate(()=>document.fonts.ready)
    this.entries=await page.evaluate(()=>Array.from(document.querySelectorAll('script[src],link[rel="stylesheet"]'),el=>new URL(el.src||el.href).pathname))
    if(!dry&&!process.env.ALLOW_DEV){
      const html=readFileSync('dist/index.html','utf8')
      assert(this.entries.length===2&&this.entries.every(p=>html.includes(p.split('/').at(-1))),'Capture must use the current production build')
    }
    this.frame=-90
    await this.paint()
    // Allow 400 ms of actual pre-roll after opening the panorama. The shell
    // has finished fading in at frame zero, with the title animation underway.
    for(let f=-84;f<=(this.mobile?-6:-24);f+=6){this.frame=f;await this.paint()}
    console.log('Live application ready:',this.name,await page.title())
  }
  log(type,body={}){
    const e={at:this.frame,t:Math.round(this.frame*1000/fps)/1000,type,...body}
    this.trace.push(e)
    console.log(this.name,e.t.toFixed(3),type,JSON.stringify(body).slice(0,140))
  }
  async ready(selector,shown=true){
    const until=Date.now()+150000
    for(;;){
      if(this.errors.length)throw Error(this.errors.join(' / '))
      const ok=await this.page.evaluate(({q,visible})=>{
        window.__film.freeze()
        const el=document.querySelector(q)
        return Boolean(el&&el.isConnected&&el.getClientRects().length)===visible
      },{q:selector,visible:shown})
      if(ok)return
      if(Date.now()>until)throw Error('Timeout '+selector+' @'+this.frame)
      await wait(25)
    }
  }
  async settled(){await this.ready('.busy-line',false)}
  async position(target,x=.5,y=.5,check=false){
    if(Array.isArray(target))return target
    const coord=await this.page.evaluate(({target,dx,dy,check})=>{
      let el
      if(typeof target==='string')el=document.querySelector(target)
      else{
        const options=Array.from(document.querySelectorAll('button')).filter(n=>n.getClientRects().length&&!n.disabled&&(n.getAttribute('aria-label')===target.name||n.innerText.trim()===target.name))
        el=options[0]
      }
      if(!el)throw new Error('Control missing '+JSON.stringify(target))
      const r=el.getBoundingClientRect(),x=r.x+r.width*dx,y=r.y+r.height*dy
      const hit=document.elementFromPoint(x,y)
      return {x,y,tag:el.tagName,disabled:el.disabled,hit:el.contains(hit),intercepted:check&&hit?.outerHTML.slice(0,120),label:(el.getAttribute('aria-label')||el.innerText||target).slice(0,50)}
    },{target,dx:x,dy:y,check})
    if(check&&(!coord.hit||coord.disabled))throw Error('Hit test failed: '+JSON.stringify({target,...coord}))
    return [coord.x,coord.y,coord.label]
  }
  async paint(initial=false){
    this.visibleArea=await this.page.evaluate(state=>window.__film.next(state),{ms:this.frame*1000/fps,x:this.x,y:this.y,present:this.present,tap:this.tap,finger:this.finger,reset:initial})
    this.tap=false
    if(this.errors.length)throw Error(this.errors.join('; '))
  }
  async jpeg(){
    const result=await this.cdp.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,captureBeyondViewport:false,optimizeForSpeed:true,clip:{...this.visibleArea,...this.v,scale:this.mobile?2:4/3}})
    const buffer=Buffer.from(result.data,'base64')
    if(!this.dimensions){
      const pos=buffer.indexOf(Buffer.from([255,192]))
      if(pos<0)throw Error('Expected JPEG frame from Chromium')
      this.dimensions=[buffer.readUInt16BE(pos+7),buffer.readUInt16BE(pos+5)]
      assert.deepEqual(this.dimensions,this.mobile?[780,1688]:[1920,1080])
      this.log('frame size',{pixels:this.dimensions})
    }
    return buffer
  }
  async expose(){
    if(this.encoder)await this.encoder.push(await this.jpeg())
    this.frame++
  }
  async start(name,start,end){
    this.frame=fr(start)
    this.expected=fr(end)
    this.capturing=!dry&&(!this.selected||this.selected.includes(name))
    this.encoder=this.capturing?new Encoder(name,this.mobile?780:1920,this.mobile?1688:1080):null
    this.log('take',{name,start,end,capture:this.capturing})
  }
  async until(t,action,precise=false){
    const end=fr(t),start=this.frame
    if(start>end+1)throw Error('Shot overrun at '+this.frame+', target '+end)
    while(this.frame<end){
      const jump=this.capturing||precise?1:Math.min(action?4:7,end-this.frame)
      const q=(this.frame+jump-start)/(end-start)
      if(action)await action(q)
      await this.paint()
      if(this.capturing)await this.expose()
      else this.frame+=jump
    }
  }
  async finish(){
    await this.until(this.expected/fps)
    if(this.encoder){
      const output=await this.encoder.close()
      this.encoder=null
      this.clips.push(output)
      this.log('encoded',output)
    }
    await this.saveTrace()
  }
  async saveTrace(){
    const events=await this.page.evaluate(()=>({cues:window.__film.cues,events:window.__film.events}))
    const report={engine:this.browser.version(),source:this.page.url(),assets:this.entries,mobile:this.mobile,viewport:this.v,trace:this.trace,...events,errors:this.errors,clips:this.clips}
    json(this.name+'-capture.json',report)
    return report
  }
  async shot(tag){
    const f=this.frame
    if(!this.capturing&&!dry)return
    const image=await this.jpeg()
    const name=this.name+'-'+String(f).padStart(4,'0')+'-'+tag
    writeFileSync(file('proof/'+name+'.jpg'),image)
    const view=await this.page.evaluate(()=>[
      document.querySelector('.modal h2,.flight h2,.page-heading h2')?.textContent||'主页',
      document.querySelector('.toast,.event-body h2,.ending-award h1,.flight h2')?.textContent,
      document.documentElement.scrollWidth,innerWidth
    ])
    assert.equal(view[2],view[3])
    this.log('observed',{name,view:view.slice(0,2)})
  }
  async move(t,target,duration=.63,dx=.5,dy=.5){
    await this.until(Math.max(this.frame/fps,t-duration))
    const [x,y]=await this.position(target,dx,dy)
    const u=this.x,v=this.y
    const bow=Math.min(36,Math.hypot(x-u,y-v)*.075)*(x>u?-1:1)
    this.present=!this.mobile
    await this.until(t,async q=>{
      const p=ease(q)
      this.x=u+(x-u)*p
      this.y=v+(y-v)*p+bow*Math.sin(p*Math.PI)
      if(!this.mobile)await this.page.mouse.move(this.x,this.y)
    })
  }
  async click(t,target,duration=.59,dx=.5,dy=.5){
    if(this.mobile)await this.until(t)
    else await this.move(t,target,duration,dx,dy)
    const [x,y,label]=await this.position(target,dx,dy,true)
    this.x=x;this.y=y;this.tap=true
    await this.paint()
    if(this.mobile)await this.page.touchscreen.tap(x,y)
    else{
      await this.page.mouse.move(x,y)
      await this.page.mouse.down()
      await this.page.mouse.up()
    }
    await this.page.evaluate(()=>window.__film.freeze())
    this.log('input',{label,x:Math.round(x),y:Math.round(y)})
  }
  async scroll(t,target,center=.49,duration=.65,container=null){
    await this.until(Math.max(this.frame/fps,t-duration))
    const [before,after]=await this.page.evaluate(({target,center,container})=>{
      const host=container?document.querySelector(container):document.scrollingElement
      const el=document.querySelector(target)
      if(!host||!el)throw new Error('Scroll target '+target+' missing')
      const r=el.getBoundingClientRect()
      const top=container?host.getBoundingClientRect().top:0
      return [host.scrollTop,Math.max(0,Math.min(host.scrollHeight-host.clientHeight,host.scrollTop+r.top+r.height/2-top-host.clientHeight*center))]
    },{target,center,container})
    await this.until(t,async q=>this.page.evaluate(({container,top})=>{
      const el=container?document.querySelector(container):document.scrollingElement
      el.scrollTo({top,behavior:'instant'})
    },{container,top:before+ease(q)*(after-before)}))
  }
  async swipe(t,selector,delta,duration=.55){
    await this.until(t-duration)
    const [x,y]=await this.position(selector,.5,.38)
    const tx=(type)=>this.cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:this.x,y:this.y,id:1,radiusX:7,radiusY:7,force:.72}]})
    this.x=x-delta*.5;this.y=y;this.finger=true;this.tap=true
    await tx('touchStart')
    await this.until(t,async q=>{
      this.x=x+(ease(q)-.5)*delta;this.y=y-7*Math.sin(q*Math.PI)
      await tx('touchMove')
    })
    this.finger=false
    await tx('touchEnd')
    this.log('swipe',{delta,selector})
  }
  async prepare(){
    this.frame=0
    await this.paint(true)
  }
  async fail(e){
    if(this.encoder)this.encoder.child.stdin.end()
    this.errors.push(e.stack)
    try{
      writeFileSync(file('proof/'+this.name+'-fault.jpg'),await this.jpeg())
      await this.saveTrace()
    }catch{}
  }
  async stop(){await this.ctx.close()}
}
export const takes=Object.fromEntries(clips.map(([name,s,e])=>[name,[s,e]]))
