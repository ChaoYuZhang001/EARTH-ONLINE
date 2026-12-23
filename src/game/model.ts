import { CERTS, DIPLOMAS, EDUCATION, FAMILIES, JOB_SKILL, PAY, PAY_STEP, PRIMARY_MIN, TRACKS, type Birth, type Talent } from './content.ts'
import { REGIONS, type Market, type Employer } from './economy.ts'
import { clamp } from './random.ts'

export type Vec4=[number,number,number,number]
export type Plan=[number,number,number,number,number,number]
export type Rule='balanced'|'career'|'study'|'joy'|'artist'|'burn'|'idle'|'business'|'invest'
export type Category='birth'|'job'|'skill'|'bond'|'event'|'health'|'market'|'news'|'money'|'medal'|'time'
export interface Note { m:number; category:Category; title:string; body:string; key?:boolean }
export interface Contact { id:number; name:string; relation:string; bond:number; last:number; intro:number; look:number; gender:number; isWorking:boolean; helped:boolean; introducedBy?:number }
export interface Milestone { m:number; stats:Vec4; cash:number; worth:number; job:string; education:string; skills:Vec4; close:number; cpi:number; plan:Plan }
export interface Ending { id:number; score:number; perk:Talent|null; reason:string; breakdown:Vec4; replayed?:boolean }
export interface Choice {
  name:string; text:string
  stats?:Vec4; skills?:Vec4; cash?:number; bond?:number; performance?:number
  trim?:number; referral?:number; reputation?:number; meet?:string; chance?:number; fail?:string; next?:string; after?:number; flag?:string
}
export interface Encounter {
  id:string; title:string; text:string; icon:string; label:string; choices:Choice[]
}
export interface Bill {
  wages:number; support:number; pensions:number; dividends:number; side:number; operations:number
  living:number; housing:number; tuition:number; taxes:number; interest:number; principal:number; surplus:number
}
export interface Business extends Employer { reputation:number; months:number; lossStreak:number; lastProfit:number }
export interface Game {
  version:1; birth:Birth; rng:number; world:Market; birthYear:number; birthMonth:number; m:number
  stats:Vec4; skills:Vec4; cash:number; loan:number; mortgage:number; term:number; home:boolean; units:number[]; costBasis:number[]
  plan:Plan; degree:number; school:number; credits:number; semesters:number; certs:number[]
  job:number; level:number; tenure:number; xp:number; retired:boolean; bestLevel:number; employedMonths:number
  company:Business|null; contacts:Contact[]; partner:number; referral:number; referredBy:number; socialUsed:number
  checked:boolean; therapy:number; treated:number; spent:number; attempts:number; stress:number; debtStreak:number
  earned:number; bill:Bill; badges:number[]; history:Note[]; timeline:Milestone[]
  pending:Encounter|null; queue:{due:number;id:string}[]; seen:Record<string,number>; flags:string[]; lastEvent:number
  ending:Ending|null; studied:number; worked:number; moodSum:number; milestones:number; lastPatch:number; weather:number
}
export interface RecordLife {name:string; age:number; id:number; score:number; year:number; seed:number; timeline:Milestone[]; history:Note[]; birth:Birth; birthMonth:number}
export interface Profile { lives:RecordLife[]; perks:Talent[]; badges:number[]; endings:number[] }
export const emptyProfile=():Profile=>({lives:[],perks:[],badges:[],endings:[]})
export const blankBill=():Bill=>({wages:0,support:0,pensions:0,dividends:0,side:0,operations:0,living:0,housing:0,tuition:0,taxes:0,interest:0,principal:0,surplus:0})
export const age=(g:Game)=>Math.floor(g.m/12)
export const year=(g:Game,m=g.m)=>g.birthYear+Math.floor((g.birthMonth-1+m)/12)
export const month=(g:Game,m=g.m)=>(g.birthMonth-1+m)%12+1
export const date=(g:Game,m=g.m)=>year(g,m)+'.'+String(month(g,m)).padStart(2,'0')
export const has=(g:Game,t:Talent)=>g.birth.talents.includes(t)
export const region=(g:Game)=>REGIONS[g.birth.region]
export const cost=(g:Game)=>g.world.cpi*region(g).cost
export const hours=(g:Game)=>(age(g)<3?8:age(g)<6?10:12)+(has(g,'time')?1:0)
export const total=(s:number[])=>s.reduce((a,b)=>a+b,0)
export const bonds=(g:Game,min=60)=>g.contacts.filter(c=>c.bond>=min).length
export const fundValue=(g:Game)=>g.units.reduce((v,units,k)=>v+units*g.world.sectors[k].quote,0)
export const net=(g:Game)=>g.cash+fundValue(g)-g.loan-g.mortgage+(g.home?g.world.house:0)
export const real=(g:Game)=>net(g)/(g.world.wageIndex*region(g).pay)
export const jobName=(g:Game)=>g.retired?'退休':g.job>=0?TRACKS[g.job][g.level]:g.company?'创业者':g.school===5?'大学生':g.school===6?'研究生':g.school===4?'职校生':age(g)<3?'婴儿':age(g)<6?'幼儿':age(g)<12?'小学生':age(g)<15?'初中生':age(g)<18?'高中生':g.plan[1]>0?'自由职业':'待业中'
export const eduName=(g:Game)=>g.school<7?EDUCATION[g.school]+(g.school>0?'在读':''):DIPLOMAS[g.degree]+'学历'
export const actions=(g:Game)=>age(g)<3?['认知启蒙','探索爬行','咿呀学语','听听音乐','亲子互动','补充睡眠']:
  age(g)<6?['阅读启蒙','积木搭建','户外活动','涂鸦画画','结交玩伴','午睡休息']:
  age(g)<16?['课堂学习','帮忙家务','体育锻炼','兴趣创作','结交朋友','休闲娱乐']:
  ['学习进修',g.retired?'返聘兼职':g.job<0?'兼职打工':g.plan[1]>8?'内卷加班':'职场工作','运动健身',g.company?'经营公司':'副业创作',g.job>=0?'摸鱼社交':'社交人脉','休闲娱乐']
