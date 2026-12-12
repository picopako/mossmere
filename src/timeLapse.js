import {skyStatus,cityNames,portNames} from './skyLife.js'
import {repairStages,ornamentTitle} from './reweave.js'
import {advance,calendar,seasonLength} from './sim.js'
import {roomEvolution} from './insideEra.js'
import {guildClock,guildIds} from './guildLife.js'
import {pilgrimage,seaPlan} from './soundings.js'
import {pavingPhase} from './streetsPaving.js'

// A separate run at the same hour each day. The clock crosses every two-hour
// simulation boundary, but there is no day/night strobe and no burst of VFX.
const end=seasonLength*12
const hour=.125
const clampDay=d=>Math.max(0,Math.min(end,Math.floor(Number(d)||0)))
export function lapseRequest(query){
  if(!query.has('timelapse'))return null
  const day=clampDay(query.get('day'))
  return {day,view:query.get('timelapse'),code:'v4~'+(day+hour),hold:query.has('hold')||day===end}
}
export function lapseLink(seed,view,day=0,hold=false){
  const u=new URL(location.href)
  u.hash='';u.search=''
  u.searchParams.set('seed',seed)
  u.searchParams.set('timelapse',view)
  if(day)u.searchParams.set('day',day)
  if(hold)u.searchParams.set('hold','1')
  return u.href
}

const labels={ridge:'Observatory',west:'Dyers’ hall',east:'Counting house'}
const count=(n,word)=>n+' '+word+(n===1?'':'s')
const ranks=['First charter','Furnished hall','Specialist workshop','Master workshop']
const guild=(town,view)=>view?.startsWith('guild-')&&town.guilds?.[view.slice(6)]

// Remember the chosen destination while the hall is still under construction.
// Once its charter is granted, the next frame steps through the doors.
export function lapseLayer(town,view){
  if(view==='sky'||view==='roof')return [false]
  if(view==='sea')return ['sea']
  if(view==='depths')return [true]
  if(view==='town'||view?.startsWith('guild-')&&!guild(town,view)?.open)return [false]
  return [false,view]
}

export function caption(town,view,quarters){
  if(view==='sky'){
    const state=skyStatus(town)
    return [state.active?town.sky.name:town.sky.portName,portNames[state.port]+' · '+count(town.sky.ledger.trips,'delivery','deliveries')+' · '+(state.active?cityNames[state.city]:'Next visit in '+count(Math.ceil(state.next-town.time),'day'))]
  }
  if(view==='sanctum')return ['Choir of Tides',cityNames[town.sky.city]+' · '+count(town.sky.songs.length,'song')]
  if(view==='roof'){
    const r=town.repairs.sites.cottages
    return [town.buildings.find(b=>b.id==='cottages').name,r?(r.stage===3?ornamentTitle(r.mark):repairStages[r.stage])+' · '+r.masterName:'Before the first strike']
  }
  if(view==='sea'){
    const d=town.soundings,p=pilgrimage(town),n=seaPlan(town.seed).sites.length
    if(p)return [p.title,p.visitors+' pilgrims · '+d.awakened+' of '+n+' islands awakened']
    const visited=Object.values(d.sites).filter(s=>s.visits>0).length
    return ['The Sunless Sea',!d.sailings?'The ferry awaits the first relic':
      count(d.sailings,'voyage')+' · '+(visited<n?visited+' of '+n+' islands charted':
        d.awakened?d.awakened+' of '+n+' islands awakened':d.restored+' of '+n+' islands restored')+' · '+count(d.finds,'find')]
  }
  if(view==='vault'){
    const sites=Object.values(town.soundings.sites)
    const cargo=sites.map(s=>s.treasure).filter(q=>q?.deliveredAt!=null).sort((a,b)=>b.deliveredAt-a.deliveredAt)
    return ['The Tide Vault',cargo.length?cargo.length+' of '+sites.length+' treasures · The latest is '+cargo[0].name:'The first display awaits a treasure from the sea']
  }
  const g=guild(town,view)
  if(g){
    if(!g.open){
      const built=Math.min(99,Math.floor(100*guildClock(town,g.id)/g.opens))
      return [g.name,labels[g.id]+' · '+built+'% built · Entering when complete']
    }
    return [g.name,ranks[g.rank]+' · '+count(g.present.length,'artisan')+' · '+count(g.completed,'order')]
  }
  if(view==='depths'){
    const d=town.depths,restored=Object.values(d.trails||{}).filter(v=>v.rebuiltAt!=null).length
    return [d.chambers.filter(c=>c.explored).length+' of '+d.chambers.length+' halls explored',
      restored+' crossings repaired · '+d.relics.length+' relics recovered · '+d.visits+' visits']
  }
  if(view!=='town'){
    const {name,record}=roomEvolution(town,view)
    return [name,record]
  }
  const buildings=town.buildings.filter(b=>b.type==='cottage').length
  const homes=[...quarters.entries.values()].reduce((total,q)=>total+(q.userData.district?.structures||0),0)
  const market=['Earth lanes','The mason’s compass','Cobbled square','Paved thoroughfares'][pavingPhase(town)]
  return [town.population+' neighbours · '+buildings+' cottages',market+' · '+homes+(homes===1?' district building':' district buildings')]
}

