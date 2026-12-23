import { clamp, random } from './random.ts'

export const POP = 3072
export const INDUSTRIES = ['智能科技', '医疗健康', '生活服务', '文化传媒', '建筑地产', '食品农业']
export const COLORS = ['#57b4ff','#ff797c','#ffbd61','#c099ff','#53ddbc','#a7d665']
export const BASIC_WAGE = 6200
export const HOME = 895000
// Selection of initial conditions only. After launch all prices clear in the same model.
export interface Region { city:string; country:string; iso:string; pay:number; land:number; cost:number; tax:number; color:string; lat:number; lng:number }
export const REGIONS: Region[] = [
  {country:'中国',city:'上海',iso:'CN',pay:1,land:1,cost:1,tax:.09,color:'#49dbaf',lat:31,lng:121},
  {country:'日本',city:'东京',iso:'JP',pay:1.55,land:1.18,cost:1.35,tax:.16,color:'#ff829c',lat:36,lng:140},
  {country:'巴西',city:'里约热内卢',iso:'BR',pay:.67,land:.44,cost:.73,tax:.08,color:'#5cdf91',lat:-23,lng:-43},
  {country:'英国',city:'伦敦',iso:'GB',pay:2.3,land:2.4,cost:1.82,tax:.21,color:'#b699ff',lat:51,lng:0},
  {country:'印度',city:'孟买',iso:'IN',pay:.52,land:.53,cost:.56,tax:.06,color:'#f6a952',lat:19,lng:73},
  {country:'美国',city:'纽约',iso:'US',pay:2.8,land:3.1,cost:2.27,tax:.22,color:'#65b3fd',lat:41,lng:-74},
  {country:'澳大利亚',city:'悉尼',iso:'AU',pay:2.14,land:1.98,cost:1.75,tax:.18,color:'#ffe283',lat:-34,lng:151},
  {country:'肯尼亚',city:'内罗毕',iso:'KE',pay:.45,land:.32,cost:.49,tax:.06,color:'#fd8f6e',lat:-1,lng:37},
]
export interface Sector {
  price:number; wage:number; employed:number; imbalance:number; quote:number; change:number
  orders:number; output:number; momentum:number; interest:number; demandShock:number
  supplyShock:number; favor:number; hiring:number; bubble:boolean; fair:number; traders:number; crashes:number
}
export interface Sample {
  m:number; cpi:number; unemployment:number; inflation:number; rate:number; house:number; salary:number
  stocks:number[]; wagesPaid:number
}
export interface Market extends Omit<Sample,'stocks'> {
  agents: Float64Array; rng:number; region:number; sectors:Sector[]; samples:Sample[]
  housing:number; builds:number; housingMomentum:number; homeDemand:number; owners:number
  wageIndex:number; jobs:number; savings:number; trend:number; rent:number; turnover:number
  stockDemand:number[]; extraOrders:number[]; extraSupply:number[]; houseBid:number
}
// Each row is one economically active resident. Keeping the hot data contiguous lets a
// decade of simulation run in a worker without allocating millions of tiny objects.
export const STRIDE=12
const FIELD_SKILL=0, JOB=1, EMPLOYED=2, CASH=3, TASTE=4, THRIFT=5, RISK=6, OWNER=7, STOCK=8, CONF=9, AGE=10, BASIS=11
export function resident(w:Market, id:number){
  const i=id*STRIDE, a=w.agents
  return { skill:a[i], job:a[i+JOB], employed:!!a[i+EMPLOYED], cash:a[i+CASH], owns:!!a[i+OWNER],
    age:Math.floor(a[i+AGE]/12), interest:a[i+TASTE], confidence:a[i+CONF], stock:a[i+STOCK] }
}
export function referResident(w:Market,id:number, sector:number) {
  const a=w.agents, i=id*STRIDE
  a[i+TASTE]=sector
  a[i+CONF]=Math.min(1,a[i+CONF]+.2)
  a[i+FIELD_SKILL]=Math.min(1.55,a[i+FIELD_SKILL]+.01)
}
export function alterCash(w:Market,id:number,delta:number) {
  w.agents[id*STRIDE+CASH]=Math.max(0,w.agents[id*STRIDE+CASH]+delta)
}
const six=()=>INDUSTRIES.map(()=>0)
function snapshot(w:Market):Sample {
  return {m:w.m,cpi:w.cpi,inflation:w.inflation,rate:w.rate,house:w.house,unemployment:w.unemployment,salary:w.salary,wagesPaid:w.wagesPaid,stocks:w.sectors.map(s=>s.quote)}
}
export function createMarket(seed:number,region:number):Market {
  const reg=REGIONS[region]
  const w:Market={agents:new Float64Array(STRIDE*POP),rng:((seed^0x7fa12433)>>>0)||11,region,sectors:[],samples:[],
    m:0,cpi:1,inflation:.02,rate:.0325,house:HOME*reg.land,rent:1510*reg.cost,salary:BASIC_WAGE*reg.pay,wagesPaid:BASIC_WAGE*reg.pay,unemployment:.05,
    housing:POP*1.045, builds:POP*.0014, homeDemand:0,housingMomentum:0,owners:0,jobs:0,savings:0,wageIndex:1,trend:0,turnover:0,
    extraOrders:six(),extraSupply:six(),stockDemand:six(),houseBid:0}
  for(let k=0;k<6;k++)w.sectors.push({price:1,wage:1,employed:0,imbalance:0,quote:100,change:0,
    orders:0,output:0,momentum:0,interest:0,demandShock:(random(w)-.5)*.14,supplyShock:0,favor:0,hiring:.26,
    bubble:false,fair:100,traders:0,crashes:0})
  const a=w.agents
  for(let i=0;i<POP*STRIDE;i+=STRIDE) {
    a[i+FIELD_SKILL]=.61+random(w)*.78
    const job=a[i+JOB]=Math.floor(random(w)*6)
    a[i+EMPLOYED]=random(w)>.05?1:0
    if(a[i+EMPLOYED]) {w.jobs++;w.sectors[job].employed++}
    a[i+CASH]=w.salary*(1+random(w)**2*29)
    a[i+TASTE]=Math.floor(random(w)*6)
    a[i+THRIFT]=random(w)
    a[i+RISK]=random(w)
    a[i+OWNER]=random(w)<.53?1:0
    w.owners+=a[i+OWNER]
    a[i+STOCK]=random(w)>.63?Math.floor(random(w)*6):-1
    a[i+CONF]=.15+random(w)*.7
    a[i+AGE]=216+Math.floor(random(w)*564)
    a[i+BASIS]=100
    w.savings+=a[i+CASH]
  }
  w.unemployment=1-w.jobs/POP
  w.samples.push(snapshot(w))
  return w
}
// The player's workshop employs real rows of the population. A part-time post
// pays a fraction of an ordinary local wage. The same value exits the player's
// budget and enters that resident's earnings in the clearing pass below.
export interface Employer {
  sector:number; level:number; team:number[]; policy:number; payroll:number; hires:number; exits:number
}
export const partTime=(policy:number)=>.48+.1*policy
export function staffingCost(w:Market,f:Employer) {
  return f.team.reduce((sum,id)=>sum+w.agents[id*STRIDE]*w.sectors[f.sector].wage*w.salary*partTime(f.policy),0)
}
function leaveJob(w:Market,id:number) {
  const i=id*STRIDE
  if(w.agents[i+EMPLOYED]){
    w.jobs--
    w.sectors[w.agents[i+JOB]].employed--
    w.agents[i+EMPLOYED]=0
    w.unemployment=1-w.jobs/POP
  }
}
export function closeBusiness(w:Market,f:Employer) {
  for(const id of f.team)leaveJob(w,id)
  f.team=[];f.payroll=0
}
export function recruit(w:Market,f:Employer,preferred:number[]=[]) {
  const a=w.agents, sector=w.sectors[f.sector]
  f.exits=0;f.hires=0
  f.team=f.team.filter(id=>{
    const i=id*STRIDE
    const turnover=.014+Math.max(0,sector.imbalance)*.12+(f.policy<0?.058:f.policy>0?-.01:0)
    if(a[i+AGE]>=779||random(w)<turnover) {
      leaveJob(w,id);f.exits++;return false
    }
    return true
  })
  function invite(id:number,friend=false){
    if(f.team.length>=f.level)return
    const i=id*STRIDE
    if(a[i+EMPLOYED]||a[i+AGE]>=779)return
    const compatible=a[i+JOB]===f.sector||a[i+TASTE]===f.sector
    const accept=clamp(.28+f.policy*.14+(compatible?.31:0)+(friend?.29:0)-a[i+THRIFT]*.11,.04,.99)
    if(!friend&&!compatible||random(w)>accept)return
    f.hires++
    a[i+EMPLOYED]=1;a[i+JOB]=f.sector
    f.team.push(id)
    w.jobs++;sector.employed++
  }
  for(const id of preferred)invite(id,true)
  if(f.team.length<f.level) {
    const start=Math.floor(random(w)*POP)
    for(let j=0;j<515&&f.team.length<f.level;j++)invite((start+j)%POP)
  }
  f.team.sort((x,y)=>x-y)
  w.unemployment=1-w.jobs/POP
  f.payroll=staffingCost(w,f)
}
export interface Shock {sector:number;loss:number}
// One synchronous clearing per calendar month. All flows are read against last month's
// prices. Workers decide before firms reprice, so array iteration order cannot reset prices.
export function tradeMonth(w:Market,firmOwner:Employer|null=null):Shock[] {
  const a=w.agents, reg=REGIONS[w.region], s=w.sectors, base=w.salary
  const demand=six(),production=six(),workers=six(),flow=six(),investors=six(),loyalty=six()
  let shared=0, wageBill=0, owners=0, jobs=0, deposits=0, buys=w.houseBid, listings=0, trades=0, wantsHome=0
  const rate=w.rate, home=w.house, realEstate=home/(HOME*reg.land*w.wageIndex)
  // Macro expectations propagate slowly through prices, rates and neighbours.
  const mood=clamp(.52+1.4*(.055-w.unemployment)-2*(rate-.03)+w.trend,0,1)
  for(let k=0;k<6;k++) {
    const b=s[k]
    // An individual buyer can substitute away from a costly category.
    loyalty[k]=clamp(1+b.demandShock+.12*b.favor-.66*(b.price/w.cpi-1),.3,1.9)
  }
  const crew=firmOwner?.team??[],fraction=partTime(firmOwner?.policy??0)
  let worker=0
  const loanPayment=home*(.0024+rate*.055)
  for(let i=0;i<a.length;i+=STRIDE) {
    let job=a[i+JOB],hired=a[i+EMPLOYED], savings=a[i+CASH], stock=a[i+STOCK]
    const chance=random(w)
    if(++a[i+AGE]>=780) {
      // Retirees leave the labour pool, a new entrant inherits part of their assets.
      a[i+AGE]=216; a[i]=.62+random(w)*.57; hired=0; savings*=.26; stock=-1
      a[i+THRIFT]=random(w); a[i+RISK]=random(w); a[i+TASTE]=Math.floor(random(w)*6)
      a[i+OWNER]=random(w)<.12?1:0
    }
    const risk=a[i+RISK], thrift=a[i+THRIFT], skill=a[i]
    const firm=s[job]
    const playerStaff=worker<crew.length&&crew[worker]*STRIDE===i
    if(playerStaff) {
      worker++
    }else if(hired) {
      if(chance<.013*(1.88-.84*skill)+Math.max(0,-firm.imbalance-.04)*.145) hired=0
      else if(chance>.97) {
        const other=Math.floor(random(w)*6)
        if(s[other].wage*s[other].hiring>firm.wage*firm.hiring*1.12) job=other
      }
    } else {
      if(chance<.4) {
        const other=Math.floor(random(w)*6)
        if(s[other].hiring>firm.hiring || random(w)<.24) job=other
      }
      if(random(w)<s[job].hiring*skill) hired=1
    }
    const wage=hired?skill*s[job].wage*base*(playerStaff?fraction:1):base*.32
    if(hired) {
      jobs++;workers[job]++;wageBill+=wage
      production[job]+=skill*(playerStaff?.5:1)
    }
    a[i+JOB]=job; a[i+EMPLOYED]=hired
    const confidence=a[i+CONF]=clamp(a[i+CONF]*.84+.16*(mood+.32*(hired-.92)+.011*(savings/base-10))+.09*(random(w)-.5),0,1)
    const own=a[i+OWNER]
    if(own) {
      // Owners under financial pressure or facing a good sale add listings.
      const sell=.004+(!hired&&savings<base*4?.14:0)+Math.max(0,realEstate-1.17)*.085
      if(random(w)<sell){listings++;a[i+OWNER]=0;savings+=home*.048}
    } else {
      const ability=(savings/home*3.7+wage/loanPayment*.56+.36*confidence+1.9*w.housingMomentum-.24*thrift)
      if(hired&&ability>1.03) {
        wantsHome++
        if(random(w)<.011*clamp(ability-.55,.15,2.2)&&savings>home*.071){
          buys++;a[i+OWNER]=1;savings-=home*.07
        }
      }
    }
    owners+=a[i+OWNER]
    const fees=own?Math.min(loanPayment*.38,wage*.48):w.rent
    const available=wage*.94-fees+savings*(rate*.55/12)
    const budget=Math.max(.17*base,available*(.85-.28*thrift+.18*confidence-1.6*rate)+savings*.015)
    const spend=Math.min(savings+wage, budget)
    savings=Math.max(0, savings+available-spend)
    // Tastes spread through contact, with occasional independent discoveries.
    if(chance<.015) {
      const neighbour=i===0?a.length-STRIDE:i-STRIDE
      a[i+TASTE]=random(w)<.45?a[neighbour+TASTE]:Math.floor(random(w)*6)
    }
    const taste=a[i+TASTE]
    demand[taste]+=spend*.4*loyalty[taste]
    shared+=spend*.6
    // Only a fraction of residents rebalance each month. Orders depend on personal
    // liquidity, risk tolerance, trend-following peers, earnings yield and rate.
    if(stock>=0) {
      const t=s[stock], valuation=t.quote/t.fair
      const riskOff=.038+Math.max(0,valuation-1.33)*(.18-.12*risk)+Math.max(0,-t.momentum)*.96
      if(savings<base*1.8||!hired||random(w)<riskOff) {
        savings+=t.quote/a[i+BASIS]*base*.6;flow[stock]--;stock=-1;trades++
      }
    } else if(savings>base*3&&hired&&random(w)<.14) {
      const other=i===0?a.length-STRIDE:i-STRIDE
      const peer=a[other+STOCK]
      const k=peer>=0&&risk>.58?peer:Math.floor(random(w)*6)
      const t=s[k]
      const score=risk*.54+confidence*.44+Math.min(.64,t.momentum*4.3)+t.imbalance*.46+
        (.4-risk*.42)*(t.fair/t.quote-1)-rate*2.6
      if(score>random(w)) {
        stock=k;flow[k]++;a[i+BASIS]=t.quote;savings-=base*.6;trades++
      }
    }
    a[i+STOCK]=stock
    if(stock>=0)investors[stock]++
    a[i+CASH]=savings; deposits+=savings
  }
  w.m++
  w.jobs=jobs;w.owners=owners;w.savings=deposits;w.unemployment=1-jobs/POP;w.turnover=trades
  const gap=(.056-w.unemployment), meanWage=wageBill/Math.max(1,jobs)
  w.wagesPaid=meanWage
  w.trend=clamp(w.trend*.946+(random(w)-.5)*.044,-.22,.22)
  // Wage bargaining around inflation expectations and labour slack.
  const bargaining=.018+.36*(w.inflation-.02)+gap*.62-(rate-.032)*.28+w.trend*.046
  w.wageIndex*=1+clamp(bargaining,-.09,.16)/12
  w.salary=BASIC_WAGE*reg.pay*w.wageIndex
  const shocks:Shock[]=[]
  let index=0
  for(let k=0;k<6;k++) {
    const b=s[k]
    b.demandShock=clamp(b.demandShock*.951+(random(w)-.5)*.072,-.41,.41)
    b.supplyShock=clamp(b.supplyShock*.938+(random(w)-.5)*.037,-.22,.22)
    b.employed=workers[k]
    const orders=(demand[k]+shared/6*loyalty[k]+w.extraOrders[k])/(base*.663*b.price/w.wageIndex)
    const capacity=production[k]*(1+b.supplyShock)+w.extraSupply[k]
    b.orders=orders; b.output=capacity
    const shortage=clamp(orders/Math.max(1,capacity)-1,-.68,1.2)
    b.imbalance=.52*b.imbalance+.48*shortage
    b.hiring=clamp(.26+b.imbalance*1.06+.32*w.trend-(rate-.032)*1.9,.05,.64)
    b.wage=clamp(b.wage*.956+.044*(1+.48*b.imbalance),.72,1.58)
    const marginal=w.wageIndex*(.55+.45*b.wage)/(1+.48*b.supplyShock)
    b.price*=1+clamp(.115*(marginal/b.price-1)+.042*b.imbalance,-.035,.045)
    index+=b.price/6
    b.traders=investors[k]
    b.interest=flow[k]+w.stockDemand[k]; b.favor=clamp(investors[k]/230-.93,-.9,1)
    const earnings=clamp(.99+b.imbalance*.86+(b.price/marginal-1)*.7,.42,1.82)
    b.fair=.79*b.fair+.21*(100*w.wageIndex*earnings/(1+4*(rate-.032)))
    const v=b.quote/b.fair
    const orderImbalance=b.interest/Math.max(166,b.traders)
    const pulse=orderImbalance*.64+.32*b.momentum+.043*(1/v-1)+.025*b.imbalance
    // Overpriced positions lose leveraged buyers when selling exceeds market depth.
    // There is no scheduled boom/crash date.
    if(v>1.24&&b.momentum>.005)b.bubble=true
    const cascade=b.bubble&&v>1.1&&(orderImbalance<-.046||v>1.72||b.momentum<-.017)
    b.change=clamp(pulse-(cascade?Math.min(.44,(v-1)*.52):0),-.50,.31)
    if(cascade) {
      b.crashes++; b.bubble=false
      shocks.push({sector:k,loss:b.change})
    }
    if(v<1.08)b.bubble=false
    b.momentum=.72*b.momentum+.28*b.change
    b.quote*=1+b.change
    w.extraOrders[k]=w.extraSupply[k]=w.stockDemand[k]=0
  }
  w.cpi=index
  const prior=w.samples[Math.max(0,w.samples.length-12)]
  w.inflation=w.cpi/prior.cpi-1+Math.max(0,12-w.m)/12*.02
  const target=.031+.78*(w.inflation-.02)+.49*gap+.009*(realEstate-1)
  w.rate=clamp(w.rate*.87+.13*target,.003,.135)
  // Housing stock wears down slowly. Building reacts with a lag to margins, financing
  // and excess inventory. Buyers with jobs and enough for a deposit move the bid.
  w.homeDemand=wantsHome
  const vacancy=w.housing/POP-1
  const margin=home/(HOME*reg.land*w.sectors[4].price)-1
  const starts=POP*clamp(.0014+.0024*margin-.012*(vacancy-.045)-.009*(rate-.032),.0003,.004)
  w.builds=.93*w.builds+.07*starts
  w.housing+=w.builds-.0014*w.housing
  const pressure=(buys-listings)/POP
  const appreciation=clamp(.002+pressure*2.15+.007*(wantsHome/POP-.29)-.10*(vacancy-.045)+
    .52*w.housingMomentum-.12*(rate-.032)-.018*(realEstate-1),-.032,.036)
  w.house*=1+appreciation;w.houseBid=0
  w.housingMomentum=w.housingMomentum*.81+.19*appreciation
  w.rent=.90*w.rent+.10*1510*reg.cost*(.52*w.cpi+.23*meanWage/(BASIC_WAGE*reg.pay)+.25*w.house/(HOME*reg.land))*clamp(1-1.8*(vacancy-.045),.72,1.3)
  w.samples.push(snapshot(w))
  if(w.samples.length>121)w.samples.shift()
  return shocks
}
