// Keep font, icon and framework notices with the portable game and source archive.
import {dirname,resolve} from 'node:path'
import {readFileSync,realpathSync,writeFileSync} from 'node:fs'
const deps=['react','react-dom','scheduler','lucide-react','@fontsource/press-start-2p','@fontsource-variable/space-grotesk']
const lines=['Earth Online | Third-party software and fonts','',
 'These notices apply to the respective packages distributed with the browser game.',
 'System fonts used to draw video captions are not redistributed.','']
for(const name of deps){
 const base=name==='scheduler'?resolve(dirname(realpathSync('node_modules/react-dom')),'scheduler'):'node_modules/'+name
 const info=JSON.parse(readFileSync(base+'/package.json','utf8'))
 lines.push('='.repeat(64),name+' '+info.version,'='.repeat(64),readFileSync(base+'/LICENSE','utf8').trim(),'')
}
writeFileSync('THIRD_PARTY.txt',lines.join('\n'))
