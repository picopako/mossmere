import * as T from 'three'
import {Batch,clamp,rng,smooth,tint,vec,TAU} from './geometry.js'
import {LanternFlotilla,lanternNight,votiveCount} from './riverLanterns.js'
const {sin,cos,sqrt,abs,floor,round,hypot,max,min}=Math
const honey=0xe5ad50,gilt=0xffdf93,oak=0x69402a,iron=0x573b31
const colours={
 Spring:[0xea4c50,0xfed061,0x31aa9f,0xffe9ba,0xd74652,0x83af72],
 Summer:[0x218698,0xeaba65,0x3f6b9c,0xf6d28d,0xab474b,0xc87930],
 Autumn:[0xad3820,0xe5a033,0x6c743b,0xefc975,0x984032,0xcb7924],
 Winter:[0x2a5c75,0xd0e4d9,0x356657,0xe4b15d,0xac3131,0xe6c886],
 wedding:[0xf4e2b7,0xcc7c78,0xb57453,0xe9b1a9,0xffe7c5,0x7e9c66],
 birth:[0xe99c80,0x85b49c,0xc4d68b,0xffdeab,0xd6a2ab,0x5f9a8d],
 peace:[0x356884,0xeed7a6,0x458682,0xf0cf85,0x565a92,0xffddb4],
}
const at=(a,b,q)=>a+(b-a)*q
const palette=a=>colours[a.kind]||colours[a.season]
const arches={
 chapel:[4.72,-5.93,8.23,-5.49],mill:[10.49,.606,15.37,.411],
 farm:[11.65,5.91,16.12,5.83],wizard:[-17.53,5.01,-14.71,4.61],
 inn:[4.76,1.56,7.94,1.1],
}

