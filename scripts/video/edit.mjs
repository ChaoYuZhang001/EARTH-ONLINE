// Every video input is a continuous real-timebase capture. FFmpeg generates only
// vector-like lower thirds, the two-device layout and the beat accents.
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { ff, font, file, probe, run, clips, duration, fps, fr, load, json } from './shared.mjs'
import { titles, placement, palette as col } from './titles.mjs'
if(!font)throw Error('Set CJK_FONT to a local Chinese TrueType/OpenType font')
const sample=process.argv.includes('--sample'),cards=process.argv.includes('--cards')
const preset=process.env.X264_PRESET||'fast', quality=String(process.env.CRF||14)
const cuts=[18,29,39,46,56,62,68,76]
const fmt=n=>Number(n.toFixed(6))
const pre=['-hide_banner','-nostdin','-v','error','-y','-filter_complex_threads','2','-filter_threads','2']
const fontPath=font.replaceAll('\\','/').replaceAll(':','\\:')
function box(x,y,w,h,c,t='fill',enable=''){
 return 'drawbox=x='+x+':y='+y+':w='+w+':h='+h+':color='+c+':t='+t+(enable?":enable='"+enable+"'":'')
}
function label(text,x,y,size,color,bold=false){
 assert(!/[':%]/.test(text))
 return "drawtext=fontfile='"+fontPath+"':text='"+text+"':x="+x+":y="+y+":fontsize="+size+":fontcolor="+color+(bold?':bordercolor='+color+':borderw=1':'')
}
function block(no,accent,x=24,y=36){
 return [
  box(x,y,62,56,accent),
  box(x+62,y+14,4,28,accent+'@0.68'),
  box(x+9,y+60,44,2,accent+'@0.47'),
  label(no,'('+x+'+31-tw/2)','('+y+'+28-th/2)',29,col.navy,true),
 ]
}
function card(data,length){
 const {title,sub,no,side}=data,{w,h}=placement(side)
 const accent=side==='gold'?col.gold:side==='narrow'?col.blue:col.mint
 const fields=[
   'color=c=0x0A1325@0.967:s='+w+'x'+h+':r=60:d='+fmt(length),
   'format=rgba',
   box(0,0,w,h,'0x527088@0.64',2),
   box(0,0,6,h,accent),
   box(w-8,0,8,8,accent),
   box(w-22,0,8,8,accent+'@0.58'),
   box(w-36,0,8,8,accent+'@0.22'),
 ]
 if(['intro','outro'].includes(side)){
   fields.splice(2,fields.length-2,
     box(0,18,6,80,accent),
     label(title,26,16,34,col.white,true),
     label(sub,26,70,23,accent))
 }else if(side==='narrow'){
   fields.push(box(23,19,50,33,col.blue),label(no,'48-tw/2','35-th/2',21,col.navy,true),
     box(84,35,158,2,'0x455675'),label(title,23,68,33,col.white,true),label(sub,23,122,24,col.dim))
 }else{
   fields.push(...block(no,accent),label(title,112,23,32,col.white,true),
     label(sub,112,78,24,side==='gold'?col.gold:col.dim))
 }
 return fields.join(',')
}
function split(title){
 const a=col.mint,b=col.blue
 return [
  '[0:v]split=2[desktop][wall]',
  '[wall]scale=336:190:flags=area,boxblur=12:2,scale=1920:1080:flags=bicubic,'+[
   box(0,0,1920,1080,'0x071124@0.70'),
   'drawgrid=w=60:h=60:t=1:color=0x90BEE6@0.033',
   box(50,170,1308,748,'0x203B4D'),box(51,171,1306,746,'0x86E9D4@0.76',2),box(54,174,1300,740,'0x081628'),
   box(64,169,132,4,a),box(1336,173,18,4,a),
   box(1406,55,460,968,'0x1F395F'),box(1408,57,456,964,b+'@0.86',2),box(1412,61,448,956,'0x091227'),
   box(1866,218,4,81,'0x6586AE'),box(1402,193,4,50,'0x6586AE'),box(1402,254,4,50,'0x6586AE'),
   box(1585,1010,102,3,'0x81A0C0'),
   ...block(title.no,a,64,68),
   label(title.title,156,72,43,col.white,true),
   label('电脑  /  手机','1340-tw',81,28,a),
   box(64,958,6,36,a),
   label(title.sub,88,960,30,col.white),
   label('本地存档  ·  导出与导入','1340-tw',964,24,col.dim)
  ].join(',')+'[wall2]',
  '[desktop]scale=1280:720:flags=lanczos,setsar=1[pc]',
  '[1:v]scale=432:934:flags=lanczos,setsar=1[mobile]',
  '[wall2][pc]overlay=x=64:y=184:shortest=1[pcview]',
  '[pcview][mobile]overlay=x=1420:y=72:shortest=1[base]'
 ]
}
function makeFilter(name,s,e,items){
 const graph=name==='desktop'?split(items[0]):['[0:v]setpts=PTS-STARTPTS[base]']
 let prev='base',count=0
 for(const item of items.filter(k=>k.side!=='split')){
   const {x,y}=placement(item.side),d=fmt(item.end-item.start),offset=fmt(item.start-s)
   const i=count++,end=fmt(offset+d)
   graph.push(card(item,d)+',fade=t=in:st=0:d=0.165:alpha=1,fade=t=out:st='+fmt(d-.2)+':d=0.18:alpha=1,format=yuva420p,setpts=PTS-STARTPTS+'+offset+'/TB[title'+i+']')
   const slide=(item.side==='right'?30:-30)
   graph.push('['+prev+'][title'+i+']overlay=x=\''+x+'+('+slide+')*pow(max(0,1-(t-'+offset+')/0.32),3)\':y='+y+':enable=\'between(t,'+offset+','+end+')\':eof_action=pass:repeatlast=0[stack'+i+']')
   prev='stack'+i
 }
 const flashes=[]
 if(cuts.includes(s)){
   for(const [k,a] of [.087,.052,.025].entries())
     flashes.push(box(0,0,1920,1080,'0xA7FFE6@'+a,'fill','between(n,'+k*2+','+(k*2+1)+')'))
 }
 if(name==='future'){
   const t=fr(53-s)
   for(const [k,a] of [.16,.105,.067,.04,.019].entries())
     flashes.push(box(0,0,1920,1080,'0xFFDB93@'+a,'fill','between(n,'+(t+k*2)+','+(t+k*2+1)+')'))
 }
 graph.push('['+prev+']'+[...flashes,'setsar=1','format=yuv420p'].join(',')+'[v]')
 return graph.join(';\n')+'\n'
}
const outName=t=>file('edit/'+t+'.mp4')
function inspect(path,n){
 const data=probe(path).streams[0]
 assert.equal(data.width,1920);assert.equal(data.height,1080)
 assert.equal(Number(data.nb_frames),n)
 assert.equal(data.avg_frame_rate,'60/1');assert.equal(data.r_frame_rate,'60/1')
 return {frames:n,width:data.width,height:data.height,rate:data.r_frame_rate,codec:data.codec_name}
}
function cut(name,s,e,items){
 const output=outName(name),n=fr(e-s)
 const script=file('edit/'+name+'.ffscript'),tmp=file('edit/'+name+'.part.mp4')
 const graph=makeFilter(name,s,e,items)
 writeFileSync(script,graph)
 const argv=['-threads','2','-i',file(name+'.mp4')]
 inspect(file(name+'.mp4'),n)
 if(name==='desktop'){
   const phone=file('phone.mp4'),stream=probe(phone).streams[0]
   assert.equal(stream.width,780);assert.equal(stream.height,1688);assert.equal(Number(stream.nb_frames),n)
   argv.push('-threads','2','-i',phone)
 }
 console.log('Compositing',name,'·',n,'frames')
 run(ff,[...pre,...argv,'-filter_complex_script',script,'-map','[v]','-an','-frames:v',String(n),'-vsync','0',
   '-c:v','libx264','-preset',preset,'-threads','4','-crf',quality,'-g','120','-bf','3','-pix_fmt','yuv420p',
   '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709','-video_track_timescale','60000',tmp])
 inspect(tmp,n)
 renameSync(tmp,output)
}
function subtitle(t){return new Date(fr(t)*1000/fps).toISOString().slice(11,23).replace('.',',')}
function finish(){
 const list=[],summary=[]
 for(const [name,s,e] of clips){
   summary.push({name,start:s,end:e,...inspect(outName(name),fr(e-s))})
   list.push("file '"+name+".mp4'","duration "+(e-s).toFixed(6))
 }
 const guide=file('edit/sequence.txt')
 writeFileSync(guide,list.join('\n')+'\n')
 const levels=load('loudness.json')
 const gain=fmt(Math.min(-16-Number(levels.input_i),-1.6-Number(levels.input_tp)))
 assert(Number.isFinite(gain)&&Math.abs(gain)<12)
 const temp=file('showcase.part.mp4')
 run(ff,[...pre,'-f','concat','-safe','0','-i',guide,'-i',file('mix.wav'),'-map','0:v:0','-map','1:a:0',
   '-c:v','copy','-c:a','aac','-b:a','224k','-ac','2','-ar','48000','-af','volume='+gain+'dB',
   '-metadata','title=地球 Online · 一生与下一生','-metadata','comment=Real game capture | 60 Hz | Original code-generated music',
   '-movflags','+faststart',temp])
 inspect(temp,duration*fps)
 const data=probe(temp)
 assert.equal(data.streams.length,2);assert.equal(data.streams[1].codec_name,'aac')
 assert(Math.abs(Number(data.format.duration)-duration)<.04)
 mkdirSync('reports',{recursive:true})
 writeFileSync('reports/showcase.srt',titles.map((m,i)=>[String(i+1),subtitle(m.start)+' --> '+subtitle(m.end),m.title,m.sub,''].join('\n')).join('\n'))
 const path=resolve('showcase.mp4')
 renameSync(temp,path)
 // A browser poster only. Extract the settled title from the completed movie.
 mkdirSync('docs',{recursive:true})
 run(ff,[...pre,'-threads','2','-ss','1.6','-i',path,'-frames:v','1','-q:v','2','-threads','1','docs/cover.jpg'])
 json('edit.json',{summary,titleCards:titles.map(m=>({...m,...placement(m.side)})),audioGainDb:gain,quality,preset,sha256:createHash('sha256').update(readFileSync(path)).digest('hex')})
 console.log('Mastered',path,Number(data.format.duration),'seconds,',data.format.size,'bytes')
}
mkdirSync(file('edit'),{recursive:true})
if(cards){
 // Diagnostic typography only. These images are never read by the editor.
 const list=titles.filter(x=>x.side!=='split')
 const graph=list.map((m,i)=>card(m,.05)+',pad=562:170:0:0:color=0x101728[c'+i+']').join(';')+';'+list.map((_,i)=>'[c'+i+']').join('')+'vstack=inputs='+list.length+'[v]'
 run(ff,[...pre,'-filter_complex',graph,'-map','[v]','-frames:v','1','-threads','1',file('edit/typography.png')])
}else if(sample){
 cut('probetake',0,2,[{...titles[1],start:.05,end:1.92}])
}else{
 const selected=process.env.CUTS?.split(',')
 for(const [name,start,end] of clips){
   if(process.argv.includes('--mux')||selected&&!selected.includes(name))continue
   cut(name,start,end,titles.filter(t=>t.start>=start&&t.end<=end))
 }
 if(!process.argv.includes('--segments'))finish()
}
