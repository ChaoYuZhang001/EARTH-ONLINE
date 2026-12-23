import test from 'node:test'
import assert from 'node:assert/strict'
import { createMarket, POP, REGIONS, resident, STRIDE, tradeMonth } from '../src/game/economy.ts'

test('each world contains a full, heterogeneous, seed-reproducible workforce',()=>{
  const w=createMarket(222,0)
  assert.deepEqual(w,createMarket(222,0))
  assert.equal(w.agents.length,POP*STRIDE)
  assert.notDeepEqual(resident(w,3),resident(w,6))
  assert.notDeepEqual(w.agents,createMarket(333,0).agents)
  assert.equal(w.jobs,w.sectors.reduce((n,b)=>n+b.employed,0))
})
test('consumption and capacity change clearing prices and hiring in opposite directions',()=>{
  const normal=createMarket(209,0),order=structuredClone(normal),extra=structuredClone(normal)
  order.extraOrders[3]+=normal.salary*50
  extra.extraSupply[3]+=50
  tradeMonth(order);tradeMonth(normal);tradeMonth(extra)
  for(const k of ['price','hiring','quote'] as const) {
    assert.ok(order.sectors[3][k]>normal.sectors[3][k],k+' must respond to demand')
    assert.ok(extra.sectors[3][k]<normal.sectors[3][k],k+' must respond to supply')
  }
  assert.ok(order.cpi>normal.cpi&&order.rate>normal.rate)
  assert.equal(order.extraOrders[3],0)
})
test('a liquidity change in the population affects prices, housing and turnover even with identical seeds',()=>{
  const a=createMarket(9617,0),b=structuredClone(a)
  for(let i=0;i<b.agents.length;i+=STRIDE)b.agents[i+3]*=.05
  for(let m=0;m<12;m++){tradeMonth(a);tradeMonth(b)}
  assert.notEqual(a.house,b.house);assert.notEqual(a.jobs,b.jobs)
  assert.notEqual(a.cpi,b.cpi);assert.notEqual(a.turnover,b.turnover)
})
test('house bids and stock orders move their own market with the same pre-trade state',()=>{
  const s=createMarket(1977,1),b=structuredClone(s)
  b.houseBid=3;b.stockDemand[1]=4
  tradeMonth(s);tradeMonth(b)
  assert.ok(b.house>s.house);assert.ok(b.sectors[1].quote>s.sectors[1].quote)
  assert.equal(b.sectors[0].quote,s.sectors[0].quote)
  assert.equal(b.stockDemand[1],0)
})
test('bubble requires overvaluation and a selling cascade, not the calendar',()=>{
  const s=createMarket(120,4),b=structuredClone(s)
  b.sectors[2].quote=170;b.sectors[2].bubble=true
  b.stockDemand[2]=-40
  const shock=tradeMonth(b)
  assert.equal(shock[0]?.sector,2);assert.ok(shock[0]?.loss<-.2)
  assert.equal(b.sectors[2].crashes,1)
  assert.deepEqual(tradeMonth(s),[])
})
test('each regional market has positive real production and 12-month inflation measured from the same base',()=>{
  for(const [i] of REGIONS.entries()){
    const w=createMarket(90+i,i)
    for(let k=0;k<26;k++)tradeMonth(w)
    assert.equal(w.samples.length,27)
    assert.equal(w.inflation,w.cpi/w.samples.at(-13)!.cpi-1)
    assert.ok(w.unemployment>.005&&w.unemployment<.20)
    assert.ok(w.sectors.every(b=>b.output>0&&b.orders>0&&b.traders>0&&b.employed>0))
  }
})

test('a player workshop hires from the same workforce, pays a wage bill and releases its crew',async()=>{
  const {recruit,closeBusiness,staffingCost}=await import('../src/game/economy.ts')
  const w=createMarket(321,0)
  const initial=w.jobs
  const f={sector:1,level:3,policy:1,payroll:0,team:[] as number[],hires:0,exits:0}
  recruit(w,f)
  assert.ok(f.team.length>0&&f.team.length<=3&&f.hires===f.team.length)
  assert.equal(w.jobs,initial+f.hires)
  assert.ok(f.team.every(id=>resident(w,id).employed&&resident(w,id).job===1))
  const low=staffingCost(w,{...f,policy:-1})
  assert.ok(f.payroll>low&&low>0)
  tradeMonth(w,f)
  const employed=w.jobs,ids=f.team.slice()
  closeBusiness(w,f)
  assert.equal(w.jobs,employed-ids.length)
  assert.ok(ids.every(id=>!resident(w,id).employed))
  assert.equal(w.jobs,w.sectors.reduce((n,b)=>n+b.employed,0))
})
