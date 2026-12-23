import { useEffect, useRef } from 'react'
import { Square } from 'lucide-react'
import { MEDALS, stage } from '../game/content.ts'
import type { Game } from '../game/model.ts'
import {money,signed} from '../game/random.ts'
import type { SimProgress } from '../game/storage.ts'
import { useGame } from './context.ts'
import { Avatar,colorVar,Pix,statIcon } from './shared.tsx'

export function Flight({step,cancel}:{step:SimProgress;cancel:()=>void}){
  const {g}=useGame(),b=g.birth
  const btn=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    const old=document.body.style.overflow
    document.body.style.overflow='hidden';btn.current?.focus({preventScroll:true})
    return ()=>{document.body.style.overflow=old}
  },[])
  return <div className="backdrop flight" role="dialog" aria-label="人生托管中" aria-modal="true" onKeyDown={e=>{if(e.key==='Escape')cancel()}}>
    <div className="flight-core card stack">
      <div className="row space"><span className="kicker">AI 托管中</span><span className="nums muted">{step.stamp}</span></div>
      <div className="warp">
        <div className="rays"/>
        {Array.from({length:27},(_,i)=><span key={i} style={{top:i*17%100+'%',left:i*37%105+'%',animationDelay:-i*137+'ms'}}/>)}
        <Avatar look={b.look} gender={b.gender} years={step.age} size={76}/>
      </div>
      <div className="row space"><h2>{b.name} · {step.age} 岁</h2><span className="chip on">{stage(step.age)}</span></div>
      <div className="row space"><b>{step.job}</b><b className="gold nums">{money(step.cash)}</b></div>
      <div className="gauge" role="progressbar" aria-valuenow={Math.round(step.fraction*100)} aria-label="模拟进度"><i style={{width:step.fraction*100+'%'}}/></div>
      <div className="row space small muted"><span>已模拟 {step.month} 个月</span><span>健康 {Math.round(step.health)} / 100</span></div>
      <div className="flight-news"><Pix name="star" size={20}/>{step.latest}</div>
      <button ref={btn} className="secondary" onClick={cancel}><Square size={15} fill="currentColor"/>结束托管，接手人生</button>
    </div>
  </div>
}
export function MonthFeedback({previous,next,done}:{previous:Game;next:Game;done:()=>void}){
  const earned=next.badges.find(i=>!previous.badges.includes(i))
  const change=Math.round(next.cash-previous.cash)
  useEffect(()=>{
    const t=setTimeout(done,2650)
    return ()=>clearTimeout(t)
  },[])
  return <div className="month-feedback" role="status">
    {earned!==undefined?<><Pix name={MEDALS[earned][2]} size={26}/><b className="gold">解锁勋章 · {MEDALS[earned][0]}</b></>:
      <>{next.stats.map((x,i)=>{
        const d=Math.round(x)-Math.round(previous.stats[i])
        return d!==0&&<span key={i} style={colorVar(d>0?'var(--mint)':'var(--red)')}><Pix name={statIcon[i]} size={18}/>{signed(d,0)}</span>
      })}<span style={colorVar(change>=0?'var(--gold)':'var(--red)')}><Pix name="coin" size={19}/>{change>0?'+':''}{money(change)}</span></>}
  </div>
}
