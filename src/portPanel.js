import {ensurePort} from './seafaring.js'
import './port.css'

const icons={fishery:'Wind',chandlery:'Store',shipyard:'Hammer',warehouse:'House',harbourmaster:'ScrollText',lighthouse:'Flame'}
const phases={away:'At sea',delayed:'Offshore',docked:'At the quay',outbound:'Outbound',inbound:'Approaching'}
const types={barque:'Barque',sloop:'Sloop',cog:'Cog'}
const goods={ore:'iron ore',wood:'timber',food:'food'}
const state=s=>s.waiting||phases[s.phase]
const progress=b=>b.phase==='open'?'Open · Level '+b.level:b.phase==='building'?'Building · '+Math.round(b.progress*100)+'%':'Planned'
const count=(n,s)=>n+' '+s+(n===1?'':'s')
const effect=b=>({
  fishery:'The size of the morning catch depends on the season, river health and nearby creatures. The boats stay ashore in storms or during an unprotected siege.',
  chandlery:'Crews spend '+b.level*2+' gold on candles, line and spare sailcloth each time they come ashore.',
  shipyard:'Repairs turn 2 spare timber into '+(4+b.level)+' gold for each vessel serviced. The yard keeps the last 32 timber for the town.',
  warehouse:'Crews can unload in two hours. Each merchant can bring up to '+(2*b.level)+' more units of food or timber.',
  harbourmaster:'A pilot escorts ships past roaming creatures. Each visit earns '+b.level+' gold in harbour dues.',
  lighthouse:'A guiding light keeps ships moving through storms. Snow and mist no longer slow the crossing.'
})[b.id]
const banner=s=>'<span class="pt-flag" style="--flag:'+s.flag+'" aria-hidden="true"></span>'
const manifest=s=>{
  const c=s.cargo
  if(!c)return s.home+' · '+s.season+' crossing'
  if(s.settled&&s.log.length)return s.log[0].detail.split('.')[0]
  return (c.direction==='import'?'Bringing ':'Collecting ')+c.quantity+' '+goods[c.good]+' · '+c.quantity*c.price+' gold'
}

// Small nautical plate in the colours and rig of the actual vessel.
function plate(s,weather){
  const high=s.kind==='barque',small=s.kind==='sloop'
  const masts=high?[[66,32,21],[89,19,28],[116,29,21]]:small?[[93,19,33]]:[[73,29,22],[101,19,30]]
  const spars=masts.map(([x,y,w])=>`
    <path d="M${x} ${y}V68M${x} ${y+6}L${x-w} 65M${x} ${y+5}L${x+w} 66" fill="none" stroke="#d0ad75" stroke-width=".8"/>
    <path fill="${s.flag}" d="M${x} ${y}l-18 -2 5 4 -5 3 18 1Z"/>
    <path fill="#f1d9a8" d="M${x+1} ${y+9}Q${x+2} 50 ${x+w} 60Q${x+11} 58 ${x+1} 62Z"/>
    <path fill="#bc9c65" d="M${x-2} ${y+11}L${x-2} 61L${x-w+4} 59Q${x-6} 45 ${x-2} ${y+11}Z"/>
    <path d="M${x+1} ${y+9}L${x+w} 60" stroke="#ffe6ae" stroke-width=".7"/>`).join('')
  const moon=weather==='Storm'?'#809d98':'#dfc187'
  return `<svg class="pt-plate" aria-hidden="true" viewBox="0 0 300 92">
    <g fill="${moon}"><circle cx="230" cy="28" r="16" opacity=".09"/><circle cx="230" cy="28" r="12"/>
      <path d="M159 15l1.1 3.9L164 20l-3.9 1.1L159 25l-1.1-3.9L154 20l3.9-1.1Z M198 9l.7 2.3 2.3.7-2.3.7L198 15l-.7-2.3-2.3-.7 2.3-.7Z"/>
    </g>
    <path d="M0 54L29 42 49 52 89 55 135 55 179 44 197 49 210 45 231 53 259 39 277 46 300 34V73H0Z" fill="#40605b"/>
    <path d="M0 53L30 58 66 55 98 61 159 61 182 55 198 59 214 56 235 61 264 49 271 52 299 44V91H0Z" fill="#263f3e"/>
    <path d="M258 51l3-18h5l2 19m-9-18 4-5 5 5Z" fill="#d4c298"/><path d="M262 33h3v4h-3z" fill="#ffecaf"/>
    <g stroke="#759e90" fill="none" opacity=".75" stroke-linecap="round" stroke-width=".8"><path d="M2 66H77m71 0h147M26 72h145m7 0h76M8 78h51m81 0h56m22 0h73M65 85h88m48 0h36"/></g>
    <path stroke="${moon}" d="M219 65h20m-14 4h14m-24 5h17m-8 6h15m-10 4h5" opacity=".8"/>
    <path d="M18 29q5-3 9 1 4-6 11-5M36 36q4-2 6 0 3-4 8-3M177 36q6-4 9 0 5-5 10-3" fill="none" stroke="#a3bdb0"/>
    <g class="pt-hull">${spars}
      <path d="M42 57L65 67H131L148 59" fill="none" stroke="#c8a777" stroke-width="1.3"/>
      <path d="M51 62Q95 70 140 62L130 75Q98 80 63 75Z" fill="#7f4c31" stroke="#dfb77b" stroke-width=".9"/>
      <path d="M57 67Q99 75 137 66L131 73Q96 80 61 72Z" fill="${s.flag}"/>
      <path d="M50 63Q95 72 140 63M66 76h60" stroke="#f3cf8d" fill="none"/></g>
    <path d="M46 76q8-3 15 0t16 0 15 0 16 0 15 0 16 0 14 0" stroke="#78a79f" fill="none"/>
  </svg>`
}

