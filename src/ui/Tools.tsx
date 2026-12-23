import { useRef,useState, type ReactNode } from 'react'
import { ArrowRight, BadgeCheck, BookOpen, CalendarDays, ChartNoAxesCombined, Check, ChevronRight, Dices, Download, FastForward, HeartPulse, History, Hourglass, Megaphone, Music2, Play, Save, Settings, SlidersHorizontal, Sparkles, Timer, Trophy, Upload, UserRound, Volume2, Wallet } from 'lucide-react'
import { FAMILIES, GENES, PATCHES, SKILL_NAMES, TALENTS, stage } from '../game/content.ts'
import { POP } from '../game/economy.ts'
import { planFor, PRESETS } from '../game/life.ts'
import { actions, age, bonds, date, eduName, fundValue, hours, jobName, net, patchIndex, real, region, type Rule } from '../game/model.ts'
import { monthlyIncome } from '../game/month.ts'
import { money,pct } from '../game/random.ts'
import { SLOTS,type Slot } from '../game/storage.ts'
import { useGame } from './context.ts'
import { actionColor, Avatar, colorVar, InfoLine, Modal, Tabs, TalentTag, Vitals } from './shared.tsx'
import { ping } from './audio.ts'
export function Person(){
  const {g,go,open,cmd,busy}=useGame()
  const [confirm,setConfirm]=useState(false)
  const b=g.birth,r=region(g)
  const clearable=age(g)>=60||real(g)>=2500000||g.job>=6&&g.level===4
  return <Modal title="角色档案" icon={<UserRound/>}>
    <div className="stack">
      <div className="row profile-head"><Avatar look={b.look} gender={b.gender} years={age(g)} size={70}/>
        <div><h2>{b.name} <span className="chip on">{stage(age(g))}</span></h2>
          <p>{age(g)} 岁 {g.m%12} 个月 · {r.country}，{r.city}<br/>{jobName(g)} · {eduName(g)}</p></div>
      </div>
      <div className="box"><Vitals g={g} compact/></div>
      <div className="row profile-skills">{g.skills.map((v,i)=><div className="stat-box" key={i}><label>{SKILL_NAMES[i]}</label><strong>{Math.floor(v)}</strong></div>)}</div>
      <div className="box stack sm">
        <h3>{FAMILIES[b.family].name}</h3><small className="muted">{FAMILIES[b.family].note}</small>
        {b.talents.map(t=><div className="row" key={t}><TalentTag t={t}/><small>{TALENTS[t][1]}</small></div>)}
        <button className="choice-card" onClick={()=>open('health')}><HeartPulse size={20} color="var(--red)"/><div>隐性遗传 · {g.checked?GENES[b.gene][0]:'未揭示'}<small>{g.checked?GENES[b.gene][1]:'通过医院体检提前发现'}</small></div><ChevronRight size={16}/></button>
      </div>
      <div className="row wrap small muted"><span>出生于 {date(g,0)}</span><span>·</span><span>{bonds(g)} 位亲友</span><span>·</span><span>种子 {b.seed}</span></div>
      <div className="row row-fill"><button className="secondary" onClick={()=>go('growth')}>成长路线</button><button className="secondary" onClick={()=>open('finance')}>收支明细</button></div>
      {g.ending?<button className="primary" onClick={()=>open('ending')}>查看人生结算</button>:<>
        {confirm&&<p>主动结算将结束这一生，跨周目收藏会自动保存。</p>}
        <button className={clearable?'primary':'secondary'} disabled={busy||!clearable||!!g.pending} onClick={()=>confirm?void cmd({type:'settle'}):setConfirm(true)}><Trophy size={17}/>{confirm?'确认结束这段人生':'完成人生结算'}</button>
        {!clearable&&<InfoLine>年满 60 岁、实际净资产达到 250 万，或登顶隐藏职业后可主动结算。</InfoLine>}
      </>}
    </div>
  </Modal>
}
export function Finance(){
  const {g,go}=useGame()
  const [mode,choose]=useState('next')
  const b=mode==='next'?monthlyIncome(g):g.bill
  const income=[['工资与兼职',b.wages],['家庭资助',b.support],['创作收入',b.side],['创业净利润',b.operations],['利息及分红',b.dividends],['养老金',b.pensions]] as const
  const spending=[['生活与娱乐',b.living],['住房与按揭',b.housing],['课程学费',b.tuition],['所得税',b.taxes],['借款利息',b.interest],['偿还本金',b.principal]] as const
  return <Modal title="个人财务" icon={<Wallet/>} footer={<button className="primary full" onClick={()=>go('market','asset')}>资产管理与借贷 <ArrowRight size={17}/></button>}>
    <div className="stack">
      <div className="half"><div className="stat-box"><label>可用现金</label><strong className="gold">{money(g.cash)}</strong></div>
        <div className="stat-box"><label>总净资产</label><strong>{money(net(g))}</strong></div></div>
      <div className="money-line">持有基金<b>{money(fundValue(g))}</b></div>
      <div className="money-line">负债总额<b>{money(g.loan+g.mortgage)}</b></div>
      <Tabs label="收支账期" value={mode} items={[['next','本月预估'],['last','上月结算']]} onChange={choose}/>
      <div className="box stack sm">
        {income.filter(([,n],i)=>n!==0||i<2).map(([k,n])=><div className="money-line" key={k}>{k}<b className={n>=0?'green':'red'}>{n>0?'+':''}{money(n)}</b></div>)}
        <div className="hr"/>
        {spending.filter(([,n],i)=>n!==0||i<2).map(([k,n])=><div className="money-line" key={k}>{k}<b>{n>0?'−':''}{money(n)}</b></div>)}
        <div className="money-line total">月结余<b className={b.surplus>=0?'green':'red'}>{b.surplus>0?'+':''}{money(b.surplus)}</b></div>
      </div>
      <InfoLine>按当前时间分配估算。单次事件、医疗和交易单独入账。现金不足时会先赎回基金，再启用应急借款。所有金额折合游戏人民币。</InfoLine>
    </div>
  </Modal>
}
export function Plans(){
  const {g,cmd,close}=useGame()
  const [rule,setRule]=useState<Rule>('balanced')
  const plan=planFor(g,rule),labels=actions(g)
  const options:Rule[]=age(g)<16?['balanced','study','career','artist']:['balanced','study','career','joy','artist','business','invest','burn','idle']
  return <Modal title="行动方案" icon={<SlidersHorizontal/>} footer={<>
    <button className="secondary" onClick={()=>{void cmd({type:'plan',plan:[0,0,0,0,0,0]});close()}} disabled={!!g.ending||!!g.pending}>清空计划</button>
    <button className="primary" onClick={()=>{ping('good');void cmd({type:'plan',plan});close()}} disabled={!!g.ending||!!g.pending}><Check size={17}/>应用方案</button>
  </>}>
    <div className="stack">
      <p className="lead">每天留出睡眠与生活必需时间后，你有 {hours(g)} 小时可以分配。</p>
      <div className="preset-options">{options.map(r=><button key={r} aria-pressed={rule===r} className={(rule===r?'selected ':'')+(r==='burn'||r==='idle'?'red':'')} onClick={()=>{ping();setRule(r)}}>{PRESETS[r]}</button>)}</div>
      <div className="box stack sm">{labels.map((item,i)=><div key={i} className="plan-preview" style={colorVar(actionColor[i])}>
        <span>{item}</span><i><b style={{width:100*plan[i]/hours(g)+'%'}}/></i><b className="nums">{plan[i]}h</b></div>)}</div>
      <InfoLine>{rule==='burn'||rule==='idle'?'极端方案会增加过劳或破产风险。':'应用只更改每日行动时长。你仍可以继续调整。'}</InfoLine>
    </div>
  </Modal>
}
export function Fast(){
  const {g,advance,busy,prefs,update}=useGame()
  const [auto,setAuto]=useState('manual'),[n,duration]=useState(3),[rule,select]=useState<Rule>(prefs.auto)
  const [warn,setWarn]=useState(false)
  const isAuto=auto==='auto'
  function start(){
    if(n===1200&&!warn){setWarn(true);return}
    if(isAuto)update({auto:rule})
    advance(n,isAuto?rule:undefined)
  }
  return <Modal title="时间快进" icon={<FastForward/>} footer={<button className="primary full" disabled={busy} onClick={start}><Play size={16} fill="currentColor"/>{warn?'确认托管至人生结束':n===1200?'托管至结局':(isAuto?'自动模拟 ':'推进 ')+(n<12?n+' 个月':n/12+' 年')}</button>}>
    <div className="stack">
      <Tabs label="推进方式" value={auto} items={[['manual','按现有计划'],['auto','AI 托管']]} onChange={v=>{setAuto(v);duration(v==='auto'?12:3);setWarn(false)}}/>
      {isAuto&&<div className="row space"><b>人生策略</b><select value={rule} aria-label="托管策略" onChange={e=>select(e.target.value as Rule)}>
        {Object.entries(PRESETS).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></div>}
      <div className="preset-options">{(isAuto?[12,36,60,120,240,1200]:[1,3,6,12,36,60]).map(k=><button key={k} aria-pressed={n===k} className={n===k?'selected':''} onClick={()=>{ping();duration(k);setWarn(false)}}>{k===1200?'这一生':k>=12?k/12+' 年':k+' 个月'}</button>)}</div>
      <div className="box stack sm"><div className="row"><CalendarDays size={18} color="var(--mint)"/><b>{date(g)} → {n===1200?'人生结局':date(g,Math.min(1200,g.m+n))}</b></div>
        <p>{isAuto?'AI 会逐月调整计划、处理事件及做出财务、工作和社交决策。可以在时间轴回看结果。':'日常计划会重复执行。遇到事件、关键年龄、首次透支或健康危险时暂停，交由你决定。'}</p>
      </div>
      {(warn||isAuto)&&<InfoLine>{warn?'这次将自动处理全部剩余人生。建议先保留一份手动存档。':'托管期间可能提前死亡或破产，每个市民和市场都按月独立运行。'}</InfoLine>}
      {!isAuto&&<button className="link" onClick={()=>update({speed:n})} disabled={prefs.speed===n}><Timer size={15}/>{prefs.speed===n?'当前主页默认步长':'将 '+n+' 个月设为主页默认步长'}</button>}
    </div>
  </Modal>
}
export function Patches(){
  const {g,go}=useGame()
  const w=g.world
  return <Modal title="地球服务器公告" icon={<Megaphone/>}>
    <div className="stack"><div className="box stack sm">
      <div className="row space"><div className="row"><span className="pulse"/><b>{region(g).city} · 运行中</b></div><span className="chip on">本地独立世界</span></div>
      <div className="row space small muted"><span>{POP.toLocaleString()} 位模拟市民</span><span>就业 {w.jobs.toLocaleString()} 人</span><span>月成交 {w.turnover} 笔</span></div>
      <button className="link" onClick={()=>go('market')}>年通胀 {pct(w.inflation,2)} · 查看经济市场<ChevronRight size={15}/></button>
    </div>
    {Array.from({length:Math.min(8,patchIndex(g)+1)},(_,i)=><div key={i} className="patch-row">
      <span className={'chip nums '+(i===0?'warn':'')}>v{date(g,g.m-g.m%3-i*3)}</span>
      <p>{PATCHES[(g.lastPatch+PATCHES.length-i)%PATCHES.length]}</p>
    </div>)}
    <InfoLine>公告每 3 个月更新。公告中的荒诞条款仅供娱乐，实际市场由市民行为演化。</InfoLine>
    </div>
  </Modal>
}
const SLOT_NAMES:Record<Slot,string>={auto:'自动存档',manual1:'手动存档 01',manual2:'手动存档 02',manual3:'手动存档 03',previous:'切换前'}
export function SavePanel(){
  const {request,slots,g,available,busy,notice}=useGame()
  const [confirm,ask]=useState(''),ref=useRef<HTMLInputElement>(null)
  function action(slot:Slot,type:'save'|'load'){
    if((type==='load'||slots[slot])&&confirm!==type+slot){ask(type+slot);return}
    ask('');void request({type,slot})
  }
  async function download(){
    const {json}=await request({type:'export'})
    if(!json)return
    const url=URL.createObjectURL(new Blob([json],{type:'application/json'}))
    const a=document.createElement('a')
    a.download='EarthOnline-'+g.birth.name+'-'+date(g)+'.json'
    a.href=url;a.click()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
    notice('完整存档已导出')
  }
  async function upload(file:File){
    try{await request({type:'import',data:await file.text()})}catch{notice('无法读取文件')}
  }
  return <Modal title="本地存档" icon={<Save/>} footer={<>
    <button className="secondary" onClick={()=>ref.current?.click()} disabled={busy}><Upload size={16}/>导入存档</button>
    <button className="primary" onClick={download} disabled={busy}><Download size={16}/>导出全部进度</button>
    <input ref={ref} type="file" aria-label="导入 JSON 存档" accept=".json,application/json" hidden onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f);e.target.value=''}}/>
  </>}>
    <div className="stack">
      <InfoLine>{available?'每次操作自动保存。读档、导入或新开人生时，将先备份当前进度到「切换前」。':'本机存储不可用，关闭页面前请导出存档。'}</InfoLine>
      <small className="muted">导出包括当前人生、图鉴、往世回放和三个手动档。导入时仅补齐空的手动档位，已有手动档会保留。</small>
      {SLOTS.map(slot=>{
        const info=slots[slot],manual=slot.startsWith('manual')
        return <div key={slot} className="save-row box">
          <div><div className="row"><b>{SLOT_NAMES[slot]}</b>{slot==='auto'&&<span className="chip on">当前</span>}</div>
            {info?<small>{info.name} · {info.age} 岁 · {info.time}{info.done?' · 已结算':''}<br/>{info.city} · {money(info.cash)}</small>:<small>空存档位</small>}
          </div><div className="row">
          {manual&&<button className="secondary btn-sm" onClick={()=>action(slot,'save')} disabled={busy}>{confirm==='save'+slot?'确认覆盖':'保存'}</button>}
          {info&&slot!=='auto'&&<button className="primary btn-sm" onClick={()=>action(slot,'load')} disabled={busy}>{confirm==='load'+slot?'确认读取':'读取'}</button>}</div>
        </div>
      })}
    </div>
  </Modal>
}
function Toggle({on,action,icon,label}:{on:boolean;action:()=>void;icon:ReactNode;label:string}){
  return <button className="option-row" role="switch" aria-checked={on} onClick={action}>{icon}{label}<i className={'switch '+(on?'on':'')}/></button>
}
export function SettingsPanel(){
  const {prefs,update,open}=useGame()
  return <Modal title="游戏设置" icon={<Settings/>}>
    <div className="stack">
      <div className="box settings-list">
        <Toggle on={prefs.sound} action={()=>update({sound:!prefs.sound})} icon={<Volume2/>} label="游戏音效"/>
        <Toggle on={prefs.music&&prefs.sound} action={()=>update({sound:true,music:!(prefs.music&&prefs.sound)})} icon={<Music2/>} label="背景音乐"/>
        <Toggle on={prefs.motion} action={()=>update({motion:!prefs.motion})} icon={<Sparkles/>} label="动态场景与特效"/>
        <div className="option-row"><Hourglass/>默认推进步长<select value={prefs.speed} aria-label="默认推进步长" onChange={e=>update({speed:Number(e.target.value)})}>{[1,3,6,12,36,60].map(n=><option value={n} key={n}>{n} 个月</option>)}</select></div>
      </div>
      <div className="box settings-list">{([['saves','本地存档',Save],['help','玩法指南',BookOpen],['patch','服务器公告',Megaphone],['birth','重新投胎',Dices]] as const).map(([k,name,Icon])=><button key={k} className="option-row" onClick={()=>open(k)}><Icon/>{name}<ChevronRight className="row-end"/></button>)}</div>
      <small className="muted">地球 Online · v1.0 · 本地离线模拟</small>
    </div>
  </Modal>
}
export function Help(){
  const {open,go}=useGame()
  return <Modal title="地球生存指南" icon={<BookOpen/>}>
    <div className="stack">
      <p className="lead">从一张出生卡开始，或接手已模拟至 18 岁的林远。人生没有唯一最优解。</p>
      {([
        [Hourglass,'安排每天','每回合代表一个月。用加减按钮调整每天的活动，剩余时间自动休息。点行动名字查看规则。'],
        [BadgeCheck,'读书与工作','学满学制和学分才能毕业。16 岁可兼职，18 岁能应聘。每天工作 7 小时拿全薪，超过 8 小时增加过劳风险。'],
        [UserRound,'经营关系','每月主动互动 3 次。亲密度 55 可请求在职朋友内推，60 算亲友，75 可发展伴侣。'],
        [ChartNoAxesCombined,'管理收支','市民每月投递简历、消费、买房、交易。行业波动影响收入和资产。持续透支将损伤信用并可能破产。'],
        [Trophy,'人生结算','健康耗尽、严重过劳、破产或自然衰老会结束人生。60 岁后可主动收官，也可以争取提前达成财富自由或隐藏职业结局。'],
        [History,'回放与继承','结算后永久解锁新天赋，下一次出生可携带一项。档案保留结局和人生回放。']
      ] as const).map(([Icon,name,tip])=><div className="guide" key={name}><Icon size={19}/><div><b>{name}</b><p>{tip}</p></div></div>)}
      <InfoLine>键盘空格推进，Esc 返回。所有数据保存在当前浏览器，换设备前请导出存档。</InfoLine>
      <div className="row row-fill"><button className="secondary" onClick={()=>go('growth')}>成长路线</button><button className="primary" onClick={()=>open('birth')}>出生抽卡</button></div>
    </div>
  </Modal>
}
