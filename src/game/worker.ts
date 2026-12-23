import { archive } from './core.ts'
import { create, execute } from './life.ts'
import { age, date, jobName, type Game, type Profile, type Rule } from './model.ts'
import { Saves, decode, type RequestMessage, type Snapshot, type SimProgress, type Manuals } from './storage.ts'

let current:Game
const db=new Saves()
function merge(p:Profile){
  const profile=db.profile
  for(const key of ['badges','endings'] as const)profile[key]=[...new Set([...profile[key],...p[key]])]
  profile.perks=[...new Set([...profile.perks,...p.perks])]
  for(const l of p.lives)if(!profile.lives.find(a=>a.seed===l.seed&&a.year===l.year))profile.lives.push(l)
}
let cancel=false
let resume:(()=>void)|undefined
async function fastForward(count:number,rule:Rule){
  const before=current.m
  const end=Math.min(1200,current.m+count)
  cancel=false
  // The worker hands each year to the renderer. A finished year is a safe point
  // to resume manual play, even when a decision fell on the very last month.
  while(current.m<end&&!current.ending&&!cancel){
    const m=current.m
    execute(current,{type:'advance',months:Math.min(12,end-m),auto:rule},db.profile.perks)
    if(m===current.m||current.pending)break
    const event:SimProgress={type:'progress',age:age(current),stamp:date(current),month:current.m-before,
      fraction:(current.m-before)/(end-before),job:jobName(current),cash:current.cash,health:current.stats[2],
      latest:current.history.at(-1)?.title??''}
    await new Promise<void>(resolve=>{
      const fallback=setTimeout(()=>{resume=undefined;resolve()},1200)
      resume=()=>{clearTimeout(fallback);resume=undefined;resolve()}
      self.postMessage(event)
    })
  }
  return (cancel?'已结束托管，共度过 ':'已度过 ')+(current.m-before)+' 个月'
}
async function run(msg:RequestMessage){
  let toast='',changed=false,backup=false,json:string|undefined,manuals:Manuals|undefined
  switch(msg.type){
    case 'boot':
      try{await db.open()}catch{toast='浏览器无法保存进度。请在离开前导出存档。'}
      current=db.read('auto')??db.read('previous')??db.read('manual1')??db.read('manual2')??db.read('manual3')??create()
      changed=true
      break
    case 'export':
      json=db.pack(current);break
    case 'new':
      current=create(msg.origin,msg.at,msg.perk&&db.profile.perks.includes(msg.perk)?msg.perk:null,db.profile.perks)
      changed=true;backup=true;toast='欢迎来到地球，'+current.birth.name
      break
    case 'do':
      if(msg.cmd.type==='advance'&&msg.cmd.auto&&msg.cmd.months>=36){
        toast=await fastForward(msg.cmd.months,msg.cmd.auto)
        backup=true
      }else toast=execute(current,msg.cmd,db.profile.perks)
      break
    case 'import':{
      const parsed=decode(msg.data)
      merge(parsed.profile);manuals=parsed.manuals
      current=parsed.game;changed=backup=true;toast='存档导入成功';break
    }
    case 'save':
      if(msg.slot==='auto'||msg.slot==='previous')throw Error('请选择手动存档位')
      await db.write(current,msg.slot)
      toast=db.available?'已写入手动存档':'只保留在本次会话中'
      break
    case 'load':{
      const restored=db.read(msg.slot)
      if(!restored)throw Error('这个位置尚未存档')
      current=restored;changed=backup=true;toast='已读取存档'
      break
    }
  }
  if(msg.type!=='save'&&msg.type!=='export'){
    archive(db.profile,current)
    await db.write(current,'auto',backup,manuals)
  }
  const result:Snapshot={game:current,json,profile:db.profile,slots:db.slots,toast,changed,available:db.available}
  self.postMessage(result)
}
// A single queue serializes messages with IndexedDB commits, including rapid taps.
let tail=Promise.resolve()
self.onmessage=(e:MessageEvent<RequestMessage|{type:'painted'}|{type:'cancel'}>)=>{
  const msg=e.data
  if(msg.type==='cancel'||msg.type==='painted'){
    if(msg.type==='cancel')cancel=true
    resume?.();return
  }
  tail=tail.then(()=>run(msg)).catch((error:Error)=>{
    current=db.read('auto')??current
    self.postMessage({error:error.message,game:current,profile:db.profile,slots:db.slots,available:db.available})
  })
}
