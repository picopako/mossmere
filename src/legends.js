import {makeMonster} from './actors.js'
import {portrait} from './portrait.js'
import {speciesLabel,schools,bondLabel} from './lore.js'
import {calendar} from './sim.js'
import {catalogue,kindOf,behavior} from './species.js'
import './legends.css'

const glyph={dragon:'Flame',wolf:'Moon',slime:'Sprout',wraith:'MoonStar',golem:'MountainSnow',spider:'Sparkle'}
const cap=s=>s[0].toUpperCase()+s.slice(1)
const art=Object.keys(schools)
const folio=new Map()
const peopleFor=(t,key)=>t.people.filter(p=>p.lore?.bonds[key]).sort((p,q)=>q.lore.bonds[key].score-p.lore.bonds[key].score)
const sightings=(t,key)=>Object.values(t.lore.creatures).filter(c=>(c.kind||c.species)===key).sort((a,b)=>b.lastSeen-a.lastSeen)
const illustration=(key,big=false,index=-1)=>'<div class="bestiary-model'+(big?' plate':'')+'" data-beast="'+key+'" data-member="'+index+'"></div>'
function moment(t,v){
  const c=calendar(t,v)
  return c.season+' '+c.day+' · Year '+c.year
}
// Each illustration comes from the very same procedural figure that walks
// through the valley. A familiar creature keeps its appearance between visits.
export function illustrate(panel,t){
  for(const host of panel.querySelectorAll('[data-beast]')){
    const key=host.dataset.beast
    const kind=kindOf(t,key)
    const member=kind.members[Number(host.dataset.member)]||kind.members.find(x=>x.name===sightings(t,key)[0]?.name)||kind.members[0]
    const name=member.name
    const id=t.seed+':'+name
    if(!folio.has(id)){
      const model=makeMonster(kind.species,id,member.genome)
      const card=portrait(model,'monster')
      card.setAttribute('aria-label',member.name+' · '+kind.speciesName)
      folio.set(id,card)
      model.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
    }
    host.append(folio.get(id))
  }
}
const colour=n=>'#'+n.toString(16).padStart(6,'0')
export function connections(t,p,h){
  const {item,titleLine,stat,personLink,escape,sign}=h
  let html=''
  const l=p.lore
  if(l.school){
    html+=titleLine('Magic')+item('legends:magic','WandSparkles',l.school,'Skill '+l.magic+' / 100 · '+l.casts+' spells cast')
    if(l.teacherId){
      const mentor=t.people.find(m=>m.id===l.teacherId)
      html+=mentor?personLink(mentor,'Taught '+l.school):'<p>Taught by '+escape(l.teacherName)+'</p>'
    }
    for(const pupil of t.people.filter(m=>m.lore?.teacherId===p.id))html+=personLink(pupil,'Apprentice')
  }
  html+=titleLine('Creature bonds')
  for(const [k,b] of Object.entries(l.bonds).sort((a,b)=>Math.abs(b[1].score)-Math.abs(a[1].score))){
    const caption=bondLabel(b.score)+' '+(b.name||speciesLabel(t,k).toLowerCase())
    html+=item('beast:'+k,glyph[kindOf(t,k).species],caption,escape(b.reason),b.score>0?'growth':'monster')
  }
  if(l.memories.length>1){
    html+=titleLine('Remembered encounters')
    for(const m of l.memories.filter(m=>m.text!==p.memory).slice(0,3))html+='<div class="memory"><small>'+moment(t,m.time)+'</small><p>'+escape(m.text)+'</p></div>'
  }
  const w=p.wallet
  if(w) {
    html+=titleLine('Personal accounts')+stat('Savings',w.coins+' gold')+stat('Daily pay',sign(w.pay))+stat('Food &amp; rent',sign(-w.food-w.rent))+stat('Daily balance',sign(w.net))
    if(w.supportedBy)html+=personLink(t.people.find(q=>q.id===w.supportedBy),'Paid for a meal')
    if(w.support)html+=stat('Spent on meals for others',w.support+' gold')
    html+=item('economy:households','House','Household accounts')
  }
  return html
}

