import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/press-start-2p/latin-400.css'
import '@fontsource-variable/space-grotesk'
import './ui/style.css'
import './ui/components.css'
import './ui/dialogs.css'
import { Home,TopBar } from './ui/Home.tsx'
import { Panels,Pages } from './ui/Pages.tsx'
import { Flight, MonthFeedback } from './ui/Effects.tsx'
import { Pix } from './ui/shared.tsx'
import { Store, type Page,type Panel,type Prefs } from './ui/context.ts'
import { ping,setAudio } from './ui/audio.ts'
import type { RequestMessage, SimProgress, Snapshot } from './game/storage.ts'
import type { Command,Rule } from './game/model.ts'

const bootPrefs=():Prefs=>{
  const base={sound:true,music:false,motion:!window.matchMedia('(prefers-reduced-motion: reduce)').matches,speed:1,auto:'balanced' as Rule}
  try{
    const old=JSON.parse(localStorage.getItem('earth-prefs')||'{}')
    for(const key of ['music','sound','motion'] as const)if(typeof old[key]==='boolean')base[key]=old[key]
    if([1,3,6,12,36,60].includes(old.speed))base.speed=old.speed
    if(['balanced','study','career','joy','artist','business','invest','burn','idle'].includes(old.auto))base.auto=old.auto
  }catch{/* unavailable local preferences */}
  return base
}
function App(){
  const [data,setData]=useState<Snapshot>(),[page,setPage]=useState<Page>('home'),[panel,setPanel]=useState<Panel>('none')
  const [prefs,setPrefs]=useState(bootPrefs),[toast,setToast]=useState(''),[busy,setBusy]=useState(false),[section,setSection]=useState('')
  const [replay,setReplay]=useState(-1)
  const [progress,setProgress]=useState<SimProgress|null>(null)
  const [feedback,showFeedback]=useState<{before:Snapshot;after:Snapshot;id:number}|null>(null)
  const previous=useRef<Snapshot|null>(null)
  const worker=useRef<Worker|null>(null),busyRef=useRef(false),timer=useRef(0),noticeID=useRef(0),[error,setError]=useState('')
  const callbacks=useRef<{resolve:(s:Snapshot)=>void;request:RequestMessage}[]>([])
  const notice=useCallback((msg:string)=>{
    if(!msg)return
    noticeID.current++
    showFeedback(null);setToast(msg);clearTimeout(timer.current);timer.current=window.setTimeout(()=>setToast(''),2600)
  },[])
  function update(change:Partial<Prefs>){
    const next={...prefs,...change}
    setPrefs(next);setAudio(next.sound,next.music)
    try{localStorage.setItem('earth-prefs',JSON.stringify(next))}catch{/* private session */}
    ping()
  }
  const request=useCallback((request:RequestMessage)=>new Promise<Snapshot>((resolve)=>{
    const long=request.type!=='do'||request.cmd.type==='advance'
    if(long){busyRef.current=true;setBusy(true)}
    callbacks.current.push({resolve,request})
    worker.current!.postMessage(request)
  }),[])
  useEffect(()=>{
    setAudio(prefs.sound,prefs.music)
    const w=worker.current=new Worker(new URL('./game/worker.ts',import.meta.url),{type:'module'})
    w.onmessage=(e:MessageEvent<Snapshot|SimProgress>)=>{
      const result=e.data
      if('type' in result&&result.type==='progress'){
        setProgress(result)
        const painted=()=>w.postMessage({type:'painted'})
        if(document.hidden)painted()
        else requestAnimationFrame(()=>requestAnimationFrame(painted))
        return
      }
      if('type' in result)return
      setProgress(null)
      const entry=callbacks.current.shift()
      if(!entry)return
      const {request}=entry
      const c=request.type==='do'?request.cmd:undefined
      const queued=callbacks.current.length>0
      if(!queued){busyRef.current=false;setBusy(false)}
      if(result.error){
        notice(result.error)
        if(!result.game)setError(result.error)
        entry.resolve(result);return
      }
      if(!queued||c?.type!=='plan')setData(result)
      const g=result.game
      if(c?.type==='advance'&&c.months===1&&!c.auto&&previous.current&&!g.pending&&!g.ending){
        setToast('');showFeedback({before:previous.current,after:result,id:performance.now()})
      }else if(result.changed||g.pending||g.ending)showFeedback(null)
      previous.current=result
      if(request.type==='boot'&&!result.available)notice('本地存储不可用，关闭页面前请导出存档。')
      if(result.changed){setPage('home');setSection('');setPanel('none');window.scrollTo(0,0)}
      if(g.ending&&(c||result.changed)){
        setPanel('ending')
        if(c)ping('ending')
      }else if(g.pending&&(c||result.changed)){
        setPanel('event')
        if(c)ping('event')
      }else if(c?.type==='advance'){
        if(c.auto||c.months>1)notice(result.toast)
        if(g.history.at(-1)?.m===g.m&&g.history.at(-1)?.key)ping('good')
      }else if(request.type!=='boot'&&c?.type!=='plan'){
        if(c?.type==='choose')setPanel('none')
        notice(result.toast)
        if(c||request.type==='save')ping(request.type==='save'?'save':c?.type==='choose'?'good':'tap')
      }
      entry.resolve(result)
    }
    w.onerror=e=>{setError(e.message||'模拟引擎初始化失败');setBusy(false);busyRef.current=false}
    void request({type:'boot'})
    return ()=>{clearTimeout(timer.current);w.terminate()}
  },[])
  useEffect(()=>{document.documentElement.classList.toggle('reduce',!prefs.motion)},[prefs.motion])
  function cmd(c:Command){
    if(c.type==='plan')setData(old=>old?{...old,game:{...old.game,plan:c.plan}}:old)
    return request({type:'do',cmd:c})
  }
  function go(p:Page,tab=''){
    ping('page')
    showFeedback(null);setToast('');setPage(p);setSection(tab);setPanel('none');window.scrollTo({top:0})
  }
  function open(m:Panel){showFeedback(null);setToast('');if(m!=='none')ping(m==='birth'?'reveal':'tap');setPanel(m)}
  const close=()=>setPanel('none')
  function advance(n:number,auto?:Rule) {
    if(busyRef.current||!data)return
    if(data.game.pending){open('event');return}
    if(data.game.ending){open('ending');return}
    close();showFeedback(null);setToast('');ping('advance')
    void cmd({type:'advance',months:n,auto})
  }
  useEffect(()=>{
    const fn=(e:KeyboardEvent)=>{
      if(busy||panel!=='none'||e.repeat||e.metaKey||e.ctrlKey||e.altKey||['INPUT','BUTTON','TEXTAREA','SELECT'].includes((e.target as HTMLElement)?.tagName))return
      if(e.code==='Space'&&page==='home'){e.preventDefault();advance(prefs.speed)}
      if(e.key==='Escape'&&page!=='home')go('home')
      if(e.key==='?'||e.key==='？')open('help')
    }
    window.addEventListener('keydown',fn)
    return ()=>window.removeEventListener('keydown',fn)
  })
  if(!data||error)return <div className="loading"><Pix name="earth" size={80}/><b>EARTH ONLINE</b>
    <div className="load-bar"/><span>{error||'正在唤醒 3,072 位市民…'}</span>
    {error&&<button className="secondary" onClick={()=>location.reload()}>重新载入</button>}</div>
  const {game:g,profile,slots,available}=data
  return <Store.Provider value={{g,profile,slots,available,page,panel,prefs,busy,go,open,close,section,setSection,notice,cmd,request,update,advance,replay,setReplay}}>
    <TopBar/>
    <main className="container">{page==='home'?<Home/>:<Pages/>}</main>
    {panel!=='none'&&<Panels key={panel}/>}
    {toast&&<div key={noticeID.current} role="status" className="toast">{toast}</div>}
    {busy&&<div className="busy-line"/>}
    {progress&&<Flight step={progress} cancel={()=>worker.current?.postMessage({type:'cancel'})}/>}
    {feedback&&page==='home'&&panel==='none'&&<MonthFeedback previous={feedback.before.game} next={feedback.after.game} key={feedback.id} done={()=>showFeedback(null)}/>}
  </Store.Provider>
}
createRoot(document.querySelector('#root')!).render(<App/>)
if(import.meta.env.PROD&&'serviceWorker' in navigator)window.addEventListener('load',()=>{void navigator.serviceWorker.register('./sw.js').catch(()=>{})})
