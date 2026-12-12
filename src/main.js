import {restoreSky} from './skyLife.js'
import {restoreRepairs} from './reweave.js'
import {pilgrimage} from './soundings.js'
import {restoreGuilds,guildRoster} from './guildLife.js'
import {restoreCrossings} from './cavernGraph.js'
import {TimeLapse,lapseRequest,lapseLink} from './timeLapse.js'
import './timeLapse.css'
import {memoryCode,replay} from './memories.js'
import {World} from './world.js'
import {attachPicoXR} from './picoXR.js'
import './picoXR.css'
import {Interface,bookTools} from './ui.js'
import {Moments} from './moments.js'
import {restoreOrchard} from './heirloom.js'
import {readSaga} from './sagaIndex.js'
import {fromURL} from './momentIndex.js'
import {highkeepPhase} from './astronomical.js'
import {createTown,advance,calendar,ensureRegion} from './sim.js'
import {Soundscape} from './audio.js'
const query=new URLSearchParams(location.search)
const key='mossmere.v1.'
const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
const store=(k,v)=>{try{localStorage.setItem(k,v);return true}catch{return false}}
const load=seed=>{try{const t=JSON.parse(read(key+seed));if(t?.buildings?.length&&t.people?.length&&t.time>=0)return t}catch{}return null}
function nameFor(seed){
  if(seed==='1234')return 'Mossmere'
  let n=0
  for(const c of seed)n=(Math.imul(n,31)+c.charCodeAt(0))>>>0
  return ['Willow','Amber','Alder','Mist','Hollow','North','Wren','Rowan','Ash','Thorn','Brook','Silver','Pine','Fallow','West'][n%15]+['haven','ford','wick','mere','vale','wood','bury','fell','well','dale','den','holm','field'][Math.floor(n/15)%13]
}
const saga=readSaga(location.href,nameFor)
const request=saga?.chapter||fromURL(location.href)
const seed=(request?.seed||query.get('seed')?.trim()||read('currentTown')||'1234').slice(0,32)
const lapse=!request&&lapseRequest(query)
const memory=lapse?replay(seed,nameFor(seed),lapse.code):request?replay(seed,nameFor(seed),request.code):location.hash.startsWith('#moment=')?replay(seed,nameFor(seed),location.hash.slice(8)):null
const town=memory??load(seed)??createTown(seed,nameFor(seed))
// All prior-version additions can be reconstructed from the same replay.
// Share this one reconstruction only for the duration of migration.
function recover(t){
  const cache=new Map()
  const once=(seed,name,code)=>{
    if(!cache.has(code))cache.set(code,replay(seed,name,code))
    return cache.get(code)
  }
  if(!t.orchard)restoreOrchard(t,once,memoryCode)
  restoreCrossings(t,once,memoryCode)
  if(!t.guilds)restoreGuilds(t,once,memoryCode)
  if(!t.sky)restoreSky(t,once,memoryCode)
  if(!t.repairs)restoreRepairs(t,once,memoryCode)
}
recover(town)
ensureRegion(town)
const scene=memory&&request?{...request,time:memory.time,town:town.name}:null
const homeSeed=read('currentTown')||seed
const sound=new Soundscape()
const game={
  nameFor,
  town,sound,visiting:!!memory,speed:scene?.pace??(memory?0:1),lastSpeed:1,
  homeTown(){return load(homeSeed)??createTown(homeSeed,nameFor(homeSeed))},
  timeLapse(view='town',day=0,hold=false){
    this.save()
    location.assign(lapseLink(town.seed,view,day,hold))
  },
  returnTown(){this.changeSeed(homeSeed)},
  launch(){
    if(this.launching)return
    this.launching=true
    if(query.has('moments')){
      const u=new URL(location.href);u.searchParams.delete('moments');u.searchParams.delete('story');history.replaceState(null,'',u)
    }
    requestAnimationFrame(()=>requestAnimationFrame(launch))
  },
  link(at=null,room=null,loft=false,vista=null,layer=null){
    const u=new URL(location.href)
    u.hash='';u.search='';u.searchParams.set('seed',town.seed)
    if(at!==null){
      const code=memoryCode(town,at)
      if(!code)return ''
      if(layer)u.searchParams.set('view',layer)
      if(room)u.searchParams.set('room',room)
      if(room&&loft)u.searchParams.set('floor','loft')
      if(vista){
        u.searchParams.set('view',vista.id)
        u.searchParams.set('lens',[vista.azimuth,vista.elevation,vista.magnitude,vista.fov,vista.distance].map(x=>Number(x.toFixed(4))).join(','))
      }
      u.hash='moment='+code
    }
    return u.href
  },
  revisit(at,room){
    const href=this.link(at,room)
    if(!href)return
    this.save()
    // A moment link often changes only the fragment. Force a new simulation.
    history.pushState(null,'',href)
    location.reload()
  },
  save(){
    if(memory||game.importing)return
    const ok=store(key+town.seed,JSON.stringify(town))
    if(ok)store('currentTown',town.seed)
    else if(!game.warned&&ui){game.warned=true;ui.notify('Browser storage is full. This session can’t be saved.')}
  },
  setSpeed(n){this.speed=n;if(n>0)this.lastSpeed=n},
  changeSeed(s){
    if(!s)return
    this.save();const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('seed',s)
    if(memory&&s===town.seed){history.replaceState(null,'',u);location.reload()}
    else location.assign(u.href)
  },
  saves(){
    try{return Object.keys(localStorage).filter(k=>k.startsWith(key)).sort().map(k=>load(k.slice(key.length))).filter(Boolean)}catch{return []}
  }
}
let ui,world
const book=game.book=new Moments(game,scene,bookTools,saga)
function start(){
  world=new World(town,o=>{if(!book.playing&&!game.lapse?.active)ui?.select(o)},(o,x,y)=>!book.playing&&!game.lapse?.active&&ui?.tip(o&&ui.title(o),x,y))
  ui=new Interface(world,game)
  const room=scene?.room||query.get('room'),view=scene?.view||query.get('view')
  if(room&&(room==='vault'||room==='sanctum'||room.startsWith('guild-')||town.buildings.some(b=>b.id===room))){
    world.setLayer(false,room,(scene?.floor||query.get('floor'))==='loft')
  }else if(scene?.focus){
    world.focus(scene.focus,true);world.orbit.step(5)
  }else if(view==='sea')world.setLayer('sea')
  else if(view==='depths')world.setLayer(true)
  else if(view){
    world.vista(view)
    world.vistas.restore(scene?.lens||query.get('lens'))
  }
  if(scene?.orbit)world.orbit.restore(scene.orbit)
  if(lapse)game.lapse=new TimeLapse(lapse,world,ui,game,bookTools)
  else if(memory){
    for(const e of town.events)if((e.spell||e.thread)&&Math.abs(e.time-town.time)<1e-6)world.event(e)
  }
  if(memory&&!scene&&!lapse)ui.notify('Replay paused · Your saved town is safe')
  else if(!memory&&location.hash.startsWith('#moment='))ui.notify('This replay is unavailable. Opened the town instead.')
  ui.project()
  book.mount(ui)
  window.addEventListener('hashchange',()=>location.reload())
  if(import.meta.env.DEV){window.simulator={world,game,ui,advance:d=>{advance(town,d);world.sync();ui.update(true)}}}
  world.canEnterPicoXR=()=>!world.below&&!world.room&&!world.vistas.active&&!book.active&&!game.lapse?.active
  world.xr=attachPicoXR(world,game,power=>ui.action('bless:'+power))
  world.frame(.01,0)
  const loading=document.getElementById('loading')
  loading.style.opacity='0'
  setTimeout(()=>loading.remove(),510)
  let previous=0,saveClock=0,soundLayer,mirrorAt=0,lastImmersive=false
  function run(now,xrFrame){
    const immersive=world.xr?.presenting
    if((immersive?!world.xr.visible:document.hidden)||book.active){world.xr?.interrupt();previous=0;return}
    if(immersive!==lastImmersive){previous=0;mirrorAt=0;lastImmersive=immersive}
    if(!immersive&&previous&&now-previous<(world.soft?78:15))return
    if(immersive)world.xr.frame(now,xrFrame)
    const dt=previous?Math.min(immersive?.05:1,(now-previous)/1000):0
    previous=now
    if(game.lapse?.active){game.lapse.step(dt);return}
    const lastTick=town.tick
    const before=town.time
    const events=advance(town,book.delta(dt*game.speed/48))
    if(sound.enabled&&game.speed>0&&game.speed<=2&&!world.below&&!world.room){
      const {offset}=highkeepPhase(town)
      const from=offset-(town.time-before)*24
      for(let i=0;i<3;i++)if(from<i*.5&&offset>=i*.5)sound.clockChime(i)
    }
    if(lastTick!==town.tick||events.length)world.sync()
    for(const ev of events)world.event(ev)
    if(events.length)sound.cue(events.at(-1).type)
    // XR renders the world on every headset callback; desktop DOM reads and
    // writes are bookkeeping and do not need to run at headset refresh rate.
    const mirror=!immersive||now>=mirrorAt
    if(mirror){ui.update();mirrorAt=now+250}
    ui.watch.tick(dt)
    world.frame(dt,game.speed)
    book.tick()
    if(mirror)ui.project()
    const room=world.room?.id,vista=world.vistas.active?world.vistas.id:null
    const layer=room||vista||(world.atSea?'sea':world.below?'depths':world.orbit.tracking?.userData?.key||'town')
    if(lastTick!==town.tick||soundLayer!==layer){
      soundLayer=layer
      sound.update({...world.info,monster:town.monster,war:town.war,room,below:world.below,sea:world.atSea,
        whale:!!(world.vistas.site?.sky&&world.vistas.active||['whale','calf','airship','skycity','skyport'].includes(layer)||room==='sanctum')&&town.sky.active,
        calf:town.sky.calf,voice:town.sky.name,
        organ:room==='inn'&&Array.from(world.roomPeople.entries.values()).some(m=>m.userData.station==='organ'),
        pilgrims:world.atSea&&!!pilgrimage(town),
        vista,
        play:(layer==='troupe'||layer==='square'||layer==='lane-well'||layer==='lane-lane')&&town.troupe.performing?town.troupe.play.title:null,
        hearth:room==='inn'||room==='smithy'||town.indoors.rooms[room]?.litUntil>town.time,
        busy:world.room?.guildId?!!guildRoster(town,world.room.guildId).length:!!town.indoors.present[room]?.length,celebrating:town.festivals.active?.show})
    }
    saveClock+=dt
    if(saveClock>5&&game.speed||events.length){game.save();saveClock=0}
  }
  game.save()
  document.addEventListener('visibilitychange',()=>{previous=0;world.xr?.interrupt();if(document.hidden)game.save()})
  window.addEventListener('pagehide',()=>game.save())
  world.renderer.setAnimationLoop(run)
}
function launch(){
  try{start()}catch(e){
    console.error(e)
    const loader=document.getElementById('loading')
    loader.innerHTML='<div></div><h1>The valley could not open</h1><p>This miniature needs WebGL 2 and graphics acceleration.</p><button onclick="location.reload()">Try again</button>'
    loader.style.pointerEvents='auto'
  }
}
if(query.has('moments')&&!memory)book.open()
else game.launch()
