import { CERTS, PATCHES, STARTER, type Birth, type Talent } from './content.ts'
import { act } from './commands.ts'
import { badge, note, record, startLife } from './core.ts'
import { tick } from './month.ts'
import { age, bonds, businessFee, certGates, cost, hiringGates, hours, patchIndex, real, schoolGate, total, type Choice, type Command, type Game, type Plan, type Rule } from './model.ts'
import { random } from './random.ts'

export const PRESETS:Record<Rule,string>={balanced:'均衡发展',study:'专注学业',career:'职场进阶',joy:'享受生活',artist:'自由创作',business:'创业经营',invest:'投资理财',burn:'极限内卷',idle:'彻底躺平'}
export function planFor(g:Game,r:Rule):Plan {
  const a=age(g)
  const plan:Plan=a<3?[1,1,1,1,2,2]:a<6?[2,1,1,2,2,2]:a<16?
    r==='study'?[6,1,1,1,1,2]:r==='artist'?[3,1,1,3,2,2]:r==='career'?[4,2,1,1,2,2]:[4,1,1,2,2,2]:
    r==='burn'&&a>=18?[0,12,0,0,0,0]:r==='idle'&&a>=18?[0,0,0,0,1,11]:
    g.retired?[1,1,2,2,3,3]:r==='study'?[6,3,1,0,1,1]:r==='joy'?[0,4,2,1,2,3]:
    r==='artist'?[1,3,1,4,2,1]:r==='business'?[1,4,1,4,1,1]:r==='career'?[1,7,1,0,1,2]:
    r==='invest'?[1,6,1,1,1,2]:a<18?[5,1,1,2,1,2]:g.job>=0?[1,6,1,0,2,2]:[3,4,1,1,1,2]
  if(hours(g)>total(plan))plan[2]++
  return plan
}
export function decision(g:Game,r:Rule):number {
  const opts=g.pending!.choices
  function value(c:Choice) {
    const cash=c.cash||0
    if(cash<0&&-cash>g.cash)return -1e6
    const [en,mo,h,cr]=c.stats??[0,0,0,0], [k,p,s,t]=c.skills??[0,0,0,0]
    const reward=(g.stats[0]<35?en*2:en*.35)+(g.stats[1]<35?mo*2:mo*.4)+(g.stats[2]<60?h*3:h*.65)+cr*.6+
      k*(r==='study'?4:1)+p*(r==='career'?4:1)+s+t*(r==='artist'?4:1)+(c.meet?4:0)+(c.bond||0)*.42+
      (c.next?3:0)+(c.flag==='channel'&&r==='artist'?25:0)+(cash/cost(g)/100)*(g.cash<g.world.salary?1.5:.34)
    return reward*(c.chance??1)+random(g)*7
  }
  const scores=opts.map(value)
  return scores.indexOf(Math.max(...scores))
}
// The same decision policy runs the optional in-game autopilot and the endurance suite.
// It can issue only normal game commands, never grants cash, health, jobs or badges.
function automate(g:Game,r:Rule,perks:Talent[]){
  const a=age(g),w=g.world
  const send=(c:Exclude<Command,{type:'advance'}>)=>act(g,c,perks)
  let plan=planFor(g,r)
  if(a>=18&&r!=='burn'&&r!=='idle'){
    const key=g.m%6===0
    if(a>=60&&!g.retired&&r!=='business'&&(r!=='career'||a>=65))send({type:'retire'})
    if(g.school===7&&g.degree===5&&r==='study'&&!schoolGate(g,6))send({type:'school',index:6})
    if(key&&g.cash>w.salary){
      for(let k=0;k<CERTS.length;k++)if(!certGates(g,k)){
        send({type:'cert',index:k});break
      }
    }
    if(!g.retired&&key) {
      const target=r==='artist'?6:r==='joy'?7:r==='study'?1:r==='career'?0:r==='invest'?4:g.birth.seed%6
      if((g.job<0||g.job!==target&&target>=6&&g.level<4)&&!hiringGates(g,target).length)send({type:'apply',index:target})
      if(g.job<0&&!g.attempts)send({type:'apply',index:2})
    }
    if(r==='business'){
      if(!g.company&&g.cash>businessFee(g)*1.5)send({type:'start',index:g.birth.seed%6})
      else if(g.company&&g.cash>businessFee(g)*(g.company.level+1)&&key)send({type:'expand'})
      if(g.company)plan=[0,4,1,5,1,1]
    }
    if(g.job>=0&&!g.retired&&r==='balanced'&&g.school!==7)plan=[3,5,1,0,1,2]
    if(r==='study'&&g.degree===6)plan=[2,6,1,0,1,2]
    if(r==='artist'&&!g.retired&&g.job===6)plan=[1,6,1,1,2,1]
    if(r==='joy'&&!g.retired&&g.job===7)plan=[1,6,1,0,2,2]
    if(r==='joy'&&!g.retired&&g.cash<w.salary)plan=[0,6,1,1,2,2]
    if(g.cash<w.salary*.43&&!g.retired&&!g.company)plan=[1,7,1,0,1,2]
    if(g.stats[0]<35||g.stats[1]<30||g.stats[2]<50||g.stress>40)plan=[0,4,2,0,2,4]
    if(g.stats[2]<56&&g.cash>cost(g)*750&&g.therapy===0)send({type:'clinic'})
    if(g.loan>0&&g.cash>w.salary)send({type:'repay',amount:g.loan})
    if(r==='invest'&&g.cash>w.salary*3&&g.m%3===0){
      const k=w.sectors.reduce((best,b,j)=>b.fair/b.quote>w.sectors[best].fair/w.sectors[best].quote?j:best,0)
      send({type:'buy',sector:k,amount:Math.round(g.cash*.09)})
      for(let j=0;j<6;j++)if(g.units[j]>0&&w.sectors[j].quote/w.sectors[j].fair>1.13)send({type:'sell',sector:j,amount:g.units[j]*w.sectors[j].quote})
    }
    if(!g.home&&a<58&&r!=='artist'&&g.cash>w.house*.36&&g.stats[3]>64)send({type:'buyHome'})
    if(g.partner<0&&key){
      const f=g.contacts.find(c=>c.bond>=76&&c.relation!=='家人')
      if(f)send({type:'social',id:f.id,action:'date'})
    }
    if(g.m%4===0&&g.stats[0]>57){
      const f=g.contacts.filter(c=>c.bond<78&&c.last!==g.m).sort((a,b)=>b.bond-a.bond)[0]
      if(f)send({type:'social',id:f.id,action:!f.isWorking&&g.cash>cost(g)*600?'help':'chat'})
    }
  }
  send({type:'plan',plan})
}
export function advance(g:Game,months:number,auto?:Rule,perks:Talent[]=[]){
  if(!Number.isInteger(months)||months<=0||months>1200)return '月份无效'
  if(g.ending)return '本次人生已结束'
  if(g.pending&&!auto)return '有待处理的事件'
  const before=g.m
  for(let i=0;i<months&&!g.ending;i++) {
    if(auto&&g.pending)act(g,{type:'choose',which:decision(g,auto)},perks)
    if(g.ending||g.pending)break
    if(auto)automate(g,auto,perks)
    tick(g,perks)
    if(g.pending){
      if(!auto)break
      act(g,{type:'choose',which:decision(g,auto)},perks)
      record(g)
    }
    if(!auto&&!g.ending&&((g.stats[2]<28&&g.m>before)||g.debtStreak===1||[36,72,144,180,192,216,720].includes(g.m)))break
  }
  record(g)
  return '已度过 '+(g.m-before)+' 个月'
}
export function execute(g:Game,c:Command,perks:Talent[]=[]){
  if(c.type==='advance')return advance(g,c.months,c.auto,perks)
  const message=act(g,c,perks)
  if(c.type!=='plan'&&!g.ending)record(g)
  return message
}
export function create(origin:Birth=STARTER,at=18,perk:Talent|null=null,perks:Talent[]=[]){
  const g=startLife(origin,perk,2026-at)
  if(at>0)advance(g,at*12,'balanced',perks)
  if(at===18){
    g.plan=[3,3,1,1,1,1]
    if(origin.seed===STARTER.seed)g.weather=9 // the introductory postcard is a clear September evening
    if(bonds(g)>=5)badge(g,3)
    if(real(g)>=1000000)badge(g,10)
    g.lastPatch=patchIndex(g)%PATCHES.length
    note(g,'birth','成年礼 · 新的起点','从今天起，时间和钱包都由你支配。',true)
    record(g)
  }
  return g
}
