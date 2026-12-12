import {ensureCalendar,festivalDate} from './calendarLife.js'
import {canRevisit} from './memories.js'
import {lanternFestival,lanternNight} from './riverLanterns.js'
import './calendarLife.css'
const type={
 spring:'Flower2',summer:'Anchor',autumn:'Wheat',winter:'Snowflake',blossom:'Flower2',lights:'Flame',harvest:'Wheat',longest:'MoonStar',exchange:'HandCoins',
 voices:'Music',masks:'Drama',stars:'Sparkles',birth:'Cake',wedding:'Heart',peace:'ShieldCheck'
}
const tones={
 Spring:['#254346','#cca067','#a9504d','#6cb4a1','#ffdd9c'],
 Summer:['#213c4b','#f6b575','#628caa','#50a097','#efe19e'],
 Autumn:['#453330','#ec9f46','#c04f35','#80854b','#ffdf96'],
 Winter:['#243044','#d6e2f0','#557b98','#54817f','#dfbb76']
}
const fmt=d=>{const c=festivalDate(d);return c.season+' '+c.day+' · Year '+c.year}
const label=(s,n)=>n+' '+s+(n===1?'':'s')
function banner(a){
 const [sky,gold,c1,c2,light]=tones[a.season],x0=210-(a.colour??a.day%4)*32
 const arc=(x,o)=>o===1?2+.001*(x+15)*(278-x):-14+.0014*x*(320-x)
 const string=n=>{
  let flags=''
  for(let i=0;i<17;i++){
    const x=3+19*i,v=arc(x,n)
    const c=[c1,gold,c2,light][(i+3*n+(a.colour??a.day%4))%4]
    const angle=Math.atan((arc(x+4,n)-v)/4)*180/Math.PI
    if(n===1&&i%4===3)flags+='<g transform="translate('+x+' '+v+')"><path stroke="'+gold+'" d="M0 0v10m0 11v5"/><ellipse cy="15" rx="5" ry="7.4" fill="'+gold+'"/><ellipse cy="15" rx="2" ry="6" fill="'+light+'"/><path d="M-3 8h6m-6 14h6" stroke="#79503c" stroke-width="2"/></g>'
    else flags+='<path transform="translate('+x+' '+v+') rotate('+angle+')" d="M-7 0H7L0 14Z" fill="'+c+'"/>'
  }
  const path=n===1?'M-15 2Q131 45 278 2L320 -10':'M0 -14Q160 57.7 320 -14'
  return '<g opacity="'+(n===1?'1':'.55')+'"><path fill="none" stroke="'+gold+'" stroke-width="1.1" d="'+path+'"/>'+flags+'</g>'
 }
 let motes=''
 for(let i=0;i<31;i++)motes+='<circle fill="'+light+'" opacity="'+(.25+.14*(i%5))+'" r="'+(.44+.39*(i%3))+'" cx="'+(i*97%307)+'" cy="'+(28+i*47%61)+'"/>'
 let spires=''
 for(let j=0;j<9;j++){
  const x=j*41-10,y=63+(j*7+4*(a.colour??a.day%4))%17
  spires+='<g transform="translate('+x+' '+y+')"><path fill="#15252b" d="M-4 0L12 -13 31 0H27V28H0V0Z"/><path stroke="'+gold+'" opacity=".6" stroke-width=".9" fill="none" d="M-4 0L12 -13 31 0"/><path fill="'+light+'" d="M5 4h3v5H5zm12 0h3v5h-3z"/></g>'
 }
 return '<svg class="fair-art" viewBox="0 0 305 89" aria-hidden="true"><path fill="'+sky+'" d="M0 0H305V89H0Z"/><circle cx="'+x0+'" cy="43" r="21" fill="'+gold+'" opacity=".11"/><circle cx="'+x0+'" cy="43" r="14" fill="'+light+'"/><path fill="'+c2+'" opacity=".26" d="M0 48L40 66L85 49L120 71L148 56L183 63L229 46L260 61L305 46V89H0Z"/>'+motes+'<g transform="translate(126 44)"><path fill="#16272d" d="M0 48V12H7V3h5v9h7V-4h9v16h7V4h5v8h6v36Z"/><path fill="'+c1+'" d="M16 -3l8 -15 7 15H16zM4 5l5-10 6 10zm28 0 6-10 6 10z"/><path d="M23 4v6m-13 0v4m28-4v4" stroke="'+light+'" stroke-width="2.5"/></g>'+spires+string(0)+string(1)+'</svg>'
}
function ribbon(a,t,h,detail){
 const tag=detail?'div':'button', link=detail?'':' data-act="festivals:'+a.id+'"'
 const audience=a.guests?.length?label('guest',a.guests.length):a.attendance?label('visitor',a.attendance):a.day>t.festivals.today?'In '+label('day',a.day-t.festivals.today):a.season
 return '<'+tag+' class="fair-banner"'+link+'>'+banner(a)+'<span class="fair-stripe">'+h.icon(type[a.kind],16)+h.escape(a.status)+'<i>·</i>'+audience+'</span>'+
 (detail?'':'<strong>'+h.escape(a.name)+h.icon('ChevronRight',17)+'</strong>')+
 '<span class="fair-caption">'+h.escape(a.outcome||a.text)+'</span></'+tag+'>'
}
function picker(f,h){
 const c=festivalDate(f.today)
 const byDay=[...f.past,...f.upcoming,f.active].filter(Boolean)
 const cells=[]
 for(let i=0;i<12;i++){
  const d=f.today-c.day+1+i,a=byDay.find(a=>a.day===d)
  const tag=a?'button':'span'
  const tip=a?' data-act="festivals:'+a.id+'" data-tip="'+h.escape(a.name)+'" aria-label="'+h.escape(c.season+' '+(i+1)+', '+a.name)+'"':''
  cells.push('<'+tag+tip+' class="'+(d===f.today?'now':d<f.today?'gone':'')+'">'+(i+1)+(a?h.icon(type[a.kind],13):'<i></i>')+'</'+tag+'>')
 }
 return h.titleLine(c.season+' · Year '+c.year)+'<div class="fair-grid">'+cells.join('')+'</div>'
}
function detail(t,a,h){
 const {escape,titleLine,item,bLink,building,personLink,stat,locate}=h
 const active=t.festivals.active===a,finished=a.status==='Remembered'
 const person=id=>t.people.find(p=>p.id===id)
 const venue=building(a.quiet?'inn':a.venue)
 let html=ribbon(a,t,h,true)
 if(active&&lanternNight(t,a)&&(t.time*24+8)%24>=18)html+=item('vista:lanterns','Flame','Follow the lantern boats','From the stone bridge to the open water')
 if(active)html+=locate('building:'+venue.id,'Visit '+escape(venue.name))
 if(finished&&canRevisit(t,a.day+.54))html+=item('revisit:'+(a.day+.54),'Hourglass','Revisit the evening','Open a paused replay')
 if(a.outcome)html+='<p>'+escape(a.text)+'</p>'
 if(!a.resolved){
  html+=titleLine('Order of the day')+'<div class="fair-agenda"><p><b>08:00</b> The hosts dress the square.</p><p><b>16:00</b> Friends and neighbours gather.</p><p><b>18:00</b> Supper and the lighting of the lamps.</p><p><b>19:00</b> A sky of stars if a mage attends and the weather holds.</p></div>'
  if(lanternFestival(a)&&!a.quiet)html+='<p>If the river is open and the weather holds, families launch lantern boats at dusk. Each light carries a wish out to sea.</p>'
  const forecast=t.climate?.forecast?.find(d=>d.day===a.day)
  if(forecast)html+=stat('Forecast',forecast.weather+' · '+forecast.low+'–'+forecast.high+' °C')
  if(active)html+=stat('Conditions',a.quiet?'Sheltering at the inn':t.weather)+stat('Invitations',a.invited.length)
 }else{
  html+=titleLine('Around the table')+stat('Attendance',a.attendance)+stat('Town contribution',a.cost?a.cost+' gold · '+a.servings+' food':'No treasury cost')
  if(a.notes.length>1)html+='<div class="fair-notes">'+a.notes.filter(n=>n!==a.outcome).map(n=>'<p>'+escape(n)+'</p>').join('')+'</div>'
 }
 if(a.prize){
  const prize=a.prize
  html+=titleLine('The guild ribbon')+item('good:'+prize.good,'BadgeCheck',escape(prize.title),prize.grade+' · '+prize.quality+'/100 · Lot '+prize.lot)
  if(person(prize.makerId))html+=item('craftsman:'+prize.makerId,'Hammer',escape(prize.makerName),'See the maker’s craft record')
 }
 if(a.hosts.length){
  html+=titleLine(a.hosts.length>1?'Hosts':'Host')
  for(const [i,id] of a.hosts.entries()){
   const p=person(id)
   if(p)html+=personLink(p,active&&p.gatherActivity||p.job)
   else if(a.names?.[i])html+=stat(escape(a.names[i]),'Retired')
  }
 }
 const members=(a.guests?.length?a.guests:a.witnesses||[]).filter(id=>!a.hosts.includes(id)).map(person).filter(Boolean)
 if(members.length)html+=titleLine('Guests')+members.map(p=>personLink(p,active&&p.gatherActivity||p.job)).join('')
 if(a.guest)html+=item('neighbor:'+a.visit,'Castle',escape(a.guest),'Visiting delegation')
 if(a.creature)html+=item('beast:'+a.species,'PawPrint',escape(a.creature),'A tale from the gathering')
 if(a.origin&&t.events.some(e=>e.id===a.origin))html+=item('event:'+a.origin,'BookOpen','How it began')
 html+=bLink(venue)+item('festivals','Sun','All gatherings')
 return {title:escape(a.name),sub:fmt(a.day),html}
}
export function calendarPanel(t,id,h){
 const f=ensureCalendar(t),event=id&&[f.active,...f.past,...f.upcoming].find(a=>a?.id===+id)
 if(event)return detail(t,event,h)
 const {titleLine,item,stat,escape}=h
 const row=a=>item('festivals:'+a.id,type[a.kind],escape(a.name),fmt(a.day)+(a.show?' · A sky of stars':''))
 let html=ribbon(f.active||f.upcoming[0],t,h,false)
 html+=picker(f,h)+titleLine('Coming up')+f.upcoming.slice(f.active?0:1,5).map(row).join('')
 if(f.past.length){
  html+=titleLine('In living memory')+stat('Gatherings',f.total)+stat('Visiting delegations',f.visits)+stat('Friendships restored',f.renewed)+f.past.map(row).join('')
 }
 return {title:'Feasts &amp; festivals',sub:fmt(f.today),html}
}
