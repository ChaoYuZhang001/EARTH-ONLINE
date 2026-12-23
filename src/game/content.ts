import { pick, random } from './random.ts'
import { REGIONS } from './economy.ts'

export const FAMILIES = [
  {name:'清寒之家', cash:300, support:.13, note:'起步资金少，早早学会了精打细算。生活费 −12%。'},
  {name:'工薪家庭', cash:1800, support:.21, note:'家里有一份稳定的工资。初始实务 +4。'},
  {name:'普通家庭', cash:3800, support:.26, note:'家人偶尔发红包。初始情绪 +5。'},
  {name:'书香门第', cash:6200, support:.29, note:'家里书比椅子多。初始学识 +6。'},
  {name:'经商世家', cash:13500, support:.32, note:'在店里长大。初始魅力 +6，创业成本 −15%。'},
  {name:'富裕家庭', cash:38800, support:.45, note:'生活压力比较遥远，成年后仍能收到可观的资助。'},
]
export const TALENTS = {
  smart:['过目不忘','学习效率提高 25%','rare'],
  hardy:['天生健将','体能恢复加快，每月健康额外恢复 0.35','rare'],
  lucky:['锦鲤附体','面试成功率 +12%，兼职单价 +12%','epic'],
  social:['社交达人','关系升温更快，结识朋友概率提高','rare'],
  calm:['情绪稳定','情绪每月向上修复 1 点','common'],
  cheap:['省钱高手','日常生活和娱乐开销降低 15%','common'],
  craft:['心灵手巧','创造力成长 +30%，创作收入 +20%','common'],
  focus:['专注力强','实务增长和岗位绩效提高 20%','rare'],
  beauty:['镜头偏爱','魅力成长 +25%，自媒体收入翻倍','epic'],
  business:['商业嗅觉','创业营收 +18%，交易手续费减半','epic'],
  reborn:['重生经验','每月额外增长 0.15 点学识与实务','legacy'],
  network:['故人重逢','每位初识朋友的亲密度 +18','legacy'],
  nest:['小金库','出生时获得当地三个月平均工资的信托金','legacy'],
  iron:['钢铁之心','消除一半的过劳损伤，精力恢复更快','legacy'],
  time:['时间管理','每天可支配时间永久增加 1 小时','legacy'],
} as const
export type Talent=keyof typeof TALENTS
export const PERKS:Talent[]=['reborn','network','nest','iron','time']
export const GENES = [
  ['浅眠体质','疲惫时精力恢复变慢。多留点空闲时间。'],
  ['关节脆弱','高强度锻炼会损害健康，每天运动适合控制在 2 小时内。'],
  ['压力敏感','工作与学习合计超过 8 小时会加倍消耗情绪。'],
  ['慢性偏头痛','每当情绪低于 45，健康恢复受到抑制。'],
  ['代谢迟缓','久坐时健康损耗加快。每天至少活动 1 小时。'],
  ['心肺易损','年过四十后衰老损耗增加。定期检查可以缓解。'],
]
export interface Birth {
  seed:number; name:string; gender:number; region:number; family:number; talents:Talent[]; gene:number; look:number
}
const firstNames=['小满','知远','星遥','乐之','青野','初夏','沐阳','安然','南风','今朝','予安','望舒','一帆','以宁','小雨','云帆','晴川','冬青','小宇','嘉禾']
const surnames='陆陈苏沈夏徐林温江罗许何唐赵方周'
const familyNames=['','小川 斋藤 星野 佐佐木 渡边 小林 山本 田中 高桥 中村 加藤 铃木 林 井上 藤原 橘','席尔瓦 科斯塔 佩雷拉 桑托斯 门德斯 里贝罗 罗沙 马丁斯 阿尔维斯 费雷拉','史密斯 琼斯 泰勒 戴维斯 布朗 埃文斯 威尔逊 贝尔 伍德 赖特','夏尔马 辛格 帕特尔 古普塔 梅塔 乔希 库马 沙阿 维尔玛 拉奥','史密斯 杰克逊 康纳 鲁伊斯 米勒 摩尔 刘 杨 李 海斯 金 吴 马丁 罗伯茨 戴维斯','威尔逊 琼斯 怀特 沃克 斯科特 杨 戴维斯 昆恩 格林 霍尔 陈 吴','奥蒂诺 旺加里 基马尼 恩乔罗格 蒙加伊 温特 奥蒙迪 姆旺吉 基普鲁托 姆布亚'].map(n=>n.split(' '))
const names=[
  firstNames,
  ['遥','葵','光','澪','悠','奏','拓真','凛','薰','樱','枫','杏','莲','春','真琴','悠人','茜','凉'],
  ['卢卡','索菲亚','恩佐','艾拉','卡洛斯','丽娜','米格尔','维托','马蒂亚','费莉','诺拉','若昂'],
  ['诺亚','莉莉','奥利弗','艾米','爱丽丝','维拉','威廉','莉亚','米娅','雨果','伊森','伊莎'],
  ['阿俊','米拉','拉维','安妮塔','维杰','尼拉','罗希','阿南','伊莎','塔拉','迪娅','卡兰'],
  ['亚历克斯','泰勒','杰西','艾弗里','伊森','安迪','玛雅','帕克','山姆','乔丹','杰登','威尔'],
  ['奥斯卡','麦娅','威洛','查理','米娅','露西','托比','佐伊','雪莉','芬恩','奥利','索菲'],
  ['阿玛尼','卡玛乌','扎拉','伊玛尼','阿尤','阿德','西拉','祖里','图玛','尼亚','莫拉','努鲁'],
]
export const npcName=(seed:number,region=0)=>{
  const r={rng:(Math.imul(seed+9,0x82309b)>>>0)||7}
  random(r)
  if(region===0)return pick(r,[...surnames])+pick(r,names[0])
  const last=pick(r,familyNames[region]),first=pick(r,names[region])
  return region===1?last+first:first+'·'+last
}
// The directory, contact card and payroll all refer to the same resident ID.
export function faceOf(seed:number,id:number){
  const r={rng:Math.imul(seed+id+97,0x19bca37)>>>0||17}
  return {look:Math.floor(random(r)*48),gender:random(r)<.5?1:0}
}
export function birth(seed:number):Birth {
  const r={rng:(seed>>>0)||3}
  random(r);random(r)
  const family=pick(r,[0,0,1,1,1,1,1,2,2,2,2,2,3,3,3,4,4,5])
  const region=Math.floor(random(r)*REGIONS.length)
  const pool=(Object.keys(TALENTS) as Talent[]).filter(t=>!PERKS.includes(t))
  const talents:Talent[]=[]
  const count=random(r)<.18?3:2
  while(talents.length<count){
    const t=pick(r,pool)
    if(!talents.includes(t)&&(TALENTS[t][2]!=='epic'||random(r)<.32))talents.push(t)
  }
  return {seed:rngSafe(seed),region,family,name:npcName(seed,region),talents,gender:random(r)<.5?0:1,gene:Math.floor(random(r)*GENES.length),look:Math.floor(random(r)*48)}
}
const rngSafe=(seed:number)=>(seed>>>0)||3
export const STARTER:Birth={seed:2030518,name:'林远',gender:0,region:0,family:2,talents:['smart','social'],gene:2,look:0}
export const PATCHES=[
  '修复了部分打工人睡眠过多的恶性 Bug。',
  '下调了周一的刷新时间。周末仍在排队申请扩容。',
  '毕业生就业体验已优化，现在可以更丝滑地进入待业状态。',
  '新增「自愿加班」功能。是否自愿由系统自动判断。',
  '修复了工资偶尔跑赢房价的异常现象。',
  '已将「明天开始健身」加入每日循环任务。',
  '为提高真实感，所有未读消息均标记为「在吗」。',
  '上调了存款的可见度，余额过低时不再需要小数点。',
  '延长了人类平均寿命。退休版本正在紧急适配中。',
  '「情绪稳定」现已加入招聘要求，薪资保持不变。',
  '已实装弹性工作制，下班时间可以无限延长。',
  '新增空气免费试用。请放心呼吸，暂不支持退款。',
  '修复了部分学生在假期结束前写完作业的问题。',
  '已将「人脉」替换为双向好友，单向关注不再计入资源。',
  '开放隐藏成就「没事早点睡」，全球达成率仍在统计。',
  '「下次一定」已成功加入你的长期待办列表。',
  '取消成年新手保护。出了问题请自行重启人生。',
  '提高了恋爱匹配难度，通勤时间将优先消耗社交点数。'
]
export const STAGES = [
  [0,'婴儿期'],[3,'幼儿期'],[6,'童年期'],[12,'少年期'],[18,'青年期'],[35,'壮年期'],[50,'中年期'],[60,'老年期'],[80,'耄耋期']
] as const
export const stage=(age:number)=> STAGES.filter(([min])=>age>=min).at(-1)?.[1]??'婴儿期'
export const STAT_NAMES=['精力','情绪','健康','信用']
export const SKILL_NAMES=['学识','实务','魅力','创意']
export const TRACKS=[
  ['测试助理','开发工程师','技术主管','技术总监','首席技术官'],
  ['护理助理','健康顾问','诊所主管','医疗经理','健康集团总裁'],
  ['门店店员','门店组长','区域经理','运营总监','首席运营官'],
  ['编辑助理','内容策划','创意主编','传媒总监','传媒合伙人'],
  ['工程学徒','现场工程师','项目经理','工程总监','城市规划师'],
  ['农场学徒','农业技师','合作社经理','供应链总监','绿色集团总裁'],
  ['独立主播','热门博主','签约创作者','内容厂牌主理人','现象级制作人'],
  ['社区联络员','社区干事','城市代表','议会专员','城市议长'],
]
export const TRACK_NAMES=['智能科技','医疗健康','生活服务','文化传媒','建筑地产','食品农业','独立创作','公共事务']
export const JOB_SKILL=[0,0,2,3,1,1,3,2]
export const PRIMARY_MIN=[24,20,0,12,6,0,35,48]
export const PAY=[1.21,1.12,.9,1,.98,.89,1.36,1.28]
export const PAY_STEP=[.92,1.29,1.83,2.65,3.96]
export const CERTS=[
  {name:'职业资格证',skill:1,min:18,price:450,age:16,note:'应聘率 +8%，可替代高等学历晋升。'},
  {name:'数据分析师',skill:0,min:35,price:950,age:16,note:'智能科技、医疗健康薪资 +18%。'},
  {name:'公共演讲证',skill:2,min:36,price:700,age:16,note:'解锁公共事务路线的必要条件。内推冷却缩短。'},
  {name:'创意设计师',skill:3,min:32,price:800,age:16,note:'文化传媒、独立创作薪资 +20%。'},
  {name:'经营管理师',skill:1,min:52,price:1850,age:18,note:'创业成本降低 25%，高级岗晋升可替代学历。'},
]
export const EDUCATION=['学前','小学','初中','高中','职业学院','大学本科','研究生','自主进修']
export const DIPLOMAS=['未入学','小学','初中','高中','专科','本科','硕士']
export const ENDINGS=[
  ['百岁玩家','点亮百岁生日蜡烛，服务器主动送上终身会员。','crown'],
  ['燃烧殆尽','把每一小时都卖掉之后，发现买不回明天。','bolt'],
  ['信用归零','利息长得比头发快。破产清算，账号进入冷静期。','coin'],
  ['生命掉线','健康耗尽。最后一封请假申请终于通过了。','heart'],
  ['财富自由','资产覆盖了余生的开销。今天的闹钟永久关闭。','gem'],
  ['城市传说','走到一条隐秘职业线的终点，成为这座城市的传说。','star'],
  ['桃李满城','那些曾与你并肩的朋友，记得你说过的每一句废话。','flower'],
  ['大器晚成','亲手创办的公司还在经营，员工终于不再叫你画饼大师。','case'],
  ['平凡之光','有人记得你的笑声，有盏灯曾在夜里为你亮着。','sun'],
  ['光荣退休','一页履历写满了大半辈子。下张表格，只需要写爱好。','medal'],
] as const
export const MEDALS=[
  ['初来乍到','开始第一段人生','earth'],['人生第一桶金','靠打工或创业累计赚到一万元','coin'],
  ['勤学好问','拿到第一张资格证','book'],['黄金名片','拥有 5 位亲密度达到 60 的人脉','star'],
  ['登上顶峰','晋升到任一职业的最高职位','crown'],['投资新手','第一次买入行业基金','chart'],
  ['有个小窝','拥有自己的住房','home'],['创始人','创办第一家公司','case'],
  ['双向奔赴','和一位朋友成为伴侣','heart'],['隐秘人生','进入隐藏职业线','gem'],
  ['人生赢家','拥有一百万实际净资产','cup'],['长寿俱乐部','活到 90 岁','flower'],
  ['重新上线','继承天赋，开启下一段人生','bolt'],['书山有路','获得硕士学位','medal'],
  ['乘风破浪','持有基金时经历该行业泡沫破裂','wave'],['老友记','帮助失业的朋友重返职场','sun'],
] as const
