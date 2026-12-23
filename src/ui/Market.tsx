import { useId, useState, type PointerEvent } from 'react'
import { Activity, ArrowDownRight, ArrowUpRight, Banknote, Building2, ChartNoAxesCombined, ChevronRight, CircleDollarSign, HandCoins, LineChart, Radio, UsersRound, Wallet } from 'lucide-react'
import { COLORS, INDUSTRIES, POP, type Sample } from '../game/economy.ts'
import { age, date, debtRate, fundValue, has, loanLimit, net, payment, region } from '../game/model.ts'
import { clamp, money, pct } from '../game/random.ts'
import { useGame } from './context.ts'
import { colorVar, InfoLine, Pix, Shell, Strip, Tabs } from './shared.tsx'
import { sectorIcon } from './Growth.tsx'
import { ping } from './audio.ts'

type Metric='cpi'|'rate'|'employment'|'price'|'salary'|'stock'
const labels:Record<Metric,string>={cpi:'消费物价指数',price:'住宅均价',rate:'基准利率',employment:'就业率',salary:'平均月薪',stock:'基金净值'}
function value(q:Sample,key:Metric,sector:number){
  switch(key){
    case 'cpi':return q.cpi*100
    case 'price':return q.house
    case 'employment':return (1-q.unemployment)*100
    case 'salary':return q.wagesPaid??q.salary
    case 'rate':return q.rate*100
    case 'stock':return q.stocks[sector]
  }
}
function format(x:number,k:Metric,short=false){
  if(k==='price'||k==='salary')return short&&x>=10000?'¥'+(x/10000).toFixed(1)+'万':money(x)
  return x.toFixed(2)+(k==='employment'||k==='rate'?'%':'')
}
function graph(data:number[],wide:number,high:number,inset=1){
  const min=Math.min(...data),max=Math.max(...data),spacing=Math.max((max-min)*.12,Math.abs(min)*.0007,.005)
  const lo=min-spacing,hi=max+spacing
  const points=data.map((n,i)=>[inset+i*(wide-2*inset)/Math.max(1,data.length-1),inset+(hi-n)*(high-2*inset)/(hi-lo)])
  return {points,path:points.map((a,i)=>(i?'L':'M')+a.map(n=>n.toFixed(2)).join(',')).join(' '),lo,hi}
}
function Spark({numbers,col}:{numbers:number[];col:string}){
  const {path}=graph(numbers,96,30)
  return <svg className="spark" viewBox="0 0 96 30" preserveAspectRatio="none" aria-hidden="true">
    <path d={path+' V30 H0 Z'} fill={col} opacity=".11"/><path d={path} fill="none" stroke={col} strokeWidth="1.75" strokeLinejoin="round"/>
  </svg>
}
function MetricBar({metric,show}:{metric:Metric;show:(k:Metric)=>void}){
  const {g}=useGame(),hist=g.world.samples
  return <div className="metric-bar">{(['cpi','employment','rate','price','salary'] as Metric[]).map((k,i)=>{
    const series=hist.slice(-25).map(s=>value(s,k,0)),v=series.at(-1)!,prev=series.at(-2)??v
    const delta=k==='cpi'?g.world.inflation:v/prev-1
    const col=['#5ae7b8','#7ab6ff','#c59aff','#ffc466','#62dfeb'][i]
    return <button key={k} className={'metric '+(metric===k?'sel':'')} style={colorVar(col)} onClick={()=>show(k)}>
      <span>{labels[k]}</span>
      <strong>{format(v,k,true)}</strong>
      <div><small>{k==='cpi'?'同比':'环比'} {pct(delta,2)}</small><Spark numbers={series} col={col}/></div>
    </button>
  })}</div>
}
function Graph({metric,sector}:{metric:Metric;sector:number}){
  const {g}=useGame(),id=useId().replaceAll(':',''),[range,setRange]=useState(36),[hover,setHover]=useState(-1)
  const hist=g.world.samples.slice(-range-1), series=hist.map(s=>value(s,metric,sector))
  const at=hover<0?series.length-1:Math.min(series.length-1,hover)
  const col=metric==='stock'?COLORS[sector]:metric==='price'?'#ffca67':metric==='rate'?'#c39bff':metric==='employment'?'#78b4fe':'#5de6ba'
  const {path,points,hi,lo}=graph(series,600,231,4),change=series[at]/series[0]-1
  const xy=points[at]
  const update=(e:PointerEvent<HTMLDivElement>)=>{
    const rect=e.currentTarget.getBoundingClientRect()
    const j=Math.round(clamp((e.clientX-rect.left)/rect.width,0,1)*(series.length-1))
    setHover(j)
  }
  return <div className="graph-box stack" style={colorVar(col)}>
    <div className="graph-info row space wrap"><h3><LineChart size={20}/>{metric==='stock'?INDUSTRIES[sector]+' · ':''}{labels[metric]}</h3>
      <div className="range">{[12,36,60,120].map(n=><button key={n} aria-pressed={range===n} onClick={()=>{setRange(n);setHover(-1);ping()}}>{n/12} 年</button>)}</div></div>
    <div className="row wrap">
      <strong className="chart-value nums">{format(series[at],metric)}</strong>
      <b className={'nums '+(change>=0?'green':'red')}>{pct(change,2)}</b>
      <span className="row-end nums small muted">{date(g,hist[at].m)}</span>
    </div>
    <div className="plot">
      <div className="axis-y">
        {Array.from({length:5},(_,i)=><span key={i}>{format(hi-(hi-lo)*i/4,metric,true)}</span>)}
      </div>
      <div className="line-plot" onPointerMove={update} onPointerDown={update} onPointerLeave={()=>setHover(-1)}>
        <svg viewBox="0 0 600 231" preserveAspectRatio="none" role="img" aria-label={labels[metric]+'历史曲线'}>
          <defs><linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%"><stop stopColor={col} stopOpacity=".29"/><stop offset="1" stopColor={col} stopOpacity=".015"/></linearGradient></defs>
          {[0,1,2,3,4].map(v=><line key={'h'+v} x1={0} x2={600} y1={v*57.75} y2={v*57.75} stroke="#384560" strokeDasharray="4 5" strokeWidth={1}/>)}
          {[0,1,2,3,4,5,6].map(v=><line key={'v'+v} y1={0} y2={231} x1={v*100} x2={v*100} stroke="#36425e" strokeOpacity=".54"/>)}
          {series.length>1&&<g key={metric+'-'+sector+'-'+range} className="line-enter"><path d={path+' V231 H4 Z'} fill={'url(#'+id+')'}/>
          <path d={path} fill="none" stroke={col} strokeWidth="2.65" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round"/></g>}
          <line x1={xy[0]} x2={xy[0]} y1={0} y2={231} stroke={col} opacity=".42" strokeDasharray="4 4"/>
        </svg>
        <i style={{left:xy[0]/6+'%',top:xy[1]/2.31+'%'}}/>
        {series.length===1&&<small className="plot-empty">推进人生后生成曲线</small>}
        <div className="axis-x">{Array.from({length:Math.min(5,hist.length)},(_,v)=><span key={v}>{date(g,hist[Math.round((hist.length-1)*v/Math.min(4,Math.max(1,hist.length-1)))].m)}</span>)}</div>
      </div>
    </div>
    <div className="row space wrap chart-summary"><small>区间最低 <b>{format(Math.min(...series),metric,true)}</b></small>
      <small>区间最高 <b>{format(Math.max(...series),metric,true)}</b></small>
      <small>样本 <b>{hist.length} 个月</b></small></div>
  </div>
}
function Trade({sector:k}:{sector:number}){
  const {g,cmd,busy}=useGame()
  const [input,setInput]=useState('1000'),[kind,setKind]=useState('buy')
  const w=g.world,b=w.sectors[k],value=g.units[k]*b.quote,net=value-g.costBasis[k]
  const buy=kind==='buy',amt=Number(input),available=buy?g.cash:value
  const valid=amt>0&&Number.isFinite(amt)&&amt<=available+.00001
  const trade=()=>{
    if(valid)void cmd({type:buy?'buy':'sell',sector:k,amount:Math.min(amt,available)})
  }
  return <section className="card stack trade">
    <Strip title={INDUSTRIES[k]+'基金'} icon={<Pix name={sectorIcon[k]} size={24}/>} aside={<span className={'chip '+(b.bubble?'bad':'on')}>{b.bubble?'泡沫预警':b.imbalance>.08?'供不应求':b.imbalance<-.08?'产能过剩':'平稳交易'}</span>}/>
    <div className="row space"><strong className="number">¥{b.quote.toFixed(2)}</strong><b className={'nums '+(b.change>=0?'green':'red')}>{pct(b.change,2)}</b></div>
    <div className="box stack sm">
      <div className="money-line">可用现金<b>{money(g.cash)}</b></div>
      <div className="money-line">本项持仓<b>{money(value)}</b></div>
      <div className="money-line">浮动盈亏<b className={net>=0?'green':'red'}>{net>=0?'+':''}{money(net)}</b></div>
    </div>
    <Tabs label="交易方向" value={kind} onChange={v=>{setKind(v);setInput(v==='buy'?'1000':String(value))}} items={[['buy','买入'],['sell','卖出']]}/>
    <label className="amount"><span>¥</span><input aria-label="交易金额" inputMode="decimal" type="number" min="0" max={available} step="any" value={input} onChange={e=>setInput(e.target.value)}/>
      <button onClick={()=>setInput(String(buy?Math.floor(available/2):Math.floor(value*50)/100))}>一半</button><button onClick={()=>setInput(String(buy?Math.floor(available):available))}>全部</button></label>
    <button className="primary" disabled={!valid||age(g)<18||busy||!!g.ending||!!g.pending} onClick={trade}>
      {buy?<ArrowUpRight size={18}/>:<ArrowDownRight size={18}/>}{age(g)<18?'年满 18 岁可交易':!valid?(buy?'检查金额或余额':'持仓不足'):buy?'确认买入':'确认卖出'}
    </button>
    <InfoLine>按当月净值成交，手续费 {has(g,'business')?'0.1%':'0.2%'}。投机盘集中离场可能导致泡沫破裂。</InfoLine>
    <div className="row space small muted"><span>持有人 {b.traders} 人</span><span>供需差 {pct(b.imbalance)}</span></div>
  </section>
}
function Sectors({sector,select}:{sector:number;select:(n:number)=>void}){
  const {g}=useGame(),w=g.world
  return <section className="card stack sectors-list">
    <Strip title="行业风向" icon={<Activity size={20}/>} aside={<span className="chip on">每月结算</span>}/>
    <div className="stock-table">
      <div><span>行业</span><span>月走势</span><span>净值</span><span>涨跌</span><span>供需差</span><span>就业</span><span/></div>
      {w.sectors.map((s,i)=><button key={i} className={i===sector?'sel':''} onClick={()=>select(i)}>
        <span><Pix name={sectorIcon[i]} size={22}/>{INDUSTRIES[i]}{s.bubble&&<em>热</em>}</span>
        <span><Spark numbers={w.samples.slice(-24).map(q=>q.stocks[i])} col={COLORS[i]}/></span>
        <span>{s.quote.toFixed(2)}</span><span className={s.change>=0?'green':'red'}>{pct(s.change,2)}</span>
        <span className={s.imbalance>0?'green':'red'}>{pct(s.imbalance)}</span><span>{s.employed}</span><span><ChevronRight size={15}/></span>
      </button>)}
    </div>
  </section>
}
function City(){
  const {g,go}=useGame(),w=g.world
  return <section className="card stack">
    <Strip icon={<Radio size={19}/>} title="市民经济" aside={<span className="chip on">{region(g).city}</span>}/>
    <div className="money-line">在职居民<b>{w.jobs.toLocaleString()} / {POP.toLocaleString()}</b></div>
    <div className="money-line">市民人均储蓄<b>{money(w.savings/POP)}</b></div>
    <div className="money-line">有房市民<b>{w.owners.toLocaleString()} 人</b></div>
    <div className="money-line">有意购房<b>{w.homeDemand.toLocaleString()} 人</b></div>
    <div className="money-line">本月基金成交<b>{w.turnover} 笔</b></div>
    <div className="money-line">平均租金<b>{money(w.rent)} / 月</b></div>
    <div className="hr"/>
    <InfoLine>每位市民独立求职、消费、积累储蓄和交易。订单相对产能的缺口影响价格和招聘，利率会响应通胀与就业。</InfoLine>
    <button className="secondary" onClick={()=>go('social','city')}><UsersRound size={17}/>查看市民名录</button>
  </section>
}
function Assets(){
  const {g,cmd,open,busy}=useGame(),w=g.world
  const [amount,set]=useState('1000'),[confirm,ask]=useState(false)
  const n=Number(amount),enabled=Number.isFinite(n)&&n>0,stop=busy||!!g.ending||!!g.pending||age(g)<18
  return <div className="page-columns equal">
    <div className="stack">
      <section className="card stack">
        <Strip title="资产负债" icon={<Wallet size={19}/>} action={()=>open('finance')} aside="收支账单"/>
        <div className="half"><div className="stat-box"><label>总净资产</label><strong>{money(net(g))}</strong></div><div className="stat-box"><label>可用现金</label><strong className="gold">{money(g.cash)}</strong></div></div>
        <div className="money-line">基金市值<b>{money(fundValue(g))}</b></div>
        <div className="money-line">房产市值<b>{money(g.home?w.house:0)}</b></div>
        <div className="money-line">贷款余额<b>{money(g.loan+g.mortgage)}</b></div>
      </section>
      <section className="card stack">
        <Strip title="消费信贷" icon={<HandCoins size={20}/>} aside={<span className="chip on">信用 {Math.round(g.stats[3])}</span>}/>
        <div className="money-line">可借额度<b>{money(loanLimit(g))}</b></div>
        <div className="money-line">已借本金<b>{money(g.loan)}</b></div>
        <div className="money-line">浮动年利率<b>{(debtRate(g)*100).toFixed(2)}%</b></div>
        <label className="amount"><span>¥</span><input aria-label="借贷金额" type="number" inputMode="decimal" value={amount} onChange={e=>set(e.target.value)}/><button onClick={()=>set(String(loanLimit(g)))}>最高额度</button><button onClick={()=>set(String(Math.min(g.cash,g.loan)))}>还清</button></label>
        <div className="row row-fill"><button className="secondary" disabled={stop||!enabled||g.stats[3]<30||n>loanLimit(g)} onClick={()=>cmd({type:'borrow',amount:n})}>借入</button>
          <button className="primary" disabled={stop||!enabled||n>g.cash||n>g.loan} onClick={()=>cmd({type:'repay',amount:n})}>偿还本金</button></div>
        <InfoLine>每月扣取利息和部分本金。18 岁且信用 ≥ 30 才能申请，持续透支可能导致破产。</InfoLine>
      </section>
    </div>
    <section className="card stack">
      <Strip title="住宅市场" icon={<Building2 size={20}/>} aside={<span className="chip">{g.home?'自有住房':'未购房'}</span>}/>
      <Graph metric="price" sector={0}/>
      <div className="money-line">{g.home?'剩余房贷':'25% 首付款'}<b>{money(g.home?g.mortgage:w.house*.25)}</b></div>
      <div className="money-line">预计每月按揭<b>{money(g.home?payment(g):payment(g,w.house*.75,240))}</b></div>
      <div className="money-line">房贷年利率<b>{((w.rate+.012)*100).toFixed(2)}%</b></div>
      {g.home?<><div className="money-line">还款期数剩余<b>{g.term} 个月</b></div>
        <button className="danger" disabled={stop||w.house*.975+g.cash<g.mortgage} onClick={()=>{if(confirm){void cmd({type:'sellHome'});ask(false)}else ask(true)}}>{confirm?'确认出售':'出售房产'} · 结清后 {money(w.house*.975-g.mortgage)}</button>
        <InfoLine>挂牌交易费 2.5%，自动结清剩余按揭。自住每月还要缴纳房价 0.016% 的维护费。</InfoLine></>:<>
        <button className="primary" disabled={stop||g.cash<w.house*.25||g.stats[3]<60} onClick={()=>{if(confirm){void cmd({type:'buyHome'});ask(false)}else ask(true)}}><Building2 size={17}/>{confirm?'确认签约 · 20 年浮动按揭':'支付首付购房'}</button>
        <InfoLine>需要年满 18 岁、信用 ≥ 60 且现金足够支付首付。按揭分 240 期等额本息偿还。</InfoLine></>}
    </section>
  </div>
}
function Markets(){
  const {g,section,setSection}=useGame(),w=g.world
  const [metric,setMetric]=useState<Metric>('cpi'),[active,select]=useState(0)
  const tab=section||'macro'
  function show(k:Metric){ping('tap');setMetric(k);setSection('macro')}
  function industry(k:number){
    ping('page');select(k);setSection('trade');window.scrollTo({top:0,behavior:'instant'})
  }
  return <Shell icon="chart" title="经济市场" desc={date(g)+' · '+region(g).city+' · 市民与行业每月重新定价'} action={<button className="mini-person" onClick={()=>setSection('asset')}><CircleDollarSign size={18} color="var(--gold)"/><b className="nums gold">{money(g.cash)}</b><ChevronRight size={16}/></button>}>
    <Tabs label="经济分类" value={tab} onChange={setSection} items={[['macro','宏观经济'],['trade','基金交易'],['asset','资产管理']]}/>
    {tab==='asset'?<Assets/>:<div className="stack">
      {tab==='macro'?<MetricBar metric={metric} show={show}/>:<div className="sectors">
        {INDUSTRIES.map((name,i)=><button key={name} style={colorVar(COLORS[i])} className={i===active?'sel':''} onClick={()=>industry(i)}><Pix name={sectorIcon[i]} size={22}/>{name}</button>)}
      </div>}
      <div className="page-columns market-columns">
        <div className="stack">
          <section className="card stack market-chart"><Graph metric={tab==='macro'?metric:'stock'} sector={active}/></section>
          <Sectors sector={tab==='trade'?active:-1} select={industry}/>
        </div>
        <div className="stack trade-aside">
          {tab==='macro'?<City/>:<Trade sector={active} key={active}/>}
          <section className="card stack">
            <Strip icon={<Banknote size={19}/>} title="投资组合" action={()=>setSection('asset')} aside="资产管理"/>
            {g.units.some(n=>n>0)?g.units.map((units,k)=>units>0?<button className="money-line" onClick={()=>industry(k)} key={k}>{INDUSTRIES[k]}<b>{money(units*w.sectors[k].quote)}</b></button>:null):<small className="muted">尚未持仓。选择行业查看历史表现和交易条件。</small>}
            <div className="money-line total">总市值<b className="gold">{money(fundValue(g))}</b></div>
            <button className="secondary" onClick={()=>tab==='macro'?industry(w.sectors.map(s=>s.imbalance).indexOf(Math.max(...w.sectors.map(s=>s.imbalance)))):show('cpi')}><ChartNoAxesCombined size={17}/>{tab==='macro'?'查看热门行业':'宏观经济'}</button>
          </section>
        </div>
      </div>
    </div>}
  </Shell>
}
export { Markets as Market }
