import { Pixel, mix } from './pixels.ts'

export type Sky='sunset'|'dusk'|'night'|'blossom'|'summer'
export function skyFor(region:number,month:number,weather:number):Sky {
  if(weather===0)return 'dusk'
  if(weather===2||weather===6&&month%2===0)return 'night'
  const offset=region===2||region===6?6:0
  const m=(month-1+offset)%12+1
  if(m===4||m===3)return 'blossom'
  if(m===6||m===7)return 'summer'
  if(m===12||m===1)return 'dusk'
  return 'sunset'
}
export function snowing(region:number,month:number,weather:number){
  return [0,1,3,5].includes(region)&&[12,1,2].includes(month)&&weather<=3
}
// Alternate lighting is applied once to the static pixel layers, never to UI text.
// The fixed silhouettes share their exact composition in every lighting condition.
export function light(p:Pixel,mode:Sky,foreground=false){
  if(mode==='sunset')return
  const data=p.c.getImageData(0,0,p.w,p.h),pixels=data.data
  const night=mode==='night'||mode==='dusk'
  for(let y=0;y<p.h;y++){
    for(let x=0;x<p.w;x++){
      const i=(x+y*p.w)*4
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
      if(!pixels[i+3])continue
      const moon=!foreground&&(x-398)**2+(y-80)**2<21**2
      // Recognize lit windows by the exact swatches used in the building sprites.
      // A brightness threshold alone would also give orange clouds the same color.
      const warm=(r<<16)+(g<<8)+b
      const electric=warm===0xff975f||warm===0xf78a67||warm===0xffc574||warm===0xffe497||
        warm===0xffb161||warm===0xffdb88||warm===0xffb467||warm===0xffb55f||warm===0xffdd8c
      if(night){
        const dusk=mode==='dusk',d=+dusk
        const value=(r*.34+g*.49+b*.17)/255
        const halo=Math.max(0,1-((x-398)**2/9300+(y-80)**2/8200))
        if(electric||moon){
          pixels[i]=moon?218:248;pixels[i+1]=moon?245:181;pixels[i+2]=moon?255:116
        }else if(r>180&&g>100&&y>130&&!foreground){
          pixels[i]=r*.44;pixels[i+1]=g*.8;pixels[i+2]=b*.6+125
        }else if(foreground){
          pixels[i]=r*(.38+.22*d)+5
          pixels[i+1]=g*(.49+.19*d)+5
          pixels[i+2]=b*.93+4
          if(r>206){pixels[i]=r*.94;pixels[i+1]=g*.85;pixels[i+2]=b*.94}
        }else{
          const scatter=value*value
          pixels[i]=6+(85+d*136)*scatter+r*.037+19*halo
          pixels[i+1]=13+(111+d*37)*scatter+b*.052+28*halo
          pixels[i+2]=34+(115+d*40)*scatter+b*.29+27*halo
        }
      }else if(mode==='blossom'){
        const flower=foreground&&y>80&&g>43&&g>=r*.81&&b<g*1.1
        if(flower){
          pixels[i]=r*1.8+58;pixels[i+1]=g*.92+9;pixels[i+2]=b*1.1+46
        }else{
          pixels[i]=r*1.01+g*.06;pixels[i+1]=g*.98+b*.03;pixels[i+2]=Math.max(b,r*.58)+r*.16
        }
      }else{
        if(!foreground&&y<127&&(r>100&&b>g*.72||r>234)){
          const glow=1-Math.min(1,Math.hypot((x-398)/176,(y-80)/75))
          pixels[i]=r*.69+g*.16+glow*45;pixels[i+1]=g*.96+b*.21+15;pixels[i+2]=b*.93+g*.23+12
        }else{
          pixels[i]=r*.93;pixels[i+1]=g*1.095;pixels[i+2]=b*1.06
        }
      }
    }
  }
  p.c.putImageData(data,0,0)
  if(night&&!foreground) {
    p.halo(398,80,78,'#90dfff',.33)
    p.orb(398,80,20,20,'#d6faff')
    p.orb(393,77,16,16,'#f5feff')
    p.orb(405,69,4,2,'#b4dfea');p.orb(403,71,3,3,'#b4dfea')
    p.orb(391,86,5,4,'#cfedf1');p.orb(396,89,4,2,'#cfedf1');p.orb(400,81,2,2,'#c9eaf6')
    p.r(373,91,30,1,'#a9c2da');p.r(377,93,43,1,'#87a5c8')
    for(let i=0;i<122;i++){
      const x=p.n(130,665),y=p.n(0,56)
      p.dot(x,y,p.pick(['#f4dfee','#d9c9eb','#78acdc','#6681e9']))
    }
    p.rng=28431
    for(let i=0;i<92;i++) {
      const x=p.n(115,686),y=p.n(130,158)
      const c=Math.abs(x-398)<32?'#c0d6e4':p.pick(['#ffb272','#65bfee','#858ff7'])
      p.r(x,y,p.n(1,8),1,c+'ad')
    }
  }
  if(night&&foreground)p.halo(635,53,43,'#ffd050',.39)
}
export function seasonMotion(p:Pixel,mode:Sky,snow:boolean,t:number) {
  p.rng=558447
  if(mode==='night'||mode==='dusk') {
    for(let i=0;i<90;i++) {
      const x=p.n(167,652),y=p.n(2,57)
      if(Math.sin(t*.003+i*119)>.6){
        p.dot(x,y,'#fffdd5')
        if(i%7===0){p.line(x-1,y,x+1,y,'#fffddb');p.line(x,y-1,x,y+1,'#fffddb')}
      }
    }
    const offset=t%8700
    if(offset<1200) {
      const x=301+offset*.128,y=54-offset*.047
      p.line(x-17,y+6,x,y,'#b5bfe880')
      p.r(x,y,2,1,'#fff9d1')
    }
  }
  if(snow||mode==='blossom'){
    for(let i=0;i<(snow?200:65);i++){
      const x=(p.n(0,p.w)+Math.sin(t*.001+i)*9+t*(snow?.003:.013))%p.w
      const y=(p.n(0,p.h)+t*(.006+p.f()*.016))%p.h
      p.r(x,y,i%4===0?2:1,1,snow?'#e4f4ffd2':p.pick(['#ffb3ce','#f199b1','#ffdfd8']))
    }
  }
}
export function localLandmark(p:Pixel,region:number){
  const ink='#52436c',wall='#8b5574',glow='#ffb467'
  if(region===3){
    // Clock tower and a riverside observation wheel.
    for(const r of [33,31])for(let i=0;i<230;i++)p.dot(566+r*Math.sin(i*.0314),78+r*Math.cos(i*.0314),wall)
    for(let j=0;j<16;j++){
      const x=Math.round(566+33*Math.cos(j*Math.PI/8)),y=Math.round(78+33*Math.sin(j*Math.PI/8))
      p.line(566,78,x,y,wall);p.r(x-1,y-1,4,3,ink);p.r(x-1,y-1,3,1,glow)
    }
    p.line(566,76,552,114,ink,2);p.line(566,76,580,114,ink,2)
    p.r(606,57,18,68,wall);p.r(618,58,6,66,ink)
    p.path([[603,56],[626,56],[615,31]],ink);p.r(615,21,1,16,ink)
    p.r(606,55,18,2,glow);p.r(606,76,18,2,ink)
    p.orb(614,66,8,8,ink);p.orb(614,66,6,6,'#ffcd82')
    p.line(614,66,613,61,ink);p.line(614,66,618,66,ink)
    for(let j=0;j<4;j++)p.r(607+j*4,80,1,26,glow)
  }else if(region===2){
    for(let i=454;i<658;i++){
      const h=108-51*Math.exp(-(((i-536)/24)**2))-36*Math.exp(-(((i-592)/29)**2))
      const side=(i<536||i>569&&i<592)
      const n=Math.sin(i*.13)*.09+Math.cos(i*.39)*.07
      for(let y=Math.floor(h);y<118;y++){
        const edge=y<h+2, band=Math.floor((y+Math.cos(i*.26)*3)/7)%4
        const v=(side?.36:.05)+(118-y)*.005+n+band*.028
        p.dot(i,y,edge&&side?'#e48781':mix('#37335d','#a66478',v))
      }
      if(i%6===0)p.r(i,113-(i%8),3,1,glow)
    }
    p.line(531,54,638,84,ink);p.line(534,55,640,84,ink)
    for(let j=0;j<2;j++){p.r(566+j*41,65+j*11,9,6,ink);p.r(567+j*41,66+j*11,6,2,glow)}
  }else if(region===4){
    p.r(529,75,73,49,wall)
    for(let i=0;i<3;i++){
      const x=536+i*29
      p.r(x-5,64,11,53,ink);p.r(x-5,64,2,49,glow)
      p.orb(x,63,6,5,wall);p.line(x,50,x,60,ink)
    }
    p.orb(565,79,16,13,wall)
    p.r(552,80,26,38,wall);p.r(555,94,20,24,ink);p.orb(565,93,10,9,ink)
    p.r(549,79,32,2,glow)
  }else if(region===6) {
    // Layered harbour shells.
    for(let i=0;i<4;i++){
      const x=508+21*i,h=i===1?39:i===2?31:22
      p.path([[x,114],[x-9,114-h],[x+6,114-h+6],[x+29,114]],'#ffcc9d')
      p.path([[x,114],[x-5,114-h+4],[x+10,114-h+14],[x+15,114]],'#a56a86')
      p.line(x-8,115-h,x+7,114,glow)
    }
    p.r(498,114,101,5,ink);p.r(505,114,91,1,glow)
  }else if(region===7) {
    p.r(549,49,20,64,ink)
    for(let j=0;j<18;j++){p.r(547,53+3*j,24,1,wall);p.r(548,53+3*j,7,1,glow)}
    p.orb(559,49,14,4,ink);p.orb(559,45,16,3,wall);p.r(546,43,25,1,glow)
    p.line(559,24,559,44,ink)
    for(let j=0;j<5;j++)p.line(510+j*9,112,538,78,wall,2)
  }
}
