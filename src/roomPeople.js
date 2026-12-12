import * as T from 'three'
import {Batch,clamp,TAU,tint,vec,rng} from './geometry.js'
import {makePerson} from './actors.js'
import {guildRoster} from './guildLife.js'
import {roomRoute,position,roomDuties} from './roomRoutes.js'
import {equip,gesture} from './roomRoutesGestures.js'

const {PI,sin,cos,atan2,abs,hypot}=Math
const height=1.10
const angle=a=>atan2(sin(a),cos(a))
const still=['bed','fire','table']
const palette=[0x9a4436,0x315d68,0x967331,0x406248,0x876572,0x735387]
const select=(r,list)=>list[Math.floor(r()*list.length)]
const shadowMaterial=()=>{
  const data=new Uint8Array(64*64*4)
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const a=clamp(1-hypot(x-31.5,y-31.5)/32)
    data.set([255,255,255,Math.round(211*a*a)],4*(y*64+x))
  }
  const tex=new T.DataTexture(data,64,64)
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  const mat=new T.MeshBasicMaterial({map:tex,color:0x20120a,transparent:true,depthWrite:false})
  mat.addEventListener('dispose',()=>tex.dispose())
  return mat
}
function guestShadow(mat){
  const shade=new T.Mesh(new T.PlaneGeometry(.88,.62),mat)
  shade.rotation.x=-PI/2
  shade.position.y=.018
  shade.raycast=()=>{}
  return shade
}

