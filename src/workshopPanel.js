import {recipes,chains,materials,shortfall,craftNeed,rank,ensureWorkshops} from './workshops.js'
import './workshop.css'

const name={barley:'Barley',flour:'Flour',bread:'Bread',herbs:'Moonleaf',elixir:'Elixir',flax:'Flax',yarn:'Yarn',cloth:'Blankets',tools:'Tools'}
const label={1:'Apprentice',2:'Hand',3:'Journeyman',4:'Artisan',5:'Master'}
const person=(t,id)=>t.people.find(p=>p.id===+id)
const units=(g,n)=>n+' '+(g==='bread'&&n!==1?'loaves':recipes[g].unit+(n===1?'':'s'))
const stamp=(t,h,at)=>{const c=h.calendar(t,at);return c.season+' '+c.day+' · '+String(c.hour).padStart(2,'0')+':'+String(c.minute).padStart(2,'0')}
const left=(t,at)=>{const n=Math.max(0,Math.ceil((at-t.time)*24-1e-6));return n>36?Math.ceil(n/24)+' days':n+' h'}
const bySite=id=>Object.keys(recipes).filter(g=>recipes[g].site===id)
const paths={
  bread:'<path d="M10 39Q5 22 27 17Q49 12 55 28Q60 43 38 48Q16 53 10 39" fill="#a65228"/><path d="M10 34Q11 18 30 16Q49 13 54 27Q55 35 42 40Q16 48 10 34" fill="#dd9144"/><path d="M17 24q9-1 13 10m-4-16q9 1 13 11m-3-12q8 2 10 8" stroke="#89472d" stroke-width="4"/><path d="M16 24q8 0 11 9m-2-15q8 1 11 11m-2-12q7 2 9 7" stroke="#ffe9a8" stroke-width="3"/><path d="M16 34l1 1m5 2 1 1m14-2 1 1m7-4 1 1" stroke="#ffe7a9" stroke-width="2"/>',
  flour:'<path d="M23 24 18 13 27 15 33 12 38 15 47 13 41 24Q57 40 48 50Q34 56 16 50Q8 41 23 24" fill="#c69c67"/><path d="M27 25 23 17 41 16 36 24Q41 33 39 49L23 49Q17 42 27 25" fill="#ead8af"/><path d="M21 23H42M42 23q10-10 10-2t-11 1l8 9" stroke="#96653a" stroke-width="3"/><path d="M31 30v15m0-11-4-3m4 7 5-4m-5 8-4-4" stroke="#b4814b" stroke-width="2"/>',
  yarn:'<circle cx="31" cy="32" r="19" fill="#a87752"/><circle cx="30" cy="30" r="17" fill="#d0bb99"/><path d="M15 24q9 18 26 18m-27-13q8 16 22 17M21 17Q26 35 47 36M16 20Q23 39 45 40M26 15Q31 29 48 32m-18-18q7 13 16 14M15 37Q44 44 48 17M22 43q28-5 26-26M16 46q-10 9 6 8t13-6m1-26L48 8" stroke="#f5e4c4" stroke-width="1.8"/>',
  cloth:'<path d="M11 23 37 12 54 23 53 44 29 54 10 42Z" fill="#874d5b"/><path d="M11 22 37 12 54 23 29 34Z" fill="#d89394"/><path d="M29 34 54 23 54 30 29 41" fill="#b57383"/><path d="M11 30 29 42 54 31M11 37 29 48 54 37M17 20 35 32 35 39M22 18 40 29 40 36M48 20 23 30M42 16 17 26" stroke="#f4ce9f" stroke-width="1.9"/><path d="M42 29v12m3-13v12m3-14v11" stroke="#e6ae79" stroke-width="1.8"/>',
  tools:'<path d="M19 14Q26 10 42 14L42 21 38 25 17 23 12 28 10 25Z" fill="#a1b7c1"/><path d="M12 23 19 15 38 15" stroke="#edf4e3" stroke-width="2"/><path d="M26 23 17 50 23 53 33 23" fill="#b27c4f"/><path d="M42 15 47 18 46 49 39 50Z" fill="#bf9151"/><path d="M39 47 46 45 46 50 39 53" fill="#d8e9e8"/><path d="M41 15 39 9 50 11 47 17" fill="#acbfca"/>',
  elixir:'<path d="M26 16H38V26C51 33 53 45 43 51Q32 56 21 51C11 45 13 33 26 26Z" fill="#699c97" stroke="#d3f9e4" stroke-width="2"/><path d="M18 37Q25 34 33 37T46 36Q50 51 33 51T18 37" fill="#134651"/><path d="m32 31 3 8 7 2-7 2-3 7-2-7-8-2 8-2Z" fill="#82f6cf"/><path d="M27 17 26 9 38 9 37 17" fill="#ad754a"/><path d="M24 17h16m-15 5 14-2" stroke="#facf84" stroke-width="3"/><path d="M19 37q2-5 7-8m4-4v-2" stroke="#ebfffa" stroke-width="2"/>',
}
function stalk(g){
  const parts=[]
  for(const n of [-1,0,1]){
    const stem=g==='barley'?'#daa84d':g==='herbs'?'#8fc28e':'#aab8e1'
    const leaf=g==='barley'?'#f6d482':'#9cb968'
    parts.push('<g transform="rotate('+n*23+' 32 44)"><path d="M32 55V15" stroke="#b3ae66" stroke-width="1.7"/>')
    for(let i=0;i<3;i++){
      const y=34-i*7
      parts.push('<path d="M32 '+y+'q-8-1-6-9 6 2 6 9m0 0q8-2 6-8-6 2-6 8" fill="'+leaf+'"/>')
    }
    parts.push('<path d="M32 19q-7-5 0-11 7 6 0 11" fill="'+stem+'"/>')
    if(g!=='barley')parts.push('<path d="M32 16q-11 0-5-6 7-5 9 0t-4 6" fill="'+stem+'"/><circle cx="32" cy="12" r="2.3" fill="#f7dfa6"/>')
    parts.push('</g>')
  }
  return parts.join('')+'<path d="M28 41l9 1m-9 2 9 1" stroke="#d7894a" stroke-width="2.4"/>'
}
const art=g=>'<svg class="wk-art" viewBox="0 0 64 64" fill="none" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><ellipse cx="32" cy="52" rx="18" ry="3.8" fill="#051111" opacity=".44"/>'+ (paths[g]||stalk(g))+'</svg>'
const link=(g,body,cls='')=>'<button class="wk-link '+cls+'" data-act="good:'+g+'" style="--dye:'+recipes[g].color+'">'+body+'</button>'
const enter=(h,site)=>'<button class="primary" data-act="enter:'+site+'">'+h.icon('House',16)+'Inside '+h.escape(h.building(site).name)+'</button>'
const footer=h=>h.item('workshops','Hammer','All workshops','Supply lines, markets and commissions')
function orders(t,h,filter){
  const w=t.workshops
  const open=w.orders.filter(o=>!filter||o.good===filter).sort((a,b)=>a.deadline-b.deadline)
  return open.map(o=>{
    const recipient=h.escape(o.customer)
    const cost=['home','ship'].includes(o.kind)?o.price+' gold':o.kind==='gift'?'Chapel gift':'Public order'
    const detail=o.waiting||cost
    return link(o.good,art(o.good)+'<span><b>'+recipient+'</b><small>'+units(o.good,o.quantity)+' · '+detail+'</small></span><em>'+left(t,o.deadline)+'</em>','wk-line')
  }).join('')||'<p>The order book is clear.</p>'
}
function jobCard(t,j,h,personMode=false){
  const pct=Math.round(100*Math.max(0,Math.min(1,(t.time-j.started)/(j.due-j.started))))
  return '<button class="wk-job" data-act="'+(personMode?'craftsman:'+j.personId:'good:'+j.good)+'">'+art(j.good)+'<span><b>'+h.escape(j.name)+'</b><small>'+h.escape(j.activity)+'</small><i><i style="width:'+pct+'%"></i></i></span><em>'+left(t,j.due)+'</em></button>'
}
function trend(w,g){
  const arr=w.prices[g],now=w.price[g]
  const samples=[...arr,now]
  const min=Math.min(...samples)-.5,max=Math.max(...samples)+.5,step=94/(samples.length-1)
  const points=samples.map((n,i)=>[3+step*i,28-(n-min)/(max-min)*24])
  const line=points.map(p=>p.join(',')).join(' ')
  return '<svg viewBox="0 0 100 32" class="wk-chart" aria-label="Price history, '+now+' gold now" role="img"><polygon points="3,31 '+line+' 97,31" fill="currentColor" opacity=".14"/><polyline points="'+line+'" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="97" cy="'+points.at(-1)[1]+'" r="2.4" fill="currentColor"/></svg>'
}
function market(t,h){
  const w=t.workshops
  return chains.map(chain=>'<div class="wk-row">'+chain.map(g=>{
    const active=w.jobs.find(j=>j.good===g)
    const need=craftNeed(t,g)
    const state=active?'In progress':need>w.stock[g]?'Short by '+(need-w.stock[g]):w.price[g]+' gold'
    return link(g,art(g)+'<b>'+name[g]+'</b><strong>'+w.stock[g]+'</strong><small class="'+(active?'busy':need>w.stock[g]?'short':'')+'">'+state+'</small>','wk-chip')
  }).join('<i>'+h.icon('ChevronRight',12)+'</i>')+(chain.length===2?'<span class="wk-patch">'+h.icon('Leaf',16)+'<span>Garden</span><b>'+w.patch.garden+' / 12</b></span>':'')+(chain.length===1?'<span class="wk-ore">'+h.icon('MountainSnow',16)+' Ore in store <b>'+t.ore+'</b><br/>'+h.icon('Trees',16)+' Timber <b>'+t.wood+'</b></span>':'')+'</div>').join('')
}
function rows(t,h,list){
  return list.map(d=>'<article class="wk-delivery"><small>'+stamp(t,h,d.time)+' · '+d.grade+'</small><b>'+h.escape(d.title)+'</b><p>'+h.escape(d.detail)+'</p>'+
    (person(t,d.makerId)?'<button data-act="craftsman:'+d.makerId+'">'+h.escape(d.makerName)+' '+h.icon('ChevronRight',13)+'</button>':h.escape(d.makerName))+'</article>').join('')
}
function product(t,g,h){
  const w=t.workshops,r=recipes[g]
  const active=w.jobs.find(j=>j.good===g)
  const status=active?'In progress':t.time-w.born<2/3&&['bread','barley','tools'].includes(g)?'Public stores open tomorrow':w.today[g]?'Finished today':w.stock[g]>=r.target+craftNeed(t,g)?'Shelves full':shortfall(t,g)||'Ready for the next shift'
  let html='<div class="wk-banner" style="--dye:'+r.color+'">'+art(g)+'<span><b>'+w.stock[g]+' in stock</b><small>'+w.price[g]+' gold each</small></span>'+trend(w,g)+'</div>'
  html+='<div class="wk-status">'+h.icon('Hourglass',15)+' '+status+'</div>'
  if(active)html+=jobCard(t,active,h,true)
  html+=enter(h,r.site)
  const fmt=(k,n)=>n+' '+(name[k]?.toLowerCase()||materials[k])
  html+=h.titleLine('For one batch')
  for(const [key,qty] of Object.entries(r.inputs)){
    const count=w.stock[key]??w.patch[key]??t[key]
    if(name[key])html+=link(key,art(key)+'<b>'+fmt(key,qty)+'</b><small>'+count+' available</small>'+h.icon('ChevronRight',13),'wk-input')
    else html+=h.stat(fmt(key,qty),count+' in reserve')
  }
  html+=h.stat('Standard yield',units(g,r.output))+'<p>'+r.note+'</p>'+h.bLink(h.building(r.site))
  if(craftNeed(t,g))html+=h.titleLine('Awaiting delivery')+orders(t,h,g)
  const record=w.lots[g][0]||w.records[g][0]
  if(record){
    html+=h.titleLine(w.lots[g].length?'Next off the shelf':'Last batch')
    html+='<div class="wk-certificate"><small>Lot '+record.id+' · '+record.grade+' · '+record.quality+'/100</small><b>'+h.escape(record.title)+'</b>'
    for(const step of [...record.path,record]){
      const known=person(t,step.personId)
      html+='<button '+(known?'data-act="craftsman:'+step.personId+'"':'disabled')+'>'+art(step.good)+'<span>'+h.escape(step.name)+'<small>'+name[step.good]+' · Lot '+step.id+'</small></span>'+(known?h.icon('ChevronRight',14):'')+'</button>'
    }
    html+='</div>'
  }
  html+=h.titleLine('Stock ledger')+h.stat('Made or brought in',w.made[g])+h.stat('Used by other trades',w.used[g])+h.stat('Units delivered',w.sold[g])+h.stat('Spoiled',w.lost[g])+h.stat('In stock',w.stock[g])
  const ordersOut=w.delivery.filter(d=>d.good===g).slice(0,4)
  if(ordersOut.length)html+=h.titleLine('Delivered')+rows(t,h,ordersOut)
  return {title:r.name,sub:h.building(r.site)?.name+' · '+r.jobs[0],html:html+footer(h)}
}
export function craftSummary(t,p,h){
  const w=t.workshops,a=w?.artisans[p.id],j=w?.jobs.find(q=>q.personId===p.id)
  if(!a&&!j)return ''
  return h.item('craftsman:'+p.id,'Hammer','Craft record',j?j.activity:a.batches+' batches · '+a.earned+' gold in commissions')
}
function artisanPage(t,id,h){
  const w=t.workshops,a=w.artisans[id],p=person(t,id)
  if(!a||!p)return {title:'A former artisan',sub:'Guild records',html:footer(h)}
  const work=w.jobs.find(j=>j.personId===+id)
  let html=work?jobCard(t,work,h)+enter(h,work.site):''
  html+=h.personLink(p,p.job+' · View profile')+h.titleLine('Workshop record')
  html+=h.stat('Batches made',a.batches)+h.stat('Best quality',a.best?a.best+' / 100':'No batch yet')+h.stat('Guild pay',a.earned+' gold')
  const learned=Object.keys(recipes).filter(g=>a.xp[g]||p.job===recipes[g].jobs[0]||work?.good===g)
  for(const g of learned){
    const level=rank(a.xp[g]||0),experience=(a.xp[g]||0)
    html+=link(g,art(g)+'<span><b>'+name[g]+'</b><small>'+label[level]+' · '+(level===5?'Rank 5':experience+' / '+level*level*5+' batches')+'</small></span>'+h.icon('ChevronRight',15),'wk-line')
  }
  const deliveries=w.delivery.filter(d=>d.makerId===+id).slice(0,5)
  if(deliveries.length)html+=h.titleLine('From these hands')+rows(t,h,deliveries)
  return {title:h.escape(a.name),sub:'Guild register · '+p.job,html:html+footer(h)}
}
export function workshopSummary(t,b,h){
  const w=t.workshops
  if(!w||!b)return ''
  const keys=bySite(b.id)
  let html=''
  if(keys.length){
    html=h.titleLine('At the workshop')
    for(const key of keys){
      const job=w.jobs.find(j=>j.good===key)
      if(job)html+=jobCard(t,job,h)
      else html+=link(key,art(key)+'<span><b>'+recipes[key].name+'</b><small>'+w.stock[key]+' in stock · '+w.price[key]+' gold each</small></span>'+h.icon('ChevronRight',15),'wk-line')
    }
  }
  if(w.warm[b.id]>t.time)html+=h.item('good:cloth','House','A blanket by the hearth',left(t,w.warm[b.id])+' of warmth left')
  return html
}
export function workshopPanel(t,id,h,view='workshops'){
  const w=ensureWorkshops(t)
  if(view==='good'&&Object.hasOwn(recipes,id))return product(t,id,h)
  if(view==='craftsman')return artisanPage(t,id,h)
  const count=w.jobs.length
  let html='<div class="wk-top"><span><strong>'+count+'</strong>Working</span><span><strong>'+w.orders.length+'</strong>Open orders</span><span><strong>'+w.closed+'</strong>Delivered</span></div>'
  html+=h.titleLine('On the shelves')+'<div class="wk-stock">'+market(t,h)+'</div>'
  if(count)html+=h.titleLine('At work now')+w.jobs.map(j=>jobCard(t,j,h,true)).join('')
  html+=h.titleLine('Order book')+orders(t,h)
  if(w.delivery.length)html+=h.titleLine('Latest deliveries')+rows(t,h,w.delivery.slice(0,4))
  html+=h.titleLine('Guild accounts')+h.stat('Sales',w.receipts+' gold')+h.stat('Commissions paid',w.wages+' gold')+h.stat('Missed orders',w.overdue)
  if(w.misses.length)html+=w.misses.slice(0,3).map(o=>h.item('good:'+o.good,recipes[o.good].icon,h.escape(o.customer),name[o.good]+' · '+o.waiting)).join('')
  html+=h.item('economy:trade','Coins','Treasury and trade')
  return {title:'Workshops',sub:'Production and market orders',html}
}
