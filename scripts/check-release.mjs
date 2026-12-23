// Validate the packaged material, with no dependency on unshipped recording caches.
import {readFileSync,existsSync,readdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {resolve,dirname} from 'node:path'
import {probe} from './video/shared.mjs'
import {birth,FAMILIES,ENDINGS} from '../src/game/content.ts'
import {REGIONS,POP} from '../src/game/economy.ts'
import {PRESETS} from '../src/game/life.ts'
const digest=name=>createHash('sha256').update(readFileSync(name)).digest('hex')
const read=name=>readFileSync(name,'utf8')
const data=name=>JSON.parse(read('reports/'+name+'.json'))
const {report:s,rows}=data('stress-500')
const partial=process.argv.includes('--game-only')
const record={version:JSON.parse(read('package.json')).version,partial,passed:false}
assert.equal(s.attempted,500);assert.equal(s.passed,500)
assert.equal(s.observedAt30,500)
assert.equal(s.uniqueSeeds,500);assert.equal(s.demographicCombinations,500)
assert.equal(s.agentMonths,s.marketMonths*3072)
assert.equal(POP,3072)
assert.equal(s.citySize,POP)
assert.equal(rows.length,s.attempted)
assert.deepEqual(s.errors,[])
for(const [k,v] of Object.entries(s.engine))assert.equal(digest('src/game/'+k),v,k+' differs from tested source')
for(const [i,x] of rows.entries()){
 assert(i===x.id&&x.lifeMonths>0&&x.lifeMonths<=1200&&x.marketMonths===Math.max(x.lifeMonths,360))
 assert(x.cpi30>0&&Number.isFinite(x.score))
 const origin=birth(x.seed)
 assert.equal(x.family,FAMILIES[origin.family].name)
 assert.equal(x.country,REGIONS[origin.region].country)
 assert.deepEqual(x.talents,origin.talents)
 assert.equal(x.gene,origin.gene)
 assert.equal(x.rule,Object.keys(PRESETS)[i%Object.keys(PRESETS).length])
 assert(ENDINGS.some(([name])=>x.ending===name))
}
const limits={cpi30:['cpi30','cpi30'],cpiFull:['cpiMin','cpiMax'],inflation:['minInf','maxInf'],unemployment:['minUn','maxUn'],rate:['minRate','maxRate'],realHome:['minHouse','maxHouse'],quoteToFair:['minStock','maxStock']}
for(const [metric,[lower,upper]] of Object.entries(limits)){
 const [min,max]=s.thresholds[metric]
 for(const row of rows)assert(Number.isFinite(row[lower])&&Number.isFinite(row[upper])&&row[lower]>=min&&row[upper]<=max&&row[lower]<=row[upper])
 assert.deepEqual(s[metric],[Math.min(...rows.map(x=>x[lower])),Math.max(...rows.map(x=>x[upper]))])
}
for(const name of ['lifeMonths','marketMonths','events','crashes30','crashes'])assert.equal(s[name],rows.reduce((n,x)=>n+x[name],0))
assert.equal(s.earlyEndingsWith30YearsObserved,rows.filter(x=>x.lifeMonths<360).length)
assert.equal(new Set(rows.map(r=>r.seed)).size,500)
assert.equal(new Set(rows.map(r=>[r.country,r.family,...[...r.talents].sort(),r.gene].join('|'))).size,500)
record.stress={games:s.passed,citySize:POP,marketMonths:s.marketMonths,observedAt30:s.observedAt30,events:s.events,agentMonths:s.agentMonths,
 cpi30Base100:s.cpi30.map(c=>c*100),annualInflationPercent:s.inflation.map(r=>r*100),bubbleCrashes30:s.crashes30}
const tests=read('reports/tests.log')
assert.match(tests,/pass 35\b/)
assert.match(tests,/fail 0\b/)
assert.match(tests,/skipped 0\b/)
const d=data('endings')
assert.equal(new Set(d.outcomes.map(o=>o.id)).size,10)
assert(d.outcomes.every(o=>o.months>0&&Number.isFinite(o.score)))
const sensitivity=data('sensitivity')
assert.equal(sensitivity.interventionCount,160)
assert.equal(sensitivity.passed,true)
assert(sensitivity.effects.every(e=>e.agree===32))
record.tests={unit:35,verifiedEndings:d.outcomes.length,pairedExperiments:sensitivity.interventionCount}
const verify=name=>{
 const t=data(name)
 assert.equal(t.passed,true,name+' did not pass')
 assert.deepEqual(t.errors,[],name+' raised errors')
 return t
}
const browsers=['chrome-desktop-full','webkit-mobile-full','chrome-desktop-file','webkit-mobile-file']
record.browser=Object.fromEntries(browsers.map(label=>{
 const t=verify('browser-'+label)
 return [label,{version:t.engine,checks:t.checks.length}]
}))
const offline=verify('offline')
for(const a of offline.assets)assert.equal(digest('dist/'+(a.name||'index.html')),a.hash)
const responsive=verify('responsive')
assert.equal(responsive.runs.length,19)
assert(responsive.runs.every(v=>v.pageWidth===v.width&&v.unreachable.length===0&&v.overflow.length===0))
assert.equal(responsive.gestures.length,3)
record.browser.viewportCount=responsive.runs.length
record.browser.offlineFiles=offline.assets.length
record.browser.recovery=verify('recovery').checks.length
record.browser.lab=verify('lab').checks.length
if(!partial||existsSync('reports/rebuild.json')){
 const rebuilt=data('rebuild')
 assert(rebuilt.passed)
 for(const [path,hash] of Object.entries(rebuilt.identical))assert.equal(digest(path),hash,path+' differs from the clean build')
 record.tests.cleanBuildOutputs=Object.keys(rebuilt.identical).length
}
if(!partial||existsSync('reports/examples.json')){
 const examples=verify('examples')
 assert.equal(examples.checks.length,2)
 assert(examples.continued.identical&&examples.continued.months===862)
 for(const [path,hash] of Object.entries(examples.sha256))assert.equal(digest(path),hash)
 record.tests.replayedStory=examples.continued
}
const portable=read('EarthOnline.html')
assert(!portable.includes('import.meta')&&!portable.includes('src="./assets/'))
assert(portable.includes('new Worker(URL.createObjectURL(new Blob('))
const embedded=read('reports/validation.html').split('const snapshot=')[1].split('const source=')[0].trim().replace(/;$/,'')
const lab=JSON.parse(embedded)
assert.deepEqual(lab.report,s)
assert.deepEqual(lab.rows,rows)
assert.deepEqual(lab.experiments,sensitivity.effects)
assert.deepEqual(lab.outcomes,d.outcomes)
if(!partial||existsSync('reports/mixed.json')){
 const m=data('mixed')
 assert(m.passed&&m.completed===48&&m.ticks===m.manual+m.delegated&&m.restores>0)
 record.tests.mixed={lives:m.completed,manual:m.manual,delegated:m.delegated,reloads:m.restores}
}
if(!partial){
 const v=verify('showcase'),a=data('showcase-actions')
 const {streams,format}=probe('showcase.mp4')
 assert.equal(v.sha256,digest('showcase.mp4'))
 assert.equal(a.edit.sha256,v.sha256)
 const playback=verify('playback')
 const frames=data('frame-index')
 assert.equal(frames.sha256,v.sha256)
 assert.equal(Object.keys(frames.images).length,10)
 for(const [path,hash] of Object.entries(frames.images))assert.equal(digest(path),hash,'Review sample mismatch')
 assert.equal(playback.sha256,v.sha256)
 assert.equal(playback.results.length,2)
 assert(playback.results.every(r=>r.reachedEnd&&r.frames.length===12))
 const theater=verify('theater')
 assert.equal(theater.checks.length,2)
 assert(theater.checks.every(r=>r.initial.sound&&r.visited.length===5&&r.resolutions.length===4&&r.journey.length===3))
 for(const [path,hash] of Object.entries(theater.files))assert.equal(digest(path),hash,'Player changed after verification')
 assert.equal(v.rawFrames,5280)
 assert.equal(v.video.decodedFrames,4800)
 assert.deepEqual(v.video.black,[]);assert.deepEqual(v.video.stalled,[]);assert.deepEqual(v.audio.silence,[])
 assert.equal(v.audio.correlation.length,12)
 assert.equal(v.audio.everyCue.length,new Set([...a.mix.sounds.map(s=>s.at),...a.mix.cuts.map(t=>t*60)]).size)
 for(const x of [...v.audio.correlation,...v.audio.everyCue]){assert(x.correlation>.94);assert(Math.abs(x.lagMs)<=1)}
 const s=streams[0],sound=streams[1]
 assert.equal(s.width,1920);assert.equal(s.height,1080);assert.equal(s.avg_frame_rate,'60/1');assert.equal(s.codec_name,'h264')
 assert.equal(sound.channels,2);assert.equal(sound.codec_name,'aac');assert.equal(+sound.sample_rate,48000)
 assert(Math.abs(+format.duration-80)<.024)
 assert.equal(read('reports/showcase.srt').match(/-->/g).length,15)
 assert.deepEqual(a.pc.assets,a.phone.assets)
 const x=data('examples')
 const transfer=a.pc.trace.find(v=>v.type==='transfer')
 const result=a.pc.trace.find(v=>v.type==='result')
 assert.equal(transfer.newborn,x.newborn.player)
 assert(transfer.perks.includes(x.newborn.inherited))
 assert.equal(result.title,x.continued.ending)
 assert.equal(Number(result.score),x.continued.score)
 for(const asset of a.pc.assets)assert(read('dist/index.html').includes(asset),'The video and shipped release do not match')
 record.localReferences=0
 for(const doc of ['README.md','docs/PLAY.md','docs/SIMULATION.md','docs/SHOWCASE.md','Start.html']){
   const body=read(doc)
   assert(body.length>1000)
   const links=doc.endsWith('.md')?/\]\(([^)]+)\)/g:/(?:href|poster|src)="([^"]+)"/g
   for(const [,path] of body.matchAll(links)){
    if(/^https?:/.test(path))continue
    assert(existsSync(resolve(dirname(doc),path)),doc+' is missing a linked file '+path)
    record.localReferences++
   }
 }
 assert(read('THIRD_PARTY.txt').length>1000)
 record.video={frames:v.video.frames,duration:v.video.duration,codec:s.codec_name,resolution:[s.width,s.height],sampleRate:+sound.sample_rate,sha256:v.sha256}
}
record.passed=true
const files=['EarthOnline.html','reports/validation.html','reports/stress-500.json','dist/index.html','dist/sw.js',...readdirSync('dist/assets').sort().map(s=>'dist/assets/'+s)]
if(!partial)files.push('showcase.mp4','reports/showcase-ffprobe.json','reports/showcase.json','reports/showcase-actions.json','Start.html','examples/studio.json','examples/newborn.json')
record.digest=Object.fromEntries(files.map(p=>[p,digest(p)]))
if(!partial)writeFileSync('reports/release.json',JSON.stringify(record,null,2)+'\n')
console.log('Checked',files.length,'file hashes ·',s.passed,'lives ·',record.tests.verifiedEndings,'endings ·',record.browser.viewportCount,'viewports ·',partial?'game only':'full release')
