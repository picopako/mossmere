import {calendar} from './sim.js'
import './economy.css'

const resources = [
  ['gold','Gold','Coins','#efc474'],
  ['food','Food','Wheat','#e6c78a'],
  ['wood','Timber','Trees','#a2cea1'],
  ['ore','Iron ore','MountainSnow','#96c7da']
]
const categories = {
  trade:'Store', harvest:'Wheat', upkeep:'Landmark', wages:'HandCoins', housing:'House',
  war:'ShieldAlert', magic:'Sparkles', heroes:'Swords', growth:'House', society:'Heart',
  monster:'PawPrint', weather:'CloudRain'
}
const places = {trade:'market',harvest:'farm',upkeep:'castle',wages:'market',housing:'cottages',
  magic:'wizard',war:'castle',heroes:'inn',monster:'ruins',growth:'castle',weather:'mill'}
const label = (town,time,clock=false) => {
  const d=calendar(town,time)
  const hour=String(d.hour).padStart(2,'0'), minute=String(d.minute).padStart(2,'0')
  return d.season+' '+d.day+(clock?' · '+hour+':'+minute:'')
}
const num = v => Number.isFinite(v) ? v : 0
const signed = v => (v>0?'+':v<0?'−':'')+Math.abs(v).toLocaleString('en-US')
const change = v => '<span class="ec-delta '+(v>0?'ec-up':v<0?'ec-down':'')+'">'+signed(v)+'</span>'
const total = (arr,key) => arr.reduce((sum,row)=>sum+num(row[key]),0)

// Before the first close, reconstruct the actual sequence of postings.
// This also works on a partially restored day where the opening sum is unknown.
function openingChart(t){
  const rows=[]
  const stock={gold:t.gold,food:t.food,wood:t.wood,ore:t.ore}
  for(const entry of t.transactions||[]){
    for(const [key] of resources)stock[key]-=num(entry[key])
    rows.unshift({...stock,time:entry.time,posting:true})
  }
  return rows
}

// The final observation includes everything that has happened since midnight.
function trend(t,[key,name,,accent],history) {
  const postings=history[0]?.posting
  const points=history.map((row,i)=>({time:postings?history[Math.max(0,i-1)].time:row.time,value:num(row[key])}))
  const live={time:t.time,value:num(t[key])}
  if(!postings && points.length && points.at(-1).time===live.time) points.pop()
  points.push(live)
  const large=key==='gold', w=large?280:78, h=large?60:28, r=large?3:2.2
  const values=points.map(p=>p.value), low=Math.min(...values), high=Math.max(...values)
  const first=points[0].time, span=live.time-first
  const xy=points.map((p,i)=>{
    const fraction=postings?i/(points.length-1):span>0?(p.time-first)/span:1
    const x=r+1+(w-2*r-2)*fraction
    const y=low===high?h*.5:5+(h-10)*(1-(p.value-low)/(high-low))
    const when=postings&&!i?'Opening balance':label(t,p.time,postings)
    return {x:x.toFixed(2),y:y.toFixed(2),tip:when+' · '+name+' '+p.value}
  })
  const path=xy.map(({x,y},i)=>(i?'L':'M')+x+','+y).join('')
  const last=xy.at(-1), id='ec-fill-'+key
  let graph='<path d="M0 '+h/2+'H'+w+'" stroke="currentColor" opacity=".21" stroke-dasharray="2 4"/>'
  if(xy.length>1)graph+=`
    <defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".29"/><stop offset="1" stop-color="currentColor" stop-opacity=".012"/></linearGradient></defs>
    <path d="${path}V${h}H${xy[0].x}Z" fill="url(#${id})"/>
    <path d="${path}" stroke="currentColor" stroke-width="${large?2:1.6}" stroke-linejoin="round" stroke-linecap="round" fill="none"/>`
  graph+=`<circle cx="${last.x}" cy="${last.y}" r="${r}" fill="currentColor" stroke="#263126" stroke-width="1"/>`
  if(large)graph+=xy.map(({x,y,tip},i)=>{
    const a=i?(+x+Number(xy[i-1].x))/2:0
    const b=i+1<xy.length?(+x+Number(xy[i+1].x))/2:w
    return `<g class="ec-point" data-tip="${tip}"><circle cx="${x}" cy="${y}" r="3.3" fill="currentColor"/><rect x="${a}" y="0" width="${b-a}" height="${h}" fill="transparent"/></g>`
  }).join('')
  const desc=name+' from '+label(t,first)+' to now. Low '+low+', high '+high+', current '+live.value+'.'
  return `<svg class="ec-trend" viewBox="0 0 ${w} ${h}" style="color:${accent}" role="img" aria-label="${desc}">${graph}</svg>`
}

