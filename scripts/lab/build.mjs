import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {build} from 'vite'
import {PRESETS} from '../../src/game/life.ts'
import {TALENTS} from '../../src/game/content.ts'
import {INDUSTRIES} from '../../src/game/economy.ts'
const read=file=>readFileSync(file,'utf8')
const stats=JSON.parse(read('reports/stress-500.json'))
if(stats.report.passed!==500||stats.rows.length!==500)throw Error('No complete 500-game report')
for(const [name,hash] of Object.entries(stats.report.engine)){
  if(createHash('sha256').update(readFileSync('src/game/'+name)).digest('hex')!==hash)
    throw Error('Game engine changed after stress test. Re-run it before rebuilding the lab: '+name)
}
const data={...stats,policies:PRESETS,talents:Object.fromEntries(Object.entries(TALENTS).map(([k,x])=>[k,x[0]])),industries:INDUSTRIES,
             experiments:JSON.parse(read('reports/sensitivity.json')).effects,
             outcomes:JSON.parse(read('reports/endings.json')).outcomes}
const result=await build({configFile:false,logLevel:'warn',publicDir:false,
  build:{write:false,target:'es2022',lib:{entry:resolve('scripts/lab/replay.ts'),name:'EarthReplay',formats:['iife']}}})
const output=(Array.isArray(result)?result:[result]).flatMap(bundle=>bundle.output)
const worker=output.find(x=>x.type==='chunk'&&x.isEntry).code
const encode=data=>JSON.stringify(data).replaceAll('<','\\u003c')
const page=read('scripts/lab/lab.html')
 .replace('{{icon}}',()=>readFileSync('public/earth.svg').toString('base64'))
 .replace('/* styles */',()=>read('scripts/lab/lab.css'))
 .replace('<!-- logo -->',()=>read('public/earth.svg'))
 .replace('/* logic */',()=>[`const snapshot=${encode(data)}`,`const source=${encode(worker)}`,read('scripts/lab/lab.js')].join(';\n'))
writeFileSync('reports/validation.html',page)
console.log('Offline lab ready,',data.rows.length,'seeds,',Buffer.byteLength(page),'bytes')
