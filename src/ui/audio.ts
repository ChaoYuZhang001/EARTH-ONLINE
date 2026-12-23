import { cue, musicBar, type Cue, type Tone } from '../game/score.ts'
let ctx:AudioContext|undefined, sound=true, music=false, next=0,bar=0, timer=0
let musicOut:GainNode|undefined, main:GainNode|undefined
function initialize(){
  if(!ctx){
    ctx=new AudioContext()
    main=ctx.createGain();main.gain.value=.7;main.connect(ctx.destination)
    musicOut=ctx.createGain();musicOut.gain.value=music?.42:0;musicOut.connect(main)
  }
  if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
  return ctx
}
function synth(c:AudioContext,out:GainNode,tones:Tone[],at=c.currentTime){
  for(const n of tones){
    const o=c.createOscillator(),v=c.createGain(),start=at+n.t
    o.type=n.type==='hat'||n.type==='kick'?'sine':n.type
    o.frequency.setValueAtTime(n.f,start)
    if(n.end)o.frequency.exponentialRampToValueAtTime(n.end,start+n.d)
    v.gain.setValueAtTime(0,start);v.gain.linearRampToValueAtTime(n.v,start+(n.attack??.004))
    v.gain.exponentialRampToValueAtTime(.0001,start+n.d)
    o.connect(v)
    if(n.pan&&c.createStereoPanner){const pan=c.createStereoPanner();pan.pan.value=n.pan;v.connect(pan);pan.connect(out)}else v.connect(out)
    o.start(start);o.stop(start+n.d+.01)
  }
}
function schedule(){
  if(!ctx||!musicOut||!music||!sound)return
  if(next<ctx.currentTime)next=ctx.currentTime+.04
  if(next<ctx.currentTime+.35){synth(ctx,musicOut,musicBar(bar++),next);next+=2}
}
export function ping(name:Cue='tap'){
  if(!sound)return
  // Let local capture tools time the same original instrument voices against live input.
  window.dispatchEvent(new CustomEvent('earth-cue',{detail:name}))
  try{
    const c=initialize()
    synth(c,main!,cue(name))
    if(music&&!timer){schedule();timer=window.setInterval(schedule,225)}
  }catch{ /* Web Audio is optional in silent or restricted browsers */ }
}
export function setAudio(on:boolean,bgm:boolean){
  sound=on;music=bgm
  if(main)main.gain.value=on?.7:0
  if(musicOut)musicOut.gain.value=bgm?.42:0
  if(!sound||!music){clearInterval(timer);timer=0}
}
