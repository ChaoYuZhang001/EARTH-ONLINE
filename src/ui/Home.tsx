import { skyFor,snowing } from '../art/seasons.ts'
import { useEffect, useRef, useState } from 'react'
import { Moon, Snowflake, ArrowRight, AudioLines, CalendarDays, ChartNoAxesCombined, Check, ChevronDown, ChevronRight, Clock3, Dices, Expand, FastForward, HeartPulse, History, Hourglass, MapPin, Megaphone, Minus, Plus, Settings, NotebookTabs, Volume2, VolumeX, Save, UsersRound, House, Network, BookOpen, Mars, Venus, Trophy, CloudRain, CloudSun, Play, RotateCcw, SlidersHorizontal, Radio, ChevronsRight } from 'lucide-react'
import { FAMILIES, PATCHES, stage } from '../game/content.ts'
import { POP } from '../game/economy.ts'
import { ACTION_INFO, actions, age, date, hours, jobName, month, region, total, year, type Category, type Game, type Note, type Plan } from '../game/model.ts'
import { money } from '../game/random.ts'
import { monthlyIncome } from '../game/month.ts'
import { useGame,type Page } from './context.ts'
import { actionColor,actionIcon, Avatar, colorVar, Pix, Scene, Vitals } from './shared.tsx'
import { ping } from './audio.ts'

