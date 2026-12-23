// Validate the actual mux, decoding every frame and correlating AAC audio with
// the original stereo render. The diagnostic stills below are outputs only.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { ff,fp,file,load,run,probe,duration,fps,fr,clips } from './shared.mjs'

const src=resolve('showcase.mp4'), metadir='reports/'
mkdirSync(metadir,{recursive:true})
const write=(name,v)=>writeFileSync(metadir+name+'.json',JSON.stringify(v,null,2)+'\n')
const pp=probe(src)
pp.format.filename='showcase.mp4'
write('showcase-ffprobe',pp)
const [v,a]=pp.streams
assert.equal(pp.streams.length,2)
assert.equal(v.codec_name,'h264')
assert.equal(v.width,1920);assert.equal(v.height,1080)
assert.equal(v.pix_fmt,'yuv420p')
assert.equal(v.avg_frame_rate,'60/1');assert.equal(v.r_frame_rate,'60/1')
assert.equal(v.color_space,'bt709')
assert.equal(+v.nb_frames,fr(duration))
assert.equal(a.codec_name,'aac');assert.equal(a.channels,2);assert.equal(+a.sample_rate,48000)
for(const stream of [v,a]){
  assert(Math.abs(Number(stream.start_time))<1/fps)
  assert(Math.abs(Number(stream.duration)-duration)<.024)
}
assert(Math.abs(+pp.format.duration-duration)<.024)
assert(duration>=45&&duration<=90)
const buf=readFileSync(src),sha256=createHash('sha256').update(buf).digest('hex')
assert(buf.indexOf('moov')>0&&buf.indexOf('moov')<buf.indexOf('mdat'),'fast start missing')
console.log('ffprobe:',v.width+'×'+v.height,v.codec_name,v.r_frame_rate,'fps',v.nb_frames,'frames',a.codec_name,a.sample_rate,'Hz stereo',pp.format.duration,'seconds')
const raw=run(fp,['-v','error','-show_packets','-select_streams','v:0','-show_entries','packet=pts_time,duration_time,size','-of','json',src],false)
const pts=JSON.parse(raw.stdout).packets.sort((a,b)=>+a.pts_time-b.pts_time)
assert.equal(pts.length,fr(duration))
let maxDeviation=0
for(const [i,p] of pts.entries()){
  maxDeviation=Math.max(maxDeviation,Math.abs(+p.pts_time-i/fps))
  assert(+p.size>0)
  assert(Math.abs(+p.duration_time-1/fps)<.000002)
}
assert(maxDeviation<.000002)
const edit=load('edit.json'),mix=load('mix.json'),pc=load('pc-capture.json'),phone=load('phone-capture.json')
assert.equal(sha256,edit.sha256)
for(const {x,y,w,h,start,end} of edit.titleCards){
  assert(x>=40&&y>=40&&x+w<=1880&&y+h<=1040&&start>=0&&end<=duration)
}
for(const [side,log] of [['pc',pc],['phone',phone]]){
  assert.deepEqual(log.errors,[])
  for(const cue of log.cues.filter(c=>c.at>=0&&c.at<duration*fps)){
    const m=mix.sounds.find(k=>k.side===side&&k.name===cue.name&&k.at===cue.at)
    assert(m&&m.sample===cue.at*800,'Missing or displaced cue '+side+' '+JSON.stringify(cue))
  }
}
const sourceClips=[]
for(const [name,start,end] of [...clips,['phone',68,76]]){
  const videoPath=file(name+'.mp4')
  const data=probe(videoPath).streams[0]
  const captured=(name==='phone'?phone:pc).clips.find(c=>c.name===name)
  const hash=createHash('sha256').update(readFileSync(videoPath)).digest('hex')
  assert.equal(hash,captured.sha256,name+' changed after it was recorded')
  assert.equal(data.avg_frame_rate,'60/1')
  assert.equal(+data.nb_frames,fr(end-start))
  sourceClips.push({name,start,end,width:data.width,height:data.height,frames:+data.nb_frames,sha256:hash})
}
const frameCount=sourceClips.reduce((a,b)=>a+b.frames,0)
assert.equal(frameCount,5280)
const result=pc.trace.find(e=>e.type==='result')
assert(result&&result.title==='大器晚成'&&result.age.includes('90 岁'))
const right=phone.trace.filter(v=>v.type==='swipe'&&v.delta>0)
assert.equal(right.length,1)
assert(pc.events.some(e=>e.name==='再来一首'))
assert(pc.trace.some(e=>e.type==='observed'&&e.view?.[1]?.includes('魅力 +3')))
assert(phone.trace.some(e=>e.type==='observed'&&e.view?.[1]?.includes('亲密度 +5')))
assert(phone.trace.some(e=>e.type==='swipe'&&e.delta<0))
write('showcase-actions',{pc,phone,sourceClips,edit,mix})
console.log('Frames and cues validated. Checking every frame for decode errors, black frames or stalled video.')
const dPath=file('decoded-diff.txt'),pcmPath=file('decoded-s16le.bin')
const code=run(ff,['-nostdin','-y','-hide_banner','-nostats','-xerror','-threads','3','-filter_threads','2','-i',src,
  '-map','0:v:0','-vf',"scale=480:270:flags=area,format=yuv420p,blackdetect=d=0.015:pix_th=0.016:pic_th=0.985,freezedetect=n=-70dB:d=1.25,signalstats,metadata=mode=print:key=lavfi.signalstats.YDIF:file='"+dPath+"'",
  '-vsync','0','-f','null','-',
  '-map','0:a:0','-c:a','pcm_s16le','-ac','2','-ar','48000','-f','s16le',pcmPath,
  '-map','0:a:0','-af','silencedetect=n=-55dB:d=0.6,loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json','-f','null','-'],false)