export function legends(t,view,key,h){
  const {item,icon,titleLine,stat,personLink,bLink,building,escape}=h
  const artUsers=t.people.filter(p=>p.lore?.school)
  if(view==='beast'||view==='animal'){
    const individual=view==='animal'
    const index=individual?Number(key.split('-').pop()):-1
    if(individual)key=key.slice(0,key.lastIndexOf('-'))
    const group=kindOf(t,key)||catalogue(t)[0]
    key=group.kind
    const member=group.members[index]
    const recent=sightings(t,key).filter(c=>!member||c.name===member.name)
    const active=t.monster?.kind===key&&(!member||t.monster.name===member.name)
    const folks=peopleFor(t,key).filter(p=>!member||p.lore.bonds[key].name===member.name)
    let html=illustration(key,true,index)
    if(active)html+=item('monster','LocateFixed','Find '+t.monster.name,t.monster.activity||'In the valley now','monster')
    if(member){
      html+='<p class="quote">'+escape(member.quirk)+'</p>'+stat('Temperament',cap(member.temperament))+'<p>'+behavior[member.temperament]+'</p>'
      html+=stat('Home range',cap(member.habitat))+stat('Active',cap(member.activeHours))+stat('Diet',cap(member.diet))
      html+=item('beast:'+key,glyph[group.species],group.plural,'View species')
    }else{
      html+='<p class="quote">'+escape(group.description)+'</p>'
      html+=stat('Markings',cap(group.genome.pattern)+' · '+cap(group.genome.crest))+stat('Usual temperament',cap(group.temperament))
      html+=titleLine('Known individuals')
      for(const [i,v] of group.members.entries()){
        const n=t.lore.creatures[v.name]
        html+=item('animal:'+key+'-'+i,glyph[v.species],v.name,cap(v.temperament)+' · '+(t.monster?.name===v.name?'In town now':n?n.visits+(n.visits===1?' visit':' visits'):'Beyond the valley'))
      }
    }
    for(const c of recent){
      html+=titleLine(c.name)+stat('Visits',c.visits)+stat('Raids',c.raids)+stat('Peaceful departures',c.peace)
      const friend=t.people.find(p=>p.id===c.friendId)
      if(friend) html+=personLink(friend,'Offered food and gained trust')
      for(const e of c.history.slice(0,4)){
        html+='<div class="memory"><small>'+moment(t,e.time)+'</small><p>'+escape(e.text)+'</p></div>'
      }
    }
    if(folks.length)html+=titleLine('Ties to the town')
    const list=folks.map((p,i)=>folks[i%2?folks.length-1-(i>>1):i>>1])
    for(const p of list){
      const b=p.lore.bonds[key]
      html+=item('person:'+p.id,b.score>=0?'Heart':'ShieldAlert',escape(p.name),bondLabel(b.score)+' '+(b.name||group.plural.toLowerCase())+' · '+escape(b.reason),b.score>=0?'growth':'monster')
    }
    html+=item('legends','BookOpen','Back to the bestiary')
    return {title:member?member.name:group.plural,sub:member?group.speciesName:recent.length?('Last seen · '+moment(t,recent[0].lastSeen)):'From local folklore',html}
  }
  const tab=key||'bestiary'
  let html='<nav class="lore-tabs" aria-label="Legends">'+[['bestiary','Bestiary'],['magic','Magic'],['quests','Quests']].map(([a,n])=>'<button data-act="legends:'+a+'" aria-pressed="'+(tab===a)+'">'+n+'</button>').join('')+'</nav>'
  if(tab==='magic'){
    html+=item('building:wizard','WandSparkles','Starfall Tower',t.lore.lessons+' lessons given · '+artUsers.length+' practitioners')
    const ev=t.events.filter(e=>e.type==='magic' && e.personId).slice(0,3)
    if(ev.length)html+=titleLine('From the chronicle')+ev.map(e=>item('event:'+e.id,'Sparkles',escape(e.title),moment(t,e.time),'magic')).join('')
    for(const name of art){
      const students=artUsers.filter(p=>p.lore.school===name).sort((a,b)=>b.lore.magic-a.lore.magic)
      html+='<div class="arcane"><h3 style="color:'+colour(schools[name][1])+'">'+icon('Sparkle',17)+name+'</h3><p>'+schools[name][0]+'</p></div>'
      html+=students.map(p=>personLink(p,p.job+' · Skill '+p.lore.magic+' · '+p.lore.casts+' spells')).join('')||'<p>No one in town knows this art.</p>'
    }
    html+=item('blessings','Sparkles','Blessings and favour')
  }else if(tab==='quests'){
    html+=bLink(building('ruins'))+bLink(building('inn'))
    html+=titleLine('Visiting adventurers')+(t.heroes.map(g=>item('party:'+g.id,'Swords',escape(g.name),g.quest+' · '+g.status)).join('')||'<p>No companies are in town. Their stories linger at the inn.</p>')
    if(t.war)html+=item('war','ShieldAlert',escape(t.war.name),'Siege in progress','war')
    html+=titleLine('Expeditions')+stat('Completed',t.expeditions)
    if(t.relics.length)html+=t.relics.map(r=>'<p class="relic">'+icon('Gem',15)+escape(r)+'</p>').join('')
    html+=t.events.filter(e=>['heroes','war'].includes(e.type)).slice(0,7).map(e=>item('event:'+e.id,'ScrollText',escape(e.title),moment(t,e.time))).join('')
  }else{
    if(t.monster)html+=item('monster','LocateFixed',escape(t.monster.name),'In the valley now','monster')
    html+='<div class="specimens">'
    for(const group of catalogue(t)){
      const k=group.kind
      const seen=sightings(t,k)
      const bonds=peopleFor(t,k)
      html+='<button data-act="beast:'+k+'" class="specimen">'+illustration(k)+'<strong>'+group.speciesName+'</strong><small>'+(seen[0]?.name||bonds.length+' local ties')+'</small></button>'
    }
    html+='</div>'
    const ev=t.events.filter(e=>e.creature||e.species).slice(0,4)
    if(ev.length)html+=titleLine('Recent encounters')+ev.map(e=>item('event:'+e.id,glyph[e.species],escape(e.title),moment(t,e.time))).join('')
    else html+='<p>Some villagers welcome the creatures that visit the valley. Others remember what they lost. Open a page to meet them.</p>'
    html+=item('legends:quests','Swords','Adventurers &amp; ruins',t.heroes.length+' visiting parties')
  }
  return {title:'Legends',sub:catalogue(t).length+' species · '+Object.keys(t.lore.creatures).length+' individuals encountered',html}
}
