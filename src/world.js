import {Repairs} from './reweaveWorld.js'
import {SkyVoyage} from './skyVoyage.js'
import {SkySanctum} from './skySanctum.js'
import {Undersea} from './undersea.js'
import {TideVault} from './tideVault.js'
import {GuildHall} from './guildHall.js'
import {guildOf} from './guildLife.js'
import {Denmarks} from './denmarks.js'
import {Quarters} from './quarters.js'
import {HeirloomWorld} from './heirloomWorld.js'
import {auroraState} from './horizonAurora.js'
import {solarEclipse} from './horizonAlmanac.js'
import {AerieWorld} from './aerieWorld.js'
import {TroupeWorld} from './troupeWorld.js'
import {Horizon} from './horizon.js'
import {Garden} from './gardenWorld.js'
import {Vistas} from './vistas.js'
import {Interior} from './inside.js'
import {RoomPeople} from './roomPeople.js'
import {Streets} from './streets.js'
import {Pageantry} from './pageantry.js'
import {WildlifeWorld} from './wildlifeWorld.js'
import {Underworld} from './underworld.js'
import {Harbour} from './harbour.js'
import {Fleet} from './fleet.js'
import {Weir} from './weir.js'
import {Forest} from './forest.js'
import {Region} from './region.js'
import {Fauna} from './fauna.js'
import {Crops} from './crops.js'
import {makeFollow} from './follow.js'
import {createCache} from './cache.js'
import {Damage} from './damage.js'
import { Plots } from './plots.js'
import * as T from 'three'
import {pack,vec,smooth,clamp} from './geometry.js'
import {makeVillage} from './village.js'
import {makeLandmark} from './landmarks.js'
import {makeValley,plan} from './valley.js'
import {makeWildlife} from './wildlife.js'
import {makeLens,orbit} from './lens.js'
import {surfaces} from './surfaces.js'
import {Residents} from './motion.js'
import {Spells} from './spells.js'
import {Enchantment} from './threads.js'
import {architectureStage} from './architectureStage.js'
import {Air} from './air.js'
import {calendar} from './sim.js'

