import * as T from 'three'
import {Batch,TAU,PI,rng,tint,clamp,vec} from './geometry.js'
import {conservatory,lantern} from './gardenHouse.js'
import {ensureGarden} from './garden.js'
const {cos,sin,sqrt,abs,pow,atan2,hypot}=Math
const bronze=0x264440,green=0x397163,gold=0xe9b451,gilt=0xffdb86,pale=0xe1cfaa,stone=0xb5a17e,rose=0xb98a70,earth=0x5d4935,lichen=0x536835
const mason=[0x867962,0x9b8e78,0xc1aa82,0xab9675,0x978163,0x897860,0xc1ac8f,0x99846d]
const quarry=r=>mason[Math.floor(r()*mason.length)]
const disk=new T.CylinderGeometry(1,1,1,32)
const stock=new T.ConeGeometry(1,1,8)
const turn=(b,c,x,y,z,r,d,h,n=36)=>{
 for(let i=0;i<n;i++){
  const a=TAU*i/n,u=a+TAU/n
  b.box(c,x+sin(a)*r,y,z+cos(a)*r,r*TAU/n+.007,h,d,a)
 }
}
function terrace(b,l,r,map,cx,cz){
 const outline=[[-4.67,-4.305],[4.67,-4.305],[5.18,-3.8],[5.18,3.38],[4.25,4.32],[-4.25,4.32],[-5.18,3.38],[-5.18,-3.8]]
 const shape=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)))
 const slab=new T.ExtrudeGeometry(shape,{steps:1,depth:1,bevelEnabled:false})
 slab.rotateX(-PI/2); b.shape(slab,0x887761,0,-1.02,0,1,1.17,1)
 b.shape(slab,0xcbb18b,0,.134,0,.993,.027,.993)
 slab.dispose()
 for(let j=0;j<outline.length;j++){
  const [x,z]=outline[j],[a,u]=outline[(j+1)%outline.length]
  const w=hypot(a-x,u-z),num=Math.round(w/.58),angle=-atan2(u-z,a-x)
  const point=f=>[x+(a-x)*f,z+(u-z)*f]
  for(let i=0;i<num;i++){
   const [xx,zz]=point((i+.5)/num)
   for(let k=0;k<3;k++){
    const [px,pz]=point((i+.5+(i%num&&k%2?.46:0))/num)
    b.box(tint(quarry(r),.55+k*.19),px,-.563+.248*k,pz,w/num-.008,.242,.143+r()*.122,angle)
   }
   b.box(quarry(r),xx,.091,zz,w/num-.01,.218,.316,angle)
   b.box(tint(pale,.844+r()*.17),xx,.211,zz,w/num-.008,.079,.343,angle)
   if(zz<-4&&xx>2.15&&xx<3.92||zz>4&&abs(xx)<.627)continue
   if(i%3===0||w<2){
    b.box(stone,xx,.476,zz,.216,.514,.216,angle)
    b.box(pale,xx,.744,zz,.252,.072,.252,angle)
    if(i%6===0&&w>4)lantern(b,l,xx,.779,zz,.88)
    else b.rock(pale,xx,.814,zz,.078)
   }
   for(const f of [.06,.38,.74]){
    const [px,pz]=point((i+f)/num)
    b.cyl(bronze,px,.439,pz,.018,.409,.018)
    b.dot(gold,px,.641,pz,.027,.047,.027)
   }
   b.box(bronze,xx,.634,zz,w/num+.007,.04,.046,angle)
   if(r()<.48){
    b.rock(tint(lichen,.65+r()*.58),xx*1.027,-.435,zz*1.037,.19,.392,.142,angle,.09)
    for(let m=0;m<4;m++)b.dot(0x8d9f4d,xx*1.037+r()*.127,-.353+r()*.242,zz*1.046+r()*.087,.045,.157,.04,r()*TAU,.38)
   }
  }
 }
 // Upper court, retaining wall and stairs leading into the apse.
 b.box(earth,0,.339,-2.591,9.433,.367,3.172)
 b.box(0xb5a47d,0,.57,-2.579,9.482,.112,3.225)
 for(let i=-9;i<=9;i++){
  const x=i*.484
  b.box(quarry(r),x,.391,-.974,.471,.424,.172)
  b.box(tint(pale,.827+.206*r()),x,.607,-.958,.48,.067,.23)
  if(abs(i)>=3){
    b.cyl(darkShrub,x,.716,-1.116,.207,.181,.207)
    b.rock(tint(0x476d2e,.75+r()*.432),x,.874,-1.116,.317,.245,.231)
    for(let j=0;j<4;j++)b.rock(tint(0xaad84c,.67+r()*.507),x+(r()-.5)*.367,.933+r()*.109,-1.07+(r()-.5)*.185,.087,.114,.087)
  }
 }
 for(let i=0;i<5;i++){
  const d=1.221-i*.211
  b.box(tint(0xac906b,.8+r()*.19),0,.196+.092*i,-1.276+d/2,1.755,.139,d)
  b.box(tint(pale,.868+r()*.134),0,.249+.092*i,-1.276+d-.031,1.782,.048,.126)
 }
 for(const q of [-1,1]){
  for(let i=0;i<3;i++){
   b.box(0x927b5b,q*.952,.403+.139*i,-.19-.334*i,.21,.476,.37)
   b.box(pale,q*.952,.652+.139*i,-.19-.334*i,.256,.072,.39)
  }
  lantern(b,l,q*.956,.69,-.19)
  for(let i=0;i<2;i++){
   const x=q*(1.207+i*3.067)
   b.box(stone,x,.921,-1.033,.334,.683,.296)
   b.box(pale,x,1.241,-1.033,.456,.093,.447)
   urn(b,x,1.28,-1.033,.88)
  }
 }
 // A walking bridge to the end of the riverside trail.
 const x=3.19,shore=map.shore(cx+x),length=cz-4.285-shore+.777
 const n=Math.max(2,Math.ceil(length/.29))
 for(let i=0;i<n;i++){
  const f=(i+.5)/n,z=-4.294-f*length,y=.609*(1-f)+.095*f+.187*sin(f*PI)
  b.box(tint(0x906240,.82+r()*.43),x,y-.076,z,1.276,.121,length/n-.013,.0,-.09)
  for(const q of [-1,1]){
   const u=x+q*.58
   b.box(bronze,u,y+.457,z,.059,.064,length/n+.01)
   if(i%3===0){
    b.cyl(0x60442f,u,y*.5-.29,z,.06,1.654+y,.06)
    b.cyl(gold,u,y+.516,z,.076,.072,.076)
   }
   b.dot(gold,u,y+.006,z,.017,.014,.017)
  }
 }
}
// The keepers land at the south water stair. The skiff is built up in
// overlapping painted strakes, each following the same curved gunwale.
function landing(b,l,r){
 for(let j=0;j<5;j++){
  const z=4.489+j*.17,y=.198-.102*j
  b.box(tint(stone,1.052+r()*.17),0,y-.23,z,1.32,.451,.192)
  b.box(pale,0,y,z+.063,1.33,.032,.061)
 }
 for(let i=0;i<=7;i++){
  const z=5.257+.151*i
  b.box(tint(0x9a643e,.9+.4*r()),0,-.293,z,1.492,.113,.147)
  for(const q of [-1,1])b.dot(bronze,q*.569,-.235,z,.02,.012,.02)
 }
 for(const q of [-1,1])for(const z of [5.232,6.364]){
  b.cyl(0x533524,q*.684,-.516,z,.069,1.011,.069)
  b.cyl(gold,q*.684,.006,z,.084,.027,.084)
  for(let k=0;k<3;k++)b.cyl(0xb7965b,q*.684,-.08-k*.029,z,.087,.026,.087)
  if(q>0)lantern(b,l,q*.684,.018,z,.703)
 }
 const rail=(q,t,h)=>[-1.281+q*(1-t*t)*(.194+h*.212),-.779+.344*h+.122*t*t,5.912+t*1.277]
 b.box(0x623b29,-1.281,-.625,5.912,.409,.09,1.538)
 for(const q of [-1,1]){
  for(let j=-8;j<8;j++){
   const t=j/8,u=(j+1)/8
   for(const [h,c,w] of [[.42,0x573728,.086],[.63,0x99613c,.074],[.8,0x287472,.066],[.997,0x275251,.048],[1.081,gold,.022]]){
    b.beam(c,...rail(q,t,h),...rail(q,u,h),w)
   }
  }
  b.box(0xc18b56,-1.281,-.449,5.912+q*.436,.659,.049,.181)
  b.beam(0x90532b,-1.281-q*.175,-.398,5.193,-1.281+q*.256,-.377,6.623,.021)
  b.box(0xc18141,-1.281+q*.243,-.377,6.613,.091,.026,.32,q*.292)
 }
 b.beam(0xb69053,-.684,-.107,5.232,...rail(1,-.694,1),.02)
}
const darkShrub=0x2f4c27
function urn(b,x,y,z,s){
 for(const [h,d,w,c] of [[.024,.047,.172,stone],[.094,.119,.084,pale],[.209,.156,.191,stone],[.312,.062,.212,pale],[.36,.025,.187,earth]]){
  b.cyl(c,x,y+h*s,z,w*s,d*s,w*s)
 }
 b.rock(0x385a2d,x,y+.417*s,z,.217*s,.149*s,.195*s)
 for(let j=0;j<9;j++)b.rock(j%3?0xd64767:0xffada0,x+sin(2.39*j)*.136*s,y+(.513+.06*cos(j))*s,z+cos(2.39*j)*.138*s,.059*s)
}
function cypress(b,x,y,z,h,r){
 b.pole(0x765737,x,y+h*.193,z,.067,h*.386,.067)
 b.shape(stock,0x1d4929,x,y+h*.576,z,h*.129,h*.847,h*.129)
 for(let i=0;i<16;i++){
  const a=2.39*i,u=i/16
  const radius=h*(.092-.079*u)
  b.rock(tint(i%3?0x336736:0x497f39,.637+.45*r()+.42*u),x+sin(a)*radius*.71,y+h*(.298+.628*u),z+cos(a)*radius*.71,radius,h*.159,radius,a,.169)
 }
}
function roseArch(b,x,z,s,hue,r){
 const f=(a,u)=>[x+cos(a)*.639,.16+1.162+sin(a)*.727,z+u]
 for(const u of [-.171,.171]){
  for(const q of [-1,1])b.beam(bronze,x+.639*q,.181,z+u,...f(q===1?0:PI,u),.034)
  for(let j=0;j<12;j++){
   const a=j*PI/12
   b.beam(bronze,...f(a,u),...f(a+PI/12,u),.042)
   if(j%3===0)b.beam(gold,...f(a,-.169),...f(a,.169),.027)
  }
 }
 for(let j=0;j<45;j++){
  const a=r()*PI,[u,y,v]=f(a,(r()-.5)*.538)
  b.rock(tint(j%2?0x448038:0x568f40,.72+r()*.46),u,y,v,.127,.153,.139,j)
  if(j%2===0)b.rock(tint(hue,.76+r()*.67),u+.058*cos(a),y+.071,v+.09,.079,.067,.081)
 }
 for(const q of [-1,1])for(let i=0;i<8;i++){
  const a=i*.149+.282
  b.beam(green,x+.639*q,a,z-.175,x+.639*q,a+.152,z+.175,.012)
  if(i>2&&q===s)b.rock(0x5e8d37,x+.639*q,a,z+.119,.085,.211,.146,i)
 }
}
function parterre(b,r,x,z,s){
 // A clipped boxwood scroll frames each named rose. The enclosed bays
 // are subtly different in each garden, but mirrored across the water.
 b.shape(disk,earth,x,.176,z,1.586,.057,.821)
 b.shape(disk,0x42622a,x,.217,z,1.512,.037,.776)
 for(let j=0;j<68;j++){
  const a=j*TAU/68,ang=atan2(.827*sin(a),1.584*cos(a))
  const px=x+1.576*sin(a),pz=z+.832*cos(a)
  b.box(tint(pale,.78+r()*.258),px,.241,pz,.102+.063*abs(cos(a)),.134,.113,ang)
  b.rock(tint(j%3?0x4f7f32:0x366229,.75+r()*.383),x+1.452*sin(a),.343+r()*.046,z+.723*cos(a),.154,.178,.145,j)
  b.rock(tint(0x729540,.67+r()*.392),x+1.419*sin(a),.457+r()*.038,z+.72*cos(a),.092,.078,.087,j)
 }
 for(let j=0;j<40;j++){
  const a=j/40*TAU
  const px=x+1.248*sin(a),pz=z+.425*sin(2*a)*s
  b.rock(tint(0x5a8438,.72+r()*.441),px,.384+r()*.054,pz,.139,.215,.151,j)
 }
 for(let i=0;i<32;i++){
  const a=TAU*r(),d=sqrt(r())
  b.rock(tint(0x397133,.602+r()*.642),x+d*sin(a)*1.32,.43+r()*.131,z+.559*cos(a)*d,.158,.204,.166,i)
 }
}
function roses(r,x,z,n){
 const b=new Batch(),fragments=[],detail=[]
 for(let i=0;i<n;i++){
  const u=i/47*TAU,radius=.872+.188*sin(u*9.8),v=i<47
  const cx=x+(v?1.251*sin(u)*radius:1.184*sin(u*4.7)*sqrt(r()))
  const cz=z+(v?.423*sin(2*u)*radius:.457*cos(u*3.6)*sqrt(r()))
  const y=.541+r()*.155,s=(.063+r()*.041)
  const theta=r()*TAU
  const f=b.p.length/3
  b.rock(0x982640,cx,y-.034,cz,s*1.03,s*.67,s*1.03,theta)
  const mid=b.p.length/3
  for(let p=0;p<5;p++){
   const a=p*TAU/5+theta
   b.dot(0xffe7e7,cx+s*.624*sin(a),y,cz+s*.624*cos(a),s*.716,s*.668,s*.771,a,.384)
  }
  const top=b.p.length/3
  b.rock(0xfff6da,cx,y+s*.313,cz,s*.555,s*.693,s*.555,theta,.098)
  fragments.push([f,mid,top,b.p.length/3,.741+r()*.557])
  detail.push(b.i.length)
 }
 const m=b.mesh(new T.MeshLambertMaterial({vertexColors:true}),false)
 m.userData={fragments,detail}
 return m
}
function paint(m,b){
 const geo=m.geometry,seen=geo.attributes.color,{fragments,detail}=m.userData
 const c=new T.Color(b.hue),core=new T.Color(b.edge).lerp(c,.581),shade=c.clone().multiplyScalar(.415)
 if(m.userData.hue!==b.hue||m.userData.edge!==b.edge){
  for(const [f,mi,top,last,k] of fragments){
   for(let idx=f;idx<last;idx++){
    const v=idx<mi?shade:idx<top?c:core
    seen.setXYZ(idx,v.r*k,v.g*k,v.b*k)
   }
  }
  seen.needsUpdate=true;m.userData.hue=b.hue;m.userData.edge=b.edge
 }
 m.material.emissive.copy(c).multiplyScalar(b.gift?.549:.057)
 geo.setDrawRange(0,detail[Math.round(detail.length*clamp(b.bloom/100))-1]||0)
}
function fountain(b,lit){
 const z=1.512
 for(const [h,rad,d,col] of [[.192,1.196,.056,0x876746],[.228,1.133,.066,0x557965],[.254,.973,.106,stone],[.325,.907,.117,pale],[.367,.829,.08,green],[.411,.782,.036,0x529d94],[.482,.303,.128,stone],[.593,.211,.146,0xb58d59],[.817,.126,.321,bronze],[.978,.244,.084,gilt],[1.039,.362,.107,stone],[1.087,.426,.058,gold]]){
  b.shape(disk,col,0,h,z,rad,d,rad)
 }
 for(let i=0;i<32;i++){
  const a=i*TAU/32
  b.box(i%2===0?pale:0xd2ae79,sin(a)*.847,.418,z+cos(a)*.847,.162,.073,.136,a)
  if(i%2===0)b.dot(gold,1.056*sin(a),.267,z+1.056*cos(a),.055,.018,.097,a)
 }
 turn(b,bronze,0,.313,z,.935,.028,.053)
 // Gilded heron turning above the fountain. Each flight feather is cut separately.
 b.rock(bronze,0,1.228,z,.081,.18,.092)
 b.beam(gold,-.051,1.264,z,-.102,1.436,z-.073,.027)
 b.beam(gold,.051,1.264,z,.091,1.436,z-.063,.027)
 b.rock(gold,0,1.511,z,.117,.118,.308,.082,.18)
 for(const q of [-1,1])for(let i=0;i<7;i++){
  const x=.141+i*.036
  b.rock(tint(i%2?0xe7ae44:0xf9d789,.985-.033*i),x*q,1.715-i*.018,z+.06-.066*i,.036,.31-i*.011,.061,.29*q,-.266+i*.055,-q*(.318+.102*i))
 }
 const neck=[[0,1.497,.163],[-.036,1.561,.29],[-.05,1.72,.319],[.041,1.833,.256],[.076,1.913,.316]]
 for(let i=1;i<neck.length;i++){
  const [x,y,w]=neck[i-1],[u,v,h]=neck[i]
  b.beam(gold,x,y,z+w,u,v,z+h,.053-i*.004)
 }
 b.rock(gilt,.081,1.928,z+.349,.058,.059,.081)
 b.dot(0xe3ad4f,.087,1.912,z+.495,.024,.02,.134,0,.107)
 b.rock(bronze,.129,1.946,z+.363,.012)
 for(let j=0;j<5;j++)b.rock(0x96cfd4,.4*cos(TAU*j/5),.436,z+.4*sin(TAU*j/5),.054,.008,.015,j)
 lit.rock(0xffe297,0,1.191,z,.109,.076,.1)
}
function fountainSpray(){
 const points=[],hue=[],count=148
 for(let i=0;i<count;i++){
  points.push(0,0,0)
  hue.push(.62+.25*sin(i),.92,1)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(hue,3))
 const spray=new T.Points(g,new T.PointsMaterial({size:2.28,sizeAttenuation:false,vertexColors:true,depthWrite:false,transparent:true,opacity:.693,blending:T.AdditiveBlending}))
 spray.raycast=()=>{};spray.frustumCulled=false
 return spray
}
// A single animated mesh for all of the pollinators. A moth visits one
// cultivar and its possible donor, resting when both have gone to seed.
function moths(r){
 const b=new Batch(),insects=[]
 for(let i=0;i<9;i++){
  const phase=r()*TAU,span=.056+r()*.044
  const hue=[0xffcd62,0xffffd9,0x86eeff,0xffad55][i%4]
  insects.push({phase,span,bed:i%4})
  for(const side of [-1,1]){
   const start=b.p.length/3
   for(const [x,z,c] of [[0,0,0x392724],[.827,-.759,hue],[1,-.481,0xfff9c8],[.846,-.03,hue],[.741,.45,hue],[.334,.523,0xfffae3],[0,.198,0x592e29]]){
    const color=new T.Color(c)
    b.p.push(x*side,0,z);b.n.push(0,1,0);b.c.push(color.r,color.g,color.b)
   }
   for(let j=1;j<6;j++)b.i.push(start,start+j,start+j+1)
  }
 }
 const m=b.mesh(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),false)
 const attr=m.geometry.attributes.position,base=attr.array.slice()
 m.frustumCulled=false;m.raycast=()=>{}
 m.userData.flutter=(time,g,night,season)=>{
  m.visible=night<.65&&season!=='Winter'
  if(!m.visible)return
  let count=0
  for(const {bed,phase,span} of insects){
   if(g.beds[bed].bloom<17)continue
   const u=phase+time*.784,a=u+.414*sin(u*2.45),v=sin(time*23+phase)*.89+.556
   const x=(bed%2?1:-1)*2.892+1.246*cos(u),z=(bed<2?.442:2.873)+.491*sin(2*u)
   const y=.877+.203*(1+cos(2*u))+.084*sin(4.6*u)+.023*sin(19.75*u)
   const ca=cos(a),sa=sin(a),cv=cos(v),sv=sin(v)
   for(let j=0;j<14;j++){
    const dx=span*base[j*3],dz=span*base[j*3+2]
    attr.setXYZ(count*14+j,x+dx*ca*cv+dz*sa,y+abs(dx)*sv,z+dz*ca-dx*sa*cv)
   }
   count++
  }
  attr.needsUpdate=true;m.geometry.setDrawRange(0,count*30)
 }
 return m
}
export class Garden{
 constructor(scene,map,town,materials){
  const g=ensureGarden(town),r=rng(town.seed+'garden-world')
  const root=this.root=new T.Group()
  root.position.set(-16.9,0,18.25)
  root.userData={key:'garden',kind:'garden',id:'garden'}
  root.name=g.name
  const b=new Batch(),lights=new Batch(),glass=new Batch(),topiary=new Batch()
  terrace(b,lights,r,map,root.position.x,root.position.z)
  conservatory(b,glass,lights,r,[0x5eb4af,0x76b9bd,0x71b7bc,0x5aa9c1][Math.floor(r()*4)])
  fountain(b,lights)
  this.flowers=[]
  for(const [i,bed] of g.beds.entries()){
   const sign=i%2?1:-1
   const x=sign*2.907,z=i<2?.442:2.873
   parterre(topiary,r,x,z,sign)
   const m=roses(r,x,z,82);paint(m,bed)
   this.flowers.push(m);root.add(m)
  }
  for(const q of [-1,1]){
   cypress(topiary,q*4.413,.604,-2.909,2.766+r()*.386,r)
   cypress(topiary,q*4.55,.602,-1.473,1.66+r()*.36,r)
   for(const z of [.16,1.557,2.97])cypress(topiary,q*4.736,.229,z,z===1.557?1.873:1.256,r)
   for(const x of [1.41,3.131]){
    b.box(stone,q*x,.33,3.91,.316,.296,.317)
    urn(topiary,q*x,.476,3.91,.683)
   }
   for(const k of [0,1]){
    const x=q*(k?4.018:1.796)
    const z=1.619
    b.box(0x6d4229,x,.412,z,.588,.075,.184)
    b.box(0x855537,x,.517,z-.09,.588,.122,.043)
    for(const s of [-1,1])b.box(bronze,x+s*.205,.283,z,.041,.266,.159)
   }
  }
  for(let j=-5;j<=5;j++)for(let k=-7;k<=7;k++){
   const x=k*.593,z=1.604+j*.457
   if(hypot(x,z-1.53)<1.22||abs(x)>1.292&&abs(z-1.617)>.46&&z<3.63||abs(x)<1.067&&z<.01)continue
   b.box(tint(pale,.687+.292*r()),x,.174,z,.579,.031,.45)
  }
  roseArch(topiary,0,3.807,1,0xeb7595,r)
  landing(b,lights,r)
  const frame=b.mesh(),hedge=topiary.mesh()
  this.panes=glass.mesh(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.638,depthWrite:false,shininess:66,specular:0xd4f8fe,emissive:0x429683,emissiveIntensity:.096}),false)
  this.panes.renderOrder=2
  this.lamps=lights.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
  this.spray=fountainSpray()
  this.moths=moths(r)
  materials?.apply(frame.material,'stone')
  materials?.apply(hedge.material,'leaf')
  root.add(frame,hedge,this.lamps,this.panes,this.spray,this.moths)
  scene.add(root);this.update(0,0,town,0,'Spring')
 }
 update(time,dt,town,night=0,season='Spring'){
  const g=town.garden
  if(this.tick!==town.tick){
   this.tick=town.tick
   this.flowers.forEach((m,i)=>paint(m,g.beds[i]))
  }
  this.panes.material.emissiveIntensity=.151+night*.956+g.dew*.004
  this.lamps.material.color.setScalar(.93+1.162*night)
  const p=this.spray.geometry.attributes.position
  this.spray.visible=season!=='Winter'&&g.water>9
  this.moths.userData.flutter(time,g,night,season)
  if(this.spray.visible){
   for(let i=0;i<p.count;i++){
    const a=i%8*TAU/8,f=(time*1.014+i*.17892)%1,r=.32+.329*f+.032*sin(i*131)
    p.setXYZ(i,r*cos(a),1.083+.332*f-1.001*f*f,1.512+r*sin(a))
   }
   p.needsUpdate=true
  }
 }
 dispose(){this.root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});this.root.removeFromParent()}
}
