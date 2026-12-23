// The lab is a read-only client of the shipping engine. Re-simulate both worlds
// from identical origins and make an optional, validated save just before a turn.
import { archive } from '../../src/game/core.ts'
import { birth, ENDINGS } from '../../src/game/content.ts'
import { tradeMonth } from '../../src/game/economy.ts'
import { advance, create, PRESETS } from '../../src/game/life.ts'
import { age, bonds, emptyProfile, jobName, real, type Rule } from '../../src/game/model.ts'
import { assertGame, decode, encode } from '../../src/game/storage.ts'

interface Run {seed:number; rule:Rule; branch:Rule; from:number; month?:number; side?:'A'|'B'; query:number}
function explore(p:Run,side:'A'|'B') {
  const g=create(birth(p.seed),0)
  const w=g.world
  const snapshot=(alive:boolean)=>{
    const sector=w.sectors
    return {
      cpi:w.cpi*100, inflation:w.inflation*100, rate:w.rate*100, jobs:100*(1-w.unemployment), home:w.house,
      wage:w.wagesPaid, rent:w.rent, demand:w.homeDemand, salaryRatio:w.house/w.wagesPaid/12,
      crash:sector.reduce((n,s)=>n+s.crashes,0),
      worth:alive?real(g):null, health:alive?g.stats[2]:null, energy:alive?g.stats[0]:null, mood:alive?g.stats[1]:null,
      credit:alive?g.stats[3]:null, friends:alive?bonds(g):null, career:alive?jobName(g):'已结算',
      quote:sector.map(s=>s.quote), trades:sector.map(s=>s.traders), heads:sector.map(s=>s.employed),
      shortage:sector.map(s=>s.imbalance*100), fair:sector.map(s=>s.fair)
    }
  }
  const save=p.month!==undefined
  const samples=save?[]:[snapshot(true)]
  const limit=save?p.month!:1200
  for(let j=0;j<limit&&!g.ending;j++){
    const policy=side==='B'&&j>=p.from?p.branch:p.rule
    advance(g,1,policy)
    if(g.m!==j+1||g.pending)throw Error('模拟在第 '+(j+1)+' 个月中断')
    if(!save)samples.push(snapshot(true))
    if(g.m%120===0)self.postMessage({type:'progress',query:p.query,side,m:g.m})
  }
  assertGame(g)
  if(save){
    if(g.ending||g.m!==p.month)throw Error('该时间点已经结算，试试更早的月份。')
    const profile=emptyProfile()
    archive(profile,g)
    const text=encode(g,profile)
    const restored=decode(text).game
    if(restored.m!==g.m||restored.world.rng!==g.world.rng)throw Error('回读校验失败')
    self.postMessage({type:'save',side,m:g.m,query:p.query,text})
    return
  }
  if(!g.ending)throw Error('未达到结局')
  const final={name:g.birth.name,age:age(g),months:g.m,ending:ENDINGS[g.ending.id][0],score:g.ending.score,wealth:real(g),
    history:g.history.filter(n=>n.key||n.category==='event'||n.category==='job').map(n=>[n.m,n.title]),samples}
  // Early deaths are included at the same 30-year horizon used by stress.ts.
  while(w.m<360){tradeMonth(w);samples.push(snapshot(false))}
  self.postMessage({type:'path',side,query:p.query,data:final})
}
self.onmessage=(event:MessageEvent<Run>)=>{
  const p=event.data
  try{
    if(!Object.hasOwn(PRESETS,p.rule)||!Object.hasOwn(PRESETS,p.branch)||!Number.isInteger(p.from)||p.from<0||p.from>=1200||!Number.isInteger(p.seed)||p.seed<=0||p.seed>0xffffffff)throw Error('无效的样本参数')
    if(p.month!==undefined){
      if(!Number.isInteger(p.month)||p.month<0||p.month>1199)throw Error('月份超出范围')
      explore(p,p.side==='A'?'A':'B')
    }else{
      if(p.side!=='B')explore(p,'A')
      explore(p,'B')
    }
  }catch(e){self.postMessage({type:'error',query:p.query,message:e instanceof Error?e.message:String(e)})}
}
