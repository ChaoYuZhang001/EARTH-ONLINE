// Original copy and title-safe boxes, in pixels on the final 1920 × 1080 canvas.
// Start and end refer to the master timeline, so they also describe the subtitle track.
export const titles=[
  [.32,3.25,'','地球 Online   /   实机演示','人生模拟  ·  多智能体社会沙盒','intro'],
  [4,7.94,'01','每天能支配 12 小时','打工和创作，各加一个小时。','left'],
  [8.45,11.58,'02','第一份创业邀请','两个工位。你的同事是一只猫。','left'],
  [14,17.66,'+2','两个月后，猫拉来了投资','出售股份，还是留下来管团队？','left'],
  [18.13,21.79,'03','向老朋友求内推','接下来四个月，面试更有把握。','left'],
  [22.15,28.64,'04','从校园到第一份工作','考下分析师证书，再投出简历。','right'],
  [29.16,34.38,'05','3,072 位市民的选择','就业、消费和购房，一起改变市场。','right'],
  [34.68,38.84,'06','用 1,000 元买入科技基金','有人追涨，也有人趁机离场。','left'],
  [39.72,45.85,'07','这回，我来发工资','创办工作室，雇用城里的待业者。','right'],
  [46.95,50.08,'08','把公司交给未来的我','九种策略，由 AI 逐月做决定。','left'],
  [53.08,55.91,'09','90 岁，大器晚成','这一生，换来每天多一小时。','gold'],
  [56.43,61.06,'10','倒带这一生','回看从前的选择','narrow'],
  [62.28,66.99,'11','重抽出生牌','带上永久天赋','narrow'],
  [68,76,'12','同一份存档，两种选择','电脑点选「再来一首」    /    手机右滑「宣布散会」','split'],
  [76.52,79.84,'','下一次，你会怎么活？','地球 Online   /   第 2 周目','outro'],
].map(([start,end,no,title,sub,side])=>({start,end,no,title,sub,side}))
export const palette={mint:'0x70F9D1',gold:'0xFFD17E',blue:'0x7AC7FF',navy:'0x0A1326',dim:'0xCBD8EB',white:'0xFAFBFF'}
export function placement(side){
  if(side==='split')return {x:62,y:48,w:1272,h:984}
  if(side==='intro'||side==='outro')return {x:138,y:899,w:518,h:116}
  if(side==='narrow')return {x:50,y:849,w:270,h:166}
  return {x:side==='right'?1302:60,y:888,w:558,h:128}
}
