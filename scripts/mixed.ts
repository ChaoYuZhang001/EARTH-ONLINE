// Deterministic long-play regression for switches between manual plans, markets,
// social moves, side businesses and autopilot. Use only ordinary action commands.
import assert from 'node:assert/strict'
import {writeFileSync,readFileSync} from 'node:fs'
import {birth,ENDINGS,PERKS,type Talent} from '../src/game/content.ts'
import {create,advance,execute,PRESETS,planFor} from '../src/game/life.ts'
import {age,emptyProfile,net,total,hours,type Rule,type Command} from '../src/game/model.ts'
import {POP,resident} from '../src/game/economy.ts'
import {random,pick} from '../src/game/random.ts'
import {assertGame,encode,decode} from '../src/game/storage.ts'
import {archive} from '../src/game/core.ts'

const rng={rng:13862734}
const rules=(Object.keys(PRESETS) as Rule[]).filter(r=>!['burn','idle'].includes(r))
const seeds=JSON.parse(readFileSync('reports/stress-500.json','utf8')).rows.map((r:{seed:number})=>r.seed) as number[]
const profiles=8
const result:{seed:number;perk:Talent|null;months:number;ending:string;fresh:number;badges:number;friends:number}[]=[]
const actions:Record<string,number>={},events=new Set<string>(),policies=new Set<string>()
let manual=0,delegated=0,ticks=0,checks=0,restores=0
const chance=(p:number)=>random(rng)<p
const roll=(max:number)=>Math.floor(random(rng)*max)
const status=(key:string)=>actions[key]=(actions[key]??0)+1
for(let group=0;group<profiles;group++){
 const profile=emptyProfile()
 for(let round=0;round<6;round++){
  const seed=seeds[(group*6+round)*7]
  const origin=birth(seed)
  const perk=round===0?null:profile.perks[round-1]
  assert(round===0||perk)
  let g=create(origin,0,perk,profile.perks)
  let phase:Rule=pick(rng,rules)
  function send(c:Command){
    const key=c.type==='social'?c.type+'.'+c.action:c.type
    status(key)
    return execute(g,c,profile.perks)
  }
  while(!g.ending){
    const m=g.m
    assert(m<1200)
    if(m%24===0)phase=pick(rng,rules)
    policies.add(phase)
    if(m%157===0||m===216||m===720){
      // Reload via the same JSON boundary as a local file transfer.
      const packed=encode(g,emptyProfile())
      const next=decode(packed).game
      assert.equal(encode(next,emptyProfile())===packed,true)
      g=next;restores++
    }
    if(chance(.15)&&g.contacts.length){
      const target=pick(rng,g.contacts).id
      send({type:'social',id:target,action:pick(rng,['chat','date','gift','refer','help','break','connect'] as const)})
    }
    if(chance(.037))send({type:'social',id:roll(POP),action:'meet'})
    if((g.stats[2]<55&&chance(.3))||chance(.012))send({type:'clinic'})
    if(age(g)>=18){
      if(chance(.062))send({type:'apply',index:roll(8)})
      if(chance(.025))send({type:'cert',index:roll(5)})
      if(chance(.012))send({type:'school',index:4+roll(4)})
      if(chance(.008))send({type:'quit'})
      if(chance(.032)&&!g.company)send({type:'start',index:roll(6)})
      if(g.company){
        if(chance(.13))send({type:'policy',value:roll(3)-1})
        if(chance(.07))send({type:'expand'})
        if(chance(.024))send({type:'close'})
      }
      if(chance(.07))send({type:'buy',sector:roll(6),amount:Math.max(1,Math.floor(g.cash*(.01+random(rng)*.3)))})
      if(chance(.058)){
        const sector=roll(6)
        send({type:'sell',sector,amount:g.units[sector]*g.world.sectors[sector].quote*pick(rng,[1,.33,.9,.5])})
      }
      if(chance(.02))send({type:'borrow',amount:1+roll(Math.max(1000,Math.ceil(g.world.salary)))})
      if(chance(.053)&&g.loan)send({type:'repay',amount:g.loan})
      if(chance(g.home?.009:.032))send({type:g.home?'sellHome':'buyHome'})
      if(age(g)>=60&&chance(.02)&&!g.retired)send({type:'retire'})
    }
    const hand=chance(.68)
    if(hand){
      manual++
      const plan=planFor(g,phase)
      const steps=1+roll(7)
      for(let j=0;j<steps;j++){
        const from=roll(6),to=roll(7)
        if(plan[from]>0){plan[from]--;if(to<6)plan[to]++}
      }
      assert.equal(send({type:'plan',plan}),'')
      advance(g,1,undefined,profile.perks)
      if(g.pending){
        events.add(g.pending.id)
        if(chance(.03)){
          g=decode(encode(g,emptyProfile())).game;restores++
        }
        const possible=g.pending!.choices.map((o,i)=>g.cash>=-(o.cash||0)?i:-1).filter(x=>x>=0)
        assert(possible.length>0)
        send({type:'choose',which:pick(rng,possible)})
      }
    }else{
      delegated++
      advance(g,1,phase,profile.perks)
    }
    ticks++
    assert.equal(g.m,m+1)
    assert.equal(g.world.m,g.m)
    assert.equal(g.pending,null)
    assert(g.cash>=-.01&&Number.isFinite(net(g))&&total(g.plan)<=hours(g))
    assert(g.stats.every(k=>Number.isFinite(k)&&k>=0&&k<=100))
    assert.equal(new Set(g.contacts.map(f=>f.id)).size,g.contacts.length)
    if(g.company)for(const id of g.company.team){
      const r=resident(g.world,id);assert(r.employed&&r.job===g.company.sector)
    }
    if(g.m%24===0){assertGame(g);checks++}
  }
  assertGame(g)
  archive(profile,g);archive(profile,g)
  assert.equal(profile.lives.length,round+1)
  assert.equal(profile.perks.length,Math.min(round+1,PERKS.length))
  const {profile:loaded}=decode(encode(g,profile))
  assert.equal(loaded.lives.length,round+1)
  result.push({seed,perk,months:g.m,ending:ENDINGS[g.ending.id][0],fresh:profile.perks.length,badges:g.badges.length,friends:g.contacts.length})
  console.log(result.length+'/'+profiles*6,'cycles',group+1,round+1,'months',g.m,'end',ENDINGS[g.ending.id][0])
 }
}
const report={passed:true,players:profiles,completed:result.length,ticks,manual,delegated,checks,restores,actions,manualEvents:[...events].sort(),policies:[...policies],result}
writeFileSync('reports/mixed.json',JSON.stringify(report,null,2)+'\n')
console.log('Completed',result.length,'lives in',ticks,'months,',restores,'JSON transfers,',checks,'invariant checks')
