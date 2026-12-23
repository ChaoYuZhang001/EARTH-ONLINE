import {file,ff,run} from './shared.mjs'
import {readdirSync,writeFileSync} from 'node:fs'
for(const [k,prefix,width,height,cols] of [['pc','pc-',440,248,4],['phone','phone-',278,602,4]]){
 const sources=readdirSync(file('proof')).filter(s=>s.startsWith(prefix)&&!s.includes('fault')&&s.endsWith('.jpg')).sort()
 if(!sources.length)continue
 const rows=Math.ceil(sources.length/cols)
 writeFileSync(file(k+'.txt'),sources.map(s=>"file 'proof/"+s+"'").join('\n'))
 run(ff,['-hide_banner','-loglevel','error','-nostdin','-y','-threads','2','-f','concat','-safe','0','-i',file(k+'.txt'),'-vf','scale='+width+':'+height+',tile='+cols+'x'+rows+':padding=3:color=0x0a1424','-frames:v','1','-q:v','2',file(k+'-sheet.jpg')])
}
