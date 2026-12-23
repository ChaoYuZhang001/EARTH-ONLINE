// Only distribute diagnostics generated *from* the current MP4.
import {mkdirSync,readFileSync,copyFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {file,load} from './shared.mjs'
const hash=path=>createHash('sha256').update(readFileSync(path)).digest('hex')
const sha256=hash('showcase.mp4')
assert.equal(sha256,load('edit.json').sha256)
const dir='reports/frames'
mkdirSync(dir,{recursive:true})
const images={}
const names=[...[1,2,3,4].map(i=>'sheet-'+i+'.jpg'),...[1.7,33.18,53.75,72.28,74.72,78.65].map(t=>'at-'+t+'.jpg')]
for(const name of names){
 const origin=file('review/'+name),dest=dir+'/'+name
 copyFileSync(origin,dest)
 images[dest]=hash(origin)
}
writeFileSync('reports/frame-index.json',JSON.stringify({source:'showcase.mp4',sha256,images},null,2)+'\n')
console.log('Saved 4 filmstrips and 6 example frames as review material.')
