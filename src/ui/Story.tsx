import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowRight, BookOpen, Check, ChevronLeft, ChevronRight, Dices, Eye, EyeOff, HeartPulse, History, LockKeyhole, Mars, Pause, Play, RotateCcw, Shuffle, Sparkles, Trophy, Venus } from 'lucide-react'
import { birth, ENDINGS, FAMILIES, GENES, TALENTS, type Talent } from '../game/content.ts'
import { REGIONS } from '../game/economy.ts'
import { age, date, type Milestone, type Note, type Plan } from '../game/model.ts'
import { money, newSeed } from '../game/random.ts'
import { useGame } from './context.ts'
import { actionColor, Avatar, colorVar, InfoLine, Modal, Pix, Scene, statColor, statIcon, TalentTag } from './shared.tsx'
import { CATEGORY } from './Home.tsx'
import { ping } from './audio.ts'

function Burst({mode='gold'}:{mode?:'gold'|'mint'}) {
  const {prefs}=useGame()
  const ref=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    if(!prefs.motion)return
    const canvas=ref.current!,ctx=canvas.getContext('2d')!
    const w=canvas.width=Math.round(window.innerWidth/2),h=canvas.height=Math.round(window.innerHeight/2)
    const start=performance.now()
    const pieces=Array.from({length:185},()=>{
      const angle=Math.random()*Math.PI*2,speed=55+Math.random()*w*.55
      return {x:Math.cos(angle)*speed,y:Math.sin(angle)*speed-h*.18,col:(mode==='mint'?['#59eeba','#7fd9ff','#ffe57f','#fff4d6']:['#ffab49','#ffda60','#d19aff','#fff4ba'])[Math.floor(Math.random()*4)],s:Math.ceil(Math.random()*3)}
    })
    let raf=0
    function tick(now:number){
      const t=(now-start)/1000
      ctx.clearRect(0,0,w,h)
      if(t>2.15)return
      ctx.globalAlpha=Math.min(1,(2.15-t)*1.3)
      for(const p of pieces) {
        ctx.fillStyle=p.col
        const x=w/2+p.x*(1-Math.exp(-2.4*t)),y=h*.42+p.y*(1-Math.exp(-1.8*t))+t*t*h*.4
        ctx.fillRect(Math.round(x),Math.round(y),p.s,Math.max(1,Math.round(Math.abs(Math.sin(t*7+p.x))*p.s*1.5)))
      }
      raf=requestAnimationFrame(tick)
    }
    raf=requestAnimationFrame(tick)
    return ()=>cancelAnimationFrame(raf)
  },[])
  return <canvas ref={ref} className="burst" aria-hidden="true"/>
}
const deck=()=>Array.from({length:3},()=>birth(newSeed()))
export function Birth(){
  const {profile,request,busy}=useGame()
  const [cards,setCards]=useState(deck),[idx,setIdx]=useState(0),[perk,setPerk]=useState<Talent|null>(profile.perks.at(-1)??null)
  const b=cards[idx], family=FAMILIES[b.family]
  const startX=useRef(0)
  function go(i:number){ping('page');setIdx((i+3)%3)}
  function start(at:number) {
    if(!b.name.trim()||busy)return
    ping('magic')
    void request({type:'new',origin:{...b,name:b.name.trim()},at,perk})
  }
  const edit=(data:Partial<typeof b>)=>setCards(cards.map((c,i)=>i===idx?{...c,...data}:c))
  return <Modal wide title="出生抽卡" icon={<Dices/>} style="birth-modal" footer={<>
      <button className="secondary" onClick={()=>{setCards(deck());setIdx(0);ping('reveal')}} disabled={busy}><Shuffle size={17}/>换一批</button>
      <button className="secondary row-end" onClick={()=>start(18)} disabled={busy||!b.name.trim()}>直达 18 岁</button>
      <button className="primary" onClick={()=>start(0)} disabled={busy||!b.name.trim()}>从 0 岁开始 <ArrowRight size={17}/></button>
    </>}>
    <div className="stack">
      <div className="row space"><p className="lead">三份出生档案，你会选择哪一种人生？</p><span className="chip desk">可无限重抽</span></div>
      <div className="deck" key={cards[0].seed} onTouchStart={e=>{startX.current=e.touches[0].clientX}} onTouchEnd={e=>{
        const d=e.changedTouches[0].clientX-startX.current
        if(Math.abs(d)>45)go(idx+(d<0?1:-1))
      }}>
        {cards.map((card,i)=>{
          const r=REGIONS[card.region],f=FAMILIES[card.family]
          return <button key={card.seed} className={'birth-card'+(idx===i?' chosen':'')+(i===(idx+1)%3?' right':' left')}
            onClick={()=>go(i)} aria-pressed={idx===i} aria-label={'选择出生档案 '+(i+1)} style={{...colorVar(r.color),'--i':i} as CSSProperties}>
            <span className="card-num">0{i+1} / {r.iso}</span>
            {idx===i&&<span className="check"><Check size={15}/></span>}
            <Avatar look={card.look} gender={card.gender} years={0} size={86}/>
            <strong>{card.name||'未命名'}{card.gender?<Venus size={17}/>:<Mars size={17}/>}</strong>
            <span>{r.country} · {r.city}</span><b>{f.name}</b>
            <div className="row traits wrap">{card.talents.map(t=><TalentTag key={t} t={t}/>)}</div>
            <span className="gene"><LockKeyhole size={13}/>隐性遗传 · 未知</span>
          </button>
        })}
      </div>
      <div className="deck-select mobile"><button onClick={()=>go(idx-1)} aria-label="上一张"><ChevronLeft/></button>
        {cards.map((_,i)=><button key={i} className={i===idx?'selected':''} onClick={()=>go(i)}>{i+1}</button>)}
        <button onClick={()=>go(idx+1)} aria-label="下一张"><ChevronRight/></button></div>
      <div className="birth-attrs">
        <div className="stack sm"><div className="row name-input"><input value={b.name} aria-label="角色名字" maxLength={8} onChange={e=>edit({name:e.target.value})}/>
          {[0,1].map(i=><button key={i} aria-label={i?'女':'男'} className={'tool '+(b.gender===i?'sel':'')} onClick={()=>edit({gender:i})}>{i?<Venus/>:<Mars/>}</button>)}</div>
          <div className="small muted">初始存款 <b className="gold nums">{money(family.cash*REGIONS[b.region].pay+(perk==='nest'?18600*REGIONS[b.region].pay:0))}</b></div>
          <div className="small muted">{family.note}</div></div>
        <div className="stack sm">{b.talents.map(t=><div key={t} className="row"><TalentTag t={t}/><small>{TALENTS[t][1]}</small></div>)}</div>
      </div>
      {profile.perks.length>0&&<div className="stack sm box"><div className="row space"><b>继承词条</b>
        <select aria-label="选择永久天赋" value={perk??''} onChange={e=>setPerk(e.target.value as Talent||null)}><option value="">不继承</option>
          {profile.perks.map(t=><option value={t} key={t}>{TALENTS[t][0]}</option>)}
        </select></div>{perk&&<small className="gold">{TALENTS[perk][1]}</small>}</div>}
      <InfoLine>开局前会把当前人生备份到「切换前」。直达成年将由 AI 模拟童年。</InfoLine>
    </div>
  </Modal>
}
export function EventPanel(){
  const {g,cmd,busy}=useGame()
  const ev=g.pending!
  const x=useRef(0)
  const [drag,setDrag]=useState(0),[locked,lock]=useState(false)
  if(!ev)return null
  const choose=(i:number)=>{
    if(locked||busy||(ev.choices[i].cash??0)<-g.cash)return
    lock(true);void cmd({type:'choose',which:i}).finally(()=>lock(false))
  }
  return <Modal title={ev.label} icon={<Sparkles/>} style="event-modal">
    <div className="event-scene" style={{transform:drag?'translateX('+drag/4+'px) rotate('+drag/42+'deg)':''}}
      onTouchStart={e=>{x.current=e.touches[0].clientX}} onTouchMove={e=>setDrag(e.touches[0].clientX-x.current)}
      onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-x.current;if(Math.abs(dx)>100)choose(dx<0?0:1);setDrag(0)}} onTouchCancel={()=>setDrag(0)}>
      <div className="event-art"><div className="rays"/><Pix name={ev.icon} size={82}/><span className="event-time nums">{date(g)}</span>
        {Array.from({length:16},(_,i)=><i key={i} style={{left:(7+i*31%89)+'%',top:(14+i*17%73)+'%',animationDelay:(i%5)*-.3+'s'}}/>)}
      </div>
      <div className="event-body"><h2>{ev.title}</h2><p>{ev.text}</p></div>
    </div>
    <div className="stack sm choose-options">
      {ev.choices.map((c,i)=>{
        const can=(c.cash??0)>=-g.cash
        return <button key={i} className="choice-card" onClick={()=>choose(i)} disabled={!can||locked||busy} aria-label={c.name}>
          <span className="opt-idx">{'ABC'[i]}</span>
          <div><b>{c.name}</b><small>{c.text}{!can?' · 现金不足':''}</small></div>
          <ChevronRight size={18}/>
        </button>
      })}
    </div>
    <div className="swipe-tip mobile">在事件卡上左滑选 A，右滑选 B，也可直接点选</div>
  </Modal>
}
export function EndingPanel(){
  const {g,open,go,setReplay}=useGame()
  const final=g.ending!
  if(!final)return null
  const [title,description,icon]=ENDINGS[final.id]
  return <>
  <Modal title="人生结算" icon={<Trophy/>} style="ending-modal" footer={<>
    <button className="secondary" onClick={()=>{setReplay(-1);open('timeline')}}><History size={16}/>回放</button>
    <button className="secondary" onClick={()=>go('archive','endings')}><BookOpen size={16}/>图鉴</button>
    <button className="primary" onClick={()=>open('birth')}>下一人生 <ArrowRight size={16}/></button>
  </>}>
    <div className="ending-award">
      <div className="award-halo"><div className="rays"/><Pix name={icon} size={80}/></div>
      <span>{g.birth.name} · {age(g)} 岁 {g.m%12} 个月</span>
      <h1>{title}</h1><p>{description}</p>
      <div className="score"><span>人生评分</span><strong>{final.score}</strong></div>
      <div className="score-list">{['生命体验','成长成就','财富积累','人际影响'].map((k,i)=><div key={k}><b className="nums">{final.breakdown[i]}</b><small>{k}</small></div>)}</div>
    </div>
    <div className="stack">
      <p>{final.reason}</p>
      {final.replayed?<InfoLine>本次出生已结算过，分支结局计入图鉴。每次出生可获得一项永久天赋。</InfoLine>:final.perk?<div className="inherited"><Pix name="gem" size={36}/><div><b>解锁永久天赋 · {TALENTS[final.perk][0]}</b><small>{TALENTS[final.perk][1]}</small></div></div>:<InfoLine>你已经集齐全部永久天赋，新人生可自由选择一项继承。</InfoLine>}
    </div>
  </Modal>
  <Burst/>
  </>
}
export function ScenePanel(){
  const {g,prefs,open,close}=useGame()
  const [clean,hide]=useState(false)
  const r=REGIONS[g.birth.region]
  return <Modal title="全景模式" wide style={'landscape-modal'+(clean?' scene-only':'')}>
    <div className="scenic-art">
      <Scene g={g} moving={prefs.motion} full/>
      <button className="cinema-toggle tool" aria-pressed={clean} aria-label={clean?'显示界面':'隐藏界面'} onClick={()=>hide(!clean)}>{clean?<Eye size={20}/>:<EyeOff size={20}/>}</button>
      <div className="scene-overlay" inert={clean}>
        <div className="cinema-kicker"><Pix name="earth" size={54}/> EARTH ONLINE</div>
        <h1>地球<span>Online</span></h1>
        <div className="cinema-meta"><i/>{g.birth.name} · {age(g)} 岁　/　{r.city}　{date(g)}</div>
        <div className="cinema-actions">
          <button className="primary" onClick={()=>{close();ping('good')}}><Play fill="currentColor" size={17}/>返回人生</button>
          <button className="secondary" onClick={()=>open('birth')}><Dices size={18}/>出生抽卡</button>
        </div>
      </div>
    </div>
  </Modal>
}
const monthName=(year:number,start:number,m:number)=>(year+Math.floor((start+m-1)/12))+'.'+String((m+start-1)%12+1).padStart(2,'0')
function ReplayPlan({plan}:{plan:Plan}){
  return <div className="mini-plan">{plan.map((v,i)=><div key={i} style={colorVar(actionColor[i])}>
    <span>{['学习','工作','运动','创作','社交','休闲'][i]}</span><b className="nums">{v}h</b></div>)}</div>
}
function HistoryRow({e,stamp,onClick}:{e:Note;stamp:string;onClick:()=>void}){
  const [label,icon,color]=CATEGORY[e.category]
  return <button className="history-row" onClick={onClick} style={colorVar(color)}>
    <Pix name={icon} size={26}/><div><div className="row"><b>{e.title}</b><em>{label}</em></div>
      {e.body&&<small>{e.body}</small>}</div><time>{stamp}</time>
  </button>
}
function LifeGraph({timeline,i,seek}:{timeline:Milestone[];i:number;seek:(v:number)=>void}){
  const [metric,setMetric]=useState('health')
  const span=Math.max(1,timeline.at(-1)!.m)
  const xs=timeline.map(s=>s.m/span*270+3)
  const series=timeline.map(s=>metric==='health'?s.stats[2]:metric==='worth'?s.worth:metric==='mood'?s.stats[1]:s.close)
  const low=Math.min(0,...series),high=Math.max(metric==='health'||metric==='mood'?100:1,...series)
  const ys=series.map(v=>59-(v-low)/(high-low)*53)
  const col=metric==='health'?'#ff8581':metric==='worth'?'#ffd06a':metric==='mood'?'#57e2b0':'#ba9aff'
  const path=xs.map((x,j)=>(j?'L':'M')+x.toFixed(1)+' '+ys[j].toFixed(2))
  function at(x:number){
    let a=0
    for(let n=1;n<xs.length;n++)if(Math.abs(xs[n]-x)<Math.abs(xs[a]-x))a=n
    seek(a)
  }
  return <div className="life-graph" style={colorVar(col)}>
    <div className="row space"><select aria-label="回放曲线指标" value={metric} onChange={e=>setMetric(e.target.value)}>
      <option value="health">健康轨迹</option><option value="mood">情绪轨迹</option><option value="worth">净资产轨迹</option><option value="friends">亲友轨迹</option>
    </select><b className="nums">{metric==='worth'?money(series[i]):Math.round(series[i])+(metric==='friends'?' 位':' / 100')}</b></div>
    <svg viewBox="0 0 276 64" preserveAspectRatio="none" aria-label="随年龄变化的历史曲线" role="img"
      onPointerDown={e=>{const r=e.currentTarget.getBoundingClientRect();e.currentTarget.setPointerCapture(e.pointerId);at(276*(e.clientX-r.left)/r.width)}}
      onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){const r=e.currentTarget.getBoundingClientRect();at(276*(e.clientX-r.left)/r.width)}}}>
      {[6,32.5,59].map(y=><path key={y} d={'M3 '+y+' H273'} stroke="#354661" strokeDasharray="4 3"/>)}
      <path d={path.join(' ')} stroke={col} fill="none" opacity=".35" strokeWidth="1.5"/>
      <path d={path.slice(0,i+1).join(' ')+' V61 H3 Z'} fill={col} opacity=".11"/>
      <path d={path.slice(0,i+1).join(' ')} fill="none" stroke={col} strokeWidth="1.9" strokeLinejoin="round"/>
      <path d={'M'+xs[i]+' 2 V62'} stroke={col} opacity=".8"/>
      <circle cx={xs[i]} cy={ys[i]} r="3.4" stroke="#fff" fill={col}/>
    </svg>
  </div>
}
export function Timeline(){
  const {g,profile,replay}=useGame()
  const item=profile.lives[replay]
  const timeline:Milestone[]=item?.timeline??g.timeline, history:Note[]=item?.history??g.history
  const born=item?.year??g.birthYear,start=item?.birthMonth??g.birthMonth,origin=item?.birth??g.birth
  const last=timeline.length-1
  const [speed,setSpeed]=useState(1)
  const [cursor,setCursor]=useState(last),[playing,play]=useState(false),[filter,setFilter]=useState('全部'),[limit,setLimit]=useState(45)
  const i=Math.min(cursor,last),s=timeline[i]
  const at=(m:number)=>monthName(born,start,m)
  const entries=history.filter(e=>e.m<=s.m&&(filter==='全部'||(filter==='里程碑'?e.key:CATEGORY[e.category][0]===filter))).reverse()
  useEffect(()=>{
    if(!playing)return
    if(i>=last){play(false);return}
    const next=window.setTimeout(()=>{
      const jump=timeline.findIndex(snap=>snap.m>=s.m+(speed===12?36:12))
      setCursor(jump<0?last:jump)
    },speed===1?500:125)
    return ()=>clearTimeout(next)
  },[i,playing,last,speed])
  function seek(j:number){play(false);setCursor(j)}
  return <Modal wide title="人生时间轴" icon={<History/>} style="timeline-modal">
    <div className="time-travel">
      <div className="replay-panel box stack">
        <div className="row">
          <Avatar look={origin.look} gender={origin.gender} years={Math.floor(s.m/12)} size={58}/>
          <div><h3>{origin.name} · {Math.floor(s.m/12)} 岁</h3><small className="muted">{s.job} · {s.education}</small></div>
        </div>
        <div className="row space"><strong className="green nums number">{at(s.m)}</strong><button className="primary btn-sm" onClick={()=>{ping('tap');if(i===last)setCursor(0);play(!playing)}}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?'暂停':'播放人生'}</button></div>
        <LifeGraph timeline={timeline} i={i} seek={seek}/>
        <div className="row replay-control"><button aria-label="上一段" disabled={i===0} onClick={()=>seek(i-1)}><ChevronLeft size={20}/></button>
          <input aria-label="回放进度" type="range" min={0} max={last} value={i} onChange={e=>seek(Number(e.target.value))}/>
          <button aria-label="下一段" disabled={i===last} onClick={()=>seek(i+1)}><ChevronRight size={20}/></button></div>
        <div className="replay-stats">{s.stats.map((v,k)=><div key={k} style={colorVar(statColor[k])}><Pix name={statIcon[k]} size={18}/><b className="nums">{Math.round(v)}</b></div>)}</div>
        <div className="money-line">净资产<b className="gold">{money(s.worth)}</b></div>
        <div className="money-line">亲友人数<b>{s.close} 位</b></div>
        <ReplayPlan plan={s.plan}/>
        <div className="row space transport">
          <div className="replay-speed" aria-label="回放速度">{[1,4,12].map(n=><button key={n} aria-pressed={speed===n} onClick={()=>{ping();setSpeed(n)}}>{n}×</button>)}</div>
          <button className="secondary btn-sm" onClick={()=>seek(last)} disabled={i===last}><RotateCcw size={14}/>回到最新</button>
        </div>
      </div>
      <div className="replay-history">
        <div className="row space"><h3>人生记录 <small className="muted nums">{entries.length}</small></h3>
          <select aria-label="筛选人生记录" value={filter} onChange={e=>setFilter(e.target.value)}>{['全部','里程碑',...new Set(history.map(e=>CATEGORY[e.category][0]))].map(v=><option key={v}>{v}</option>)}</select></div>
        <div className="history-list">{entries.slice(0,limit).map((e,j)=><HistoryRow e={e} stamp={at(e.m)} key={j+'-'+e.m+e.title} onClick={()=>seek(Math.max(0,timeline.findIndex(v=>v.m>=e.m)))}/>)}
          {entries.length===0&&<p>这段时间没有匹配的记录。</p>}
          {entries.length>limit&&<button className="secondary full" onClick={()=>setLimit(limit+60)}>查看更多</button>}
        </div>
      </div>
    </div>
  </Modal>
}
export function Health(){
  const {g,cmd,open,busy}=useGame()
  const cost=Math.round((g.checked?520:350)*g.world.cpi*REGIONS[g.birth.region].cost)
  const [title,desc]=GENES[g.birth.gene]
  return <Modal title="体检与医疗" icon={<HeartPulse/>}>
    <div className="stack">
      <div className="half">{[2,0].map(i=><div key={i} className="stat-box"><label><Pix name={statIcon[i]} size={20}/>{i===2?'健康':'精力'}</label><strong style={{color:statColor[i]}}>{Math.round(g.stats[i])}<small>/ 100</small></strong></div>)}</div>
      <div className="box"><div className="row space"><b>过劳程度</b><span className={'chip '+(g.stress>45?'bad':'on')}>{Math.round(g.stress)} / 100</span></div><p>学习、工作与创作合计超过 8 小时会积攒压力。多安排休息和适量运动。</p></div>
      <div className="box"><div className="row space"><b>隐性遗传特征</b><span className="chip warn">{g.checked?title:'尚未发现'}</span></div>
        <p>{g.checked?desc:'每个人出生时都有一项遗传负担。12 岁后开始生效，体检可以提前发现。'}</p>
        {g.therapy>0&&<small className="green">干预中 · 影响降低 75%，剩余 {g.therapy} 个月</small>}</div>
      <InfoLine>就诊可恢复 {g.checked?12:6} 点健康与 3 点精力，并获得 6 个月的干预。每月可就诊一次。</InfoLine>
      <button className="primary full" disabled={!!g.ending||!!g.pending||busy||g.cash<cost||g.treated===g.m} onClick={()=>cmd({type:'clinic'})}><HeartPulse size={18}/>{g.treated===g.m?'本月已就诊':(g.checked?'复诊治疗':'全面体检')+' · '+money(cost)+(g.cash<cost?'（余额不足）':'')}</button>
      <button className="link" onClick={()=>open('person')}>查看角色档案 <ChevronRight size={16}/></button>
    </div>
  </Modal>
}