function sailing(t,s,h,detail=false){
  const {escape,icon}=h
  const tag=detail?'div':'button'
  return `<${tag} class="pt-vessel"${detail?'':' data-act="ship:'+s.id+'"'}>
    ${plate(s,t.weather)}
    <span class="pt-vessel-name">${banner(s)}<strong>${escape(detail?s.home:s.name)}</strong>${detail?'':icon('ChevronRight',16)}</span>
    <span class="pt-status">${escape(state(s))} · ${detail?types[s.kind]:'Capt. '+escape(s.captain.name)}</span>
    <span class="pt-goods">${escape(manifest(s))}</span>
  </${tag}>`
}
function shipPage(t,s,h){
  const {titleLine,stat,item,locate,date,calendar,personLink,escape}=h
  const captain=s.captain, past=t.people.find(p=>p.id===s.partnerId)
  let html=sailing(t,s,h,true)
  if(s.phase!=='away')html+=item('vista:voyage-'+s.id,'Ship','Sail with '+escape(s.name),'Follow the voyage from the stern')+locate('ship:'+s.id,'Follow ship')
  html+=titleLine('Captain '+escape(captain.name))
  const n=Math.max(0,Math.min(captain.story.length-1,s.visits-1))
  html+='<blockquote class="pt-story">“'+escape(captain.story[n])+'”</blockquote>'
  html+=stat('Home port',escape(s.home))+stat('Preferred crossing',s.season)+stat('Visits',s.visits)
  if(s.delayHours)html+=stat('Last delay',s.delayHours+' hours')
  if(past)html+=personLink(past,'Trading partner')
  if(s.log.length)html+=titleLine('Captain’s log')+s.log.map(row=>{
    const note=row.memory&&row.memory!==captain.story[n]?'<q>'+escape(row.memory)+'</q>':''
    return '<div class="pt-record"><small>'+date(calendar(t,row.time))+(row.delayHours?' · '+row.delayHours+'h delay':'')+'</small>'+escape(row.detail)+note+'</div>'
  }).join('')
  html+=item('port','Compass','Harbour','Waterfront and visiting ships')
  return {title:escape(s.name),sub:types[s.kind]+' · '+state(s),html}
}
function buildingPage(t,b,h){
  const {titleLine,item,stat,personLink,escape,locate,date,calendar}=h,port=t.harbour
  const active=b.phase==='open', started=b.phase!=='planned'
  let html='<p>'+escape(b.description)+'</p>'
  if(started)html+=locate('harbour:'+b.id,'Visit '+escape(b.name))
  if(active){
    html+=stat('Opened',date(calendar(t,b.opened)))
    if(b.id==='fishery')html+=stat('Last catch',port.catch+' food')+stat('All catches',b.output+' food')
    else if(['chandlery','shipyard','harbourmaster'].includes(b.id))html+=stat('Earnings to date',b.output+' gold')
  }else{
    html+=titleLine('Construction')
    if(started)html+='<div class="pt-progress"><span style="width:'+b.progress*100+'%"></span></div>'
    else{
      const first=port.buildings.find(p=>p.phase!=='open')
      if(first!==b)html+=item('harbour:'+first.id,'Hammer','First on the quay',escape(first.name))
      html+=stat('Earliest start',date(calendar(t,port.born+b.day)))+stat('Cargoes delivered',Math.min(port.deliveries,b.calls)+' / '+b.calls)
    }
    html+=stat(started?'Already paid':'Building cost',b.gold+' gold · '+b.wood+' timber')+stat('Workdays',b.work+' / '+b.days)
    if(t.war||t.weather==='Storm')html+='<p>Work is suspended until '+(t.war?'the siege lifts.':'the storm passes.')+'</p>'
    else if(!started)html+='<p>Builders keep 50 gold and 16 timber in reserve for the town.</p>'
  }
  html+=titleLine(active?'At work':'When open')+'<p>'+effect(b)+'</p>'
  const worker=t.people.find(p=>p.id===b.workerId)
  if(worker)html+=personLink(worker,b.id==='fishery'?'Last fishing shift':'Builder')
  html+=item('port','Compass','Harbour','Waterfront and visiting ships')
  return {title:escape(b.name),sub:progress(b),html}
}