export const ACTION_INFO=[
  '积累学识与学分。达成学分后可以毕业，学识影响升学与应聘。',
  '锻炼实务技能。16 岁起获得收入，正式岗位需保持工时，超时可获得加班费和绩效。',
  '适量锻炼恢复健康和情绪，过量会消耗精力。',
  '积累创意。16 岁起可以接单，创业后用于经营并影响公司盈亏。',
  '提升魅力、亲密度和结识新人的机会。过度摸鱼会降低绩效。',
  '恢复精力和情绪。成年后产生少量娱乐支出。未分配的时间用于免费休息。'
]
export const sectorOf=(job:number)=>job===6?3:job===7?2:job
export const salary=(g:Game,job=g.job,lvl=g.level)=>{
  if(job<0)return 0
  const s=g.world.sectors[sectorOf(job)]
  const premium=((job===0||job===1)&&g.certs.includes(1)?1.18:1)*((job===3||job===6)&&g.certs.includes(3)?1.2:1)
  return Math.round(g.world.salary*s.wage*PAY[job]*PAY_STEP[lvl]*premium*(1+.04*Math.max(0,g.degree-3))*(job===6&&has(g,'beauty')?1.28:1))
}
export const promoteAt=(g:Game)=>[70,175,340,570,0][g.level]
export const promotionGates=(g:Game)=>{
  const prereq:string[]=[]
  if(g.job<0||g.level>=4)return prereq
  if(g.xp<promoteAt(g))prereq.push('绩效 '+promoteAt(g))
  if(g.skills[1]<[19,35,51,72][g.level])prereq.push('实务 '+[19,35,51,72][g.level])
  if(g.level>=1&&g.degree<4&&!g.certs.includes(0)&&!g.certs.includes(4))prereq.push('专科或职业资格证')
  if(g.level>=2&&g.degree<5&&!g.certs.includes(4))prereq.push('本科或经营管理师')
  if(g.level>=2&&bonds(g)<g.level)prereq.push(g.level+' 位亲友')
  if(g.stats[3]<45+g.level*8)prereq.push('信用 '+(45+g.level*8))
  return prereq
}
export const hiringGates=(g:Game,j:number)=>{
  const prereq:string[]=[]
  if(age(g)<18)prereq.push('年满 18 岁')
  if(g.retired)prereq.push('已退休')
  if(g.job===j)prereq.push('当前岗位')
  if(g.skills[JOB_SKILL[j]]<PRIMARY_MIN[j])prereq.push(['学识','实务','魅力','创意'][JOB_SKILL[j]]+' '+PRIMARY_MIN[j])
  if(j===6&&(!g.flags.includes('channel')&&g.skills[2]<50))prereq.push('开通频道或魅力 50')
  if(j===7&&(!g.certs.includes(2)||bonds(g)<4))prereq.push('公共演讲证与 4 位亲友')
  if(g.attempts>0)prereq.push('下月可投递')
  return prereq
}
export const odds=(g:Game,j:number)=>{
  const s=g.world.sectors[sectorOf(j)]
  return clamp(.48+(g.skills[JOB_SKILL[j]]-PRIMARY_MIN[j])*.005+(g.degree-3)*.06+g.stats[3]*.001+
    (s.hiring-.22)*1.15+(has(g,'lucky')?.12:0)+(g.certs.includes(0)?.08:0)+(g.referral>0?.34:0),.16,.995)
}
export const certGates=(g:Game,k:number)=>{
  const c=CERTS[k]
  if(g.certs.includes(k))return '已获得'
  if(age(g)<c.age)return '年满 '+c.age+' 岁'
  if(g.skills[c.skill]<c.min)return ['学识','实务','魅力','创意'][c.skill]+' ≥ '+c.min
  if(g.cash<Math.round(c.price*cost(g)))return '现金不足'
  if(g.stats[0]<10)return '精力不足'
  return ''
}
export const SCHOOL_TIME=[0,72,36,36,24,48,24,0]
export const SCHOOL_CREDITS=[0,60,40,45,65,140,110,0]
export const SCHOOL_FEES=[0,0,0,0,168,326,540,0]
export const schoolGate=(g:Game,i:number)=>{
  if(age(g)<18)return '年满 18 岁'
  if(g.school===i)return '当前路线'
  if(i===7)return ''
  if(g.degree>=i)return '已获相应学历'
  if(i===6&&g.degree<5)return '需要本科学历'
  if(i===5&&g.skills[0]<24)return '学识 ≥ 24'
  if(i===6&&g.skills[0]<54)return '学识 ≥ 54'
  return ''
}
export const businessFee=(g:Game)=>Math.round(g.world.salary*2.5*(g.birth.family===4?.85:1)*(g.certs.includes(4)?.75:1))
export const loanLimit=(g:Game)=>Math.floor(Math.max(0,g.world.salary*(.5+g.stats[3]*.046)-g.loan))
export const debtRate=(g:Game)=>g.world.rate+.025+(100-g.stats[3])*.0009
export const mcRate=(g:Game)=>(g.world.rate+.012)/12
export const payment=(g:Game,b=g.mortgage,n=g.term)=>n>0?b*mcRate(g)/(1-(1+mcRate(g))**-n):0
export const allowance=(g:Game)=>{
  const a=age(g),f=FAMILIES[g.birth.family]
  return a<6?0:a<16?(a-4)*f.support*6*cost(g):a<18?f.support*290*cost(g):a<23?f.support*g.world.salary*(g.school<7?1:.43):0
}
export const patchIndex=(g:Game)=>Math.floor(g.world.m/3)
export type Command=
  |{type:'plan';plan:Plan}
  |{type:'advance';months:number;auto?:Rule}
  |{type:'choose';which:number}
  |{type:'apply'|'cert'|'school'|'start';index:number}
  |{type:'policy';value:number}
  |{type:'retire'|'quit'|'expand'|'close'|'buyHome'|'sellHome'|'clinic'|'settle'}
  |{type:'buy'|'sell';sector:number;amount:number}
  |{type:'borrow'|'repay';amount:number}
  |{type:'social';id:number;action:'chat'|'gift'|'date'|'refer'|'help'|'meet'|'break'|'connect'}
