import {flightViews} from './skyRoute.js'
import {lessonTheatre} from './lessonTheatre.js'
import {terrace} from './terrace.js'
import {voyage} from './fleet.js'
import * as T from 'three'
import {vec,clamp} from './geometry.js'

// Scenic viewpoints are in world coordinates. Street starts reference the
// actual seeded road graph and share its bridge and stair surface heights.
export const scenes=[
  {id:'shore',name:'Across the water',from:[5.5,10.5,37],at:[-1,6.25,-2],fov:35},
  {id:'square',name:'Market fountain',node:'south',at:[.42,2.51,.75],fov:64},
  {id:'crossing',name:'The Glass Bridge',from:[-10.28,1.05,10.1],at:[-10.06,1.2,2.08],fov:46},
  {id:'falls',name:'Whitewater Falls',from:[-11.25,2.98,7.93],at:[-10.56,2.16,-5],fov:49},
  {id:'inn',name:'The Gilded Hare',node:'eastStalls',at:[5.94,2.76,-2.55],fov:67},
  {id:'highkeep',name:'The Royal Steps',node:'highCross',at:[-1.35,4.77,-7.95],fov:62},
  {id:'mill',name:'The barley road',node:'hives',at:[13,2.94,-3.75],fov:52},
  {id:'spire',name:'Above the spires',from:[-12.6,14.9,12.1],at:[.15,6.34,-5.1],fov:43},
  {id:'glass',name:'The glass gardens',from:[-13.45,6.86,28.15],at:[-16.9,1.48,18.25],fov:44},
  {id:'quay',name:'The fishing quay',from:[10,6.94,28.16],at:[15.82,1.74,13.79],fov:44},
  {id:'gates',name:'Elder Ruins',node:'rune',at:[-17.25,2.42,-6.15],fov:67},
  {id:'aerie',name:'The dragon watch',from:[5.48,12.32,-.76],at:[14.65,7.2,-13.05],fov:44}
]
// Event viewpoints use the same lens but need not be part of the street tour.
export const specialViews=[
  ...flightViews,
  {id:'lesson',name:'The teaching court',from:[.09,1.49,4.05],at:[0,1,0],fov:38},
  {id:'recollection',name:'The bell garden',from:[.14,.974,2.56],at:[0,.768,0],fov:39},
  {id:'yearbook',name:'The high overlook',from:[12.7,21.9,33.1],at:[-.2,2.53,-.24],fov:36},
  {id:'orrery',name:'The Starfall Orrery',from:[-4.48,7.31,-1.07],at:[0,6.58,-.112],fov:46},
  {id:'lilies',name:'The lily pool',from:[-13.17,.57,-4.18],at:[-13.32,.151,-5.69],fov:45},
  {id:'borealis',name:'The northern lights',from:[-11.8,7.3,24.6],at:[-4.85,11.3,-7.95],fov:48},
  {id:'eclipse',name:'The crown of Highkeep',from:[4.93,4.72,24.5],at:[-1.35,13.1,-7.95],fov:44},
  {id:'lanterns',name:'River of wishes',from:[-8.65,1.66,9.7],at:[-10.05,.42,2.8],fov:43},
  {id:'clock',name:'The celestial clock',from:[.17,4.73,3.69],at:[0,4.49,1.36],fov:43}
]
export function streetDirections(node,angle){
  return node.edges.filter(n=>!n.port&&!n.stage).map(n=>{
    const dx=n.x-node.x,dz=n.z-node.z
    const bearing=Math.atan2(dx,-dz)
    const relative=Math.atan2(Math.sin(bearing-angle),Math.cos(bearing-angle))
    return {node:n,bearing,relative}
  }).sort((a,b)=>Math.abs(a.relative)-Math.abs(b.relative))
}
const highway={bridgeWest:'West abutment',bridgeEast:'East abutment',bridge:'The Glass Bridge',wood:'Willow Row',willow:'Willow Row',cottages:'Willow House',highCross:'High Street',court:'The Royal Steps',castle:'Highkeep',well:'The village well',smithy:'The smithy',mill:'The windmill',grain:'Barley road',wizard:'Starfall Tower',ruins:'Elder Ruins',dock:'The shore',inn:'The Gilded Hare',chapel:'Chapel of Dawn',farm:'The farmstead',west:'West gate',east:'East gate',ribbons:'Ribbon Row',market:'Market fountain',forgeCross:'Smithy Lane',green:'The village green',river:'The reed beds',forest:'The coppice',westStalls:'West market',eastStalls:'East market',lane:'Cottage lane',bank:'West bank',south:'Market fountain',gate:'The south gate',eastRoad:'East road',hives:'The hives',chapelGate:'Chapel walk',ridge:'King’s rise',fruit:'Apple market',tower:'Tower path',steps:'The Royal Steps',hall:'Town square',poolWest:'The fountain',poolEast:'The fountain',eastCross:'East market',barley:'Barley road',turn:'The green',courtyard:'Inner court',innBack:'Brewery lane',windward:'Windward road',meadow:'South meadow',fork:'The crossroads',bend:'Shore lane',quay:'The shore',millGate:'Mill gate',ale:'Brewers’ walk',hedge:'Chapel garden',north:'North road',barn:'The barn',rune:'Old stones',orchard:'Orchard lane',stallCorner:'Market lane',garden:'Rose lane',hops:'Hop field'}
export const streetName=n=>highway[n.name]||'The high road'

