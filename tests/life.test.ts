import test from 'node:test'
import assert from 'node:assert/strict'
import { age, bonds, businessFee, emptyProfile, fundValue, hours, net, odds, promoteAt, promotionGates, salary, schoolGate, total, type Game } from '../src/game/model.ts'
import { ENDINGS, FAMILIES, GENES, PERKS, STARTER, birth } from '../src/game/content.ts'
import { archive, finish, meet, startLife } from '../src/game/core.ts'
import { act } from '../src/game/commands.ts'
import { advance, create, decision, execute, planFor } from '../src/game/life.ts'
import { monthlyIncome, tick } from '../src/game/month.ts'
import { REGIONS, resident } from '../src/game/economy.ts'
import { assertGame, decode, encode } from '../src/game/storage.ts'
import { drawEvent } from '../src/game/events.ts'

const start=create()
const adult=()=>structuredClone(start)
const answer=(g:Game)=>{if(g.pending)act(g,{type:'choose',which:decision(g,'balanced')})}
function months(g:Game,n:number){for(let i=0;i<n&&!g.ending;i++){answer(g);tick(g)}answer(g)}
test('draw is reproducible, weighted and covers every country, family and gene',()=>{
  const cards=Array.from({length:1500},(_,i)=>birth(i+100))
  assert.deepEqual(birth(123),birth(123))
  assert.equal(new Set(cards.map(c=>c.region)).size,REGIONS.length)
  assert.equal(new Set(cards.map(c=>c.family)).size,FAMILIES.length)
  assert.equal(new Set(cards.map(c=>c.gene)).size,GENES.length)
  assert.ok(cards.every(c=>new Set(c.talents).size===c.talents.length&&c.talents.length>=2))
})
test('the playable intro is a genuine 216-month world with a childhood history',()=>{
  assert.equal(start.m,216);assert.equal(start.world.m,216);assert.equal(age(start),18)
  assert.equal(start.timeline[0].m,0);assert.ok(start.history.some(n=>n.m===72))
  assert.equal(start.school,5);assert.ok(start.contacts.length>3);assert.equal(start.pending,null)
  assert.equal(total(start.plan),10);assert.equal(start.checked,false)
  assertGame(start)
})
test('life can progress from infancy, through 6, 12, 16 and 18 years, under a legal budget',()=>{
  const g=startLife(birth(2212))
  for(const [a,h,level] of [[0,8,0],[3,10,0],[6,12,1],[12,12,2],[15,12,3],[16,12,3],[18,12,5]]){
    if(g.m<12*a)advance(g,12*a-g.m,'balanced')
    assert.equal(age(g),a);assert.equal(hours(g),h);assert.equal(g.school,level);assert.ok(total(g.plan)<=h)
  }
})
test('invalid hours, NaN, out-of-range sectors and negative trades never corrupt the wallet',()=>{
  const g=adult(),before=structuredClone(g)
  execute(g,{type:'plan',plan:[4,4,4,4,4,4]})
  execute(g,{type:'plan',plan:[0,0,-1,0,0,0]})
  execute(g,{type:'plan',plan:[0,0,NaN,0,0,0]})
  for(const amount of [-2,0,NaN,Infinity])for(const type of ['buy','sell','borrow','repay'] as const)act(g,{type,amount,sector:0})
  act(g,{type:'buy',sector:6,amount:1});act(g,{type:'apply',index:90})
  assert.deepEqual(g,before)
})
test('manual fast-forward stops at encounters and linked choices return on time',()=>{
  const g=adult()
  advance(g,12)
  assert.equal(g.m,217);assert.equal(g.pending?.id,'firstJob')
  const before=structuredClone(g)
  tick(g);act(g,{type:'clinic'});advance(g,3)
  assert.deepEqual(g,before)
  act(g,{type:'choose',which:0});assert.ok(g.queue.some(e=>e.id==='payout'))
  months(g,1);advance(g,1)
  assert.equal(g.pending?.id,'payout')
  act(g,{type:'choose',which:1});assert.ok(g.flags.includes('incubator'))
})
test('genetic status stays hidden until a clinic visit, which has a monthly cooldown',()=>{
  const g=adult()
  const cash=g.cash;act(g,{type:'clinic'})
  assert.ok(g.checked&&g.cash<cash&&g.therapy===6)
  const paid=g.cash;act(g,{type:'clinic'});assert.equal(g.cash,paid)
  months(g,6);assert.equal(g.therapy,0)
})
test('higher work hours boost current pay but produce persistent fatigue and reduce health',()=>{
  const g=adult(),b=adult()
  act(g,{type:'plan',plan:[0,12,0,0,0,0]})
  assert.ok(monthlyIncome(g).wages>monthlyIncome(b).wages)
  months(g,8);months(b,8)
  assert.ok(g.stats[2]<b.stats[2]&&g.stats[0]<b.stats[0]&&g.stress>b.stress)
})
test('event cash and skills apply once, unaffordable choices leave other options open',()=>{
  const g=adult()
  g.pending=drawEvent(g,'startup');g.cash=0
  act(g,{type:'choose',which:0});assert.ok(g.pending)
  act(g,{type:'choose',which:1});assert.equal(g.pending,null)
  g.pending=drawEvent(g,'firstJob')
  act(g,{type:'choose',which:1});const amount=g.cash
  act(g,{type:'choose',which:1});assert.equal(g.cash,amount);assert.ok(amount>0)
})
test('a university diploma needs both time and credits. Certifications cannot be repeated',()=>{
  const g=adult()
  assert.ok(schoolGate(g,6))
  act(g,{type:'cert',index:0});const cash=g.cash
  act(g,{type:'cert',index:0});assert.equal(g.cash,cash);assert.deepEqual(g.certs,[0])
  g.cash=1e6;g.credits=0;g.semesters=47;g.plan=[0,4,2,1,2,3]
  months(g,1);assert.equal(g.school,5)
  g.credits=150;months(g,1);assert.equal(g.degree,5);assert.equal(g.school,7)
  assert.equal(schoolGate(g,6),'')
})
test('referrals improve hiring and promotions obey skill and tenure gates',()=>{
  const g=adult(),f=g.contacts.find(c=>c.isWorking)!
  f.bond=71
  const before=odds(g,2)
  act(g,{type:'social',action:'refer',id:f.id})
  assert.ok(odds(g,2)>before)
  g.rng=5;act(g,{type:'apply',index:2})
  assert.equal(g.job,2);assert.equal(g.referral,0)
  const pay=salary(g);assert.ok(promotionGates(g).length)
  g.xp=promoteAt(g)+6;g.skills[1]=25;g.plan=planFor(g,'career')
  months(g,1)
  assert.equal(g.level,1);assert.ok(salary(g)>pay)
})
test('both hidden careers can be unlocked and completed using normal promotion checks',()=>{
  for(const j of [6,7]){
    const g=adult()
    g.skills.fill(96);g.stats[3]=100;g.degree=6;g.cash=1e6
    g.flags.push('channel')
    act(g,{type:'cert',index:2})
    g.contacts.forEach(c=>c.bond=90)
    g.rng=25;act(g,{type:'apply',index:j})
    assert.equal(g.job,j);assert.ok(g.badges.includes(9))
    g.plan=planFor(g,'career')
    for(let k=0;k<4;k++){g.xp=promoteAt(g)+4;months(g,1)}
    assert.equal(g.level,4);act(g,{type:'settle'});assert.equal(g.ending?.id,5)
  }
})
test('social actions change the chosen resident, are limited, and a partner shares rent',()=>{
  const g=adult(),f=g.contacts[1],c=resident(g.world,f.id).cash
  f.bond=80
  act(g,{type:'social',action:'gift',id:f.id})
  const cash=g.cash
  assert.ok(resident(g.world,f.id).cash>c)
  act(g,{type:'social',action:'gift',id:f.id});assert.equal(g.cash,cash)
  months(g,1);const before=monthlyIncome(g).housing
  act(g,{type:'social',action:'date',id:f.id})
  assert.equal(g.partner,f.id);assert.ok(monthlyIncome(g).housing<before)
  for(const contact of g.contacts.slice(2,6))act(g,{type:'social',action:'chat',id:contact.id})
  assert.equal(g.socialUsed,3);assert.ok(bonds(g)>=2)
})
test('contact capacity preserves strong bonds and prevents duplicate residents',()=>{
  const g=adult()
  const person=g.contacts[0];assert.equal(meet(g,'同行',50,person.id),undefined)
  for(let i=0;i<32;i++)meet(g,'联系人',70)
  assert.equal(g.contacts.length,28)
  assert.equal(new Set(g.contacts.map(c=>c.id)).size,28)
})
test('financial roundtrip pays entry and exit fees, and no negative holdings remain',()=>{
  const g=adult(),cash=g.cash
  act(g,{type:'buy',sector:1,amount:1000})
  assert.ok(Math.abs(fundValue(g)-998)<1e-7)
  assert.ok(g.world.stockDemand[1]>0)
  act(g,{type:'sell',sector:1,amount:50000})
  assert.equal(g.units[1],0);assert.equal(g.costBasis[1],0)
  assert.ok(Math.abs(g.cash-(cash-1000+998*.998))<1e-5)
})
test('loans never create net worth, and principal payments and mortgage amortization reconcile',()=>{
  const g=adult(),wealth=net(g)
  act(g,{type:'borrow',amount:500});assert.equal(net(g),wealth)
  act(g,{type:'repay',amount:500});assert.equal(net(g),wealth);assert.equal(g.loan,0)
  g.cash=g.world.house*2;g.stats[3]=95
  const initial=net(g)
  act(g,{type:'buyHome'});assert.equal(g.term,240);assert.equal(net(g),initial)
  const debt=g.mortgage
  months(g,1)
  assert.ok(g.mortgage<debt&&Number(g.term)===239)
  act(g,{type:'sellHome'});assert.equal(g.home,false);assert.equal(g.mortgage,0)
})
test('business funding, demand-sensitive operations, expansion and eventual liquidation',()=>{
  const g=adult();g.cash=1e7
  const before=g.cash,fee=businessFee(g)
  act(g,{type:'start',index:3})
  assert.equal(g.cash,before-fee);assert.ok(g.company)
  g.plan=[0,2,1,6,1,2];g.world.sectors[3].imbalance=-.2
  const low=monthlyIncome(g).operations
  g.world.sectors[3].imbalance=.2
  assert.ok(monthlyIncome(g).operations>low)
  g.company.reputation=70;act(g,{type:'expand'});assert.equal(g.company.level,2)
  g.plan=[0,6,1,0,2,3];months(g,8)
  assert.equal(g.company,null)
})
test('JSON export is deterministic after an unresolved event, including all residents and timers',()=>{
  const g=adult(),p=emptyProfile()
  advance(g,1)
  const s=decode(encode(g,p));assert.deepEqual(s.game,g)
  for(const v of [g,s.game]){act(v,{type:'choose',which:0});advance(v,45,'invest')}
  assert.deepEqual(g,s.game)
  assert.throws(()=>decode('{"format":"earth-online-v1"}'))
  g.world.agents[1]=-1
  assert.throws(()=>assertGame(g))
})
test('all endings are reachable with their winning or failure state, and awarded only once',()=>{
  const achieved=new Set<number>()
  for(let i=0;i<ENDINGS.length;i++){
    const g=adult()
    g.birth.seed+=i
    g.m=76*12;g.cash=120000;g.contacts=g.contacts.slice(0,3)
    if(i===0)g.m=1200
    if(i===1){g.stats[2]=1;g.plan=[0,12,0,0,0,0];g.stress=98;tick(g)}
    if(i===2){g.cash=0;g.loan=g.world.salary*10;tick(g)}
    if(i===3){g.m=99*12+2;g.stats[2]=.01;g.plan=[2,4,0,3,1,2];tick(g)}
    if(i===4)g.cash=8e7
    if(i===5){g.job=6;g.level=4}
    if(i===6)for(let j=0;j<10;j++)meet(g,'同好',85)
    if(i===7)g.company={sector:2,level:4,months:34,team:[],payroll:0,policy:0,hires:0,exits:0,reputation:75,lastProfit:10000,lossStreak:0}
    if(i===9){g.retired=true;g.employedMonths=440}
    if(!g.ending)finish(g,[])
    assert.equal(g.ending?.id,i,'ending '+i)
    const profile=emptyProfile()
    archive(profile,g);archive(profile,g)
    assert.equal(profile.lives.length,1);assert.equal(profile.perks.length,1);assert.equal(profile.endings[0],i)
    achieved.add(i)
  }
  assert.equal(achieved.size,ENDINGS.length)
})
test('successive first completions unlock five distinct persistent perks',()=>{
  const p=emptyProfile()
  for(let i=0;i<6;i++){
    const g=startLife(birth(50+i));finish(g,p.perks);archive(p,g)
  }
  assert.deepEqual(new Set(p.perks),new Set(PERKS))
  const g=startLife(STARTER,'time');assert.equal(hours(g),9);assert.ok(g.badges.includes(12))
})
test('AI policies finish on their own, including deferred choices and asset liquidation',()=>{
  for(const policy of ['balanced','idle','burn'] as const){
    const g=startLife(birth(3218))
    advance(g,1200,policy)
    assert.ok(g.ending);assert.equal(g.pending,null);assert.ok(g.m<=1200)
    if(policy==='idle')assert.equal(g.ending.id,2)
    if(policy==='burn')assert.equal(g.ending.id,1)
  }
})