function overview(t,h,history) {
  const {format,icon,item,titleLine}=h
  const latest=history.at(-1), l=t.ledger||{}, today=t.book?.day||l
  const chart=history.length?history:openingChart(t)
  const period=t.book?.partial?'Since records began':'Today’s accounts'
  const untilNow=latest||chart[0]
  const rows=resources.slice(1).map(spec=>{
    const [key,name,symbol,accent]=spec
    const labelText=key==='food'?signed(num(today.produced))+' grown · '+num(today.eaten)+' eaten':
      key==='wood'?signed(num(today.lumber))+' cut':'Used at the forge'
    const destination={food:'farm',wood:'cottages',ore:'smithy'}[key]
    const delta=untilNow?change(t[key]-untilNow[key]):''
    return `<button type="button" class="ec-stock" data-act="building:${destination}">
      <span style="color:${accent}">${icon(symbol,19)}</span>
      <span class="ec-stock-label">${name}<small>${labelText}</small></span>
      ${trend(t,spec,chart)}
      <span class="ec-balance">${format(num(t[key]))}<small>${delta}</small></span>
    </button>`
  }).join('')
  const foodDays=num(l.eaten)>0?(t.food/l.eaten).toFixed(1):null
  const foodNote=foodDays==null?'Food supply estimates begin after the first meal.':
    foodDays+(Number(foodDays)===1?' day':' days')+' of food at the current rate.'
  return `<section class="ec-treasury">
    <div class="ec-head"><span>${icon('Coins',20)} Gold reserve</span>${latest?'<small>Last close '+format(latest.gold)+'</small>':''}</div>
    <div class="ec-number">${format(t.gold)}</div>
    ${chart.length?trend(t,resources[0],chart)+
       '<div class="ec-scale"><span>'+(history.length?label(t,chart[0].time):'Opening')+'</span><span>'+(history.length?history.length+' daily '+(history.length===1?'close':'closes'):chart.length+' '+(chart.length===1?'transaction':'transactions'))+'</span><span>Now</span></div>':
       '<div class="ec-note">'+icon('MoonStar',17)+' The first daily balance closes at midnight.</div>'}
  </section>
  <div class="ec-section-head">${titleLine(period)}<small>${label(t,t.time)}</small></div>
  <div class="ec-totals">
    <div>Income<strong>${change(num(today.income))}</strong></div>
    <div>Expenses<strong>${change(-Math.abs(num(today.expenses)))}</strong></div>
    <div>Net gold<strong>${change(num(today.net??(l.income-l.expenses)))}</strong></div>
  </div>
  <div class="ec-section-head">${titleLine('Town stores')}<small>${untilNow?'Stock · Change today':'Current stock'}</small></div>
  ${rows}
  <div class="ec-note">${icon('Wheat',16)}<span>${foodNote}</span></div>
  ${item('economy:trade','Store','Market ledger',num(l.price)+' gold per grain')}
  ${item('economy:households','House','Household accounts',t.people.length+' residents')}`
}

function transactions(t,h) {
  const {icon,item,format,escape,titleLine}=h
  const records=t.transactions||[]
  const price=num(t.ledger?.price), merchants=t.region?.travelers?.filter(q=>q.kind==='caravan')||[]
  const neighbors=t.region?.neighbors||[]
  const today=t.book?.day
  const rows=records.slice(0,36).map(row=>{
    const person=t.people.find(p=>p.id===row.personId)
    const neighbor=neighbors.find(n=>n.id===row.neighborId)
    const place=h.building(row.buildingId||places[row.category])
    const pay=['wages','housing'].includes(row.category)
    const link=person?'person:'+person.id:neighbor?'neighbor:'+neighbor.id:pay?'economy:households':place?'building:'+place.id:null
    const who=person||neighbor||(pay?{name:'Households'}:place)
    const changes=resources.filter(([key])=>num(row[key])!==0).map(([key,name,symbol,color])=>
      `<span class="ec-chip" aria-label="${name} ${signed(row[key])}" data-tip="${name} ${signed(row[key])}">
        <span style="color:${color}">${icon(symbol,14)}</span>${change(row[key])}</span>`).join('')
    const tag=link?'button':'div'
    return `<${tag} class="ec-post" ${link?'type="button" data-act="'+escape(link)+'"':''}>
      <span class="ec-emblem">${icon(categories[row.category]||'ScrollText',17)}</span>
      <span class="ec-post-body"><strong>${escape(row.title)}</strong>
        <small>${label(t,row.time,true)}${who?' · '+escape(who.name):''}</small>
        <span class="ec-changes">${changes}</span>
      </span>${link?icon('ChevronRight',14):''}
    </${tag}>`
  }).join('')
  return `<div class="ec-totals">
    <div>Grain price<strong>${icon('Coins',15)} ${price}</strong></div>
    <div>Deliveries<strong>${format(num(t.region?.deliveries))}</strong></div>
    <div>Trade today<strong>${change(num(today?.trade))}</strong></div>
  </div>
  ${t.war?'<div class="ec-note">'+icon('ShieldAlert',17)+' War has slowed the caravans.</div>':''}
  ${item('region','Map','Trade routes',merchants.length===1?'1 caravan on the road':merchants.length+' caravans on the road')}
  <div class="ec-section-head">${titleLine('Transactions')}<small>Newest first</small></div>
  ${rows||'<div class="ec-note">'+icon('Store',17)+'<span>When goods or gold change hands, the market records it here.</span></div>'+h.bLink(h.building('market'))}`
}

