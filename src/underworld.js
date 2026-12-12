import * as T from 'three'
import {Batch,clamp,smooth,vec,TAU} from './geometry.js'
import {Mason,stoneMaterial,brass,cyan,ink,gold,hoop} from './underStone.js'
import {cavern} from './underCavern.js'
import {cavernGraph,objectives,crossingPace} from './cavernGraph.js'
import {junction,passage,abyss,ferry} from './underPassages.js'
import {monuments,chamberFloor,anchor,approach} from './underRooms.js'
import {makePerson} from './actors.js'

const {sin,cos,atan2,min,max}=Math
function makePath(a,b,plan,spans){
  const route=plan.routes[a+'-'+b]
  const p=[anchor(a,plan),...approach(a,plan)]
  for(let j=1;j<route.length;j++){
    const k=route[j]
    p.push(...spans.get(route[j-1]+'-'+k))
    if(plan.junctions[k]){
      const [x,y,z]=plan.points[k]
      p.push(vec(x,y+.071,z))
    }
  }
  p.push(...approach(b,plan).reverse(),anchor(b,plan))
  const curve=new T.CurvePath()
  for(let i=1;i<p.length;i++)curve.add(new T.LineCurve3(p[i-1],p[i]))
  return curve
}
function seal(m){
  // A brass route marker in each floor records the state of its ancient seal.
  const b=new Batch(),q=new Batch(),R=.487
  b.cyl(ink,0,0,0,R,.066,R)
  hoop(b,brass,0,.046,0,R*.934,.031,20,true)
  for(let i=0;i<4;i++){
    const a=i*TAU/4
    b.box(gold,.369*sin(a),.062,.369*cos(a),.049,.04,.126,a)
    q.box(cyan,.176*sin(a+.785),.063,.176*cos(a+.785),.268,.038,.039,a+.785)
  }
  const base=b.mesh(m.world.rock,false),mark=q.mesh(m.world.luminous,false)
  base.position.set(0,.034,2.949);mark.position.copy(base.position)
  m.root.add(base,mark)
  return mark
}
function freeDoll(root){
  root.removeFromParent()
  root.traverse(o=>{if(o.geometry)o.geometry.dispose()})
}
export class Underworld{
  constructor(town){
    this.seed=town.seed
    this.town=town
    this.abyss=abyss
    this.plan=cavernGraph(town.seed)
    const sites=this.sites=this.plan.sites
    this.exits=this.plan.exits
    this.spans=new Map();this.doors=new Map();this.junctions=new Map()
    this.layers=new Map()
    const scene=this.scene=new T.Scene()
    scene.background=new T.Color(0x07101b)
    scene.fog=new T.Fog(0x0a1930,49.8,82)
    scene.add(new T.HemisphereLight(0xbedcfa,0x4f637c,1.556))
    const sun=new T.DirectionalLight(0xffe3ae,2.251)
    sun.position.set(-14,29,11);scene.add(sun)
    // The world renderer refreshes this map just once when entering the cave.
    // Visitors and moving parts receive shadows without imprinting old poses.
    sun.castShadow=true
    sun.shadow.mapSize.set(2048,2048)
    Object.assign(sun.shadow.camera,{left:-29,right:29,top:26,bottom:-26,near:.5,far:70})
    sun.shadow.bias=-.00022;sun.shadow.normalBias=.024
    this.sun=sun
    const raking=new T.DirectionalLight(0x88ceff,1.364)
    raking.position.set(7,8,-14);scene.add(raking)
    this.rock=stoneMaterial(town.seed)
    this.luminous=new T.MeshBasicMaterial({vertexColors:true})
    this.shade=new T.MeshBasicMaterial({color:0x080e17,transparent:true,opacity:.37,depthWrite:false})
    this.sealed=stoneMaterial(town.seed)
    this.sealed.color.setHex(0x8796b3)
    this.cold=new T.MeshBasicMaterial({vertexColors:true,color:0x7083a0})
    this.ticks=[];this.glows=[]
    this.rooms=new Map();this.parties=new Map();this.paths=new Map();this.markers=new Map()
    for(const [id,[x,y,z]] of Object.entries(sites)){
      const root=new T.Group()
      root.position.set(x,y,z)
      root.userData={key:'chamber:'+id,kind:'chamber',id}
      root.name=town.depths?.chambers.find(c=>c.id===id)?.name||id
      this.rooms.set(id,root)
      scene.add(root)
      const m=new Mason(this,root,id)
      chamberFloor(m,id)
      monuments[id](m)
      if(id==='gate')ferry(m)
      m.finish()
      this.markers.set(id,seal(m))
      const layers=[]
      root.traverse(o=>{
        if(o.material===this.rock)layers.push([o,this.rock,this.sealed])
        if(o.material===this.luminous)layers.push([o,this.luminous,this.cold])
      })
      this.layers.set(id,layers)
    }
    for(const id of Object.keys(this.plan.junctions))junction(this,id)
    for(const edge of this.plan.links){
      const deck=passage(this,edge)
      this.spans.set(edge.a+'-'+edge.b,deck)
      this.spans.set(edge.b+'-'+edge.a,[...deck].reverse())
    }
    for(const [a,b] of objectives){
      const path=makePath(a,b,this.plan,this.spans)
      this.paths.set(a+'-'+b,u=>path.getPoint(clamp(u)))
      this.paths.set(b+'-'+a,u=>path.getPoint(1-clamp(u)))
    }
    cavern(this)
    this.glows.length=0
    this.update(0,0,town)
  }
  assemble(party,town){
    const group=new T.Group()
    group.userData={kind:'party',key:'party:'+party.id,id:party.id}
    group.name=party.name
    const people=party.id<0?town.people:town.depths?.heroes
    ;(party.memberIds??party.members??[]).forEach((id,i)=>{
      const member=people?.find(h=>h.id===id)??{id,name:party.members?.[i],job:['Guard','Mage','Ranger'][i%3]}
      const actor=makePerson(member,town.seed,party.id>=0)
      actor.userData.person=member
      actor.traverse(o=>{o.castShadow=false;if(o.isMesh)o.receiveShadow=true})
      const shadow=new T.Mesh(new T.CircleGeometry(.269,16),this.shade)
      shadow.rotation.x=-Math.PI/2
      shadow.scale.y=.699
      shadow.position.y=.013
      actor.add(shadow)
      actor.scale.setScalar(1.1)
      group.add(actor)
    })
    this.scene.add(group)
    this.parties.set(party.id,group)
    return group
  }
  update(time,dt,town){
    this.town=town
    for(const tick of this.ticks)tick(time,town)
    for(const state of town.depths?.chambers??[]){
      for(const [o,active,sealed] of this.layers.get(state.id)??[])o.material=state.unlocked?active:sealed
      const mark=this.markers.get(state.id)
      if(mark){mark.visible=state.unlocked;mark.scale.setScalar(state.explored?1.21:.91+.069*sin(2.18*time))}
    }
    const seen=new Set()
    for(const party of [...(town.heroes??[]),...(town.depths?.locals??[])]){
      const id=party.chamberId
      if(!this.rooms.has(id))continue
      seen.add(party.id)
      const group=this.parties.get(party.id)??this.assemble(party,town)
      const path=this.paths.get(party.fromChamberId+'-'+id)
      const progress=clamp((town.time-party.enteredAt)/max(.0001,party.nextMove-party.enteredAt))||0
      const center=anchor(id,this.plan)
      const arrival=path?min(1,progress*crossingPace):1
      group.position.copy(path?path(arrival):center)
      group.children.forEach((actor,i)=>{
        const phase=i*2.094+party.id*.719
        const pct=path?clamp(progress*crossingPace-i*.063):1
        const standing=max(1-smooth(0,.109,pct),smooth(.84,1,pct)),step=path?path(pct):center.clone()
        const tx=sin(phase)*.698,tz=cos(phase)*.583
        const anchor=path?path(min(1,pct+.009)):center
        const dir=atan2(anchor.x-step.x,anchor.z-step.z)
        const pace=sin(time*.538+phase)*.119
        step.x+=(tx+pace)*standing+cos(dir)*(i%2?-.167:.167)*(1-standing)
        step.z+=(tz+cos(time*.397+phase)*.099)*standing-sin(dir)*(i%2?-.167:.167)*(1-standing)
        actor.position.copy(step).sub(group.position)
        actor.rotation.y=standing<.938?dir:phase+Math.PI+.199*sin(time+.815*i)
        actor.userData.animate(time+i*1.32,!!path&&pct>0&&pct<1)
      })
    }
    for(const [id,g] of this.parties)if(!seen.has(id)){
      freeDoll(g);this.parties.delete(id)
    }
  }
  dispose(){
    for(const group of this.parties.values())freeDoll(group)
    const materials=new Set([this.cold,this.sealed])
    this.scene.traverse(o=>{
      if(o.geometry)o.geometry.dispose()
      if(o.material)materials.add(o.material)
    })
    for(const m of materials)m.dispose()
    this.shade.dispose()
    this.sun.shadow.dispose()
    this.scene.clear()
    this.parties.clear();this.rooms.clear();this.paths.clear();this.markers.clear()
    this.junctions.clear();this.spans.clear();this.doors.clear();this.layers.clear()
    this.ticks.length=0
  }
}
