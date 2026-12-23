// Visual QA of the *encoded* master. Filmstrip sheets are diagnostics only.
import { ff, file, fr, run } from './shared.mjs'
import { existsSync, mkdirSync, renameSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir=file('review')
mkdirSync(dir,{recursive:true})
const times=[0,1.7,5.62,9.35,15.85,20.7,25.84,28.27,33.18,37.69,42.75,45.83,49.18,51.24,52.85,53.75,54.7,59.84,63.12,66.6,68.95,70.64,72.28,73.05,74.72,75.28,78.65,79.97]
const select=times.map(t=>'eq(n,'+fr(t)+')').join('+')
run(ff,['-v','error','-nostdin','-y','-xerror','-threads','3','-filter_complex_threads','2','-i','showcase.mp4',
 '-filter_complex',"[0:v]split=2[a][b];[a]fps=1:round=near,scale=448:252:flags=lanczos,tile=4x5:padding=4:color=0x101725[small];[b]select='"+select+"'[details]",
 '-map','[small]','-an','-vsync','0','-threads','2','-q:v','2',dir+'/sheet-%d.jpg',
 '-map','[details]','-an','-vsync','0','-threads','2','-q:v','2',dir+'/frame-%d.jpg'])
for(const [j,time] of times.entries())renameSync(dir+'/frame-'+(j+1)+'.jpg',dir+'/at-'+time+'.jpg')
for(let i=1;i<=4;i++)assert(existsSync(dir+'/sheet-'+i+'.jpg'))
console.log('80 samples,',times.length,'full-resolution checks in',dir)
await import('./publish-stills.mjs')
