import { useMemo,useRef,useState } from 'react'
import { Briefcase, ChevronLeft, ChevronRight, CircleHelp, Gift, HandHeart, Heart, HeartCrack, MessageSquare, Search, UserPlus, UsersRound } from 'lucide-react'
import { npcName, faceOf } from '../game/content.ts'
import { COLORS, INDUSTRIES, POP, resident } from '../game/economy.ts'
import { age, bonds, cost, region, type Contact } from '../game/model.ts'
import { money } from '../game/random.ts'
import { useGame } from './context.ts'
import { Avatar, colorVar, Empty, InfoLine, Shell, Strip, Tabs } from './shared.tsx'
import { ping } from './audio.ts'
function NetworkMap({ordered,focus,pick}:{ordered:Contact[];focus:number;pick:(c:Contact)=>void}){
  const {g}=useGame()
  // Responsive two-ring chart. Highlight strongest ties, reveal remaining contacts in list.
  const all=ordered.slice(0,16)
  const selected=ordered.find(c=>c.id===focus)
  if(selected&&!all.includes(selected))all[all.length-1]=selected
  const links=all.map((c,i)=>{
    const inner=i<6
    const n=inner?Math.min(all.length,6):all.length-6
    const rad=(i-(inner?0:6))*2*Math.PI/n-Math.PI/2+(inner?0:.32)
    return {x:50+Math.cos(rad)*(inner?21:41),y:50+Math.sin(rad)*(inner?22:41),c,job:resident(g.world,c.id).job}
  })
  return <div className="network-map">
    <div className="ring a"></div><div className="ring b"></div>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="ties" aria-hidden="true">
      {links.map((a,i)=>links.slice(i+1).filter(b=>a.job===b.job).map(b=><line key={a.c.id+'-'+b.c.id} x1={a.x} x2={b.x} y1={a.y} y2={b.y} stroke={COLORS[b.job]} strokeOpacity={a.c.id===focus||b.c.id===focus?.48:.14} strokeWidth=".24" strokeDasharray=".8 1.1"/>))}
      {links.map(({c,x,y})=>{
        const source=links.find(a=>a.c.id===c.introducedBy)
        return source&&<line key={'introduced'+c.id} x1={x} y1={y} x2={source.x} y2={source.y} stroke="#ffd982" strokeWidth=".48" strokeOpacity=".86"/>
      })}
      {links.map(({x,y,c,job})=><line key={c.id} x1="50" y1="50" x2={x} y2={y} stroke={c.id===g.partner?'#ff8ba6':COLORS[job]} strokeOpacity={c.id===focus?1:(.17+c.bond/210)} strokeWidth={c.id===focus?.55:.19+c.bond*.002}/>)}
    </svg>
    <div className="contact-node self"><Avatar look={g.birth.look} gender={g.birth.gender} years={age(g)} size={54}/><span>我</span></div>
    {links.map(({x,y,c,job},i)=><button key={c.id} className={'contact-node '+(i<6?'inner ':'')+(focus===c.id?'is-focus':'')}
      onClick={()=>pick(c)} aria-label={'查看'+c.name} style={{left:x+'%',top:y+'%',...colorVar(COLORS[job])}}>
      <Avatar look={c.look} gender={c.gender} size={39}/>
      <span>{c.id===g.partner?'♥ ':''}{c.name}</span>
    </button>)}
  </div>
}
export function Social(){
  const {g,section,setSection,cmd,busy,open}=useGame()
  const items=useMemo(()=>g.contacts.slice().sort((a,b)=>b.bond-a.bond),[g.contacts])
  const [focus,select]=useState(items.find(c=>c.relation!=='家人')?.id??items[0]?.id??-1),[search,query]=useState(''),[pageIndex,paginate]=useState(0),[breakup,confirm]=useState(false)
  const detail=useRef<HTMLElement>(null)
  function pick(c:Contact){
    select(c.id);ping();confirm(false)
    if(window.innerWidth<=760)requestAnimationFrame(()=>detail.current?.scrollIntoView({block:'nearest',behavior:'smooth'}))
  }
  const f=items.find(c=>c.id===focus)??items[0],npc=f&&resident(g.world,f.id)
  const isPartner=f&&g.partner===f.id
  const tab=section||'network',unavailable=!!g.pending||!!g.ending||busy||g.stats[0]<6||g.socialUsed>=3
  const used=f?.last===g.m
  const directory=useMemo(()=>{
    if(tab!=='city')return []
    const known=new Set(g.contacts.map(c=>c.id))
    return Array.from({length:POP},(_,id)=>({id,name:npcName(g.birth.seed+id,g.birth.region),info:resident(g.world,id)}))
      .filter(c=>!known.has(c.id)&&(!search||[c.name,INDUSTRIES[c.info.job],String(c.id+1)].some(text=>text.includes(search.trim()))))
  },[tab,g,search])
  const act=(action:'chat'|'gift'|'refer'|'help'|'date'|'break'|'connect')=>{
    if(action==='break'&&!breakup){confirm(true);return}
    void cmd({type:'social',action,id:f.id})
  }
  return <Shell icon="chat" title="社交网络" desc={g.contacts.length+' 位联系人 · '+bonds(g)+' 位亲友 · 本月还可互动 '+(3-g.socialUsed)+' 次'}>
    <Tabs label="社交视图" value={tab} onChange={setSection} items={[['network','人脉关系图'],['contacts','联系人'],['city','同城市民']]}/>
    <div className="page-columns social-view">
      {tab==='network'?<section className="card stack map-card">
        <Strip title="我的关系网" icon={<UsersRound size={20}/>} action={()=>setSection('city')} aside="认识新朋友"/>
        <NetworkMap ordered={items} focus={focus} pick={pick}/>
        <InfoLine>连线越亮，关系越亲密。虚线表示同行，金线表示朋友介绍。图中最多展示 16 位，完整名单见联系人。</InfoLine>
      </section>:tab==='contacts'?<section className="card stack">
        <Strip title="我的联系人" icon={<UsersRound size={20}/>} aside={<span className="chip on">{items.length} / 28</span>}/>
        <div className="contact-list">{items.map(c=><button key={c.id} className={'choice-card '+(c.id===f?.id?'checked':'')} onClick={()=>pick(c)}>
          <Avatar look={c.look} gender={c.gender} size={38}/><div><b>{c.name}</b><small>{g.partner===c.id?'伴侣':c.relation} · {c.isWorking?'在职':'待业'}</small></div>
          <span className="row-end small nums">{Math.floor(c.bond)}</span><Heart size={14} color="#ff8aa6" fill={c.bond>=60?'#ff8aa6':'none'}/></button>)}</div>
      </section>:<section className="card stack">
        <Strip title={region(g).city+' · 市民名录'} icon={<UserPlus size={20}/>} aside={<span className="chip">{POP.toLocaleString()} 人</span>}/>
        <label className="search"><Search size={18}/><input aria-label="搜索市民" placeholder="查找姓名、行业或市民编号" value={search} onChange={e=>{query(e.target.value);paginate(0)}}/></label>
        <small className="muted">每个编号代表一个本地家庭。职业和储蓄随家庭成员就业、退休与接班而变化。</small>
        {age(g)<3&&<InfoLine>年满 3 岁后就能自己认识新朋友。现在可以和家人互动。</InfoLine>}
        <div className="contact-list">{directory.slice(pageIndex*10,pageIndex*10+10).map(c=><div key={c.id} className="box row">
          <Avatar {...faceOf(g.birth.seed,c.id)} size={36}/>
          <div className="person-cell"><b>{c.name}</b><small>#{c.id+1} · {INDUSTRIES[c.info.job]}{c.info.employed?'':' · 求职'}</small></div>
          <button className="secondary btn-sm row-end" disabled={unavailable||age(g)<3} onClick={async()=>{
            const res=await cmd({type:'social',action:'meet',id:c.id})
            const added=res.game.contacts.find(f=>f.id===c.id);if(added){setSection('contacts');pick(added)}
          }}>结识</button></div>)}</div>
        {!directory.length&&<Empty icon="chat">没有找到对应市民。</Empty>}
        <div className="row space"><button className="tool" disabled={!pageIndex} aria-label="上一页" onClick={()=>paginate(pageIndex-1)}><ChevronLeft/></button>
          <small className="muted">第 {pageIndex+1} / {Math.max(1,Math.ceil(directory.length/10))} 页</small>
          <button className="tool" disabled={directory.length<=10*(pageIndex+1)} onClick={()=>paginate(pageIndex+1)} aria-label="下一页"><ChevronRight/></button></div>
      </section>}
      <section className="card stack contact-detail" ref={detail}>
        <Strip icon={<Heart size={18}/>} title="关系详情" action={()=>open('help')} aside={<CircleHelp size={16}/>}/>
        {f&&npc?<><div className="row profile-head"><Avatar look={f.look} gender={f.gender} size={58}/><div><h3>{f.name}<span className="chip on">{isPartner?'伴侣':f.relation}</span></h3><p className="body-text">#{f.id+1} · {INDUSTRIES[npc.job]} · {npc.employed?'在职':'待业'}</p></div></div>
          <div className="box stack sm">
            <div className="row space"><span className="small">亲密度</span><b className="nums">{Math.floor(f.bond)} / 100</b></div>
            <div className="gauge" style={colorVar('#fa8ca7')}><i style={{width:f.bond+'%'}}/></div>
            <div className="money-line">储蓄 <b>{money(npc.cash)}</b></div>
            <div className="money-line">最常消费 <b>{INDUSTRIES[npc.interest]}</b></div>
            <div className="money-line">居住状态 <b>{npc.owns?'自有住房':'租住'}</b></div>
          </div>
          <div className="half social-actions">
            <button className="secondary" disabled={unavailable||used} onClick={()=>act('chat')}><MessageSquare size={17}/>聊聊天</button>
            <button className="secondary" disabled={unavailable||used||g.cash<Math.round(180*cost(g))} onClick={()=>act('gift')}><Gift size={17}/>送礼 {money(180*cost(g))}</button>
            {npc.employed?<button className="secondary" disabled={unavailable||used||age(g)<18||f.bond<55||g.m-f.intro<(g.certs.includes(2)?3:6)} onClick={()=>act('refer')}><Briefcase size={17}/>求内推</button>:
            <button className="secondary" disabled={unavailable||used||g.cash<Math.round(cost(g)*300)} onClick={()=>act('help')}><HandHeart size={17}/>资助 {money(300*cost(g))}</button>}
            {isPartner?<button className="danger" disabled={unavailable||used} onClick={()=>act('break')}><HeartCrack size={17}/>{breakup?'确认分手':'分手'}</button>:
            <button className="secondary" disabled={unavailable||used||g.partner>=0||f.relation==='家人'||f.bond<75||age(g)<18} onClick={()=>act('date')}><Heart size={17}/>表白</button>}
          </div>
          <button className="secondary full" disabled={unavailable||used||age(g)<6||f.bond<48} onClick={()=>act('connect')}><UsersRound size={17}/>请 TA 牵线 · 认识同行</button>
          {f.introducedBy!==undefined&&<small className="gold">{items.find(x=>x.id===f.introducedBy)?.name??'旧友'} 牵线认识 · 亲密度 45 后有机会互助求职</small>}
          <InfoLine>{used?'本月已经互动过，下个月再来吧。':g.socialUsed>=3?'本月主动互动次数已用完。':'每次互动消耗 6 精力，每人每月 1 次。6 岁后亲密度 48 可牵线（消耗 3 亲密度）。成年后 55 可求内推，75 可表白。'}</InfoLine>
          {g.referral>0&&<div className="chip on">内推有效期还剩 {g.referral} 个月</div>}
        </>:<Empty icon="chat">通过名录认识新的朋友。</Empty>}
      </section>
    </div>
  </Shell>
}
