// A clean install can work entirely offline after the first dependency fetch.
// Copy sources only. Exclude node_modules, caches, prior built output and reports.
import {mkdtempSync,cpSync,readFileSync,readdirSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {resolve,join,relative} from 'node:path'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const repo=resolve('.')
const base=join(repo,'.test-artifacts')
mkdirSync(base,{recursive:true})
const temp=mkdtempSync(join(base,'clean-'))
const commands=['install --offline --frozen-lockfile','build','test']
const recipe=['package.json','index.html','pnpm-lock.yaml','pnpm-workspace.yaml','tsconfig.json','vite.config.ts','src','public','tests','scripts']
const files=(dir,rel)=>readdirSync(join(dir,rel),{recursive:true,withFileTypes:true}).filter(d=>d.isFile()&&!d.name.startsWith('.')).map(d=>relative(dir,join(d.parentPath,d.name)).replaceAll('\\','/')).sort()
const digest=b=>createHash('sha256').update(b).digest('hex')
let passed=false
try{
 for(const p of recipe)cpSync(p,join(temp,p),{recursive:true,force:false,errorOnExist:true})
 for(const step of commands){
   console.log('Running pnpm '+step)
   const args=step.split(' ')
   const runner=process.env.npm_execpath
   const useCli=runner?.endsWith('.cjs')||runner?.endsWith('.js')||runner?.endsWith('.mjs')
   const child=spawnSync(useCli?process.execPath:'pnpm',useCli?[runner,...args]:args,{
     cwd:temp,stdio:'inherit',env:{...process.env,CI:'true',INIT_CWD:temp}
   })
   if(child.error)throw child.error
   assert.equal(child.status,0,step+' failed')
 }
 const out=files(repo,'dist')
 assert.deepEqual(files(temp,'dist'),out)
 const result={passed:true,node:process.version,commands:commands.map(v=>'pnpm '+v),identical:{}}
 for(const name of ['EarthOnline.html',...out]){
   const fresh=readFileSync(join(temp,name))
   assert(fresh.equals(readFileSync(join(repo,name))),name+' differs')
   result.identical[name]=digest(fresh)
 }
 mkdirSync('reports',{recursive:true})
 writeFileSync('reports/rebuild.json',JSON.stringify(result,null,2)+'\n')
 console.log('All',Object.keys(result.identical).length,'artifacts are byte-identical.')
 passed=true
}finally{
 // Only remove the scratch directory created by this invocation after success.
 if(passed)rmSync(temp,{recursive:true,force:false})
 else console.error('Preserved the failed build in',temp)
}
