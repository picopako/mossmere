import * as T from 'three'
import {Foliage} from './botany.js'
import {rng,clamp,smooth,vec,TAU,Batch,tint} from './geometry.js'

const {sin,cos,abs,hypot,max,min}=Math
export function frontiers(seed) {
  const random=rng('continent-'+seed), jitter=amp=>(random()-.5)*amp
  const west=[-38+jitter(3),-1+jitter(6)],east=[38+jitter(3),-.8+jitter(5)],north=[5+jitter(8),-35+jitter(2)]
  const roads={
    west:[[-19,4.9],[-22.6,5.1],[-26+jitter(3),2+jitter(1.3)],[-31,-2+jitter(1.5)],[west[0]+3.4,west[1]+2.4],west],
    east:[[18.84,.36],[24,2.5],[27,4+jitter(2.4)],[30+jitter(1),-.48],[33.88,east[1]-1.21],east],
    north:[[11.23,-7.42],[9.11,-9.95],[9,-13],[10.71+jitter(1.8),-16.44],[8+jitter(1.5),-21],[5+jitter(2.7),-25],[north[0]-1.41,-30],north]
  }
  const routes=Object.fromEntries(Object.entries(roads).map(([id,line])=>[id,new T.CatmullRomCurve3(line.map(([x,z])=>vec(x,0,z))).getSpacedPoints(65).map(p=>[p.x,p.z])]))
  const outposts={west,east,north}, names=['west','east','north']
  const phase=random()*TAU,spin=random()*TAU
  const roadDist=(x,z)=>{
    if(abs(x)<16&&z>-6.3)return 100
    if((abs(x)>16&&abs(z)>10)||(abs(x)<16&&abs(x-5)>11))return 100
    let d=10000
    for(const q of routes[abs(x)<16?'north':x<0?'west':'east']){
      const r=(q[0]-x)**2+(q[1]-z)**2
      if(r<d)d=r
    }
    return Math.sqrt(d)
  }
  const relief=(x,z,base)=>{
    if(z>14||abs(x)<17&&z>-10)return base
    const northward=smooth(10.3,26,-z)
    const edge=max(smooth(19,29,abs(x)),northward)
    if(edge<.00001)return base
    const pasture=(.48+.36*sin(x*.51+phase)*cos(z*.34+spin)+.33*cos(x*.36-z*.15))
    const rise=smooth(13,34,-z)*3.7+smooth(43,61,hypot(x,z))*3
    const d=roadDist(x,z)
    const moor=pasture+rise+smooth(1.29,6.2,d)*max(0,sin(x*.21+phase)+1.1*cos(z*.63+spin)+.58*sin(z*.18+x*.23))*1.35
    let val=base+(moor-base)*edge*(1-smooth(8,13,z))
    if(z<-10&&abs(x-6)<10){
      val+= (.18+rise+.14*cos(z*.33)-val)*smooth(10,11.19,-z)*(1-smooth(1.32,5,d))
    }
    if(abs(x)>17&&abs(z)<11){
      const slope=.21+.22*smooth(18,34,abs(x))+.17*sin(.38*x)
      val+=(slope-val)*smooth(17,21,abs(x))*(1-smooth(.92,4,d))
    }
    for(const id of names){
      const [u,v]=outposts[id]
      const w=1-smooth(6.1,9.8,hypot(x-u,z-v))
      val+=w*((id==='north'?4.22:.58)-val)
    }
    return val
  }
  return {outposts,routes,relief,roadDist}
}