export function portPanel(t,id,h,view='port'){
  const port=ensurePort(t), {item,icon,titleLine,escape,locate,sign,date,calendar}=h
  const b=port.buildings.find(r=>r.id===id),v=port.ships.find(r=>r.id===id)
  if(view==='harbour'&&b)return buildingPage(t,b,h)
  if(view==='ship'&&v)return shipPage(t,v,h)
  const ship=port.ships.find(s=>s.phase!=='away')
  const open=port.buildings.filter(b=>b.phase==='open').length
  let html=ship?sailing(t,ship,h):'<div class="pt-quiet">'+icon('Wind',20)+'<span>The quay is quiet.<small>Next crossing in about '+count(Math.max(1,Math.ceil((port.nextCall-t.time)*24)),'hour')+'.</small></span></div>'
  html+=locate('port','View the waterfront')
  html+=`<div class="pt-totals">
    <span>Sea trade<strong>${sign(port.earnings)}</strong></span>
    <span>Last catch<strong>${port.catch} food</strong></span>
    <span>Deliveries<strong>${port.deliveries}</strong></span>
  </div>`
  html+=titleLine('Waterfront')
  html+=port.buildings.map(b=>`<button class="pt-site" data-act="harbour:${b.id}">
    ${icon(icons[b.id],16)}<span>${escape(b.name)}</span>
    <small class="pt-${b.phase}">${b.phase==='open'?'Level '+b.level:b.phase==='building'?Math.round(b.progress*100)+'%':'Planned'}</small>${icon('ChevronRight',14)}</button>`).join('')
  html+=titleLine('Captains &amp; ships')
  html+=port.ships.map(s=>`<button class="pt-captain" data-act="ship:${s.id}">${banner(s)}<span>${escape(s.captain.name)}
    <small>${escape(s.name)} · ${escape(s.home)}</small></span>${icon('ChevronRight',15)}</button>`).join('')
  html+=titleLine('Harbour accounts')+h.stat('Goods landed',port.imports)+h.stat('Goods shipped',port.exports)+h.stat('Quayside wages',port.wages+' gold')+h.stat('Building costs',port.cost+' gold')
  html+=item('economy:trade','Coins','Market ledger','Trade and town accounts')
  if(port.log.length)html+=titleLine('From the quayside')+port.log.slice(0,5).map(e=>item(t.events.some(a=>a.id===e.eventId)?'event:'+e.eventId:e.shipId?'ship:'+e.shipId:'harbour:'+e.harbourId,'ScrollText',escape(e.title),date(calendar(t,e.time)))).join('')
  return {title:'Harbour',sub:count(open,'building')+' open · '+count(port.visits,'ship visit'),html}
}
