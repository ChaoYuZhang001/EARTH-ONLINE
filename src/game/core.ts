import { FAMILIES, MEDALS, npcName, faceOf, PERKS, type Birth, type Talent } from './content.ts'
import { createMarket, POP, REGIONS, resident } from './economy.ts'
import { age, blankBill, bonds, eduName, has, jobName, net, real, total, type Category, type Contact, type Game, type Profile, type Vec4 } from './model.ts'
import { clamp, random } from './random.ts'

export function note(g:Game,category:Category,title:string,body='',key=false) {
  g.history.push({m:g.m,category,title,body,key})
}
export function flag(g:Game,tag:string){
  if(!g.flags.includes(tag))g.flags.push(tag)
}
export function badge(g:Game,id:number) {
  if(g.badges.includes(id))return
  g.badges.push(id)
  note(g,'medal','获得「'+MEDALS[id][0]+'」',MEDALS[id][1],true)
}
export function record(g:Game) {
  const snap={m:g.m,stats:[...g.stats] as Vec4,cash:g.cash,worth:net(g),job:jobName(g),education:eduName(g),
    skills:[...g.skills] as Vec4,close:bonds(g),cpi:g.world.cpi,plan:[...g.plan] as Game['plan']}
  if(g.timeline.at(-1)?.m===g.m)g.timeline[g.timeline.length-1]=snap
  else g.timeline.push(snap)
}
export function gain(stats:Vec4,delta:Vec4){
  for(let k=0;k<4;k++)stats[k]=clamp(stats[k]+delta[k])
}
export function meet(g:Game,relation:string,bond=28,id=-1):Contact|undefined {
  if(!Number.isInteger(id)||id < -1||id>=POP||g.contacts.some(c=>c.id===id))return
  if(g.contacts.length>=28) {
    const weak=g.contacts.filter(c=>c.id!==g.partner&&c.relation!=='家人').sort((a,b)=>a.bond-b.bond)[0]
    if(!weak||weak.bond>=45)return
    g.contacts.splice(g.contacts.indexOf(weak),1)
  }
  if(id<0)do{id=Math.floor(random(g)*POP)}while(g.contacts.some(c=>c.id===id))
  let name=npcName(g.birth.seed+id, g.birth.region)
  if(relation==='家人')name=g.birth.region===0?'妈妈':'家人'
  if(name===g.birth.name||g.contacts.some(c=>c.name===name))name+='·'+(id+1)
  const friend:Contact={id,name,relation,bond:clamp(bond+(has(g,'network')?18:0)),last:-1,intro:-60,...faceOf(g.birth.seed,id),isWorking:resident(g.world,id).employed,helped:false}
  if(relation==='家人'&&g.birth.region===0)friend.gender=1
  g.contacts.push(friend)
  return friend
}
export function startLife(origin:Birth,perk:Talent|null=null,birthYear=2026):Game {
  const birth={...origin,talents:origin.talents.filter(t=>!PERKS.includes(t))}
  if(perk&&PERKS.includes(perk))birth.talents.push(perk)
  const {seed,region,family}=birth,world=createMarket(seed,region)
  const cash=Math.round(FAMILIES[family].cash*REGIONS[region].pay)+(perk==='nest'?3*world.salary:0)
  const g:Game={version:1,birth,rng:seed,world,birthYear,birthMonth:9,m:0,
    stats:[86,78+(family===2?5:0),94,50],skills:[family===3?6:0,family===1?4:0,family===4?6:0,0],
    cash,loan:0,mortgage:0,term:0,home:false,units:Array(6).fill(0),costBasis:Array(6).fill(0),
    plan:[1,1,1,1,2,2],degree:0,school:0,credits:0,semesters:0,certs:[],job:-1,level:0,tenure:0,xp:0,
    retired:false,bestLevel:0,employedMonths:0,company:null,contacts:[],partner:-1,referral:0,referredBy:-1,socialUsed:0,
    checked:false,therapy:0,treated:-1,spent:0,attempts:0,stress:0,debtStreak:0,
    earned:0,bill:blankBill(),badges:[],history:[],timeline:[],pending:null,queue:[],seen:{},flags:[],lastEvent:-1,
    ending:null,studied:0,worked:0,moodSum:0,milestones:0,lastPatch:0,weather:0}
  note(g,'birth','出生在'+REGIONS[region].city,FAMILIES[family].name+' · '+FAMILIES[family].note,true)
  badge(g,0)
  if(perk)badge(g,12)
  meet(g,'家人',82)
  record(g)
  return g
}
export function end(g:Game,id:number,reason:string,unlocked:Talent[]=[]) {
  if(g.ending)return
  const a=age(g)
  const breakdown:Vec4=[
    Math.round(a*3+Math.min(100,g.moodSum/Math.max(1,g.m))),
    Math.round(total(g.skills)*.46+g.bestLevel*30+g.degree*8),
    Math.round(clamp(Math.log10(1+Math.max(0,real(g))/1000)*58,0,260)),
    Math.round(Math.min(150,bonds(g)*18)+g.badges.length*6)]
  const score=total(breakdown)
  const preferred:Talent=id===1||id===3?'iron':id===2||id===4?'nest':id===6?'network':score>=970?'time':'reborn'
  const perk=[preferred,...PERKS].find(p=>!unlocked.includes(p))??null
  g.ending={id,score,reason,breakdown,perk}
  g.pending=null
  note(g,'time','人生结算',reason,true)
  record(g)
}
export function finish(g:Game,perks:Talent[],voluntary=false) {
  if(g.ending)return
  const a=age(g)
  let id=8
  if(a>=100)id=0
  else if(g.job>=6&&g.level===4||g.flags.includes('legend'))id=5
  else if(g.company&&g.company.level>=3)id=7
  else if(real(g)>=(voluntary?2500000:8000000))id=4
  else if(bonds(g)>=9)id=6
  else if(voluntary||g.retired&&g.employedMonths>360)id=9
  end(g,id,voluntary?'你主动结束了这段旅程，带着记忆走进下一次人生。':a>=100?'你收到了来自地球服务器的百岁贺卡。':'一个安静的清晨，你在睡梦中告别了这个世界。',perks)
}
export function archive(profile:Profile,g:Game){
  profile.badges=[...new Set([...profile.badges,...g.badges])]
  if(!g.ending)return
  const previous=profile.lives.find(l=>l.seed===g.birth.seed&&l.year===g.birthYear)
  if(previous){
    // A branch can document a different ending but cannot mint another inheritance.
    if(g.ending.perk&&!profile.perks.includes(g.ending.perk)){
      g.ending.perk=null;g.ending.replayed=true
    }
    if(!profile.endings.includes(g.ending.id))profile.endings.push(g.ending.id)
    return
  }
  const {id,score,perk}=g.ending
  if(perk&&!profile.perks.includes(perk))profile.perks.push(perk)
  if(!profile.endings.includes(id))profile.endings.push(id)
  profile.lives.unshift({name:g.birth.name,age:age(g),id,score,year:g.birthYear,seed:g.birth.seed,
    timeline:g.timeline,history:g.history,birth:g.birth,birthMonth:g.birthMonth})
}
