// Original 120 BPM instrumental, 48 kHz stereo. The score and cue sequences
// come from the same module as the in-game Web Audio player. A small offline
// voice engine adds panning, percussion, a delay return and cut accents.
import {writeFileSync,existsSync} from 'node:fs'
import {cue,musicBar,hz} from '../../src/game/score.ts'
import {load,file,ff,duration,fps,json,run,dry} from './shared.mjs'
const sr=48000,length=sr*duration,pi=2*Math.PI
const stereo=()=>[new Float32Array(length),new Float32Array(length)]
const score=stereo(),effects=stereo(),sweep=stereo()
let state=6419
const noise=()=>{state=Math.imul(1664525,state)+1013904223|0;return state/2147483648}
const lim=x=>Math.min(1,Math.max(0,x))
const fade=(x,r)=>lim(x/r)
const tri=x=>1-4*Math.abs((x+.25)%1-.5)
function tone(bus,at,n,amp=1,stretch=1,detune=1){
  const time=at+n.t,start=Math.round(time*sr),duration=n.d*stretch
  const N=Math.round(sr*duration),attack=(n.attack||.005),type=n.type,pan=n.pan||0
  const a=n.v*amp,gL=a*Math.sqrt((1-pan)*.5),gR=a*Math.sqrt((1+pan)*.5)
  const pitch=n.f*detune
  let phase=0,last=0,low=0
  for(let k=0;k<N;k++){
    const t=k/sr,o=k/N,i=start+k
    if(i>=length)break
    const kick=type==='kick'
    const freq=kick?43+(pitch-43)*Math.exp(-t*36):n.end?pitch*(n.end/pitch)**o:pitch
    phase+=freq/sr
    let envelope=fade(t,attack)*Math.exp(-(kick?4.8:type==='hat'?4.25:4.5)*o)*fade(duration-t,.012)
    let v
    if(type==='hat'){
      const w=noise(),hi=w-last
      low+=.62*(w-low);last=w
      v=n.f>4000?hi*.67:(w-low)*1.45+Math.sin(phase*pi)*.10
    }else if(type==='triangle')v=tri(phase)
    else if(type==='square')v=.81*Math.tanh(Math.sin(pi*phase)*4)
    else if(type==='sawtooth')v=.55*tri(phase)+.24*Math.sin(phase*pi*2)+.15*Math.sin(phase*pi*3)
    else v=Math.sin(phase*pi)
    if(i<0)continue
    bus[0][i]+=gL*v*envelope
    bus[1][i]+=gR*v*envelope
  }
}
function wash(at,d,f,amp,pan=0){
  const first=Math.round(at*sr),l=amp*Math.sqrt((1-pan)/2),r=amp*Math.sqrt((1+pan)/2)
  for(let j=0;j<d*sr;j++){
    const i=first+j,t=j/sr
    if(i<0||i>=length)continue
    const v=Math.sin(pi*t*f+.17*Math.sin(2.1*t))+.13*Math.sin(pi*2*t*f*1.001)
    const duck=.72+.28*fade(t%.5,.15)
    const e=v*fade(t,.26)*fade(d-t,.55)*duck
    score[0][i]+=l*e;score[1][i]+=r*e
  }
}
function transition(at,amount,width=.56){
  const begin=Math.round((at-width)*sr)
  let lo=0,lo2=0,old=0
  for(let i=0;i<=width*sr*1.62;i++){
    const q=i/(width*sr),k=begin+i
    if(k<0||k>=length)continue
    const f=q<1?q:1-(q-1)*1.55
    const p=lim(q*.64)
    const u=noise()
    lo+=(u-lo)*(.036+f**3*.75)
    lo2+=(u-lo2)*(.005+f**3*.27)
    const wave=(lo-lo2)*.9+(u-old)*.028
    old=u
    const v=wave*amount*.34*f**2
    sweep[0][k]+=v*(1-p);sweep[1][k]+=v*p
  }
  tone(sweep,at,{t:0,f:116,d:.38,v:.19*amount,type:'kick'})
  for(const [j,f] of [74,81,86].entries())tone(sweep,at,{t:j*.042,f:hz(f),d:.26,v:.018*amount,type:'triangle',pan:(j-1)*.6})
}
const cuts=[4,8,14,18,22,29,34,39,46,50,53,56,62,68,76]
for(const t of cuts)transition(t,[4,18,29,46,53,62,68,76].includes(t)?.91:.54,t===53?1.1:.52)
for(let bar=0;bar<duration/2;bar++){
  const at=bar*2,part=bar%8
  const space=at===0||at===12||at===44||at===54||at===60||at>=76
  const level=at===0||at===2||at===12||at===30||at===32||at===54||at===68||at===70||at>=78?0:space?1:2
  const notes=musicBar(bar,level)
  const root=notes[4].f
  for(const [k,n] of notes.entries()){
    const pad=k<4,other=k<8
    if(pad){
      wash(at+n.t,2.32,n.f,.013,n.pan)
      wash(at+n.t,2.38,n.f*(k%2?1.002:.998),.006,-n.pan)
    }
    if(at>=78)continue
    const lead=k>=24&&n.type!=='hat'&&n.type!=='kick'
    const alter=at>=16&&at<32&&lead&&n.f>300
    const strength=space?.84:1
    tone(score,at,n,strength*(other?1.12:lead?.86:1),pad?1.12:1,alter?.5:1)
    if(lead&&n.type==='triangle'&&at>=46&&at<54)tone(score,at+.017,{...n,pan:-.35,type:'sine'},.31,1.45,2.002)
  }
  if(at<78){
    wash(at,2.13,root,.028)
    if(!space&&at!==2){
      for(const k of [.25,.625,1.25,1.75])tone(score,at,{t:k,d:.22,f:root*(k>1?1.5:1),v:.052,type:'sawtooth'},1.07)
      if(part===7||part===3)for(let k=0;k<4;k++)tone(score,at,{t:1.5+k*.125,d:.08,f:3760,v:.026+.009*k,type:'hat',pan:k%2?.25:-.25})
    }
  }
}
for(const [i,m] of [38,45,50,54,57,62,66,69,74].entries()){
  wash(78+i*.018,1.92-i*.024,hz(m),i<2?.042:.016,(i%3-1)*.48)
  tone(score,78,{t:i*.043,f:hz(m),v:.063,d:1.05,type:'triangle',pan:(i-4)*.15})
}
for(let j=0;j<18;j++){
  const at=50+j*.155
  tone(sweep,at,{t:0,d:.185,f:hz([62,66,69,74,76,78][j%6]+Math.floor(j/6)*5),v:.019+j*.001,type:'triangle',pan:Math.sin(j)*.6})
}
const sounds=[]
for(const side of ['pc','phone']){
  if(dry&&!existsSync(file(side+'-capture.json')))continue
  const data=load(side+'-capture.json')
  if(!dry&&data.errors.length)throw Error('Failed capture: '+side)
  for(const {at,name} of data.cues){
    if(at<0||at>=duration*fps)continue
    const mobile=side==='phone'
    const when=at/fps
    const amp=(['page','plus','minus','tap'].includes(name)?1.56:1.22)*(mobile?.84:1)
    for(const note of cue(name)){
      const pan=(note.pan||0)+(mobile?.44:when>=68&&when<76?-.32:0)
      tone(effects,when,{...note,pan},amp,1.33)
    }
    sounds.push({side,at,name,sample:Math.round(when*sr)})
  }
  for(const e of data.events){
    if(e.at<0||e.at>=duration*fps)continue
    tone(effects,e.at/fps,{t:0,f:1120,end:160,d:.042,v:.061,type:'sine',attack:.001,pan:side==='phone'?.47:0})
    tone(effects,e.at/fps,{t:.0004,f:5100,d:.022,v:.036,type:'hat',attack:.001})
  }
}
sounds.sort((a,b)=>a.at-b.at)
function stereoReturn(bus,delay,mix){
  const n=Math.floor(delay*sr)
  for(let i=n;i<length;i++){
    bus[0][i]+=bus[1][i-n]*mix
    bus[1][i]+=bus[0][i-n]*mix
  }
}
stereoReturn(score,.375,.144);stereoReturn(score,.179,.075)
stereoReturn(effects,.166,.175);stereoReturn(effects,.375,.095)
const pcm=Buffer.alloc(44+length*4)
pcm.write('RIFF');pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16)
pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(2,22);pcm.writeUInt32LE(sr,24);pcm.writeUInt32LE(sr*4,28)
pcm.writeUInt16LE(4,32);pcm.writeUInt16LE(16,34);pcm.write('data',36);pcm.writeUInt32LE(length*4,40)
let peak=0,ss=0,fxEnergy=0,totalEnergy=0
for(let i=0;i<length;i++){
  const t=i/sr,fadeIn=fade(t,.126),fadeOut=fade(duration-t,1.15)
  const v=fadeIn*fadeOut
  const duck=.95-.24*lim((Math.max(Math.abs(effects[0][i]),Math.abs(effects[1][i]))-.012)*8)
  for(let k=0;k<2;k++){
    const sum=score[k][i]*duck+effects[k][i]*1.21+sweep[k][i]
    const sample=.91*Math.tanh(sum*3.38)*v
    ss+=sample**2;peak=Math.max(peak,Math.abs(sample));fxEnergy+=effects[k][i]**2;totalEnergy+=sum**2
    pcm.writeInt16LE(Math.round(sample*32766),44+i*4+k*2)
  }
}
writeFileSync(file('mix.wav'),pcm)
const info={sampleRate:sr,channels:2,duration,bpm:120,peakDb:20*Math.log10(peak),rmsDb:10*Math.log10(ss/(2*length)),effectsProportion:fxEnergy/totalEnergy,cuts,sounds}
json('mix.json',info)
console.log('Mix',info.rmsDb.toFixed(1),'dB RMS, peak',info.peakDb.toFixed(1),'dB,',sounds.length,'in-game cues.')
const scan=run(ff,['-hide_banner','-i',file('mix.wav'),'-af','loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json','-f','null','-'],false).stderr
const levels=JSON.parse(scan.slice(scan.lastIndexOf('{')))
json('loudness.json',levels)
console.log('Integrated loudness',levels.input_i,'LUFS, true peak',levels.input_tp,'dBTP')
