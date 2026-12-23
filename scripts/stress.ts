import { createHash } from 'node:crypto'
import { assertGame } from '../src/game/storage.ts'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { existsSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { birth, ENDINGS, FAMILIES } from '../src/game/content.ts'
import { advance, create, PRESETS } from '../src/game/life.ts'
import { age, hours, net, total, type Rule } from '../src/game/model.ts'
import { HOME, POP, REGIONS, STRIDE, tradeMonth } from '../src/game/economy.ts'
import { random } from '../src/game/random.ts'

const rules=Object.keys(PRESETS) as Rule[]
const count=Number(process.argv[2]??500)
const starts=Number(process.argv[3]??0x031249fa)
const threads=Math.min(count,Number(process.env.WORKERS??Math.min(5,Math.max(1,availableParallelism()-2))))
const thresholds={cpi30:[.55,4], cpiFull:[.35,32],inflation:[-.13,.18],unemployment:[.006,.24],realHome:[.38,2.8],quoteToFair:[.08,4.2],rate:[.002,.14]}
function simulate(seed:number,id:number){
  const rule=rules[id%rules.length],b=birth(seed),g=create(b,0),w=g.world
  let minInf=1,maxInf=-1, minUn=1,maxUn=0,minRate=1,maxRate=0,maxHouse=0,minHouse=999,minStock=999,maxStock=0,cpi30=0,cpiMax=0,cpiMin=100,crashes30=0,events=0
  function check(value:unknown,label:string) {
    if(!value)throw Error('seed '+seed+', policy '+rule+', month '+w.m+': '+label)
  }
  function inspect() {
    const home=w.house/(HOME*REGIONS[b.region].land*w.wageIndex)
    minInf=Math.min(minInf,w.inflation);maxInf=Math.max(maxInf,w.inflation)
    minUn=Math.min(minUn,w.unemployment);maxUn=Math.max(maxUn,w.unemployment)
    minRate=Math.min(minRate,w.rate);maxRate=Math.max(maxRate,w.rate)
    minHouse=Math.min(minHouse,home);maxHouse=Math.max(maxHouse,home)
    cpiMax=Math.max(w.cpi,cpiMax);cpiMin=Math.min(w.cpi,cpiMin)
    check(Number.isFinite(w.rate+w.cpi+w.rent+w.housing+w.unemployment+w.inflation+home+w.savings+w.salary),'non-finite market')
    check(w.rent>0&&w.jobs>0&&w.salary>0&&w.housing>0&&w.cpi>0,'non-positive market')
    check(w.sectors.reduce((n,s)=>n+s.employed,0)===w.jobs,'jobs mismatch')
    for(const s of w.sectors) {
      const v=s.quote/s.fair
      minStock=Math.min(v,minStock);maxStock=Math.max(v,maxStock)
      check(Number.isFinite(v+s.price+s.wage+s.hiring+s.output+s.orders)&&v>0&&s.price>0&&s.employed>0&&s.output>0,'invalid sector')
    }
    if(w.m===360){cpi30=w.cpi;crashes30=w.sectors.reduce((v,b)=>v+b.crashes,0)}
    if(w.m%12===0) {
      let sum=0
      for(let i=0;i<POP*STRIDE;i++)sum+=w.agents[i]
      check(Number.isFinite(sum)&&w.agents.length===POP*STRIDE,'agent state invalid')
    }
  }
  while(!g.ending&&w.m<1200) {
    const before=g.m
    advance(g,1,rule)
    check(g.m===before+1&&!g.pending,'agent stalled on a choice')
    check(g.m===w.m,'calendar drift')
    check(Number.isFinite(net(g)+g.xp+g.stress+g.loan+g.mortgage+g.credits+g.bill.surplus)&&g.cash>=-.01&&g.loan>=-.01,'non-finite budget')
    check(g.stats.every(v=>v>=0&&v<=100)&&g.skills.every(v=>v>=0&&v<=100),'stats out of bounds')
    check(total(g.plan)<=hours(g),'schedule exceeds hours')
    if(g.lastEvent===g.m)events++
    inspect()
  }
  check(g.ending&&Number.isFinite(g.ending.score)&&g.m<=1200,'no ending')
  assertGame(g) // the exact terminal state must be usable as an in-game save
  const lifeMonths=g.m,realNetWorth=net(g)/(w.wageIndex*REGIONS[b.region].pay)
  // No survivor bias: continue independent markets to the same 30-year observation
  // date even if an extreme policy has killed the player before their 30th birthday.
  while(w.m<360){tradeMonth(w);inspect()}
  for(const [k,min,max] of [['cpi30',cpi30,cpi30],['cpiFull',cpiMin,cpiMax],['inflation',minInf,maxInf],['unemployment',minUn,maxUn],['rate',minRate,maxRate],['realHome',minHouse,maxHouse],['quoteToFair',minStock,maxStock]] as const){
    check(min>=thresholds[k][0]&&max<=thresholds[k][1],k+' outside range: '+min+' .. '+max)
  }
  return {id,seed,rule,country:REGIONS[b.region].country,family:FAMILIES[b.family].name,talents:b.talents,gene:b.gene,
    age:age(g),job:g.bestLevel,certificates:g.certs.length,education:g.degree,realNetWorth,lifeMonths,marketMonths:w.m,ending:ENDINGS[g.ending!.id][0],score:g.ending!.score,events,cpi30,minInf,maxInf,minUn,maxUn,minRate,maxRate,minHouse,maxHouse,minStock,maxStock,crashes30,cpiMin,cpiMax,crashes:w.sectors.reduce((s,b)=>s+b.crashes,0)}
}
type Result=ReturnType<typeof simulate>
if(!isMainThread){
  for(const [id,seed] of workerData as [number,number][]) {
    try{parentPort!.postMessage(simulate(seed,id))}
    catch(error){parentPort!.postMessage({id,seed,error:String(error)})}
  }
}else{
  const t=Date.now()
  const r={rng:starts},seeds:number[]=[],backgrounds=new Set<string>()
  if(!starts||count<1||count>5000||!Number.isInteger(count)||!Number.isInteger(threads)||threads<1)throw Error('invalid count, seed or worker count')
  while(seeds.length<count){
    const seed=Math.ceil(random(r)*4294967296)>>>0
    const b=birth(seed), hash=[b.region,b.family,b.gene,...b.talents.slice().sort()].join('.')
    if(!backgrounds.has(hash)){backgrounds.add(hash);seeds.push(seed)}
  }
  if(new Set(seeds).size!==count)throw Error('duplicate seeds')
  const rows:Result[]=[], errors:unknown[]=[]
  const out='reports/stress-'+count
  if(!existsSync('reports'))mkdirSync('reports')
  console.log('Starting',count,'games,',threads,'processes,',POP,'residents per world. RNG',starts)
  await Promise.all(Array.from({length:threads},(_,i)=>new Promise<void>((resolve,reject)=>{
    const work=seeds.map((s,k)=>[k,s]).filter(([id])=>id%threads===i)
    const child=new Worker(new URL(import.meta.url),{workerData:work})
    child.on('message',row=>{
      if(row.error){errors.push(row);console.error(row)}else rows.push(row)
      const n=rows.length+errors.length
      if(n%10===0||n===count){
        console.log(n+'/'+count,'elapsed',Math.round((Date.now()-t)/1000)+'s','errors',errors.length)
        writeFileSync(out+'.partial.local',JSON.stringify({rows,errors}))
      }
    })
    child.on('error',reject);child.on('exit',code=>code?reject(new Error('worker exit '+code)):resolve())
  })))
  rows.sort((a,b)=>a.id-b.id)
  const range=(k:keyof Result,k2=k)=>[Math.min(...rows.map(r=>Number(r[k]))),Math.max(...rows.map(r=>Number(r[k2])))]
  const sum=(k:keyof Result)=>rows.reduce((s,v)=>s+Number(v[k]),0)
  const histogram=(k:keyof Result)=>rows.reduce((acc,row)=>{const key=String(row[k]);acc[key]=(acc[key]||0)+1;return acc},{} as Record<string,number>)
  const engine=Object.fromEntries(readdirSync('src/game').sort().filter(k=>k.endsWith('.ts')&&!['worker.ts','score.ts'].includes(k)).map(k=>[k,createHash('sha256').update(readFileSync('src/game/'+k)).digest('hex')]))
  const report={
    engine,workers:threads,startedUTC:new Date(t).toISOString(),completedUTC:new Date().toISOString(),
    command:'node scripts/stress.ts '+count+' '+starts,seconds:(Date.now()-t)/1000,attempted:count,passed:rows.length,errors,thresholds,uniqueSeeds:new Set(seeds).size,demographicCombinations:new Set(rows.map(r=>[r.country,r.family,...r.talents.slice().sort(),r.gene].join('.'))).size,
    citySize:POP,marketMonths:sum('marketMonths'),lifeMonths:sum('lifeMonths'),agentMonths:sum('marketMonths')*POP,events:sum('events'),age:range('age'),cpi30:range('cpi30'),cpi30mean:sum('cpi30')/rows.length,
    inflation:range('minInf','maxInf'),unemployment:range('minUn','maxUn'),rate:range('minRate','maxRate'),realHome:range('minHouse','maxHouse'),quoteToFair:range('minStock','maxStock'),cpiFull:range('cpiMin','cpiMax'),crashes30:sum('crashes30'),crashes:sum('crashes'),
    earlyEndingsWith30YearsObserved:rows.filter(r=>r.lifeMonths<360&&r.marketMonths>=360).length,
    observedAt30:rows.filter(r=>r.cpi30>0&&r.marketMonths>=360).length,
    outcomesByPolicy:Object.fromEntries(rules.map(key=>{
      const selected=rows.filter(v=>v.rule===key)
      const mean=(f:(v:Result)=>number)=>Number((selected.reduce((a,v)=>a+f(v),0)/selected.length).toFixed(2))
      return [key,{games:selected.length,meanAge:mean(r=>r.age),meanScore:mean(r=>r.score),meanNet:mean(r=>r.realNetWorth),meanCertificates:mean(r=>r.certificates),meanHighestJobRank:mean(r=>r.job)}]
    })),
    countries:histogram('country'),families:histogram('family'),policies:histogram('rule'),endings:histogram('ending')
  }
  console.log(JSON.stringify(report,null,2))
  writeFileSync(out+'.json',JSON.stringify({report,rows},null,2)+'\n')
  if(rows.length!==count||errors.length)process.exitCode=1
}
