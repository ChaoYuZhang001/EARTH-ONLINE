import './check-release.mjs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readdirSync,readFileSync,lstatSync,renameSync,writeFileSync,mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
const paths=['.gitignore','README.md','THIRD_PARTY.txt','index.html','vite.config.ts','tsconfig.json','package.json','pnpm-lock.yaml','pnpm-workspace.yaml','Start.html','EarthOnline.html','showcase.mp4','dist','src','public','scripts','tests','docs','reports','examples']
const temp=resolve('.test-artifacts/package')
const name='EarthOnline.zip'
mkdirSync(temp,{recursive:true})
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
function getFiles(p){
 const t=lstatSync(p)
 assert(!t.isSymbolicLink(),'No symlinks: '+p)
 if(t.isFile())return [p.replaceAll('\\','/')]
 return readdirSync(p).sort().filter(k=>!k.startsWith('.')&&!/\.(local|part|tmp)$/.test(k)).flatMap(k=>getFiles(join(p,k)))
}
const all=paths.flatMap(getFiles)
const bundled=all.filter(k=>!k.endsWith('.mp4'))
const sum=all.map(p=>hash(p)+'  '+p).join('\n')+'\n'
writeFileSync('CHECKSUMS.sha256',sum)
bundled.push('CHECKSUMS.sha256')
const part=join(temp,'release-'+Date.now()+'.zip')
function command(binary,args){
 const z=spawnSync(binary,args,{encoding:'utf8',env:{...process.env,COPYFILE_DISABLE:'1'}})
 if(z.error||z.status!==0)throw Error([z.error,z.stderr,z.stdout].join(' ').slice(-500))
 return z.stdout
}
command('zip',['-X','-q','-9',part,...bundled])
command('zip',['-X','-q','-0',part,'showcase.mp4'])
command('unzip',['-tqq',part])
const entries=command('unzip',['-Z1',part]).trim().split('\n').sort()
assert.deepEqual(entries,[...all,'CHECKSUMS.sha256'].sort())
const stage=join(temp,'verify-'+Date.now())
mkdirSync(stage)
command('unzip',['-qq',part,'-d',stage])
for(const k of [...all,'CHECKSUMS.sha256'])assert.equal(hash(join(stage,k)),hash(k),'package mismatch '+k)
renameSync(part,name)
const digest=hash(name)
writeFileSync(name+'.sha256',digest+'  '+name+'\n')
console.log('All',entries.length,'entries verified.',name,digest)
