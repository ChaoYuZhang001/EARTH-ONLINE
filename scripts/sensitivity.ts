// Controlled counterfactuals, never loaded by the game. Each pair starts with the
// same residents, RNG state, industry order books and trading history. No market
// price, interest rate, employment result or stock quote is assigned by the test.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createMarket,tradeMonth,POP,REGIONS,alterCash,resident,type Market} from '../src/game/economy.ts'
import {birth} from '../src/game/content.ts'

const {rows}=JSON.parse(readFileSync('reports/stress-500.json','utf8')) as {rows:{seed:number;country:string}[]}
const seeds=REGIONS.flatMap(r=>rows.filter(x=>x.country===r.country).slice(0,4).map(x=>x.seed))
assert.equal(seeds.length,32)
const indicators=(w:Market)=>({
  goods:w.sectors[0].price,hiring:w.sectors[0].hiring,fund:w.sectors[0].quote,homes:w.house,
  policy:w.rate,cpi:w.cpi,employed:w.jobs,sectorEmployment:w.sectors[0].employed,trades:w.turnover,
  houseDemand:w.homeDemand,stockHolders:w.sectors.reduce((n,x)=>n+x.traders,0)
})
type Point=ReturnType<typeof indicators>
const scenarios:{id:string;caption:string;outcome:string;k:keyof Point;direction:1|-1;apply:(w:Market)=>void}[]=[
 {id:'orders',caption:'科技业多接相当于 50 份月薪的订单',outcome:'科技产品价格',k:'goods',direction:1,apply:w=>{w.extraOrders[0]+=50*w.salary}},
 {id:'capacity',caption:'科技业增加 50 个单位产能',outcome:'科技产品价格',k:'goods',direction:-1,apply:w=>{w.extraSupply[0]+=50}},
 {id:'bid',caption:'住房市场增加 6 份净买单',outcome:'住宅均价',k:'homes',direction:1,apply:w=>{w.houseBid+=6}},
 {id:'fund',caption:'科技基金增加 12 份净买单',outcome:'科技基金净值',k:'fund',direction:1,apply:w=>{w.stockDemand[0]+=12}},
 {id:'savings',caption:'每位市民的可用存款临时减半',outcome:'消费价格指数',k:'cpi',direction:-1,apply:w=>{
   for(let i=0;i<POP;i++)alterCash(w,i,-resident(w,i).cash*.5)
 }},
]
function delta(first:Point,second:Point){
 const metrics={} as Point
 for(const key of Object.keys(first) as (keyof Point)[]){
  const d=second[key]-first[key]
  metrics[key]=key==='hiring'||key==='policy'?100*d:['goods','fund','homes','cpi'].includes(key)?100*d/first[key]:d
  assert(Number.isFinite(metrics[key]))
 }
 return metrics
}
const paths:{seed:number;country:string;path:{month:number;changes:Record<string,Point>}[]}[]=[]
for(const seed of seeds){
 const region=birth(seed).region
 const base=createMarket(seed,region)
 for(let m=0;m<120;m++)tradeMonth(base)
 const twin=structuredClone(base)
 const branches=scenarios.map(s=>{const t=structuredClone(base);s.apply(t);return t})
 const path:{month:number;changes:Record<string,Point>}[]=[]
 for(let m=1;m<=24;m++){
  tradeMonth(base);tradeMonth(twin)
  assert.deepEqual(indicators(twin),indicators(base))
  assert.equal(twin.rng,base.rng)
  const changes:Record<string,Point>={}
  branches.forEach((world,i)=>{
    const s=scenarios[i]
    tradeMonth(world)
    changes[s.id]=delta(indicators(base),indicators(world))
    if(m===1){
     assert(s.direction*changes[s.id][s.k]>0,'Unexpected first-month response for '+s.id+', seed '+seed)
     if(s.id==='orders'){assert(changes.orders.hiring>0);assert(changes.orders.policy>0)}
     if(s.id==='capacity')assert(changes.capacity.hiring<0)
     if(s.id==='fund')assert.equal(changes.fund.goods,0)
     assert.equal(world.extraOrders[0]+world.extraSupply[0]+world.stockDemand[0]+world.houseBid,0)
    }
  })
  if([1,3,6,12,24].includes(m))path.push({month:m,changes})
 }
 assert.deepEqual(twin.agents,base.agents)
 paths.push({seed,country:REGIONS[region].country,path})
}
const average=(r:number[])=>r.reduce((a,b)=>a+b,0)/r.length
const effects=scenarios.map(({id,caption,outcome,k,direction})=>{
 const series=paths.map(x=>x.path[0].changes[id][k])
 const jobsAtSixMonths=paths.filter(x=>x.path[2].changes[id].employed!==0).length
 const turnoverAtSixMonths=paths.filter(x=>x.path[2].changes[id].trades!==0).length
 return {id,caption,outcome,expectedDirection:direction,agree:series.filter(x=>direction*x>0).length,worlds:series.length,mean:average(series),range:[Math.min(...series),Math.max(...series)],jobsAtSixMonths,turnoverAtSixMonths}
})
assert(effects.find(e=>e.id==='savings')!.jobsAtSixMonths>0)
assert(effects.find(e=>e.id==='savings')!.turnoverAtSixMonths>0)
const report={passed:true,worlds:paths.length,residentsPerWorld:POP,warmupMonths:120,followUpMonths:24,twinChecks:paths.length*24,
 interventionCount:scenarios.length*paths.length,units:{percent:['goods','homes','fund','cpi'],percentagePoints:['hiring','policy'],allOthers:'difference in counts'},effects,paths}
writeFileSync('reports/sensitivity.json',JSON.stringify(report,null,2)+'\n')
console.log('Twin checks',report.twinChecks,'paired worlds',report.interventionCount)
for(const e of effects)console.log(e.id,e.agree+'/'+e.worlds,e.mean.toFixed(4)+'%',e.jobsAtSixMonths,e.turnoverAtSixMonths)