export function outside(map,canopy,group,ground){
  const random=rng(map.seed+'uplands')
  const huts=Object.values(map.outposts)
  const clear=(x,z,d)=>huts.every(([u,v])=>hypot(x-u,z-v)>d)
  const colors=[0x526732,0x5d773d,0x728847,0x6b823f,0x768740,0x594f36]
  const distant=new T.Group()
  const forest=new Foliage(map.seed,true);forest.texture=canopy.material.map
  const trunks=new Batch()
  // The four apron meshes share the exact edge of the higher-detail valley.
  for(const [x0,z0,w,d,n,m] of [[-70,-70,38,38,76,76],[-32,-70,64,38,264,76],[32,-70,38,38,76,76],[-70,-32,38,64,76,264],[32,-32,38,64,76,264],[-70,32,140,38,200,32]]){
    const g=new T.PlaneGeometry(w,d,n,m)
    g.rotateX(-Math.PI/2);g.translate(x0+w/2,0,z0+d/2)
    const a=g.attributes.position,colors2=[]
    for(let j=0;j<a.count;j++){
      const x=a.getX(j),z=a.getZ(j),y=map.height(x,z)
      g.attributes.uv.setXY(j,(x+64)/128,(64-z)/128)
      const col=new T.Color(0xffffff)
      if(y<0)col.lerp(new T.Color('#ecbd74'),smooth(0,-.62,y))
      col.lerp(new T.Color('#98a9ae'),clamp((y-1)/11))
      a.setY(j,y);colors2.push(...col.toArray())
    }
    g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(colors2,3))
    const mesh=new T.Mesh(g,ground.material);mesh.receiveShadow=true
    distant.add(mesh)
  }
  const river=group.getObjectByName('The Glass River')
  const sea=new T.PlaneGeometry(200,140,170,135)
  sea.rotateX(-Math.PI/2)
  const a=sea.attributes.position,attr=new Float32Array(a.count*2),indices=[]
  for(let j=0;j<a.count;j++){
    const x=a.getX(j),z=a.getZ(j)
    attr[j*2]=-.68-map.height(x,z)
    attr[j*2+1]=x-map.riverX(z)
  }
  const index=sea.index.array
  for(let j=0;j<index.length;j+=3){
    const x=a.getX(index[j]),z=a.getZ(index[j])
    if(z>5.3 && (abs(x)>30||z>30))indices.push(index[j],index[j+1],index[j+2])
  }
  sea.setIndex(indices);sea.setAttribute('channelDepth',new T.BufferAttribute(attr,2))
  const lake=new T.Mesh(sea,river.material);lake.position.y=-.69;lake.name='The Glass River';distant.add(lake)
  for(let j=0;j<3580;j++){
    const x=(random()-.5)*120,z=12-random()*64
    if(abs(x)<31.3&&z>-26.5||map.roadDist(x,z)<1.3||!clear(x,z,6.5))continue
    const y=map.height(x,z)
    if(y<-.04)continue
    if(random()>.35+.3*cos(x*.67+z*.16)+.27*sin(z*.54))continue
    let h=1.04+random()*3.91,b=.59+random()*.41
    if(random()>.79){
      trunks.rock(tint(0x8b826c,.56+random()*.44),x,y-.15,z,h*.43,h*.24,h*.25,x,.05,.1)
      continue
    }
    trunks.pole(0x59422e,x,y+h*.34,z,h*.019,h*.73,h*.019)
    for(let i=0;i<3;i++)forest.branch(2,x,y+h*.045,z,h*.55,h,i*TAU/3+x,.16,b)
  }
  for(const [u,v] of huts){
    for(let i=0;i<126;i++){
      const a=random()*TAU,d=5.2+random()*5.14,x=u+sin(a)*d,z=v+cos(a)*d,y=map.height(x,z)
      if(map.roadDist(x,z)<1.15)continue
      const h=.24+random()*.62
      for(let j=0;j<4;j++)forest.branch(i%3===0?0:1,x,y-.07,z,h*1.61,h*1.51,j*1.57+x,.41,.83+random()*.31)
      if(i%6===0)trunks.rock(0x968571,x,y-.22,z,h*.91,h*.65,h*.74,a)
    }
  }
  distant.add(forest.mesh(),trunks.mesh(null,false))
  group.add(distant)
  return distant
}
