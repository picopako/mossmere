import './depths.css'
import {cavernGraph,passageName} from './cavernGraph.js'

const floor={gate:'Flame',font:'Droplets',archive:'BookOpen',orrery:'Orbit',vault:'Coins',garden:'Sprout',heart:'Gem'}
const restored=[
  'Cartographers keep the lantern lit beneath a vermilion awning. Crews trade notes over the maps.',
  'Oak struts carry a bronze winding wheel. The crews can haul supplies from the lower gallery.',
  'A quartz beacon shines between two new pillars at the crossing.',
  'The surveyors sort the best violet stones on a sheltered cutting table.',
  'A winch raises drinking water for the pilgrims who shelter here.',
  'The cutters have set a cluster of blue crystals under the chapel arch.',
  'A clerk keeps the ferry ledger under canvas, safely above the tide.',
  'The cistern wheel hums as its keepers draw up fresh water.'
]
export const roomIcon=c=>c.occupants.length?'Footprints':c.unlocked?floor[c.id]:'LockKeyhole'
export const expeditions=t=>[...t.heroes,...t.depths.locals]
const status=c=>c.occupants.length?'Expedition here':c.explored?'Surveyed':!c.unlocked?'Sealed':c.visits?'In progress':'Open'
const count=(n,label)=>n+' '+label+(n===1?'':'s')
const stationState=v=>v?.rebuiltAt!=null?'Restored':v?'Camp lit':'Uncharted'
function floorplan(t,h,selected){
  const {icon,escape}=h,{depths:d}=t,plan=cavernGraph(t.seed)
  const coords=k=>{
    const [x,,z]=plan.points[k]
    return [50+x*1.812,50+z*2.981]
  }
  const lines=[],nodes=[],routes=[]
  for(const p of expeditions(t)){
    const path=plan.routes[p.fromChamberId+'-'+p.chamberId]
    if(!path)continue
    routes.push('<polyline points="'+path.map(id=>coords(id).join(',')).join(' ')+'"/>')
  }
  const known=k=>plan.junctions[k]?d.trails?.[k]:d.chambers.find(c=>c.id===k)?.explored
  for(const {a,b} of plan.links){
    const [x,y]=coords(a),[u,v]=coords(b)
    lines.push(`<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" class="${known(a)&&known(b)?'open':''}"/>`)
  }
  for(const {id,name} of Object.values(plan.stations)){
    const [x,y]=coords(id),visited=d.trails?.[id]
    const label=escape(name+' · '+stationState(visited))
    nodes.push(`<button class="d-junction ${visited?'seen':''} ${visited?.rebuiltAt!=null?'built':''} ${selected===id?'selected':''}" style="left:${x}%;top:${y}%" data-act="junction:${id}" aria-label="${label}" data-tip="${label}"></button>`)
  }
  for(const c of d.chambers){
    const [x,y]=coords(c.id)
    const label=escape(c.name+' · '+status(c))
    nodes.push(`<button class="d-node ${c.explored?'done':''} ${c.occupants.length?'active':''} ${selected===c.id?'selected':''} ${c.unlocked?'':'sealed'}" style="left:${x}%;top:${y}%" data-act="chamber:${c.id}" aria-label="${label}" data-tip="${label}">${icon(roomIcon(c),17)}</button>`)
  }
  return `<div class="d-chart" role="group" aria-label="Passages between chambers"><svg preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true">${lines.join('')}${routes.join('')}</svg>${nodes.join('')}</div>`
}
export function depthPanel(t,id,h,view,world){
  const d=t.depths,{item,stat,icon,escape,titleLine,personLink,locate,calendar,date}=h
  const parties=expeditions(t)
  const chamber=k=>d.chambers.find(q=>q.id===k)
  const resident=k=>t.people.find(p=>p.id===k)
  const hero=k=>d.heroes.find(p=>p.id===+k)
  const heroLink=(p,note)=>p?item('adventurer:'+p.id,'Sword',escape(p.name),note||p.job+' · Level '+p.level+' · '+p.health+'% health'):''
  const company=p=>item('party:'+p.id,'Swords',escape(p.name),p.chamberId?chamber(p.chamberId).name:p.status)
  const roomLink=c=>item('chamber:'+c.id,roomIcon(c),c.name,status(c)+' · Danger '+c.danger+' / 5')
  const plan=cavernGraph(t.seed),posts=Object.values(plan.stations)
  const postLink=({id,name},note)=>item('junction:'+id,'TentTree',escape(name),[note,stationState(d.trails?.[id])].filter(Boolean).join(' · '))
  const passages=id=>plan.links.filter(e=>e.a===id||e.b===id).map(({a,b,kind})=>{
    const k=a===id?b:a,post=plan.stations[k]
    if(post)return postLink(post,passageName(kind))
    const c=chamber(k)
    return item('chamber:'+k,roomIcon(c),c.name,passageName(kind)+' · '+status(c))
  }).join('')
  const records=arr=>arr.slice(0,8).map(e=>`<article class="d-note"><small>${date(calendar(t,e.time))}</small><b>${escape(e.title)}</b><p>${escape(e.text)}</p></article>`).join('')
  const relic=r=>`<div class="d-relic">${icon('Gem',21)}<div><b>${escape(r.name)}</b><p>${escape(r.description)}</p><em>${escape(r.effect)}</em></div></div>`
  const follow=p=>locate('expedition:'+p.id,'Follow the expedition')
  const tabs=`<div class="d-tabs">${[['depths','Chambers'],['guild','Guild'],['relics','Relics'],['delveLog','Journal']].map(([k,s])=>`<button data-act="${k}" class="${k===view?'chosen':''}">${s}</button>`).join('')}</div>`
  const back=item('depths','Map','Map of the ruins')
  const missing={title:'The party has left',sub:'Guild records',html:tabs+item('guild','Swords','All adventurers')}
  let title='The ruins below',sub=d.chambers.filter(c=>c.explored).length+' / 7 chambers surveyed',html='',heroModel=null
  if(view==='depths'){
    html=tabs+floorplan(t,h)
    const n=posts.filter(v=>d.trails?.[v.id]?.rebuiltAt!=null).length
    html+='<div class="d-legend"><span>Chamber</span><span>Junction</span><span>'+n+' / '+posts.length+' restored</span></div>'
    if(!world.below||world.atSea)html+='<button class="primary" data-act="descend">'+icon('ArrowDownToLine',16)+'Enter the ruins</button>'
    const active=parties.filter(p=>p.chamberId)
    if(active.length)html+=titleLine('Below ground')+active.map(company).join('')
    else html+='<p>All lanterns are out. Visitors at the inn and scholars in town will return to survey the chambers.</p>'
    html+=item('dive','Ship','Ferry to the Sunless Sea','Board at the water stair · U')+item('vault','Gem','The Tide Vault','Treasures returned by the crew')
    html+=item('timelapse:depths','Hourglass','Watch the ruins change','Three years of surveys and repairs')
    html+=titleLine('Seven chambers')+d.chambers.map(roomLink).join('')
    html+=titleLine('Trail camps')+posts.map(q=>postLink(q)).join('')
  }else if(view==='junction'){
    const post=plan.stations[id]
    if(!post)return missing
    const trail=d.trails?.[id],visits=trail?.visits||0
    title=post.name;sub=stationState(trail)+' · '+count(visits,'crossing')
    const story=visits>=4?restored[post.style]:visits?'Surveyors left tools and a lit lantern here. On the fourth crossing they will restore the station.':'The path skirts an empty landing. The first expedition through will leave a lantern for the next party.'
    html+='<p>'+story+'</p>'+locate('junction:'+id,'View junction')
    if(trail){
      html+=stat('First crossed',date(calendar(t,trail.first)))+stat('Surveyors',escape(trail.discoveredBy))
      if(trail.rebuiltAt!=null)html+=stat('Restored',date(calendar(t,trail.rebuiltAt)))
      html+=stat('Last party',escape(trail.lastBy))
    }
    if(visits<4)html+=stat('Crossings',visits+' / 4')+'<progress value="'+visits+'" max="4"></progress>'
    html+=titleLine('Connecting passages')+floorplan(t,h,id)+passages(id)+back
  }else if(view==='delveLog'){
    title='Expedition journal';sub=count(d.visits,'visit')+' · '+count(d.failures,'mishap')
    const entries=d.history.slice()
    for(const post of posts){
      const trail=d.trails?.[post.id]
      if(!trail)continue
      entries.push({time:trail.first,title:'A lantern at '+post.name,text:trail.discoveredBy+' marked the crossing for the next company.'})
      if(trail.rebuiltAt!=null)entries.push({time:trail.rebuiltAt,title:post.name+' restored',text:restored[post.style]})
    }
    html=tabs+records(entries.sort((a,b)=>b.time-a.time))
  }else if(view==='guild'){
    title='Adventurers’ guild';sub=count(d.heroes.length,'adventurer')+' on the rolls'
    html=tabs
    if(parties.length)html+=titleLine('In the valley')+parties.map(company).join('')
    const list=[...d.heroes].sort((a,b)=>b.level-a.level||b.xp-a.xp)
    html+=titleLine('Guild members')+list.map(p=>heroLink(p,p.job+' · Level '+p.level+' · '+escape(p.company))).join('')
  }else if(view==='relics'){
    title='The reliquary';sub=d.relics.length+' / 7 relics recovered'
    html=tabs
    for(const c of [...d.chambers].sort((a,b)=>Number(b.recovered)-Number(a.recovered))){
      const r=d.relics.find(r=>r.chamberId===c.id)
      if(r)html+=relic(r)
      html+=item('chamber:'+c.id,r?'BadgeCheck':'Gem',r?c.name:c.treasure,r?'Recovered · '+date(calendar(t,r.recoveredAt)):c.name+' · '+status(c))
    }
  }else if(view==='chamber'){
    const c=chamber(id)
    if(!c)return missing
    const r=d.relics.find(r=>r.chamberId===id)
    title=c.name;sub=status(c)+' · '+count(c.visits,'visit')
    html='<div class="d-danger">'+icon('ShieldAlert',16)+escape(c.hazard)+'<span aria-label="Danger '+c.danger+' of 5">'+'◆'.repeat(c.danger)+'<i>'+'◆'.repeat(5-c.danger)+'</i></span></div>'
    html+='<p>'+escape(c.description)+'</p>'
    if(!c.unlocked)html+='<div class="d-require">'+icon('LockKeyhole',15)+escape(c.requirement)+'</div>'
    else html+=stat('Survey',Math.round(c.progress*100)+'%')+'<progress value="'+c.progress+'" max="1"></progress>'
    html+=locate('chamber:'+id,'View chamber')
    const groups=parties.filter(p=>p.chamberId===id)
    if(groups.length)html+=titleLine('Exploring here')+groups.map(p=>company(p)+follow(p)).join('')
    html+=stat('Specialist',c.specialist)+(r?relic(r):stat('Lost relic',c.treasure))
    html+=titleLine('Connecting passages')+floorplan(t,h,id)+passages(id)+back
    if(id==='gate')html+=item('dive','Ship','Board the ferry','Across the Sunless Sea')
    html+=records(d.history.filter(e=>e.chamberId===id).slice(0,3))
  }else if(view==='party'){
    const p=parties.find(p=>p.id===Number(id))
    if(!p)return missing
    title=escape(p.name);sub=p.id<0?'Local survey':escape(p.status)
    if(p.quest)html+=titleLine(escape(p.quest))
    if(p.description)html+='<p>'+escape(p.description)+'</p>'
    if(p.chamberId)html+=roomLink(chamber(p.chamberId))+follow(p)
    else if(world.get('hero:'+p.id+':0'))html+=locate('hero:'+p.id+':0','Follow party')
    html+=titleLine('Members')+p.memberIds.map(k=>p.id<0?personLink(resident(k)):heroLink(hero(k))).join('')
    if(p.route?.length){
      html+=titleLine('Expedition route')
      for(const [j,k] of p.route.entries()){
        const via=plan.routes[p.route[j-1]+'-'+k]?.slice(1,-1)
        if(via?.length)html+='<p class="d-via">Via '+via.map(id=>escape(plan.stations[id].name)).join(' · ')+'</p>'
        html+=roomLink(chamber(k))
      }
    }
    html+=item('guild','Swords','Adventurers’ guild')+back
    html+=records(d.history.filter(e=>e.partyId===p.id).slice(0,3))
  }else if(view==='adventurer'){
    const a=hero(id)
    if(!a)return missing
    heroModel=a;title=escape(a.name);sub=[a.job,'Level '+a.level,a.age+' years old'].join(' · ')
    const party=t.heroes.find(p=>p.memberIds.includes(a.id))
    html='<div class="activity">'+icon('Footprints',15)+escape(a.status)+' · '+escape(a.trait)+'</div><p>'+escape(a.story)+'</p>'
    html+=stat('Health',a.health+'%')+'<progress value="'+a.health+'" max="100"></progress>'
    if(party)html+=company(party)+(party.chamberId?follow(party):locate('hero:'+party.id+':'+party.memberIds.indexOf(a.id),'Follow '+escape(a.name.split(' ')[0])))
    else html+=stat('Company',escape(a.company))
    html+=stat('Experience',a.xp+' XP')+stat('Missions',a.missions)+stat('Discoveries',a.finds)+stat('Rescues',a.rescues)
    if(a.memory)html+=titleLine('Recent memory')+'<p class="quote">'+escape(a.memory)+'</p>'
    if(a.relations.length)html+=titleLine('Bonds in town')+a.relations.map(r=>resident(r.id)?personLink(resident(r.id),r.type+' · '+h.sign(r.score)):stat(escape(r.name),r.type+' · Retired')).join('')
    if(a.companions?.length)html+=titleLine('Companions')+a.companions.map(r=>heroLink(hero(r.id),r.type)).join('')
    html+=item('guild','Swords','Adventurers’ guild')+records(a.history)
  }
  return {title,sub,html,heroModel}
}
