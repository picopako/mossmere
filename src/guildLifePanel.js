import {guildIds,guildClock,guildMember,guildRoster} from './guildLife.js'
import {canRevisit} from './memories.js'
import './guildLife.css'

const titles={
  ridge:['Observatory','Astronomers & bookbinders','Telescope','Astronomers bind tide tables and chart the sky. Cloudy nights slow the work.'],
  west:['Dyers’ hall','Dyers & weavers','Spool','The dyers make cloth for festivals, ships and private houses. Dirty river water slows the vats.'],
  east:['Counting house','Caravan merchants','Coins','The factors fit and seal goods for caravans and sea captains. Storms hold cargo at the quay.']
}
const ranks=['First charter','Furnished hall','Specialist workshop','Master workshop']
const grades=['','Handmade','Fine','Masterwork']
const key=id=>String(id).replace(/^guild-/,'')
const hours=g=>'08:00–'+g.close+':00'
const duty=(world,g,row)=>world?.room?.guildId===g.id?world.roomPeople?.activity(row.id)||row.activity:row.activity
const people=n=>n===1?'1 artisan':n+' artisans'
const here=(t,id)=>guildRoster(t,id).length
const progress=(v,goal)=>Math.min(100,Math.floor(v*100/goal))
const stamp=(t,at,h)=>{
  const c=h.calendar(t,at)
  return h.date(c)+' · '+String(c.hour).padStart(2,'0')+':'+String(c.minute).padStart(2,'0')
}
function dateAt(t,at,h){
  return h.date(h.calendar(t,at))
}
function meter(value,goal,label){
  return '<progress aria-label="'+label+'" max="'+goal+'" value="'+value+'"></progress>'
}
function society(t,id,helpers){
  const g=t.guilds?.[id]
  if(!g)return ''
  const n=here(t,id)
  const label=g.open?(n?people(n)+' working':'Quiet now'):'Under charter · '+progress(guildClock(t,id),g.opens)+'% built'
  return helpers.item('society:'+id,titles[id][2],helpers.escape(g.name),titles[id][0]+' · '+label)
}
export function guildLink(t,id,h){
  return society(t,key(id),h)
}
export function guildLinks(t,h){
  return guildIds.map(id=>society(t,id,h)).join('')
}
export function artisanLink(t,id,h){
  const found=guildMember(t,Number(id?.id??id))
  if(!found){
    const g=guildIds.map(k=>t.guilds?.[k]).find(g=>g?.patrons?.some(m=>m.id===Number(id?.id??id)))
    return g?h.item('society:'+g.id,titles[g.id][2],h.escape(g.name),'Independent maker · Guild bursary'):''
  }
  const {guild:g,member:m}=found
  return h.item('artisan:'+m.id,titles[g.id][2],h.escape(g.name),m.role+' · Skill '+m.skill+' · '+m.pieces+' orders')
}
export function guildHeading(t,id,{icon,escape}){
  const g=t.guilds[key(id)],open=guildIds.filter(k=>t.guilds[k].open),i=open.indexOf(g.id)
  const change=(dir,label)=>open.length>1?`<button data-act="hall:${open[(i+open.length+dir)%open.length]}" aria-label="${label} guild hall">${icon(dir<0?'ChevronLeft':'ChevronRight',17)}</button>`:''
  return `<button data-act="surface" class="outside" aria-label="Return to town">${icon('ArrowLeft',17)}Town</button>
    ${change(-1,'Previous')}
    <button data-act="guilds" class="choose-room" data-tip="Visit another guild">${icon(titles[g.id][2],19)}<span>${escape(g.name)}</span>${icon('ChevronDown',14)}</button>
    ${change(1,'Next')}`
}
export function guildVisitors(t,id,{icon,escape},world){
  const g=t.guilds[key(id)],roster=guildRoster(t,id)
  const rows=roster.slice(0,3).map(r=>{
    const member=g.members.find(m=>m.id===r.id)
    return `<button data-act="artisan:${r.id}"><span class="room-initial">${escape(member.name[0])}</span><span><b>${escape(member.name)}</b><small>${escape(duty(world,g,r))}</small></span>${icon('ChevronRight',14)}</button>`
  }).join('')
  const below=g.work?g.work.title+' · '+progress(g.work.progress,g.work.goal)+'%':g.history[0]?.title
  return `<button class="room-title" data-act="society:${g.id}">${icon('BookOpen',17)}<span>Guild ledger</span>${icon('ChevronRight',14)}<i>${people(roster.length)}</i></button>
    <div class="room-names">${rows||'<p>Work hours · '+hours(g)+'</p>'}</div>
    ${below?'<button class="floor-switch gl-order" data-act="society:'+g.id+'">'+icon(titles[g.id][2],14)+'<span>'+escape(below)+'</span></button>':''}`
}
function history(t,g,rows,h){
  return rows.map(r=>{
    const play=canRevisit(t,r.time)&&r.time<t.time?h.item('revisit:'+r.time+':guild-'+g.id,'Hourglass','Revisit this shift'):''
    return '<article class="d-note gl-note"><small>'+stamp(t,r.time,h)+'</small><b>'+h.escape(r.title)+'</b><p>'+h.escape(r.text)+'</p>'+play+'</article>'
  }).join('')
}
function worker(t,g,m,h,world){
  const {titleLine,item,stat,escape,personLink}=h
  const p=t.people.find(p=>p.id===m.id)
  const seat=g.present.find(row=>row.id===m.id)
  let html=personLink(p,escape(seat?duty(world,g,seat):p?.indoorActivity||p?.activity||'At home'))
  if(seat)html+=item('hall:'+g.id,'DoorOpen','Step inside',titles[g.id][0]+' · '+escape(duty(world,g,seat)))
  html+=item('society:'+g.id,titles[g.id][2],escape(g.name),ranks[g.rank])
  html+=titleLine('Craft record')+stat('Skill',m.skill+' / 99')+meter(m.skill,99,'Craft skill')
    +stat('Shifts worked',m.visits)+stat('Orders contributed to',m.pieces)+stat('Marks earned',m.stipend)
  if(m.mark)html+=stat('Personal mark',escape(m.mark))
  if(m.pupils)html+=stat('Lessons taught',m.pupils)
  if(m.tutor){
    html+=titleLine('Apprenticeship')
    html+=g.members.some(a=>a.id===m.tutorId)?item('artisan:'+m.tutorId,'BookHeart',escape(m.tutor),'Mentor'):stat('Former mentor',escape(m.tutor))
    html+=stat('Lessons taken',m.lessons)+stat('Disagreements',m.clashes)+stat('Working relationship',m.trust>=6?'Trusted partners':m.trust<0?'Strained':'Getting acquainted')
    if(m.trust>=6)html+='<p>The pair work faster when they share a shift.</p>'
  }
  for(const a of g.members.filter(a=>a.tutorId===m.id))html+=item('artisan:'+a.id,'BookHeart',escape(a.name),a.role==='Apprentice'?'Apprentice':'Former apprentice')
  const recent=g.history.filter(r=>r.people.includes(m.id)).slice(0,5)
  if(recent.length)html+=titleLine('At the guild')+history(t,g,recent,h)
  else if(m.last)html+=titleLine('Last entry')+'<p>'+escape(m.last)+'</p>'
  return {title:escape(m.name),sub:m.role+' · Joined '+dateAt(t,m.since,h),html}
}
function ledger(t,g,h,world){
  const {item,escape,titleLine,icon,stat}=h
  const [place,kind,symbol,detail]=titles[g.id]
  let html=''
  if(!g.open){
    const value=progress(guildClock(t,g.id),g.opens)
    html='<article class="d-note"><small>'+place+' · '+value+'% built</small><b>Waiting for the charter</b><p>'+detail+'</p>'+meter(value,100,'Hall construction')+'</article>'
    html+='<p>More trade and homes bring the builders to this district sooner. The guild will open once the hall has a roof.</p>'
    html+=item('previewHall:'+g.id,'DoorOpen','Visit the finished hall','Year 3 · Independent replay')+item('quarter:'+g.id,'LandPlot','View the district')+item('timelapse:town','Hourglass','Watch the town grow')
    return {title:escape(g.name),sub:kind,html}
  }
  const active=g.present.length
  html='<button class="primary" data-act="hall:'+g.id+'">'+icon('DoorOpen',17)+'Enter the '+place.toLowerCase()+(active?' · '+active+' here':'')+'</button>'
  const w=g.work
  if(w){
    const overdue=t.time>w.deadline
    html+='<article class="d-note gl-order-card"><small>'+icon(symbol,14)+' '+(w.held?escape(w.held):'Commission '+w.number)+' · '+progress(w.progress,w.goal)+'%</small>'+
      '<b>'+escape(w.title)+'</b><p>'+escape(w.patron.name)+' offered '+w.price+' marks. '+escape(w.inspiration)+'</p>'+
      meter(w.progress,w.goal,'Commission progress')+'<small>'+(overdue?'Overdue since ':'Due ')+stamp(t,w.deadline,h)+'</small></article>'
  }
  html+=titleLine('The company · '+hours(g))
  const activeIds=g.present.map(r=>r.id)
  for(const m of [...g.members].sort((a,b)=>Number(activeIds.includes(b.id))-Number(activeIds.includes(a.id)))){
    const row=g.present.find(r=>r.id===m.id)
    html+=item('artisan:'+m.id,row?'Hammer':'UsersRound',escape(m.name),m.role+' · '+(row?escape(duty(world,g,row)):'Skill '+m.skill))
  }
  const a=g.account
  html+=titleLine('Private guild account')+'<p>Each company saves and spends its own marks. The town treasury keeps separate books.</p>'
  html+=stat('Founding purse',a.capital)+stat('Fees received','+'+a.received)
    +stat('Materials','−'+a.supplies)+stat('Artisan stipends','−'+a.stipends)
    +stat('Studio grants','−'+a.grants)+stat('Hall improvements','−'+a.fittings)+stat('Balance',a.balance+' marks')
    +stat('Completed orders',g.completed)+stat('Late shipments',g.late)+stat('New journeymen',g.graduated)
  if(g.rank<3){
    html+=stat('Next improvement',[2,6,13][g.rank]+' orders · '+[12,33,66][g.rank]+' marks')
    html+='<p>Fittings must leave eight marks for the next order.</p>'
  }
  html+='<p>'+detail+'</p>'
  if(g.patrons?.length){
    html+=titleLine('Independent makers')+'<p>The guild pays experienced journeymen to open studios at home. Some return with commissions of their own.</p>'
    for(const patron of g.patrons){
      const p=t.people.find(p=>p.id===patron.id)
      html+=p?h.personLink(p,escape(patron.site)+' · '+escape(patron.mark)):stat(escape(patron.name),'Retired')
    }
  }
  if(g.exhibits.length){
    html+=titleLine('Finished work')
    for(const piece of g.exhibits){
      const date=dateAt(t,piece.delivered,h)
      const creator=g.members.some(m=>m.id===piece.creatorId)?'<button data-act="artisan:'+piece.creatorId+'">'+escape(piece.creator)+'</button>':escape(piece.creator)
      html+='<article class="d-note gl-piece"><small>'+date+' · '+grades[piece.grade]+'</small><b>'+escape(piece.title)+'</b><p>'+creator+' · '+escape(piece.patron)+' · '+piece.price+' marks'+(piece.late?' · Late':'')+'</p></article>'
    }
  }
  html+=titleLine('Guild journal')+history(t,g,g.history.slice(0,9),h)
  html+=item('quarter:'+g.id,'LandPlot','District trades')+item('guilds','BookOpen','All guilds')
  return {title:escape(g.name),sub:kind+' · '+ranks[g.rank],html}
}
export function guildPanel(t,id,h,view,world){
  if(view==='artisan'){
    const a=guildMember(t,Number(id))
    if(a)return worker(t,a.guild,a.member,h,world)
  }
  const g=t.guilds?.[key(id)]
  if(view==='society'&&g)return ledger(t,g,h,world)
  const count=guildIds.filter(k=>t.guilds?.[k]?.open).length
  const html='<p>Artisans take commissions from sea captains and neighbouring towns. Apprentices learn from each other, earn their marks and inherit the benches of old masters.</p>'+guildLinks(t,h)+h.item('quarters','LandPlot','Visit the districts')
  return {title:'The guild halls',sub:count+' of 3 halls open',html}
}
