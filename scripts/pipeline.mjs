// Use a throwaway loopback port so UI validation does not share an origin with
// a player's regular game. An explicit URL uses an already-running release build.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const mode=process.argv[2]
const routines={
 ui:[['browser.mjs','chrome'],['browser.mjs','webkit'],['browser.mjs','chrome','file'],['browser.mjs','webkit','file'],['responsive.mjs'],['offline-check.mjs'],['recovery.mjs']],
 rehearse:[['video/record.mjs','--preview'],['video/music.mjs','--preview'],['video/proof.mjs','--preview']],
 examples:[['video/record.mjs','--preview','--studio-save'],['examples.mjs','--generate']],
 movie:[['video/record.mjs'],['video/music.mjs'],['video/edit.mjs'],['video/verify.mjs'],['video/stills.mjs'],['video/playback.mjs'],['video/record.mjs','--preview','--studio-save'],['examples.mjs','--generate'],['video/theater.mjs']],
 offline:[['offline-check.mjs']]
}
assert(mode in routines,'Expected ui, rehearse, movie, examples or offline')
assert(existsSync('dist/index.html')&&existsSync('EarthOnline.html'),'Run pnpm build first')
if(mode==='movie'||mode==='rehearse'){
 const {report}=JSON.parse(readFileSync('reports/stress-500.json','utf8'))
 if(mode==='movie')assert(report.passed===500&&report.observedAt30===500)
 for(const [k,v] of Object.entries(report.engine))assert.equal(createHash('sha256').update(readFileSync('src/game/'+k)).digest('hex'),v,'The stress report predates '+k)
}
let server=null,task=null
const close=()=>{
 if(task&&!task.killed&&task.exitCode===null)task.kill('SIGTERM')
 if(server&&!server.killed&&server.exitCode===null)server.kill('SIGTERM')
}
process.once('SIGINT',()=>{close();process.exitCode=130})
process.once('SIGTERM',()=>{close();process.exitCode=143})
try{
 let addr=process.env.URL
 if(!addr){
  server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:'0',HOST:'127.0.0.1'},stdio:['ignore','pipe','inherit']})
  const [line]=await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('Preview server stopped unexpectedly')})])
  addr=line.toString().match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0]
  if(!addr)throw Error('No loopback URL')
 }
 const local=readFileSync('dist/index.html','utf8')
 const remote=await fetch(addr).then(r=>r.text())
 assert.equal(remote,local,'Preview URL and dist disagree')
 console.log('Running',mode,addr)
 for(const [script,...args] of routines[mode]){
   console.log('→ node',script,...args)
   const env={...process.env,URL:addr}
   if(args.includes('--studio-save'))env.MOVIE_DIR='.test-artifacts/demo-replay'
   task=spawn(process.execPath,['scripts/'+script,...args],{stdio:'inherit',env})
   const [code]=await once(task,'exit')
   assert.equal(code,0,script+' exited with '+code)
   task=null
 }
}finally{close()}
