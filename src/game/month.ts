import { DIPLOMAS, GENES, PATCHES, STAGES, type Talent } from './content.ts'
import { closeBusiness, INDUSTRIES, partTime, recruit, referResident, resident, staffingCost, tradeMonth } from './economy.ts'
import { badge, end, finish, flag, gain, meet, note, record } from './core.ts'
import { age, allowance, blankBill, bonds, cost, debtRate, fundValue, has, hours, jobName, mcRate, net, patchIndex, payment, promotionGates, real, region, salary, SCHOOL_CREDITS, SCHOOL_FEES, SCHOOL_TIME, sectorOf, total, type Game } from './model.ts'
import { clamp, money, pct, pick, random } from './random.ts'
import { maybeDraw } from './events.ts'

export function monthlyIncome(g:Game) {
  const a=age(g), [study,work,gym,art,social,play]=g.plan, w=g.world
  const b=blankBill(),base=w.salary, price=cost(g)
  const saving=(has(g,'cheap')?.85:1)*(g.birth.family===0?.88:1)
  b.support=Math.round(allowance(g))
  if(a>=16) {
    b.wages=Math.round(g.job>=0?salary(g)*(Math.min(7,work)+Math.max(0,work-7)*1.19)/7:
      base*work*.109*(.86+g.skills[1]*.003)*(has(g,'lucky')?1.12:1))
    if(!g.company)b.side=Math.round(base*art*(.022+g.skills[3]*.00068)*(has(g,'craft')?1.2:1)*(has(g,'beauty')?2:1)*(g.flags.includes('channel')?1.25:1))
    if(g.retired)b.pensions=Math.round(base*(.32+Math.min(420,g.employedMonths)/1050))
  }
  if(a<18){b.wages=Math.round(b.wages*.24);b.side=Math.round(b.side*.18)}
  if(g.company) {
    const c=g.company, s=w.sectors[c.sector]
    const demand=clamp(1+s.imbalance*1.32,.38,1.7),efficiency=.68+g.skills[1]*.0024+g.skills[3]*.0018
    const revenue=base*c.level*clamp(art/4,0,1.45)*(.72+c.reputation*.007)*demand*efficiency*(has(g,'business')?1.18:1)
    const capacity=clamp(.46+.51*c.team.length/c.level+c.policy*.075,.3,1.12)
    b.operations=Math.round(revenue*capacity-base*c.level*(.175+w.rate*2.6)-staffingCost(w,c))
  }
  if(a>=18) {
    b.living=Math.round(price*(1030+study*14+art*12+social*52+gym*20+play*48+Math.max(0,a-52)*32)*saving+
      Math.max(0,b.wages+b.side+b.operations-base*.76)*.19)
    b.tuition=Math.round(SCHOOL_FEES[g.school]*price)
    b.housing=Math.round(g.home?payment(g)+w.house*.00016:w.rent*(g.partner>=0?.64:1))
    b.taxes=Math.round(Math.max(0,b.wages+b.side+b.operations-base*.4)*region(g).tax)
    b.interest=Math.ceil(g.loan*debtRate(g)/12)
    b.principal=Math.min(g.loan,Math.round(Math.max(g.loan*.021,base*.012)))
  }
  b.dividends=Math.round(fundValue(g)*.0013+g.cash*Math.max(.002,w.rate-.012)/12)
  b.surplus=b.support+b.wages+b.pensions+b.side+b.operations+b.dividends-b.living-b.housing-b.tuition-b.taxes-b.interest-b.principal
  return b
}
export function businessEstimate(g:Game) {
  if(!g.company)return 0
  const b=g.company,w=g.world
  return w.salary*b.level*(.175+w.rate*2.6)+staffingCost(w,b)+Math.max(0,b.level-b.team.length)*partTime(b.policy)*w.salary
}
function finances(g:Game) {
  const w=g.world
  if(g.company) {
    const b=g.company
    recruit(w,b,g.contacts.filter(c=>c.bond>=45&&!c.isWorking).map(c=>c.id))
    if(b.hires>0)note(g,'job','工作室新招 '+b.hires+' 位市民','团队 '+b.team.length+' / '+b.level+' 人，月工资 '+money(b.payroll)+'。')
    if(b.exits>0)note(g,'job',b.exits+' 位员工离开了工作室','工资、行业景气和退休都会影响人员流动。')
  }
  const b=g.bill=monthlyIncome(g)
  g.cash+=b.surplus
  g.earned+=b.wages+b.side+Math.max(0,b.operations)
  g.spent+=b.living+b.housing+b.tuition+b.taxes+b.interest
  if(g.mortgage>0){
    g.mortgage=Math.max(0,g.mortgage*(1+mcRate(g))-payment(g));g.term--
    if(!g.term) {
      g.mortgage=0;note(g,'money','房贷已还清','第一次发现，工资卡里的钱可以过夜。',true)
    }
  }
  g.loan-=b.principal
  if(g.cash<0) {
    // Sell liquid assets before taking an emergency advance.
    if(fundValue(g)>0) {
      const f=Math.min(1,-g.cash/(.994*fundValue(g)))
      const amount=f*fundValue(g)*.994
      for(let k=0;k<6;k++) {
        w.stockDemand[k]-=Math.min(5,f*g.units[k]*w.sectors[k].quote/w.salary)
        g.units[k]*=1-f;g.costBasis[k]*=1-f
      }
      g.cash+=amount
      if(amount>5)note(g,'money','自动赎回基金',money(amount)+' 用于支付生活开销。')
    }
    if(g.cash<-.001) {
      const deficit=-g.cash
      g.loan+=deficit;g.debtStreak++
      gain(g.stats,[0,-3,0,-Math.min(8,1.2+deficit/w.salary*7)])
      if(g.debtStreak===1||g.debtStreak%6===0)note(g,'money','现金不足，启用应急借款',money(deficit)+' · 请增加收入或变卖资产，连续透支会损伤信用。',true)
    }else g.debtStreak=0
    g.cash=Math.max(0,g.cash)
  }else{
    g.debtStreak=0
    if(age(g)>=18)gain(g.stats,[0,0,0,(g.loan>0?.42:.21)+.028*(78-g.stats[3])])
  }
  if(g.company){
    const c=g.company, hours=g.plan[3]
    c.lastProfit=b.operations;c.months++
    c.lossStreak=b.operations<0?c.lossStreak+1:0
    c.reputation=clamp(c.reputation+clamp(c.policy*.94+(hours-2.6)*.93+(c.lastProfit>0?.5:-.52)+(bonds(g)>3?.26:0),-4,2.7))
    w.extraSupply[c.sector]+=hours/7
    if(c.policy<0)gain(g.stats,[0,0,0,-.45])
    if(c.lossStreak>=8||c.reputation<4){
      note(g,'job','公司清算','现金流没等到下一个风口。信用 −5，实务 +4。',true)
      gain(g.stats,[0,-10,0,-5]);gain(g.skills,[0,4,0,0])
    }
  }
  w.extraOrders[5]+=b.living*.46;w.extraOrders[2]+=b.living*.54
  w.extraOrders[3]+=b.tuition;w.extraOrders[4]+=b.housing
  if(g.job>=0)w.extraSupply[sectorOf(g.job)]+=g.plan[1]/7*(1+g.level*.09)
  else if(age(g)>=16)w.extraSupply[2]+=g.plan[1]/10
  if(g.earned>=10000)badge(g,1)
  if(real(g)>=1000000)badge(g,10)
}
function condition(g:Game) {
  const a=age(g), [study,work,gym,creative,social,play]=g.plan
  const [energy,mood,health]=g.stats, young=a<16
  const free=hours(g)-total(g.plan),load=study+work+creative, excess=Math.max(0,load-8)
  const genes=(i:number)=>g.birth.gene===i&&a>=12?(g.therapy>0?.25:1):0
  const strain=Math.max(0,load-7.5)*(young?.36:1)
  g.stress=clamp(g.stress*.86+strain*3.3+(energy<30?6:0)-gym-1.5*play-free*1.4)
  const fatigue=g.stress/22
  const injury=Math.max(0,gym-3)*(.36+.62*genes(1))+Math.max(0,gym-2)*genes(1)*.7
  const aging=Math.max(0,a-40)*.013+Math.max(0,a-65)*.036+Math.max(0,a-80)*.085
  const rest=(free*2.05+play*2.28+Math.min(2,gym)*.65+social*.48)*(energy<50?1-.21*genes(0):1)
  const dEnergy=(70-energy)*.132+rest-.515*load-.47*strain*strain-fatigue-injury+
    (has(g,'hardy')?1:0)+(has(g,'iron')?1.3:0)+(young?1:0)-Math.max(0,gym-3)*1.4
  const dMood=(67-mood)*.13+1.14*play+.86*social+Math.min(gym,3)*.49+creative*.35-.37*load-1.1-
    (1+genes(2))*strain-fatigue-(energy<28?2.5:0)+(g.partner>=0?.72:0)+(has(g,'calm')?1:0)
  const overwork=(energy<22?2.5:0)+(mood<22?1:0)+excess*.59+fatigue*.46
  const dHealth=(84-health)*.038+Math.min(gym,2)*.62-.55-aging-injury-(has(g,'iron')?.5:1)*overwork+
    (has(g,'hardy')?.35:0)-(gym===0?genes(4)*.78:0)-(mood<45?genes(3)*.82:0)-(a>40?genes(5)*.48:0)
  gain(g.stats,[dEnergy,dMood,dHealth,0])
  if(!g.checked&&a>=12&&(g.stats[2]<53||g.stress>50||(a>=18&&random(g)<.0028))){
    g.checked=true
    note(g,'health','隐性遗传特征显现 · '+GENES[g.birth.gene][0],GENES[g.birth.gene][1],true)
  }
  if(health>=32&&g.stats[2]<32)note(g,'health','健康进入危险区','立刻减少负荷，安排休息或去医院复诊。',true)
  if(energy>=28&&g.stats[0]<28)note(g,'health','精力告急','长期透支会损害健康，也可能触发过劳结局。')
  g.moodSum+=g.stats[1]
  if(g.therapy>0)g.therapy--
}
function learning(g:Game) {
  const a=age(g),[study,work,,art,social]=g.plan
  const factor=(a<6?.20:a<16?.46:1)*clamp(.45+g.stats[0]/185+g.stats[1]/460,.38,1.18)
  const legacy=has(g,'reborn')?.15:0
  const delta=[study*.12*(has(g,'smart')?1.25:1)+legacy,work*.123*(has(g,'focus')?1.2:1)+art*.02+legacy,
    social*.17*(has(g,'beauty')?1.25:1),art*.167*(has(g,'craft')?1.3:1)]
  for(let i=0;i<4;i++)g.skills[i]=clamp(g.skills[i]+factor*delta[i]*(1-g.skills[i]/124))
  g.studied+=study*30;g.worked+=a>=16?work*30:0
  if(g.school>0&&g.school<7){
    g.semesters++
    g.credits+=study*clamp(g.stats[0]*.006+.50,.4,1.06)*(has(g,'smart')?1.18:1)
    if(g.school>=4&&g.semesters>=SCHOOL_TIME[g.school]&&g.credits>=SCHOOL_CREDITS[g.school]){
      g.degree=g.school;g.school=7
      gain(g.stats,[0,12,0,5]);gain(g.skills,[4,2,2,0])
      note(g,'skill',DIPLOMAS[g.degree]+'毕业','拿到毕业证书，薪资与应聘成功率提高。',true)
      if(g.degree===6)badge(g,13)
    }
  }
}
function job(g:Game) {
  if(g.job<0)return
  const s=g.world.sectors[sectorOf(g.job)], work=g.plan[1]
  g.tenure++;g.employedMonths++
  const performance=(work-3.1)*(.44+g.stats[0]*.006)*(has(g,'focus')?1.2:1)+Math.min(g.plan[4],1)*.47-Math.max(0,g.plan[4]-2)*1.38
  g.xp=clamp(g.xp+performance,0,1400)
  const layoff=(work<3?.19:0)+(s.imbalance<-.12?(-s.imbalance-.12)*.10:0)+(g.stats[1]<22?.032:0)+(g.plan[4]>5?.06:0)
  if(random(g)<layoff){
    const compensation=Math.round(salary(g)*Math.min(3,g.tenure/12))
    g.cash+=compensation;g.job=-1;g.level=0;g.xp=0;g.tenure=0;gain(g.stats,[6,-12,0,-2])
    note(g,'job','你的工位被优化了',(work<3?'工时不足。':'公司缩减人力。')+'补偿 '+money(compensation)+'，已转为兼职。',true)
  }else if(g.level<4&&!promotionGates(g).length){
    g.level++;g.xp=0;g.bestLevel=Math.max(g.level,g.bestLevel)
    gain(g.stats,[0,10,0,3])
    if(g.level===4){
      badge(g,4)
      if(g.job>=6)flag(g,'legend')
    }
    note(g,'job','升职为'+jobName(g),'最新月薪 '+money(salary(g))+'，下月起生效。',true)
  }
}
function social(g:Game) {
  const hrs=g.plan[4],factor=has(g,'social')?1.3:1
  if(age(g)>=3&&hrs>0&&random(g)<hrs*(age(g)<18?.012:.023)*factor) {
    const f=meet(g,age(g)<16?'同学':g.job>=0?'同事':pick(g,['邻居','同好','朋友']))
    if(f)note(g,'bond','认识了'+f.name,INDUSTRIES[resident(g.world,f.id).job]+' · '+f.relation)
  }
  for(const f of g.contacts) {
    const npc=resident(g.world,f.id)
    const close=f.id===g.partner||f.relation==='家人'
    const attention=hrs*factor*(f.bond>=70?1.12:.92)*(close?.47:1.22/Math.sqrt(g.contacts.length))
    f.bond=clamp(f.bond+Math.min(2.4,attention)-(close?.29:.74)+(random(g)-.5)*1.15-(npc.employed?0:.26))
    // Ties formed by introductions also transmit job leads, beyond the player's own actions.
    if(!npc.employed&&f.introducedBy!==undefined&&f.bond>=45&&g.m%3===0) {
      const mentor=g.contacts.find(c=>c.id===f.introducedBy)
      if(mentor&&mentor.isWorking&&mentor.bond>=55){
        referResident(g.world,f.id,resident(g.world,mentor.id).job)
        f.bond=clamp(f.bond+1.4)
        mentor.bond=clamp(mentor.bond+.6)
      }
    }
    if(!npc.employed&&f.isWorking&&f.bond>65&&g.m-f.intro>36&&random(g)<.21) {
      note(g,'bond',f.name+' 正在找工作','可以在社交圈提供求职补助。')
      f.intro=g.m
    }
    if(npc.employed&&!f.isWorking&&f.helped) {
      f.bond=clamp(f.bond+15);f.helped=false;badge(g,15)
      note(g,'bond',f.name+' 重新入职了','你帮过的朋友主动发来内推机会。',true)
      g.referral=4;g.referredBy=f.id
    }
    f.isWorking=npc.employed
    if(f.id===g.partner&&f.bond<24){
      g.partner=-1;gain(g.stats,[0,-12,0,0]);note(g,'bond','和'+f.name+'渐行渐远','你们决定各自开始新的生活。',true)
    }
  }
  if(bonds(g)>=5)badge(g,3)
}
function birthday(g:Game){
  const a=age(g)
  const st=STAGES.find(s=>s[0]===a)
  if(st)note(g,'time',a+' 岁 · 进入'+st[1],a===18?'你的生活开销从今天起独立结算。':a===60?'可以选择退休、继续工作或完成人生结算。':'新的阶段，新的可能。',true)
  if(a===3)g.plan=[2,1,1,2,2,2]
  if(a===6||a===12||a===15){
    g.degree=a===6?0:a===12?1:2;g.school=g.degree+1
    if(g.credits>=SCHOOL_CREDITS[g.degree]&&a>6)gain(g.skills,[2,1,0,0])
    g.semesters=0;g.credits=0
    g.plan=[4,1,2,1,2,2]
    const f=meet(g,'同学',46)
    note(g,'skill','进入'+['小学','初中','高中'][g.degree],f?'新同桌叫'+f.name+'。':'新学期开始了。',true)
  }
  if(a===16){
    g.plan=[5,1,1,1,2,2]
    note(g,'money','解锁兼职与副业','每天分配时间打工，开始赚自己的零花钱。',true)
  }
  if(a===18){
    g.degree=3;g.school=g.skills[0]>=24?5:4;g.semesters=0;g.credits=0
    g.plan=[3,4,1,1,1,2];g.stats[3]=Math.max(60,g.stats[3])
    note(g,'skill',g.school===5?'考入大学，开启新生活':'进入职业学院','可在成长路线中调整学业，兼顾工作与学习。',true)
  }
  if(a===23)note(g,'money','家庭资助结束','恭喜经济独立，这是一则无法拒收的通知。',true)
  if(a>=90)badge(g,11)
}
export function tick(g:Game,perks:Talent[]=[]){
  if(g.ending||g.pending)return
  g.socialUsed=0;g.attempts=0;g.referral=Math.max(0,g.referral-1)
  finances(g);condition(g);learning(g);job(g)
  const shocks=tradeMonth(g.world,g.company)
  // Pay the final month of wages to the people who worked before releasing them.
  if(g.company&&(g.company.lossStreak>=8||g.company.reputation<4)){
    closeBusiness(g.world,g.company);g.company=null
    g.world.samples.at(-1)!.unemployment=g.world.unemployment
  }
  g.m++
  for(const {sector,loss} of shocks){
    const owned=g.units[sector]>0
    note(g,'market',INDUSTRIES[sector]+'泡沫破裂','单月 '+pct(loss)+'。'+(owned?'你的持仓受到冲击。':'杠杆买盘退场，投资者争相卖出。'),owned)
    if(owned){badge(g,14);gain(g.stats,[0,-5,0,0])}
  }
  social(g)
  g.weather=Math.floor(random(g)*10)
  if(g.m%12===0)birthday(g)
  if(g.m%3===0)g.lastPatch=patchIndex(g)%PATCHES.length
  if(g.m%12===0||g.m===1||g.m%3===0)record(g)
  const a=age(g)
  if(g.stats[2]<=0||g.stress>90&&g.stats[0]<6&&g.stats[2]<44&&random(g)<.1){
    const exhaustion=g.stress>52||g.plan[1]>=10
    end(g,exhaustion?1:3,exhaustion?'长期超负荷工作，你没能等到下一次调休。':'健康持续恶化，人生旅程就此结束。',perks)
  }else if((g.loan>g.world.salary*5.5&&net(g)<0)||(g.debtStreak>7&&g.stats[3]<6&&net(g)<0)){
    end(g,2,'应急借款超过偿付能力，地球服务器执行了个人破产清算。',perks)
  }else if(a>=100||(a>=68&&random(g)<Math.max(0,(a-66)**2*.000017)*(1.7-g.stats[2]/90))){
    finish(g,perks)
  }else maybeDraw(g)
  if(g.history.at(-1)?.m===g.m&&g.history.at(-1)?.key)record(g)
}
