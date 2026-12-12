import {Batch,TAU,clamp,smooth,rng,vec} from './geometry.js'
import {Foliage} from './botany.js'
import * as T from 'three'

// Survey plots start as sapling stands with uneven soil. The surveyor levels a
// terrace, cuts a connection to the nearest lane and places a retaining wall.
export class Plots {
 constructor(scene,map,valley){
   this.scene=scene;this.map=map;this.valley=valley
   this.meadows=new Map();this.built=new Set()
   const raw=map.height, pads=[]
   map.height=(x,z)=>{
     let v=raw(x,z)
     for(const lot of pads){
       const dx=x-lot.x,dz=z-lot.z
       if(Math.abs(dx)>3.5||Math.abs(dz)>3.5)continue
       const a=Math.abs(dx*lot.c-dz*lot.s),b=Math.abs(dz*lot.c+dx*lot.s)
       const w=1-smooth(1.64,2.38,Math.max(a*.88,b))
       v+=w*(lot.y-v)
     }
     return v
   }
   this.pads=pads
   const oldWalk=map.walkY
   map.walkY=(x,z)=>oldWalk(x,z)+map.height(x,z)-raw(x,z)
   for(const [id,[x,z,r]] of Object.entries(map.slots)){
     if(!id.startsWith('cottage-'))continue
     const rand=rng(id+map.seed),meadow=new T.Group(),wood=new Batch()
     const f=new Foliage(map.seed,true);f.texture=valley.canopy.material.map
     for(let j=0;j<6;j++){
       const u=x+(rand()-.5)*2.68,v=z+(rand()-.5)*2.22,y=raw(u,v)
       if(y<-.06)continue
       const h=j<2?2.4+rand():.36+rand()*.51
       if(j<2)wood.pole(0x4e3528,u,y+h*.32,v,.068,h*.71,.068)
       const kind=j<2?2:j%2
       for(let i=0;i<5;i++)f.branch(kind,u,y+h*.12,v,h*.72,h,i*1.25,.3+rand()*.36,.75+rand()*.4)
     }
     meadow.add(wood.mesh(),f.mesh());scene.add(meadow);this.meadows.set(id,meadow)
   }
 }
 clear(id){
   if(this.built.has(id))return
   const stand=this.meadows.get(id)
   if(!stand)return
   stand.removeFromParent()
   stand.children.forEach(m=>{m.geometry.dispose();m.material.dispose()})
   this.meadows.delete(id)
   const {map,valley}=this,[x,z,r]=map.slots[id],s=Math.sin(r),c=Math.cos(r),y=Math.max(.1,Math.min(.91,map.height(x,z)+.11))
   this.pads.push({x,z,s,c,y})
   const ground=valley.ground.geometry,p=ground.attributes.position
   for(let j=0;j<p.count;j++){
     const u=p.getX(j),v=p.getZ(j)
     if(Math.abs(u-x)<3.5&&Math.abs(v-z)<3.5)p.setY(j,map.height(u,v))
   }
   p.needsUpdate=true;ground.computeVertexNormals()
   const ctx=valley.ground.material.map.image.getContext('2d')
   let ax=x+s*1.61,az=z+c*1.61,d=100,nearest=[x,z+3]
   for(const line of map.lines)for(const b of line){
     const l=Math.hypot(ax-b[0],az-b[1]);if(l<d){nearest=b;d=l}
   }
   ctx.save();ctx.translate(x,z);ctx.rotate(-r)
   ctx.fillStyle='#906b42';ctx.fillRect(-1.87,-1.45,3.74,3.15);ctx.restore()
   ctx.lineCap='round'
   for(const [size,fill] of [[1.54,'#8f784bae'],[1.17,'#ad8358'],[.91,'#be986c']]){
     ctx.beginPath();ctx.strokeStyle=fill;ctx.lineWidth=size;ctx.moveTo(ax,az);ctx.quadraticCurveTo(ax+.45,(az+nearest[1])*.5,...nearest);ctx.stroke()
   }
   const builder=new Batch(),rand=rng(id+'masons'+map.seed)
   for(let n=-6;n<=6;n++){
     for(let j=0;j<2;j++){
       const u=n*.287,v=j?1.365:-1.36
       const xx=x+u*c+v*s,zz=z-u*s+v*c
       builder.box(rand()>.5?0x937454:0xb59f7a,xx,y-.206,zz,.277,.534,.315,r)
     }
   }
   for(let j=0;j<60;j++){
     const n=rand(),xx=ax+(nearest[0]-ax)*n+(rand()-.5)*.795,zz=az+(nearest[1]-az)*n+(rand()-.5)*.79
     ctx.beginPath();ctx.fillStyle=j%2?'#86592d92':'#ede3c06a';ctx.arc(xx,zz,.026+rand()*.057,0,TAU);ctx.fill()
   }
   this.scene.add(builder.mesh());valley.ground.material.map.needsUpdate=true;this.built.add(id)
 }
}
