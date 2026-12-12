// The camera reads live simulation data. It is deliberately independent of
// dialogue choices, simulation time, and every seeded random number stream.
import {expeditions} from './depthPanel.js'
import {calendar} from './sim.js'
import './watch.css'

const category={monster:'In the wild',magic:'The arcane',heroes:'Guild dispatch',society:'Town life',growth:'A growing town',weather:'The seasons',war:'Border news',trade:'Trade winds'}
export class Watch {
  constructor(ui,icon){
    this.ui=ui; this.world=ui.world;this.t=ui.t
    this.root=document.getElementById('watch')
    this.root.innerHTML=`<div class="watch-head"><span class="watch-inset">${icon('Aperture',17)}<span id="watch-time"></span></span><div>
      <button data-act="pause" id="watch-play" aria-label="Pause time">${icon('Pause',17)}</button>
      <button data-act="next" aria-label="Next scene" data-tip="Next scene">${icon('SkipForward',17)}</button>
      <button data-act="stop" aria-label="Leave watch mode" data-tip="Leave watch mode · Esc">${icon('X',21)}</button>
    </div></div>
    <button data-act="look" class="watch-caption"><small></small><strong></strong><span></span><em>Look closer ${icon('ChevronRight',15)}</em></button>`
    this.caption=this.root.querySelector('.watch-caption')
    this.icon=icon
    this.live=false
  }
  start(){
    this.ui.close()
    this.ui.show(true)
    this.live=true;this.previous=[];this.index=0;this.seen=this.t.serial;this.latest=0
    document.body.classList.add('watching')
    this.next()
    this.tick(0)
  }
  stop(detail=false){
    this.live=false
    document.body.classList.remove('watching')
    this.ui.tip()
    if(!detail){
      this.world.setLayer(false)
      this.world.orbit.reset()
    }else{
      this.ui.open(this.shot.link,true)
      this.world.focus(this.shot.key)
    }
  }
  subjects(){
    const t=this.t,shots=[]
    const add=(key,link,label,title,body,priority=1)=>{
      if(!title||!body||!key||!link)return
      if(!key.startsWith('room:')&&!key.startsWith('expedition:')&&!this.world.get(key)?.visible)return
      shots.push({key,link,label,title,body,priority})
    }
    const party=expeditions(t).find(p=>p.chamberId)
    const boat=t.harbour.ships.find(s=>s.phase!=='away')
    const m=t.monster
    const fliers=t.aerie.drakes.filter(d=>d.airborne)
    for(const d of fliers)add('aerie:'+d.id,'aerie:'+d.id,t.aerie.name,d.name,d.activity+(d.mounted?' with '+d.riderName:'')+'. '+d.trait,7)
    const bloom=t.garden.stories[0]
    add('garden','garden','The island conservatory',t.garden.name,bloom?.text||'The keepers grow four strains of roses under glass. A winged visitor can change the colours of the next generation.',5)
    if(t.troupe.present)add('troupe','troupe',t.troupe.name,t.troupe.play.title,t.troupe.play.text,t.troupe.performing?11:4)
    const fair=t.festivals.active
    if(fair)add('building:'+fair.venue,'festivals:'+fair.id,fair.status+' · '+fair.attendance+' attending',fair.name,fair.outcome||fair.text,fair.show?13:7)
    const rooms=Object.entries(t.indoors.present).filter(([,people])=>people.length)
    const memory=t.indoors.history.find(e=>rooms.some(([id])=>id===e.buildingId)&&t.time-e.time<1.2)
    if(memory){
      const b=t.buildings.find(b=>b.id===memory.buildingId)
      add('room:'+b.id,'room:'+b.id,b.name+' · Room journal',memory.title,memory.text,7)
    }
    const work=rooms.filter(([id,people])=>id!==memory?.buildingId&&people.some(p=>p.role==='work'))
    if(work.length){
      const [id,visitors]=work[Math.floor(t.tick/3)%work.length]
      const who=visitors.find(p=>p.role==='work'),p=t.people.find(p=>p.id===who.id)
      const b=t.buildings.find(b=>b.id===id)
      if(p&&b)add('room:'+id,'room:'+id,p.name+' · '+p.job,b.name,who.activity+'. '+b.description,6)
    }
    for(const family of t.wilds.families){
      const leader=family.members.find(b=>b.id===family.leadId)||family.members[0]
      if(leader)add('herd:'+family.id,'herd:'+family.id,family.species,family.name,family.log[0]?.text||leader.habit,4)
    }
    if(m)add('monster','monster',m.speciesName||'Wildlife',m.name,m.description,9)
    if(t.war)add('war:0','war','At the border',t.war.name,t.war.description,8)
    if(boat){
      const captain=boat.captain
      add('ship:'+boat.id,'ship:'+boat.id,boat.home+' · Capt. '+captain.name,boat.name,'“'+captain.story[Math.max(0,Math.min(captain.story.length-1,boat.visits-1))]+'”',6)
    }
    if(party){
      const c=t.depths.chambers.find(r=>r.id===party.chamberId)
      const going=party.fromChamberId&&t.time-party.enteredAt<(party.nextMove-party.enteredAt)*.74
      add('expedition:'+party.id,'party:'+party.id,(going?'En route to ':'Below ground · ')+c.name,party.name,going?party.description:c.description,7)
    }
    for(const s of t.lives.active){
      const a=t.people.find(p=>p.id===s.personId)
      if(a&&!a.chamberId&&a.activity!=='Asleep at home')add('person:'+a.id,'lives:'+s.id,s.names.join(' & '),s.title,s.log.at(-1).text,5)
    }
    const active=t.harbour.buildings.filter(b=>b.phase==='open'||b.phase==='building')
    for(const b of active.slice(-2))add('harbour:'+b.id,'harbour:'+b.id,'The waterfront',b.name,b.description,3)
    for(const n of t.region.neighbors)add('neighbor:'+n.id,'neighbor:'+n.id,'Beyond the valley',n.name,n.description,2)
    for(const b of t.buildings.filter(b=>['castle','wizard','mill','market','farm','inn','chapel'].includes(b.id)))add('building:'+b.id,'building:'+b.id,t.name,b.name,b.description)
    for(const e of t.events.slice(0,9)){
      if(e.id<=this.seen)break
      const key=e.gardenId?'garden':e.aerieId?'aerie:'+e.aerieId:e.troupeId?'troupe':e.shipId?'ship:'+e.shipId:e.harbourId?'harbour:'+e.harbourId:e.landscape?'environment':e.type==='monster'&&m?'monster':e.type==='war'&&t.war?'war:0':e.personId&&this.world.get('person:'+e.personId)?.visible?'person:'+e.personId:e.buildingId?'building:'+e.buildingId:null
      add(key,'event:'+e.id,category[e.type]||t.name,e.title,e.text,['magic','monster','war'].includes(e.type)?15:8)
    }
    return shots
  }
  next(){
    const list=this.subjects()
    // Alternate incidents with quieter places to keep routine news from
    // crowding the people and the outlying settlements out of the tour.
    const score=s=>s.priority-(this.previous.includes(s.key)?22:0)+(this.index%3===2&&s.priority<5?10:0)
    list.sort((a,b)=>score(b)-score(a))
    const shot=list.find(s=>s.key!==this.shot?.key&&this.world.focus(s.key,true))
    if(!shot){this.stop();return}
    this.previous.unshift(shot.key);this.previous.length=Math.min(this.previous.length,10)
    this.seen=this.t.serial;this.index++
    this.shot=shot;this.elapsed=0
    this.duration=Math.max(8.4,Math.min(15,shot.body.length/15+3))
    for(const [tag,value] of [['small',shot.label],['strong',shot.title],['span',shot.body]])this.caption.querySelector(tag).textContent=value
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)this.caption.animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:660,easing:'ease-out'})
  }
  tick(dt){
    if(!this.live)return
    const {game}=this.ui
    if(this.lastSpeed!==game.speed){
      const play=document.getElementById('watch-play')
      play.innerHTML=this.icon(game.speed?'Pause':'Play',17)
      play.setAttribute('aria-label',game.speed?'Pause time':'Resume time')
      this.lastSpeed=game.speed
    }
    if(this.time!==this.t.time){
      const c=calendar(this.t)
      document.getElementById('watch-time').textContent=this.t.name+'  ·  '+c.season+' '+c.day+'  ·  '+String(c.hour).padStart(2,'0')+':'+String(c.minute).padStart(2,'0')
      this.time=this.t.time
    }
    if(!game.speed)return
    this.elapsed+=dt
    const target=this.world.orbit.tracking
    if(this.elapsed>this.duration||this.elapsed>1.4&&!this.world.room&&(!target?.parent||!target.visible))this.next()
    else if(!this.world.soft&&!matchMedia('(prefers-reduced-motion: reduce)').matches)this.world.orbit.turn(dt*3)
  }
}
