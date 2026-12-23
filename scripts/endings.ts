// Ten examples with actual legal actions, no threshold fixtures and no state edits.
// Most are replays of a seed from the long-run sample. Two further play styles
// intentionally avoid autopilot's clinic, promotion and retirement decisions.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {birth,ENDINGS} from '../src/game/content.ts'
import {advance,create,decision,execute,PRESETS} from '../src/game/life.ts'
import {assertGame} from '../src/game/storage.ts'
import {age,type Plan,type Rule,real,bonds} from '../src/game/model.ts'
const sample=JSON.parse(readFileSync('reports/stress-500.json','utf8')).rows as {seed:number;rule:Rule;ending:string;lifeMonths:number;score:number;family:string}[]
function walk(seed:number,style:Rule|'sports'|'quiet'){
  const g=create(birth(seed),0)
  let turns=0
  const route=style==='sports'?'超量锻炼':style==='quiet'?'普通兼职':PRESETS[style]
  const plans={sports:[0,3,8,0,0,1] as Plan,quiet:[0,6,2,0,1,3] as Plan}
  while(!g.ending&&turns<1200){
    const before=g.m
    if(style==='sports'||style==='quiet'){
      if(age(g)<18)advance(g,1,'balanced')
      else{
        const feedback=execute(g,{type:'plan',plan:plans[style]})
        assert.equal(feedback,'')
        advance(g,1)
        if(g.pending)execute(g,{type:'choose',which:decision(g,'balanced')})
      }
    }else advance(g,1,style)
    turns++
    assert.equal(g.m,before+1)
    assert.equal(g.pending,null)
  }
  assertGame(g)
  assert.ok(g.ending)
  return {id:g.ending.id,title:ENDINGS[g.ending.id][0],reason:g.ending.reason,seed,style,route,
    adultSchedule:style==='sports'||style==='quiet'?plans[style]:'auto',
    bornIn:g.birthYear,months:g.m,age:age(g),credits:g.degree,score:g.ending.score,bonds:bonds(g),badges:g.badges.length,
    health:+g.stats[2].toFixed(1),realNet:Math.round(real(g)),debt:Math.round(g.loan),company:g.company?.level||0}
}
const outcomes=[]
for(let id=0;id<ENDINGS.length;id++){
  const hit=sample.find(r=>r.ending===ENDINGS[id][0])
  if(hit){
    const r=walk(hit.seed,hit.rule)
    assert.equal(r.id,id);assert.equal(r.months,hit.lifeMonths);assert.equal(r.score,hit.score)
    outcomes.push({...r,fromStress:true})
  }else{
    const route=id===3?'sports':'quiet'
    for(const source of sample.filter(s=>route!=='sports'||s.family==='富裕家庭').slice(0,40)){
      const result=walk(source.seed,route)
      if(result.id===id){outcomes.push({...result,fromStress:false});break}
    }
  }
  console.log('Outcome',id,outcomes[id]?.title,outcomes[id]?.age,outcomes[id]?.route)
  assert.equal(outcomes[id]?.id,id)
}
assert.equal(new Set(outcomes.map(r=>r.id)).size,ENDINGS.length)
writeFileSync('reports/endings.json',JSON.stringify({method:'Replay from birth using only plan, advance and choose commands',outcomes},null,2)+'\n')
