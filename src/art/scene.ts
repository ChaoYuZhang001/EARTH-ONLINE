import { light,seasonMotion,type Sky } from './seasons.ts'
import { Pixel, mix, surface } from './pixels.ts'
import { companions, motion } from './actors.ts'
import { panorama, SCENE_H as H, SCENE_W as W } from './skyline.ts'

function cable(p:Pixel,x:number,y:number,u:number,v:number,sag:number,c:string,width=1){
  let prev=y
  for(let j=x;j<=u;j++) {
    const k=(j-x)/(u-x)
    const cy=Math.round(y+(v-y)*k+4*sag*k*(1-k))
    p.line(j-1,prev,j,cy,c,width)
    prev=cy
  }
}
function plants(p:Pixel,x:number,y:number,w:number,h:number,colors:string[],size=3){
  p.orb(x,y,w,h,colors[0])
  for(let j=0;j<w*h*.38+10;j++){
    const a=p.f()*Math.PI*2,k=Math.sqrt(p.f())*1.17
    const xx=x+Math.cos(a)*w*k,yy=y+Math.sin(a)*h*k
    const light=Math.min(1,Math.max(0,.34+(y-yy)/h*.34+(x-xx)/w*.15+p.f()*.3-.15))
    const l=Math.min(colors.length-1,Math.floor(colors.length*light))
    p.orb(xx,yy,p.n(1,size),p.n(1,size-1),colors[l])
    if(p.f()<.5)p.r(xx+2,yy-2,2,1,colors[l])
    if(p.f()<.3)p.dot(xx-2,yy+2,colors[Math.max(0,l-1)])
  }
}
const leaves=['#0e172b','#102439','#173444','#305149','#677049','#c08743']
const shade=['#0d1529','#101a2c','#0f2030','#162939','#224047']
function frame(p:Pixel){
  const wire='#241e35'
  // Telephone poles, transformers, cross bars and insulated lines.
  for(const [x,y,size] of [[103,4,6],[189,77,4],[670,4,7],[603,105,4]]) {
    p.r(x,y,size,165-y,wire);p.r(x,y,1,165-y,'#7b4a50')
    p.r(x-13,y+6,31,2,wire);p.r(x-4,y+9,size+9,2,wire)
    p.line(x-11,y+7,x+3,y+19,wire);p.line(x+14,y+7,x+4,y+19,wire)
    p.r(x-6,y+22,19,2,wire);p.r(x-5,y+33,11,2,wire)
    for(let i=0;i<4;i++){
      p.r(x-11+9*i,y+1,2,6,wire);p.r(x-12+9*i,y+2,4,2,'#322438')
    }
    p.r(x+size,y+14,9,18,'#292337');p.r(x+size+1,y+15,5,15,'#4b3148');p.r(x+size-1,y+14,12,2,'#1e1c31')
    p.r(x+size-1,y+29,12,2,'#201c35');p.r(x+size+1,y+25,7,1,'#ad6653')
  }
  for(let i=0;i<3;i++){
    cable(p,0,16+i*15,93+i*9,5,p.n(9,14),wire)
    cable(p,93+i*9,5,179+i*9,78,p.n(6,12),wire)
    cable(p,179+i*9,78,270+i*4,118,12,'#412b4a')
    cable(p,661+i*9,5,780,8+i*14,p.n(18,26),wire)
    cable(p,593+i*9,106,659+i*9,5,18+i*2,wire)
  }
  cable(p,0,30,104,17,15,wire,2)
  cable(p,104,17,193,95,13,wire,2)
  cable(p,605,128,674,39,18,wire,2)
  cable(p,673,38,782,15,16,wire,2)
  cable(p,614,-7,663,27,5,'#392a40')
  cable(p,586,-5,666,27,4,'#392a40')
  // Balcony edge and cast shadows across the pavement.
  p.r(0,163,W,30,'#31283c')
  p.r(0,162,W,1,'#f5964e')
  for(let y=164;y<H;y++){
    const tone=mix('#99534f','#251f39',(y-164)/31)
    p.r(0,y,W,1,tone)
    const x=397+(y-160)*.35
    const radius=120+(y-160)*2
    for(let k=0;k<28;k++){
      const xx=x+(p.f()+p.f()-1)*radius
      p.r(xx,y,p.n(1,14),1,p.pick(['#ffad5a40','#fe80504a','#fc9e4a6c','#ffa04a48']))
    }
  }
  for(const i of [164,168,175,187]){
    p.r(0,i,W,1,'#251b32');p.r(0,i+1,W,1,'#f9a95b94')
  }
  for(let i=-9;i<=9;i++)p.line(398+i*25,163,398+i*46,192,'#332438')
  for(let i=0;i<280;i++)p.r(p.n(0,W),p.n(166,H),p.n(1,4),1,p.pick(['#2b1e37a4','#342138cc','#ffbc6752']))
  p.r(0,159,W,5,'#211b30');p.r(0,160,W,1,'#553041')
  p.r(0,158,W,1,'#f99c51')
  p.r(0,138,W,3,'#201d33')
  p.r(0,138,W,1,'#f09657')
  p.r(0,142,W,1,'#3f283e')
  for(let x=-4;x<W;x+=42) {
    p.r(x,138,3,22,'#211c31');p.r(x,138,1,18,'#975051');p.r(x-1,157,5,2,'#211c31')
    p.r(x-1,137,5,3,'#241b2e')
    p.r(x-1,137,5,1,'#d58145')
    p.line(x,163,x+(x-398)*.46,193,'#291a2fc0',3)
    for(let j=1;j<6;j++)p.r(x+j*7,142,1,17,'#2a1c38e8')
  }
  for(const [x,h] of [[0,54],[35,55],[67,37],[201,33],[237,23],[616,33],[645,47],[712,59]]){
    p.r(x,156-h,38,h+11,'#202039');p.r(x,155-h,38,2,'#383153')
    for(let j=0;j<3;j++)for(let k=0;k<4;k++){
      const o=x+2+k*9,q=160-h+j*11
      p.r(o,q,7,6,'#0e162b')
      if(p.f()<.58){
        p.r(o+1,q,5,5,p.pick(['#dc7451','#974953','#fa994c','#4f405e']))
        p.r(o+3,q,1,6,'#382539')
      }
    }
  }
  // Near wall with pipes and a vent.
  p.r(717,0,55,180,'#14192b');p.r(717,0,2,154,'#c16750')
  p.r(721,0,6,154,'#32263c')
  for(let y=0;y<142;y+=12)p.r(718,y,45,1,'#48283b')
  p.r(700,76,45,24,'#19172b');p.r(702,77,41,21,'#403044')
  p.r(701,76,41,1,'#fb9a52')
  p.orb(714,87,9,9,'#181927')
  for(let j=0;j<9;j++)p.r(706,79+j*2,16,1,'#513443')
  for(let k=0;k<4;k++)p.r(727,82+k*3,11,1,'#211c31')
  p.r(733,101,3,58,'#78434c')
  // Vintage street lamp.
  const light=634
  p.r(light,64,3,100,'#1a1a2c');p.r(light,64,1,96,'#884454')
  p.r(light-2,115,7,46,'#141827')
  p.r(light-4,145,11,18,'#121528')
  p.r(light-7,159,17,4,'#23182a')
  p.r(light-7,60,17,4,'#261b32')
  p.r(light-5,48,13,12,'#422638');p.r(light-4,48,11,11,'#ffbb5d')
  p.r(light-3,48,9,8,'#fff8ac')
  p.r(light+1,48,1,12,'#b96237')
  p.path([[light-9,48],[light+1,39],[light+11,48]],'#1b1b32')
  p.r(light-8,47,19,2,'#221a2e');p.r(light,37,3,5,'#1a1b33')
  p.halo(light,55,26,'#ffab31',.59)
  for(const [x,y,w,h] of [[40,102,53,29],[108,135,52,42],[180,143,36,26],[221,151,45,25],[274,163,32,15],[574,161,31,12],[615,152,33,23],[667,127,39,39],[725,128,52,37],[682,84,19,17]])plants(p,x,y,w,h,leaves,4)
  // Rust-red flower boxes.
  for(const [x,y,w] of [[267,165,30],[290,171,25],[559,169,29],[596,167,22]]){
    p.r(x-2,y,w+4,3,'#4f2935');p.r(x,y+3,w,9,'#332132');p.r(x-2,y,w+4,1,'#ae533c')
    p.r(x,y+3,3,8,'#784034')
    for(let j=0;j<5;j++)plants(p,x+p.n(2,w-2),y-2,p.n(3,7),p.n(3,8),leaves,2)
    for(let j=0;j<12;j++)p.r(x+p.n(0,w),y-p.n(3,10),2,2,p.pick(['#ff9446','#ff6b53','#f9cb64','#e55559']))
  }
  // Thick canopy hanging in from the frame.
  p.line(762,0,680,76,'#17192b',7);p.line(763,14,665,37,'#17192b',4)
  for(const [x,y,w,h] of [[0,0,99,48],[67,4,47,22],[101,4,52,16],[764,0,59,81],[700,0,38,38],[664,-5,26,14],[708,43,27,18]])plants(p,x,y,w,h,shade,4)
  for(const [x,y,w,h] of [[0,182,129,63],[118,186,84,36],[216,181,60,22],[271,195,69,16],[744,174,97,69],[661,185,89,28],[551,194,50,8]])plants(p,x,y,w,h,shade,4)
  // Feet and shadows.
  p.path([[459,173],[475,173],[514,192],[490,192]],'#25192edb')
  p.path([[484,172],[501,172],[539,192],[517,192]],'#25192e9c')
  p.orb(467,174,12,1,'#24192e');p.orb(495,174,9,1,'#251928')
}
function particles(p:Pixel,t:number){
  p.rng=18522
  for(let i=0;i<65;i++){
    const x=p.n(0,W),y=p.n(0,H)
    if(x>322&&x<525&&y<130)continue
    const q=Math.cos(t/870+i*3.8)
    const xx=x+q*8,yy=y+Math.sin(t/1360+i)*8
    if(q>.34){
      p.r(xx,yy,1,1,'#ffdf8b')
      if(i%2===1)p.halo(xx,yy,3,'#ffab41',.6)
    }
  }
  for(let i=0;i<13;i++){
    const x=(p.n(0,W)+t*.010)%W,y=(p.n(0,H)+Math.sin(t/1023+i)*7+t*.004)%H
    if(x>280&&x<560)continue
    const k=Math.sin(i+t/315)
    p.line(x,y,x+3*k,y+1,k>.2?'#faa968':'#87444a')
  }
}
export function makeScene(region:number,mode:Sky='sunset') {
  const image=panorama(region)
  const fg=new Pixel(surface(W,H),97925)
  frame(fg)
  light(new Pixel(image),mode);light(fg,mode,true)
  return (p:Pixel,t:number,look=0,age=18,gender=0,weather=9,snow=false)=>{
    p.draw(image)
    motion(p,t,mode==='night'||mode==='dusk')
    p.draw(fg.canvas)
    companions(p,468,174,t,look,age,gender)
    particles(p,t)
    seasonMotion(p,mode,snow,t)
    if(weather<2&&!snow) {
      p.r(0,0,W,H,weather===0?'#26305b6e':'#36426532')
      if(!weather) {
        p.rng=441763
        for(let i=0;i<230;i++){
          const x=(p.n(0,W)+W-(t*.024)%W)%W,y=(p.n(0,H)+t*.105)%H
          p.line(x,y,x-1,y+3,'#a3cbe557')
        }
      }
    }
  }
}