function households(t,h,history) {
  const {icon,titleLine,escape,format}=h
  const homes=new Map()
  for(const p of t.people){
    const id=p.homeId||'cottages'
    if(!homes.has(id)) homes.set(id,{id,name:h.building(id)?.name||'Willow Row',people:[],pay:0,food:0,rent:0,coins:0,net:0})
    const home=homes.get(id)
    home.people.push(p)
    for(const k of ['pay','food','rent','coins','net'])home[k]+=num(p.wallet?.[k])
  }
  const rows=[...homes.values()]
  const sum=k=>total(rows,k)
  const settled=history.length>0 || rows.some(row=>row.pay||row.rent||row.food)
  const wages=sum('pay'), food=sum('food'), rent=sum('rent'), net=sum('net')
  const barMax=Math.max(1,wages,food+rent)
  const ordered=rows.sort((a,b)=>(settled?b.net-a.net:0)||b.coins-a.coins||a.name.localeCompare(b.name))
  const open=new Set(typeof document==='undefined'?[]:Array.from(document.querySelectorAll('.ec-home[open]'),n=>n.dataset.home))
  const list=ordered.map((home,i)=>{
    const {id,name,people}=home
    const balances=people.slice().sort((a,b)=>num(b.wallet?.coins)-num(a.wallet?.coins)||a.name.localeCompare(b.name))
    const links=balances.map(p=>{
      const w=p.wallet||{}
      return `<button type="button" class="ec-member" data-act="person:${p.id}">
        <span><strong>${escape(p.name)}</strong><small>${escape(p.job)}${settled?' · Pay '+num(w.pay)+' · Costs '+(num(w.food)+num(w.rent)):''}</small></span>
        <span class="ec-purse">${icon('Coins',13)} ${format(num(w.coins))}</span>${icon('ChevronRight',13)}</button>`
    }).join('')
    return `<details class="ec-home" data-home="${escape(id)}"${open.has(id)?' open':''}>
      <summary><span class="ec-rank">${i+1}</span>
        <span class="ec-name"><strong>${escape(name)}</strong><small>${people.length} ${people.length===1?'resident':'residents'} · ${format(home.coins)} saved</small></span>
        ${settled?change(home.net):''}${icon('ChevronDown',15)}</summary>
      <div class="ec-housebody">
        ${settled?'<div class="ec-costs">Pay '+change(home.pay)+'<i>·</i> Food '+change(-home.food)+'<i>·</i> Rent '+change(-home.rent)+'</div>':''}
        ${links}<button type="button" class="ec-home-link" data-act="enter:${escape(id)}">${icon('House',15)} Visit ${escape(name)}${icon('ChevronRight',14)}</button>
      </div></details>`
  }).join('')
  return `<div class="ec-section-head">${titleLine('Household savings')}<span class="ec-purse">${icon('Coins',16)} ${format(sum('coins'))}</span></div>
  ${settled?`<div class="ec-accounts">
    <div class="ec-account-line">Daily pay ${change(wages)}</div>
    <div class="ec-bar"><span style="width:${wages/barMax*100}%"></span></div>
    <div class="ec-account-line">Food &amp; rent ${change(-food-rent)}</div>
    <div class="ec-bar"><span style="width:${food/barMax*100}%"></span><span style="width:${rent/barMax*100}%"></span></div>
    <div class="ec-split"><span>Food ${food}</span><span>Rent ${rent}</span><strong>Net ${change(net)}</strong></div>
  </div>`:'<div class="ec-note">'+icon('Sunrise',17)+'<span>The first wages and living costs are tallied at dawn.</span></div>'}
  <div class="ec-section-head">${titleLine('By home')}<small>Ranked by ${settled?'daily net':'savings'}</small></div>
  ${list||'<div class="ec-note">No occupied houses yet.</div>'}`
}

export function economyPanel(t,tab,helpers) {
  const tabs=[['overview','Overview'],['trade','Trade'],['households','Households']]
  const key=tabs.some(([k])=>k===tab)?tab:'overview'
  const cache=new Map()
  const h={...helpers,icon:(name,size)=>{
    const id=name+size
    if(!cache.has(id))cache.set(id,helpers.icon(name,size))
    return cache.get(id)
  }}
  const history=(t.history||[]).slice(-24)
  const nav=tabs.map(([id,name])=>`<button type="button" data-act="economy:${id}" aria-pressed="${id===key}">${name}</button>`).join('')
  return `<div class="ec-panel"><nav aria-label="Economy views" class="ec-nav">${nav}</nav>
    ${key==='trade'?transactions(t,h):key==='households'?households(t,h,history):overview(t,h,history)}
  </div>`
}