writeFileSync(file('decode.log'),code.stderr)
const scan=code.stderr
const levels=JSON.parse(scan.slice(scan.lastIndexOf('{')))
const lines=scan.split('\n')
const black=lines.filter(l=>l.includes('black_start:'))
const stalled=lines.filter(l=>l.includes('freeze_start:'))
const silence=lines.filter(l=>l.includes('silence_start:'))
const differences=readFileSync(dPath,'utf8').split('\n').filter(l=>l.includes('YDIF=')).map(l=>Number(l.split('=')[1]))
assert.equal(differences.length,fr(duration))
let contiguous=0,longest=0,stillAt=0
for(let i=1;i<differences.length;i++){
  if(differences[i]===0)contiguous++
  else contiguous=0
  if(contiguous>longest){longest=contiguous;stillAt=i-longest}
}
const decoded=readFileSync(pcmPath),wave=readFileSync(file('mix.wav'))
const master=new Int16Array(wave.buffer,wave.byteOffset+44,(wave.length-44)/2)
const recorded=new Int16Array(decoded.buffer,decoded.byteOffset,decoded.length/2)
assert.equal(master.length,duration*48000*2)
assert(Math.abs(recorded.length-master.length)<=2048)
function correlate(at){
  // Dot products over 160 ms straddling each cue. A positive lag denotes late audio.
  const start=fr(at)*800-1400
  function r(delay,step){
    let xy=0,x2=0,y2=0
    for(let i=start;i<start+7680;i+=step){
      const x=master[i*2]+master[i*2+1],j=2*(i+delay),y=recorded[j]+recorded[j+1]
      xy+=x*y;x2+=x*x;y2+=y*y
    }
    return xy/Math.sqrt(x2*y2)
  }
  let best=-1,lag=0
  for(let i=-1728;i<=1728;i+=4){
    const score=r(i,13)
    if(score>best){best=score;lag=i}
  }
  const coarse=lag
  best=-1
  for(let i=coarse-6;i<=coarse+6;i++){
    const score=r(i,1)
    if(score>best){best=score;lag=i}
  }
  return {atSeconds:at,lagSamples:lag,lagMs:lag/48,correlation:Number(best.toFixed(6))}
}
const correlation=[3.5,8.1,18,25.36,37.63,43.94,50.13,56,63.78,69.75,72.42,76.08].map(correlate)
const cueFrames=[...new Set([...mix.sounds.map(c=>c.at),...mix.cuts.map(fr)])].sort((a,b)=>a-b)
const everyCue=cueFrames.map(frame=>({frame,...correlate(frame/fps)}))
const report={
  file:'showcase.mp4',bytes:buf.length,sha256,streamable:true,sourceBrowser:pc.engine,rawFrames:frameCount,sourceClips,
  pcInteractions:pc.events.length,phoneInteractions:phone.events.length+phone.trace.filter(x=>x.type==='swipe').length,
  gameCues:mix.sounds.length,transitionBeats:mix.cuts.length,titleCards:edit.titleCards.length,result,errors:[...pc.errors,...phone.errors],
  video:{codec:v.codec_name,dimensions:[v.width,v.height],fps:v.avg_frame_rate,frames:+v.nb_frames,duration:+v.duration,
    decodedFrames:differences.length,maxTimestampErrorMs:maxDeviation*1000,black,stalled,longestExactDuplicateRun:longest,duplicateRunAt:stillAt/fps},
  audio:{codec:a.codec_name,channels:a.channels,rate:+a.sample_rate,start:+a.start_time,duration:+a.duration,integratedLUFS:+levels.input_i,truePeakDb:+levels.input_tp,silence,correlation,everyCue},
}
console.log('Measured',JSON.stringify(report.video),levels.input_i,'LUFS,',levels.input_tp,'dBTP, max lag samples',Math.max(...correlation.map(c=>Math.abs(c.lagSamples))))
write('showcase',report)
assert.deepEqual(black,[]);assert.deepEqual(stalled,[]);assert.deepEqual(silence,[])
assert(longest<fps*1.25)
assert(+levels.input_tp<0&&+levels.input_i>-24&&+levels.input_i<-10)
for(const c of [...correlation,...everyCue]){assert(Math.abs(c.lagSamples)<=48&&c.correlation>.94,JSON.stringify(c))}
console.log(everyCue.length,'distinct cue/transition frames tested for AV timing')
report.passed=true
write('showcase',report)
console.log('Master checks passed.')