test('entrepreneurs can set employment policy and keep real payroll in sync with NPCs',()=>{
  const g=adult();g.cash=1e6;g.plan=[0,4,1,5,1,1]
  act(g,{type:'start',index:2})
  act(g,{type:'policy',value:1})
  months(g,3)
  assert.equal(g.company?.policy,1)
  assert.ok(g.company?.team.length&&g.company.payroll>0)
  assert.equal(resident(g.world,g.company.team[0]).job,2)
  assertGame(g)
  const {game}=decode(encode(g,emptyProfile()))
  months(g,4);months(game,4)
  assert.deepEqual(g,game)
})
test('a friend can connect the player to a specific resident in their field',()=>{
  const g=adult(),f=g.contacts[1];f.bond=73
  const count=g.contacts.length
  act(g,{type:'social',id:f.id,action:'connect'})
  const friend=g.contacts.at(-1)!
  assert.equal(friend.introducedBy,f.id);assert.equal(g.contacts.length,count+1)
  assert.equal(resident(g.world,f.id).job,resident(g.world,friend.id).job)
  assert.equal(f.bond,70);assert.equal(g.socialUsed,1)
  act(g,{type:'social',id:f.id,action:'connect'})
  assert.equal(g.contacts.length,count+1)
  assertGame(g)
})
test('a saved branch cannot claim a second permanent trait',()=>{
  const g=adult(),copy=adult(),p=emptyProfile()
  finish(g,p.perks);archive(p,g)
  finish(copy,p.perks);archive(p,copy)
  assert.equal(p.perks.length,1);assert.equal(copy.ending?.perk,null)
  assert.ok(copy.ending?.replayed);assert.equal(p.lives.length,1)
})
test('portable backup preserves manual slots, archived lives and their random streams',()=>{
  const g=adult(),p=emptyProfile(),prior=adult()
  finish(prior,p.perks);archive(p,prior)
  advance(g,24,'business')
  const raw=encode(g,p,{manual1:{game:prior,saved:123456}})
  const out=decode(raw)
  assert.deepEqual(out.manuals.manual1?.game,prior);assert.deepEqual(out.profile,p)
  assert.equal(out.manuals.manual1?.saved,123456)
  const broken=JSON.parse(raw);broken.manuals.manual1.game.world.agents[11]=0
  assert.throws(()=>decode(JSON.stringify(broken)))
  const history=JSON.parse(raw);history.profile.lives[0].timeline=[]
  assert.throws(()=>decode(JSON.stringify(history)))
  const corrupt=JSON.parse(raw);corrupt.game.world.samples[0].stocks[2]=null
  assert.throws(()=>decode(JSON.stringify(corrupt)))
})
test('save validation rejects malformed live state and handles a full century of valid snapshots',()=>{
  const g=adult()
  for(const mess of [
    (c:Game)=>{c.world.stockDemand=[]},(c:Game)=>{c.world.agents[8]=19},
    (c:Game)=>{c.world.agents[2]=2},(c:Game)=>{c.job=10},
    (c:Game)=>{c.world.agents[3]=-9000},(c:Game)=>{c.world.samples[0].cpi=0},
    (c:Game)=>{c.history[0].title=undefined as unknown as string},
    (c:Game)=>{c.timeline=[]}
  ]){const h=adult();mess(h);assert.throws(()=>assertGame(h))}
  while(!g.ending){advance(g,24,'business');assertGame(g)}
  assert.ok(g.ending)
})
test('a deferred order uses the actual sector shortage on delivery, not the initial one',()=>{
  const g=adult()
  g.world.sectors.forEach(s=>s.imbalance=0);g.world.sectors[3].imbalance=.22
  g.pending=drawEvent(g,'rushOrder')
  act(g,{type:'choose',which:0})
  const task=g.queue.find(o=>o.id==='deliver3')!
  assert.equal(task.due,g.m+2)
  g.world.sectors[3].imbalance=-.14
  const low=drawEvent(g,task.id)!.choices[0].cash!
  g.world.sectors[3].imbalance=.2
  const high=drawEvent(g,task.id)!.choices[0].cash!
  assert.ok(high>low)
})
test('a decision about a real fund sells the shares and moves its order book exactly once',()=>{
  const g=adult();act(g,{type:'buy',sector:2,amount:800})
  const units=g.units[2],cash=g.cash,orders=g.world.stockDemand[2]
  g.pending=drawEvent(g,'fundLetter')
  act(g,{type:'choose',which:0});act(g,{type:'choose',which:0})
  assert.ok(Math.abs(g.units[2]-.5*units)<1e-8);assert.ok(g.world.stockDemand[2]<orders)
  assert.ok(g.cash>cash+395&&g.cash<cash+400)
})
test('every story card has a free route at zero cash, including all six delivery branches',async()=>{
  const {readFileSync}=await import('node:fs')
  const source=readFileSync(new URL('../src/game/events.ts',import.meta.url),'utf8')
  const ids=[...source.matchAll(/card\('([a-zA-Z]+)'/g)].map(m=>m[1]).flatMap(v=>v==='deliver'?Array.from({length:6},(_,i)=>v+i):[v])
  assert.equal(new Set(ids).size,ids.length);assert.ok(ids.length>=70)
  const g=adult()
  for(const id of ids){
    g.cash=0
    const e=g.pending=drawEvent(g,id)!
    assert.ok(e,id);assert.equal(e.id,id)
    assert.ok(e.choices.some(c=>(c.cash??0)>=0),id)
    const k=decision(g,'balanced')
    assert.ok((e.choices[k].cash??0)>=0,id)
    for(const choice of e.choices)if(choice.next)assert.ok(ids.includes(choice.next),choice.next)
    act(g,{type:'choose',which:k})
    assert.equal(g.pending,null);assert.ok(g.cash>=0)
  }
})
