import {skyStatus,buildingCosts,portNames,cityNames,calfNames} from './skyLife.js'

const stationTitles=['The book of calls','The tide harp','The star cradle','The atlas of promises']
const icons=['Music','Music','Flower2','BookOpen']
const first=p=>p.name.split(' ')[0]
const count=(n,word)=>n+' '+word+(n===1?'':'s')
const known=(s,id)=>s.people[Number(id)]
const dateAt=(t,time,h)=>{
 const c=h.calendar(t,time)
 return h.date(c)+' · '+String(c.hour).padStart(2,'0')+':'+String(c.minute).padStart(2,'0')
}
export function skyLink(t,p,h){
 const member=t.sky&&known(t.sky,p?.id??p)
 if(!member)return ''
 const bond=member.id===t.sky.bonded
 const note=[bond?'Keeper of the listening shell':'',member.letters?count(member.letters,'letter'):'',member.pearls?count(member.pearls,'pearl'):''].filter(Boolean)
 return h.item('sky:friend-'+member.id,bond?'Music':'Feather',h.escape(bond?first(t.sky)+'’s listener':'The sky post'),note.join(' · ')||'Signed the ferry manifest')
}

// The dotted track is the actual active crossing. On the return leg the
// ferry is reflected so the bow points back down towards the quay.
function chart(status){
 const {crossing:x,active,calf}=status
 const travel=x<.4?x/.4:x>.6?(1-x)/.4:1
 const f=travel*travel*(3-2*travel)
 const px=46+205*f,py=64-24*f-15*Math.sin(f*Math.PI)
 const hull='#c6a66d',light='#ffe7a8'
 return `<svg style="width:100%;display:block;margin:6px auto 10px;border:1px solid #c1ab704d;border-radius:10px;background:linear-gradient(170deg,#101e2d,#24434b)" viewBox="0 0 310 98" role="img" aria-label="${active?'Flight between the mooring tower and the sky whale':'The ferry waits for the migration'}">
 <g transform="translate(310 0) scale(-1 1)">
 <g fill="#f9d88c">${Array.from({length:31},(_,n)=>`<circle cx="${(n*47)%301+5}" cy="${(n*n*23)%79+6}" r="${n%4===1?.87:.49}" opacity=".62"/>`).join('')}</g>
 <g stroke="#92bdbd" fill="none" opacity=".28">
 <path d="M1,52 Q20,47 26,53 M13,56H59 M5,59H68 M190,76Q204,72 216,76 H310 M198,79H262 M248,82H294 M149,83H189 M158,86H177 M6,24H76 M25,20H52 M64,26H100"/>
 </g>
 <g stroke="${hull}" fill="#193136" stroke-width="1.1" stroke-linejoin="round">
 <path d="M9,70 L20,69 L26,59 L26,39 L30,31 L35,39 L35,57 L41,61 L48,50 L52,58 L52,66 L64,69 L53,74 L47,86 L42,78 L36,89 L28,80 L23,82 L19,74 Z"/>
 <path fill="${light}" d="M26,40H35V44H26Z M30,31V17L43,21L30,24 M11,69H62 M34,73H50"/>
 </g>
 <path d="M46,64 C112,34 184,29 251,40" stroke="#bfd9d7" fill="none" stroke-dasharray="1.4 5" stroke-linecap="round"/>
 <g opacity="${active?1:.22}" fill="#649997" stroke="#ffd58b" stroke-width=".95" stroke-linejoin="round">
 <path id="sky-whale-body" d="M209,42Q201,34 215,28Q235,22 260,36Q272,43 287,33Q279,24 282,20L292,28L303,27Q302,34 293,36C272,53 252,55 239,53L269,65Q254,67 229,52Q213,50 209,42Z"/>
 <path fill="#dfba77" d="M214,45Q229,51 250,47Q225,54 214,45 M227,28V20L231,15L236,20V28 M237,30V16L243,6L249,16V31 M251,32V24L254,20L258,24V35Z"/>
 <circle cx="218" cy="38" r="1.4" fill="#fff8cb"/>
 ${calf?'<use href="#sky-whale-body" transform="translate(127 49) scale(.36)"/>':''}
 </g>
 <g transform="translate(${px} ${py}) scale(${x>.6?-1:1} 1)" stroke="#efd091" stroke-linejoin="round">
 <ellipse cy="-10" rx="13" ry="5.5" fill="#7e5439"/><path d="M-12,-10H12 M-8,-5L-5,0 M8,-5L6,0"/>
 <path fill="${light}" d="M-9,-1L11,-2L5,3H-5Z"/>
 </g></g></svg>`
}
export function skyPanel(t,id,h,view,world){
 const {item,icon,stat,titleLine,personLink,escape:esc}=h
 const state=skyStatus(t),s=t.sky,b=s.ledger
 const human=id=>t.people.find(p=>p.id===id)
 const stamp=time=>dateAt(t,time,h)
 const recent=(rows,limit=6)=>rows.slice(0,limit).map(e=>`<article class="d-note"><small>${stamp(e.time)}</small><b>${esc(e.title)}</b><p>${esc(e.text)}</p></article>`).join('')
 const contact=id=>{
   const p=known(s,id)
   if(!p)return ''
   const note=[id===s.bonded?'Listener':null,p.orders?count(p.orders,'shipment'):null,p.letters?count(p.letters,'letter'):null].filter(Boolean)
   return item('sky:friend-'+id,id===s.bonded?'Music':'Feather',esc(p.name),note.join(' · ')||'Ferry correspondent')
 }
 const keeper=i=>item('sky:keeper-'+i,icons[i],esc(s.keepers[i].name),esc(s.keepers[i].role))
 const hero=(target,symbol,title)=>`<button class="primary" data-act="${target}">${icon(symbol,16)}${title}</button>`
 const whale=item('whale','Wind',esc(s.name),state.active?'Carrying '+esc(s.cityName):'Beyond the horizon')
 const port=item('skyport','Anchor',esc(s.portName),portNames[s.port]+' · '+count(b.trips,'crossing'))
 const city=item('skycity','Landmark',esc(s.cityName),cityNames[s.city]+' · Choir of Tides')
 const ride=item('airship','Ship',esc(s.ship),esc(state.phase))
 const baby=s.calf?item('calf','Feather',esc(s.childName),calfNames[s.calfStage]):''
 const trust=stat('Trust',s.trust+' / 100')+`<progress aria-label="Trust" value="${s.trust}" max="100"></progress>`
 const views=[['sky','Sky'],['airship','Ferry'],['sky:trade','Trade'],['sky:log','Logbook']]
 const current=id&&view==='sky'?'sky:'+id:view
 const tabs='<div class="d-tabs">'+views.map(([key,name])=>`<button data-act="${key}" class="${current===key?'chosen':''}">${name}</button>`).join('')+'</div>'
 const until=s.active?stat('Leaves the valley',stamp(s.departure)):stat('Due back',stamp(s.next))
 const holds=item('saga:clouds','BookOpen','Follow the migration','A story from Mossmere')
 const sanctum=item('enterSanctum','Music','Enter the Choir of Tides','Meet the four keepers')
 const upgrade=where=>{
  const cost=buildingCosts[s[where]],city=where==='city'
  return stat('Saved',count(b[where],'pearl'))+(cost?stat('Next', (city?cityNames:portNames)[s[where]+1])+
   stat('Needed',count(cost,'pearl')+(city?' · '+s.city*14+' trust':''))+
   `<progress aria-label="Construction fund" max="${cost}" value="${Math.min(b[where],cost)}"></progress>`:
   '<p>The crews now set aside pearls for '+(city?'the whale nursery':'the winter moorings')+'.</p>')
 }
 let title='The sky road',sub=s.active?'Migration '+s.visits+' · In the valley':'Beyond the ridge',html=tabs
 const member=id?.match(/^friend-(\d+)$/),staff=id?.match(/^keeper-([0-3])$/)
 if(view==='sky'&&member&&known(s,member[1])){
  const p=known(s,member[1])
  title=esc(p.name);sub=p.id===s.bonded?'Keeper of the listening shell':'The sky post'
  html+=personLink(human(p.id),'Life in the valley')
  if(p.calls)html+=stat('Migrations welcomed',p.calls)
  html+=stat('Letters exchanged',p.letters)+stat('Orders filled',p.orders)+stat('Pearls received',p.pearls)
  if(p.help)html+=stat('Cargoes saved',p.help)
  if(p.id===s.bonded)html+='<p>Each time the pod returns, '+esc(first(p))+' listens for the first low note and answers through a shell. The elder knows that voice.</p>'
  const knownKeepers=s.keepers.filter(k=>p.replies?.[k.id])
  if(knownKeepers.length)html+=titleLine('Friends in the choir')
  const teachers=new Set()
  for(const k of knownKeepers){
   const pen=p.replies[k.id]
   html+=item('sky:keeper-'+s.keepers.indexOf(k),'BookHeart',esc(k.name),count(pen.letters,'letter')+' · Since '+stamp(pen.first))
   if(pen.mentorId&&!teachers.has(pen.mentorId)){
    teachers.add(pen.mentorId)
    html+=personLink(human(pen.mentorId),'Taught the choir signs')
   }
   if(pen.garden)html+='<p>Their names mark '+esc(pen.garden)+' in '+esc(s.cityName)+'.</p>'
  }
  html+=recent(s.history.filter(e=>e.people.includes(p.id)),5)+whale
 }else if(view==='sky'&&staff){
  const i=Number(staff[1]),k=s.keepers[i]
  title=esc(k.name);sub=k.role+' · '+(k.age+Math.floor(t.time/48))+' years old'
  html+='<p>'+esc(k.bio)+'</p>'+stat('Charge',stationTitles[i])+stat('Cargoes received',k.gifts)+stat('Replies sent',k.letters)
  html+=item('instrument:'+['voices','organ','sphere','atlas'][i],'Music','Visit the keeper',stationTitles[i])
  const writers=Object.values(s.people).filter(p=>p.replies?.[k.id]).sort((a,b)=>b.replies[k.id].letters-a.replies[k.id].letters)
  if(writers.length)html+=titleLine('Letters from the valley')+writers.slice(0,6).map(p=>item('sky:friend-'+p.id,'BookHeart',esc(p.name),count(p.replies[k.id].letters,'letter')+(p.replies[k.id].garden?' · Garden dedication':''))).join('')
  html+=sanctum+recent(s.history.filter(e=>e.keeper===i),3)+city
 }else if(view==='whale'||view==='calf'){
  const young=view==='calf'&&s.calf
  title=esc(young?s.childName:s.name)
  sub=young?calfNames[s.calfStage]:'Sky whale · '+count(s.visits,'migration')
  if(s.active)html+=hero('vista:'+(young?'firstflight':'whalesong'),'Telescope',young?'Fly beside the calf':'Follow the whale')
  html+=until+trust
  if(!s.calf)html+='<p>On a return journey, a whale with at least 18 trust will bring her calf. Each safe delivery and each kept promise strengthens the bond.</p>'
  else if(!young)html+=baby
  else html+=stat('First seen',stamp(s.firstCalf))+whale
  html+=contact(s.bonded)+city
  if(s.songs.length)html+=titleLine('The family song')+'<p>'+esc(s.songs.join(' · '))+'</p>'
  html+=recent(s.tracks.filter(e=>young?e.type==='calf':e.type==='arrival'||e.type==='succession'),4)+holds
 }else if(view==='skyport'||view==='skycity'){
  const aboard=view==='skycity'
  title=esc(aboard?s.cityName:s.portName)
  sub=aboard?cityNames[s.city]:portNames[s.port]
  if(s.active||!aboard)html+=hero('vista:'+(aboard?'skygarden':'mooring'),'Telescope',aboard?'Ride above the gardens':'Visit the mooring')
  html+=until+(aboard?sanctum:ride)
  html+=titleLine('Construction fund')+upgrade(aboard?'city':'port')
  if(aboard)html+=titleLine('Keepers of the choir')+s.keepers.map((k,i)=>keeper(i)).join('')
  else if(s.contract)html+=titleLine('The next order')+'<p>The crew is waiting for '+esc(s.contract.cargo)+'.</p>'+contact(s.contract.id)
  html+=recent(s.tracks.filter(e=>e.view===view&&e.type==='upgrade'),3)+(aboard?whale:city)
 }else if(view==='airship'){
  title=esc(s.ship);sub=esc(state.phase)
  const m=s.manifest||s.last
  html+=chart(state)+hero('skyRide','Ship',s.active?'Follow the ferry':'Visit the ferry')+until
  if(m){
   html+=titleLine(s.manifest?'Flight manifest':'Last crossing')+stat('From the valley',esc(m.cargo))+stat('Leaves',stamp(m.start))+stat('Due home',stamp(m.end))
   if(m.payment!=null)html+=stat('Return gift',esc(m.freight))+stat(s.manifest?'Due on return':'Receipts',count(m.payment,'pearl'))
   html+=keeper(m.keeper)+titleLine('Valley correspondents')+m.passengers.map(contact).join('')
  }else html+='<p>The first crossing leaves the quay at 10:00. The ferry takes parcels up to the gardens and comes home with letters at 20:00.</p>'
  html+=city+port
 }else if(id==='trade'){
  title='The pearl trade';sub=esc(s.portName)+' · '+b.trips+(b.trips===1?' delivery':' deliveries')
  html+='<p>The ferry pays the makers in river pearls. Its own accounts fund the sky harbour and the gardens. The town keeps its gold. Well-stocked workshops and kept promises earn a premium.</p>'
  html+=stat('Receipts',b.earned)+stat('Paid to makers','−'+b.paid)+stat('Construction','−'+b.built)+stat('Gifts','−'+b.aid)
  html+=stat('Harbour fund',b.port)+stat('Garden fund',b.city)+stat('Escorted flights',b.escorts)+stat('Damaged loads',b.squalls)
  if(b.paid)html+=titleLine('Makers')+Object.values(s.people).filter(p=>p.pearls).sort((a,b)=>b.pearls-a.pearls).slice(0,8).map(p=>contact(p.id)).join('')
  html+=port+city
 }else if(id==='log'){
  title='The sky post';sub=count(s.visits,'migration')+' · '+count(b.trips,'crossing')
  html+=holds+titleLine('Flights and letters')+recent(s.history,36)
 }else{
  html+=chart(state)+until+(s.active?whale+ride+city+port:port+ride+whale+city)+baby
  html+=recent(s.history,1)+contact(s.bonded)+holds
  html+=item('timelapse:sky','Hourglass','Watch the sky road grow','Three years from the first mooring')
 }
 return {title,sub,html}
}