export class Vistas{
  constructor(world){
    this.world=world
    this.camera=new T.PerspectiveCamera(40,1,.056,650)
    this.active=false
    this.position=vec()
    this.direction=vec()
    this.graph=world.residents.streets
    this.zoom=1
  }
  get title(){return this.inStalls?'The puppet stage':this.flight?.name||this.customName||(this.node?streetName(this.node):this.site?.name)}
  get id(){return this.basket?'basket-'+this.basket:this.fruit?'fruit-'+this.fruit:this.wagon?'wagon-'+this.wagon:this.ship?'voyage-'+this.ship:this.flight?'flight-'+this.flight.id:this.node&&this.site.node!==this.node.name?'lane-'+this.node.name:this.site?.id}
  stageOpen(){
    const hour=(this.world.town.time*24+8)%24
    return this.world.town.troupe.present&&hour>12.33&&hour<22.8
  }
  stalls(){
    // The players take over the fountain approach while they are in town.
    // Stand just behind the audience with a line of sight to the stage.
    const [x,z]=this.world.map.warp(1.65,8.59)
    return vec(x,1.88,z)
  }
  altitude(x,z){return this.world.map.walkY(x,z)+1.205}
  place(node){return vec(node.x,this.altitude(node.x,node.z),node.z)}
  enter(id){
    const street=id?.startsWith('lane-')&&this.graph.nodes.find(n=>!n.port&&!n.stage&&n.name===id.slice(5))
    this.flight=id?.startsWith('flight-')&&this.world.town.aerie.drakes.find(d=>d.id===id.slice(7)&&d.age>=0)
    this.fruit=id?.startsWith('fruit-')?id.slice(6):null
    if(this.fruit)this.world.orchard.update(this.world.visualTime,this.world.town)
    this.wagon=id?.startsWith('wagon-')?Number(id.slice(6)):null
    if(this.wagon)this.world.region.update(this.world.visualTime,0,this.world.town)
    this.ship=id?.startsWith('voyage-')&&this.world.fleet&&id.slice(7)
    this.memory?.dispose()
    this.basket=id?.startsWith('basket-')?id.slice(7):null
    if(this.basket)id='recollection'
    this.memory=id==='lesson'?lessonTheatre(this.world):id==='recollection'?terrace(this.world,this.basket):null
    if(!this.memory)this.basket=null
    if((id==='recollection'||id==='lesson')&&!this.memory)id='square'
    const special=specialViews.find(s=>s.id===id)
    const site=this.site=this.ship?scenes.find(s=>s.id==='quay'):this.flight?scenes.at(-1):special||scenes.find(s=>s.id===id)||(street?scenes[1]:scenes[0])
    this.active=true;this.fov=site.fov
    this.trip=null
    this.node=street||this.graph.named[site.node]||null
    this.customName=street?null:site.name
    this.position.copy(this.node?this.place(this.node):vec(...site.from))
    const at=street?this.place(street.edges[0]):vec(...site.at)
    if(this.memory){
      this.customName=this.memory.title
      this.position.add(this.memory.root.position);at.add(this.memory.root.position)
    }
    if(site.id==='clock'||site.id==='orrery'){
      const keep=this.world.buildings.get(site.id==='clock'?'castle':'wizard')
      keep.localToWorld(this.position);keep.localToWorld(at)
    }
    this.inStalls=false
    if(this.node?.name==='south'&&this.stageOpen()){
      this.position.copy(this.stalls())
      const [x,z]=this.world.map.warp(1.604,5.698)
      at.set(x,1.5,z)
      this.inStalls=true
    }
    const d=at.sub(this.position)
    this.distance=Math.max(2.3,d.length())
    this.yaw=this.azimuth=Math.atan2(d.x,-d.z)
    this.tilt=this.elevation=Math.asin(d.y/d.length())+(street?.07:0)
    if(this.flight){
      this.yaw=this.azimuth=0
      this.tilt=this.elevation=-.4
      this.fov=47;this.distance=7.75
    }
    if(site.sky){
      this.world.sky.update(this.world.visualTime,this.world.town,this.world.night)
      this.yaw=this.azimuth=this.tilt=this.elevation=0
    }
    if(this.ship||this.wagon||this.fruit){
      this.yaw=this.azimuth=0;this.tilt=this.elevation=0;this.fov=40
    }
    this.zoom=this.magnitude=1
    this.step(4)
    document.body.classList.add('vista')
    this.world.changed=true
    this.world.renderer.shadowMap.needsUpdate=true
  }
  restore(saved){
    if(!saved)return
    const view=saved.split(',').map(Number)
    if(view.length!==5||view.some(n=>!Number.isFinite(n)))return
    const [yaw,pitch,zoom,fov,focus]=view
    this.azimuth=this.yaw=yaw%(Math.PI*2)
    this.elevation=this.tilt=clamp(pitch,-1.18,1.29)
    this.magnitude=this.zoom=clamp(zoom,.66,3.6)
    this.fov=clamp(fov,30,70)
    this.distance=clamp(focus,2.3,80)
    this.step(4)
  }
  exit(){
    this.memory?.dispose();this.memory=null
    this.active=false;this.inStalls=false;this.basket=null;this.fruit=null;this.wagon=null;this.ship=null;this.flight=null;this.node=null;this.trip=null
    document.body.classList.remove('vista')
    this.world.changed=true
    this.world.renderer.shadowMap.needsUpdate=true
  }
  cycle(by){
    if(this.site?.sky){
      const choices=this.world.sky.available()
      const n=choices.indexOf(this.site)
      this.enter(choices[(Math.max(0,n)+by+choices.length)%choices.length].id)
      return
    }
    const i=scenes.indexOf(this.site)
    this.enter(scenes[((i===-1&&by<0?0:i)+by+scenes.length)%scenes.length].id)
  }
  magnify(f){this.magnitude=clamp(this.magnitude*f,.66,3.6)}
  turn(dx,dy=0){
    this.azimuth-=dx*.0039/this.magnitude
    this.elevation=clamp(this.elevation+dy*.0039/this.magnitude,-1.18,this.flight?-.05:1.29)
  }
  pan(dx,dy){this.turn(dx,dy)}
  walk(dir=0){
    if(!this.node){this.enter('square');return}
    if(this.trip)return
    const {node,bearing}=streetDirections(this.node,this.azimuth+dir)[0]||{}
    if(!node)return
    const start=this.position.clone(),end=this.place(node)
    if(!this.inStalls&&node.name==='south'&&this.stageOpen()){
      this.enter('square')
      return
    }
    this.inStalls=false
    this.trip={start,end,t:0,duration:matchMedia('(prefers-reduced-motion: reduce)').matches?.001:clamp(start.distanceTo(end)*.28,.51,1.54)}
    this.azimuth+=Math.atan2(Math.sin(bearing-this.azimuth),Math.cos(bearing-this.azimuth))
    this.elevation=clamp(this.elevation,-.085,.18)
    this.distance=Math.max(4,start.distanceTo(end)+2)
    this.customName=null
    this.node=node
    this.magnitude=1
    this.world.changed=true
  }
  step(dt){
    const c=this.camera
    if(!this.trip&&this.node?.name==='south'&&this.inStalls!==this.stageOpen()){
      this.enter('square')
      return
    }
    if(this.trip){
      const path=this.trip
      path.t=Math.min(1,path.t+dt/path.duration)
      const f=path.t*path.t*(3-2*path.t)
      this.position.lerpVectors(path.start,path.end,f)
      this.position.y=this.altitude(this.position.x,this.position.z)+.019*Math.sin(f*5*Math.PI)
      if(path.t>=1)this.trip=null
    }
    const k=1-Math.exp(-dt*11.3)
    this.yaw+=(this.azimuth-this.yaw)*k
    this.tilt+=(this.elevation-this.tilt)*k
    this.zoom+=(this.magnitude-this.zoom)*k
    c.aspect=innerWidth/innerHeight
    const fov=this.fov/this.zoom
    c.fov=clamp(fov*(c.aspect<1?(this.node?1.32:1.49):1),12,87)
    if(this.site.sky){
      this.world.sky.look(this)
    }else if(this.fruit){
      const tree=this.world.orchard.entries.get(this.fruit)
      if(!tree){this.enter('shore');return}
      const ratio=.44+.56*tree.scale.y
      const a=tree.rotation.y+this.yaw
      const r=3.84*ratio*(c.aspect<1?1.21:1)
      const h=(tree.userData.stage==='lost'?.21:1.195)*tree.scale.y
      this.customName=tree.name
      const angle=clamp(.122+this.tilt,.02,1.1)
      this.position.copy(tree.position).add(vec(Math.sin(a)*r*Math.cos(angle),h+Math.sin(angle)*r,Math.cos(a)*r*Math.cos(angle)))
      this.distance=r
      c.position.copy(this.position);c.lookAt(tree.position.x,tree.position.y+h,tree.position.z)
    }else if(this.wagon){
      const w=this.world.region.travelers.get(this.wagon)
      if(!w){this.enter('shore');return}
      this.customName=w.userData.trip.name
      const a=w.rotation.y+2.03+this.yaw, tilt=clamp(.49+this.tilt,.16,1.29)
      const r=c.aspect<1?3.76:3.18
      this.distance=r
      this.position.copy(w.position).add(vec(Math.sin(a)*r*Math.cos(tilt),.465+Math.sin(tilt)*r,Math.cos(a)*r*Math.cos(tilt)))
      c.position.copy(this.position);c.lookAt(w.position.x,w.position.y+.465,w.position.z)
    }else if(this.ship){
      const ride=voyage(this.world,this.ship)
      if(!ride){this.enter('quay');return}
      this.customName=ride.name.split(' · ')[0]
      this.distance=ride.from.distanceTo(ride.at)
      const axis=ride.at.sub(ride.from).normalize()
      const yaw=Math.atan2(axis.x,-axis.z)+this.yaw
      const tilt=clamp(Math.asin(axis.y)+this.tilt,-1.45,1.45)
      this.direction.set(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),-Math.cos(yaw)*Math.cos(tilt))
      this.position.copy(ride.from)
      c.position.copy(ride.from);c.lookAt(this.direction.clone().add(c.position))
    }else if(this.flight){
      // Orbit the wyvern from outside its circuit to hold the town behind it.
      // Scale the follow distance for a smaller hatchling or a narrow screen.
      const model=this.world.aerie.entries.get(this.flight.id)
      if(!this.world.town.aerie.drakes.includes(this.flight)){this.enter('aerie');return}
      const o=model.position
      const heading=Math.atan2(o.x,o.z+4.3)-this.yaw
      const radius=(c.aspect<1?10:7.75)*clamp(model.scale.x,.51,1.05)
      const pitch=clamp(-this.tilt,.05,1.3)
      const r=radius*Math.cos(pitch)
      this.distance=radius
      this.position.set(o.x+r*Math.sin(heading),o.y+radius*Math.sin(pitch),o.z+r*Math.cos(heading))
      c.position.copy(this.position)
      c.lookAt(o.x,o.y+.102*radius,o.z)
    }else{
      c.position.copy(this.position)
      this.direction.set(Math.sin(this.yaw)*Math.cos(this.tilt),Math.sin(this.tilt),-Math.cos(this.yaw)*Math.cos(this.tilt))
      c.lookAt(this.direction.clone().add(c.position))
    }
    this.memory?.update(this.world.visualTime)
    c.userData.focus=this.distance
    if(['clock','orrery','recollection','lesson'].includes(this.site?.id)){
      // Fit the open doors on narrow screens. Use the base field of view
      // so the player can still zoom in on a single model or the gears.
      const angle=this.site.fov*(c.aspect<1?1.49:1)*Math.PI/360
      const [radius,depth]=this.site.id==='lesson'?[1.73,4.03]:this.memory?[.85,2.54]:this.site.id==='clock'?[1.328,1.97]:[2.74,4.3]
      const back=Math.max(0,radius/(c.aspect*Math.tan(angle))-depth)
      c.position.addScaledVector(this.direction,-back)
      c.userData.focus+=back
    }
    c.top=c.userData.focus*Math.tan(c.fov*Math.PI/360)
    c.bottom=-c.top
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }
}
