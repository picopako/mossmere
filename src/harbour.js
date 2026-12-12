import * as T from 'three'
import {Batch, TAU, rng, vec, clamp} from './geometry.js'

const sea=-.68
// Centre of the merchant vessel at rest, bow pointing inland along -Z.
// The pier lies on its port side, leaving the water to the south unobstructed.
export function harbourLanding(map) {return vec(21.03,sea,17.55)}
const sites={
  fishery:[17.192,13.417,.174,3.354,3.311],
  chandlery:[21.829,13.189,.347,3.767,2.286],
  shipyard:[25.874,14.272,.244,4.321,3.779],
  warehouse:[30.166,13.618,.333,4.264,3.621],
  harbourmaster:[34.092,14.237,.398,3.588,3.513],
  lighthouse:[32.89,18.818,.433,3.186,3.186]
}
function release(root){
  root.traverse(o=>{if(o.geometry){o.geometry.dispose();o.material.dispose()}})
  root.clear()
}
export class Harbour {
  constructor(scene,map,town,materials){
    this.scene=scene
    this.map=map
    this.materials=materials
    this.entries=new Map()
    this.landing=harbourLanding(map)
    this.update(0,0,town)
  }
  update(time,dt,town){
    for(const b of town.harbour?.buildings||[]){
      const site=sites[b.id]
      if(!site||b.phase==='planned'||(!b.progress&&!['building','open'].includes(b.phase)))continue
      const stage=b.phase==='open'||b.progress>=1?4:Math.min(3,Math.floor((b.progress||0)*4))
      const level=b.level||1
      let g=this.entries.get(b.id)
      if(!g){
        const [x,z,y]=site
        g=new T.Group()
        g.name=b.name||b.id
        g.position.set(x,y,z)
        g.userData={id:b.id,key:'harbour:'+b.id,kind:'harbour',stage:-1,animations:[]}
        this.entries.set(b.id,g)
        this.scene.add(g)
      }
      const state=g.userData
      if(state.stage!==stage||state.level!==level){
        release(g)
        state.stage=stage;state.level=level;state.animations.length=0
        buildDistrictLot(g,this.map,b.id,stage,level,town.seed)
        g.traverse(o=>{
          if(o.isMesh&&o.material.isMeshLambertMaterial&&!o.material.emissive.getHex())this.materials?.apply(o.material)
        })
        g.updateWorldMatrix(true,true)
      }
      for(const animate of state.animations)animate(time,dt,town)
    }
  }
  dispose(){
    for(const root of this.entries.values()){release(root);root.removeFromParent()}
    this.entries.clear()
  }
}
function buildDistrictLot(g,map,id,stage,level,seed){
  const random=rng(seed+':harbour:'+id)
  const b=new Builder(),[x,z,y,w,d]=sites[id]
  platform(b,random,g,map,id,w,d)
  if(stage<4)construction(b,random,id,w,d,stage)
  else ({fishery,chandlery,shipyard,warehouse,harbourmaster,lighthouse})[id](b,random,g,level)
  b.finish(g)
}
const {PI,sin,cos,min,max,abs,hypot}=Math
const wood=['#684a34','#77543c','#835f44','#986f4d','#856347','#886148']
const oak='#4b3426',tar='#392a22',iron='#3a3b37',brass='#b68d49',ivory='#ead6b1',rope='#b09369'
const granite=['#6d665b','#a69c89','#8c8376','#b2a590','#9f927d','#867765']
const brick=['#a15c41','#874833','#774531','#9c5235','#a16348']
const slate=['#3b4b58','#536574','#4e5f6b','#586c7d','#465766']
const sail=['#803e31','#9b5038','#93432f','#ae5d3e','#b3674b']
const copper=['#4a6657','#386058','#41665e','#537465','#416d62']
const gold='#f5ab3e'
const pick=(a,r)=>a[Math.floor(r()*a.length)]
const unit=new T.BoxGeometry(1,1,1)
const tints=new Map()
function shade(c){if(!tints.has(c))tints.set(c,new T.Color(c));return tints.get(c)}
// A frame is an origin and a compass bearing. Fixed parts of each quay
// are merged into opaque and lit meshes, while pulleys and boats stay free.
class Builder{
  constructor(main=new Batch(),lit=new Batch(),x=0,y=0,z=0,yaw=0){
    Object.assign(this,{main,lit,x,y,z,yaw,c:cos(yaw),s:sin(yaw)})
  }
  pt(x,y,z){return [this.x+x*this.c+z*this.s,this.y+y,this.z+z*this.c-x*this.s]}
  at(x=0,y=0,z=0,yaw=0){return new Builder(this.main,this.lit,...this.pt(x,y,z),this.yaw+yaw)}
  box(c,x,y,z,w,h,d,yaw=0,ax=0,az=0){
    this.main.box(c,...this.pt(x,y,z),w,h,d,this.yaw+yaw,ax,az)
  }
  glow(c,x,y,z,w,h,d){this.lit.box(c,...this.pt(x,y,z),w,h,d,this.yaw)}
  ball(c,x,y,z,w,h=w,d=w){this.main.rock(c,...this.pt(x,y,z),w,h,d,this.yaw)}
  dot(c,x,y,z,w,h=w,d=w){this.main.dot(c,...this.pt(x,y,z),w,h,d,this.yaw)}
  cyl(c,x,y,z,r,h,axis='y'){
    this.main.cyl(c,...this.pt(x,y,z),r,h,r,this.yaw,axis==='z'?PI/2:0,axis==='x'?PI/2:0)
  }
  beam(c,a,b,w=.043,d=w){
    const u=vec(...this.pt(...a)),v=vec(...this.pt(...b)),axis=v.clone().sub(u),h=axis.length()
    if(h<.0001)return
    const q=new T.Quaternion().setFromUnitVectors(vec(0,1,0),axis.normalize())
    this.main.add(unit,c,new T.Matrix4().compose(u.lerp(v,.5),q,vec(w,h,d)))
  }
  face(c,a,b,d,e,shade0=1,shade1=.77,back=false){
    const batch=this.main,i=batch.p.length/3, hue=shade(c)
    const u=vec(...this.pt(...a)),v=vec(...this.pt(...b)),w=vec(...this.pt(...d))
    const normal=v.clone().sub(u).cross(w.clone().sub(u)).normalize()
    const verts=e?[u,v,w,vec(...this.pt(...e))]:[u,v,w]
    for(let j=0;j<verts.length;j++){
      const k=(j<2?shade0:shade1)*(j%2?1.019:.971)
      batch.p.push(verts[j].x,verts[j].y,verts[j].z)
      batch.n.push(normal.x,normal.y,normal.z);batch.c.push(hue.r*k,hue.g*k,hue.b*k)
    }
    batch.i.push(i,i+1,i+2)
    if(e)batch.i.push(i,i+2,i+3)
    if(back)this.face(c,e||d,d&&e?d:b,e?b:a,e?a:undefined,shade1*.81,shade0*.81)
  }
  finish(parent,dynamic=false){
    const g=new T.Group()
    if(this.main.p.length)g.add(this.main.mesh())
    if(this.lit.p.length)g.add(this.lit.mesh(new T.MeshLambertMaterial({vertexColors:true,emissive:'#ed851d',emissiveIntensity:.67}),false))
    if(dynamic)g.userData.dynamic=true
    parent.add(g)
    return g
  }
}
function ropeLine(b,a,c,depth=.157,w=.014,color=rope,n=7){
  let prev=a
  for(let j=1;j<=n;j++){
    const t=j/n
    const point=[a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1])-4*depth*t*(1-t),a[2]+t*(c[2]-a[2])]
    b.beam(color,prev,point,w)
    prev=point
  }
}
function drum(b,r,x,y,z,s=.86){
  const a=b.at(x,y,z)
  a.cyl(pick(wood,r),0,s*.292,0,s*.222,s*.584)
  a.cyl(wood[2],0,s*.293,0,s*.237,s*.29)
  for(const h of [.074,.49])a.cyl(iron,0,h*s,0,.231*s,.044*s)
  a.cyl('#b28a60',0,.588*s,0,.193*s,.014*s)
  a.cyl('#4b392b',s*.084,.602*s,s*.054,.026*s,.024*s)
}
function crate(b,r,x,y,z,w=.527){
  const a=b.at(x,y,z,r()*.13-.065)
  a.box(pick(wood,r),0,w*.5,0,w,w,w)
  for(const s of [-1,1]){
    const f=a.at(0,0,w*.503*s,s===1?0:PI)
    f.beam(wood[3],[-w*.438,w*.064,.019],[w*.435,w*.931,.019],.046,.024)
    for(const k of [-1,1]){
      f.box('#b1895d',0,w*(.5+k*.427),.016,w,.048,.034)
      f.box('#65432d',k*w*.431,w*.5,.027,.046,w,.032)
    }
    a.box(woodsLight,0,w+.014,w*.338*s,w,.029,.046)
  }
}
const woodsLight='#ab855d'
function lantern(b,x,y,z,s=1){
  const p=b.at(x,y,z)
  p.glow('#ffc249',0,0,0,.148*s,.209*s,.151*s)
  for(let k of [-1,1])for(let a of [-1,1])p.box(iron,a*.077*s,0,k*.077*s,.016,.221*s,.016)
  p.box(iron,0,-.121*s,0,.189*s,.033,.191*s)
  p.box(iron,0,.121*s,0,.194*s,.041,.195*s)
  p.dot(brass,0,.176*s,0,.066*s,.076*s,.066*s)
}
function pile(b,r,x,z,h=.304,bottom=-2.133,rad=.092){
  b.cyl(tar,x,(bottom+h)*.5,z,rad,h-bottom)
  b.cyl(wood[1],x,(h-.471)*.5,z,rad*1.026,h+.471)
  b.cyl('#b08d67',x,h,z,rad*1.027,.035)
  for(const off of [.09,.144])b.cyl(rope,x,h-off,z,rad*1.096,.039)
}
function deck(b,r,w,d,rows=0){
  const n=rows||Math.ceil(d/.211)
  b.box(tar,0,-.137,0,w-.091,.105,d-.061)
  for(let i=0;i<n;i++){
    const z=-d*.5+(i+.5)*d/n
    const split=(r()-.5)*w*.582
    if(w>2.21){
      b.box(pick(wood,r),(-w/2+split)*.5,-.057,z,w/2+split-.012,.111,d/n-.012)
      b.box(pick(wood,r),(w/2+split)*.5,-.057,z,w/2-split-.012,.111,d/n-.012)
    }else b.box(pick(wood,r),0,-.057,z,w,.111,d/n-.011)
    if(i%3===0)for(const s of [-1,1])b.cyl(iron,s*(w*.5-.107),.001,z,.014,.009)
  }
  for(const s of [-1,1]){
    b.box(oak,s*(w*.5-.053),-.165,0,.131,.227,d+.043)
    b.box('#61432d',0,-.17,s*(d*.5-.062),w,.192,.131)
    const m=Math.max(2,Math.ceil(d/1.538))
    for(let i=0;i<=m;i++){
      const x=s*(w*.5-.095),z=(i/m-.5)*(d-.196)
      pile(b,r,x,z,.208+r()*.139)
      if(i<m)b.beam(wood[0],[x,-.843,z],[x,-.191,z+(d-.196)/m],.073)
    }
  }
}
// The landward bridge searches for the actual bank on this seed. Its last
// tread overlaps the bank, including on the steeper eastern shore.
function bridgeToBank(b,map,r,g,dx,back,w){
  const {x,y,z}=g.position, u=x+dx
  let start=z-back, v=start-.346,ground=map.height(u,v)
  while(v>start-5.28&&ground<-.019){v-=.083;ground=map.height(u,v)}
  if(v>=start-.062)return
  const end=ground-y+.084, len=start-v, count=Math.ceil(len/.166)
  for(let i=0;i<count;i++){
    const t=(i+.5)/count
    b.box(pick(wood,r),dx,end*t-.046,-back-len*t,w,.097,len/count+.008)
  }
  for(const s of [-1,1]){
    const u=dx+s*(w*.5-.051)
    b.beam(oak,[u,-.148,-back],[u,end-.148,-back-len],.104)
    for(let i=0;i<3;i++)b.box(wood[1],u,end*i*.5-.379,-back-len*i*.5,.085,1.7,.088)
    ropeLine(b,[u,.421,-back],[u,end*.5+.421,-back-len*.5],.108,.021)
    ropeLine(b,[u,end*.5+.421,-back-len*.5],[u,end+.421,-back-len],.108,.021)
  }
}
function platform(b,r,g,map,id,w,d){
  if(id==='lighthouse'){
    const island=b.at(0,-2.38,0)
    island.cyl('#746453',0,1.129,0,1.596,2.266)
    for(let i=0;i<26;i++){
      const q=TAU*i/26, p=island.at(sin(q)*1.43,1.297,cos(q)*1.43,q)
      p.ball(pick(granite,r),r()*.114,-.052+r()*.174,-.153+r()*.173,.227+r()*.264,.472+r()*.454,.261+r()*.582)
      if(r()<.62)p.dot(pick(granite,r),-.153,.014,.354+r()*.279,.358,.175+r()*.239,.225+r()*.198)
      p.box(pick(granite,r),0,.974,0,.365,.199,.408)
    }
    island.cyl('#a2937c',0,2.322,0,1.436,.114)
    const a=b.at(.542,-.025,-2.313,-.192)
    deck(a,r,.996,2.213)
    for(const side of [-1,1])ropeLine(a,[side*.388,.21,-.996],[side*.388,.21,1.017],.097,.021)
    return
  }
  deck(b,r,w,d)
  if(id==='fishery'){
    bridgeToBank(b,map,r,g,.859,d*.5,.921)
    const pier=b.at(19.33-g.position.x,0,15.505-g.position.z)
    deck(pier,r,.92,7.41,38)
    for(const s of [-1,1]){
      for(let j=0;j<3;j++)pile(pier,r,s*.354,1.151+j*1.137,.468,-2.229,.081)
      const post=pier.at(s*.351,0,3.566)
      post.cyl(oak,0,.42,0,.065,1.079)
      lantern(post,0,1.043,0,.853)
    }
    crate(pier,r,-.11,.003,-.47,.411)
    drum(pier,r,.115,0,2.681,.706)
  }else if(id==='chandlery'){
    const q=b.at(-1.977,-.076,.17)
    q.box(wood[3],0,0,0,.298,.176,1.46)
    bridgeToBank(b,map,r,g,1.198,d*.5,.834)
  }else if(id==='shipyard')bridgeToBank(b,map,r,g,-1.589,d*.5,.974)
  else if(id==='warehouse')bridgeToBank(b,map,r,g,1.366,d*.5,1.027)
  else bridgeToBank(b,map,r,g,.913,d*.5,.848)
  if(id!=='fishery'){
    for(let i=0;i<5;i++)b.box(wood[2],-w*.5+.024,-.032,-.736+i*.291,.258,.084,.268)
  }
}
function construction(b,r,id,w,d,stage){
  const length=Math.min(2.652,w-.589),depth=Math.min(2.103,d-.468),h=id==='lighthouse'?3.462:1.856
  for(let i=0;i<4;i++)b.box(pick(wood,r),-.598,.071+i*.084,.233,.145,.083,depth*.994)
  crate(b,r,.552,.014,.371,.491)
  for(const s of [-1,1])for(const k of [-1,1]){
    const x=s*length*.5,z=k*depth*.5
    b.box(oak,x,.071,z,.183,.149,.176)
    if(!stage)continue
    b.box(wood[2],x,h*.499,z,.107,h,.108)
    b.beam(wood[3],[x,.161,z],[x-s*.44,.648,z],.079)
    if(stage>=2){
      b.box(wood[1],x,h-.077,0,.104,.106,depth+.173)
      b.box(wood[1],0,h-.077,z,length+.173,.106,.107)
      b.beam(wood[3],[x,h,z],[x,h+.995,0],.077)
    }
    if(stage===3&&k<0)for(let j=0;j<10;j++)b.box(pick(wood,r),x,.109+j*.167,0,.062,.151,depth)
  }
  if(stage>=2){
    b.box(oak,0,h+.935,0,length+.481,.084,.106)
    for(let j=0;j<3;j++){
      const x=(j-1)*length*.299
      for(const k of [-1,1])b.beam(wood[3],[x,h,k*depth*.5],[x,h+.995,0],.061)
    }
    const ladder=b.at(-length*.48,0,depth*.48)
    for(const k of [-1,1])ladder.beam(wood[3],[k*.163,0,.369],[k*.163,h+.176,0],.044)
    for(let j=0;j<10;j++)ladder.box(wood[2],0,(j+.41)*(h+.176)/10,.364*(1-j/10),.351,.035,.042)
  }
  if(stage===3)for(let j=0;j<5;j++)b.box(pick(wood,r),0,h+j*.172,-depth*.5+j*depth*.083,length+.214,.066,.245,0,-.696)
}
// A staggered series of overlapping courses, with darkened underlaps and
// individually shaded slates. The ridge runs across local X.
function roof(b,r,w,d,h,rise,pal,half=false){
  const size=Math.hypot(rise,d/2), rows=Math.ceil(size/.135),cols=Math.ceil(w/.178)
  for(const side of (half?[-1]:[-1,1])){
    const q=b.at(0,0,0,side>0?0:PI)
    q.box(tar,0,h+rise*.5-.068,d*.25,w,.079,size,0,Math.atan2(rise,d*.5))
    for(let j=0;j<rows;j++){
      const near=j/rows,far=(j+1.087)/rows,off=j%2*.5
      for(let i=0;i<cols+off;i++){
        const a=(Math.max(0,(i-off)/cols)-.5)*w,l=(Math.min(1,(i+1-off)/cols)-.5)*w-.003
        const z=d/2*(1-near),f=d/2*(1-far),y=h+rise*near+.033+r()*.009,v=h+rise*far+.006
        q.face(pick(pal,r),[a,y,z],[l,y,z],[l,v,f],[a,v,f],1.05,.58)
      }
    }
    for(const k of [-1,1])q.beam(wood[0],[k*w*.5,h-.037,d*.5],[k*w*.5,h+rise,0],.094)
    q.box(oak,0,h-.063,d*.5,w+.071,.113,.057)
  }
  b.box(pal[0],0,h+rise+.031,0,w+.139,.084,.145)
  for(let k=0;k<cols;k++)b.box(pick(pal,r),((k+.5)/cols-.5)*w,h+rise+.071,0,w/cols-.01,.055,.152)
}
function house(b,r,w,d,h,rise,pal,base,boards=false){
  b.box(base,0,h/2,0,w,h,d)
  for(const sign of [-1,1]){
    const q=b.at(sign*w/2,0,0,sign*PI/2)
    q.face(base,[-d/2,h,0],[d/2,h,0],[0,h+rise+.04,0])
    q.box(oak,0,h+rise/2,.019,.076,rise,.067)
    for(const k of [-1,1])q.beam(oak,[k*d/2,h-.024,.037],[0,h+rise,.037],.08)
    const front=b.at(0,0,sign*d/2,sign===1?0:PI)
    for(const [side,a] of [[front,w],[q,d]]){
      for(const y of [.153,h-.071])side.box(oak,0,y,.033,a+.133,.129,.095)
      if(boards){
        const n=Math.ceil(h/.126)
        for(let j=0;j<n;j++)side.box(pick(boards,r),0,(j+.5)*h/n,.016,a,h/n-.007,.039)
      }
      for(const s of [-1,1]){
        side.box(oak,s*(a*.5-.016),h/2,.047,.099,h+.15,.089)
        side.beam(oak,[s*(a*.5-.027),h-.587,.045],[s*(a*.5-.52),h-.083,.045],.066)
      }
    }
  }
  roof(b,r,w+.422,d+.412,h-.108,rise+.213,pal)
}
function glass(b,x,y,w=.497,h=.627,shutter=null){
  const a=b.at(x,y,.065)
  a.box(tar,0,0,0,w+.152,h+.135,.094)
  a.glow('#e6aa61',0,0,.051,w,h,.028)
  for(let i=-1;i<=1;i++){
    a.box(wood[0],i*w*.5,0,.074,i?.045:.027,h+.043,.034)
    a.box(oak,0,i*h*.5,.076,w+.019,i?.041:.024,.036)
    if(shutter&&i){
      a.box(shutter,i*(w*.73+.048),0,.057,w*.413,h+.073,.054)
      for(let k of [-1,1])a.box(oak,i*(w*.73+.048),k*h*.34,.089,w*.437,.045,.024)
    }
  }
  a.box(wood[3],0,-h*.5-.05,.071,w+.205,.072,.212)
}
function door(b,r,x,w=.681,h=1.257,c=wood){
  const a=b.at(x,0,.071)
  a.box(tar,0,h/2,0,w+.135,h+.158,.123)
  for(let i=0;i<6;i++)a.box(pick(c,r),w*((i+.5)/6-.5),h*.503,.067,w/6-.009,h-.018,.044)
  for(const k of [-1,1]){
    a.box(iron,0,h*(.5+k*.354),.104,w*.932,.063,.03)
    a.box(wood[1],k*(w*.5+.059),h*.5,.065,.086,h+.089,.102)
  }
  a.beam(wood[0],[-w*.44,.148,.102],[w*.44,h-.15,.102],.057)
  a.box(wood[2],0,h+.074,.066,w+.279,.122,.143)
  a.dot(brass,w*.324,h*.495,.158,.039)
}
function chimney(b,r,x,y,z){
  const a=b.at(x,y,z)
  a.box(granite[0],0,-.595,0,.354,1.191,.393)
  for(let j=0;j<8;j++)for(let i=0;i<2;i++){
    a.box(pick(brick,r),(j%2?(i-.5)*.187:0),-.053-j*.111,(j%2?0:(i-.5)*.212),j%2?.177:.372,.099,j%2?.417:.208)
  }
  a.box(granite[2],0,.003,0,.494,.107,.517)
  a.box(tar,0,.067,0,.329,.031,.348)
}
function coil(b,x,y,z,radius=.154){
  const n=12
  for(let i=0;i<3;i++)for(let j=0;j<n;j++){
    const a=TAU*j/n,q=a+TAU/n,d=radius-i*.036
    b.beam(rope,[x+d*sin(a),y+.018,z+d*cos(a)],[x+d*sin(q),y+.021,z+d*cos(q)],.029)
  }
  ropeLine(b,[x,y+.036,z+radius*.24],[x+radius*1.246,y+.009,z+radius*1.357],.004,.022,rope,4)
}
function pennant(b,x,h,z,col){
  const a=b.at(x,0,z)
  a.cyl(wood[1],0,h*.5,0,.028,h)
  a.dot(brass,0,h,0,.045,.078,.045)
  a.face(col,[0,h-.355,.01],[.26,h-.369,.052],[.26,h-.103,.052],[0,h-.052,.01],.85,1.01,true)
  a.face(col,[.26,h-.369,.052],[.594,h-.281,-.073],[.26,h-.103,.052],undefined,.76,1.11,true)
  a.face(ivory,[.122,h-.216,.045],[.155,h-.262,.05],[.199,h-.203,.065],[.159,h-.173,.056],1,1,true)
}
function fishery(b,r,g,level){
  const hut=b.at(-.422,0,-.374)
  coil(b,.732,.002,.043,.164)
  pennant(b,1.317,1.789+r()*.524,-1.19,pick(['#2e5862','#3a6f77','#985335'],r))
  house(hut,r,1.918,1.834,1.647,.814+r()*.125,r()<.758?slate:copper,'#635143',['#62584b','#726653','#716251','#615849','#756c58'])
  const f=hut.at(0,0,.917)
  glass(f,-.473,.979,.533,.561,copper[3])
  glass(hut.at(.959,0,0,PI/2),.204,.933,.498,.517)
  door(f,r,.414,.622,1.28,copper)
  chimney(hut,r,-.627,2.681,-.352)
  f.box(oak,.485,1.49,.278,1.021,.068,.557,0,.214)
  lantern(f,.869,1.198,.267,.731)
  for(const k of [-1,1]){
    b.box(oak,-.924+k*.522,.579,1.384,.058,1.158,.067)
    b.beam(wood[1],[-.924+k*.522,.13,1.161],[-.924+k*.522,1.113,1.418],.048)
  }
  b.box(wood[3],-.924,1.127,1.384,1.225,.064,.064)
  for(let i=0;i<8;i++){
    const x=-1.398+i*.133,h=.93-r()*.12
    b.beam(rope,[x,1.12,1.384],[x,h,1.384],.011)
    b.ball(i%2?'#9dada3':'#b4b2a0',x,h-.134,1.384,.047,.137,.036)
    b.dot('#5d716e',x,h,1.384,.065,.07,.037)
  }
  drum(b,r,.905,0,-.872,1.032)
  crate(b,r,1.22,0,-.363,.429)
  if(level>1)crate(b,r,1.108,0,.218,.51)
  const reel=new Builder(),net=new Builder()
  for(const s of [-1,1]){
    b.box(oak,.968+s*.452,.617,1.423,.082,1.234,.083)
    b.beam(wood[2],[.968+s*.452,.041,1.015],[.968+s*.452,1.208,1.423],.061)
    reel.cyl(wood[3],s*.345,0,0,.182,.052,'x')
    reel.cyl(iron,s*.515,0,0,.045,.229,'x')
    b.beam(wood[2],[.968+s*.452,1.114,1.417],[.968+s*.452,1.325,1.813],.055)
  }
  b.box(oak,.968,1.324,1.801,1.036,.055,.068)
  reel.cyl(rope,0,0,0,.129,.653,'x')
  for(let j=-4;j<=4;j++)reel.cyl('#876842',j*.071,0,0,.135,.027,'x')
  reel.box(iron,.614,.103,0,.04,.221,.051)
  reel.cyl(wood[3],.681,.217,0,.037,.168,'x')
  const wheel=reel.finish(g,true); wheel.position.set(.968,1.082,1.443)
  for(let i=0;i<9;i++){
    const x=(i-4)*.099
    net.dot(rope,x,0,0,.043,.04,.047)
    for(const s of [-1,1]){
      const dx=s*Math.min(.51,.398-s*x)
      if(dx)net.beam('#57665a',[x,0,0],[x+dx,-abs(dx)*1.39,.027],.012)
      if(i<5)net.beam('#595c42',[s*.397,-(i+1)*.138,.013],[s*(.403-(4-i)*.099),-.691,.028],.012)
    }
  }
  net.box(tar,0,-.701,.012,.793,.031,.035)
  net.box(wood[3],0,0,0,.883,.044,.063)
  for(const s of [-1,1])b.box(rope,.968+.377*s,.914,1.803,.014,.849,.016)
  const catchNet=net.finish(g,true);catchNet.position.set(.968,.46,1.8)
  g.userData.animations.push(t=>{wheel.rotation.x=sin(t*.787)*2.063;catchNet.position.y=.698+.212*sin(t*.787)})
}
function chandlery(b,r,g,level){
  const a=b.at(-.241,0,-.269)
  house(a,r,2.512,1.341,2.559,.896+r()*.113,sail,'#d0b68b')
  const f=a.at(0,0,.671)
  f.box(oak,0,1.547,.012,2.64,.149,.163)
  for(const s of [-1,1]){
    glass(f,.596*s,2.019,.478,.554,'#526b61')
    glass(a.at(s*1.256,0,0,s*PI/2),0,1.996,.389,.577)
  }
  door(f,r,-.724,.613,1.311)
  glass(f,.406,.901,1.151,.738)
  chimney(a,r,.762,3.741,-.152)
  for(let i=0;i<10;i++){
    const x=-1.1475+i*.255,c=i%2?'#d6b888':'#874634'
    f.box(c,x,1.475,.372,.254,.037,.786,0,.294)
    f.box(c,x,1.289,.739,.252,.158,.032)
  }
  f.box(wood[1],.431,.246,.418,1.275,.472,.428)
  f.box(wood[3],.431,.493,.418,1.383,.082,.462)
  for(let i=0;i<15;i++){
    const h=.123+r()*.201,x=-.102+(i%8)*.15,z=.388+.132*Math.floor(i/8)
    f.cyl(i%3?ivory:'#c39956',x,.53+h*.5,z,.051,h)
    f.dot(tar,x,.538+h,z,.008,.023,.008)
    if(i%5===0||level>1&&i%3===0)f.glow(gold,x,.58+h,z,.035,.071,.034)
  }
  for(let j=0;j<3;j++)lantern(b,1.169+j*.223,.637+j*.202,-.039,.741)
  for(let j=0;j<3;j++)b.box(oak,1.169+j*.223,.243+j*.097,-.039,.149,.503+j*.203,.141)
  drum(b,r,1.425,0,.683,.899)
}
// Plank-built hull measured from the keel. The shipwright's open moulds
// deliberately leave the forward strakes bare, revealing the ribbing.
function boat(b,r,L,beam,h,bare=false){
  const n=14
  function pt(i,j,s){
    const u=i/n*2-1
    return [L*.5*u,h*(j*.271+.328*u*u),s*beam*.5*(.176+Math.sin(j*.445)*.825)*(1-u*u*.966)]
  }
  for(let i=0;i<=n;i++){
    for(const s of [-1,1]){
      const a=pt(i,0,s);a[2]=0
      for(let j=0;j<4;j++){
        const v=pt(i,j,s),w=pt(i,j+1,s)
        if(!(i%2))b.beam(wood[3],j?v:a,w,.047)
        if(i<n&&(!bare||i<n*.52||j===0))b.face(j===3?(bare?wood[1]:copper[3]):pick(wood,r),v,pt(i+1,j,s),pt(i+1,j+1,s),w,.78,1.1,true)
      }
      if(i<n)b.beam(oak,pt(i,4,s),pt(i+1,4,s),.036)
    }
    if(i<n)b.face(tar,pt(i,0,-1),pt(i,0,1),pt(i+1,0,1),pt(i+1,0,-1),.9,.88,true)
    if(!bare&&i>2&&i<12&&i%3===1){
      const p=pt(i,3,1)
      b.box(wood[3],p[0],p[1],0,L*.069,.048,2*p[2])
    }
  }
}
function shipyard(b,r,g,level){
  const a=b.at(0,0,-.105)
  for(const x of [-1.732,0,1.732]){
    for(const s of [-1,1]){
      const z=1.217*s
      a.box(oak,x,1.1,z,.135,2.2,.129)
      a.box(granite[0],x,.113,z,.246,.228,.236)
      a.beam(wood[2],[x,2.125,z],[x,2.933,0],.105)
      a.beam(wood[2],[x,1.492,z],[x,2.127,z-s*.574],.084)
      if(x)a.beam(wood[0],[x,1.565,z],[x-Math.sign(x)*.506,2.148,z],.092)
    }
    a.box(oak,x,2.112,0,.122,.117,2.566)
    a.box(wood[2],x,2.52,0,.082,.807,.079)
  }
  a.box(oak,0,2.121,1.237,3.953,.14,.143)
  // A pair of canvas slings keeps the new hull square on the stocks.
  for(const x of [-.853,.859]){
    for(const s of [-1,1]){
      a.beam(rope,[x,.871,s*.522+.153],[x,1.922,.093],.02)
      a.beam(iron,[x,1.892,.093],[x,2.72,.093],.019)
    }
    a.cyl(brass,x,1.921,.093,.096,.089,'z')
  }
  a.box(oak,0,2.736,.093,3.519,.076,.11)
  roof(a,r,3.969,2.852,2.108,.846,copper,true)
  for(let i=0;i<5;i++)a.box(wood[2],0,2.185+i*.158,1.163-i*.257,3.86,.054,.055)
  for(let i=0;i<6;i++)a.box(pick(wood,r),-.119,.096+i*.108,-1.351,2.314+r()*.625,.097,.154)
  for(const x of [-.975,.925]){
    a.box(oak,x,.227,.088,.106,.106,1.49)
    for(let s of [-1,1])a.beam(wood[1],[x,.035,.1+s*.738],[x,.664,.1+s*.395],.073)
  }
  boat(a.at(0,.275,.104,-.056),r,3.34,1.267,.747,true)
  const pulley=new Builder()
  for(const s of [-1,1])pulley.box(rope,.048*s,.394,0,.019,.832,.018)
  pulley.cyl(brass,0,0,0,.1,.084,'z')
  pulley.beam(iron,[0,-.086,0],[0,-.21,0],.042)
  pulley.beam(iron,[0,-.21,0],[.086,-.182,0],.037)
  const hook=pulley.finish(g,true);hook.position.set(.776,1.416,1.146)
  lantern(a,-1.681,1.647,1.348)
  for(let i=0;i<2;i++)drum(b,r,-1.409+.421*i,0,1.422,.93)
  if(level>1)crate(b,r,1.497,0,1.476,.509)
  coil(b,.433,.01,1.474,.237)
  const launch=new Builder()
  boat(launch,r,2.661,.961,.419)
  launch.beam(woodsLight,[-.722,.498,.287],[.903,.562,-.306],.041)
  launch.box(wood[2],.912,.567,-.307,.419,.039,.106,.348)
  const vessel=launch.finish(g,true)
  vessel.position.set(.411,sea-g.position.y-.124,2.942)
  vessel.rotation.y=-.26
  ropeLine(b,[-.851,-.543,2.608],[-1.981,.169,1.811],.123,.018)
  g.userData.animations.push(t=>{
    hook.position.y=1.443+.155*sin(t*.533)
    vessel.position.y=sea-g.position.y-.133+.044*sin(t*1.243)
    vessel.rotation.x=.071*cos(t*1.152)
    vessel.rotation.z=.033*sin(t*1.47)
  })
}
function warehouse(b,r,g,level){
  for(const s of [-1,1]){
    const a=b.at(s*.891,0,-.331,PI/2)
    const h=2.201+(s>0?.286:0)+r()*.121
    house(a,r,2.304,1.766,h,.825,slate,granite[3],wood)
    const f=a.at(-1.152,0,0,-PI/2)
    for(let i=0;i<2;i++)door(f,r,(i-.5)*.645,.59,1.391,i?wood:sail)
    f.box(oak,0,1.691,.037,1.848,.125,.139)
    glass(f,0,h-.194,.618,.537,sail[1])
    f.box(oak,0,h+.385,.374,.126,.135,.95)
    f.beam(wood[2],[0,h+.069,.113],[0,h+.386,.637],.074)
    f.cyl(iron,0,h+.314,.73,.097,.116,'x')
    f.box(rope,0,h-.125,.749,.022,.922,.022)
    f.dot(brass,0,h-.577,.749,.046,.064,.044)
    lantern(f,s*.722,1.353,.148,.808)
    glass(b.at(s*1.774,0,-.437,s*PI/2),0,1.245,.657,.661)
  }
  for(let i=0;i<(level>1?5:4);i++)crate(b,r,-1.681+(i%3)*.532,Math.floor(i/3)*.509,1.344,.504)
  for(let i=0;i<3;i++)drum(b,r,1.689-i*.449,0,1.319,.934)
}
function round(b,r,y,h,bot,top,pal,n=16,shift=0){
  for(let i=0;i<n;i++){
    const a=(i+shift)*TAU/n,z=a+TAU/n
    const pt=(s,v,j)=>[sin(s)*v,j,cos(s)*v]
    b.face(pick(pal,r),pt(a,bot,y),pt(z,bot,y),pt(z,top,y+h),pt(a,top,y+h),.79,1.078)
    if(top>.01)b.face(pal[0],pt(a,top,y+h),pt(z,top,y+h),[0,y+h,0])
  }
}
function railing(b,w){
  for(let k=0;k<=Math.ceil(w/.161);k++)b.box(oak,((k/Math.ceil(w/.161))-.5)*w,.218,0,.034,.436,.036)
  b.box(wood[2],0,.443,0,w+.093,.065,.069)
  b.box(tar,0,.07,0,w+.051,.049,.048)
}
function harbourmaster(b,r,g,level){
  const a=b.at(-.023,0,-.394)
  const h=2.847+r()*.155
  house(a,r,2.47,2.051,h,.956,copper,'#dac9aa')
  for(const k of [-1,1]){
    const f=a.at(0,0,k*1.025,k===1?0:PI)
    door(f,r,0,.665,1.316,copper)
    for(const s of [-1,1]){
      glass(f,s*.794,.876,.376,.491)
      glass(f,s*.756,2.188,.419,.58,copper[2])
      for(const y of [.857,2.156])glass(a.at(k*1.235,0,0,k*PI/2),s*.47,y,.458,.588)
    }
    f.box(oak,0,1.515,.069,2.627,.146,.146)
    glass(f,0,2.185,.414,.664)
  }
  const porch=a.at(0,1.52,1.41)
  porch.box(wood[1],0,0,0,2.897,.129,.844)
  railing(porch.at(0,.057,.389),2.806)
  for(const k of [-1,1]){
    porch.box(oak,1.341*k,-.763,.286,.104,1.554,.102)
    railing(porch.at(k*1.394,.045,-.022,PI/2),.836)
    lantern(porch,k*1.337,-.283,.409,.769)
  }
  coil(b,-1.489,.012,1.339,.178)
  const cup=a.at(.222,h+.935,0)
  cup.cyl(oak,0,-.089,0,.39,.396)
  for(let j=0;j<8;j++){
    const f=cup.at(0,0,0,TAU*j/8)
    f.glow(gold,0,.267,.302,.254,.367,.068)
    f.box(tar,.133,.267,.316,.036,.47,.037)
  }
  round(cup,r,.458,.521,.531,.04,copper,8)
  cup.cyl(brass,0,1.229,0,.026,.975)
  for(let i=0;i<3;i++){
    const y=1.631-i*.195
    cup.face([sail[2],ivory,'#264a5a'][i],[0,y-.158,0],[.462-i*.059,y-.09,.032],[0,y,0],undefined,1,.92,true)
  }
  chimney(a,r,-.851,h+.883,-.562)
  const scope=porch.at(.619,.066,.026,.521)
  for(let j=0;j<3;j++)scope.beam(wood[1],[0,.565,0],[.213*sin(j*TAU/3),0,.213*cos(j*TAU/3)],.032)
  scope.beam(brass,[0,.471,-.172],[0,.673,.472],.097)
  scope.cyl(iron,0,.669,.467,.078,.093,'z')
  if(level>1)drum(b,r,1.335,0,.78)
}
function lighthouse(b,r,g,level){
  const stone=['#c9bc9f','#e2cfb1','#cab698','#d7c4a5','#d5c2a7']
  round(b,r,0,.416,1.092,.969,granite)
  const h=3.937+r()*.348
  for(let i=0;i<22;i++){
    const rad=t=>.917-.334*t
    round(b,r,.409+h*i/22,h/22+.003,rad(i/22),rad((i+1)/22)-.012,i>=9&&i<13||i>=19?sail:stone,18,i%2*.5)
  }
  door(b.at(0,.223,.874),r,0,.581,1.181,copper)
  for(let i=0;i<3;i++)b.box(granite[i],0,.048+i*.087,1.3-i*.112,.809,.098,.316)
  for(let i=0;i<7;i++){
    const y=1.918+i*.329,rot=i*1.225
    glass(b.at(0,0,0,rot).at(0,0,.896-.334*(y-.409)/h),0,y,.153,.343)
  }
  const gallery=b.at(0,h+.398,0)
  round(gallery,r,0,.247,.616,.971,granite)
  gallery.cyl(iron,0,.261,0,.992,.121)
  for(let j=0;j<20;j++){
    const a=TAU*j/20,p=gallery.at(0,0,0,a)
    p.box(iron,0,.548,.932,.03,.487,.03)
    for(const y of [.484,.784])p.beam(iron,[0,y,.932],[sin(TAU/20)*.932,y,cos(TAU/20)*.932],.031)
    if(j%2===0)p.beam(iron,[0,-.14,.584],[0,.204,.863],.046)
  }
  round(gallery,r,.303,.226,.578,.584,sail,12)
  for(let j=0;j<12;j++){
    const p=gallery.at(0,0,0,j*TAU/12)
    p.box(iron,.144,.946,.533,.037,.87,.044)
    p.glow('#ffc95f',0,.929,.474,.255,.817,.069)
    p.box(brass,0,.936,.53,.299,.024,.028)
  }
  gallery.cyl(iron,0,1.385,0,.689,.108)
  round(gallery,r,1.417,.503,.757,.135,copper,12)
  gallery.cyl(iron,0,2.083,0,.037,.562)
  gallery.ball(brass,0,1.973,0,.145,.145,.145)
  const beam=new Builder()
  for(const s of [-1,1]){
    const a=beam.at(0,0,0,s>0?0:PI)
    a.cyl(brass,0,0,.567,.245,.132,'z')
    a.glow('#fff8c8',0,0,.644,.342,.33,.047)
  }
  const light=beam.finish(g,true)
  light.position.y=h+1.362
  const cone=new T.ConeGeometry(1.082,6.732,20,1,true)
  cone.rotateX(-PI/2);cone.translate(0,0,3.803)
  const pos=cone.attributes.position,shade=[]
  for(let j=0;j<pos.count;j++)shade.push(1,.812,.419,.134*(1-clamp((pos.getZ(j)-.413)/6.7)))
  cone.setAttribute('color',new T.Float32BufferAttribute(shade,4))
  const mat=new T.MeshBasicMaterial({color:0xffde9a,transparent:true,side:T.DoubleSide,vertexColors:true,depthWrite:false,blending:T.AdditiveBlending})
  const beamMesh=new T.Mesh(cone,mat)
  beamMesh.raycast=()=>{}
  light.add(beamMesh)
  g.userData.animations.push((t,dt,town)=>{light.rotation.y=.462*t;mat.opacity=.48+.36*cos((town.time||0)*TAU)})
  if(level>1)for(const s of [-1,1])lantern(b,s*.887,.562,.982,.77)
}
