const $=id=>document.getElementById(id)
const {rows,report:r,policies,industries,talents,outcomes}=snapshot
$('experiments').innerHTML=snapshot.experiments.map(e=>'<tr><td>'+e.caption+'</td><td>'+e.outcome+'</td><td style="color:var(--'+(e.mean>0?'mint':'amber')+')">'+(e.mean>0?'+':'')+e.mean.toFixed(3)+'%</td><td>'+e.agree+' / '+e.worlds+'</td><td>'+e.jobsAtSixMonths+' / '+e.worlds+'</td></tr>').join('')
const round=(v,d=2)=>Number(v).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d})
const int=v=>Math.round(v).toLocaleString('zh-CN')
const norm=(v,unit='')=>v==null?'—':Math.abs(v)>=1e8?round(v/1e8,2)+' 亿'+unit:Math.abs(v)>=1e4?round(v/1e4,2)+' 万'+unit:int(v)+unit
const pct=v=>round(v*100,2)+'%'
const n3=v=>String(v+1).padStart(3,'0')
const tag=v=>'<span class="tag">'+v+'</span>'
const option=(v,k)=>'<option value="'+v+'">'+k+'</option>'
const arr=(a,b)=>[a,b].join(' – ')
const summary=[
 ['不同出生组合',int(r.demographicCombinations)+' / '+int(r.attempted),int(r.citySize)+' 位市民 / 局'],
 ['观测满 30 年',r.observedAt30+' 局','含 '+r.earlyEndingsWith30YearsObserved+' 局提前结算'],
 ['第 30 年 CPI',arr(...r.cpi30.map(x=>round(x*100,1))),'基期 100 · 均值 '+round(r.cpi30mean*100,1)],
 ['全年龄通胀范围',arr(...r.inflation.map(pct)),'全样本共模拟 '+int(r.marketMonths)+' 个月']
]
$('overview').innerHTML=summary.map(([t,x,s])=>'<div class="tile"><label>'+t+'</label><b>'+x+'</b><small>'+s+'</small></div>').join('')
const limits=[['cpi30','第 30 年 CPI',x=>round(x*100,1)],['cpiFull','全程 CPI',x=>round(x*100,1)],
  ['inflation','年通胀率',pct],['unemployment','失业率',pct],['realHome','相对房价',x=>round(x,3)],['quoteToFair','基金市价 / 估值',x=>round(x,3)],['rate','基准利率',pct]]
