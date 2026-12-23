// Install before loading the shipped game. No access to its data model. Only the
// rendering clock is driven at 60 Hz. Workers, storage and browser input stay real.
export function cinemaClock({mobile}){
  let t=-1600,offset=0,id=10000
  const raf=new Map(),delayed=new Map(),animations=new WeakMap()
  const cues=[],events=[]
  Object.defineProperty(performance,'now',{value:()=>t+2000})
  window.requestAnimationFrame=fn=>{raf.set(++id,fn);return id}
  window.cancelAnimationFrame=key=>raf.delete(key)
  const nativeTimer=window.setTimeout.bind(window)
  window.setTimeout=(fn,delay,...args)=>{
    // Only regulate the game's visual timers: playback, notifications and stat chips.
    if(typeof fn!=='function'||![125,500,2600,2650].includes(delay))return nativeTimer(fn,delay,...args)
    delayed.set(++id,{at:t+delay-0.0001,fn,args});return id
  }
  const clear=window.clearTimeout.bind(window)
  window.clearTimeout=k=>{if(!delayed.delete(k))clear(k)}
  window.addEventListener('earth-cue',e=>cues.push({at:Math.round((t+offset)*.06),name:e.detail}))
  window.addEventListener('click',e=>{
    const el=e.target.closest('button,select,input')
    if(el)events.push({at:Math.round((t+offset)*.06),type:'click',name:el.getAttribute('aria-label')||el.innerText?.trim().slice(0,35)||el.tagName})
  },true)
  let cursor,ring,point,click,drag
  function create(){
    if(cursor)return
    // Capture-only pointer overlay. It has no hitbox and does not alter page layout.
    const root=document.createElement('aside')
    root.setAttribute('aria-hidden','true')
    root.style.cssText='inset:0;position:fixed;pointer-events:none;z-index:2000000;overflow:hidden'
    root.innerHTML='<div style="position:absolute;left:0;top:0;width:54px;height:54px;border-radius:50%;border:2px solid #9effdf;background:#55eabe43;box-shadow:0 0 14px #5bffda98;opacity:0"></div>'+
      '<div style="position:absolute;left:0;top:0;width:31px;height:31px;border-radius:50%;border:2px solid #fff;background:#70f8d169;box-shadow:0 0 0 5px #1d2c485f;opacity:0"></div>'+
      '<svg viewBox="0 0 27 32" width="25" height="30" shape-rendering="geometricPrecision" style="position:absolute;left:0;top:0;filter:drop-shadow(0 2px 2px #080b149c);opacity:0"><path d="M2 2L23 17H14L19 27L14 30L9 19L2 26Z" fill="#fff" stroke="#0b1732" stroke-width="2" stroke-linejoin="round"/><path d="M4 6V19L9 15H17Z" fill="#c5fff0"/></svg>'
    ;[ring,point,cursor]=root.children
    document.body.append(root)
  }
  function freeze(){
    document.body?.getBoundingClientRect()
    for(const a of document.getAnimations()){
      if(!animations.has(a)){
        animations.set(a,t)
        a.pause()
      }
      a.currentTime=Math.max(0,t-animations.get(a))
    }
  }
  function next({ms,x,y,present=true,tap=false,finger=false,reset=false}){
    t=ms
    if(reset){cues.length=0;events.length=0;offset=-t}
    create()
    const callbacks=Array.from(raf.keys())
    for(const key of callbacks){const cb=raf.get(key);if(cb){raf.delete(key);cb(t+2000)}}
    for(const [k,task] of delayed)if(task.at<=t){delayed.delete(k);task.fn(...task.args)}
    if(tap)click={x,y,when:t}
    if(click){
      const q=Math.max(0,Math.min(1,(t-click.when)/460))
      ring.style.opacity=String((1-q)**1.3)
      ring.style.transform='translate('+(click.x-27)+'px,'+(click.y-27)+'px) scale('+(0.2+(1-(1-q)**3)*(mobile?1.23:1.07))+')'
    }
    if(finger)drag={x,y,when:t}
    if(drag){
      point.style.opacity=String(Math.max(0,1-(t-drag.when)/180))
      point.style.transform='translate('+(drag.x-15.5)+'px,'+(drag.y-15.5)+'px)'
    }
    if(!mobile){
      cursor.style.transform='translate('+(x-2)+'px,'+(y-2)+'px) scale('+(click&&t-click.when<96?.82:1)+')'
      cursor.style.opacity=present?'1':'0'
    }
    freeze()
    return {x:visualViewport.pageLeft,y:visualViewport.pageTop}
  }
  window.__film={next,cues,events,freeze}
}