const nav=[
  ['home','人生主页',House,'主页'],['growth','成长路线',Network,'成长'],['social','社交网络',UsersRound,'社交'],['market','经济市场',ChartNoAxesCombined,'经济'],['archive','人生档案',NotebookTabs,'档案']
] as const
export function TopBar(){
  const {page,go,open,prefs,update,available}=useGame()
  return <header className="top"><div className="container bar">
    <button className="brand" aria-label="地球 Online 主页" onClick={()=>go('home')}><Pix name="earth" size={48}/><span>地球</span><b>ONLINE</b></button>
    <nav>{nav.map(([id,label,Icon,short])=><button key={id} className={page===id?'active':''} aria-current={page===id?'page':undefined} onClick={()=>go(id as Page)}>
      <Icon size={19} strokeWidth={2}/><span className="desk">{label}</span><span className="mobile">{short}</span>
    </button>)}</nav>
    <div className="top-tools">
      <button className="tool" title={prefs.sound?'关闭声音':'开启声音'} aria-label={prefs.sound?'关闭声音':'开启声音'} aria-pressed={prefs.sound} onClick={()=>update({sound:!prefs.sound})}>{prefs.sound?<Volume2/>:<VolumeX/>}</button>
      <button className={'tool'+(available?'':' issue')} title="本地存档" aria-label="本地存档" onClick={()=>open('saves')}><Save/></button>
      <button className="tool" title="设置" aria-label="设置" onClick={()=>open('settings')}><Settings/></button>
    </div>
  </div></header>
}
export function Weather({g}:{g:Game}){
  const mon=month(g),reg=region(g),cloud=g.weather<2
  const temp=reg.city==='内罗毕'?24:Math.round(19+Math.cos((mon-7)/6*Math.PI)*(reg.lat<0?-7:12)+(g.weather%3)-Number(cloud)*3)
  const snow=snowing(g.birth.region,mon,g.weather),night=skyFor(g.birth.region,mon,g.weather)==='night'
  if(snow)return <span className="weather"><Snowflake size={17}/>小雪 {Math.min(1,temp-8)}°C</span>
  if(night)return <span className="weather"><Moon size={17} color="#a9d8ff"/>晴夜 {temp-4}°C</span>
  return <span className="weather">{g.weather===0?<CloudRain size={17}/>:g.weather===1?<CloudSun size={17}/>:<Pix name="sun" size={20}/>}{cloud?(g.weather===0?'小雨':'多云'):'晴'} {temp}°C</span>
}
function Hero(){
  const {g,open,profile,prefs}=useGame()
  const r=region(g)
  return <section className="scene-wrap entrance">
    <div className="art-stage">
      <Scene g={g} moving={prefs.motion}/>
      <div className="shade"/>
      <div className="scene-data">
        <div className="location"><MapPin size={17} strokeWidth={2.3}/><span>{r.country} · {r.city}</span><i/><Weather g={g}/></div>
        <h1 className="date"><strong>{year(g)}</strong><span>年</span><strong>{String(month(g)).padStart(2,'0')}</strong><span>月</span></h1>
        <div className="stage-line"><span className="age-num">{age(g)} 岁</span><em>·</em><span>{stage(age(g))}</span><i/><span>第 {Math.max(1,profile.lives.length+(g.ending?0:1))} 周目</span></div>
        <div className="hero-btns"><button className="draw-btn" onClick={()=>open('birth')}><Dices size={18}/>出生抽卡</button>
        {g.ending&&<button className="draw-btn" onClick={()=>open('ending')}><Trophy size={16}/>人生结算</button>}</div>
      </div>
      <button className="population" onClick={()=>open('patch')} title="查看地球服务器"><span className="pulse"/> <b>{POP.toLocaleString('en-US')}</b> 位市民<span className="desk">在线</span></button>
      <button className="scenic" onClick={()=>open('scene')} aria-label="全景模式" title="全景模式"><Expand size={18}/></button>
    </div>
    <button className="ticker" onClick={()=>open('patch')}>
      <span className="ticker-head"><Megaphone size={18} strokeWidth={2.2}/>服务器公告</span>
      <span className="ticker-msg"><b>v{date(g,g.m-g.m%3)} 补丁</b><span className="dash">·</span>{PATCHES[g.lastPatch]}</span>
      <ChevronRight size={17}/>
    </button>
  </section>
}
function Character(){
  const {g,open}=useGame()
  return <section className="card people">
    <button className="character-head" onClick={()=>open('person')} aria-label="查看角色档案">
      <Avatar look={g.birth.look} gender={g.birth.gender} years={age(g)} size={60}/>
      <div className="person-details"><div className="name">{g.birth.name}{g.birth.gender?<Venus size={18} color="#ff94af"/>:<Mars size={18} color="#76b5fe"/>}</div>
        <div className="traits-line">{jobName(g)}<i/>{FAMILIES[g.birth.family].name}</div>
      </div>
      <ChevronRight size={18} color="var(--muted)"/>
    </button>
    <Vitals g={g}/>
    <div className="cash-tools">
      <button className="wallet" onClick={()=>open('finance')} aria-label="现金余额与收支">
        <Pix name="coin" size={30}/><div><small>现金余额</small><strong className="nums">{money(g.cash)}</strong></div><ChevronRight size={16}/>
      </button>
      <button className="clinic" onClick={()=>open('health')} title="体检与医疗"><HeartPulse size={21}/><span>医疗</span></button>
    </div>
  </section>
}
const TODAY=[
  ['认识形状与颜色，慢慢积累学识。','探索周围的事物，练习动手能力。','练习呼吸和发声，帮助恢复体力。','音乐启蒙会积累创意。','亲子陪伴提升魅力、情绪和家人的亲密度。','恢复精力和情绪，减少疲劳。'],
  ['识字和阅读能积累学识。','积木训练实务能力。','适度活动能改善健康。','自由涂鸦积累创意。','有机会遇见玩伴，并提升魅力。','恢复精力，保护好心情。'],
  ['学习积累学识与学分，影响成年时的升学分支。','家务提升实务能力。满 16 岁才会开放有报酬的兼职。','锻炼改善健康，过量运动也会受伤。','创意成长越多，未来副业收入越高。','提升魅力与亲密度，并有机会认识新朋友。','恢复精力和情绪。未分配的时间也可以休息。'],
  ACTION_INFO
]
function TimePlan(){
  const {g,cmd,busy,advance,prefs,open,notice}=useGame()
  const items=actions(g),capacity=hours(g),used=total(g.plan),left=capacity-used,bill=monthlyIncome(g)
  const [active,setActive]=useState(-1)
  const tip=useRef<HTMLDivElement>(null)
  const {speed}=prefs
  const edit=(i:number,delta:number)=>{
    const plan:Plan=[...g.plan]
    if(plan[i]+delta<0)return
    if(delta>left){notice('时间用完了，先减少其他行动');ping('bad');return}
    plan[i]+=delta
    ping(delta>0?'plus':'minus')
    void cmd({type:'plan',plan})
  }
  useEffect(()=>{
    if(active<0)return
    const out=(e:PointerEvent)=>{if(!tip.current?.contains(e.target as Node))setActive(-1)}
    document.addEventListener('pointerdown',out)
    return ()=>document.removeEventListener('pointerdown',out)
  },[active])
  return <section className="card time-plan">
    <div className="plan-header">
      <h2><Clock3 size={21}/>时间分配</h2>
      <div className="time-left">每日剩余 <b className="nums">{left}</b><span>/ {capacity} h</span></div>
      <button className="small-ghost" onClick={()=>open('plans')} title="调整行动方案"><SlidersHorizontal size={15}/>方案</button>
    </div>
    <div className="time-meter" role="img" aria-label={'已分配 '+used+' 小时，剩余 '+left+' 小时'}>
      {g.plan.flatMap((n,i)=>Array.from({length:n},(_,j)=><i key={i+'-'+j} style={colorVar(actionColor[i])} title={items[i]+' '+n+' 小时'}/>))}
      {Array.from({length:left},(_,j)=><i key={j} className="spare" title="空闲时间用于休息"/>)}
    </div>
    <div className="action-grid">
      {items.map((label,i)=><div key={i} className={'activity'+(active===i?' focus':'')} style={colorVar(actionColor[i])}>
        <button className="act-name" onClick={()=>setActive(active===i?-1:i)} aria-label={label+'说明'}><Pix name={actionIcon[i]} size={29}/><span>{label}</span></button>
        <div className="stepper">
          <button className="minus" disabled={busy||g.plan[i]===0||!!g.ending||!!g.pending} onClick={()=>edit(i,-1)} aria-label={'减少'+label}><Minus/></button>
          <b className="nums">{g.plan[i]}<small>h</small></b>
          <button disabled={busy||!!g.ending||!!g.pending} className={left===0?'maxed':''} onClick={()=>edit(i,1)} aria-label={'增加'+label}><Plus/></button>
        </div>
      </div>)}
      {active>=0&&<div className="act-tip" ref={tip}><Pix name={actionIcon[active]} size={26}/><span><b>{items[active]}</b>{TODAY[age(g)<3?0:age(g)<6?1:age(g)<16?2:3][active]}</span><button onClick={()=>setActive(-1)} aria-label="收起说明"><Check size={18}/></button></div>}
    </div>
    <div className="forecast">
      <span>{left>0?<><Hourglass size={14}/>空闲 {left}h 自动休息</>:<><Check size={15}/>今日时间已分配</>}</span>
      <button onClick={()=>open('finance')}>预计月结余 <strong className={bill.surplus<0?'red':''}>{bill.surplus>=0?'+':''}{money(bill.surplus)}</strong><ChevronRight size={14}/></button>
    </div>
    <div className="play-row">
      <button className="rush" onClick={()=>open('time')} disabled={busy||!!g.ending||!!g.pending}><FastForward size={18}/>快进<ChevronDown size={14}/></button>
      <button className="primary advance" disabled={busy} onClick={()=>g.ending?open('ending'):g.pending?open('event'):advance(speed)}>
        {busy?<><AudioLines className="pulse-icon" size={21}/>正在结算</>:g.ending?<><Trophy size={18}/>人生结算</>:g.pending?<><Radio size={18}/>处理突发事件</>:<><Play size={18} fill="currentColor" strokeWidth={2.5}/>{speed===1?'进入下月':'推进 '+speed+' 个月'}<ChevronsRight className="play-mark" size={20}/></>}
      </button>
    </div>
  </section>
}
export const CATEGORY:Record<Category,[string,string,string]>={
  birth:['人生','earth','#62deb0'],job:['职场','case','#ffa957'],skill:['学业','book','#62d7f8'],bond:['社交','chat','#c497ff'],
  event:['奇遇','star','#ffcb64'],health:['健康','heart','#ff7a89'],market:['市场','chart','#7ca9ff'],news:['世界','wave','#5ed8b2'],
  money:['财务','coin','#ffc15e'],medal:['成就','medal','#ffcb64'],time:['成长','sun','#80eabc']
}
export function FeedItem({entry,g}:{entry:Note;g:Game}){
  const [label,,color]=CATEGORY[entry.category]
  return <div className="feed-item" style={colorVar(color)}><i/><div>
    <div className="feed-meta"><span>{label}</span><time className="nums">{date(g,entry.m)}</time></div>
    <div className="feed-copy" title={entry.body}>{entry.title}</div>
  </div></div>
}
function Feed(){
  const {g,open,setReplay}=useGame()
  const items:Note[]=[],seen=new Set<string>()
  for(let i=g.history.length-1;i>=0&&items.length<4;i--){
    const item=g.history[i],key=item.m+'-'+item.category
    if(seen.has(key)||item.m===216&&item.category==='time')continue
    if(item.m===216&&item.category==='birth'&&g.m===216){
      items.push({...item,title:'你已成年，正式开始独立生活。'})
    }else items.push(item)
    seen.add(key)
  }
  const timeline=()=>{setReplay(-1);open('timeline')}
  return <section className="card feed">
    <div className="feed-heading"><h2><History size={21}/>人生动态</h2><button className="link" onClick={timeline}>时间轴<ChevronRight size={15}/></button></div>
    <div className="feed-list">{items.map((n,i)=><FeedItem key={i+'-'+n.m+'-'+n.title} g={g} entry={n}/>)}</div>
    <button className="link mobile feed-all" onClick={timeline}>查看完整时间轴 <ArrowRight size={15}/></button>
  </section>
}
export function Home(){
  const {open,available,g}=useGame()
  return <div className="home">
    <Hero/>
    <div className="home-panels entrance"><Character/><TimePlan/><Feed/></div>
    <div className="page-footer">
      <button onClick={()=>open('saves')}>{available?<><Check size={15}/>已自动保存</>:'本次进度仅在内存，请导出存档'}</button>
      <button onClick={()=>open('help')}><BookOpen size={15}/>玩法指南</button>
      <span/><button onClick={()=>open('time')}><CalendarDays size={14}/> 第 {g.m+1} 个生存月</button>
      <button onClick={()=>open('birth')}><RotateCcw size={14}/>重新投胎</button>
    </div>
  </div>
}