// Narrow folds, separately painted hems, and a gold lozenge picked out in the
// silk. Vertices on the cord remain pinned as the wind catches each loose tip.
function triangle(b,col,u,v,w){
 const normal=vec().crossVectors(vec().fromArray(v).sub(vec().fromArray(u)),vec().fromArray(w).sub(vec().fromArray(u))).normalize()
 const i=b.p.length/3
 for(const pt of [u,v,w]){
  b.p.push(pt[0],pt[1],pt[2])
  b.n.push(normal.x,normal.y,normal.z)
  b.c.push(col.r,col.g,col.b)
  b.wind.push(pt[3])
 }
 b.i.push(i,i+1,i+2)
}
function silk(b,clock){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.ribbonTime=clock
  shader.vertexShader='attribute float sway; uniform float ribbonTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float bend=sin(position.x*3.03+position.z*2.17+ribbonTime*2.2);
   float gust=.5+.5*sin(position.z*.72+position.x*1.18+ribbonTime*.93);
   transformed.x+=sway*(.03+.044*bend)*gust;
   transformed.z+=sway*(.048+.064*bend)*gust;
   transformed.y+=sway*.014*gust*(1.+bend);
  `)
 }
 const mesh=b.mesh(mat,false)
 mesh.geometry.setAttribute('sway',new T.Float32BufferAttribute(b.wind,1))
 return mesh
}
function tail(b,cp,mid,wide,h,colour,k,floral){
 const folds=floral?4:6
 function xy(x,y){
  const p=cp(mid+wide*x*(1-y)*.5)
  const drape=sin(x*5+k)*.023*(1-y)
  return [p[0]+y*.085,p[1]-h*y-.021,p[2]+drape+y*(.091+.086*cos(k)),y*y]
 }
 for(let j=0;j<folds;j++){
  const a=2*j/folds-1,u=a+2/folds
  const v=xy(0,1),l=xy(a,0),r=xy(u,0)
  const c=tint(colour,.961+.109*sin(1.59*j+k))
  triangle(b,c,l,v,r)
 }
 const trim=(x,y)=>{
  const pt=xy(x,y);pt[2]+=.008;return pt
 }
 const t=tint(gilt,.92)
 for(const s of [-1,1])triangle(b,t,trim(s,0),trim(s,.976),trim(s*.912,0))
 if(!floral){
  const a=trim(0,.115),l=trim(-.245,.292),r=trim(.245,.292),z=trim(0,.509)
  triangle(b,t,a,l,z);triangle(b,t,a,z,r)
 }
}
function blossom(b,x,y,z,r,c,R){
 const rot=R()*TAU
 for(let i=0;i<4;i++){
  const a=rot+i*TAU*.25
  b.dot(tint(c,.89+R()*.27),x+r*.59*cos(a),y+r*.51*sin(a),z,r*.68,r*.62,r*.51,a,.21,.31)
 }
 b.dot(0xefd079,x,y,z+r*.52,r*.45,r*.43,r*.38)
}
function light(b,fire,x,y,z,s){
 b.cyl(iron,x,y-.123*s,z,.089*s,.063*s,.089*s)
 b.cyl(honey,x,y+.123*s,z,.104*s,.04*s,.104*s)
 b.cyl(gilt,x,y-.181*s,z,.012*s,.093*s,.012*s)
 b.dot(honey,x,y-.237*s,z,.028*s,.046*s,.028*s)
 fire.rock(0xf9ad57,x,y,z,.143*s,.166*s,.143*s)
 b.cyl(0x964129,x,y-.052*s,z,.144*s,.011*s,.144*s)
 b.cyl(0x964129,x,y+.047*s,z,.144*s,.011*s,.144*s)
}
function silkWreath(b,x,y,z,a,R,palette){
 for(let i=0;i<10;i++){
  const q=i*TAU*.1,xx=x+.122*sin(q),zz=z+.122*cos(q)
  b.dot(i%2?0x65823d:0x39582d,xx,y+.044*sin(q*3),zz,.059,.097,.072,R()*TAU,.5,R()-.5)
  if(i%3===0)blossom(b,xx,y+.024,zz,.064,palette[i%palette.length],R)
 }
 const s=a%2===0?-1:1
 b.box(palette[a%palette.length],x+.097*s,y-.15,z+.016,.059,.31,.034,.16,.01,.235*s)
 b.box(gilt,x-.053*s,y-.2,z+.087,.035,.39,.02,.23,.13,-.133*s)
}
function post(b,x,y,z,h,i,pal,r){
 b.cyl(0x82603b,x,y+.101,z,.145,.216,.145)
 b.cyl(0xb3905f,x,y+.217,z,.136,.04,.136)
 b.pole(oak,x,y+h*.49,z,.052,h*1.112,.052)
 for(const n of [.28,h-.08,h+.108])b.cyl(honey,x,y+n,z,.072,.062,.072)
 b.dot(honey,x,y+h+.21,z,.121,.172,.121)
 b.dot(gilt,x,y+h+.34,z,.063,.089,.063)
 silkWreath(b,x,y+h-.015,z,i,r,pal)
 silkWreath(b,x,y+h*.46,z,i+1,r,pal)
 return [x,y+h,z]
}
function span(state,from,to,sag,mode){
 const {b,fire,r,cloth,pal,glows,season}=state
 const L=hypot(from[0]-to[0],from[2]-to[2])
 const path=q=>[at(from[0],to[0],q),at(from[1],to[1],q)-4*q*(1-q)*sag,at(from[2],to[2],q)+.067*sin(Math.PI*q)]
 const n=round(L/.615)
 for(let i=0;i<n*2;i++)b.beam(0x704830,...path(i/(2*n)),...path((i+1)/(2*n)),.013)
 const flower=season==='Spring'?0xf5a7aa:season==='Winter'?0xe4f7f8:0xffcd71
 for(let j=0;j<n;j++){
  const mid=(j+.5)/n,point=path(mid)
  const shade=pal[(j+state.offset)%pal.length]
  if(mode==='lamps'||j%6===4){
   const [x,y,z]=point
   const h=.29+r()*.071
   b.beam(iron,x,y,z,x,y-h,z,.008)
   const s=mode==='lamps'?1.13:.857
   light(b,fire,x,y-h,z,s)
   glows.push([x,y-h,z,.75*s])
  }else{
   const width=(.776+.122*r())/n
   tail(cloth,path,mid,width,(mode==='bridge'?.432:.518)*(.86+.31*r()),shade,j+r(),mode==='bridge')
  }
  if(mode==='lamps'||j%3===0){
   const [x,y,z]=path(j/n)
   for(let u=-1;u<=1;u++)b.dot(u===0?0x385c2c:0x7a923f,x+u*.063,y,z,.064,.105,.046,.45,u*.21,.7*u)
   blossom(b,x,y,z+.042,.061,flower,r)
  }
 }
}
function altarWinter(b,fire,glow,x,y,z,r){
 for(let k=0;k<4;k++){
  const px=x+r()*.27,pz=z+r()*.18,h=.135+.266*r()
  b.cyl(0x9d7840,px,y+.038,pz,.092,.076,.092)
  b.pole(0xe8d4a8,px,y+h*.5+.057,pz,.06,h,.06)
  fire.dot(0xffcf66,px,y+h+.118,pz,.037,.081,.037)
  glow.push([px,y+h+.113,pz,.39])
 }
}
function festiveLights(geom){
 return geom.mesh(new T.MeshLambertMaterial({vertexColors:true,emissive:0xff9d38,emissiveIntensity:.08}),false)
}
function glowingPoints(size,brightness=1){
 const g=new T.BufferGeometry()
 const p=new T.BufferAttribute(new Float32Array(size*3),3),c=new T.BufferAttribute(new Float32Array(size*3),3),s=new T.BufferAttribute(new Float32Array(size),1)
 g.setAttribute('position',p);g.setAttribute('tint',c);g.setAttribute('diameter',s)
 const mat=new T.ShaderMaterial({
  uniforms:{scale:{value:500},power:{value:brightness}},
  vertexShader:`
   attribute vec3 tint; attribute float diameter; uniform float scale; varying vec3 hue;
   void main(){
    hue=tint;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_PointSize=clamp(diameter*scale*projectionMatrix[1][1]/max(gl_Position.w,1.),1.,112.);
   }`,
  fragmentShader:`
   varying vec3 hue; uniform float power;
   void main(){
    float d=length(gl_PointCoord-.5)*2.;
    float a=(.69*exp(-d*5.4)+.65*exp(-d*d*140.))*(1.-smoothstep(.71,1.,d));
    gl_FragColor=vec4(hue,a*power);
   }`,
  depthWrite:false,transparent:true,blending:T.AdditiveBlending
 })
 const points=new T.Points(g,mat)
 points.frustumCulled=false;points.renderOrder=7
 points.onBeforeRender=renderer=>{mat.uniforms.scale.value=renderer.domElement.height*.5}
 let index=0
 return {
  points,
  put(x,y,z,w,col,lum){
   c.setXYZ(index,col.r*lum,col.g*lum,col.b*lum);p.setXYZ(index,x,y,z);s.setX(index,w);index++
  },
  flush(){g.setDrawRange(0,index);points.visible=!!index;p.needsUpdate=c.needsUpdate=s.needsUpdate=true;index=0}
 }
}
function silkLantern(){
 const b=new Batch()
 b.pole(0xffb447,0,.011,0,.149,.315,.149)
 for(const h of [-.139,.141])b.cyl(0xb9612b,0,h,0,.154,.029,.154)
 for(const h of [-.08,.08])b.cyl(0xffcb78,0,h,0,.152,.017,.152)
 b.cyl(0x86331a,0,-.167,0,.109,.043,.109)
 b.dot(0xffbf49,0,-.207,0,.054,.072,.054)
 const m=b.mesh(new T.MeshLambertMaterial({vertexColors:true,emissive:0xf8901d,emissiveIntensity:.8}),false)
 const group=new T.InstancedMesh(m.geometry,m.material,26)
 group.frustumCulled=false
 return group
}
function driftingPetals(season){
 const colours=season==='Spring'?[0xffd5d0,0xffb6a9,0xf2bfde]:season==='Winter'?[0xe6f8ff,0xb4d7eb]:coloursForLeaf(season)
 const g=new T.CircleGeometry(.05,5)
 g.scale(1,.55,1)
 const petals=new T.InstancedMesh(g,new T.MeshLambertMaterial({side:T.DoubleSide}),168)
 for(let i=0;i<168;i++)petals.setColorAt(i,new T.Color(colours[i%colours.length]))
 petals.frustumCulled=false
 return petals
}
const coloursForLeaf=season=>season==='Autumn'?[0xbd542a,0xf7b349,0xd77f37]:[0xe9ca72,0xbed485]
const target=new T.Object3D()
const flare=new T.Color(0xffbd66)
const display=[0xffad49,0xf6edb8,0x56e1d6,0xf6899b,0xcda9ff].map(c=>new T.Color(c))
function release(root){
 root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()})
 root.clear()
}

export class Pageantry{
 constructor(scene,map,town){
  this.root=new T.Group()
  this.root.name='Ribbons and lanterns'
  this.root.userData.dynamic=true
  scene.add(this.root)
  this.map=map;this.clock={value:0}
  this.last=''
  this.update(0,0,town,0,town.festivals?.active?.season||'Spring')
 }
 setDress(town,a){
  const {root,map}=this
  release(root)
  this.flotilla=null
  root.visible=!!a
  if(!a)return
  const r=rng(town.seed+'|streamers|'+a.id),pal=palette(a)
  const b=new Batch(),fire=new Batch(),cloth=new Batch()
  cloth.wind=[]
  const glows=this.glows=[]
  const state={r,b,fire,cloth,pal,glows,season:a.season,offset:a.colour}
  const stake=(x,z,h,i=0,warp=true)=>{
   if(warp)[x,z]=map.warp(x,z)
   return post(b,x,map.height(x,z)-.048,z,h,i,pal,r)
  }
  const w=stake(-2.919,-2.334,2.995,1,false),e=stake(1.72,-2.142,3.082,3)
  span(state,w,e,.429,'flags')
  const arch=arches[a.quiet?'inn':a.venue]
  if(arch){
   const [x,z,u,v]=arch
   const left=stake(x,z,2.61,2),right=stake(u,v,2.71,4)
   span(state,left,right,.331,a.kind==='stars'||a.kind==='longest'?'lamps':'flags')
  }
  if(a.splendour>=2){
   const west=[map.bx-2.97,2.569,map.bridgeZ-.98],east=[map.bx+2.97,2.569,map.bridgeZ-.98]
   span(state,west,east,.491,a.kind==='lights'?'lamps':'bridge')
   for(const [x,y,z] of [west,east])silkWreath(b,x,y-.72,z,2,r,pal)
   const A=stake(-1.925,4.633,3.464,2),B=stake(3.97,4.639,3.334,4)
   span(state,A,B,.477,'flags')
   if(a.splendour>=3){
    const K=stake(8.718,1.173,3.374,0,false)
    span(state,B,K,.411,'lamps')
    const corner=stake(4.553,-5.112,2.813)
    span(state,e,corner,.327,'flags')
    if(a.splendour===4){
     const far=stake(11.613,.64,2.686)
     span(state,K,far,.368,'flags')
    }
   }
  }
  if(a.season==='Winter'||a.kind==='peace'){
   for(const [x,z] of [[-2.82,-3.53],[.386,-3.442],[4.22,-5.241],[6.991,-5.678],[-2.04,5.24],[3.869,4.16]])altarWinter(b,fire,glows,x,map.height(x,z),z,r)
  }
  const fittings=b.mesh(null,false)
  this.lamps=festiveLights(fire)
  this.halo=glowingPoints(128+votiveCount)
  this.stars=glowingPoints(1450)
  this.sky=silkLantern()
  this.petals=driftingPetals(a.season)
  root.add(fittings,this.lamps,silk(cloth,this.clock),this.halo.points,this.stars.points,this.sky,this.petals)
  this.drift=Array.from({length:168},()=>[r(),r(),r(),r(),r(),r()])
  this.flames=Array.from({length:26},()=>[r(),r(),r(),r()])
  this.sparkData=Array.from({length:85},(_,j)=>{
   const angle=j*2.39996,ny=2*(j+.5)/85-1,nr=sqrt(1-ny*ny)
   return [cos(angle)*nr,ny,sin(angle)*nr,.68+.46*r(),r()]
  })
 }
 update(time,dt,town,night=0,season='Spring'){
  const a=town.festivals?.active
  const key=a?a.id+'-'+a.splendour+'-'+a.quiet:'none'
  if(this.last!==key){this.last=key;this.setDress(town,a)}
  if(!a)return
  this.clock.value=time*(.81+Math.min(.74,(town.climate?.today?.wind||10)/49))
  const hour=((town.time*24+8)%24+24)%24
  const evening=smooth(16.9,19.8,hour)
  const light=max(night,evening*.7)
  this.lamps.material.emissiveIntensity=.051+light*1.49
  for(const [x,y,z,s] of this.glows)this.halo.put(x,y,z,s*(1.23+light),flare,(.083+light*.79)*(.913+.087*sin(time*2+x*4)))
  // The same river carries paper lanterns down to the estuary and a procession
  // of airborne lights over the hills. Rain and wind keep the sky lanterns in.
  const outside=brightEvening(town,a)&&hour>=17
  const flotilla=outside&&hour>=18&&lanternNight(town,a)
  if(flotilla){
   if(!this.flotilla){
    this.flotilla=new LanternFlotilla(this.map,town.seed,a,palette(a))
    this.root.add(this.flotilla.root)
   }
   this.flotilla.update(time,smooth(18,18.8,hour)*(1-smooth(23.57,24,hour)),light,this.halo)
  }else if(this.flotilla)this.flotilla.root.visible=false
  const count=outside?min(26,5+a.splendour*5):0
  this.sky.count=count;this.sky.visible=count>0
  for(let j=0;j<count;j++){
   const [u,v,w,k]=this.flames[j]
   const q=(time*(.019+.013*k)+u)%1
   const river=!flotilla&&j%4===1&&(town.climate?.ice||0)<.74
   const z=river?3.916+q*8.06:-6+v*9-4*q
   const x=river?this.map.riverX(z)+.81*sin(j+time*.47):-9.7+v*16+3*q+sin(time*.52+j)*.274
   const y=river?-.432+.04*sin(time*2+j):1.06+q*11+w*.9
   const size=(.6+w*.73)*smooth(0,.1,q)*(1-smooth(.76,1,q))*smooth(17,18.55,hour)
   target.position.set(x,y,z);target.scale.setScalar(size)
   target.rotation.set(.136*sin(time*.81+j),w+time*.32,.084*sin(time+j));target.updateMatrix()
   this.sky.setMatrixAt(j,target.matrix)
   this.halo.put(x,y,z,1.27*size,flare,1)
   if(river)for(let k=0;k<5;k++)this.halo.put(x+sin(k*2.53+time*3)*.081,-.6,z+.259+k*.132,(.612-.056*k)*size,flare,.46-.072*k)
  }
  if(count)this.sky.instanceMatrix.needsUpdate=true
  this.halo.flush()
  // Light, papery petals tumble in short gusts rather than falling in lockstep.
  const n=season==='Spring'?154:season==='Summer'?54:98
  this.petals.count=n
  this.petals.visible=town.weather!=='Storm'
  if(this.petals.visible){
   for(let j=0;j<n;j++){
    const [u,v,w,r,k,d]=this.drift[j],q=(time*(.077+.067*d)+k)%1
    const x=-14+24*u+2*q+.613*sin(time*1.37+v*TAU),z=-7+14*v+.57*cos(time*.94+u*TAU)
    const y=6.62*(1-q)+.22+.169*sin(time*1.29+v*TAU)
    const s=(.59+r*.68)*smooth(0,.19,q)*(1-smooth(.82,1,q))
    target.position.set(x,y,z)
    target.rotation.set(time*(1.29+w)+r,w*TAU+time*.887,q*7.2+v*TAU)
    target.scale.setScalar(s);target.updateMatrix();this.petals.setMatrixAt(j,target.matrix)
   }
   this.petals.instanceMatrix.needsUpdate=true
  }
  if(a.show&&outside&&hour>=19){
   for(let j=0;j<3;j++){
    const when=time*.201+j*.357,phase=when%1
    if(phase>.664)continue
    const k=floor(when)+a.id*7+j*13
    const x=(j===0?-9:j===1?5:11)+3.39*sin(k*8.21)
    const y=7.678+1.491*sin(k*23.71)
    const z=-5.89+cos(k*1.53)*3.2
    const power=3.46+.588*sin(k*1.99)
    const tone=display[k%display.length]
    for(const [dx,dy,dz,s,w] of this.sparkData)for(let l=0;l<5;l++){
     const p=phase-l*.0141
     if(p<0)continue
     const fade=(1-smooth(.252+.132*w,.537+.117*w,p))*(1-l*.184)
     const len=(1-Math.exp(-5.16*p))*power*s
     this.stars.put(x+len*dx,y+len*dy-p*p*8.34,z+len*dz,l===0?.394:.27,w>.88?flare:tone,fade*2.14)
    }
   }
  }else if(evening>.01&&town.weather!=='Storm'){
   for(let j=0;j<76;j++){
    const [u,v,w,d]=this.drift[j],f=.54+.46*sin(time*(1.926+w)+d*42)
    this.stars.put(-9+18*u+.5*sin(time*.66+j),.52+3.38*w+.38*cos(time+v*TAU),-5+12*v,.228,flare,f*f*evening)
   }
  }
  this.stars.flush()
 }
 dispose(){
  release(this.root);this.root.removeFromParent()
 }
}
const brightEvening=(town,a)=>!a.quiet&&!['Storm','Rain','Snow'].includes(town.weather)
