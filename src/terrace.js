// Recollections stage an event using the actual participants at the time
// it happened. The landscape beyond the open colonnade is the live town.
import * as T from 'three'
import {makePerson} from './actors.js'
import {vec,tint,TAU,Batch} from './geometry.js'
import {Mason,brass,ink,bronze,gold,disk,shaft,hoop,tip,sphere,candle,flowers,food,book,cup,ring,oak,walnut} from './insideKit.js'
import {castFor} from './remember.js'
const {sin,cos,PI}=Math
const ivory=0xffefd3,wine=0x982447,jade=0x204b42
function rose(m,x,y,z,size,colour){
 const {b,r}=m,a=r()*TAU
 for(let k=0;k<7;k++){
  const d=a+k*TAU/7
  b.rock(tint(colour,.79+r()*.33),x+cos(d)*size*.5,y+sin(d)*size*.5,z,size*.61,size*.42,size*.33,d,.3,d+.6)
 }
 b.puff(m.tone(0xffcc69),x,y,z+size*.33,size*.37,size*.37,size*.29)
}
function spray(m,x,y,z,n,w,colors){
 const {r,b}=m
 for(let j=0;j<n;j++){
  const a=TAU*r(),s=w*r()**.5,px=x+cos(a)*s,py=y+sin(a)*s,pz=z+r()*.093
  b.rock(m.pick([0x337055,0x486837,0x668441,0x244d40]),px,py,pz,.026,.084,.019,a,.54,-a+1.2)
  if(j%4===0)rose(m,px,py,pz+.04,.026+r()*.032,m.pick(colors))
 }
}
function tree(m){
 const {r,b}=m
 let start=[.57,.06,-.67]
 const blossoms=[0xffc4c2,0xf2a6a3,0xffece4,0xe2757c,0xffdfca]
 for(let j=0;j<7;j++){
  const x=.63+.084*sin(j*1.3),y=.24+j*.228,z=-.65
  shaft(b,walnut,start,[x,y,z],.058-.006*j)
  for(let k=0;k<2;k++){
   const a=j*4+k*PI
   const end=[x+cos(a)*(.19+r()*.35),y+.16+r()*.175,z+sin(a)*.33]
   shaft(b,oak,[x,y,z],end,.019)
   if(j>1)spray(m,...end,22,.16,blossoms)
  }
  start=[x,y,z]
 }
 for(let i=0;i<46;i++){
  const a=i/46*TAU
  b.puff(m.tone(0x655632),.62+.265*sin(a),.025,-.65+.264*cos(a),.09,.066,.08)
 }
 b.beam(0xb08143,1.13,.02,.04,1.37,.96,.03,.023)
 b.box(0x717580,1.12,.09,.03,.156,.21,.033,0,0,-.19)
 hoop(b,oak,1.382,1,.028,.082,.016,14)
}
function bell(root,x,y,z,s){
 const b=new Batch(),pivot=new T.Group()
 const g=new T.LatheGeometry([[0,0],[.072,-.04],[.094,-.14],[.125,-.204],[.16,-.25],[.17,-.26],[.17,-.274],[.128,-.265],[.08,-.155],[0,-.15]].map(([x,y])=>new T.Vector2(x,y)),30)
 b.add(g,tint(0xe6a646));g.dispose()
 disk(b,brass,0,-.055,0,.094,.019)
 disk(b,gold,0,-.224,0,.143,.013)
 disk(b,bronze,0,-.253,0,.015,.138)
 sphere(b,0x70411a,0,-.319,0,.034)
 for(let i=0;i<16;i++)b.dot(gold,cos(i*PI/8)*.105,-.15,sin(i*PI/8)*.105,.012,.037,.012)
 pivot.add(b.mesh(new T.MeshStandardMaterial({vertexColors:true,metalness:.34,roughness:.36,emissive:0x4d250a,emissiveIntensity:.4})))
 pivot.position.set(x,y,z);pivot.scale.setScalar(s);root.add(pivot)
 return pivot
}
function giftBasket(m,species,amount){
 const b=m.b,pear=species==='pear'
 // Overlapping willow bands and uprights let the light through the weave.
 for(let i=0;i<7;i++)hoop(b,i%2?0xc69052:0xb07336,0,.44+i*.017,.36,.108+i*.008,.009,28,true)
 for(let i=0;i<18;i++){
  const a=TAU*i/18
  shaft(b,0xe1b06d,[sin(a)*.1,.432,.36+cos(a)*.1],[sin(a)*.156,.547,.36+cos(a)*.156],.009)
 }
 for(let i=0;i<16;i++){
  const point=a=>[.153*cos(a),.544+.204*sin(a),.36-.029*sin(a)]
  shaft(b,0xb97739,point(i*PI/16),point((i+1)*PI/16),.012)
 }
 disk(b,0xf1d6aa,0,.54,.36,.145,.025)
 const n=Math.min(7,amount)
 for(let i=0;i<n;i++){
  const a=i*2.4,x=n===1?0:sin(a)*.087,z=.37+(n===1?0:cos(a)*.08),y=.604+(i>3?.072:0)
  sphere(b,pear?0xeeb934:i%2?0xe37a2c:0xcf3321,x,y,z,.059,.051,.058)
  if(pear)sphere(b,0xffd759,x,y+.038,z,.038,.044,.038)
  shaft(b,walnut,[x,y+.04,z],[x+.012,y+.098,z],.006)
  b.rock(0x628836,x+.034,y+.079,z,.038,.015,.018,.25,.12,.4)
 }
}
function pavilion(m,kind,plan){
 const {b,g,r,root}=m, wedding=kind==='vows',outside=wedding||kind==='orchard'||kind==='ribbons'||kind==='dance'
 const marble=wedding?0xd7c5ad:outside?0x928377:0x633420
 const colors=wedding?[0xfff3d8,0xf8d4ba,0xdb667b,0xac2547]:[0xffbc32,0xe85442,0xe79149,0xffd08d]
 const bells=[]
 b.box(ink,0,-.1,0,7,.12,4)
 for(let i=-3;i<7;i++)for(let j=-6;j<=6;j++)b.box(m.tone(marble,.67,.47),j*.48+.24*(i%2),-.035,.28*i,.474,.069,.275)
 for(let i=-20;i<=20;i++){
  b.box(m.tone(marble),i*.158,.137,-.973,.149,.132,.147)
  b.box(ink,i*.158,.063,-.973,.035,.13,.045)
 }
 for(const y of [.185,.237])b.box(y>.2?brass:walnut,0,y,-.968,6.8,.061,.182)
 if(wedding||!outside){
  b.box(wedding?wine:jade,0,.004,.23,1.51,.01,2.18)
  for(const q of [-1,1])for(let i=0;i<2;i++)b.box(gold,q*(.686+i*.043),.011,.235,i?.009:.016,.005,2.13)
  for(let i=0;i<32;i++)for(const q of [-1,1])b.box(gold,q*.638,.011,i*.065-.815,.03,.003,.03,PI/4)
 }
 if(kind==='orchard')tree(m)
 for(const q of [-1,1]){
  const x=q*1.05,z=-.39
  if(kind!=='orchard'){
   for(let k=0;k<7;k++){
    const y=k*.277+.138
    b.box(m.tone(marble),x,y,z,.195,.276,.191)
    b.box(m.tone(bronze),x,y,z+.099,.105,.247,.017)
    b.box(m.tone(brass),x,y,z+.111,.05,.13,.008,0,0,.28)
   }
   for(const y of [.08,.27,1.37,1.5,1.66]){
    b.box(m.tone(marble),x,y,z,.257,.081,.246)
    b.box(brass,x,y+.043,z,.26,.015,.258)
   }
   for(let i=0;i<16;i++){
    const a=i/15*PI*.5,px=1.04*q*cos(a),py=1.23+.61*sin(a)
    b.box(m.tone(marble),px,py,z,.125,.22,.165,0,0,q*(PI/2-a))
    if(wedding||outside)spray(m,px,py,z+.105,11,.085,colors)
    if(i%3===0){
     const h=.084+r()*.118
     b.beam(gold,px,py,z,px,py-h,z,.004)
     sphere(g,0xffbb4b,px,py-h,z,.022,.042,.022)
    }
   }
   for(let j=0;j<12;j++)spray(m,x+.09*sin(j*1.03),.24+j*.094,z+.111,10,.081,colors)
   if(wedding){
    b.beam(brass,.49*q,1.72,z,.49*q,1.595,z,.009)
    bells.push(bell(root,.49*q,1.612,z,.57))
   }
  }
  for(let i=0;i<4;i++){
   const X=q*(1.12+.283*i),Z=.224-.35*r()
   flowers(m,X,0,Z,.72+r()*.55,m.pick(colors))
   candle(m,X-q*.084,.014,Z+.216,.55+r()*.49,i%2)
  }
  for(let i=0;i<25;i++){
   const X=q*(.84+r()*1.94),Z=-.86+r()*2.03
   b.rock(m.pick([0x264a37,0x536e34,0x738d35]),X,.02,Z,.082,.052,.218,r()*PI)
   if(i%3===0)rose(m,X,.103,Z,.046,m.pick(colors))
  }
 }
 if(wedding)bells.push(bell(root,0,1.79,-.4,1.03))
 if(!outside){
  for(const q of [-1,1])for(const z of [.175,.537])disk(b,walnut,.37*q,.19,z,.029,.38)
  b.box(oak,0,.385,.355,1.04,.062,.502)
  b.box(0x982d39,0,.419,.352,.54,.013,.53)
  for(let q of [-1,1]){
   b.box(brass,q*.215,.428,.355,.026,.006,.53)
   cup(b,brass,q*.35,.421,.406,.059,.096)
   candle(m,q*.443,.422,.252,.525)
  }
  if(kind==='wave'){
   disk(b,bronze,0,.432,.36,.157,.04)
   cup(b,0x247c9c,0,.451,.36,.075,.181)
   hoop(b,gold,0,.626,.36,.075,.009,24,true)
   disk(g,0x46eaff,0,.619,.36,.07,.013)
  }
  else if(kind==='basket')giftBasket(m,plan.species,plan.row.amount)
  else if(kind==='bread')food(m,0,.43,.384,1.06)
  else{
   book(m,0,.43,.35,.42,.28,.038,wine)
   for(const q of [-1,1]){
    b.box(ivory,q*.097,.48,.35,.193,.01,.247)
    for(let i=0;i<5;i++)b.box(ink,q*.098,.487,.31+i*.016,.151,.002,.003)
    for(let i=0;i<8;i++)disk(b,ink,.03*q+q*i*.017,.49,.308+.017*(i%5),.006,.005)
   }
  }
 }
 for(let i=0;i<170;i++){
  const x=(r()-.5)*4
  b.rock(m.pick(colors),x,.0155+r()*.004,r()*1.96-.89,.016,.003,.031,r()*PI)
 }
 return bells
}
export function terrace(world,treeId){
 const plan=castFor(world.town,treeId)
 if(!plan)return null
 const {kind,cast,row}=plan
 const root=new T.Group(),parts=[],props={seed:world.town.seed,glows:[]}
 root.position.set(-2.46,6.26,17.68)
 const m=new Mason(props,root,kind+row.id),bells=pavilion(m,kind,plan),r=m.r
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.77,metalness:.105})
 const lit=new T.MeshBasicMaterial({vertexColors:true})
 root.add(m.b.mesh(mat),m.g.mesh(lit,false))
 const figures=cast.map((p,i)=>{
  const actor=makePerson(p,world.town.seed,false,kind==='vows'||kind==='dance')
  const dir=i?1:-1, seated=kind==='basket'||kind==='bread'||kind==='verse'||kind==='wave'
  actor.position.set((seated?.321:.245)*dir,0,seated?-.065:0)
  actor.rotation.y=-dir*(seated?.41:.78)
  actor.userData={...actor.userData,key:'person:'+p.id,kind:'person',id:p.id,person:p}
  root.add(actor)
  return actor
 })
 const leaves=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({color:kind==='vows'?0xffdacf:0xffc457,side:T.DoubleSide}),88)
 const dummy=new T.Object3D()
 for(let i=0;i<leaves.count;i++)parts.push([r()*4-2,r()*2.9,r()*1.88-.95,r()*TAU])
 leaves.frustumCulled=false;root.add(leaves)
 const key=new T.PointLight(0xffe1aa,3.6,4.8,1.75);key.position.set(-.54,1.84,1.38)
 const rim=new T.PointLight(0xff8a4e,2.21,2.3,1.9);rim.position.set(.88,.87,-.57)
 const shade=new T.Mesh(new T.PlaneGeometry(.59,.31),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 v;void main(){gl_FragColor=vec4(.025,.011,.006,.56*pow(1.-smoothstep(.04,.51,distance(v,vec2(.5))),1.8));}'
 }))
 shade.rotation.x=-PI/2;const shadows=[shade,shade.clone()]
 root.add(...shadows)
 let water
 if(kind==='wave'){
  water=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:0x70ebff,transparent:true,opacity:.78,blending:T.AdditiveBlending,depthWrite:false}),137)
  root.add(water)
  water.frustumCulled=false
 }
 root.add(key,rim);world.scene.add(root)
 function update(time){
  if(water){
   const h=.25+.26*(.5+.5*sin(time*1.6))
   for(let i=0;i<water.count;i++){
    const n=(time*.62+i/137)%1,q=n*10+time*1.6,rad=.025+.099*n
    dummy.position.set(sin(q)*rad-.125*n,.63+n*h,cos(q)*rad+.36)
    if(i%4===0)dummy.position.x+=.26*n*sin(i*234)
    dummy.scale.setScalar((i%4===0?.006:.019)*(1-.66*n));dummy.updateMatrix()
    water.setMatrixAt(i,dummy.matrix)
   }
   water.instanceMatrix.needsUpdate=true
  }
  for(const [i,a] of figures.entries()){
   a.userData.animate(time,kind==='dance')
   const dir=i?1:-1
   if(kind==='dance'){
    const theta=time*1.39+.44
    a.position.set(dir*.288*cos(theta),.011,dir*.247*sin(theta))
    a.rotation.y=-theta-dir*1.201
   }else if(kind==='vows'||kind==='ribbons'){
    a.rotation.y=dir*(-.8-.47*(.5+.5*sin(time*1.56)))
    a.position.x=dir*(.245-.033*sin(time*1.56))
   }
   shadows[i].position.copy(a.position);shadows[i].position.y=.019
   const face=a.getObjectByName('Head')
   face.rotation.y+=(i?-.27:.27)*(.58+.42*sin(time*1.4))
   face.rotation.x+=.056*sin(time*2.65+i)
  }
  bells.forEach((b,i)=>{b.rotation.z=.49*sin(time*3.8-i*1.1)})
  key.intensity=3.7+.146*sin(time*11)
  parts.forEach(([x,y,z,a],i)=>{
   dummy.position.set(x+.19*sin(a+time*1.6),2.85-((y+time*(.26+.17*sin(a)))%2.9),z+.148*cos(a+time))
   dummy.rotation.set(a+time*2,a+time*1.72,a+time)
   dummy.scale.set(.014,.024,.003);dummy.updateMatrix()
   leaves.setMatrixAt(i,dummy.matrix)
  });leaves.instanceMatrix.needsUpdate=true
 }
 update(world.visualTime)
 return {root,figures,update,title:row.title,kind,dispose(){
  root.removeFromParent()
  leaves.dispose();leaves.material.dispose();shade.material.dispose();water?.dispose();water?.material.dispose();mat.dispose();lit.dispose()
  const disposed=new Set()
  for(const bell of bells)bell.children[0].material.dispose()
  root.traverse(o=>{if(o.geometry&&!disposed.has(o.geometry)){o.geometry.dispose();disposed.add(o.geometry)}})
 }}
}
