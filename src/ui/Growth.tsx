import { useState } from 'react'
import { ArrowUpRight, Award, BadgeCheck, BriefcaseBusiness, Check, ChevronRight, CircleDot, GraduationCap, LockKeyhole, Network, Sparkles, Star, TrendingUp } from 'lucide-react'
import { npcName, CERTS, DIPLOMAS, EDUCATION, SKILL_NAMES, TRACK_NAMES, TRACKS } from '../game/content.ts'
import { COLORS, INDUSTRIES, resident } from '../game/economy.ts'
import { age, bonds, businessFee, certGates, cost, eduName, hiringGates, jobName, odds, promoteAt, promotionGates, salary, SCHOOL_CREDITS, SCHOOL_FEES, SCHOOL_TIME, schoolGate, sectorOf } from '../game/model.ts'
import { money, pct } from '../game/random.ts'
import { businessEstimate, monthlyIncome } from '../game/month.ts'
import { useGame } from './context.ts'
import { colorVar, InfoLine, Pix, Shell, Strip, Tabs } from './shared.tsx'
import { ping } from './audio.ts'
export const sectorIcon=['bolt','heart','case','camera','home','flower','star','medal']
const skillIcon=['book','case','chat','bulb']
const skillColors=['#58e1b0','#ffbf65','#b99cff','#6fbdff']
function Skills(){
  const {g,open}=useGame()
  return <section className="card stack">
    <Strip icon={<Sparkles size={19}/>} title="能力档案" action={()=>open('person')} aside="详情"/>
    <div className="stack">{g.skills.map((v,i)=><div className="skill-progress" key={i} style={colorVar(skillColors[i])}>
      <Pix name={skillIcon[i]} size={25}/><b>{SKILL_NAMES[i]}</b><div className="gauge"><i style={{width:v+'%'}}/></div>
      <strong>{Math.floor(v)}<small> / 100</small></strong>
    </div>)}</div>
    <div className="hr"/>
    <div className="money-line">当前身份 <b>{jobName(g)}</b></div>
    <div className="money-line">最高学历 <b>{DIPLOMAS[g.degree]}</b></div>
    <div className="money-line">累计学习 <b>{g.studied.toLocaleString()} h</b></div>
    <div className="money-line">累计工作 <b>{g.worked.toLocaleString()} h</b></div>
    <div className="money-line">亲友数量 <b>{bonds(g)} 位</b></div>
    <button className="secondary" onClick={()=>open('plans')}>调整行动方案 <ChevronRight size={16}/></button>
  </section>
}
function Career(){
  const {g,cmd,busy}=useGame(),[k,select]=useState(g.job>=0?g.job:0),[confirm,setConfirm]=useState('')
  const employed=g.job===k
  const lvl=employed?g.level:-1
  const gates=hiringGates(g,k),promote=promotionGates(g)
  const salaryNow=salary(g,k,Math.max(0,lvl))
  const switchJob=g.job>=0&&!employed
  const stopped=g.ending||g.pending||busy
  return <section className="card stack">
    <Strip title="职业晋升树" icon={<Network size={20}/>} aside={<span className="chip">{g.retired?'已退休':g.job>=0?'在职 '+g.tenure+' 个月':'可选择 8 条路线'}</span>}/>
    <div className="sectors tracks">
      {TRACK_NAMES.map((name,i)=>{
        const hidden=i>5&&hiringGates(g,i).some(a=>a.includes('频道')||a.includes('亲友'))
        return <button key={i} aria-pressed={k===i} className={k===i?'sel':''} style={colorVar(COLORS[sectorOf(i)])} onClick={()=>{select(i);setConfirm('');ping()}}>
          <Pix name={sectorIcon[i]} size={23}/><span>{name}</span>{hidden&&<LockKeyhole size={12}/>}{i===g.job&&<Check size={13}/>}
        </button>
      })}
    </div>
    <div className="ladder" key={k}>
      {TRACKS[k].map((title,i)=><div key={i} className={'rung '+(i===lvl?'current':i<lvl?'reached':'')} style={colorVar(COLORS[sectorOf(k)])}>
        <div className="path-node">{i<lvl?<Check size={18}/>:i===lvl?<Star size={18} fill="currentColor"/>:<b>0{i+1}</b>}</div>
        <div className="rung-info"><b>{title}</b><span>月薪 {money(salary(g,k,i))}</span></div>
        <small>{i===lvl?'当前职位':i<lvl?'已达成':i===0?'起点':('实务 '+[0,19,35,51,72][i]+' · 绩效 '+[0,70,175,340,570][i])}</small>
      </div>)}
    </div>
    {employed?<div className="inset stack sm">
      <div className="row space"><b>本岗绩效</b><b className="green nums">{g.level===4?'已登顶':Math.floor(g.xp)+' / '+promoteAt(g)}</b></div>
      <div className="gauge"><i style={{width:(g.level===4?100:Math.min(100,g.xp/promoteAt(g)*100))+'%'}}/></div>
      <small className="muted">{g.level===4?'这条职业线的最高岗位已达成。':promote.length?'下次晋升还需要 '+promote.join('、'):'条件已达成，下月自动晋升。'}</small>
      <div className="row space"><span className="small">全薪 <b className="gold">{money(salaryNow)}</b></span>
        <button className="danger btn-sm" disabled={!!stopped} onClick={()=>confirm==='quit'?void cmd({type:'quit'}):setConfirm('quit')}>{confirm==='quit'?'确认离职':'主动离职'}</button></div>
    </div>:<div className="stack sm">
      <div className="row space wrap"><span className="small">应聘成功率 <b className="green">{(odds(g,k)*100).toFixed(1)}%</b></span>
        <span className="small muted">{g.referral>0?'内推有效 · '+g.referral+' 个月':k>=6?'隐藏职业路线':'起薪 '+money(salaryNow)}</span></div>
      {gates.length>0&&<InfoLine>应聘条件还需满足 {gates.join('、')}</InfoLine>}
      {switchJob&&<InfoLine>转行成功将从新行业的第一级开始，面试失败可保留现有岗位。</InfoLine>}
      <button className="primary" disabled={!!stopped||!!gates.length} onClick={()=>{if(switchJob&&confirm!=='switch')setConfirm('switch');else{void cmd({type:'apply',index:k});setConfirm('')}}}>
        <BriefcaseBusiness size={18}/>{confirm==='switch'?'确认转行':'投递简历 · '+TRACKS[k][0]}
      </button>
    </div>}
    <InfoLine>每天工作 7 小时可拿全薪，超时有加班费。绩效达标后自动晋升，转岗每月限投递一次。</InfoLine>
    {age(g)>=60&&!g.retired&&<button className="secondary" disabled={!!stopped} onClick={()=>confirm==='retire'?void cmd({type:'retire'}):setConfirm('retire')}>{confirm==='retire'?'确认退休，退出正式岗位':'申请退休，领取养老金'}</button>}
  </section>
}
function Education(){
  const {g,cmd,busy}=useGame()
  const [confirm,ask]=useState(-1)
  const inSchool=g.school>0&&g.school<7
  return <section className="card stack">
    <Strip title="学业路线" icon={<GraduationCap/>} aside={<span className="chip on">{eduName(g)}</span>}/>
    <div className="education-path">{['学前','小学','初中','高中','高等教育','研究生'].map((label,i)=>{
      const stage=g.school===7?Math.min(5,g.degree):g.school<=4?g.school:g.school-1
      return <div key={i} className={stage>=i?'lit':''}><span>{stage>i?<Check size={15}/>:<CircleDot size={16}/>}</span><b>{label}</b></div>
    })}</div>
    {inSchool?<div className="box stack">
      <div className="row space"><b>学分进度</b><span className="green nums">{Math.floor(g.credits)} / {SCHOOL_CREDITS[g.school]}</span></div>
      <div className="gauge"><i style={{width:Math.min(100,g.credits/SCHOOL_CREDITS[g.school]*100)+'%'}}/></div>
      <div className="money-line">修读时长 <b>{g.semesters} / {SCHOOL_TIME[g.school]} 个月</b></div>
      <div className="money-line">每月学费 <b>{money(SCHOOL_FEES[g.school]*cost(g))}</b></div>
      <InfoLine>{age(g)<18?'基础教育按年龄升学，修满学分可获得学识奖励。18 岁时学识达到 24 可进入本科，否则先读职校。':'满足学制与学分后自动毕业。每天投入 1 小时学习，每月可获得约 1 学分。'}</InfoLine>
    </div>:<InfoLine>{age(g)<6?'6 岁后自动入学。儿童期可以通过日常活动积累能力。':'自主进修期间可继续学习和考证。'}</InfoLine>}
    <h3>成年后的分支</h3>
    {[4,5,6,7].map(i=>{
      const gate=schoolGate(g,i)
      return <button key={i} disabled={!!gate||!!g.ending||!!g.pending||busy} className={'choice-card '+(g.school===i?'checked':'')} onClick={()=>{
        if(inSchool&&confirm!==i){ask(i);return}
        ask(-1);void cmd({type:'school',index:i})
      }}>
        <Pix name={['case','book','medal','bulb'][i-4]} size={32}/>
        <div><b>{EDUCATION[i]}</b><small>{i===7?'自由分配时间，无学费':SCHOOL_TIME[i]+' 个月 · '+SCHOOL_CREDITS[i]+' 学分 · 每月 '+money(SCHOOL_FEES[i]*cost(g))}</small>
          {confirm===i?<small className="gold">再点一次确认，当前课程进度将清零</small>:gate&&<small>{gate}</small>}</div>
        {g.school===i?<BadgeCheck size={19}/>:<ChevronRight size={17}/>}
      </button>
    })}
  </section>
}
function Certs(){
  const {g,busy,cmd}=useGame()
  return <section className="card stack">
    <Strip title="考试与认证" icon={<Award size={20}/>} aside={<span className="chip on">已取得 {g.certs.length} / {CERTS.length}</span>}/>
    <InfoLine>达到资格门槛就能通过考试。每项认证消耗 10 精力，永久有效。</InfoLine>
    {CERTS.map((c,i)=>{
      const gate=certGates(g,i),done=g.certs.includes(i)
      return <div className="box cert-row" key={c.name}>
        <Pix name={done?'medal':skillIcon[c.skill]} size={37}/>
        <div><b>{c.name}</b><div className="small muted">{c.note}</div><small>{c.age} 岁 · {SKILL_NAMES[c.skill]} {c.min} · {money(c.price*cost(g))}</small></div>
        <button className={(done?'secondary green':'primary')+' btn-sm'} disabled={!!gate||busy||!!g.pending||!!g.ending} onClick={()=>cmd({type:'cert',index:i})}>{done?<Check size={15}/>:null}{gate||'参加考试'}</button>
      </div>
    })}
  </section>
}
function Business(){
  const {g,cmd,go,busy}=useGame(),b=g.company
  const [sector,set]=useState(0),[confirm,ask]=useState(false)
  const fee=businessFee(g)
  const stopped=!!g.ending||!!g.pending||busy
  return <section className="card stack">
    <Strip icon={<TrendingUp/>} title="创业经营" aside="行业行情" action={()=>go('market')}/>
    {b?<><div className="row wrap"><Pix name={sectorIcon[b.sector]} size={46}/><div>
      <h2>{INDUSTRIES[b.sector]}工作室</h2><small className="muted">经营 {b.months} 个月 · 规模 {b.level} 级</small></div>
      <span className={'chip row-end '+(b.lastProfit<0?'bad':'on')}>{b.lastProfit<0?'连续亏损 '+b.lossStreak+' 月':'经营中'}</span></div>
      <div className="half">
        <div className="stat-box"><label>上月净利润</label><strong className={b.lastProfit<0?'red':'green'}>{money(b.lastProfit)}</strong></div>
        <div className="stat-box"><label>按当前计划预估</label><strong className={monthlyIncome(g).operations<0?'red':'green'}>{money(monthlyIncome(g).operations)}</strong></div>
      </div>
      <div className="box stack sm">
        <div className="row space"><b>雇用市民</b><span className="chip on">{b.team.length} / {b.level} 人</span></div>
        <Tabs value={String(b.policy)} label="员工薪资策略" items={[['-1','控制成本'],['0','行业标准'],['1','高薪留才']]} onChange={v=>{if(!stopped)void cmd({type:'policy',value:Number(v)})}}/>
        {b.team.map(id=><div className="money-line" key={id}>{g.contacts.find(c=>c.id===id)?.name??npcName(g.birth.seed+id,g.birth.region)} · #{id+1}<b>技能 {(resident(g.world,id).skill*100).toFixed(0)}%</b></div>)}
        <div className="money-line">本期实付工资<b>{money(b.payroll)}</b></div>
        <div className="money-line">预计每月固定支出<b>{money(businessEstimate(g))}</b></div>
        <InfoLine>每级一位兼职员工，优先面试亲密度 45 以上的失业好友。压薪会增加流失并损伤信用，加薪有助于提升产能与口碑。月结时按实际到岗人数发薪。</InfoLine>
      </div>
      <div className="row space"><b>品牌口碑</b><span>{Math.round(b.reputation)} / 100</span></div>
      <div className="gauge"><i style={{width:b.reputation+'%'}}/></div>
      <div className="row space"><span>每日经营时间</span><b>{g.plan[3]} h</b></div>
      <InfoLine>提升口碑后可以扩张。每级规模放大收入和固定支出，连续 8 个月亏损或口碑低于 4 时将清算。</InfoLine>
      <button className="primary" disabled={stopped||b.level>=5||b.reputation<40+b.level*6||g.cash<fee*b.level} onClick={()=>cmd({type:'expand'})}>{b.level>=5?'规模已达上限':b.reputation<40+b.level*6?'扩张需要口碑 '+(40+b.level*6):'扩大经营 · '+money(fee*b.level)}</button>
      <button className="danger" disabled={stopped} onClick={()=>confirm?void cmd({type:'close'}):ask(true)}>{confirm?'确认出售':'出售公司'} · {money(fee*b.level*b.reputation*.004)}</button>
    </>:<>
      <p className="body-text">创办第一家工作室，雇用当地市民提供产能。日常经营使用原本的副业创作时间，工作与创业可以兼顾。</p>
      <div className="business-options">{g.world.sectors.map((s,i)=><button key={i} aria-pressed={i===sector} className={'choice-card '+(sector===i?'checked':'')} onClick={()=>set(i)}>
        <Pix name={sectorIcon[i]} size={30}/><div><b>{INDUSTRIES[i]}</b><small>需求缺口 <span className={s.imbalance>0?'green':'red'}>{pct(s.imbalance)}</span></small></div>
      </button>)}</div>
      <div className="box stack sm">
        <div className="money-line">可用现金<b>{money(g.cash)}</b></div>
        <div className="money-line">启动成本<b>{money(fee)}</b></div>
        <div className="money-line">预计每月固定开支<b>{money(g.world.salary*(.655+g.world.rate*2.6))}</b></div>
        <InfoLine>创业需要 18 岁且信用至少 45。先留出周转金，每天分配 4 小时左右经营，实务、创意和当地市场供需共同决定盈亏。</InfoLine>
      </div>
      <button className="primary" disabled={g.cash<fee||g.stats[3]<45||age(g)<18||stopped} onClick={()=>cmd({type:'start',index:sector})}>创办{INDUSTRIES[sector]}工作室 <ArrowUpRight size={18}/></button>
    </>}
  </section>
}
export function Growth(){
  const {g,section,setSection}=useGame(),tab=section||(age(g)<18?'school':'career')
  return <Shell icon="book" title="成长路线" desc={age(g)+' 岁 · '+jobName(g)+' · 把时间换成能力与机会'}>
    <Tabs label="成长分支" value={tab} onChange={setSection} items={[['career','职业晋升'],['school','学业路线'],['cert','资格认证'],['business','创业经营']]}/>
    <div className="page-columns"><div className="stack">{tab==='school'?<Education/>:tab==='cert'?<Certs/>:tab==='business'?<Business/>:<Career/>}</div><Skills/></div>
  </Shell>
}
