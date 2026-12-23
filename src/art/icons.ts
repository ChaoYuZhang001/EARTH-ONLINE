import {Pixel,surface,mix} from './pixels.ts'
import {HAIR,JACKETS} from './actors.ts'

const pal:Record<string,string>={
  k:'#17162d',d:'#29334e',t:'#455574',s:'#8896b3',p:'#c3cce0',w:'#fff8e4',
  c:'#fff5a5',y:'#ffcf49',o:'#ff9838',b:'#a55532',n:'#643340',h:'#ffafb0',
  r:'#fb6164',a:'#cf3c57',e:'#822f51',g:'#52e698',m:'#21ba83',q:'#137a69',
  f:'#a1f889',i:'#62e5ed',j:'#339fce',l:'#4173ce',u:'#2d4694',v:'#a98aff',
  z:'#7757d3',x:'#4f368f',P:'#ff9ddb',H:'#ef66ad',M:'#a33f91',B:'#d68d53',
}
export const GRIDS:Record<string,string[]>={
  bolt:[
    '        kkkkk   ','       kcyyyk   ','      kcyyyk    ','      kcyyok    ','     kcyyok     ','    kcyyyok     ','    kcyyykkkkkk ','   kcyyyyyyyok  ','  kcyyyyyyyok   ','  koooooyyok    ','  kkkkkoyok     ','     kyyok      ','     kyok       ','    kyok        ','    kok         ','    kk          ',
  ],
  heart:[
    '                ','  kkkk    kkkk  ',' khhhhk  khrrrk ','khwwhrhkkhrrrrak','khwhrrrrrrrrraak','khrrrrrrrrrrraak','khrrrrrrrrrrraak',' khrrrrrrrrraek ',' krrrrrrrrraakk ','  krrrrrrraak   ','   krrrrraak    ','    krrraak     ','     kraak      ','      kek       ','       k        ','                ',
  ],
  smile:[
    '     kkkkkk     ','   kkffffffkk   ','  kffggggggggk  ',' kffgggggggggmk ',' kfggggggggggmk ','kfgggkkggkkgggmk','kfgggkkggkkgggmk','kfggggggggggggmk','kgggggggggggggmk','kggkggggggggkgmk',' kggkkggggkkgmk ',' kggggkkkkgggmk ','  kmggggggggmk  ','   kkmmmmmmkk   ','     kkkkkk     ','                ',
  ],
  shield:[
    '       kk       ','     kkiiikk    ','  kkiiwwjjjikk  ',' kiwwwiijjjjjik ',' kiiwiiilllljjk ',' kijiiwwllllljk ',' kijillllwwwljk ',' kijilllwwllljk ',' kijlwlwwlllljk ','  kilwwwlllljk  ','  kjllwllllujk  ','   kjlllllujk   ','    kjlllujk    ','     kjlujk     ','      kjjk      ','       kk       ',
  ],
  book:[
    '          kkkk  ','       kkkgggmk ','   kkkkgggqqqmk ','  kgggggqqgggmk ',' kwwgggggggggmk ',' kppwggggccggmk ',' kstpwggccgggmk ',' ksstpwggggggmk ',' ktsstpwgggggmk ',' kptsttpwggggmk ',' kwpttkkppwggmk ',' kwwkkwwpppwgmkk','  kkwwwppsskkmk ','   kkwpyykkqqk  ','     kkyokkkk   ','       yok      ',
  ],
  case:[
    '     kkkkkk     ','    kByyyyoB    ','    kBk  kBk    ','  kkkkkkkkkkkk  ',' kBccccccccccoBk',' kcyyyyyyyyyoBBk',' kcyyyyyyyyyoBBk',' kByyykkkkryoBBk',' kBooBkwwkBooBBk',' kbBBBkppkBBbBBk',' kBooBkkkkBooBBk',' kBooooooooobBBk',' kBooooooooobBBk',' kbbbbbbbbbbbBBk','  kkkkkkkkkkkk  ','                ',
  ],
  shoe:[
    '                ','           kkk  ','          kipik ','         kikplk ','         kikplkk','        kpiklllk','       kppplkluk','  kkk kppplk ikk',' kipikppplk   k ',' kiplkipkk      ','kkilpkpk        ','klilpk k        ','kuulklk         ',' kkluk          ','   kk           ','                ',
  ],
  chat:[
    '                ','  kkkkkkkkkk    ',' kwwiiiiiijjk   ',' kwiijjjjjijk   ',' kwiiiiiiiijjkkk',' kiijkijkiijkPPk',' kiijkijkiijkPHk',' kiiiiiiiiijkPHk',' kjjjjjjjjjkPPHk','  kkjjkkkkkPPPHk','   kjk kPPPPPPHk','   kk  kHHHHPPMk','        kkkkHPk ','            kHk ','             kk ','                ',
  ],
  game:[
    '      kkkk      ','     kttttk     ','     ktkkttk    ','    kkkkkkkkk   ','  kkpwwwwwwwpkk ',' kpwpppppppppwpk',' kpppkpppppprppk',' kppkkkpppggpppk','kppppkpppppppvpk','kpppppppkkpppppk','kpppsskkkkkssppk','kpsskk     kkspk','kssk        kssk',' kk          kk ','                ','                ',
  ],
  bulb:[
    '      kkkk      ','    kkcyyykk    ','   kcwwcyyyok   ','   kcwccyyyok   ','  kcccbyybyyok  ','  kcccybbyyyok  ','  kcyyybbyyyok  ','   kyyybbyyok   ','    koybbyok    ','     kbyybk     ','     kppppk     ','     ksssskk    ','     kppppk     ','      kssk      ','       kk       ','                ',
  ],
  coin:[
    '                ','    kkkkk       ','   kcccyyk      ','  kcyyyyyok     ','  kbooooobkkkk  ','  kcyyyykcccyyk ','  kbooookyyyyyok','  kcyyyykboooobk','  kbooooyyyyyyok',' kkkkkkbkboooobk','kccyyyokkcyyyyok','kyyyyyoobboooobk','kboooobkBcyyyyok','kcyyyyokBboooobk',' kbbbbkkkkkkkkk ','  kkkk          ',
  ],
  star:[
    '       kk       ','      kcck      ','      kcyk      ','     kcyyyk     ','     kcyyyk     ',' kkkkcyyyyokkkk ','kcccyyyyyyyyoook',' koyyyyyyyyyyok ','  koyyyyyyyyok  ','   koyyyyyyok   ','   kcyyyyyyok   ','   kcyyyyyyok   ','  kcyyokkyyyok  ','  kyook  koook  ','  kkk      kkk  ','                ',
  ],
  gem:[
    '                ','   kkkkkkkkkk   ','  kpwpiiwiillk  ',' kiwwpiiwiijllk ','kiwwpiiiwiijlluk','kwwiiiiiiiiijjuk',' kjijjjiiiiijuk ','  kjijjiijjluk  ','   klijijjjlk   ','    kliijjlk    ','     kliilk     ','      klik      ','       kk       ','                ',
  ],
  home:[
    '       kk       ','      khhk  kk  ','     khrrhkkrk  ','    khrbbrrkrk  ','   khrbwwwrrrk  ','  khrbwwwwwrrak ',' khrbwwwwwwwraak','khrbwwwwwwwwrakk',' kkBwcwwccwwBkk ','  kBwcwwccwwBk  ','  kBwwkkkwwwBk  ','  kBwwkBbwwwBk  ','  kBwwkBbowwBk  ','  kbookBbooobk  ','  kkkkkkkkkkkk  ',
  ],
  chart:[
    '                ','             kk ','          kkkgk ','          kmggk ','      kk kfgkmk ','     kggkfgk kk ','    kgggggk     ','   kggkkgk  kyk ','  kggk kk   kok ',' kggk  kik  kyk ',' kkk   kjk  kok ','  kgk  kik  kyk ','  kmk  kjk  kok ',' kkkkkkkkkkkkkk ','                ',
  ],
  crown:[
    '       k        ','      kyk       ','kk    kck    kk ','kyk  kcyyk  kyk ','kcyk kyyyk kyok ','koyykcyyyykcyok ',' kyyoyyoyyoyok  ',' kcyyyyyyyyyok  ',' kcyyryiyryyok  ',' koyyyyyyyyook  ','  kbbbbbbbbbk   ','  kcyyyyyyyok   ','  koooooooook   ','  kkkkkkkkkkk   ',
  ],
  flower:[
    '      kkkk      ','     kphhhk     ','  kkkkphhhkkkk  ',' kpHHHHHHHHHHHk ',' kPPHHyyyyHHHHk ','  kPHycyyyyHHk  ','   kHyyyyyyHk   ','  kPPHyyyyHHHk  ','  kPHHHHHHHHHk  ','   kkkHHHHkkk   ','      kkkk      ','  kggkkgkkggk   ','   kmgggggmk    ','    kkggmkk     ','      kkk       ',
  ],
  cup:[
    '    kkkkkkkk    ','   kcccyyyyok   ',' kkkyyyyyyyokkk ','kcckyyyyyyyokyok','kyokyyccyyyokyok',' koyyyccyyyyook ','  kboyyyyyobok  ','   kkooyyookk   ','     kkookk     ','      kyok      ','      kyok      ','    kkbBBbkk    ','    kByyyyBk    ','   kbbbbbbbbk   ','   kkkkkkkkkk   ',
  ],
  cat:[
    '  kk        kk  ',' kyyk      kyyk ',' kyhyk kk kyhyk ',' kyyyooyyooyyyk ',' kyoyyyyyyyyoyk ','kyyyyyyyyyyyyyyk','kywwkwwwwwwkwwyk','kywwkwwhhwwkwwyk','kywwwkkwwkkwwwyk',' kwwwwwwwwwwwwk ','  kkwwwwwwwwkk  ','    kkkkkkkk    ',
  ],
  camera:[
    '                ','     kkkkkk     ','  kkkssppsskkk  ',' kwpppppppppppk ',' kstttkkkktttsk ',' ktttkijjjktttk ',' kttsjiwwijtttk ',' ktttjiijjjtttk ',' ktttkjjjjktttk ',' kssstkkkktttsk ',' kttttttttttttk ','  kkkkkkkkkkkk  ',
  ],
  sun:[
    '       yy       ','   y   yy   y   ','    y      y    ','      yyyy      ','    ycccccyy    ','    yccyyyyy    ','   yccyyyyyyo   ','yy yyyyyyyyyo yy','   oyyyyyyyyo   ','    oyyyyyyo    ','    ooyyyyoo    ','      oooo      ','   y        y   ','  y    yy    y  ','       yy       ',
  ],
  med:[
    '                ','   kkkkkkkkkk   ','  kwwwwwwwwwwk  ',' kwppwwrrwwppwk ',' kwpwwhrrrwwpwk ',' kwwwrrrrrrwwwk ',' kwwwrrrrrrwwwk ',' kwwwwrrrrwwwwk ',' kwwwwrrrrwwwwk ',' kppppppppppppk ',' kssssssssssssk ','  kkkkkkkkkkkk  ',
  ],
}
const cache=new Map<string,string>()
function earth(p:Pixel) {
  const land=[
    '      ...gggg...      ','    .ffffgggg.....    ','   gggggggg........   ','  fggggggg.....gg...  ',' .ggggggg.....fgggg.. ',' gggg..gg......ggggg. ','.....gg........ggggg..','.....g....gg..gggggggg','.....gggggggg.gg....gg','.....gggggggg........g','......gggggg..........','.......gggg...........','........gggg..........','.......ggggg..........',' ......gggg......g... ',' ......ggg......ggg.. ','  .....gg.......gg..  ','   ....g...........   ','    ..............    ','      ..........      '
  ]
  p.orb(15,15,13,13,'#153e87')
  p.orb(15,15,12,12,'#58d9fb')
  p.orb(15,15,11,11,'#379cef')
  for(let j=0;j<land.length;j++)for(let i=0;i<land[j].length;i++){
    if((i-11)**2+(j-10)**2>123)continue
    const x=i+4,y=j+5
    if(land[j][i]==='g'||land[j][i]==='f'){
      p.r(x,y,1,2,'#158c94')
      p.dot(x,y,land[j][i]==='f'?'#c6f68f':(i+j>24?'#2fc98b':'#60e88c'))
    }else if(land[j][i]==='.'&&i+j>23)p.dot(x,y,i+j>29?'#3064c3':'#2d7bd3')
  }
  p.line(6,10,10,6,'#b6ffff',2)
  p.r(8,9,7,1,'#edfffb');p.r(19,13,4,1,'#c4faff');p.r(10,17,3,1,'#c5fbff')
  p.line(4,20,1,24,'#82fff4');p.r(1,25,5,1,'#d1fffc')
  p.line(5,25,14,22,'#caffe9',2);p.line(14,22,24,16,'#bafff1',2)
  p.line(24,16,30,9,'#98f6f4',2);p.r(28,8,3,1,'#fdffdb')
  p.dot(28,3,'#e4fff2');p.line(3,3,3,7,'#fff8a3');p.r(1,5,5,1,'#fff8a3')
}
export function iconURL(kind:string) {
  const name=kind==='planet'?'earth':kind
  if(cache.has(name))return cache.get(name)!
  const size=name==='earth'?32:16
  const p=new Pixel(surface(size,size))
  if(name==='earth')earth(p)
  else if(name==='medal'){
    p.path([[2,0],[6,0],[11,9],[6,9]],pal.l)
    p.path([[13,0],[9,0],[5,9],[10,9]],pal.i)
    p.orb(8,10,5,5,pal.o);p.orb(8,9,4,4,pal.y);p.orb(8,9,2,2,pal.c)
  }else if(name==='wave'){
    for(let j=0;j<3;j++)for(let i=0;i<16;i++)p.r(i,2+Math.sin(i*.7)*1.45+4*j,1,3,[pal.w,pal.i,pal.l][j])
  }else p.sprite(0,0,GRIDS[name]||GRIDS[({milk:'heart',paint:'bulb',pizza:'case'} as Record<string,string>)[name]]||GRIDS.star,pal)
  const url=p.canvas.toDataURL()
  cache.set(name,url)
  return url
}
export function portrait(look=0,gender=0,age=18) {
  const code='a'+look+'-'+gender+'-'+(age<3?0:age<12?1:age<60?2:3)
  if(cache.has(code))return cache.get(code)!
  const p=new Pixel(surface(32,32),look+86351)
  const jacket=JACKETS[look%6],hair=age>=60?'#aeacb4':HAIR[look%8]
  const s=['#ffc493','#f4ae79','#d48a5d','#945035','#ffbf97'][look%5]
  const cols={K:'#171629',D:mix(hair,'#130f27',.53),H:hair,L:mix(hair,'#ed9e64',.38),F:s,S:mix(s,'#ae533b',.48),B:mix(s,'#e95244',.59),W:'#fff4e1',
    Y:jacket,R:mix(jacket,'#742f30',.52),O:mix(jacket,'#e77c39',.32),T:mix(jacket,'#fff2bb',.52),X:'#384664'}
  const bg=['#71bee0','#95d8ba','#df8d86','#a88ad8','#e696af','#829fd5'][look%6]
  for(let y=0;y<32;y++)p.r(0,y,32,1,mix(bg,'#ffdd9d',y/44))
  p.r(0,13,9,3,'#fff5d99e');p.r(4,11,7,2,'#ffffff88');p.r(23,7,9,2,'#fff5d99e');p.r(25,6,4,1,'#fff5d9ce')
  for(let x=0;x<32;x+=4)p.r(x,p.n(18,28),4,17,'#4c6b9859')
  if(gender===1)p.orb(15,17,12,12,cols.D)
  p.sprite(2,age<12?2:0,[
    '             KK              ',
    '        KK  KHHK K           ',
    '       KHHKKHHHHKHKK         ',
    '      KHHHHHHHHHHHHHKK       ',
    '    KKHLHHHHHHHHHHHHHHK      ',
    '   KHHLLHHHHHHHHHHHHHHHK     ',
    '   KHLLHHLHHHHHHHHHHHHHKK    ',
    '  KHHHLHHHHHHHHHDHHHHHHHK    ',
    ' KKHHHHHHHDHHHHHDDHHHHHHDK   ',
    ' KHHHHHHHHDHHHHHFDHHHHHHDK   ',
    '  KHHHDHHDHHHDHHFFDDHHHHDK   ',
    '  KDHHDDHDFHDFFFFFSFDHHDDK   ',
    '  KDHDDFDFFDSFFFFFFFSDDDK    ',
    '  KDDDDFFFKKFFFFFKKFFFDDK    ',
    '   KDDFFFFFFFFFFFFFFFFDDK    ',
    '   KDKSFFKKFFFFFFKKFFFKDK    ',
    '   KFSFFFKKFFFFFFKKFFFSFK    ',
    '   KSSFFFKKFFFFFFKKFFFSFK    ',
    '    KSFBBFFFFFFFFFFBBFSK     ',
    '     KFFFBBFFFFFFFBBFFK      ',
    '      KFFFFFKKKKFFFFFK       ',
    '       KSSFFFFFFFFFSK        ',
    '      KKKSFFFFFFFFSKKK       ',
    '     KYYKKSSSSSSSSKKYYK      ',
    '    KTYYYYKKFFFFKKYYYYOK     ',
    '   KTTYYYYYOKKKKOYYYYYORK    ',
    '  KTYYKXXXYYYOOYYYXXXKYYRK   ',
    ' KTYYKXDDXKYYYYYYKXDDXKYORK  ',
    ' KYYOKXDDXKYKYYKYKXDDXKYORK  ',
    'KYYROKXDDXKYWYYWYKXDDXKYROK  ',
    'KYYROKXDDXKYWYYWYKXDDXKYROK  ',
    'KYYROKXDDXKYWYYWYKXDDXKYROK  ',
  ],cols)
  if(age<3){
    p.orb(16,8,12,5,jacket);p.r(4,10,24,3,cols.T);p.orb(16,3,3,3,cols.T)
    p.orb(16,22,3,2,'#5ebfde');p.r(15,22,3,1,'#fff497')
  }else if(look%4===2||age>60){
    p.r(8,15,17,1,'#22243a')
    for(const x of [8,18]){
      p.r(x,16,1,3,'#22243a');p.r(x+6,16,1,3,'#22243a');p.r(x,19,7,1,'#22243a')
    }
  }else if(gender) {
    p.r(21,8,4,2,'#fd8499');p.r(22,7,1,4,'#ffd67a')
  }
  const url=p.canvas.toDataURL();cache.set(code,url)
  return url
}
