import { INDUSTRIES } from './economy.ts'
import { age, bonds, cost, type Game, type Encounter, type Choice } from './model.ts'
import { money, pick, random } from './random.ts'

// Choice costs are specified in launch-year purchasing power and locked in when drawn.
function card(id:string,label:string,icon:string,title:string,text:string,...choices:Choice[]):Encounter {
  return {id,label,icon,title,text,choices}
}
export function drawEvent(g:Game, forced?:string):Encounter|null {
  const a=age(g), [learn,work,gym,creative,social,play]=g.plan
  const candidates=g.contacts.filter(c=>c.bond>=35&&c.relation!=='家人')
  const friend=(candidates.length?pick(g,candidates):null)?.name||'老同学'
  const pool:Encounter[]=[]
  const add=(when:boolean,e:Encounter)=>{
    if(forced?e.id===forced:when&&(g.seen[e.id]===undefined||g.m-g.seen[e.id]>96))pool.push(e)
  }
  add(a<3,card('first','婴儿奇遇','milk','凌晨三点的发布会','你学会了发声。全家最忠实的两名观众已经连续三晚到场，掌声逐渐变成了哈欠。',
    {name:'再来一首',text:'魅力 +3，精力 −8',skills:[0,0,3,0],stats:[-8,0,0,0]},
    {name:'宣布散会',text:'精力 +9，亲密度 +5',stats:[9,0,0,0],bond:5}))
  add(a<3,card('grab','成长事件','star','抓周模拟器','桌上有键盘、听诊器和一只纸箱。亲戚们已经替你写好了三份职业规划。',
    {name:'先拆键盘',text:'实务 +3，创意 +1',skills:[0,3,0,1]},
    {name:'研究听诊器',text:'学识 +3，情绪 +4',skills:[3,0,0,0],stats:[0,4,0,0]},
    {name:'住进纸箱',text:'创意 +4',skills:[0,0,0,4]}))
  add(a<6,card('toy','家庭日常','cat','毛绒玩具失踪案','你发现玩具在洗衣机里参加离心训练。它暂时拒绝接受采访。',
    {name:'主持救援',text:'实务 +2，亲密度 +4',skills:[0,2,0,0],bond:4},
    {name:'画一份寻物启事',text:'情绪 +4，创意 +2',stats:[0,4,0,0],skills:[0,0,0,2]}))
  add(a>=3&&a<12,card('draw','童年限定','paint','这幅画值一颗糖','老师让大家画未来的自己。隔壁桌画了一台不用上班的自动取款机。',
    {name:'画自己的城市',text:'创意 +3，学识 +1',skills:[1,0,0,3]},
    {name:'画全班同学',text:'认识一名玩伴，魅力 +2',skills:[0,0,2,0],meet:'玩伴'}))
  add(a>=5&&a<16,card('school','校园风云','book','今天我值日','黑板上写着「劳动最光荣」。写这句话的人提前放学了。',
    {name:'留下擦黑板',text:'信用 +4，精力 −6',stats:[-6,0,0,4]},
    {name:'发明自动板擦',text:'实务 +1，创意 +3',skills:[0,1,0,3]},
    {name:'叫朋友一起',text:'亲密度 +6，魅力 +1',bond:6,skills:[0,0,1,0]}))
  add(a>=6&&a<18,card('exam','校园风云','book','这道题超纲了','监考老师说这题是送分题。你看了三遍，没找到收货地址。',
    {name:'硬着头皮算',text:'精力 −9，学识 +3',stats:[-9,0,0,0],skills:[3,0,0,0]},
    {name:'先写会的',text:'情绪 +6，学识 +1',stats:[0,6,0,0],skills:[1,0,0,0]}))
  add(a>=8&&a<18,card('pocket','家庭日常','coin','压岁钱托管中心','家人提出代为保管红包，承诺成年后归还。过去十年没有公开年报。',
    {name:'开一张收据',text:'信用 +3，未来收到回款',stats:[0,0,0,3],next:'return',after:12},
    {name:'我有自己的金库',text:'获得一笔现金',cash:280}))
  add(false,card('return','后续回响','coin','第一笔到期存款','家人翻出了你去年的收据。亲情理财产品意外地兑付了利息。',
    {name:'收下本息',text:'信用 +2',cash:435,stats:[0,0,0,2]},
    {name:'请大家吃饭',text:'情绪 +10，亲密度 +12',stats:[0,10,0,0],bond:12}))
  add(a>=12&&a<22,card('club','校园风云','game','社团招新','摄影社急需一位会写文案、会剪视频、最好还会修打印机的「零基础」新人。',
    {name:'把名字写上去',text:'结识社团好友，3 个月后交作品',meet:'社团好友',skills:[0,0,2,0],next:'film',after:3},
    {name:'我只想当观众',text:'精力 +8，情绪 +6',stats:[8,6,0,0]}))
  add(false,card('film','后续回响','camera','片尾有你的名字','社团的作品上了首页。有位路人说看哭了，另一位问你用的什么滤镜。',
    {name:'开通个人频道',text:'解锁创作者路线条件，创意 +5',flag:'channel',skills:[0,0,0,5]},
    {name:'把设备还回去',text:'亲密度 +12，信用 +6',bond:12,stats:[0,0,0,6]}))
  add(a>=15&&learn>=3,card('midnight','进修事件','book','凌晨四点的图书馆','闭馆广播响了三遍。你和最后一盏台灯之间，只剩下一份没写完的计划。',
    {name:'再战一小时',text:'学识 +4，精力 −15',skills:[4,0,0,0],stats:[-15,-2,0,0]},
    {name:'跟台灯道晚安',text:'精力 +10，健康 +2',stats:[10,0,2,0]}))
  add(a>=18&&a<=24,card('firstJob','人生岔路','case','一份「有前途」的邀请','一间只有两个工位的工作室想请你当联合创始人。另一个工位，坐着老板的猫。',
    {name:'接受邀请',text:'实务 +3，结识创业者，2 个月后看结果',meet:'创业者',next:'payout',after:2,skills:[0,3,0,0],stats:[-8,0,0,0]},
    {name:'先谈现金',text:'接下一单短期外包，信用 +2',cash:640,stats:[0,0,0,2]},
    {name:'我更想认识猫',text:'情绪 +14，魅力 +2',stats:[0,14,0,0],skills:[0,0,2,0]}))
  add(false,card('payout','后续回响','cat','天使投资人来了','猫踩着键盘发出了商业计划书。投资人认为这种极简风格相当超前。',
    {name:'出售股份',text:'获得一次分红',cash:1850},
    {name:'负责团队运营',text:'实务 +4，亲密度 +10',skills:[0,4,0,0],bond:10,flag:'incubator'}))
  add(a>=16&&g.stats[0]<42,card('sleep','健康预警','bolt','电量仅剩 1%','手表建议你站起来走走。你决定先说服自己从地铁座位上起来。',
    {name:'请假补觉',text:'精力 +22，健康 +4，绩效 −6',stats:[22,0,4,0],performance:-6},
    {name:'再来杯双份浓缩',text:'精力 +9，健康 −4',cash:-26,stats:[9,0,-4,0]}))
  add(a>=18&&work>=6,card('overtime','职场风云','case','最后改一版','晚上十点，客户发来了名为「最终版_确定_真的不改了_7」的文件。',
    {name:'收到，马上改',text:'绩效 +9，精力 −14',cash:480,stats:[-14,-4,-1,0],performance:9},
    {name:'设置自动回复',text:'情绪 +9，信用 −2',stats:[0,9,0,-2]},
    {name:'开会确认需求',text:'实务 +2，魅力 +1',skills:[0,2,1,0]}))
  add(g.job>=0,card('cake','职场风云','pizza','这饼有点大','老板说公司上市后人人都有期权。隔壁面包店想请他去当首席画饼师。',
    {name:'选择相信',text:'绩效 +15，情绪 −6',performance:15,stats:[0,-6,0,0]},
    {name:'还是谈谈加薪吧',text:'60% 拿到项目奖金，否则情绪 −4',chance:.6,cash:1360,fail:'谈判失败，主管给你点了个赞。'},
    {name:'去隔壁买面包',text:'结识新朋友，情绪 +7',meet:'邻居',stats:[0,7,0,0],cash:-22}))
  add(g.job>=0&&social>1,card('water','职场风云','chat','茶水间情报局','同事用三根吸管和一包咖啡糖，给你演示了组织架构的最新变化。',
    {name:'跟进这条线索',text:'结识同行，绩效 +5',meet:'同行',performance:5},
    {name:'帮同事冲杯咖啡',text:'亲密度 +7，信用 +3',bond:7,stats:[0,0,0,3]}))
  add(a>=16&&creative>1,card('viral','灵感爆发','camera','一夜出圈','你随手发的作品有了十万次播放。平台准备向你支付一顿早餐的创作激励。',
    {name:'趁热日更',text:'创意 +4，精力 −10，开通频道',skills:[0,0,0,4],stats:[-10,0,0,0],flag:'channel',cash:15},
    {name:'接一条广告',text:'信用 −3',cash:1088,stats:[0,0,0,-3]}))
  add(g.company!==null,card('client','经营事件','chart','甲方要五彩斑斓的黑','客户希望预算腰斩、工期减半，并保留「可以随时反悔」的权利。',
    {name:'重新报价',text:'实务 +2，获得预付款',skills:[0,2,0,0],cash:1250},
    {name:'婉拒并推荐同行',text:'结识同行，亲密度 +8',meet:'合作伙伴',bond:8}))
  add(a>=15&&social>0,card('dinner','社交事件','chat',friend+' 发来聚餐邀请','群里 12 个人，11 个说「都行」。坐标在城市另一头，末班车还有一小时。',
    {name:'准时赴约',text:'亲密度 +10，情绪 +8',stats:[-4,8,0,0],bond:10,cash:-86},
    {name:'改约周末',text:'精力 +6，亲密度 −2',stats:[6,0,0,0],bond:-2},
    {name:'提议视频聚餐',text:'魅力 +2，亲密度 +4',skills:[0,0,2,0],bond:4}))
  add(a>=18&&bonds(g)>=2,card('startup','社交事件','coin','友谊的天使轮',friend+' 邀你投资一款帮人找手机的手机应用。你们聊了很久，最后没找到手机。',
    {name:'资助第一版',text:'半年后查看项目进展',cash:-960,next:'exit',after:6,bond:8},
    {name:'只提供情绪价值',text:'亲密度 +3',bond:3}))
  add(false,card('exit','后续回响','chart','项目到了交卷日','应用正式上线了。首批用户全是来给旧手机找新主人的。',
    {name:'尝试融资退出',text:'55% 收到回款，失败时情绪 −4',cash:3300,chance:.55,fail:'融资失败，你收获了一个终身会员。'},
    {name:'把股份送给朋友',text:'亲密度 +15，信用 +9',bond:15,stats:[0,0,0,9]}))
  const sector=g.world.sectors.findIndex(b=>b.bubble)
  add(a>=18&&sector>=0,card('hot','市场异动','chart','这次真的不一样？',INDUSTRIES[Math.max(0,sector)]+'基金的讨论热度创下新高。连电梯广告都在传授财富自由的秘诀。',
    {name:'研究财务报表',text:'学识 +3，精力 −5',skills:[3,0,0,0],stats:[-5,0,0,0]},
    {name:'靠卖课变现',text:'信用 −8',cash:980,stats:[0,0,0,-8]}))
  add(a>=18&&!g.home,card('lease','租房风波','home','房东想和你谈谈','房东表示地铁快通了。你查了规划，发现那是另一座城市的地铁。',
    {name:'拿规划图谈判',text:'退回部分租金，实务 +1',cash:360,skills:[0,1,0,0]},
    {name:'与朋友合住',text:'结识室友，情绪 +5',meet:'室友',stats:[0,5,0,0]}))
  add(g.home,card('roof','房产事件','home','楼上正在练踢踏舞','物业建议你也培养一个爱好，比如打鼓。',
    {name:'买隔音材料',text:'健康 +3，精力 +8',cash:-570,stats:[8,0,3,0]},
    {name:'参加业委会',text:'魅力 +2，结识邻居',skills:[0,0,2,0],meet:'邻居'}))
  add(a>=16&&g.loan>0,card('loan','财务警告','coin','额度已为你提升','银行认为你很需要一笔钱，理由是你上次借的钱还没还。',
    {name:'拒绝并整理账单',text:'信用 +7，实务 +2',skills:[0,2,0,0],stats:[-2,0,0,7]},
    {name:'先关掉推送',text:'情绪 +5',stats:[0,5,0,0]}))
  add(a>=10&&gym>=2,card('run','运动事件','shoe','城市五公里','主办方承诺完赛就有奖牌。你发现奖牌比报名费重。',
    {name:'挑战个人纪录',text:'健康 +5，精力 −12',stats:[-12,5,5,0]},
    {name:'沿途当志愿者',text:'信用 +5，结识跑友',stats:[0,4,0,5],meet:'跑友'}))
  add(a>=12&&play>=2,card('game','休闲事件','game','再玩最后一局','系统弹窗提醒你已经连续在线四小时。窗外的太阳替你按下了确认。',
    {name:'真的最后一局',text:'情绪 +10，精力 −10',stats:[-10,10,0,0]},
    {name:'立即下线',text:'健康 +3，精力 +6',stats:[6,0,3,0]}))
  add(a>=30,card('old','生活插曲','camera','十年前的今天','相册给你推送了一张旧照片。画面里的你，拿着一杯当时觉得很贵的咖啡。',
    {name:'找老朋友叙旧',text:'亲密度 +9，情绪 +7',stats:[0,7,0,0],bond:9},
    {name:'复刻这张照片',text:'创意 +2，情绪 +5',skills:[0,0,0,2],stats:[0,5,0,0]}))
  add(a>=50,card('check','健康事件','heart','体检报告加厚版','医生说要保持好心情，也建议你少看体检报告。',
    {name:'认真复诊',text:'健康 +9',cash:-650,stats:[0,0,9,0]},
    {name:'和朋友散步',text:'亲密度 +5，健康 +3',bond:5,stats:[0,0,3,0]}))
  add(a>=60,card('late','银发限定','flower','广场舞领队竞选','你的竞争对手拥有两台音响和三十年的年会经验。',
    {name:'上台即兴发挥',text:'魅力 +4，情绪 +10',skills:[0,0,4,0],stats:[-6,10,0,0]},
    {name:'负责选曲',text:'结识舞伴，健康 +4',meet:'舞伴',stats:[0,0,4,0]}))
  add(g.partner>=0,card('two','相伴时光','heart','把时间空出来','两个人的日程表重叠在一起，只剩周日傍晚的一小块空白。',
    {name:'一起看日落',text:'亲密度 +9，情绪 +8',bond:9,stats:[0,8,0,0]},
    {name:'准备一次旅行',text:'亲密度 +16，健康 +4',cash:-1350,bond:16,stats:[0,9,4,0]}))
  add(a>=6,card('rain','城市奇遇','sun','天台上的橘猫','一只橘猫盯着你手里的食物。管理处张贴的「请勿投喂」通知上印满了爪印。',
    {name:'陪它晒会儿太阳',text:'情绪 +8，精力 +4',stats:[4,8,0,0]},
    {name:'拍一组写真',text:'创意 +2，情绪 +4',skills:[0,0,0,2],stats:[0,4,0,0]}))
  // Stories whose payoff uses the market and household state at the time they return.
  const w=g.world, highest=w.sectors.reduce((k,s,j)=>s.imbalance>w.sectors[k].imbalance?j:k,0)
  const held=g.units.reduce((k,units,j)=>units*w.sectors[j].quote>g.units[k]*w.sectors[k].quote?j:k,0)
  const holding=g.units[held]*w.sectors[held].quote, short=w.sectors[highest]
  const alumni=g.contacts.find(c=>c.introducedBy!==undefined)
  add(a<2,card('press','婴儿奇遇','smile','人类首次直立行走','你迈出了第一步。五台手机没拍到，大家一致要求再来一次。',
    {name:'拒绝返场',text:'精力 +7，情绪 +5',stats:[7,5,0,0]},
    {name:'再走一步',text:'实务 +2，亲密度 +6',skills:[0,2,0,0],bond:6}))
  add(a<3,card('remote','家庭日常','game','谁掌握了遥控器','你发现一个按钮可以让全家人同时站起来。从来没有一款游戏如此真实。',
    {name:'研究按键布局',text:'学识 +2，创意 +2',skills:[2,0,0,2]},
    {name:'归还最高权力',text:'亲密度 +8，信用 +2',bond:8,stats:[0,0,0,2]}))
  add(a>=3&&a<6,card('castle','幼儿园','home','房地产的第一课','你在沙坑盖了一座城堡。隔壁小朋友指着围墙说，这是他的停车位。',
    {name:'一起修条路',text:'结识玩伴，实务 +2',meet:'玩伴',skills:[0,2,0,0]},
    {name:'建一座空中花园',text:'创意 +4',skills:[0,0,0,4]}))
  add(a>=6&&a<13,card('flea','校园风云','coin','跳蚤市场开张','橡皮标价两块，承诺买一送一。赠品是上次考试没擦干净的答案。',
    {name:'摆摊卖旧书',text:'实务 +2，信用 +3',cash:36,skills:[0,2,0,0],stats:[0,0,0,3]},
    {name:'向隔壁借本书',text:'结识书友，学识 +3',meet:'书友',skills:[3,0,0,0]}))
  add(a>=9&&a<19,card('seedling','校园风云','flower','发芽的实验报告','科学作业要求种一粒豆子，记录每天的变化。第七天，你已经把土拍出了七种滤镜。',
    {name:'继续浇水',text:'2 个月后揭晓，学识 +1',skills:[1,0,0,0],next:'harvest',after:2},
    {name:'写一篇关于等待的散文',text:'创意 +4',skills:[0,0,0,4]}))
  add(false,card('harvest','后续回响','flower','一根豆苗冲上热搜','你的延时摄影在班上循环播放。校长把它放进了招生宣传片，标题叫「向上生长」。',
    {name:'索取署名',text:'魅力 +4，信用 +6',stats:[0,0,0,6],skills:[0,0,4,0]},
    {name:'做第二集',text:'开通个人频道，创意 +4',flag:'channel',skills:[0,0,0,4]}))
  add(a>=16&&g.school<7,card('group','校园风云','book','五个人的独角戏','小组报告还剩两页。群里四个头像同时变灰，留下一个「正在输入」的你。',
    {name:'一个人通宵做完',text:'学识 +4，精力 −12，健康 −2',skills:[4,0,0,0],stats:[-12,-4,-2,0]},
    {name:'按贡献写名单',text:'信用 +6，亲密度 −4',stats:[0,0,0,6],bond:-4},
    {name:'发起现场答辩',text:'魅力 +3，结识同学',skills:[0,0,3,0],meet:'同学'}))
  add(a>=18&&g.school===5,card('field','校园风云','case','暑期实习面试','招聘条件要求本科在读、两年经验、可全职坐班。你确认了一下，自己只有一个暑假。',
    {name:'帮老师跑课题',text:'学识 +4，3 个月后交成果',skills:[4,0,0,0],next:'lab',after:3},
    {name:'做个周末兼职',text:'实务 +2',skills:[0,2,0,0],cash:570}))
  add(false,card('lab','后续回响','cup','作者顺序的艺术','成果顺利发表了。你在致谢倒数第二行，排在实验室咖啡机后面。',
    {name:'找导师要推荐信',text:'4 个月内面试成功率 +34%',referral:4},
    {name:'给咖啡机颁个奖',text:'情绪 +12，魅力 +2',stats:[0,12,0,0],skills:[0,0,2,0]}))
  add(g.school===6,card('thesis','研究生活','book','再加一组对照','导师说改完这组就可以毕业。上一次听到这句话时，电脑还有三年保修。',
    {name:'熬夜补实验',text:'学识 +6，精力 −16，健康 −2',stats:[-16,0,-2,0],skills:[6,0,0,0]},
    {name:'请教已毕业的师姐',text:'结识校友，4 个月内获得内推',meet:'校友',referral:4}))
  add(g.job>=0&&g.level>=1,card('manage','管理日常','case','谁来开这个会','你刚从会议室出来，收到了一场关于减少会议数量的会议邀请。参会人数 56。',
    {name:'发一页纸的结论',text:'绩效 +12，实务 +2',performance:12,skills:[0,2,0,0]},
    {name:'把团队带出去散步',text:'健康 +4，亲密度 +7',stats:[3,3,4,0],bond:7}))
  add(g.job>=0&&w.unemployment>.058,card('transfer','职场危机','bolt','开放工位又多了','公司正在「扁平化」。同事们统计了一下，发现消失的都是桌子下面的人。',
    {name:'接受跨组项目',text:'绩效 +15，精力 −9，4 个月后验收',stats:[-9,0,0,0],performance:15,next:'audit',after:4},
    {name:'给老同事打电话',text:'获得 5 个月内推，亲密度 +3',bond:3,referral:5}))
  add(false,card('audit','后续回响','shield','项目验收日',g.job>=0?'你终于交付了全部需求。客户这时才第一次打开需求文档。':'虽然已经离职，群里还在问你，那个文件究竟放在哪个文件夹。',
    {name:'整理交接文档',text:'信用 +8，实务 +3',stats:[-3,0,0,8],skills:[0,3,0,0]},
    {name:'按次收顾问费',text:'拿到项目尾款',cash:g.job>=0?1620:670}))
  add(g.job<0&&!g.retired&&a>=19,card('resume','求职奇遇','case','您与岗位高度匹配','平台给你推荐了三份工作，两份在隔壁城市，一份是你刚刚离开的公司。',
    {name:'给学长发消息',text:'获得 4 个月内推，精力 −6',stats:[-6,0,0,0],referral:4},
    {name:'摆个周末摊位',text:'魅力 +3，实务 +1',skills:[0,1,3,0],cash:260}))
  add(g.job===6||g.flags.includes('channel'),card('stream','创作日常','camera','观众想看真实生活','粉丝想知道你每天怎么保持精致。你把镜头外堆着的快递箱往后推了推。',
    {name:'拍一期真实幕后',text:'创意 +4，情绪 +9',skills:[0,0,0,4],stats:[0,9,0,0]},
    {name:'接品牌合作',text:'拿到首付款，2 个月后验收',cash:1390,next:'collab',after:2}))
  add(false,card('collab','后续回响','star','品牌方的最后一句话','请自然地说出这段三百字的口播，最好像第一次想到的一样。',
    {name:'单独标明广告',text:'信用 +9，拿到尾款',cash:840,stats:[0,0,0,9]},
    {name:'加一次直播',text:'精力 −14，魅力 +3',cash:2130,stats:[-14,-5,0,0],skills:[0,0,3,0]}))
  add(a>=18&&short.imbalance>.07,card('rushOrder','市场风向','chart',INDUSTRIES[highest]+'急单','这个月，行业订单超过了产能。有人愿意预付费用，请你把「下月交付」改成「昨天交付」。',
    {name:'接单，把排期写清楚',text:'拿到预付，2 个月后按届时的供需结款',cash:540,stats:[-8,0,0,0],next:'deliver'+highest,after:2},
    {name:'介绍一位同行',text:'结识同行，信用 +5',stats:[0,0,0,5],meet:'同行'}))
  for(let i=0;i<INDUSTRIES.length;i++)if(forced==='deliver'+i){
    const demand=w.sectors[i].imbalance
    add(false,card('deliver'+i,'后续回响','coin',INDUSTRIES[i]+'交货日',demand>0?'订单还在排队。采购把你改备注为「下次也找这位」。':'产能终于赶上了需求，客户开始逐字阅读合同里的退款条款。',
      {name:'按市价结款',text:'按本月订单缺口浮动',cash:Math.max(80,Math.round(910+demand*3400))},
      {name:'折价换合作机会',text:'内推 6 个月，实务 +3',referral:6,skills:[0,3,0,0]}))
  }
  add(holding>=100,card('fundLetter','持仓事件','chart','一封致长期持有人的信','你持有最多的'+INDUSTRIES[held]+'基金本月'+(w.sectors[held].change>=0?'上涨':'下跌')+Math.abs(w.sectors[held].change*100).toFixed(1)+'%。经理花了三页解释什么叫「长」。',
    {name:'减仓一半',text:'按现价赎回一半持仓，扣除交易费',trim:held,stats:[2,4,0,0]},
    {name:'研究底层业务',text:'学识 +3，实务 +2',skills:[3,2,0,0]}))
  add(a>=18&&w.inflation>.03,card('shrink','通胀见闻','coin','包装一切照旧','物价同比上涨 '+(w.inflation*100).toFixed(1)+'%。你买的酸奶没涨价，吸管却再也够不到底了。',
    {name:'组织社区团购',text:'结识邻居，实务 +2',meet:'邻居',skills:[0,2,0,0]},
    {name:'给厂家寄一把尺',text:'情绪 +10，创意 +2',stats:[0,10,0,0],skills:[0,0,0,2],cash:-18}))
  add(a>=18&&w.inflation<0,card('lower','市场见闻','home','明天更便宜吗','价格连着降。家具店说今天是最后一天，橱窗里的牌子已经晒褪色了。',
    {name:'给休息区添张椅子',text:'精力 +14，健康 +4',cash:-260,stats:[14,0,4,0]},
    {name:'继续观察',text:'学识 +3',skills:[3,0,0,0]}))
  add(g.mortgage>0,card('rate','房贷事件','home','利率来信','基准利率变为 '+(w.rate*100).toFixed(2)+'%。你第一次发现自己对小数点后两位有这么深的感情。',
    {name:'做一张还款计划表',text:'金融常识也算学识 +3，信用 +5',skills:[3,0,0,0],stats:[0,0,0,5]},
    {name:'关掉计算器去睡觉',text:'精力 +15',stats:[15,0,0,0]}))
  add(!!g.company&&!!g.company.team.length,card('retreat','经营事件','case','团建结束得太晚','工作室的 '+(g.company?.team.length??0)+' 名员工投票选出了最受欢迎的团建项目。得票率 100% 的是准点下班。',
    {name:'直接放假',text:'公司口碑 +9，情绪 +6',reputation:9,stats:[2,6,0,0]},
    {name:'办行业交流会',text:'公司口碑 +5，结识合作伙伴',cash:-520,meet:'合作伙伴',reputation:5}))
  add(!!g.company&&g.company.level>=2,card('supplier','经营事件','shield','供应商送来两份报价','第一份包含售后，第二份包含一句「相信我」。你想起自己也说过后面那句话。',
    {name:'把质保写进合同',text:'公司口碑 +11，信用 +5',cash:-1450,reputation:11,stats:[0,0,0,5]},
    {name:'选便宜的',text:'节省采购款，3 个月后质检',cash:950,next:'recall',after:3}))
  add(false,card('recall','后续回响','case','保修期的最后一晚','一根线松了。给供应商打电话，接通的却是他新开的宠物店。',
    {name:'亲自补救',text:'精力 −15，实务 +4',stats:[-15,0,0,0],skills:[0,4,0,0]},
    {name:'请人上门维修',text:'信用 +6',cash:-1160,stats:[0,0,0,6]},
    {name:'道歉并退回订单',text:'信用 −5，现有公司口碑 −8',stats:[0,0,0,-5],reputation:-8}))
  add(!!alumni,card('connector','关系网','chat',(alumni?.name??'新朋友')+' 想请客','朋友介绍的朋友又介绍了一个朋友。你们发现，大家都在等同一家公司发面试通知。',
    {name:'交换岗位信息',text:'获得 4 个月内推，亲密度 +5',referral:4,bond:5},
    {name:'组个读书会',text:'学识 +2，魅力 +3',skills:[2,0,3,0]}))
  add(a>=18&&g.stats[3]>82,card('credit','信用事件','shield','信用优秀专享权益','信用分达标，系统给你开通了优先排队资格。前面已有 316 位优先用户。',
    {name:'把位置让给别人',text:'结识邻居，心情 +4',meet:'邻居',stats:[0,4,0,0]},
    {name:'用等待时间读书',text:'学识 +4',skills:[4,0,0,0]}))
  add(a>24&&g.partner>=0,card('double','相伴时光','heart','同一屋檐下','你们算出合买一台洗碗机需要多少钱。接着花了两晚争论，谁把碗放进去。',
    {name:'轮流做家务',text:'亲密度 +12，实务 +2',bond:12,skills:[0,2,0,0]},
    {name:'给双方各配一个按钮',text:'亲密度 +18，情绪 +8',bond:18,stats:[0,8,0,0],cash:-1200}))
  add(a>=40&&a<65,card('memory','中场休息','camera','二十年后的你','你在旧书里发现了二十年前写的信。上面问，现在的你有时间看完那本书了吗？',
    {name:'今晚开始看',text:'情绪 +8，学识 +2',stats:[0,8,0,0],skills:[2,0,0,0]},
    {name:'再给未来写一封',text:'10 年后寄达，创意 +3',next:'post',after:120,skills:[0,0,0,3]}))
  add(false,card('post','十年回响','book','这一次你拆了信','寄信人比你年轻十岁，只问了一句。现在坐在身边的人，还是当年约好看日落的那位吗？',
    {name:'给老朋友打电话',text:'亲密度 +18，情绪 +13',bond:18,stats:[0,13,0,0]},
    {name:'去江边走一走',text:'健康 +8，精力 +10',stats:[10,4,8,0]}))
  add(a>=55&&g.employedMonths>120,card('alumnus','职场余波','cup','传说中的老员工','新员工培训播放了你当年的工作录像。新人问，里面那种会响的东西为什么叫电话。',
    {name:'回去做一次分享',text:'结识后辈，魅力 +4',meet:'后辈',skills:[0,0,4,0]},
    {name:'授权他们使用录像',text:'取得授权费',cash:1200}))
  add(g.retired,card('class','退休生活','flower','老年大学报名日','热门课程三秒抢光。你想学如何使用智能手机，但要先用智能手机报名。',
    {name:'请年轻人帮忙',text:'结识街坊，学识 +2',meet:'街坊',skills:[2,0,0,0]},
    {name:'开一门自己的课',text:'情绪 +9，魅力 +2',stats:[0,9,0,0],skills:[0,0,2,0],cash:750}))
  add(a>=75,card('bench','银发限定','sun','长椅上的固定席','河边长椅每天都有人给你留一个位置。今天你提前到了，才知道是谁一直在等。',
    {name:'给大家带早点',text:'亲密度 +15，情绪 +9',cash:-58,bond:15,stats:[0,9,0,0]},
    {name:'等一场日出',text:'健康 +5，情绪 +12',stats:[0,12,5,0]}))
  const result=pool.length?pick(g,pool):null
  if(result)for(const opt of result.choices) if(opt.cash!=null) {
    opt.cash=Math.round(opt.cash*cost(g))
    opt.text+=' · '+(opt.cash>0?'+':'−')+money(Math.abs(opt.cash))
  }
  return result
}
export function maybeDraw(g:Game) {
  const queued=g.queue.findIndex(e=>e.due<=g.m)
  const first=g.lastEvent<0&&g.m===1
  if(first)g.pending=drawEvent(g,'first')
  else if(age(g)===18&&g.m%12===1&&!g.seen.firstJob)g.pending=drawEvent(g,'firstJob')
  else if(queued!==-1)g.pending=drawEvent(g,g.queue.splice(queued,1)[0].id)
  else if(g.m-g.lastEvent>=4&&random(g)<.21)g.pending=drawEvent(g)
  if(g.pending) {
    g.lastEvent=g.m
    g.seen[g.pending.id]=g.m
  }
}