const landmarkTypes=new Set(['castle','chapel','wizard','ruins'])
const focusSize={castle:[3.9,1.86],wizard:[3,2.73],ruins:[1.69,3.08],mill:[2.73,2.8],chapel:[2.43,2.72],market:[1.21,3.12],inn:[1.92,3.02]}
const point=new T.Vector3()
export class World {
  constructor(town,select,hover){
    const renderer=new T.WebGLRenderer({powerPreference:'high-performance',antialias:false,alpha:false})
    this.renderer=renderer
    const gl=renderer.getContext()
    const ext=gl.getExtension('WEBGL_debug_renderer_info')
    const chip=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):''
    const soft=this.soft=/swiftshader|llvmpipe|software/i.test(chip)
    const scene=this.scene=new T.Scene(), camera=this.camera=new T.OrthographicCamera(-25,25,16,-16,.1,120)
    this.orbit=orbit(renderer,camera,soft)
    this.draw=makeLens(renderer,scene,camera,soft)
    this.lens=true
    this.town=town
    renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false
    renderer.shadowMap.type=T.PCFSoftShadowMap
    document.querySelector('#world').appendChild(renderer.domElement)
    renderer.domElement.setAttribute('aria-label','Drag to orbit the town. Scroll to zoom. Shift-drag to pan.')
    renderer.domElement.setAttribute('tabindex','0')
    scene.background=new T.Color('#beded7')
    scene.fog=new T.Fog('#e5e1ca',55,84)
    this.hemi=new T.HemisphereLight(0xe7f1ff,0xf0caad,1.68)
    const sun=this.sun=new T.DirectionalLight(0xffdea8,3.2)
    sun.position.set(-21,27,-8);sun.castShadow=true
    const sz=soft?2048:3072
    sun.shadow.mapSize.set(sz,sz)
    Object.assign(sun.shadow.camera,{left:-26,right:26,bottom:-26,top:26,near:.1,far:86})
    sun.shadow.normalBias=.022;sun.shadow.bias=-.000105
    this.fill=new T.DirectionalLight(0xffe7c8,.68)
    this.fill.position.set(8,14,18)
    scene.add(this.hemi,sun,this.fill)
    this.map=plan(town.seed)
    this.materials=surfaces(town.seed)
    const valley=this.valley=makeValley(this.map)
    for(const c of valley.parent.children.slice(0,7)){
      if(c.isMesh && !c.isInstancedMesh && c!==valley.ground && c!==valley.canopy)this.materials.apply(c.material,'stone')
    }
    this.materials.apply(valley.ground.material,'grass')
    this.materials.apply(valley.canopy.material,'leaf')
    scene.add(valley.parent)
    for(const c of valley.horizon.children)if(c.isMesh&&c.name!=='The Glass River')this.materials.apply(c.material,c.material.map?'leaf':'grass')
    this.forest=new Forest(scene,this.map,valley,town,this.materials)
    this.weir=new Weir(scene,this.map,town)
    this.weir.root.userData={key:'environment',kind:'weir'}
    this.materials.apply(this.weir.frame.material)
    this.materials.apply(this.weir.gate.material)
    this.region=new Region(scene,this.map,town)
    this.region.entries.forEach(root=>root.traverse(o=>{if(o.isMesh && o.material?.isMeshLambertMaterial && !o.material.emissive?.getHex())this.materials.apply(o.material)}))
    this.fauna=new Fauna(scene,this.map,town)
    this.crops=new Crops(scene,this.map,town)
    this.plots=new Plots(scene,this.map,valley)
    this.quarters=new Quarters(this)
    this.denmarks=new Denmarks(this)
    this.forest.cleared=(x,z,margin)=>this.quarters.cleared(x,z,margin)||this.denmarks.cleared(x,z,margin)
    for(const stand of this.plots.meadows.values()){
      for(const child of stand.children)this.materials.apply(child.material,child.material.map?'leaf':'walls')
    }
    this.quay=new T.Group()
    this.quay.userData.kind='port'
    this.scene.add(this.quay)
    this.harbour=new Harbour(scene,this.map,town,this.materials)
    this.fleet=new Fleet(scene,this.map,town,this.harbour)
    this.below=false;this.atSea=false
    this.wildlife=makeWildlife(town.seed,this.map.height,this.map.riverX,this.map.waterLevel)
    scene.add(this.wildlife)
    this.spells=new Spells(scene,this.map);this.air=new Air(scene,this.map,valley)
    scene.userData.air=this.air.uniforms
    this.enchantment=new Enchantment(scene)
    this.buildings=new Map();this.residents=new Residents(scene,this.map,town)
    this.visualTime=0;this.simTime=0;this.night=0;this.selected=null;this.changed=true
    this.damage=new Damage(scene,this.map,valley,town)
    const walk=this.map.walkY
    this.map.walkY=(x,z)=>walk(x,z)+this.damage.offset(x,z)
    this.vistas=new Vistas(this)
    this.repairs=new Repairs(this)
    this.sky=new SkyVoyage(this)
    this.sync();this.controls(select,hover);this.follow=makeFollow(this)
    this.streets=new Streets(scene,this.map,town,this.materials,this.damage,this.residents.streets)
    this.pageantry=new Pageantry(scene,this.map,town)
    this.wilds=new WildlifeWorld(scene,this.map,town)
    this.horizon=new Horizon(scene,town)
    this.garden=new Garden(scene,this.map,town,this.materials)
    this.orchard=new HeirloomWorld(this)
    this.aerie=new AerieWorld(scene,this.map,town)
    this.troupe=new TroupeWorld(scene,this.map,town)
    this.cachedDraw=this.soft?createCache(this):null
    this.timeWeather()
  }
  sync(){
    const {town,map}=this
    const all=town.buildings
    let changed=false
    for(const b of all){
      const {id,type,level}=b,era=architectureStage(town,b)
      if(!map.slots[id]) continue
      const old=this.buildings.get(id)
      if(old && old.userData.level===level && old.userData.era===era) continue
      if(id.startsWith('cottage-'))this.plots.clear(id)
      const [x,z,r]=map.slots[id]
      const seed=town.seed+'-'+id
      const model=pack(landmarkTypes.has(type)?makeLandmark(type,seed,level,era):makeVillage(type==='cottages'?'cottage':type,seed,level,era))
      model.position.set(x,map.height(x,z)-.018,z);model.rotation.y=r
      model.userData={id,key:'building:'+id,level,era,kind:'building',type}
      model.traverse(o=>{ if(o.isMesh && o.material && !Array.isArray(o.material)&&o.material.vertexColors && !o.material.emissive?.getHex())this.materials.apply(o.material) })
      this.scene.add(model);this.buildings.set(id,model)
      if(old){old.removeFromParent();old.traverse(o=>{if(o.geometry&&o.material.vertexColors)o.geometry.dispose()});if(this.orbit.tracking===old)this.focus('building:'+id)}
      changed=true
    }
    if(this.repairs.sync(town))changed=true
    const built=this.quarters.sync(town)
    if(this.denmarks.sync(town)||built){
      changed=true
      this.valley.clearSites(this.forest.cleared)
      this.forest.clock=-1
    }
    if(changed){
      const chimneys=[],ticks=[],glow=[]
      this.buildings.forEach(model=>{
        model.updateWorldMatrix(true,true)
        model.traverse(o=>{
          if(o.userData.tick)ticks.push(o.userData.tick)
          if(o.userData.smoke)chimneys.push(o.getWorldPosition(vec()))
          if(o.material?.emissive?.getHex())glow.push(o.material)
        })
      })
      this.air.setChimneys(chimneys);this.ticks=ticks;this.glow=glow
      this.renderer.shadowMap.needsUpdate=true
    }
    this.residents.sync(town);this.damage.sync(town)
    this.targets=[...this.sky.targets,this.weir.root,...this.buildings.values(),...this.quarters.entries.values(),...this.denmarks.entries.values(),...this.residents.entries.values(),...this.region.entries.values()]
    // Keep a person in view after a shift change, even when the next place
    // uses a different 3D scene. Dragging away releases the tracked model.
    const follow=this.following
    if(follow&&follow.model===this.orbit.tracking){
      const p=town.people.find(p=>p.id===follow.id)
      const place=p&&this.locationOf(p)
      if(!p){this.following=null;this.orbit.reset()}
      else if(place!==follow.place||this.room&&(this.room.loft!==this.upstairs(p))){
        this.focus('person:'+p.id,follow.cinematic)
      }else if(this.room){
        this.roomPeople.update(this.visualTime,0,town)
        if(follow.model!==this.roomPeople.entries.get(p.id))this.focus('person:'+p.id,follow.cinematic)
      }
    }else this.following=null
    this.changed=true
  }
  locationOf(person){
    const guild=guildOf(this.town,person.id)
    return person.insideId||person.chamberId||person.flightId||(guild?'guild-'+guild:null)
  }
  upstairs(person){
    return !!this.town.indoors.present[person.insideId]?.some(row=>row.id===person.id&&row.upstairs)
  }
  loftPage(index=0){
    if(!this.room?.loft)return
    const sleepers=this.town.indoors.present[this.room.id]?.filter(row=>row.upstairs)||[]
    const beds=this.room.stops.filter(spot=>spot.bed).length
    this.room.pageSize=beds
    this.room.pages=Math.max(1,Math.ceil(sleepers.length/beds))
    this.room.loftIndex=Math.max(0,Math.min(index,this.room.pages-1))
    this.roomPeople.update(this.visualTime,0,this.town)
    this.changed=true
  }
  get viewCamera(){return this.vistas.active?this.vistas.camera:this.camera}
  vista(id){
    this.setLayer(false)
    this.orbit.reset()
    this.vistas.enter(id)
  }
  setLayer(below,roomId=null,loft=false){
    if(this.vistas.active)this.vistas.exit()
    if(roomId==='ruins'){below=true;roomId=null}
    const atSea=below==='sea'
    below=Boolean(below)
    const guild=roomId?.startsWith('guild-')&&this.town.guilds?.[roomId.slice(6)]
    const place=roomId&&(guild?.open||roomId==='vault'||roomId==='sanctum'||this.town.buildings.find(b=>b.id===roomId))
    if(roomId&&!place)return
    loft=!!(loft&&(place?.type==='cottage'||roomId==='cottages'))
    if(atSea===this.atSea&&below===this.below&&roomId===(this.room?.id??null)&&(!this.room||!!this.room.loft===loft))return
    if(this.room){
      this.roomPeople.dispose();this.room.dispose()
      this.roomPeople=this.room=null
    }
    if(roomId){
      const Room=guild?GuildHall:roomId==='vault'?TideVault:roomId==='sanctum'?SkySanctum:Interior
      this.room=new Room(this.town,roomId,loft)
      this.roomPeople=new RoomPeople(this.room,this.town)
      if(loft)this.loftPage()
    }
    if(atSea&&!this.undersea)this.undersea=new Undersea(this.town)
    if(below&&!atSea&&!this.depths){
      this.depths=new Underworld(this.town)
    }
    this.below=below;this.atSea=atSea
    this.orbit.layer(below,!!roomId,atSea)
    this.renderer.shadowMap.needsUpdate=true
    this.changed=true
    document.body.classList.toggle('underground',below)
    document.body.classList.toggle('at-sea',atSea)
    document.body.classList.toggle('indoors',!!roomId)
    this.renderer.domElement.setAttribute('aria-label',roomId?'Inside '+this.room.building.name+'. Drag to rotate, pinch or scroll to zoom.':atSea?'The Sunless Sea. Drag to orbit, select an island or follow the ferry.':below?'The ruins below. Drag to orbit and scroll to zoom.':'Drag to orbit the town. Scroll to zoom. Shift-drag to pan.')
  }
  get(key){
    if(!key)return null
    if(this.sky?.anchors.has(key))return this.sky.anchors.get(key)
    if(key.startsWith('instrument:'))return this.room?.exhibits?.get(key.slice(11))
    if(key==='ferry')return this.undersea?.boat
    if(key.startsWith('isle:'))return this.undersea?.sites.get(key.slice(5))
    if(key.startsWith('den:'))return this.denmarks.entries.get(key.slice(4))
    if(key.startsWith('treasure:'))return this.room?.exhibits?.get(key.slice(9))
    if(key.startsWith('expedition:'))return this.depths?.parties.get(+key.slice(11))
    if(key.startsWith('quarter:'))return this.quarters.entries.get(key.slice(8))
    if(key.startsWith('junction:'))return this.depths?.junctions?.get(key.slice(9))
    if(key.startsWith('chamber:'))return this.depths?.rooms.get(key.slice(8))
    if(key.startsWith('fruit:'))return this.orchard.entries.get(key.slice(6))
    if(key.startsWith('herd:'))return this.wilds.entries.get(key.slice(5))
    if(key==='port')return this.quay
    if(key.startsWith('harbour:'))return this.harbour.entries.get(key.slice(8))
    if(key.startsWith('ship:'))return this.fleet.entries.get(key.slice(5))
    if(key.startsWith('aerie:'))return this.aerie.entries.get(key.slice(6))
    if(key==='troupe')return this.troupe.root
    if(key==='garden')return this.garden.root
    if(key==='environment')return this.weir.root
    if(key.startsWith('neighbor:'))return this.region.entries.get(key)
    if(key.startsWith('traveler:'))return this.region.travelers.get(+key.slice(9))
    if(key.startsWith('building:'))return this.buildings.get(key.slice(9))
    return this.residents.entries.get(key)
  }
  event(e){
    const id=e.spell==='harvest'||e.spell==='bloom'?'farm':e.spell==='ward'?'castle':e.buildingId
    const at=this.buildings.get(id)
    if(e.thread)this.enchantment.event(e,this)
    if(at&&(e.spell||e.type==='growth')){
      const p=at.position.clone()
      if(id==='farm')p.set(12,.1,3.5)
      this.spells.cast(e.spell||'growth',p)
    }
  }
  focus(key,cinematic=false){
    this.following=null
    if(key.startsWith('instrument:')){
      this.setLayer(false,'sanctum')
      const model=this.get(key)
      if(!model)return false
      const id=model.userData.id
      this.orbit.focus(model,({sphere:0,atlas:.77,voices:.67,organ:1.25})[id],({sphere:7.4,atlas:9.1,voices:9.2,organ:7.7})[id],cinematic)
      this.orbit.face(id==='organ'?.31:.16,id==='sphere'?.29:.39)
      this.changed=true;return true
    }
    if(key.startsWith('treasure:')){
      this.setLayer(false,'vault')
      const model=this.get(key)
      if(!model)return false
      this.orbit.focus(model,.43,8.1,cinematic)
      this.orbit.face(.09,.37)
      this.changed=true;return true
    }
    if(key.startsWith('room:')){
      this.setLayer(false,key.slice(5))
      this.orbit.reset()
      return !!this.room
    }
    const person=key.startsWith('person:')&&this.town.people.find(p=>p.id===+key.slice(7))
    const remember=()=>{
      if(person&&this.orbit.tracking)this.following={id:person.id,model:this.orbit.tracking,place:this.locationOf(person),cinematic}
    }
    if(person?.flightId)key='aerie:'+person.flightId
    const guild=person&&guildOf(this.town,person.id)
    if(person?.insideId||guild){
      this.setLayer(false,person.insideId||'guild-'+guild,person.insideId&&this.upstairs(person))
      if(this.room.loft){
        const i=this.town.indoors.present[person.insideId].filter(r=>r.upstairs).findIndex(r=>r.id===person.id)
        this.loftPage(Math.floor(i/this.room.pageSize))
      }
      this.roomPeople.update(this.visualTime,0,this.town)
      const model=this.roomPeople.entries.get(person.id)
      if(model)this.orbit.focus(model,.58,6.7,cinematic)
      else this.orbit.reset()
      remember()
      return true
    }
    if(person?.chamberId){
      const group=this.town.depths.locals.find(p=>p.chamberId&&p.memberIds.includes(person.id))
      if(group)key='expedition:'+group.id
    }
    this.setLayer(key==='ferry'||key.startsWith('isle:')?'sea':key.startsWith('junction:')||key.startsWith('chamber:')||key.startsWith('expedition:'))
    if(this.atSea)this.undersea.update(this.visualTime,0,this.town)
    else if(this.below)this.depths.update(this.visualTime,0,this.town)
    else{this.harbour.update(this.visualTime,0,this.town);this.fleet.update(this.visualTime,0,this.town)}
    if(this.sky.anchors.has(key))this.sky.update(this.visualTime,this.town,this.night)
    if(key.startsWith('fruit:'))this.orchard.update(this.visualTime,this.town)
    if(key.startsWith('traveler:'))this.region.update(this.visualTime,0,this.town)
    if(person&&!this.below)this.residents.update(this.simTime,0,this.town)
    const m=this.get(key)
    if(!m||(!m.visible&&!person))return false
    if(key==='port'){
      const xs=[...this.harbour.entries.values()].map(g=>g.position.x)
      this.quay.position.set((Math.min(...xs)+Math.max(...xs))*.5,.2,xs.length>2?14.8:13.8)
    }
    const site=m.userData.kind==='building'&&this.repairs.entries.get(m.userData.id)
    const willow=cinematic&&key==='building:cottages'
    const [offset,magnification]=willow?[2.05,5.11]:site?[site.roof-.52,3.94]:
      key==='whale'?[.82,2.37]:key==='calf'?[.27,3.76]:key==='airship'?[.73,5.33]:
      key==='skycity'?[2.15,4.46]:key==='skyport'?[.55,2.69]:
      key==='port'?[1.3,this.harbour.entries.size>3?1.36:1.66]:
      key.startsWith('fruit:')?[m.userData.stage==='lost'?.22:Math.max(.51,1.23*m.scale.y),5.2]:
      key.startsWith('herd:')?[.62,4.9]:
      key.startsWith('ship:')?[2.05,3.45]:
      key.startsWith('expedition:')?[.59,4.35]:
      key.startsWith('isle:')?[1.42,2.71]:
      key.startsWith('den:')?[m.userData.site.size*1.24,Math.min(8,5.8/m.userData.site.size)]:
      key==='ferry'?[.58,4.13]:
      key.startsWith('quarter:')?[1.65,1.8]:
      key.startsWith('junction:')?[.9,4]:
      key.startsWith('chamber:')?[1.1,2.65]:
      key==='harbour:lighthouse'?[2.7,2.55]:
      key.startsWith('harbour:')?[1.45,3.15]:
      key==='aerie:spire'?[3.3,2.85]:key.startsWith('aerie:')?[.35,4.1]:key==='troupe'?[1.26,4.3]:
      key==='garden'?[1.4,2.52]:key==='environment'?[.05,2.39]:key.startsWith('neighbor:')?[1.72,1.66]:key.startsWith('traveler:')?[1,3.68]:m.userData.kind==='building'?(focusSize[m.userData.id]||[1.52,3.67]):key==='monster'?m.userData.species==='spider'?[.67,5.4]:[1.44,3.73]:[.72,5.2]
    this.orbit.focus(m,offset,magnification,cinematic)
    if(site||willow)this.orbit.face(m.rotation.y+.27,.64)
    if(key==='whale'||key==='calf')this.orbit.face(.31,.39)
    if(key==='skycity')this.orbit.face(-.33,.39)
    if(key==='skyport'||key==='airship')this.orbit.face(.42,.34)
    if(key.startsWith('den:'))this.orbit.face(m.userData.site.yaw??.16,m.userData.site.pitch??.55)
    if(key==='monster'&&m.userData.species==='spider'&&m.position.x<0)this.orbit.face(1.29,.54)
    remember();this.changed=true;return true
  }
  screen(obj,height=0) {
    obj.getWorldPosition(point);point.y+=height;point.project(this.viewCamera)
    return [(point.x+1)*.5*innerWidth,(1-point.y)*.5*innerHeight]
  }
  hit(x,y){
    const r=new T.Raycaster()
    r.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},this.viewCamera)
    const close=[]
    const targets=this.room?.exhibits?this.room.exhibits.values():
      this.room?this.roomPeople.entries.values():
      this.atSea?[...this.undersea.sites.values(),this.undersea.boat]:
      this.below?[...this.depths.rooms.values(),...this.depths.junctions.values(),...this.depths.parties.values()]:[...this.targets,...this.orchard.entries.values(),...(this.vistas.memory?.figures||[]),this.garden.root,this.troupe.root,...this.aerie.entries.values(),...this.region.travelers.values(),...this.harbour.entries.values(),...this.fleet.entries.values(),...this.wilds.entries.values()]
    for(const m of targets){
      if(!m.visible)continue
      const {kind}=m.userData
      const [u,v]=this.screen(m,kind==='building'?2:.59)
      const pixels=innerHeight/(2*this.viewCamera.top)
      const radius=kind==='instrument'?3.1:kind==='whale'?8:kind==='skyport'||kind==='calf'?5:kind==='troupe'?5:kind==='aerie'?6:kind==='garden'?8:kind==='herd'?3.8:kind==='chamber'?8:kind==='junction'?4:kind==='isle'?9:kind==='ferry'?4.5:kind==='den'?4.5:kind==='treasure'?2.1:kind==='quarter'?12:kind==='ship'?5.7:kind==='harbour'?7:kind==='weir'?4.1:kind==='neighbor'?8.7:kind==='building'?9.56:kind==='monster'?4:1.6
      if(this.vistas.active||Math.abs(u-x)<pixels*radius&&Math.abs(v-y)<pixels*radius)close.push(m)
    }
    const hits=r.intersectObjects(close)
    for(const hit of hits){
      let m=hit.object
      if(m.isSprite||m.material?.transparent)continue
      while(m&&!m.userData.key)m=m.parent
      if(m&&m.visible)return m
    }
    if(this.vistas.active)return null
    for(const m of close){
      if(m.userData.kind==='building'||m.userData.kind==='quarter')continue
      const [u,v]=this.screen(m,.51)
      if(Math.hypot(u-x,v-y)<Math.max(9,innerHeight/this.camera.top*.23))return m
    }
    return null
  }
  controls(select,hover){
    const el=this.renderer.domElement, points=new Map()
    let dragged=false,travel=0,prevHit=0,tap=null
    el.addEventListener('contextmenu',e=>e.preventDefault())
    el.addEventListener('pointerdown',e=>{
      points.set(e.pointerId,[e.clientX,e.clientY]);el.setPointerCapture(e.pointerId)
      if(points.size===1){dragged=false;travel=0;tap=[e.clientX,e.clientY]}else dragged=true
      hover(null);el.style.cursor='grabbing'
    })
    el.addEventListener('pointermove',e=>{
      const x=e.clientX,y=e.clientY,pt=points.get(e.pointerId)
      if(!pt){
        if(e.pointerType==='mouse'&&performance.now()-prevHit>60){
          prevHit=performance.now()
          const target=this.hit(x,y)
          el.style.cursor=target?'pointer':'grab';hover(target,x,y)
        }
        return
      }
      const dx=x-pt[0],dy=y-pt[1],ctrl=this.vistas.active?this.vistas:this.orbit
      travel+=Math.hypot(dx,dy);if(travel>4)dragged=true
      if(points.size>=2){
        const other=Array.from(points).find(([id])=>id!==e.pointerId)[1]
        const dist=(x,y)=>Math.hypot(other[0]-x,other[1]-y)
        ctrl.magnify(dist(x,y)/Math.max(dist(...pt),1));ctrl.pan(dx*.5,dy*.5)
      }else if(dragged){
        if(e.shiftKey||e.buttons===2||e.buttons===4||this.panMode||(e.pointerType==='touch'&&ctrl.zoom>1.5))ctrl.pan(dx,dy)
        else ctrl.turn(dx,dy)
      }
      points.set(e.pointerId,[x,y]);this.changed=true
    })
    el.addEventListener('pointerleave',()=>hover(null))
    el.addEventListener('pointercancel',e=>{points.delete(e.pointerId);dragged=true})
    el.addEventListener('pointerup',e=>{
      points.delete(e.pointerId)
      if(!dragged&&tap&&e.button===0)select(this.hit(...tap))
      el.style.cursor='grab';tap=null
    })
    el.addEventListener('wheel',e=>{e.preventDefault();(this.vistas.active?this.vistas:this.orbit).magnify(Math.exp(-clamp(e.deltaY,-150,150)*.00195));this.changed=true},{passive:false})
  }
  timeWeather(){
    const {town,sun,hemi,fill,scene}=this,{season,hour,minute}=calendar(town), h=hour+minute/60
    const {sunrise,sunset}=town.climate.today
    const day=smooth(sunrise-1.65,sunrise+.55,h)*(1-smooth(sunset-1.05,sunset+1.72,h)),night=Math.max(1-day,solarEclipse(town).darkness)
    const arc=clamp((h-sunrise)/(sunset-sunrise))
    const angle=.5-Math.round(arc*(this.soft?9:26))/(this.soft?9:26)
    if(this.sunArc!==angle){
      this.sunArc=angle
      sun.position.set(-25*Math.sin(angle*2.78),24+Math.cos(angle*2.83)*12,-8)
      this.renderer.shadowMap.needsUpdate=true
    }
    const dusk=Math.sin(day*Math.PI),rain=['Rain','Storm'].includes(town.weather)?1:0
    this.night=night
    hemi.color.set(0xc7e4ff).lerp(new T.Color(0x98aded),night)
    hemi.groundColor.set(0xffdab4).lerp(new T.Color(0x9c89a9),night)
    const north=night>.75?auroraState(town).strength:0
    if(north>.03)hemi.color.lerp(new T.Color(0x66ffe0),.41*north)
    hemi.intensity=1.48-.61*night+.26*rain+.18*north
    sun.color.set(0xffe8bf).lerp(new T.Color(0xff9c55),clamp(dusk*.84+.26*Math.abs(angle*2))).lerp(new T.Color(0x8799ed),night**3)
    sun.intensity=(3.72-3.01*night)*(1-rain*.53)
    fill.intensity=.79-.47*night;fill.color.set(0xffeddd).lerp(new T.Color(0x819edc),night)
    const far=smooth(.84,.43,this.orbit.zoom)
    const mist=town.weather==='Mist'
    scene.fog.color.set(0xe6ddbc).lerp(new T.Color(0xffc391),dusk*.83).lerp(new T.Color(0x273461),night)
    scene.fog.near=(mist?38:54)+far*8;scene.fog.far=(mist?74:84)+far*18
    if(this.vistas.active){
      const focus=this.vistas.distance
      scene.fog.color.set(0x869b9f).lerp(new T.Color(0xac8778),dusk*.83).lerp(new T.Color(0x223552),night)
      scene.fog.near=mist?Math.max(3,focus*.46):Math.max(10,focus*1.15)
      scene.fog.far=scene.fog.near+(mist?28:63)+focus*.23
    }
    scene.background.copy(scene.fog.color)
    for(const m of this.glow)m.emissiveIntensity=.36+night*.83
    if(this.materials.season(season,town.climate))this.renderer.shadowMap.needsUpdate=true
    this.info={season,hour,weather:town.weather}
  }
  frame(dt,speed){
    const {town}=this,simDt=dt*speed
    this.simTime+=simDt
    this.visualTime+=dt*(speed>0?Math.min(1.7,Math.sqrt(speed)):0)
    const time=this.visualTime
    if(!this.below&&!this.room)this.sky.update(time,town,this.night)
    if(!this.below&&!this.room)this.aerie.update(time,simDt,town,this.night,this.info.season)
    this.orbit.step(dt)
    if(this.vistas.wagon)this.region.update(time,simDt,town)
    if(this.vistas.active&&this.vistas.ship)this.fleet.update(time,simDt,town)
    if(this.vistas.active)this.vistas.step(dt)
    // While reading a paused ledger, redraw only when the lens, scene,
    // drawing buffer or camera changes. The orbit still eases to its mark.
    if(!speed&&!this.xr?.presenting){
      const el=this.renderer.domElement
      const view=[el.width,el.height,...this.viewCamera.matrixWorld.elements,...this.viewCamera.projectionMatrix.elements]
      const same=this.idleView&&view.every((n,i)=>Math.abs(n-this.idleView[i])<1e-6)
      if(!this.changed&&same&&this.idleLens===this.lens&&this.idleObject===this.orbit.tracking)return
      this.idleView=view;this.idleLens=this.lens;this.idleObject=this.orbit.tracking
    }else this.idleView=null
    this.changed=false
    this.timeWeather()
    if(this.room){
      if(this.room.loft&&this.roomPeople.tick!==town.tick)this.loftPage(this.room.loftIndex)
      const exhibit=this.room.exhibits&&this.orbit.tracking?.userData?.key
      if(this.room.update(time,speed?dt:0,town)){
        this.renderer.shadowMap.needsUpdate=true
        if(exhibit&&/^(treasure|instrument):/.test(exhibit)&&this.get(exhibit)!==this.orbit.tracking)this.focus(exhibit)
      }
      this.roomPeople.update(time,speed?dt:0,town)
      if(this.orbit.tracking&&!this.orbit.tracking.parent)this.orbit.reset()
      this.draw(.67,this.lens,this.room.scene)
      return
    }
    if(this.below){
      const layer=this.atSea?this.undersea:this.depths
      if(layer.update(time,speed?dt:0,town))this.renderer.shadowMap.needsUpdate=true
      if(this.orbit.tracking&&!this.orbit.tracking.parent)this.orbit.reset()
      this.draw(1,this.lens,layer.scene)
      return
    }
    const quayState=town.harbour.buildings.map(b=>b.level+':'+Math.floor(4*b.progress)).join(',')
    if(this.quayState!==quayState){this.renderer.shadowMap.needsUpdate=true;this.quayState=quayState}
    this.horizon.update(time,town,this.viewCamera,this.night)
    this.troupe.update(time,speed?dt:0,town,this.night)
    this.garden.update(time,speed?dt:0,town,this.night,this.info.season)
    this.orchard.update(time,town)
    this.streets.update(time,dt,town,this.night,this.info.season)
    this.pageantry.update(time,speed?dt:0,town,this.night,this.info.season)
    this.wilds.update(time,simDt,town,this.night,this.info.season)
    this.harbour.update(time,dt,town)
    if(!this.vistas.ship)this.fleet.update(time,simDt,town)
    if(this.orbit.tracking?.userData.kind==='ship'&&!this.orbit.tracking.visible)this.orbit.reset()
    this.residents.update(this.simTime,simDt,town)
    this.fauna.update(time,simDt,town);this.crops.update(time,simDt,town);if(!this.vistas.wagon)this.region.update(time,simDt,town)
    this.follow(time,dt)
    this.valley.flow(time,town);this.wildlife.userData.tick(time,simDt)
    if(this.lastDam!==town.ecology.dam || this.lastSeason!==this.info.season){
      this.renderer.shadowMap.needsUpdate=true
      this.lastDam=town.ecology.dam
      this.lastSeason=this.info.season
    }
    this.weir.update(time,dt,town)
    this.forest.update(time,dt,town)
    this.quarters.update(time,town,this.night)
    this.denmarks.update(time,town,this.night)
    this.repairs.update(time,speed?dt:0,town,this.night)
    for(const tick of this.ticks)tick(time,dt*Math.min(1.7,speed),town)
    this.spells.update(time,dt,town);this.air.update(time,dt,this.night,town.weather,this.info.season,this.viewCamera)
    if(this.orbit.tracking&&!this.orbit.tracking.parent)this.orbit.reset()
    this.damage.update(time,dt,town)
    this.enchantment.update(speed?dt:0)
    if(this.xr?.presenting){this.xr.draw();return}
    if(this.vistas.active)this.draw(this.night,this.lens,this.scene,this.vistas.camera)
    else (this.cachedDraw||this.draw)(this.night,this.lens)
  }
}
