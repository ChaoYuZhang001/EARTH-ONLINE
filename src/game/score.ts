// Note lengths, envelopes and timbres are shared by the Web Audio player and the
// offline soundtrack renderer used for the showcase.
export type Voice='sine'|'triangle'|'square'|'sawtooth'|'hat'|'kick'
export interface Tone {t:number;f:number;d:number;v:number;type:Voice;end?:number;attack?:number;pan?:number}
export const hz=(m:number)=>440*Math.pow(2,(m-69)/12)
export type Cue='tap'|'plus'|'minus'|'page'|'event'|'advance'|'good'|'bad'|'reveal'|'save'|'ending'|'magic'
export function cue(name:Cue):Tone[] {
  const tunes:Record<Cue,number[]>={
    tap:[76],plus:[72,79],minus:[69,64],page:[67,74,79],event:[62,69,76,81],advance:[55,62,67,74],good:[67,71,74,79],
    bad:[64,61,55],reveal:[62,66,69,73,78,81],save:[72,76,79],ending:[71,69,66,62,57,62],magic:[50,57,62,66,69,74,78,81,86]
  }
  const fast=['tap','plus','minus','page'].includes(name),gap=fast?.041:name==='ending'?.16:.079
  return tunes[name].flatMap((m,i):Tone[]=>[
    {t:i*gap,f:hz(m),d:fast?.086:.24,v:fast?.052:.082,type:'triangle'},
    {t:i*gap+.006,f:hz(m+12),d:fast?.046:.19,v:.011,type:'square',pan:.23},
  ])
}
export const beat=.5
const progression=[[50,57,62,66,69],[45,52,57,61,64],[47,54,59,62,66],[43,50,55,59,62],[50,54,57,62,66],[45,52,57,61,64],[43,50,55,59,64],[45,52,57,62,64]]
const melody=[[78,76,74,69,71],[73,69,64,66,69],[71,74,78,81,76],[74,71,69,66,64],[66,69,74,76,78],[81,76,73,69,76],[79,78,74,71,69],[73,74,76,69,74]]
export function musicBar(bar:number,level=1):Tone[]{
  const chord=progression[bar%8],seq=melody[bar%8],out:Tone[]=[]
  const note=(t:number,m:number,d:number,v:number,type:Voice='triangle',pan=0,attack=.009)=>{
    out.push({t:beat*t,d:d*beat,f:hz(m),v,type,pan,attack})
  }
  chord.slice(1).forEach((m,j)=>note(j*.028,m,4.1,.024,'sine',j%2?.6:-.6,.135))
  note(0,chord[0]-12,1.48,.088,'triangle')
  note(1.54,chord[1]-12,.36,.06)
  note(2,chord[0]-12,1.3,.08)
  note(3.42,chord[0],.44,.055)
  for(let j=0;j<8;j++){
    const m=chord[[2,3,4,3,1,2,3,2][j]]+12
    note(j*.5,m,.55,.024,'triangle',j%2===0?-.5:.5)
    note(j*.5+.21,m,.49,.006,'square',j%2===0?.62:-.62)
  }
  if(level>0){
    const timing=bar%2===0?[0,.74,1.5,2,3]:[0,1,1.75,2.5,3.5]
    seq.forEach((m,k)=>{
      const d=k===4?.68:timing[k+1]-timing[k]+.04
      note(timing[k],m,d,.054,'triangle',0,.022)
      note(timing[k],m,d*.8,.013,'square',.03,.027)
      note(timing[k]+.39,m+.025,d,.016,'sine',.32)
    })
  }
  if(level>1){
    for(const x of (bar%2?[0,1.5,2,3.5]:[0,2,2.75]))out.push({t:x*beat,d:.19,f:124,end:43,v:.18,type:'kick'})
    for(let j=0;j<8;j++)out.push({t:j*.25,d:j%2===0?.053:.085,f:5400,v:j%2?.044:.019,type:'hat',pan:-.21})
    for(const x of [1,3]){
      out.push({t:x*beat,d:.135,f:176,end:98,v:.062,type:'sine'})
      out.push({t:x*beat,d:.142,f:2150,v:.091,type:'hat'})
    }
  }
  return out
}
