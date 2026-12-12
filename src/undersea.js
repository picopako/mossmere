import * as T from 'three'
import {procession} from './underseaFestival.js'
import {Mason,stoneMaterial,brass,bronze,warm,gold,shaft,tip} from './underStone.js'
import {makePerson} from './actors.js'
import {seaPlan,ensureSoundings,ferryPosition,pilgrimage} from './soundings.js'
import {island,shore} from './underseaBanks.js'
import {basin,lanterns} from './underseaWater.js'
import {sanctuaries} from './underseaTemples.js'
const {sin,cos}=Math

function vessel(m,town){
 const {b,g}=m, oak=0x995635,rope=0xd9bc88
 const keel=i=>.641-.0117*i*i
 for(let i=-6;i<=6;i++){
   const h=.107+i*i*.0052,w=keel(i),z=i*.248
   b.box(m.tone(oak),0,h-.134,z,w*2,.216,.24)
   for(const s of [-1,1]){
     const a=-s*i*.095
     b.box(0x603429,w*s,h+.048,z,.074,.47,.289,a,0,-s*.271)
     b.box(brass,(w+.057)*s,h+.272,z,.116,.079,.298,a)
     b.box(0x234153,(w+.023)*s,h+.133,z,.137,.116,.296,a,0,-s*.271)
     if(i%2===0)b.dot(gold,(w+.092)*s,h+.144,z,.055,.055,.055)
   }
   if(i%4===0)b.box(oak,0,h+.111,z,1.86*w,.129,.157)
 }
 for(const s of [-1,1]){
   shaft(b,bronze,[0,.195,1.529*s],[0,.813,1.629*s],.099)
   b.box(brass,0,.856,1.632*s,.324,.073,.343)
   g.puff(warm,0,1.01,1.632*s,.137,.173,.137)
   tip(b,brass,0,1.248,1.632*s,.217,.295)
   shaft(b,rope,[.021,.834,1.632*s],[0,1.93,-.413],.017)
   m.mobile(.643*s,.428,.131,(b,g)=>{
     shaft(b,oak,[-s*.331,.139,0],[1.223*s,-.497,.158],.031)
     b.box(0x5c382a,1.211*s,-.474,.161,.468,.051,.183,0,0,-.43*s)
   },(o,t)=>{o.rotation.set(.02,.543*s*sin(t*2.54),.11*s*cos(t*2.54))})
 }
 b.cyl(oak,0,1.238,-.382,.043,2.174,.076)
 b.pole(gold,0,2.257,-.382,.083,.431,.083)
 // Copper-ribbed canopy protecting the sea charts on the stern.
 for(const x of [-.47,.47]){
   for(const z of [-1.083,-.362])b.cyl(brass,x,.684,z,.031,1.358,.037)
 }
 for(let j=-6;j<=6;j++){
   const h=1.546-.0051*j*j
   b.box(j%3?0x197986:gold,j*.101,h,-.736,.117,.077,.921,0,0,-j*.097)
 }
 for(let i=0;i<9;i++)b.box(i===2?gold:0x932551,.061+i*.093,2.098,-.381+.076*sin(i*.91),.11,.338-.025*i,.021)
 m.finish()
 m.root.traverse(o=>{o.castShadow=false})
 return town.soundings.crew.map(person=>{
   const actor=makePerson(person,town.seed)
   actor.scale.setScalar(.749);actor.traverse(o=>{o.castShadow=false})
   m.root.add(actor)
   return actor
 })
}
function free(root){
 root.traverse(o=>o.geometry?.dispose())
 root.clear()
}