$('limits').innerHTML=limits.map(([k,label,fmt])=>{
  const [a,b]=r[k],[lo,hi]=r.thresholds[k]
  const bar=100*(a-lo)/(hi-lo),width=100*(b-a)/(hi-lo)
  return '<div class="bound"><div class="line">'+label+'<b>'+arr(fmt(a),fmt(b))+'</b></div><div class="gauge"><i style="left:'+bar+'%;width:'+width+'%"></i></div><small>验收范围　'+arr(fmt(lo),fmt(hi))+'</small></div>'
}).join('')+'<div class="bound"><div class="line">逐月状态检查<b>'+r.passed+' / '+r.attempted+' 局通过</b></div><div class="gauge"><i style="width:'+(r.passed/r.attempted*100)+'%"></i></div><small>'+int(r.agentMonths)+' 个市民月 · '+int(r.events)+' 次事件</small></div>'
$('endings').innerHTML=outcomes.map(o=>'<div><b>'+o.title+'</b>'+o.route+' · '+o.age+' 岁 · '+o.score+' 分<p>'+o.reason+'</p>种子 '+o.seed+' · '+(o.fromStress?'原样本复现':'补充路线')+'</div>').join('')
const categories={
  life:{worth:['实际净资产','money'],health:['健康','pt'],energy:['精力','pt'],mood:['情绪','pt'],credit:['信用','pt'],friends:['亲友','person']},
  city:{cpi:['消费价格指数','index'],inflation:['年通胀率','%'],jobs:['就业率','%'],rate:['基准利率','%'],home:['住宅均价','money'],wage:['在岗月均收入','money'],rent:['市场月租','money'],salaryRatio:['房价 / 在岗年薪','year'],demand:['潜在购房者','person'],crash:['累计泡沫破裂','times']},
  industry:{quote:['基金净值','index'],fair:['基本面估值','index'],shortage:['供需缺口','%'],trades:['持有市民','person'],heads:['就业人数','person']}
}
const display=(n,unit,axis=false)=>{
 if(n===null||n===undefined||!Number.isFinite(n))return '—'
 if(unit==='money')return (axis?'':'¥')+norm(n)
 if(unit==='%')return round(n,axis?1:2)+'%'
 if(unit==='pt')return round(n,axis?0:1)+(axis?'':' 分')
 if(unit==='index')return round(n,axis?1:2)
 if(unit==='year')return round(n,1)+' 年'
 return int(n)+(axis?'':unit==='times'?' 次':' 人')
}
let A=null,B=null,caseRow,category='life',branch,splitAt,request=0,running='',work=null,area=null,position=216
const codeUrl=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
const titleSide=s=>s==='A'?policies[caseRow.rule]:policies[branch]
const both=()=>[['A',A],['B',B]]
const atMonth=m=>Math.floor(m/12)+' 岁 '+m%12+' 个月'
const note=(s,warn=false)=>{$('feedback').textContent=s;$('feedback').className=warn?'warn':''}
function currentMetric(){
 const key=$('metric').value, [title,unit]=categories[category][key],sector=+$('sector').value
 return {title:(category==='industry'?industries[sector]+' · ':'')+title,unit,get:sample=>category==='industry'?sample?.[key]?.[sector]:sample?.[key]}
}
function cancel(){
 work?.terminate()
 work=null;running='';request++
 $('stop').hidden=true
 $('run').disabled=false
}
function stop(){
 cancel();setStatus('已停止，可重新运行',0)
 if(!A)$('empty').textContent='点击「重跑对照」继续'
 render()
}
function setStatus(text,percent){
 $('status').textContent=text
 $('loading').firstElementChild.style.width=Math.min(100,percent)+'%'
}
function download(text,filename,type='application/json'){
 const u=URL.createObjectURL(new Blob([text],{type}))
 const link=document.createElement('a')
 link.href=u;link.download=filename
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(u),35000)
}
function run(mode,side){
 cancel();note('')
 if(mode==='both'){A=null;B=null}
 if(mode==='branch')B=null
 const saving=mode==='save'
 const m=position
 const p={query:request,seed:caseRow.seed,from:splitAt,rule:caseRow.rule,branch,side}
 if(saving)p.month=m
 work=new Worker(codeUrl)
 running=mode;$('stop').hidden=false;$('run').disabled=saving
 $('empty').textContent='正在逐月计算市民行为与个人收支…'
 setStatus(saving?'正在构造本地存档':'正在逐月模拟…',1)
 render()
 const fail=msg=>{cancel();setStatus('未完成',0);note(msg,true);render()}
 work.onerror=e=>fail('模拟引擎未能启动。'+e.message)
 work.onmessage=({data:d})=>{
   if(d.query!==request)return
   if(d.type==='error'){fail(d.message);return}
   if(d.type==='progress'){
     const max=saving?m:1200
     const pct=100*d.m/max
     setStatus((saving?'生成存档':'模拟 '+d.side)+' · '+Math.floor(d.m/12)+' 岁',mode==='both'?(d.side==='A'?pct*.5:50+pct*.5):pct)
     return
   }
   if(d.type==='save'){
     cancel();setStatus('存档通过回读校验',100)
     download(d.text,'地球Online-'+caseRow.seed+'-'+d.side+'-'+d.m+'月.json')
     note('已生成 '+d.side+' 路线 '+atMonth(d.m)+' 的存档，请在游戏中导入。')
     render();return
   }
   if(d.side==='A'){
     const x=d.data
     const match=x.months===caseRow.lifeMonths&&x.ending===caseRow.ending&&x.score===caseRow.score&&
       Math.abs(x.samples[360].cpi-caseRow.cpi30*100)<1e-7&&Math.abs(x.wealth-caseRow.realNetWorth)<.01
     if(!match){fail('样本与原始记录不一致，请检查引擎版本。');return}
     A=x;setStatus('原始样本已复现，正在计算 B',52)
   }else{
     if(JSON.stringify(A.samples.slice(0,splitAt+1))!==JSON.stringify(d.data.samples.slice(0,splitAt+1))){
       fail('分岔前的数值出现差异。');return
     }
     B=d.data;cancel()
     setStatus('✓ 原始记录和分岔前数据已核对',100)
   }
   render()
 }
 work.postMessage(p)
}
function startBoth(reuse=false){
 const id=+$('gameSelect').value
 const changed=id!==caseRow?.id
 caseRow=rows[id]
 splitAt=+$('branchTime').value
 branch=$('alternate').value
 if(changed||!A||!reuse)position=Math.min(caseRow.lifeMonths-1,Math.max(216,splitAt+120))
 $('seed').textContent='种子 '+caseRow.seed
 $('birth').innerHTML=[caseRow.country,caseRow.family,...caseRow.talents.map(k=>talents[k])].map(tag).join('')+
   '<span>从 '+Math.floor(splitAt/12)+' 岁起，B 采用「'+policies[branch]+'」</span>'
 if(!changed&&A&&reuse)run('branch','B')
 else run('both')
}
function chooseCase(id,scroll=false){
 const x=rows[id]
 $('gameSelect').value=id
 $('branchTime').innerHTML=[0,6,12,16,18,25,30,40,50,60,70,80,90].filter(t=>12*t<x.lifeMonths).map(n=>option(n*12,n===0?'从出生开始':n+' 岁')).join('')
 $('branchTime').value='216'
 $('alternate').innerHTML=Object.entries(policies).filter(([k])=>k!==x.rule).map(([k,s])=>option(k,s)).join('')
 $('alternate').value=x.rule==='business'||x.age<30?'balanced':'business'
 startBoth()
 table()
 if(scroll)document.querySelector('.compare').scrollIntoView({block:'start'})
}
function refreshCategory(k){
 category=k
 $('metric').innerHTML=Object.entries(categories[k]).map(([k,[s]])=>option(k,s)).join('')
 $('sector').hidden=k!=='industry'
 for(const b of $('categories').children)b.classList.toggle('active',b.dataset.cat===k)
 if(caseRow)render()
}
function render(){
 const {title,unit,get}=currentMetric()
 const max=Math.max(A?.samples.length||0,B?.samples.length||0)-1
 const none=max<0
 $('at').max=none?360:max
 $('at').disabled=none
 $('empty').hidden=!none
 if(!none)position=Math.max(0,Math.min(max,position))
 $('earlier').disabled=none||position===0
 $('later').disabled=none||position>=max
 $('at').value=position
 const year=2026+Math.floor((position+8)/12),month=(position+8)%12+1
 $('month').textContent=none?'':year+'.'+String(month).padStart(2,'0')+'　'+atMonth(position)
 $('twins').innerHTML=both().map(([k,d])=>'<div><b>'+k+'</b>'+titleSide(k)+'<small>'+(d?d.ending+' · '+d.age+' 岁 · '+d.score+' 分':running?'计算中':'待重跑')+'</small></div>').join('')
 $('readouts').innerHTML=both().map(([key,data])=>{
   if(!data)return ''
   const row=data.samples[position],val=display(get(row),unit)
   const ended=position>=data.months
   const detail=data.history.findLast(h=>h[0]<=Math.min(position,data.months))
   const hint=ended?(position>data.months&&row?'个人已结算，市场继续观测':'结局 · '+data.ending):
     '近况 · '+(detail?Math.floor(detail[0]/12)+' 岁 '+detail[1]:'尚未发生')
   return '<div class="path '+key+'"><div class="line"><div><label>'+key+'　'+title+'</label><strong>'+val+'</strong><em>'+(row?.career||'观测结束')+'</em></div><button data-save="'+key+'" '+(ended||running?'disabled':'')+'>'+(ended?'已结算':'接手 '+key)+'</button></div><p>'+hint+'</p></div>'
 }).join('')
 draw()
}
function moveTo(value){position=Math.round(value);render()}
function draw(){
 const el=$('curve'),dpr=Math.min(2,devicePixelRatio||1)
 const w=el.clientWidth,h=el.clientHeight
 if(!w||!h)return
 const W=Math.round(w*dpr),H=Math.round(h*dpr)
 if(el.width!==W||el.height!==H){el.width=W;el.height=H}
 const c=el.getContext('2d')
 c.setTransform(dpr,0,0,dpr,0,0)
 c.clearRect(0,0,w,h)
 if(!A){area=null;return}
 const {get,unit}=currentMetric()
 const sets=[A,B].map(x=>x?x.samples.map(get):[])
 const max=Math.max(...sets.map(l=>l.length))-1
 const values=sets.flat().filter(v=>v!=null&&Number.isFinite(v))
 let lo=Math.min(...values),hi=Math.max(...values)
 const margin=Math.max(.001,(hi-lo)*.09)||1
 if(hi-lo<.001){lo-=1;hi+=1}
 lo-=margin;hi+=margin
 if(unit==='pt'){lo=Math.max(0,lo);hi=Math.min(100,hi)}
 const left=w<450?59:84,right=w-18,top=25,bottom=h-30
 area={left,right,max}
 const X=i=>left+i/max*(right-left)
 const Y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top)
 const line=(x,y,x2,y2,color,weight=1)=>{
   c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=weight;c.stroke()
 }
 c.font=(w<450?10:12)+'px system-ui,sans-serif'
 c.textBaseline='middle'
 c.fillStyle='#9fafd0'
 for(let i=0;i<=4;i++){
   const v=lo+(hi-lo)*i/4,y=Y(v)
   c.textAlign='right';c.fillText(display(v,unit,true),left-9,y,left-10)
   line(left,y,right,y,'#263752')
 }
 const step=(w<450?20:10)*12
 c.textAlign='center'
 for(let m=0;m<=max;m+=step)c.fillText(m/12+' 岁',X(m),bottom+16)
 const cut=X(splitAt)
 c.setLineDash([3,5])
 line(cut,top,cut,bottom,'#658ab0')
 c.setLineDash([])
 c.fillStyle='#a5bbd8'
 c.fillText(splitAt/12+' 岁分岔',Math.min(right-28,Math.max(left+20,cut)),13)
 const colors=['#67e9c1','#ffca78']
 for(const i of [0,1]){
   const lineData=sets[i]
   if(!lineData.length)continue
   c.beginPath()
   for(let n=0;n<lineData.length;n++){
     const v=lineData[n]
     if(v==null)break
     if(!n)c.moveTo(X(n),Y(v))
     else c.lineTo(X(n),Y(v))
   }
   c.strokeStyle=colors[i];c.lineWidth=i?1.7:1.9
   c.lineCap='round';c.lineJoin='round'
   if(i)c.setLineDash([7,4])
   c.stroke()
   c.setLineDash([])
 }
 const x=X(position)
 line(x,top,x,bottom,'#d3e5faad',1.5)
 for(const i of [0,1]){
   const v=sets[i][position];if(v==null)continue
   c.beginPath();c.arc(x,Y(v),i?4:5.5,0,Math.PI*2);c.fillStyle=colors[i];c.fill()
   c.strokeStyle='#0b1728';c.lineWidth=1.6;c.stroke()
 }
}
let page=0,filtered=rows
const filters=['country','family','policy','ending','find']
function filter(){
 const q=$('find').value.trim().replace(/^#/,'')
 page=0
 filtered=rows.filter(x=>filters.slice(0,4).every(k=>!$(k).value||$(k).value===x[k==='policy'?'rule':k])&&(!q||String(x.seed).includes(q)||n3(x.id).includes(q)))
 const by=$('sort').value
 filtered.sort((a,b)=>by==='id'?a.id-b.id:b[by]-a[by]||a.id-b.id)
 table()
}
function table(){
 const size=10
 const pages=Math.ceil(filtered.length/size)
 const mean=filtered.reduce((s,x)=>s+x.score,0)/filtered.length
 $('count').textContent=filtered.length?'共 '+filtered.length+' 局 · 平均 '+round(mean,1)+' 分':'没有符合条件的样本'
 $('csv').disabled=!filtered.length
 $('page').textContent=(pages?page+1:0)+' / '+pages
 $('prev').disabled=page===0
 $('next').disabled=page>=pages-1
 $('table').innerHTML=filtered.slice(page*size,page*size+size).map(x=>'<tr data-id="'+x.id+'" class="'+(x.id===caseRow?.id?'current':'')+'"><td><button aria-label="重放样本 '+n3(x.id)+'">#'+n3(x.id)+'</button><small>'+x.seed+'</small></td><td>'+x.country+' · '+x.family+'</td><td>'+policies[x.rule]+'</td><td>'+x.ending+'</td><td>'+x.age+' 岁</td><td>'+x.score+'</td><td>'+round(x.cpi30*100,2)+'</td><td>'+pct(x.maxInf)+'</td><td>'+x.crashes30+'</td></tr>').join('')
}
function exportRows(){
 const list=[['编号','种子','国家','家庭','策略','结局','寿命','评分','事件数','30年CPI','最低通胀率','最高通胀率','最低失业率','最高失业率','30年泡沫破裂次数','实际净资产']]
 for(const x of filtered)list.push([x.id+1,x.seed,x.country,x.family,policies[x.rule],x.ending,x.age,x.score,x.events,(x.cpi30*100).toFixed(6),x.minInf,x.maxInf,x.minUn,x.maxUn,x.crashes30,Math.round(x.realNetWorth)])
 download('\uFEFF'+list.map(line=>line.join(',')).join('\r\n'),'地球Online-样本-'+filtered.length+'局.csv','text/csv;charset=utf-8')
}
for(const [id,key,label] of [['country','countries','国家'],['family','families','家庭'],['policy','policies','策略'],['ending','endings','结局']]){
 $(id).innerHTML=option('','所有'+label)+Object.keys(r[key]).map(k=>option(k,(id==='policy'?policies[k]:k)+' ('+r[key][k]+')')).join('')
 $(id).onchange=filter
}
$('find').oninput=filter
$('reset').onclick=()=>{for(const id of filters)$(id).value='';$('sort').value='id';filter()}
$('sort').onchange=filter
$('prev').onclick=()=>{page--;table()}
$('next').onclick=()=>{page++;table()}
$('csv').onclick=exportRows
$('table').onclick=e=>{
 const row=e.target.closest('tr')
 if(row)chooseCase(+row.dataset.id,true)
}
$('gameSelect').innerHTML=rows.map(x=>option(x.id,'#'+n3(x.id)+' · '+x.country+' · '+x.family+' · '+policies[x.rule])).join('')
$('sector').innerHTML=industries.map((s,k)=>option(k,s)).join('')
$('gameSelect').onchange=()=>chooseCase(+$('gameSelect').value)
$('random').onclick=()=>chooseCase((caseRow.id+1+Math.floor(Math.random()*(rows.length-1)))%rows.length)
$('branchTime').onchange=$('alternate').onchange=()=>startBoth(true)
$('details').onclick=()=>$('all').scrollIntoView({block:'start'})
$('run').onclick=()=>startBoth()
$('stop').onclick=stop
$('categories').onclick=e=>{if(e.target.dataset.cat)refreshCategory(e.target.dataset.cat)}
$('sector').onchange=$('metric').onchange=render
$('at').oninput=()=>moveTo(+$('at').value)
$('earlier').onclick=()=>moveTo(position-1)
$('later').onclick=()=>moveTo(position+1)
function locate(e){
 if(!area)return
 const x=e.clientX-$('curve').getBoundingClientRect().left
 moveTo((x-area.left)/(area.right-area.left)*area.max)
}
$('curve').onpointerdown=e=>{$('curve').setPointerCapture(e.pointerId);locate(e)}
$('curve').onpointermove=e=>{if($('curve').hasPointerCapture(e.pointerId))locate(e)}
$('readouts').onclick=e=>{
 if(e.target.dataset.save&&!running)run('save',e.target.dataset.save)
}
new ResizeObserver(draw).observe($('plot'))
refreshCategory('life')
const initial=Number(location.hash.slice(1))-1
chooseCase(rows[initial]?initial:rows.find(x=>x.country==='中国'&&x.family==='普通家庭'&&x.age>80).id)