export class TimeLapse{
  constructor(request,world,ui,game,{icon,escape}){
    Object.assign(this,{world,ui,game,active:true,day:request.day,playing:!request.hold,elapsed:0,rate:1,icon})
    const places=[['town','Castle','Town'],['inn','Beer','Inn'],['home1','House','Home'],['depths','Landmark','Ruins'],['sea','Ship','Sea']]
    const options=[['sky','The sky post'],['sanctum','Choir of Tides'],['roof','Willow House · Repairs'],['vault','The Tide Vault'],...guildIds.map(id=>['guild-'+id,labels[id]])]
    const rooms=game.town.buildings.filter(b=>b.id!=='ruins'&&!places.some(([id])=>id===b.id)).map(b=>[b.id,b.name])
    this.buildingCount=game.town.buildings.length
    const option=([id,name])=>`<option value="${escape(id)}">${escape(name)}</option>`
    const direct=places.some(([id])=>id===request.view)
    const other=[...options,...rooms].some(([id])=>id===request.view)
    const el=this.el=document.createElement('section')
    document.body.classList.add('lapse')
    el.id='lapse'
    el.innerHTML=`<header><div class="lapse-seal">${icon('Hourglass',20)}<div>Time-lapse<small>${escape(game.town.name)} · Independent replay</small></div></div>
      <nav aria-label="Time-lapse views">${places.map(([id,i,title])=>`<button data-place="${escape(id)}">${icon(i,16)}${title}</button>`).join('')}
        <label class="lapse-more">
          <span>More</span>${icon('ChevronDown',14)}
          <select aria-label="More time-lapse views">
            <option value="" disabled>More views</option>
            ${options.slice(0,4).map(option).join('')}
            <optgroup label="Guild halls">${options.slice(4).map(option).join('')}</optgroup>
            <optgroup label="Town rooms">${rooms.map(option).join('')}</optgroup>
          </select>
        </label>
      </nav>
      <button data-lapse="exit" aria-label="Return to saved town">${icon('X',18)}<span>Return to town</span></button></header>
      <footer><div class="lapse-label"><strong></strong><small></small></div>
        <div class="lapse-panel">
          <div class="lapse-date"><b></b><small></small></div>
          <div class="lapse-track">
            <input aria-label="Day since founding" type="range" min="0" max="${end}" step="1" value="${this.day}">
            <div>${[0,48,96,144].map((day,i)=>`<button data-day="${day}">${i?'Year '+(i+1):'Founding'}</button>`).join('')}</div>
          </div>
          <div class="lapse-play">
            <button data-lapse="play"></button>
            <button data-lapse="rate" aria-label="Change time-lapse speed">1×</button>
            <button data-lapse="skip" title="Next season" aria-label="Next season">${icon('SkipForward',17)}</button>
            <button data-lapse="explore" title="Pause and inspect this day">${icon('Compass',17)} Explore</button>
          </div>
        </div>
      </footer>`
    document.body.appendChild(el)
    this.slider=el.querySelector('input')
    this.more=el.querySelector('select')
    this.more.onchange=()=>this.changeView(this.more.value)
    const key=e=>{
      if(e.target===this.more)return
      if(e.key==='Escape')game.returnTown()
      if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();this.toggle()}
    }
    const resize=()=>this.frameView()
    this.dispose=()=>{
      this.active=false;el.remove()
      document.removeEventListener('keydown',key)
      window.removeEventListener('resize',resize)
      document.body.classList.remove('lapse')
    }
    document.addEventListener('keydown',key)
    window.addEventListener('resize',resize)
    el.addEventListener('click',e=>{
      const b=e.target.closest('button')
      if(!b)return
      const {place,lapse,day}=b.dataset
      if(place)this.changeView(place)
      if(day!=null)this.seek(+day)
      if(lapse==='exit')game.returnTown()
      if(lapse==='play')this.toggle()
      if(lapse==='skip')this.seek(this.day+seasonLength-this.day%seasonLength)
      if(lapse==='rate'){
        this.rate=this.rate===1?3:this.rate===3?6:1
        b.textContent=this.rate+'×'
      }
      if(lapse==='explore'){
        this.dispose()
        const layer=this.view==='sky'?'cloudwatch':world.atSea?'sea':world.below?'depths':null
        const link=game.link(game.town.time,world.room?.id,false,null,layer)
        history.replaceState(null,'',link)
        game.setSpeed(0);ui.updateClock();ui.update(true);ui.project()
        ui.notify('Replay paused · Your saved town is safe')
      }
    })
    this.slider.oninput=()=>{
      this.playing=false
      this.date(+this.slider.value)
      this.controls()
    }
    this.slider.onchange=()=>this.seek(+this.slider.value)
    this.changeView(direct||other?request.view:'town')
  }
  frameView(){
    const w=this.world
    if(this.view==='roof'){
      w.focus('building:cottages',true)
      w.orbit.magnify(.83);w.orbit.step(5);w.changed=true
      return
    }
    w.orbit.reset()
    w.orbit.magnify(w.room?.id ? .87 : (w.below||w.atSea) ? .88 : Math.min(.81,Math.max(.53,innerWidth/innerHeight*.48)))
    w.orbit.step(5);w.changed=true
  }
  changeView(view){
    this.view=view
    if(view==='sky')this.world.vista('cloudwatch')
    else this.world.setLayer(...lapseLayer(this.game.town,view))
    this.frameView()
    for(const b of this.el.querySelectorAll('[data-place]'))b.setAttribute('aria-pressed',b.dataset.place===view)
    this.more.value=view
    const label=this.more.closest('label')
    label.classList.toggle('chosen',!!this.more.value)
    label.querySelector('span').textContent=view==='sky'?'Sky':view==='sanctum'?'Choir':view==='roof'?'Roof':view==='vault'?'Vault':view.startsWith('guild-')?'Guild':this.more.value?'Inside':'More'
    this.refresh()
  }
  controls(){
    const button=this.el.querySelector('[data-lapse=play]')
    const again=this.day===end
    button.setAttribute('aria-label',again?'Restart time-lapse':this.playing?'Pause time-lapse':'Resume time-lapse')
    button.innerHTML=this.icon(again?'RotateCcw':this.playing?'Pause':'Play',17)
    this.el.querySelector('[data-lapse=skip]').disabled=again
  }
  date(day){
    const c=calendar(this.game.town,day+hour)
    this.el.querySelector('.lapse-date b').textContent=c.season+' '+c.day
    this.el.querySelector('.lapse-date small').textContent='Year '+c.year+' · 11 am'
    this.slider.style.setProperty('--pos',100*day/end+'%')
  }
  refresh(){
    const [name,detail]=caption(this.game.town,this.view,this.world.quarters)
    // New cottages join the list on the day the family moves in.
    const buildings=this.game.town.buildings
    if(buildings.length>this.buildingCount){
      const group=this.more.querySelector('optgroup:last-child')
      for(const b of buildings.slice(this.buildingCount))group.appendChild(new Option(b.name,b.id))
      this.buildingCount=buildings.length
      this.more.value=this.view
    }
    this.el.querySelector('strong').textContent=name
    this.el.querySelector('.lapse-label small').textContent=detail
    this.slider.value=this.day
    this.date(this.day)
    this.controls()
  }
  toggle(){
    if(this.day===end){location.assign(lapseLink(this.game.town.seed,this.view));return}
    this.playing=!this.playing
    this.controls()
  }
  seek(day){
    const target=clampDay(day)
    if(target<this.day){
      // Reconstruction also resets all cached and permanently cleared meshes.
      location.assign(lapseLink(this.game.town.seed,this.view,target,!this.playing))
      return
    }
    if(target>this.day){
      advance(this.game.town,target-this.day)
      this.day=target
      this.world.sync()
      if(this.view==='roof')this.frameView()
    }
    if(target===end)this.playing=false
    if(guild(this.game.town,this.view)?.open&&this.world.room?.id!==this.view)this.changeView(this.view)
    else this.refresh()
  }
  step(dt){
    if(this.playing){
      this.elapsed+=dt*this.rate
      const days=Math.floor(this.elapsed/.48)
      if(days){this.elapsed-=days*.48;this.seek(this.day+days)}
    }
    this.world.frame(dt,this.playing?1:0)
  }
}
