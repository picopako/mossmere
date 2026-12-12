import {ensureSoundings,seaPlan,ferryPosition,ferryPath,stageNames,islands,targets,patron,pilgrimage,promises} from './soundings.js'
import './soundings.css'

const icons={palace:'Crown',bell:'Tower',bloom:'Flower2',gaze:'Eye',whale:'Feather',choir:'Music'}
const status=(d,id)=>stageNames[d.sites[id].stage]
const upper=s=>s[0].toUpperCase()+s.slice(1)
const count=(n,s)=>n+' '+s+(n===1?'':'s')
const crewOn=v=>v?[0,v.leader,v.mate]:[]
const x=q=>50+q.x*1.855
const y=q=>43+q.z*3.18
const coords=q=>x(q).toFixed(2)+','+y(q).toFixed(2)

// The chart and the 3D boat share the same rounded channels and dock positions.
function chart(t,plan,d,h,shown){
 const ferry=ferryPosition(t),{icon,escape}=h
 const contours=[],paths=[],markers=[]
 for(const q of plan.sites){
   const label=escape(q.name+' · '+status(d,q.id)),seen=d.sites[q.id].stage
   const wake=q.id===d.voyage?.id
   const corner=i=>{
     const a=i*Math.PI/12
     const r=q.r*(.92+.087*Math.cos(a*3+q.x)+.118*Math.sin(a*5+q.z))
     return coords({x:q.x+r*Math.cos(a),z:q.z+r*Math.sin(a)})
   }
   contours.push('<polygon class="'+(seen?'visited':'')+'" points="'+Array.from({length:24},(_,i)=>corner(i)).join(' ')+'"/>')
   if(wake||shown===q.id||seen)paths.push('<polyline class="'+(wake?'outbound':shown===q.id?'chosen':'')+'" points="'+ferryPath(q).map(coords).join(' ')+'"/>')
   markers.push(`<button class="sea-stop ${seen===4?'lit':seen?'seen':''} ${shown===q.id?'here':''}" style="left:${x(q)}%;top:${y(q)}%" aria-label="${label}" data-tip="${label}" data-act="isle:${q.id}">${icon(icons[q.id],16)}</button>`)
 }
 const title=escape(d.ship)
 return `<div class="sea-chart" role="group" aria-label="Islands of the Sunless Sea">
  <svg viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="none">${contours.join('')}${paths.join('')}<path d="M42 100L46 92H54L58 100Z"/></svg>
  ${markers.join('')}
  <button style="left:50%;top:${y(plan.dock)}%" class="sea-stop port" data-act="ferry" aria-label="${title}" data-tip="${title}">${icon('Ship',17)}</button>
  <i class="sea-boat" aria-hidden="true" style="left:${x(ferry)}%;top:${y(ferry)}%"></i>
 </div>`
}
function account(d,crew){
 const ties=Object.entries(crew.bonds).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))
 if(!ties.length)return ''
 const [id,n]=ties[0],name=d.crew[id].name.split(' ')[0]
 return n>=5?'Trusts '+name:n<0?'Rival of '+name:'Learning from '+name
}
export function voyageStatus(t){
 const d=t.soundings,v=d?.voyage
 if(!v)return d?.sailings?'At the quay':t.depths?.relics?.length?'Preparing to cast off':'Waiting for the first relic'
 const q=seaPlan(t.seed).sites.find(s=>s.id===v.id)
 if(t.tick<v.land)return 'Bound for '+q.name.replace(/^The /,'the ')
 if(t.tick<v.sail)return 'Moored at '+q.name.replace(/^The /,'the ')
 return 'Returning to the quay'
}
export function soundingsPanel(t,id,h,view){
 const {item,icon,stat,escape,titleLine,calendar,date,locate}=h
 const d=ensureSoundings(t),plan=seaPlan(t.seed),v=d.voyage
 const isle=k=>plan.sites.find(s=>s.id===k)
 const current=isle(v?.id),site=view==='isle'&&isle(id)
 const stamp=time=>date(calendar(t,time))
 const summary=voyageStatus(t),p=pilgrimage(t)
 const celebration=p?item('isle:'+p.id,'Sparkles',escape(p.title),escape(isle(p.id).name)+' · '+p.visitors+' pilgrims'):''

 const list=q=>item('isle:'+q.id,icons[q.id],escape(q.name),status(d,q.id)+(q===current?' · Current voyage':''))
 const log=rows=>rows.map(e=>`<article class="d-note">
     <small>${stamp(e.time)}${site?'':' · '+escape(isle(e.site).name)}</small>
     <b>${escape(e.title)}</b><p>${escape(e.text)}</p>
   </article>`).join('')
 const tabs='<div class="d-tabs">'+[['soundings','Chart'],['ferry','Crew'],['soundings:log','Logbook']].map(([key,text])=>`<button class="${key===(id?view+':'+id:view)?'chosen':''}" data-act="${key}">${text}</button>`).join('')+'</div>'
 const returnLink=item('descend','ArrowUpToLine','Back to the ruins','Climb the ferry stair')
 const trail=item('soundings','Map','Chart of the sea')
 const vessel=item('ferry','Ship',escape(d.ship),escape(summary))
 const logbook=item('soundings:log','BookOpen','The ship’s log')
 let title='The Sunless Sea',sub=d.awakened+' / '+plan.sites.length+' islands awakened',html=tabs
 const hand=id?.match(/^hand-([0-4])$/)
 if(view==='soundings'&&hand){
   const c=d.crew[+hand[1]],special=isle(c.specialty)
   const crewLink=(s,note)=>item('soundings:hand-'+s.id,'UsersRound',escape(s.name),escape(note))
   title=escape(c.name)
   sub=escape(c.job)+' · '+(crewOn(v).includes(c.id)?'On duty':'On shore')
   html+='<p>'+escape(promises[c.specialty][0])+'</p>'+list(special)
   if(c.honoured){
     html+='<div class="d-relic">'+icon('Star',21)+'<div><b>A promise kept</b><p>'+escape(c.honoured.story)+'</p><em>'+stamp(c.honoured.time)+'</em></div></div>'
     html+=crewLink(d.crew[c.honoured.other],'Shared in the homecoming')
   }
   html+=stat('Landings',c.dives)+stat('Finds',c.finds)+stat('Rescues',c.rescues)
   if(c.id===0)html+=stat('Pilgrims carried',d.pilgrims)
   const bonds=Object.entries(c.bonds)
   if(bonds.length){
     html+=titleLine('Crew bonds')
     for(const [i,n] of bonds)html+=crewLink(d.crew[i],(n>=5?'Trusted partner':n<0?'Rival':'Shipmate')+' · Trust '+n)
   }
   if(c.journal.length)html+=titleLine('Recent voyages')+log(c.journal)
   html+=vessel+trail
 }else if(view==='ferry'){
   title=escape(d.ship)
   sub=escape(summary)
   html+=locate('ferry','Follow the ferry')
   if(v){
     html+=titleLine('Voyage '+v.n)+list(current)
     html+=stat('Departure',stamp(v.start/12))+stat(t.tick<v.land?'Expected landfall':'Landed',stamp(v.land/12))+stat('Due home',stamp(v.end/12))
     if(v.cargo)html+=stat('In the hold',escape(upper(v.cargo)))
     const mentor=t.depths.heroes.find(p=>p.id===v.mentor)
     if(mentor)html+=item('adventurer:'+mentor.id,'Sword',escape(mentor.name),'Guild chart supplied for this crossing')
   }else{
     html+='<p>'+(d.sailings?'The crew is mending its nets before the next tide.':t.depths.relics.length?'The guild has brought home its first relic. The crew is making ready for the crossing.':'The first relic returned to the guild will release the ferry from the quay.')+'</p>'
     if(d.lastCargo)html+=stat('Last cargo',escape(upper(d.lastCargo)))
   }
   html+=titleLine('The watch')
   const duty=crewOn(v)
   for(const c of [...d.crew].sort((a,b)=>Number(duty.includes(b.id))-Number(duty.includes(a.id)))){
     const note=account(d,c)
     const details=[c.job,duty.includes(c.id)?'On duty':'On shore',note||count(c.dives,'landing')].join(' · ')
     html+=item('soundings:hand-'+c.id,c.honoured?'Star':'UsersRound',escape(c.name),escape(details))
   }
   html+=trail+logbook
 }else if(site){
   const s=d.sites[id],story=islands[id]
   title=escape(site.name);sub=stageNames[s.stage]+' · '+count(s.visits,'landing')
   html+=locate('isle:'+id,'View the island')+'<p>'+escape(story.shore)+'</p>'
   if(p?.id===id)html+=`<div class="d-relic">${icon('Sparkles',20)}<div><b>${escape(p.title)}</b><p>${p.visitors} pilgrims are keeping a seven-day vigil here.</p><em>Until ${stamp(p.end)}</em></div></div>`
   if(s.stage<4){
     const note=s.stage===0?'Mark the landing.':s.stage===1?'Recover '+story.find+'.':s.stage===2?'Restore '+story.repair+'.':'Awaken the island.'
     const goal=targets[s.stage]
     html+=stat('Next',escape(note))+stat('Survey work',Math.min(s.work,goal)+' / '+goal)+'<progress value="'+Math.min(s.work,goal)+'" max="'+goal+'"></progress>'
     if(s.stage===3){
       const needed=t.depths.chambers.find(c=>c.id===patron(id))
       if(needed&&!needed.recovered)html+=item('chamber:'+needed.id,'LockKeyhole',escape(needed.name),'Awaiting the guild’s relic chart')
       if(d.restored<3)html+='<p>Three islands must be restored before a keeper can wake the first one.</p>'
     }
   }else{
     html+='<div class="d-relic">'+icon(icons[id],22)+'<div><b>'+escape(story.wonder)+'</b><p>'+escape(upper(story.omen))+'.</p><em>Awakened '+stamp(s.dates[3])+'</em></div></div>'
     const keeper=t.depths.heroes.find(p=>p.id===s.patron)
     if(keeper)html+=item('adventurer:'+keeper.id,'Sword',escape(keeper.name),'Keeper of the relic chart')
   }
   if(s.treasure){
     html+=titleLine('Recovered here')+item('soundings:hand-'+s.treasure.who,'UsersRound',escape(upper(s.treasure.name)),'Recovered by '+escape(d.crew[s.treasure.who].name))
     if(s.treasure.deliveredAt!=null)html+=item('treasure:'+id,'Gem','Inspect in the Tide Vault','Delivered '+stamp(s.treasure.deliveredAt))
     else html+=item('ferry','Ship','Aboard '+escape(d.ship),'Bound for the Tide Vault')
   }
   if(s.cargo.length)html+='<p>In the ship’s cabinet · '+escape(s.cargo.join(', '))+'</p>'
   if(s.log.length)html+=titleLine('From the log')+log(s.log)
   html+=chart(t,plan,d,h,id)+trail
 }else if(view==='soundings'&&id==='log'){
   title='The ship’s log';sub=count(d.returned,'crossing')+' complete'
   html+=stat('Unique finds',d.finds)+stat('Rescues',d.rescues)+stat('Islands restored',d.restored+' / '+plan.sites.length)
   if(d.processions)html+=stat('Pilgrimages',d.processions)+stat('Pilgrims brought ashore',d.pilgrims)+celebration
   html+=d.history.length?log(d.history):'<p>The first landing will open the log.</p>'
   html+=vessel+trail
 }else{
   html+=chart(t,plan,d,h)+vessel
   html+=`<div class="sea-ledger"><span>${count(d.returned,'voyage')}</span><span>${count(d.finds,'find')}</span><span>${count(d.rescues,'rescue')}</span></div>`
   html+=celebration
   html+=d.history.length?log(d.history.slice(0,1)):'<p>The river below the stair opens onto a sea. After the first relic returns to the guild, divers set out from the quay to chart its islands.</p>'
   html+=item('vault','Gem','The Tide Vault','See treasures brought back to town')
   html+=item('timelapse:sea','Hourglass','Watch the islands awaken','Follow three years of voyages')
   html+=titleLine('Island landings')+plan.sites.map(list).join('')
   html+=logbook
 }
 return {title,sub,html:html+returnLink}
}
