import { Pixel, mix } from './pixels.ts'
export const JACKETS=['#ffc64f','#47dfba','#ff7056','#749ffc','#fc91b6','#ac91fc']
export const HAIR=['#322435','#663739','#231f31','#b77c47','#4d3748','#53382e','#273040','#7f494d']
const BACK=[
  '         kk  k          ',
  '       kkbbkkbk k       ',
  '    kkkmbbbbbbbkkk      ',
  '   kkmmmbbbbdbbbbbkk    ',
  '  khmmbbbbdbbbddbbbk    ',
  '  kmmbbdbbbbbbbdddbkk   ',
  ' khmbbbdbbbbbdddddbbk   ',
  ' kmbbbdbbddbddddddbbk   ',
  'kkmbdbbdddddddbddddkk   ',
  ' mbbddddddddddddddddk   ',
  ' kshddbddddddddbdddk    ',
  ' khsdddddddbdddddddk    ',
  '  kshdddbdddddddddk     ',
  '  kshhsdddddddddkkk     ',
  '   ksshhkhddkdkkk       ',
  '    kknnsskkkhokkk      ',
  '   kllljjjjjjooorqk     ',
  '  klyllljjjjoorrqqk     ',
  '  kljjjjjjoorrqqqk      ',
  '   kljoorrrrqqqkkk      ',
  '   klyakkqkkkkakkok     ',
  '  klykggkkkkggkkrrk     ',
  '  kljkgfffffffgkkqk     ',
  '  klkffvvvffuufgkok     ',
  '  klkffuccccuufgkrk     ',
  '  klkffuccccuufgkqk     ',
  '  khkffuuuuuuffgkqk     ',
  '  klkgffffffffggkrk     ',
  ' kllkgvvffffffggkqk     ',
  ' kljkgffffffffggkqk     ',
  ' kjo kgkkkkkkkkgkqk     ',
  ' kyo kggggggggggkqk     ',
  ' klo kkkkkkkkkkkkkk     ',
  ' kqkkkulljjooorrrk      ',
  '  knkuyyjjjjoorrqk      ',
  '  kskkkkkkkkkkkkkk      ',
  '   kkpuuupppppppk       ',
  '    kpuppppfgpppk       ',
  '    kupuppkgppppk       ',
  '    kjpppkgpppppk       ',
  '    kjpppk kgpppk       ',
  '    kupupk kgpppk       ',
  '    kupupk kfpppk       ',
  '    kupgpk kgpppk       ',
  '    kvpppk kgpuupk      ',
  '    kppgpk kgppppk      ',
  '    kpppgk kgppgpk      ',
  '    kfpuuk kgppppk      ',
  '   kkkkkkk kkkkkkk      ',
  '   khhgggk kchgggk      ',
  '  kfffgfgk kfgffggk     ',
  ' kkvvcvcvk kfvvvcvk     ',
  ' kkkkkkkkk kkkkkkkk     ',
]
const CAT=[
  '   k      k     ',
  '   ko    ok     ',
  '   kkokkkok     ',
  '   kykrrrok     ',
  '  kyyoorrrok    ',
  '  kyoyoorrrok   ',
  '  kyyoorrrork   ',
  '   kyyoorrkk    ',
  '    kyyfffk     ',
  '    kyffrrk     ',
  '   kyfforrok    ',
  '   kyfoorrrk    ',
  '   kyfoooooqk   ',
  '  kyyoorrrrok  ',
  '  kyyooorrook  ',
  '  kyyyoorrrok  ',
  '  kyfoooooork  ',
  ' kyyfffooorrk  ',
  ' kkkkkkkkkkk   '
]
export function companions(p:Pixel,x:number,floor:number,t:number,look=0,age=18,gender=0) {
  const coat=JACKETS[look%6],hair=age>73?'#ab9a9c':HAIR[look%8]
  const rise=Math.floor(t/900)%3===0?1:0
  const palette={k:'#16152a',b:hair,d:mix(hair,'#130f25',.48),m:mix(hair,'#d56c3d',.45),s:'#ef9753',h:'#ffd084',n:'#bb5c3e',
    l:mix(coat,'#fff1a1',.56),y:coat,j:mix(coat,'#ea7434',.4),o:mix(coat,'#d64d30',.6),r:mix(coat,'#84373c',.78),q:'#632e3b',
    a:'#56303b',g:'#242235',f:'#354569',p:'#252a4b',u:'#51587d',v:'#83798e',c:'#ffbc63'}
  const shorter=age<3?19:age<6?13:age<12?9:age<16?5:age>=75?3:0
  const top=floor-BACK.length+1+shorter
  if(age<3) {
    // A child riding on a guardian's shoulders.
    p.sprite(x-12,floor-BACK.length+6, BACK.slice(5),palette)
    p.orb(x-1,floor-49,10,9,'#21172b');p.orb(x-1,floor-50,9,8,coat);p.orb(x,floor-48,7,6,'#d25c40')
    p.orb(x-8,floor-56,3,3,'#ffce74');p.orb(x+7,floor-56,3,3,'#ef8048')
    p.r(x-6,floor-43,12,4,'#341e2a')
  }else{
    p.sprite(x-12,floor-16+shorter, BACK.slice(36,45).slice(0,Math.max(0,9-shorter)),palette)
    p.sprite(x-12,floor-7,BACK.slice(45),palette)
    p.sprite(x-12,top+rise,BACK.slice(0,Math.min(36,53-shorter-8)),palette)
    if(gender===1) {
      p.orb(x+7,top+11+rise,4,4,'#1f152b')
      p.r(x+7,top+12+rise,4,2,'#e35d47')
      p.orb(x+10,top+18+rise,3,5,hair)
      p.line(x+9,top+22+rise,x+13,top+25+rise,'#29182b',2)
    }
  }
  const catX=x+20
  p.sprite(catX,floor-19+rise,CAT,{k:'#25142c',y:'#ffe399',o:'#f39642',r:'#b45236',f:'#fff2c3',q:'#693238'})
  const wag=Math.round(2*Math.sin(t/395))
  p.line(catX+10,floor-2,catX+18,floor-2,'#1b1124',3)
  p.line(catX+16,floor-3,catX+21,floor-5+wag,'#1b1124',3)
  p.line(catX+11,floor-2,catX+18,floor-2,'#c5603b',2)
  p.line(catX+17,floor-2,catX+21,floor-4+wag,'#ffae5a',2)
  p.r(catX+20,floor-5+wag,2,2,'#ffe29b')
}
export function birds(p:Pixel,t:number) {
  const color='#4d3249'
  for(let k=0;k<6;k++){
    const x=286+((t*.009+68+k*9)%202),y=53+Math.round(Math.sin(k*4)*6+Math.sin(t/1580+k)*2)+k*2
    const d=Math.round(Math.sin(t/134+k*1.7)*1.3)-1
    if(k%3===0) {
      p.line(x,y,x-2,y+d,color);p.dot(x-3,y+d,color)
      p.line(x,y,x+2,y+d,color);p.dot(x+3,y+d,color)
    }else{p.dot(x,y,color);p.dot(x-1,y+(d<0?-1:0),color);p.dot(x+1,y+(d<0?-1:0),color)}
  }
}
export function motion(p:Pixel,t:number,night=false) {
  // Harbour reflections and commuter traffic.
  p.rng=88976
  for(let i=0;i<145;i++){
    const x=p.n(258,532),y=p.n(131,161)
    if(Math.sin(t/370+i*3.2)>.36)p.r(x+Math.sin(t/270+i)*3,y,p.n(1,5),1,night?'#a9d6fa':Math.abs(x-399)<31?'#fff79b':'#fda682')
  }
  for(let k=0;k<2;k++){
    const x=k===0?((t/115+382)%790)-88:699-((t/72)%805),y=k===0?144:134
    p.r(x,y,17,2,'#352f51');p.r(x+2,y+2,12,1,'#292f49')
    p.r(x+3,y-2,10,2,'#ffbd7f');p.r(x+5,y-3,5,1,'#ad6e71');p.r(x+4,y-1,5,1,'#534364')
    p.r(x-5,y+2,6,1,'#ffb774')
  }
  const trainX=750-(t*.04+216)%894
  for(let j=0;j<4;j++){
    const x=trainX+j*21
    p.r(x,118,20,4,'#532e4a');p.r(x+1,117,18,1,'#ffc66c')
    p.r(x,120,20,1,'#e17e56')
    for(let k=0;k<6;k++)p.r(x+1+k*3,119,2,1,'#ffdf90')
  }
  for(let i=0;i<12;i++)p.r((i*64+t*.028)%768,121,3,1,i%2===0?'#fff3a0':'#fa7652')
  if(Math.floor(t/760)%2===0){
    p.r(545,12,1,1,'#fff9bd');p.halo(545,12,4,'#ff6a28',.6)
  }
  if(!night)birds(p,t)
}
