import { age, blankBill, date, emptyProfile, hours, total, type Game, type Profile } from './model.ts'
import { POP, STRIDE, REGIONS } from './economy.ts'
import { GENES, MEDALS, PERKS, TALENTS, type Birth, type Talent } from './content.ts'
export type Slot='auto'|'manual1'|'manual2'|'manual3'|'previous'
export const SLOTS:Slot[]=['auto','manual1','manual2','manual3','previous']
export interface Save { game:Game; saved:number }
export interface SlotInfo {name:string; age:number; time:string; city:string; saved:number; cash:number; done:boolean }
export type Slots=Partial<Record<Slot,SlotInfo>>
export type RequestMessage={type:'boot'}|{type:'export'}|{type:'new';origin:Birth;at:number;perk:Talent|null}|{type:'load'|'save';slot:Slot}|{type:'import';data:string}|{type:'do';cmd:import('./model.ts').Command}
export interface Snapshot {game:Game;slots:Slots;profile:Profile;toast:string;changed:boolean;available:boolean;error?:string;json?:string}
export function describe(s:Save):SlotInfo {
  const g=s.game
  return {name:g.birth.name,age:age(g),time:date(g),city:REGIONS[g.birth.region].city,cash:g.cash,saved:s.saved,done:!!g.ending}
}
const num=(x:number)=>Number.isFinite(x)&&Math.abs(x)<Number.MAX_SAFE_INTEGER
const int=(v:number,lo:number,hi:number)=>Number.isInteger(v)&&v>=lo&&v<=hi
const vector=(v:unknown,n:number,hi=Number.MAX_SAFE_INTEGER,lo=0)=>Array.isArray(v)&&v.length===n&&v.every(x=>num(x)&&x>=lo&&x<=hi)
const text=(x:unknown)=>typeof x==='string'
function validBirth(b:Birth){
  return !!b&&int(b.seed,1,4294967295)&&int(b.region,0,REGIONS.length-1)&&int(b.family,0,5)&&int(b.gene,0,GENES.length-1)&&text(b.name)&&
    b.name.length>0&&b.name.length<=32&&Array.isArray(b.talents)&&b.talents.length<=4&&b.talents.every(t=>Object.hasOwn(TALENTS,t))&&int(b.look,0,47)&&int(b.gender,0,1)
}
function validHistory(s:Pick<Game,'history'|'timeline'>){
  const cats=['birth','job','skill','bond','event','health','market','news','money','medal','time']
  return Array.isArray(s.history)&&s.history.every(e=>int(e.m,0,1200)&&text(e.title)&&text(e.body)&&cats.includes(e.category))&&
    Array.isArray(s.timeline)&&s.timeline.length>=1&&s.timeline.length<=1201&&s.timeline.every((k,i)=>int(k.m,0,1200)&&(!i||k.m>s.timeline[i-1].m)&&
      vector(k.stats,4,100)&&vector(k.skills,4,100)&&vector(k.plan,6,13)&&[k.cash,k.worth,k.cpi,k.close].every(num)&&text(k.job)&&text(k.education))
}
function assertProfile(p:Profile){
  if(!p||!Array.isArray(p.perks)||!Array.isArray(p.badges)||!Array.isArray(p.endings)||!Array.isArray(p.lives)||p.perks.some(k=>!PERKS.includes(k))||
    p.badges.some(k=>!int(k,0,MEDALS.length-1))||p.endings.some(k=>!int(k,0,9))||
    p.lives.some(l=>!validBirth(l.birth)||!validHistory(l)||!text(l.name)||!int(l.id,0,9)||!num(l.score)||!int(l.age,0,100)||!num(l.year)||!int(l.birthMonth,1,12)))throw Error('人生档案格式错误')
}
// Upgrade early local saves at the boundary, before validation and before any UI reads.
function upgrade(g:Game){
  if(g.company&&!Array.isArray(g.company.team))Object.assign(g.company,{team:[],policy:0,payroll:0,hires:0,exits:0})
  const w=g.world
  if(w&&w.wagesPaid===undefined)w.wagesPaid=w.salary
  if(Array.isArray(w?.samples))for(const s of w.samples)if(s.wagesPaid===undefined)s.wagesPaid=s.salary
  return g
}
export function assertGame(g:Game):void{
  const w=g?.world,b=g?.birth,e=g?.pending
  const fail=()=>{throw Error('存档格式无效或版本不兼容')}
  if(!validBirth(b)||!w||g.version!==1||!int(g.rng,1,4294967295)||!int(g.birthYear,1,9999)||
    !int(g.m,0,1200)||g.m!==w.m||w.region!==b.region||!int(w.rng,1,4294967295)||!vector(g.stats,4,100)||!vector(g.skills,4,100)||!vector(g.plan,6,13)||
    !g.plan.every(Number.isInteger)||total(g.plan)>hours(g)||!vector(g.units,6)||!vector(g.costBasis,6)||
    ![g.cash,g.loan,g.mortgage,g.stress,g.xp,g.credits,g.term,g.semesters,g.tenure,g.bestLevel,g.employedMonths,g.referral,g.socialUsed,g.therapy,g.attempts,
      g.earned,g.spent,g.studied,g.worked,g.moodSum,g.debtStreak,g.lastEvent,g.treated,g.weather].every(num)||Math.min(g.cash,g.loan,g.mortgage)<0||
    !int(g.job,-1,7)||!int(g.level,0,4)||!int(g.school,0,7)||!int(g.degree,0,6)||!int(g.lastPatch,0,17)||!int(g.birthMonth,1,12)||
    !Array.isArray(g.contacts)||g.contacts.length>28||new Set(g.contacts.map(f=>f.id)).size!==g.contacts.length||
    g.contacts.some(c=>!int(c.id,0,POP-1)||!num(c.bond)||!text(c.name)||!text(c.relation)||!int(c.look,0,47)||!int(c.gender,0,1)||!num(c.last)||!num(c.intro))||
    !validHistory(g)||!Array.isArray(g.certs)||!g.certs.every(i=>int(i,0,4))||!Array.isArray(g.queue)||!g.queue.every(c=>text(c.id)&&int(c.due,0,1300))||
    !Array.isArray(g.flags)||!g.flags.every(text)||!Array.isArray(g.badges)||!g.badges.every(i=>int(i,0,MEDALS.length-1))||
    !g.bill||!Object.keys(blankBill()).every(k=>num(g.bill[k as keyof Game['bill']]))||!g.seen||typeof g.seen!=='object')fail()
  if(!Array.isArray(w.sectors)||w.sectors.length!==6||w.sectors.some(t=>![t.quote,t.price,t.fair,t.hiring,t.momentum,t.wage,t.supplyShock,t.demandShock,
      t.favor,t.change,t.orders,t.output,t.employed,t.imbalance,t.interest,t.traders,t.crashes].every(num)||Math.min(t.quote,t.price,t.fair,t.wage)<=0)||
    !Array.isArray(w.samples)||!w.samples.length||w.samples.length>121||w.samples.at(-1)?.m!==g.m||
    w.samples.some(s=>!vector(s.stocks,6)||![s.cpi,s.wagesPaid,s.rate,s.inflation,s.unemployment,s.m,s.house,s.salary].every(num)||s.cpi<=0)||
    ![w.salary,w.wagesPaid,w.rate,w.house,w.cpi,w.rent,w.inflation,w.housing,w.builds,w.housingMomentum,w.homeDemand,w.owners,w.wageIndex,w.savings,
      w.trend,w.turnover,w.houseBid,w.unemployment].every(num)||Math.min(w.cpi,w.salary,w.wageIndex,w.house,w.housing)<=0||!int(w.jobs,0,POP)||
    !vector(w.stockDemand,6,1e9,-1e9)||!vector(w.extraOrders,6)||!vector(w.extraSupply,6)||
    !(w.agents instanceof Float64Array)||w.agents.length!==POP*STRIDE)fail()
  let jobs=0
  const workers=Array(6).fill(0),a=w.agents
  for(let i=0;i<a.length;i+=STRIDE){
    if(!num(a[i])||a[i]<=0||!int(a[i+1],0,5)||!int(a[i+2],0,1)||!num(a[i+3])||a[i+3]<0||!int(a[i+4],0,5)||
       !num(a[i+5])||!num(a[i+6])||!int(a[i+7],0,1)||!int(a[i+8],-1,5)||!num(a[i+9])||!int(a[i+10],216,779)||!num(a[i+11])||a[i+11]<=0)fail()
    if(a[i+2]){jobs++;workers[a[i+1]]++}
  }
  if(jobs!==w.jobs||w.sectors.some((s,k)=>s.employed!==workers[k]))fail()
  const co=g.company
  if(co&&(!int(co.sector,0,5)||!int(co.level,1,5)||!int(co.policy,-1,1)||!Array.isArray(co.team)||co.team.length>co.level||
    co.team.some((id,i)=>!int(id,0,POP-1)||(i>0&&id<=co.team[i-1])||a[id*STRIDE+1]!==co.sector||!a[id*STRIDE+2])||
    ![co.payroll,co.reputation,co.months,co.lossStreak,co.lastProfit,co.exits,co.hires].every(num)))fail()
  if(e&&(![e.label,e.icon,e.text,e.title,e.id].every(text)||!Array.isArray(e.choices)||!int(e.choices.length,2,3)||
    !e.choices.some(c=>(c.cash??0)>=-g.cash)||e.choices.some(c=>!text(c.name)||!text(c.text)||
      (c.skills&&!vector(c.skills,4,100,-100))||(c.stats&&!vector(c.stats,4,100,-100))||(c.trim!==undefined&&!int(c.trim,0,5))||![c.cash??0,c.after??0,c.bond??0,c.chance??0,c.performance??0,c.referral??0,c.reputation??0].every(num)||
      ![c.meet??'',c.next??'',c.fail??'',c.flag??''].every(text))))fail()
  const end=g.ending
  if(end&&(!int(end.id,0,9)||!text(end.reason)||!num(end.score)||!vector(end.breakdown,4)||(end.perk!==null&&!PERKS.includes(end.perk))||e))fail()
}
type ManualKey='manual1'|'manual2'|'manual3'
const manual:ManualKey[]=['manual1','manual2','manual3']
export type Manuals=Partial<Record<ManualKey,Save>>
export function encode(g:Game,profile:Profile,manuals?:Manuals){
  return JSON.stringify({format:'earth-online-v1',game:g,profile,manuals},(_k,v)=>v instanceof Float64Array?Array.from(v):v)
}
function restoreGame(g:Game){
  if(!Array.isArray(g?.world?.agents)||g.world.agents.length!==POP*STRIDE||!g.world.agents.every(num))throw Error('市民档案损坏')
  g.world.agents=new Float64Array(g.world.agents)
  assertGame(upgrade(g))
  return g
}
export function decode(str:string):{game:Game;profile:Profile;manuals:Manuals} {
  const data=JSON.parse(str)
  if(data?.format!=='earth-online-v1'||!Array.isArray(data.game?.world?.agents))throw Error('请选择地球 Online 存档')
  const game=restoreGame(data.game),profile:Profile=data.profile??emptyProfile(),manuals:Manuals={}
  assertProfile(profile)
  for(const key of manual)if(data.manuals?.[key]){
    const entry=data.manuals[key]
    manuals[key]={game:restoreGame(entry.game),saved:num(entry.saved)?entry.saved:Date.now()}
  }
  return {game,profile,manuals}
}
export class Saves {
  db?:IDBDatabase
  cache:Partial<Record<Slot,Save>>={}
  slots:Slots={}
  profile:Profile=emptyProfile()
  available=false
  async open() {
    const db=this.db=await new Promise<IDBDatabase>((resolve,reject)=>{
      const q=indexedDB.open('earth-online',1)
      q.onupgradeneeded=()=>q.result.createObjectStore('slots')
      q.onerror=()=>reject(q.error)
      q.onblocked=()=>reject(new Error('存档库被占用'))
      q.onsuccess=()=>resolve(q.result)
    })
    const tx=db.transaction('slots','readonly')
    const store=tx.objectStore('slots')
    await Promise.all([...SLOTS,'profile' as const].map(key=>new Promise<void>((res,rej)=>{
      const q=store.get(key)
      q.onerror=()=>rej(q.error)
      q.onsuccess=()=>{
        if(q.result){
          if(key==='profile'){try{assertProfile(q.result);this.profile=q.result}catch{/* continue with recoverable worlds */}}
          else{
            try{
              assertGame(upgrade(q.result.game))
              this.cache[key]=q.result;this.slots[key]=describe(q.result)
            }catch{ /* allow a different valid slot to recover */ }
          }
        }
        res()
      }
    })))
    this.available=true
  }
  pack(g:Game){
    const manuals:Manuals={}
    for(const k of manual)if(this.cache[k])manuals[k]=this.cache[k]
    return encode(g,this.profile,manuals)
  }
  read(slot:Slot){
    const save=this.cache[slot]
    return save?structuredClone(save.game):undefined
  }
  async write(g:Game,slot:Slot='auto',backup=false,imported:Manuals={}){
    const added=manual.filter(k=>imported[k]&&!this.cache[k])
    for(const k of added){
      this.cache[k]=imported[k]!
      this.slots[k]=describe(imported[k]!)
    }
    const s:Save={game:structuredClone(g),saved:Date.now()}
    if(backup&&this.cache.auto){
      this.cache.previous=this.cache.auto
      this.slots.previous=describe(this.cache.auto)
    }
    this.cache[slot]=s;this.slots[slot]=describe(s)
    if(!this.db){this.available=false;return}
    try{
      await new Promise<void>((resolve,reject)=>{
        const tx=this.db!.transaction('slots','readwrite')
        const st=tx.objectStore('slots')
        if(backup&&this.cache.previous)st.put(this.cache.previous,'previous')
        for(const k of added)st.put(imported[k],k)
        st.put(s,slot);st.put(this.profile,'profile')
        tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);tx.onerror=()=>reject(tx.error)
      })
      this.available=true
    }catch{this.available=false}
  }
}
export interface SimProgress {
  type:'progress'; age:number; stamp:string; month:number; fraction:number; job:string; cash:number; health:number; latest:string
}