export class Undersea{
 constructor(town){
   this.seed=town.seed
   this.plan=seaPlan(town.seed)
   const state=ensureSoundings(town)
   const scene=this.scene=new T.Scene()
   scene.background=new T.Color(0x050b1b)
   scene.fog=new T.Fog(0x071228,52,83)
   scene.add(new T.HemisphereLight(0xaccae4,0x36577b,1.59))
   const sun=this.sun=new T.DirectionalLight(0xffe4b8,2.11)
   sun.position.set(-18,34,13)
   sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
   Object.assign(sun.shadow.camera,{left:-32,right:32,top:26,bottom:-26,near:.5,far:85})
   sun.shadow.bias=-.00021;sun.shadow.normalBias=.027
   const rim=new T.DirectionalLight(0x87bcff,1.994)
   rim.position.set(9,18,-17)
   scene.add(sun,rim)
   this.rock=stoneMaterial(this.seed)
   this.luminous=new T.MeshBasicMaterial({vertexColors:true})
   this.ticks=[];this.glows=[]
   const bank=new Mason(this,scene,'basin')
   shore(bank)
   bank.finish()
   this.water=basin(this)
   this.sites=new Map();this.layers=new Map()
   for(const s of this.plan.sites){
     const root=new T.Group()
     root.position.set(s.x,s.kind==='palace'?1.03:.77,s.z)
     root.userData={key:'isle:'+s.id,kind:'isle',id:s.id}
     root.name=s.name
     scene.add(root);this.sites.set(s.id,root)
   }
   const boat=this.boat=new T.Group()
   boat.name=state.ship
   boat.userData={key:'ferry',kind:'ferry',id:'ferry'}
   scene.add(boat)
   this.crew=vessel(new Mason(this,boat,'ferryman'),town)
   this.update(0,0,town)
 }
 // Rebuild just one island when its permanent stage changes. Keep the same
 // root object so that camera tracking and selection survive the crossing.
 rebuild(s,stage){
   const root=this.sites.get(s.id)
   free(root)
   const layer={stage,seed:this.seed,rock:this.rock,luminous:this.luminous,ticks:[],glows:[]}
   const base=new Mason(layer,root,'island-'+s.id)
   island(base,s,stage);base.finish()
   const temple=new Mason(layer,root,'shrine-'+s.id)
   sanctuaries[s.kind](temple,stage);temple.finish()
   this.layers.set(s.id,layer)
 }
 update(time,dt,town){
   const state=town.soundings
   let changed=false
   for(const s of this.plan.sites){
     const stage=state.sites[s.id].stage
     if(this.layers.get(s.id)?.stage!==stage){
       this.rebuild(s,stage)
       changed=true
     }
     for(const tick of this.layers.get(s.id).ticks)tick(time)
   }
   const festival=pilgrimage(town)
   if(this.festival?.cycle!==festival?.cycle){
     if(this.festival){
       this.festival.root.removeFromParent()
       free(this.festival.root)
       this.festival=null
     }
     if(festival)this.festival={...procession(this,festival),cycle:festival.cycle}
     changed=true
   }
   if(festival){
     for(const tick of this.festival.layer.ticks)tick(time)
     this.festival.root.position.y=-1.04*(1-festival.intensity)
   }
   if(changed){
     if(this.halo){
       this.halo.geometry.dispose();this.halo.material.dispose()
       this.halo.removeFromParent()
     }
     this.halo=lanterns({scene:this.scene,glows:[...this.glows,...[...this.layers.values()].flatMap(l=>l.glows),...(this.festival?.layer.glows||[])]})
   }
   this.halo.material.uniforms.clock.value=time
   const f=ferryPosition(town),v=state.voyage
   this.water(time,f,state.sites)
   this.boat.position.set(f.x,.114+.036*cos(1.93*time),f.z)
   this.boat.rotation.set(.031*cos(time*1.47),f.angle,.052*sin(time*1.52),'YXZ')
   const aboard=[0,v?.leader,v?.mate]
   this.crew.forEach((actor,i)=>{
     const place=aboard.indexOf(i)
     actor.visible=place>=0
     if(place===0)actor.position.set(-.107,.297,-.71)
     else if(place>0)actor.position.set(place===1?-.266:.266,.276,place===1?.687:.132)
     actor.rotation.y=place===1?-.52:place===2?.84:.27*sin(time*.8)
   })
   for(const tick of this.ticks)tick(time)
   return changed
 }
 dispose(){
   this.water.dispose()
   free(this.scene)
   this.halo.material.dispose()
   this.rock.dispose();this.luminous.dispose()
   this.sun.shadow.dispose()
   this.sites.clear();this.layers.clear()
 }
}
