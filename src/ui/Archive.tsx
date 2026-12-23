import { useState } from 'react'
import { Award, BadgeCheck, BookOpen, ChevronRight, Crown, History, LockKeyhole, Sparkles, Trophy } from 'lucide-react'
import { ENDINGS, MEDALS, PERKS, TALENTS } from '../game/content.ts'
import { REGIONS } from '../game/economy.ts'
import { age, date, jobName, real } from '../game/model.ts'
import { money } from '../game/random.ts'
import { useGame } from './context.ts'
import { Avatar, InfoLine, Pix, Shell, Strip, Tabs } from './shared.tsx'
const goals=['活到 100 岁','长期高压与严重透支','负债超过偿付能力','避免过劳但耗尽健康','主动以 250 万实际净资产通关，或自然结局达到 800 万','隐秘职业登顶','结局时拥有 9 位亲友','公司达到 3 级并经营到结局','平静走完这一生','退休且正式工作超过 30 年，或 60 岁后主动结算']
export function Archive(){
  const {g,profile,section,setSection,open,setReplay}=useGame()
  const [show,setShow]=useState(true)
  const tab=section||'lives'
  const clear=age(g)>=60||real(g)>=2500000||g.job>=6&&g.level===4
  const replay=(n:number)=>{setReplay(n);open('timeline')}
  return <Shell title="人生档案" desc={'完成 '+profile.lives.length+' 段人生 · 永久天赋 '+profile.perks.length+' / '+PERKS.length} icon="medal">
    <Tabs label="档案分类" value={tab} onChange={setSection} items={[['lives','人生回放'],['endings','结局图鉴'],['medals','成就勋章'],['perks','永久天赋']]}/>
    {tab==='lives'?<div className="page-columns">
      <div className="stack">
        <section className="card stack"><Strip title="当前人生" icon={<History size={20}/>} aside={<span className={'chip '+(g.ending?'warn':'on')}>{g.ending?'已结算':'进行中'}</span>}/>
          <div className="row profile-head"><Avatar look={g.birth.look} gender={g.birth.gender} years={age(g)} size={63}/>
            <div><h2>{g.birth.name} · {age(g)} 岁</h2><p className="body-text">{date(g,0)} — {date(g)} · {jobName(g)}</p></div></div>
          <div className="half"><div className="stat-box"><label>人生记录</label><strong>{g.history.length}<small>条</small></strong></div><div className="stat-box"><label>实际净资产</label><strong className="gold">{money(real(g))}</strong></div></div>
          <div className="row row-fill"><button className="primary" onClick={()=>replay(-1)}><History size={17}/>回放人生</button><button className="secondary" onClick={()=>open(g.ending?'ending':'person')}>{g.ending?'查看结局':clear?'主动结算':'角色档案'}</button></div>
        </section>
        <section className="card stack">
          <Strip title="往世记录" icon={<BookOpen size={19}/>}/>
          {!profile.lives.length&&<InfoLine>完成第一段人生后，结局与回放会保存在这里。新开人生不会清空这些记录。</InfoLine>}
          {profile.lives.map((l,i)=><button key={l.seed+'-'+l.year} className="choice-card" onClick={()=>replay(i)}>
            <Pix name={ENDINGS[l.id][2]} size={43}/><div><b>{l.name} · {ENDINGS[l.id][0]}</b><small>{REGIONS[l.birth.region].city} · {l.age} 岁 · {l.score} 分</small></div><ChevronRight size={18}/></button>)}
        </section>
      </div>
      <section className="card stack">
        <Strip title="收藏进度" icon={<Trophy size={19}/>}/>
        {([['endings','结局图鉴','crown',profile.endings.length,ENDINGS.length],['medals','成就勋章','medal',profile.badges.length,MEDALS.length],['perks','永久天赋','gem',profile.perks.length,PERKS.length]] as const).map(([k,label,pix,count,n])=>
          <button className="choice-card" key={k} onClick={()=>setSection(k)}><Pix name={pix} size={34}/><div><b>{label}</b><small>{count} / {n} 已解锁</small></div><ChevronRight size={16}/></button>)}
        <InfoLine>实际净资产会按当地薪资水平和工资指数折算，便于跨地区、跨年代比较。</InfoLine>
        <button className="secondary" onClick={()=>open('saves')}>管理本地存档</button>
      </section>
    </div>:tab==='perks'?<section className="card stack">
      <Strip icon={<Sparkles/>} title="跨周目传承" aside={<span className="chip warn">{profile.perks.length} / {PERKS.length}</span>}/>
      <InfoLine>每段首次结算的人生会解锁一项尚未拥有的天赋，直至集齐。开局时可以选择携带其中一项。</InfoLine>
      <div className="collect-grid">{PERKS.map((p,i)=>{
        const unlocked=profile.perks.includes(p)
        return <div key={p} className={'collectable '+(unlocked?'earned':'locked')}><Pix name={['book','flower','coin','shield','bolt'][i]} size={46}/><h3>{TALENTS[p][0]}</h3><p>{TALENTS[p][1]}</p>{unlocked?<span className="chip warn">已解锁</span>:<LockKeyhole size={15}/>}</div>
      })}</div>
      <button className="primary" onClick={()=>open('birth')}>出生抽卡</button>
    </section>:<section className="card stack">
      <Strip title={tab==='medals'?'成就勋章':'结局图鉴'} icon={tab==='medals'?<Award/>:<Crown/>} aside={<button className="small-ghost" onClick={()=>setShow(!show)}>{show?'隐藏条件':'显示条件'}</button>}/>
      <div className="collect-grid">{(tab==='medals'?MEDALS:ENDINGS).map(([name,description,icon],i)=>{
        const earned=(tab==='medals'?profile.badges:profile.endings).includes(i)
        return <div key={name} className={'collectable '+(earned?'earned':'locked')}>
          <Pix name={icon} size={50}/><h3>{name}</h3>
          <p>{earned?description:show?tab==='medals'?description:goals[i]:'尚未解锁'}</p>
          {earned?<BadgeCheck size={17} color="var(--mint)"/>:<LockKeyhole size={15}/>}
        </div>
      })}</div>
    </section>}
  </Shell>
}
