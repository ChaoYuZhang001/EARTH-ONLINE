// Use only when replacing an existing capture's title segment. Other takes
// remain untouched. Compare the exact in-game input and sound timelines before
// accepting a new shot, and retain the previous material for a possible recut.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,copyFileSync,readdirSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {root,file,load,json,probe,clips,fr} from './shared.mjs'

const other=resolve(process.argv[2]||'.test-artifacts/opening-2')
assert(other!==root)
const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
const source=name=>join(other,name)
const original=load('pc-capture.json'),fresh=JSON.parse(readFileSync(source('pc-capture.json'),'utf8'))
const end=fr(clips[0][2])
assert.deepEqual(original.errors,[])
assert.deepEqual(fresh.errors,[])
for(const field of ['assets','engine','viewport','mobile'])assert.deepEqual(original[field],fresh[field])
assert.equal(fresh.clips.length,1)
const take=fresh.clips[0]
assert.equal(take.frameCount,end)
assert.equal(take.name,'opening')
const raw='opening.mp4'
assert.equal(take.sha256,digest(source(raw)))
assert.equal(original.clips[0].sha256,digest(file(raw)))
assert.equal(+probe(source(raw)).streams[0].nb_frames,end)
for(const key of ['events','cues']){
 assert.deepEqual(fresh[key],original[key].filter(e=>e.at<end))
}
const inputs=t=>t.trace.filter(r=>r.type==='input'&&r.at<end)
assert.deepEqual(inputs(fresh),inputs(original))
const marks=t=>t.trace.filter(r=>r.type==='observed'&&r.at>0&&r.at<end)
assert.deepEqual(marks(fresh),marks(original))
const backup=file('earlier-opening-'+Date.now())
mkdirSync(join(backup,'proof'),{recursive:true})
for(const k of ['pc-capture.json',raw])copyFileSync(file(k),join(backup,k))
if(existsSync(file('edit/opening.mp4')))copyFileSync(file('edit/opening.mp4'),join(backup,'edit-opening.mp4'))
for(const k of readdirSync(source('proof')).filter(k=>k.startsWith('pc-')&&k.endsWith('.jpg'))){
 if(existsSync(file('proof/'+k)))copyFileSync(file('proof/'+k),join(backup,'proof',k))
 copyFileSync(source('proof/'+k),file('proof/'+k))
}
copyFileSync(source(raw),file(raw))
const index=original.trace.findIndex(v=>v.type==='take'&&v.name==='career')
assert(index>0)
json('pc-capture.json',{...original,trace:[...fresh.trace,...original.trace.slice(index)],clips:[take,...original.clips.slice(1)],
 retake:{name:'opening',sameInputs:true,sameCues:true,frames:take.frameCount,priorSha256:original.clips[0].sha256,sha256:take.sha256}})
console.log('Opening matched',fresh.events.length,'user inputs,',fresh.cues.length,'cues and',marks(fresh).length,'shared observations. Earlier take:',backup)
