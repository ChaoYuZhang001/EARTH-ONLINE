// Two clean browser profiles. Move a real save across them, check collisions,
// reject an incomplete file and verify that a user can roll back an import.
import {chromium} from 'playwright'
import {writeFileSync,readFileSync,mkdirSync} from 'node:fs'
import {decode} from '../src/game/storage.ts'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
const base=process.env.URL||'http://127.0.0.1:4173/'
const dir='.test-artifacts/save-migration/'
mkdirSync(dir,{recursive:true});mkdirSync('reports',{recursive:true})
const report={engine:b.version(),source:base,passed:false,checks:[],errors:[]}
function pass(line){console.log(line);report.checks.push(line)}
async function session(phone=false){
 const ctx=await b.newContext({acceptDownloads:true,isMobile:phone,hasTouch:phone,viewport:phone?{width:390,height:844}:{width:1440,height:900},locale:'zh-CN'})
 const p=await ctx.newPage()
 p.setDefaultTimeout(150000)
 p.on('pageerror',e=>report.errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,100))})
 p.on('dialog',async d=>{report.errors.push(d.message());await d.dismiss()})
 await p.goto(base)
 await p.locator('.home').waitFor()
 const click=async target=>{const el=typeof target==='string'?p.locator(target):target;await (phone?el.tap():el.click())}
 const named=name=>p.getByRole('button',{name,exact:true})
 const rows=p.locator('.save-row')
 const slot=n=>rows.nth(n)
 const open=async()=>{await click(named('本地存档'));await rows.first().waitFor()}
 const close=async()=>{await click('.modal .close');await rows.first().waitFor({state:'hidden'})}
 const save=async n=>{
   await open()
   await click(slot(n).getByRole('button',{name:'保存',exact:true}))
   await slot(n).getByRole('button',{name:'读取',exact:true}).waitFor()
   await close()
 }
 const download=async id=>{
   await open()
   const get=p.waitForEvent('download')
   await click(named('导出全部进度'))
   const out=dir+id+'.json'
   await (await get).saveAs(out)
   await close()
   return decode(readFileSync(out,'utf8'))
 }
 return {p,ctx,click,named,rows,slot,open,close,save,download}
}
try{
 const a=await session()
 await a.save(1)
 await a.click(a.named('增加兼职打工'))
 await a.save(2)
 await a.click(a.named('增加副业创作'))
 await a.save(3)
 const one=await a.download('desktop')
 assert.equal(Object.keys(one.manuals).length,3)
 for(let i=1;i<=3;i++)assert.equal(one.manuals['manual'+i].game.plan.reduce((x,y)=>x+y),9+i)
 await a.ctx.close()
 pass('Desktop · backed up three distinct manual positions in one export')
 const m=await session(true)
 await m.click(m.named('增加运动健身'))
 await m.save(1)
 const local=await m.download('local')
 assert.notDeepEqual(local.game.plan,one.manuals.manual1.game.plan)
 await m.open()
 await m.p.locator('input[type=file]').setInputFiles(dir+'desktop.json')
 await m.rows.first().waitFor({state:'hidden'})
 await m.p.reload()
 await m.p.locator('.home').waitFor()
 const merged=await m.download('merged')
 assert.deepEqual(merged.game,one.game)
 assert.deepEqual(merged.manuals.manual1,local.manuals.manual1)
 assert.deepEqual(merged.manuals.manual2,one.manuals.manual2)
 assert.deepEqual(merged.manuals.manual3,one.manuals.manual3)
 pass('Phone viewport · preserved occupied slot, restored both empty slots and all NPCs after reload')
 await m.open()
 await m.p.locator('input[type=file]').setInputFiles({name:'missing-agents.json',mimeType:'application/json',buffer:Buffer.from('{"format":"earth-online-v1","game":{"world":{"agents":[]}}}')})
 await m.p.locator('.toast').filter({hasText:'市民档案损坏'}).waitFor()
 await m.close()
 const untouched=await m.download('after-invalid')
 assert.deepEqual(untouched,merged)
 pass('Incomplete export rejected, all previously loaded saves unchanged')
 await m.open()
 await m.click(m.slot(4).getByRole('button',{name:'读取',exact:true}))
 await m.click(m.named('确认读取'))
 await m.rows.first().waitFor({state:'hidden'})
 const rollback=await m.download('rollback')
 assert.deepEqual(rollback.game,local.game)
 pass('Switch-back slot survived both reload and invalid import')
 await m.ctx.close()
 assert.deepEqual(report.errors,[])
 report.passed=true
}finally{
 writeFileSync('reports/recovery.json',JSON.stringify(report,null,2)+'\n')
 await b.close()
}
