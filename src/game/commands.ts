import { CERTS, EDUCATION, GENES, TRACKS, type Talent } from './content.ts'
import { alterCash, closeBusiness, INDUSTRIES, POP, referResident, resident } from './economy.ts'
import { ACTION_INFO, age, bonds, businessFee, certGates, cost, has, hiringGates, hours, jobName, loanLimit, net, odds, real, salary, schoolGate, total, type Command, type Game } from './model.ts'
import { badge, end, finish, flag, gain, meet, note, record } from './core.ts'
import { clamp, money, random } from './random.ts'

export function choose(g:Game,idx:number) {
  const e=g.pending, opt=e?.choices[idx]
  if(!e||!opt)return '选项不可用'
  if(opt.cash&&opt.cash<0&&-opt.cash>g.cash)return '现金不足'
  g.pending=null
  let result=opt.text
  if(opt.chance!==undefined&&random(g)>=opt.chance){
    result=(opt.fail??'尝试失败。')+' 情绪 −4'
    gain(g.stats,[0,-4,0,0])
  }else{
    if(opt.cash)g.cash+=opt.cash
    if(opt.referral)g.referral=Math.max(g.referral,opt.referral)
    if(g.company&&opt.reputation)g.company.reputation=clamp(g.company.reputation+opt.reputation)
    if(opt.trim!==undefined&&g.units[opt.trim]>0){
      const amount=g.units[opt.trim]*g.world.sectors[opt.trim].quote*.5
      result+=' · '+act(g,{type:'sell',sector:opt.trim,amount})
    }
    if(opt.stats)gain(g.stats,opt.stats)
    if(opt.skills)gain(g.skills,opt.skills)
    if(opt.performance&&g.job>=0)g.xp=Math.max(0,g.xp+opt.performance)
    if(opt.bond&&g.contacts.length) {
      const who=g.contacts.find(c=>e.title.includes(c.name)||e.text.includes(c.name))??
        g.contacts.find(c=>['two','double'].includes(e.id)?c.id===g.partner:e.label==='家庭日常'&&c.relation==='家人')??
        g.contacts[Math.floor(random(g)*g.contacts.length)]
      who.bond=clamp(who.bond+opt.bond*(has(g,'social')?1.2:1))
      result+=' · '+who.name
    }
    if(opt.meet) {
      const c=meet(g,opt.meet,38)
      if(c)result+=' · '+c.name
    }
    if(opt.next)g.queue.push({id:opt.next,due:g.m+(opt.after??3)})
    if(opt.flag)flag(g,opt.flag)
  }
  note(g,'event',e.title+' · '+opt.name,result,true)
  return result
}
export function clinicPrice(g:Game){return Math.round((g.checked?520:350)*cost(g))}
export function socialize(g:Game,c:Extract<Command,{type:'social'}>) {
  if(g.socialUsed>=3)return '本月社交机会已用完'
  if(g.stats[0]<6)return '需要至少 6 点精力'
  let msg=''
  if(c.action==='meet') {
    if(!Number.isInteger(c.id)||c.id<0||c.id>=POP||age(g)<3)return '暂不可结识'
    const person=meet(g,'同城好友',has(g,'social')?43:31,c.id)
    if(!person)return '暂时无法添加这位朋友'
    person.last=g.m
    msg='结识了'+person.name
  }else{
    const f=g.contacts.find(f=>f.id===c.id)
    if(!f)return '找不到这位联系人'
    if(f.last===g.m)return '本月已经互动过了'
    const target=resident(g.world,c.id)
    const bonus=has(g,'social')?1.25:1
    if(c.action==='connect') {
      if(age(g)<6||f.bond<48)return '年满 6 岁且亲密度达到 48 后可以请朋友牵线'
      // Introductions follow a real trade link. This biases who the player meets
      // towards people who can later refer them or work at their own business.
      const start=Math.floor(random(g)*POP)
      const contacts=new Set(g.contacts.map(v=>v.id))
      let id=-1
      for(let i=0;i<POP;i++){
        const j=(i+start)%POP
        if(contacts.has(j))continue
        const peer=resident(g.world,j)
        if(peer.job===target.job&&(i>90||peer.interest===target.interest)){id=j;break}
      }
      if(id===-1)return '朋友这会儿没有合适的人选'
      const newcomer=meet(g,'朋友的朋友',Math.min(55,25+f.bond*.28),id)
      if(!newcomer)return '通讯录满了，亲友太多，暂时无法添加'
      newcomer.introducedBy=f.id
      f.bond=clamp(f.bond-3)
      referResident(g.world,newcomer.id,target.job)
      gain(g.skills,[0,0,.7,0])
      msg=f.name+' 介绍你认识了'+newcomer.name
    }else if(c.action==='chat') {
      f.bond=clamp(f.bond+7*bonus)
      gain(g.stats,[0,4,0,0]);gain(g.skills,[0,0,.6,0])
      msg='和'+f.name+'聊到天黑，情绪 +4'
    }else if(c.action==='gift') {
      const amount=Math.round(cost(g)*180)
      if(g.cash<amount)return '现金不足'
      g.cash-=amount;alterCash(g.world,c.id,amount)
      f.bond=clamp(f.bond+14*bonus)
      msg='给'+f.name+'送了一份礼物'
    }else if(c.action==='refer') {
      if(f.bond<55||!target.employed||age(g)<18||g.m-f.intro<(g.certs.includes(2)?3:6))return '内推条件未满足'
      g.referral=4;g.referredBy=c.id;f.intro=g.m;f.bond=clamp(f.bond-4)
      msg=f.name+'愿意内推你，4 个月内面试成功率 +34%'
    }else if(c.action==='date'){
      if(age(g)<18||target.age<18||g.partner>=0||f.bond<75||f.relation==='家人')return '暂不满足伴侣条件'
      g.partner=f.id;f.bond=clamp(f.bond+10);gain(g.stats,[0,18,0,0]);badge(g,8)
      msg='你和'+f.name+'决定在一起了'
    }else if(c.action==='break') {
      if(g.partner!==f.id)return '尚未成为伴侣'
      g.partner=-1;f.bond=35;gain(g.stats,[0,-8,0,0]);msg='你和'+f.name+'选择和平分手'
    }else {
      if(target.employed||g.cash<Math.round(cost(g)*300))return '对方在职或现金不足'
      const amount=Math.round(cost(g)*300)
      g.cash-=amount;alterCash(g.world,c.id,amount);f.helped=true;f.bond=clamp(f.bond+15)
      gain(g.stats,[0,2,0,4])
      msg='给'+f.name+'提供了求职补助'
    }
    f.last=g.m
    referResident(g.world,f.id,target.job)
  }
  g.socialUsed++
  gain(g.stats,[-6,0,0,0])
  note(g,'bond',msg,'',true)
  return msg
}
function validK(k:number,n:number){return Number.isInteger(k)&&k>=0&&k<n}
export function act(g:Game,c:Exclude<Command,{type:'advance'}>,perks:Talent[]=[]):string {
  if(g.ending)return '本次人生已结束'
  if(g.pending&&c.type!=='choose')return '请先处理当前事件'
  if(c.type==='choose'){
    const msg=choose(g,c.which)
    if(g.stats[2]<=0)end(g,3,'一次冒险的决定耗尽了最后的健康。',perks)
    return msg
  }
  if(c.type==='plan') {
    if(c.plan.length!==ACTION_INFO.length||total(c.plan)>hours(g)||c.plan.some(n=>!Number.isInteger(n)||n<0))return '计划超过可用时间'
    g.plan=[...c.plan]
    return ''
  }
  if(c.type==='social')return socialize(g,c)
  let msg=''
  switch(c.type) {
    case 'school': {
      const i=c.index
      if(!validK(i,8)||i<4)return '课程不可用'
      const gate=schoolGate(g,i)
      if(gate)return gate
      g.school=i;g.semesters=0;g.credits=0
      msg='选择了'+EDUCATION[i]+'路线'
      note(g,'skill',msg,'',true);break
    }
    case 'cert': {
      const i=c.index
      if(!validK(i,CERTS.length))return '未知证书'
      const gate=certGates(g,i)
      if(gate)return gate
      const price=Math.round(CERTS[i].price*cost(g))
      g.cash-=price;g.certs.push(i)
      gain(g.stats,[-10,4,0,2])
      badge(g,2)
      msg='取得「'+CERTS[i].name+'」'
      note(g,'skill',msg,'考试花费 '+money(price),true);break
    }
    case 'apply': {
      const j=c.index
      if(!validK(j,TRACKS.length))return '未知岗位'
      const gates=hiringGates(g,j)
      if(gates.length)return gates.join(' · ')
      g.attempts=1
      const chance=odds(g,j)
      g.referral=0;g.referredBy=-1
      if(random(g)<chance) {
        g.job=j;g.level=0;g.tenure=0;g.xp=0
        gain(g.stats,[0,6,0,1])
        if(j>=6)badge(g,9)
        msg='入职成功 · '+jobName(g)
        note(g,'job',msg,'月薪 '+money(salary(g))+'，每天工作 7 小时可拿全薪。',true)
      }else{
        gain(g.stats,[0,-3,0,0])
        msg='面试未通过，下个月可以再投递'
        note(g,'job',msg,'人事部表示会把简历长期存入人才库。')
      }
      break
    }
    case 'quit':{
      if(g.job<0)return '尚未入职'
      msg='离开了'+jobName(g)+'岗位'
      g.job=-1;g.level=0;g.xp=0;g.tenure=0;gain(g.stats,[10,8,0,0]);note(g,'job',msg,'',true);break
    }
    case 'retire':{
      if(age(g)<60||g.retired)return '退休条件未满足'
      g.job=-1;g.retired=true;g.level=0;g.xp=0;g.tenure=0
      msg='正式退休 · 开始领取养老金'
      note(g,'job',msg,'',true);break
    }
    case 'start':{
      if(g.company||age(g)<18||!validK(c.index,6))return '暂时无法创业'
      const amount=businessFee(g)
      if(g.cash<amount)return '创业资金不足'
      if(g.stats[3]<45)return '信用需达到 45'
      g.cash-=amount
      g.company={sector:c.index,level:1,team:[],policy:0,hires:0,exits:0,payroll:0,reputation:g.flags.includes('incubator')?56:35,months:0,lossStreak:0,lastProfit:0}
      msg='创立了'+INDUSTRIES[c.index]+'工作室'
      badge(g,7);note(g,'job',msg,'每日分配 3 小时以上经营，留意行业供需。',true);break
    }
    case 'policy':{
      if(!g.company||![-1,0,1].includes(c.value))return '工资方案无效'
      if(g.company.policy===c.value)return ''
      g.company.policy=c.value
      msg='工资方案改为'+['控制成本','行业标准','高薪留才'][c.value+1]
      note(g,'job',msg);break
    }
    case 'expand':{
      const b=g.company
      if(!b||b.level>=5||b.reputation<40+b.level*6)return '经营口碑不足或已满级'
      const amount=businessFee(g)*b.level
      if(g.cash<amount)return '扩张资金不足'
      g.cash-=amount;b.level++;b.reputation-=8
      msg='公司扩张至 '+b.level+' 级'
      note(g,'job',msg,'投入 '+money(amount),true);break
    }
    case 'close':{
      if(!g.company)return '暂无公司'
      const amount=Math.round(businessFee(g)*g.company.level*g.company.reputation*.004)
      closeBusiness(g.world,g.company);g.cash+=amount;g.company=null;msg='卖出公司，收回 '+money(amount)
      note(g,'job',msg,'',true);break
    }
    case 'buy': case 'sell':{
      const k=c.sector,amt=c.amount
      if(!validK(k,6)||age(g)<18||!Number.isFinite(amt)||amt<=0)return '交易无效'
      const price=g.world.sectors[k].quote,fee=has(g,'business')?.001:.002
      if(c.type==='buy'){
        if(g.cash<amt)return '余额不足'
        g.cash-=amt;g.units[k]+=amt*(1-fee)/price;g.costBasis[k]+=amt
        g.world.stockDemand[k]+=Math.min(9,amt/g.world.salary)
        badge(g,5);msg='买入'+INDUSTRIES[k]+' '+money(amt)
      }else{
        const shares=Math.min(g.units[k],amt/price)
        if(shares<=0)return '没有可卖出的份额'
        const value=shares*price*(1-fee)
        g.costBasis[k]*=1-shares/g.units[k]
        g.cash+=value;g.units[k]-=shares
        if(g.units[k]<1e-7)g.units[k]=g.costBasis[k]=0
        g.world.stockDemand[k]-=Math.min(9,value/g.world.salary)
        msg='卖出'+INDUSTRIES[k]+'，到账 '+money(value)
      }
      note(g,'market',msg,'成交价 '+price.toFixed(2));break
    }
    case 'borrow':case 'repay':{
      const n=c.amount
      if(age(g)<18||!Number.isFinite(n)||n<=0)return '金额无效'
      if(c.type==='borrow'){
        if(g.stats[3]<30||n>loanLimit(g))return '信用额度不足'
        g.loan+=n;g.cash+=n;gain(g.stats,[0,0,0,-2]);msg='借入 '+money(n)
      }else{
        const v=Math.min(n,g.loan,g.cash)
        if(v<=0)return '暂无还款金额'
        g.loan-=v;g.cash-=v;gain(g.stats,[0,0,0,v/g.world.salary*2]);msg='已还款 '+money(v)
      }
      note(g,'money',msg);break
    }
    case 'buyHome':{
      const down=g.world.house*.25
      if(age(g)<18||g.home||g.cash<down||g.stats[3]<60)return '需要年满 18 岁、25% 首付与 60 信用'
      g.cash-=down;g.mortgage=g.world.house-down;g.term=240;g.home=true;g.world.houseBid++
      badge(g,6);msg='买下了第一间属于自己的房子'
      note(g,'money',msg,'首付 '+money(down)+'，浮动利率 20 年等额本息。',true);break
    }
    case 'sellHome':{
      if(!g.home)return '暂无房产'
      const proceeds=g.world.house*.975-g.mortgage
      if(proceeds+g.cash<0)return '现金不足以结清房贷'
      g.cash+=proceeds;g.home=false;g.term=0;g.mortgage=0;g.world.houseBid--
      msg='售出住房，结清后 '+money(proceeds)
      note(g,'money',msg,'',true);break
    }
    case 'clinic':{
      const price=clinicPrice(g)
      if(g.cash<price)return '医疗费不足'
      if(g.treated===g.m)return '本月已就诊'
      g.cash-=price;g.therapy=6;g.treated=g.m
      msg=g.checked?'复诊完成，健康 +12':'发现隐性遗传特征 · '+GENES[g.birth.gene][0]
      gain(g.stats,[3,0,g.checked?12:6,0]);g.checked=true
      g.world.extraOrders[1]+=price
      note(g,'health',msg,'未来 6 个月遗传影响降低 75%。',true);break
    }
    case 'settle':{
      if(age(g)<60&&real(g)<2500000&&!(g.job>=6&&g.level===4))return '60 岁或达成特殊通关条件后可结算'
      finish(g,perks,true);return '人生已结算'
    }
  }
  if(real(g)>=1000000)badge(g,10)
  if(bonds(g)>=5)badge(g,3)
  if(net(g)<-g.world.salary*12)end(g,2,'资不抵债，债权人申请强制清算。',perks)
  if(g.ending)record(g)
  return msg
}
