import './rooms.css'
import {roomEvolution} from './insideEra.js'
import {roomDuties} from './roomRoutes.js'
import {canRevisit} from './memories.js'

export const places=t=>t.buildings.filter(b=>b.id!=='ruins')
const seats=(t,roomId)=>t.indoors.present[roomId]||[]
const peopleCount=n=>n===0?'Quiet':n===1?'1 person':n+' people'
const isHome=b=>b.type==='cottage'||b.id==='cottages'
const doorway={wizard:'WandSparkles',inn:'Beer',smithy:'Anvil',market:'Store',chapel:'Church',mill:'Wind',castle:'Castle',farm:'Wheat'}
// An unopened room has no scene graph. Resolve its duties from the same
// attendance and improvements as the miniature without building the room.
function duties(t,id,world,era=roomEvolution(t,id)){
  const visitors=seats(t,id).filter(s=>!s.upstairs)
  const tasks=roomDuties({id,era},visitors,t)
  const live=world?.room?.id===id&&world.roomPeople?.tick===t.tick?world.roomPeople:null
  return row=>live?.activity(row.id)||tasks.get(row)?.activity||row.activity
}
export function roomHeading(t,id,h,loft=false){
  const {icon,escape}=h
  const b=t.buildings.find(o=>o.id===id)
  return `<button data-act="surface" class="outside" aria-label="Return to town">${icon('ArrowLeft',17)}Town</button>
  <button data-act="adjacent:prev" aria-label="Previous building">${icon('ChevronLeft',17)}</button>
  <button data-act="rooms" class="choose-room" data-tip="Visit another building">${icon(doorway[b.id]||'House',19)}<span>${loft?'Loft · ':''}${escape(b.name)}</span>${icon('ChevronDown',14)}</button>
  <button data-act="adjacent:next" aria-label="Next building">${icon('ChevronRight',17)}</button>`
}
export function roomLife(t,id,h,room,world){
  const {icon,escape}=h
  const {loft=false,loftIndex=0,pages=1,pageSize=10}=room
  const b=t.buildings.find(b=>b.id===id)
  const inRoom=seats(t,id).filter(row=>!!row.upstairs===loft)
  const other=seats(t,id).length-inRoom.length
  const next=loft&&pages>1?`<button class="floor-switch" data-act="beds:${(loftIndex+1)%pages}">${icon('ArrowRight',15)}Next dormer<i>${loftIndex+1} of ${pages}</i></button>`:''
  const stairs=isHome(b)?`<button class="floor-switch" data-act="${loft?'enter':'loft'}:${id}">${icon(loft?'ArrowDownToLine':'ArrowUpToLine',15)}${loft?'Downstairs':'Sleeping loft'}<i>${peopleCount(other)}</i></button>`:''
  const last=t.indoors.history.find(e=>e.buildingId===id)
  const activity=duties(t,id,world,room.era)
  const residents=inRoom.slice(loftIndex*pageSize,loftIndex*pageSize+3).map(r=>{
    const p=t.people.find(p=>p.id===r.id)
    if(!p)return ''
    return `<button data-act="person:${p.id}"><span class="room-initial">${escape(p.name[0])}</span><span><b>${escape(p.name)}</b><small>${escape(activity(r))}</small></span>${icon('ChevronRight',14)}</button>`
  }).join('')
  return `<button class="room-title" data-act="room:${id}">${icon('BookOpen',17)}<span>Room journal</span>${icon('ChevronRight',14)}<i>${peopleCount(inRoom.length)}</i></button><div class="room-names">${residents||'<p>'+escape(loft?'The loft is quiet for now.':last?.title||'The room is quiet for now.')+'</p>'}</div>${next}${stairs}`
}
export function roomPanel(t,id,h,view,current,world){
  const {item,stat,escape,personLink,titleLine,icon,calendar,date,building}=h
  const b=building(id)
  const all=places(t),visitors=seats(t,id)
  const person=n=>t.people.find(p=>p.id===n)
  if(view==='rooms'||!b){
    const row=b=>{
      const n=seats(t,b.id),guest=person(n[0]?.id)
      const note=b.id===current?'Visiting now':guest?escape(guest.name)+' · '+escape(duties(t,b.id,world)(n[0])):'No one inside'
      return `<button class="room-row" data-act="enter:${b.id}">${icon(doorway[b.id]||'House',20)}<span>${escape(b.name)}<small>${note}</small></span>${n.length?'<i>'+n.length+'</i>':''}${icon('ChevronRight',14)}</button>`
    }
    const total=all.reduce((sum,b)=>sum+seats(t,b.id).length,0)
    const html=item('enterSanctum','Music','Choir of Tides','Hear the songs of the migrating city')+item('guilds','Spool','The district guilds','Visit three working halls')+
      item('vault','Gem','The Tide Vault','Treasures brought back from the Sunless Sea')+
      titleLine('Workshops & public rooms')+all.filter(b=>!isHome(b)).map(row).join('')+
      titleLine('Homes')+all.filter(isHome).map(row).join('')
    return {title:'Through the doors',sub:all.length+' buildings · '+total+' people inside',html}
  }
  const d=t.indoors.rooms[id],family=t.people.filter(p=>p.homeId===id)
  let html=current===id?'':item('enter:'+id,'DoorOpen','Step inside',peopleCount(visitors.length))
  const era=roomEvolution(t,id)
  const activity=duties(t,id,world,era)
  html+='<article class="d-note"><small>'+escape(era.record)+'</small><b>'+escape(era.name)+'</b><p>'+escape(era.detail)+'</p></article>'
  html+=titleLine('Here now')+(visitors.map(row=>personLink(person(row.id),escape(activity(row)))).join('')||'<p>There’s no one here at the moment.</p>')
  if(isHome(b)){
    html+=item('loft:'+id,'ArrowUpToLine','Sleeping loft',peopleCount(visitors.filter(p=>p.upstairs).length))
    html+=titleLine('Household')+stat('Favourite meal',escape(d.speciality))+stat('In the pantry',d.pantry+' portions')+stat('Firewood',d.hearth+' logs')+stat('Suppers shared',d.meals)
    html+=family.filter(p=>p.insideId!==id).map(p=>personLink(p,'Away · '+escape(p.indoorActivity||p.activity))).join('')
  }else{
    html+=h.workshopSummary(t,b,h)
    if(d.lessons)html+=stat('Lessons taught',d.lessons)
    if(d.stories)html+=stat('Stories told',d.stories)
  }
  if(d.friendships||d.disputes)html+=stat('Friendships · disagreements',d.friendships+' · '+d.disputes)
  html+=titleLine('Recent moments')
  const history=t.indoors.history.filter(e=>e.buildingId===id)
  html+=history.slice(0,9).map(e=>roomMemory(t,e,h)).join('')||'<p>No moments recorded yet. The journal fills as people meet here.</p>'
  html+=item('building:'+id,doorway[id]||'House','Building details')+item('rooms','DoorOpen','Visit another room')
  return {title:escape(b.name),sub:'Room journal · '+peopleCount(visitors.length),html}
}
export function roomMemory(t,e,h){
  const c=h.calendar(t,e.time),b=h.building(e.buildingId)
  const hour=String(c.hour).padStart(2,'0')+':'+String(c.minute).padStart(2,'0')
  const replay=canRevisit(t,e.time)?`<button class="memory-step" data-act="revisit:${e.time}:${e.buildingId}">${h.icon('Hourglass',14)}Revisit ${h.escape(b.name)} ${h.icon('ChevronRight',14)}</button>`:''
  const patient=e.heroId?h.item('adventurer:'+e.heroId,'Heart','Visit the patient','Recovered '+e.healing+' health'):''
  return `<article class="d-note"><small>${h.date(c)} · ${hour}</small><b>${h.escape(e.title)}</b><p>${h.escape(e.text)}</p>${patient}${replay}</article>`
}