// A patchwork cover follows the relief of the sleeping figure. Every vertex
// is placed in bed coordinates, so a smaller child's quilt ends at their toes.
function cover(r,length,material,warm){
  const b=new Batch(),wine=select(r,palette),cream=0xedd5a7,blue=select(r,palette)
  const cols=22,rows=31
  const cloth=(u,v)=>{
    const fold=.012*Math.sin(3.22*u+27*v)+.006*Math.cos(u*8+14*v)
    const round=.176-.191*(u**4)-.042*v-.153*(v**8)
    return [u*.268,Math.max(-.034,round+fold),.166+v*length]
  }
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
    const u=2*j/cols-1,v=i/rows
    const border=i<3||i>rows-3||j<2||j>cols-2
    const pattern=(Math.floor((i+j)/5)+Math.floor((i-j)/5))%2===0
    const dye=warm&&(i===2||i===rows-2||j===1||j===cols-1)?0xfac84f:border?cream:pattern?wine:blue
    const c=tint(dye,(i%5===0?.77:.91)+r()*.16)
    b.p.push(...cloth(u,v))
    b.c.push(c.r,c.g,c.b)
    if(i&&j){
      const l=i*(cols+1)+j
      b.i.push(l-cols-2,l-1,l,l,l-cols-1,l-cols-2)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
  g.setIndex(b.i);g.computeVertexNormals()
  const mesh=new T.Mesh(g,material)
  mesh.receiveShadow=true
  return mesh
}
function repose(doll){
  // Sleepers lay aside work clothes. Keep the same face, ears and hair
  // below the crown of the head, and fold the blankets over the shoulders.
  doll.traverse(o=>{
    if(o.name==='Boot'||o.name==='Coat')o.visible=false
    o.castShadow=false
  })
  const head=doll.getObjectByName('Head'),g=head.geometry
  const pos=g.attributes.position,keep=[]
  for(let i=0;i<g.drawRange.count;i+=3){
    const a=g.index.getX(i),b=g.index.getX(i+1),c=g.index.getX(i+2)
    if(Math.min(pos.getY(a),pos.getY(b),pos.getY(c))<20.8)keep.push(a,b,c)
  }
  g.setIndex(keep);g.setDrawRange(0,keep.length)
  head.onBeforeRender=head.onAfterRender=()=>{}
  doll.rotation.x=-PI/2
  const pillow=doll.children[0].scale.y*height*head.position.y
  doll.position.set(0,.128,pillow)
  return pillow
}
function sparks(material){
  const b=new Batch()
  for(let i=0;i<11;i++){
    const a=i*TAU/11,r=.092+.035*sin(i*7)
    b.dot(i%2?0x85eee8:0xf7d692,sin(a)*r,.09*sin(i*2.6),cos(a)*r,.009,.021,.009)
  }
  b.dot(0x97edff,0,0,0,.047,.073,.047)
  return b.mesh(material,false)
}
function disposeFigure(root){
  const seen=new Set()
  root.removeFromParent()
  root.traverse(o=>{
    if(o.geometry&&!seen.has(o.geometry)){seen.add(o.geometry);o.geometry.dispose()}
  })
}
export class RoomPeople{
  constructor(interior,town){
    this.interior=interior
    this.entries=new Map()
    this.poses=new Map()
    this.mat=shadowMaterial()
    this.quilts=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    this.light=new T.MeshBasicMaterial({vertexColors:true})
    this.tick=-1
    this.time=town.time
    this.update(0,0,town)
  }
  make(p,seat,spot,town){
    const root=new T.Group()
    root.name=p.name
    root.userData={kind:'person',key:'person:'+p.id,id:p.id,person:p}
    const doll=makePerson(p,town.seed,false,false,!!spot.gesture),r=rng(town.seed+':inside:'+p.id)
    doll.scale.setScalar(height)
    doll.traverse(o=>{o.castShadow=false})
    root.add(doll)
    const sleep=seat.role==='bed'&&spot.bed
    const s={root,doll,sleep:!!sleep,head:doll.getObjectByName('Head'),job:p.job,elder:p.age>=60,seat,spot,time:0,
      eyes:doll.getObjectByName('Eyes'),phase:r()*TAU,tilt:(r()-.5)*.49}
    if(sleep){
      const length=repose(doll)
      const linen=new Batch()
      linen.puff(0xefe0c3,0,.008,-.012,.242,.059,.15)
      linen.puff(0xcbb28a,0,.066,.178,.157,.093,.118)
      linen.puff(0xeadcba,0,.092,.146,.111,.077,.092)
      root.add(linen.mesh(this.quilts,false))
      s.cover=cover(r,length*1.19,this.quilts,town.workshops?.warm?.[p.homeId]>town.time)
      root.add(s.cover)
      root.position.copy(position(spot.bed))
      root.rotation.y=spot.bed.angle||0
    }else{
      root.add(guestShadow(this.mat))
      if(p.lore?.school&&['Mage','Priest','Healer'].includes(p.job)){
        s.sparks=sparks(this.light)
        root.add(s.sparks)
      }
      const door=this.interior.stops.find(v=>v.role==='door')
      if(this.tick>=0&&door&&spot!==door){
        root.position.copy(position(door))
        s.path=roomRoute(root.position,spot,door)
        s.wait=(this.poses.size%3)*.117
        root.rotation.y=PI
      }else{
        root.position.copy(position(spot))
        root.rotation.y=spot.angle??0
      }
    }
    this.interior.scene.add(root)
    if(spot.gesture)equip(s,this.quilts,this.light)
    this.entries.set(p.id,root)
    this.poses.set(p.id,s)
    return s
  }
  remove(id){
    const s=this.poses.get(id)
    if(s)disposeFigure(s.root)
    this.poses.delete(id)
    this.entries.delete(id)
  }
  activity(id){
    return this.entries.get(id)?.userData.activity
  }
  assign(town){
    const {id,stops,loft,guildId}=this.interior
    const guests=guildId?guildRoster(town,guildId):town.indoors?.present[id]||[]
    // The hatch is a doorway, never a spare bed.
    const pool=loft?stops.filter(s=>s.role==='bed'&&s.bed):stops.filter(s=>s.role!=='door')
    this.loftIndex=this.interior.loftIndex??0
    const start=this.loftIndex*pool.length
    const seats=loft?guests.filter(s=>s.upstairs&&s.role==='bed').slice(start,start+pool.length):guests.filter(s=>!s.upstairs)
    const assignments=roomDuties(this.interior,seats,town)
    const choose=(seat,spot)=>{
      assignments.set(seat,spot)
      pool.splice(pool.indexOf(spot),1)
    }
    // Keep a pair at the same table across supper and the evening visit.
    // Reserve matching stops before anyone takes a spare guest position.
    for(const seat of seats){
      if(assignments.has(seat))continue
      const current=this.poses.get(seat.id)?.spot
      if(current?.role===seat.role&&pool.includes(current))choose(seat,current)
    }
    for(const seat of seats){
      if(assignments.has(seat))continue
      const same=pool.find(s=>s.role===seat.role)
      if(same)choose(seat,same)
    }
    for(const seat of seats){
      if(assignments.has(seat)||!pool.length)continue
      const fallback=['guest','fire','table','shelf','work','door','bed'].map(k=>pool.find(v=>v.role===k)).find(Boolean)
      choose(seat,fallback||pool[0])
    }
    for(const id of this.poses.keys()){
      if(!seats.some(s=>s.id===id))this.remove(id)
    }
    for(const [seat,spot] of assignments){
      const p=town.people.find(o=>o.id===seat.id)
      if(!p)continue
      let s=this.poses.get(seat.id)
      if(s&&(s.job!==p.job||s.elder!==(p.age>=60)||s.sleep!==(seat.role==='bed'&&!!spot.bed))){
        this.remove(seat.id)
        s=null
      }
      if(!s)s=this.make(p,seat,spot,town)
      s.root.userData.person=p
      const same=s.spot===spot||spot.key&&s.spot.key===spot.key
      const moving=spot.x!==s.spot.x||spot.z!==s.spot.z||(spot.y||0)!==(s.spot.y||0)
      if(!same&&moving&&!s.sleep){
        s.path=roomRoute(s.root.position,spot,s.spot)
        s.wait=0;s.time=0
      }
      // Keep the same root (and camera tracking) through a change of task.
      if(s.spot.gesture!==spot.gesture){
        if(!!s.spot.gesture!==!!spot.gesture){
          disposeFigure(s.doll)
          s.doll=makePerson(p,town.seed,false,false,!!spot.gesture)
          s.doll.scale.setScalar(height)
          s.doll.traverse(o=>{o.castShadow=false})
          s.root.add(s.doll)
          s.head=s.doll.getObjectByName('Head')
          s.eyes=s.doll.getObjectByName('Eyes')
        }
        if(s.prop)disposeFigure(s.prop)
        s.spot=spot
        equip(s,this.quilts,this.light)
      }
      s.spot=spot
      s.seat=seat
      s.root.userData.activity=spot.activity||seat.activity
      s.root.userData.station=spot.gesture||null
    }
  }
  update(time,dt,town){
    if(this.shape!==this.interior.root||this.tick!==town.tick||this.loftIndex!==(this.interior.loftIndex??0)){
      this.shape=this.interior.root
      this.assign(town)
      this.tick=town.tick
    }
    const skip=Math.abs(town.time-this.time)>.24
    const step=dt>0?Math.max(dt,Math.min(2.5,(town.time-this.time)*48)):0
    this.time=town.time
    for(const [id,s] of this.poses){
      const {root,doll,spot,seat,head,phase}=s
      const t=time+phase
      if(s.sleep){
        const breath=sin(t*1.86)
        doll.userData.animate(time*.1,false)
        head.rotation.set(.27,s.tilt+.017*breath,.048*breath)
        s.eyes.scale.y=.035
        s.cover.scale.y=1+.018*breath
        continue
      }
      let walk=false,target=spot.angle??0
      if(s.path&&skip){
        root.position.copy(position(spot));root.rotation.y=target;s.path=null
      }
      if(s.path){
        s.time+=step
        const pct=clamp((s.time-s.wait)/Math.max(.82,s.path.getLength()*.312))
        if(pct!==0){
          const at=s.path.getPoint(pct)
          if(at){
            target=atan2(at.x-root.position.x,at.z-root.position.z)
            root.position.copy(at)
            walk=true
          }
        }
        if(pct>=1){s.path=null;root.position.copy(position(spot))}
      }else{
        const other=this.poses.get(seat.otherId)?.root
        if(other&&(!spot.gesture||spot.gesture==='toast'||spot.gesture==='listen')){
          const a=atan2(other.position.x-root.position.x,other.position.z-root.position.z)
          target+=angle(a-target)*.94
        }
        if(spot.gesture!=='organ')target+=sin(t*1.04)*.064
      }
      root.rotation.y+=angle(target-root.rotation.y)*(1-Math.exp(-Math.min(1,dt)*8))
      doll.userData.animate(t,walk)
      if(!walk){
        const working=seat.role==='work'
        const child=root.userData.person.job==='Child'
        const concentrating=working?.12+.068*sin(t*4.8):still.includes(seat.role)?.064:0
        head.rotation.x+=concentrating+.08+.059*sin(t*2.8)
        const chatting=!!seat.otherId
        const talk=chatting?Math.max(0,sin(time*1.38+(id<seat.otherId?0:PI))):0
        head.rotation.x+=.083*sin(t*8.1)*talk
        head.rotation.y*=chatting?.47:.9
        doll.rotation.x=working?.044+.047*sin(t*3.3):0
        doll.position.y=child&&seat.role==='fire'?Math.max(0,sin(t*5.85))**4*.073:0
      }else{
        doll.rotation.x=0
        doll.position.y=0
      }
      if(spot.gesture)gesture(s,t,walk||!!s.path)
      if(s.sparks){
        s.sparks.visible=!walk&&seat.role==='work'
        s.sparks.position.set(.12+.027*sin(t*1.2),.942+.047*sin(t*2.1),.287)
        s.sparks.rotation.set(t*.41,t*1.52,.36)
      }
    }
  }
  dispose(){
    for(const id of this.entries.keys())this.remove(id)
    this.mat.dispose()
    this.quilts.dispose()
    this.light.dispose()
  }
}
