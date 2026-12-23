import { skyFor,snowing } from '../art/seasons.ts'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react'
import { ChevronRight, ChevronLeft, X, Info, CircleHelp } from 'lucide-react'
import { iconURL,portrait } from '../art/icons.ts'
import { makeScene } from '../art/scene.ts'
import { SCENE_H,SCENE_W } from '../art/skyline.ts'
import { Pixel } from '../art/pixels.ts'
import { STAT_NAMES,TALENTS, type Talent } from '../game/content.ts'
import { age, month, type Game } from '../game/model.ts'
import { useGame } from './context.ts'
import { ping } from './audio.ts'
export const statColor=['#ffcb59','#50dda2','#ff777d','#78aeff']
export const statIcon=['bolt','smile','heart','shield']
export const actionColor=['#56dfac','#ffb65e','#78aeff','#ffc755','#b397ff','#f58ab2']
export const actionIcon=['book','case','shoe','bulb','chat','game']
export const colorVar=(color:string)=>({'--accent':color} as CSSProperties)
export function Pix({name,size=22,className=''}:{name:string;size?:number;className?:string}){
  return <img src={iconURL(name)} width={size} height={size} alt="" className={'pix '+className} draggable={false}/>
}
export function Avatar({look,gender,years=18,size=54,className=''}:{look:number;gender:number;years?:number;size?:number;className?:string}){
  return <img src={portrait(look,gender,years)} width={size} height={size} alt="" className={'avatar pix '+className} draggable={false}/>
}
export function Scene({g,moving=true,full=false}:{g:Game;moving?:boolean;full?:boolean}){
  const ref=useRef<HTMLCanvasElement>(null)
  const mode=skyFor(g.birth.region,month(g),g.weather)
  const data=useRef(g)
  data.current=g
  useLayoutEffect(()=>{
    const p=new Pixel(ref.current!)
    const render=makeScene(g.birth.region,mode)
    let id=0,prev=-100
    function frame(t:number){
      const game=data.current
      if(t-prev>1000/62||!moving){
        render(p,moving?t:1220,game.birth.look,age(game),game.birth.gender,game.weather,snowing(game.birth.region,month(game),game.weather))
        prev=t
      }
      if(moving)id=requestAnimationFrame(frame)
    }
    frame(performance.now())
    return ()=>cancelAnimationFrame(id)
  },[moving,g.birth.region,mode,moving?0:g.m])
  return <canvas aria-label={g.birth.name+'与橘猫眺望城市天际线'} className={'city-canvas'+(full?' full-scene':'')} width={SCENE_W} height={SCENE_H} ref={ref}/>
}
export function TalentTag({t}:{t:Talent}){
  const [name,tip,tier]=TALENTS[t]
  return <span className={'trait '+tier} title={tip}>{name}</span>
}
export function Vitals({g,compact=false}:{g:Game;compact?:boolean}){
  return <div className={'vitals'+(compact?' compact':'')}>{STAT_NAMES.map((label,i)=>{
    const v=Math.round(g.stats[i])
    return <div className={'vital'+(v<25?' low':'')} key={label} style={colorVar(statColor[i])} title={label+' '+v+' / 100'}>
      <Pix name={statIcon[i]} size={23}/><span>{label}</span>
      <div className="meter"><span style={{width:v+'%'}}/></div>
      <b className="nums">{v}<small>/100</small></b></div>
  })}</div>
}
export function Strip({title,icon,action,aside}:{title:ReactNode;icon?:ReactNode;action?:()=>void;aside?:ReactNode}){
  return <div className="strip"><h3>{icon}{title}</h3>{action?<button className="link" onClick={action}>{aside}<ChevronRight size={15}/></button>:aside}</div>
}
export function Tabs({items,value,onChange,label}:{items:([string,string]|string[])[];value:string;onChange:(v:string)=>void;label:string}){
  return <div className="tabs" role="group" aria-label={label}>{items.map(([key,name])=><button key={key} className={value===key?'sel':''} aria-pressed={value===key} onClick={()=>{ping('page');onChange(key)}}>{name}</button>)}</div>
}
export function InfoLine({children}:{children:ReactNode}){
  return <div className="info-line"><Info size={16}/><span>{children}</span></div>
}
export function Empty({children,icon='star'}:{children:ReactNode;icon?:string}){
  return <div className="empty"><Pix name={icon} size={38}/>{children}</div>
}
export function Shell({title,desc,children,icon,back,action}:{title:string;desc:string;children:ReactNode;icon:string;back?:()=>void;action?:ReactNode}){
  const {go,g,open}=useGame()
  return <div className="page-view entrance">
    <div className="page-top">
      <button className="go-back tool" aria-label="返回人生主页" onClick={back??(()=>go('home'))}><ChevronLeft/></button>
      <Pix name={icon} size={39}/>
      <div className="page-heading"><h2>{title}</h2><p>{desc}</p></div>
      {action??<button className="mini-person" onClick={()=>open('person')}><Avatar look={g.birth.look} gender={g.birth.gender} years={age(g)} size={36}/><span>{g.birth.name} · {age(g)} 岁</span><ChevronRight size={16}/></button>}
    </div>
    {children}
  </div>
}
export function Modal({title,children,icon,wide=false,sticky=false,onClose,style='',footer}:{title:ReactNode;children:ReactNode;icon?:ReactNode;wide?:boolean;sticky?:boolean;onClose?:()=>void;style?:string;footer?:ReactNode}){
  const {close}=useGame()
  const ref=useRef<HTMLDivElement>(null)
  const dismiss=()=>{if(!sticky)(onClose||close)()}
  useEffect(()=>{
    const before=document.activeElement as HTMLElement
    const old=document.body.style.overflow
    document.body.style.overflow='hidden'
    ref.current?.focus({preventScroll:true})
    const keyboard=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){e.preventDefault();dismiss()}
      if(e.key==='Tab'){
        const nodes=Array.from(ref.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select,[tabindex="0"]')||[]).filter(n=>n.offsetParent!==null)
        const a=nodes[0],z=nodes.at(-1)
        if(e.shiftKey&&(document.activeElement===a||document.activeElement===ref.current)){e.preventDefault();z?.focus()}
        else if(document.activeElement===z&&!e.shiftKey){e.preventDefault();a?.focus()}
      }
    }
    window.addEventListener('keydown',keyboard)
    return ()=>{document.body.style.overflow=old;before?.focus({preventScroll:true});window.removeEventListener('keydown',keyboard)}
  },[])
  return <div className={'backdrop '+style} onClick={e=>{if(e.target===e.currentTarget)dismiss()}}>
    <div className={'modal '+(wide?'wide':'')} role="dialog" aria-modal="true" aria-label={typeof title==='string'?title:'窗口'} ref={ref} tabIndex={-1}>
      <div className="modal-top"><h2>{icon}{title}</h2>{!sticky&&<button className="tool close" aria-label="关闭" onClick={dismiss}><X size={21}/></button>}</div>
      <div className="modal-scroll">{children}</div>
      {footer&&<div className="modal-foot">{footer}</div>}
    </div>
  </div>
}
export function HelpTip({text}:{text:string}){
  const [show,setShow]=useState(false)
  return <span className="help-wrap"><button className="help" aria-label="规则说明" onBlur={()=>setShow(false)} onClick={()=>setShow(!show)}><CircleHelp size={15}/></button>{show&&<span className="hint">{text}</span>}</span>
}
