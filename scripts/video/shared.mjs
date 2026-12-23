import {createRequire} from 'node:module'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
const require=createRequire(import.meta.url)
export const ff=process.env.FFMPEG||require('@ffmpeg-installer/ffmpeg').path
export const fp=process.env.FFPROBE||require('@ffprobe-installer/ffprobe').path
export const dry=process.argv.includes('--preview')
export const root=resolve(process.env.MOVIE_DIR||'.test-artifacts/'+(dry?'rehearsal':'movie'))
export const file=name=>resolve(root,name)
export const json=(name,input)=>writeFileSync(file(name),JSON.stringify(input,null,2)+'\n')
export const load=name=>JSON.parse(readFileSync(file(name),'utf8'))
export const run=(binary,args,verbose=true)=>{
  const r=spawnSync(binary,args,{encoding:'utf8',maxBuffer:48*1024*1024,stdio:verbose?['ignore','inherit','inherit']:'pipe'})
  if(r.error||r.status!==0)throw new Error([binary,'failed with code',r.status,r.error,r.stderr?.slice(-1200)].join(' '))
  return r
}
export const probe=source=>JSON.parse(run(fp,['-v','error','-show_streams','-show_format','-of','json',source],false).stdout)
export const font=process.env.CJK_FONT||['/System/Library/Fonts/Hiragino Sans GB.ttc','/System/Library/Fonts/STHeiti Medium.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','C:/Windows/Fonts/msyh.ttc'].find(existsSync)
export const fps=60
export const fr=t=>Math.round(fps*t)
export const clips=[['opening',0,18],['career',18,29],['markets',29,39],['studio',39,46],['future',46,56],['memories',56,62],['rebirth',62,68],['desktop',68,76],['closing',76,80]]
export const duration=clips.at(-1)[2]
mkdirSync(root,{recursive:true})
mkdirSync(file('proof'),{recursive:true})
