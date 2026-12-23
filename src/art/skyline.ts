import {localLandmark} from './seasons.ts'
// Hand-composed at native pixel resolution. No texture files, web sprites or image data.
import { Pixel, mix, surface } from './pixels.ts'
export const SCENE_W=768, SCENE_H=192
const W=SCENE_W,H=SCENE_H
function cloud(p:Pixel,x:number,y:number,w:number,h:number,depth:number){
  // Build a staircase silhouette with several billows, then stack reflected light bands.
  const palette=depth===0?['#ffb48e','#ffdec1','#fff4be','#ffeabc']:depth===1?['#da8390','#f79a81','#ffba83','#ffdd95']:['#786cb4','#b375ae','#ff9184','#ffcf93']
  const lobes=Array.from({length:Math.floor(w/7)+2},()=>{
    const i=p.f(), k=(1-Math.abs(i-.5)*1.82)
    return [i*w,(.18+p.f()*.64)*h*k,(.04+p.f()*.11)*w]
  })
  for(let i=0;i<w;i++){
    let height=0
    for(const [cx,hh,r] of lobes)height=Math.max(height,hh*Math.sqrt(Math.max(0,1-((i-cx)/r)**2)))
    const q=Math.max(0,Math.round(height)),offset=Math.floor((i-w/2)*-.027)
    if(q>0){
      const yy=y+offset
      p.r(x+i,yy-q,1,q,palette[0])
      const light=Math.max(1,Math.round(q*.45+(Math.sin(i*.21)+Math.sin(i*.08))*h*.07))
      p.r(x+i,yy-light,1,light,palette[1])
      p.r(x+i,yy-Math.max(1,Math.round(q*.16)),1,Math.max(1,Math.round(q*.16)),palette[2])
      if(q>3)p.dot(x+i,yy-1,palette[3])
    }
  }
  for(let j=0;j<w/7;j++){
    const xx=x+p.n(-15,w-4),yy=y+p.n(-2,3)-Math.floor((xx-x-w/2)*.027)
    p.r(xx,yy,p.n(2,Math.max(6,Math.round(w/5))),1,p.pick(palette.slice(1)))
  }
}
function sky(p:Pixel) {
  const grad=[[0,'#39589b'],[23,'#7177bd'],[46,'#ce87b6'],[69,'#fc9486'],[96,'#ffbe74'],[126,'#ffe392']] as const
  for(let y=0;y<130;y++){
    const idx=Math.max(1,grad.findIndex(s=>s[0]>=y)),[n,c]=grad[idx-1],[end,b]=grad[idx]
    p.r(0,y,W,1,y>126?'#ffe392':mix(c,b,(y-n)/(end-n)))
  }
  p.halo(412,86,260,'#ff9364',.9)
  p.halo(388,88,105,'#ffd168',.77)
  for(let j=0;j<74;j++) {
    const x=p.n(0,W), y=p.n(3,87)
    p.r(x,y,p.n(2,33),1,y<40?'#ffc6e133':'#fff5d948')
  }
  for(let j=0;j<60;j++){
    const x=p.n(0,W),y=p.n(0,47)
    if(p.f()<.11)p.line(x,y-1,x,y+1,'#ffe7c0b9')
    p.dot(x,y,'#fff5dd')
  }
  // Thin jet trails above the cloud shelf.
  p.line(237,55,336,20,'#ffebce7a');p.line(272,44,336,21,'#fff2d999')
  p.line(310,31,336,21,'#fff4c7')
  p.line(459,39,565,0,'#f6c2bd82')
  p.line(593,49,709,16,'#ffdbbb7a')
  cloud(p,0,45,157,57,2);cloud(p,65,55,175,40,2);cloud(p,185,37,100,19,2)
  cloud(p,175,67,106,30,1);cloud(p,225,59,106,20,1)
  cloud(p,307,47,53,9,1);cloud(p,383,23,92,9,2)
  cloud(p,522,53,120,49,2);cloud(p,583,34,159,40,2);cloud(p,676,63,137,50,2)
  cloud(p,472,62,105,30,1);cloud(p,441,71,81,15,0)
  cloud(p,332,63,45,10,0);cloud(p,273,77,92,22,0)
  cloud(p,573,83,123,33,1);cloud(p,15,84,250,36,1)
  const x=398,y=80
  p.halo(x,y,97,'#ffbf49',.78);p.halo(x,y,47,'#fff085',.84)
  p.orb(x,y,22,22,'#ffe07b');p.orb(x,y,21,21,'#fffbc5');p.orb(x,y-1,20,20,'#fffed7')
  p.r(355,83,27,1,'#ffdf82');p.r(370,87,32,1,'#ffdb7a');p.r(391,94,48,1,'#ffcb6b')
  p.r(407,89,58,1,'#ffda7a');p.r(416,88,23,1,'#ffe295')
  for(let i=0;i<45;i++){
    const x=p.n(194,583),y=p.n(75,99)
    if(Math.abs(x-396)>32)p.r(x,y,p.n(2,30),1,p.pick(['#ffcd8a','#ffd782','#ffdd9b','#ff9f77']))
  }
  for(let j=0;j<2;j++){
    let drift=0
    for(let i=0;i<W;i++){
      drift=Math.min(3,Math.max(-2,drift+(p.f()-.5)*1.6))
      const top=Math.round(96+10*j+drift+5*Math.sin((i+9*j)*.039)+2*Math.sin(i*.092)+1.4*Math.sin(i*.15))
      p.r(i,top,1,135-top,j?'#d5818f':'#f69b83')
    }
  }
}
function farCity(p:Pixel){
  for(let layer=0;layer<3;layer++){
    const colors=[['#d6838d','#ffb476','#e78a84'],['#987199','#fa9b78','#b37691'],['#61598c','#f99978','#7c6696']][layer]
    for(let x=0;x<W;){
      const w=p.n(3,10+layer*3),near=Math.max(0,1-Math.abs(x-398)/108)
      const base=111+layer*8
      const h=Math.floor(p.n(5,25+layer*4)*(1-near*.68)+Math.sin(x*.046)*4)
      const y=base-h
      const front=mix(colors[0],'#ffad6f',near*.82),side=mix(colors[2],'#ffa76a',near*.82)
      p.r(x,y,w,140-y,front)
      p.r(x+w*.61,y,w*.39,base-y+1,side)
      if(p.f()<.65)p.r(x+1,y-p.n(1,3),w*.5,4,front)
      if(p.f()<.23)p.line(x+2,y,x+2,y-p.n(2,8),front)
      p.r(x+(x>398?0:w-1),y,1,h,colors[1])
      for(let yy=y+2;yy<base;yy+=3) {
        for(let xx=x+1;xx<x+w-1;xx+=3){
          if(p.f()<.48)p.r(xx,yy,p.n(1,2),1,p.f()<.42?colors[1]:side)
        }
      }
      x+=w+p.n(-1,2)
    }
  }
  p.halo(400,109,72,'#ffb761',.55)
}
function building(p:Pixel,x:number,y:number,w:number,h:number,near=false,style=0) {
  const base=y+h
  const right=x>398
  const lit=near?'#815477':'#9c6d97'
  const shadow=near?p.pick(['#202e59','#283665','#2a345a','#363866']):p.pick(['#4a4980','#595788','#565183','#6d5c92'])
  const face=near?p.pick(['#43436b','#48426f','#334370']):p.pick(['#6c5a92','#735f94','#856191'])
  const left=right?Math.floor(w*.34):Math.floor(w*.68),t=right?0:left
  p.r(x,y,w,h,shadow)
  p.r(x+t,y,Math.round(w*.33),h,lit)
  p.r(x+left,y,1,h,face)
  p.r(x,y,w,1,'#e58979')
  if(style!==2){
    p.r(x+2,y-2,w-5,2,shadow)
    p.r(x+2,y-2,w-5,1,face)
    p.r(x+p.n(2,w-5),y-p.n(3,5),3,4,face)
    if(p.f()>.45) {
      const top=y-p.n(6,14)
      p.line(x+4,top,x+4,y,shadow)
      p.dot(x+4,top,'#ff8866')
    }
  }
  const lightLine=x+(right?0:w-1)
  p.r(lightLine,y,1,h,'#f79c76')
  const size=style===1?4:3
  for(let j=y+3;j<base-1;j+=size) {
    if(style===0){
      p.r(x+1,j,w-2,1,face)
      if(p.f()>.7)p.r(x+t+1,j,w*.3,1,'#f49672')
    }
    for(let i=x+2;i<x+w-2;i+=style===1?4:3) {
      if(i===x+left)continue
      const l=p.f()
      if(l>.49) {
        const a=l>.83?p.pick(['#ffe497','#ff975f','#f78a67','#ffc574']):p.pick([face,shadow,near?'#476291':'#a07ea6'])
        p.r(i,j,style===1?2:1,pickHeight(style),a)
      }
    }
  }
  if(style===2){
    for(let i=x+3;i<x+w-1;i+=4)p.r(i,y+1,1,h-1,face)
    p.r(x+2,y-1,w-3,1,face)
  }
}
function pickHeight(style:number){return style===1?2:1}
function pearl(p:Pixel,x:number,y:number) {
  const glass='#744567',ink='#3c3a70',glow='#ffab6b'
  p.line(x,y,x,y+58,ink);p.r(x-1,y+12,3,12,'#b25268')
  for(let j=0;j<5;j++)p.r(x-1,y+7+j*3,2,1,'#ffc690')
  p.r(x-2,y+24,5,21,ink);p.r(x-2,y+26,1,18,glow)
  p.orb(x,y+25,3,4,glass);p.r(x-3,y+24,6,2,'#da616c');p.dot(x-2,y+23,'#ffcf84')
  p.r(x-3,y+49,7,40,glass);p.r(x-3,y+49,1,38,glow);p.r(x+1,y+49,2,37,ink)
  for(const i of [-1,0,1]){
    p.line(x+i*2,y+79,x+i*12,126,ink,3)
    p.line(x+i*2,y+79,x+i*12,126,glow)
  }
  for(const [cy,r] of [[y+43,8],[y+84,11]]){
    p.orb(x,cy,r,r,ink);p.orb(x-1,cy-1,r-1,r-1,glass)
    p.orb(x-2,cy-2,r-3,r-3,'#be536e')
    p.r(x-r,cy-1,r*2,2,'#683764');p.r(x-r+1,cy-3,r*2-2,1,'#ff966d')
    p.line(x-r+1,cy-3,x-3,cy-r+1,'#ffc078',2)
    for(let j=x-r+1;j<x+r-1;j+=2)p.dot(j,cy-1,'#ffdd8c')
    p.r(x-r+2,cy+4,r*2-4,1,'#ef8260')
  }
  p.dot(x,y-1,'#fff093');p.halo(x,y,5,'#ff6b40',.55)
}
function tower(p:Pixel,x:number,y:number,height:number) {
  for(let j=0;j<height;j++){
    const k=j/height,dx=Math.round(3*Math.sin(k*3)),w=Math.round(6+k*5)
    const a=x+dx-w,yy=y+j
    p.r(a,yy,w*2,1,j%3?'#484377':'#735482')
    p.r(a,yy,Math.round(w*(.55+.28*Math.cos(k*5))),1,j%3?'#ae617b':'#e88469')
    p.dot(a,yy,'#ffce83');p.dot(a+w*1.4,yy,'#88608b')
    if(j%4===0)p.r(a,yy,w*2,1,'#613e69')
    if(j%12===0)p.r(a+2,yy,w/2,1,'#ffbd68')
  }
  p.line(x-5,y,x+4,y-4,'#594170',2);p.line(x-5,y,x+2,y-3,'#ffb45e')
}
function skyline(p:Pixel,region:number) {
  const citySeed=p.rng
  p.rng=citySeed+region*4031
  for(const [x,y,w] of [[20,77,25],[67,43,21],[114,55,23],[202,69,22],[232,70,12],[257,56,19],[286,80,14],[302,91,13],[315,79,9],[325,94,16],[339,104,9],[444,94,12],[456,87,12],[467,76,18],[494,81,15],[505,66,18],[536,66,22],[615,58,18],[639,84,18],[674,52,21],[727,32,24]])
    building(p,x,y+p.n(-4,6),w,137-y,false,p.n(0,2))
  if(region===0){
    pearl(p,545,13)
    tower(p,604,33,95)
    building(p,577,49,16,79,false,2)
    p.r(580,51,10,6,'#ee8f8a');p.r(580,51,10,1,'#ffb07b')
    for(let j=0;j<5;j++)building(p,558+j,84-j*5,17-j*2,47+j*5,false,0)
    p.line(565,66,565,52,'#51426f')
  }else if(region===1){
    const x=552
    p.line(x,12,x,124,'#60365a',2)
    for(const dir of [-1,1]){
      for(let i=0;i<95;i++)p.r(x+dir*Math.floor((i/95)**3*24),i+29,2,i%4===0?3:2,i%12<5?'#ffd39b':'#bd514f')
      for(let i=0;i<8;i++)p.line(x,65+i*7,x+dir*Math.floor(((45+i*7)/95)**3*21),65+i*7-5,'#c55757')
    }
    p.r(x-8,67,17,6,'#9f435b');p.r(x-7,68,15,2,'#ffb55f')
    tower(p,606,51,77)
  }else if(region===5){
    for(let i=0;i<5;i++)building(p,542+i*2,69-i*9,26-i*4,60+i*9,false,2)
    p.r(554,12,2,28,'#53406b');p.dot(554,11,'#ffc568')
    building(p,590,47,20,81);building(p,608,61,18,62)
  }else{
    if(region!==3) tower(p,555,44,84)
    building(p,593,56,20,72,false,1);building(p,609,72,18,56)
  }
  for(let x=0;x<W;){
    if(x>345&&x<459){x=459;continue}
    const w=p.n(9,23),y=p.n(96,118)-Math.round(Math.min(40,Math.max(0,Math.abs(x-398)-155)*.37))
    building(p,x,y,w,133-y,true,p.n(0,2))
    x+=w+p.n(-4,5)
  }
  localLandmark(p,region)
  p.r(0,125,W,5,'#373e68')
  for(let i=0;i<280;i++)p.r(p.n(0,W),p.n(123,129),p.n(1,4),1,p.pick(['#ffb161','#d1746a','#ffdb88','#56578a']))
  p.halo(396,122,66,'#ff8e40',.58)
}
function water(p:Pixel) {
  const y=130
  p.r(0,y,W,H-y,'#454d84')
  for(let j=y;j<170;j++) {
    const k=(j-y)/40
    p.r(0,j,W,1,mix('#ce7c95','#384d82',k))
    for(let i=0;i<110;i++){
      const x=p.n(0,760)
      if(p.f()>.3)p.r(x,j,p.n(2,10),1,p.pick(['#ff9c7954','#60467870','#323e7659','#ffca8b77']))
    }
    for(let i=0;i<24;i++) {
      const x=398+(p.f()+p.f()-1)*(64-k*24)
      p.r(x,j,p.n(2,10),1,p.pick(['#ffb05a','#ff8950','#ffe183','#f88266','#ffdf90']))
    }
    p.r(398+p.n(-10,6),j,p.n(4,13),1,'#fff499')
  }
  p.halo(396,130,37,'#ff9445',.48)
  // A low crossing behind the water, with trusses lit by the last daylight.
  for(let x=158;x<664;x+=29){
    p.r(x+1,124,3,14,'#48406c');p.r(x,123,5,5,'#6c4b72')
    p.r(x,136,5,1,'#fb925c')
  }
  p.r(0,123,W,2,'#483357');p.r(0,122,W,1,'#fda561')
  for(let i=0;i<2;i++){
    const x=338+i*111
    p.r(x,102,3,23,'#72405c');p.r(x,102,1,21,'#ffbc76')
    for(let k=0;k<5;k++){
      p.line(x+1,102+3*k,x-34+k*5,122,'#995362')
      p.line(x+1,102+3*k,x+36-k*5,122,'#995362')
    }
    p.dot(x,101,'#ffdf83')
  }
}
export function panorama(region=0){
  const p=new Pixel(surface(W,H),746351)
  sky(p);farCity(p);skyline(p,region);water(p)
  return p.canvas
}
