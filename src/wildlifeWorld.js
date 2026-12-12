import * as T from 'three'
import {Batch,rng,vec,tint,clamp,smooth,TAU} from './geometry.js'
import {ensureWilds,wetlands} from './wilds.js'

const {cos,sin,atan2,max,min,abs,sqrt,PI}=Math
const sides=[-1,1], dark=0x252432, ivory=0xfff5db, gold=0xefbd64
const egg=new T.SphereGeometry(1,11,7),pin=new T.CylinderGeometry(.08,1,1,7)
const up=vec(0,1,0)
const mix=(x,y,f)=>x+(y-x)*f
const paint=(a,b,d)=>new T.Color(a).lerp(new T.Color(b),d)
function pointed(batch,tone,a,b,r){
  const d=b.clone().sub(a)
  batch.add(pin,tone,new T.Matrix4().compose(a.clone().lerp(b,.5),
    new T.Quaternion().setFromUnitVectors(up,d.clone().normalize()),vec(r,d.length(),r)))
}
// Curved, individually shaded feathers taper to a point. The central spine
// rises above both vanes and reflects a narrow line of light as wings turn.
function plume(batch,color,a,b,w,curve=0,side=0,bright=.97){
  const axis=b.clone().sub(a).normalize()
  const out=(side===0?vec(0,1,0):vec(side,.21,0)).normalize()
  const cross=vec().crossVectors(axis,out)
  if(cross.lengthSq()<.00001)cross.set(1,0,0)
  cross.normalize()
  const base=batch.p.length/3
  let n=vec()
  for(let i=0;i<=5;i++){
    const u=i/5,d=sin(PI*u),p=a.clone().lerp(b,u).addScaledVector(out,curve*d)
    const amt=w*(.065+.935*sqrt(d))
    for(let j=-1;j<2;j++){
      const pt=p.clone().addScaledVector(cross,amt*j).addScaledVector(out,amt*(1-abs(j))*.49)
      batch.p.push(pt.x,pt.y,pt.z)
      n.copy(out).addScaledVector(cross,j*.39).normalize()
      batch.n.push(n.x,n.y,n.z)
      const c=tint(color,bright*(.83+.18*u)*(j===0?1.3:.93))
      batch.c.push(c.r,c.g,c.b)
    }
    if(i)for(let j=0;j<2;j++){
      const k=base+(i-1)*3+j
      batch.i.push(k,k+1,k+3,k+1,k+4,k+3)
    }
  }
}
function join(batch,parent,lit=false){
  const material=lit?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}):
     new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const m=batch.mesh(material,false)
  m.receiveShadow=!lit
  parent.add(m)
  return m
}
function volume(b,c,...args){b.shape(egg,c,...args)}
function finish(g){g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});g.removeFromParent();g.clear()}

function featheredWing(crane,pigment,coat,s,r){
  const b=new Batch()
  for(let j=0;j<13;j++){
    const u=j/12,x=sin(u*1.4),t=cos(u*1.4)
    const tip=vec(s*(.165+.855*x),-.017-.055*x,-.64*t+.23*x-.18)
    const base=vec(s*(.055+.31*x),.011,.091*u)
    const c=j>6?paint(dark,pigment,(j-7)*.046):paint(coat,pigment,(j+1)*.062)
    plume(b,c,base,tip,.061,.083+u*.037,0,.89+r()*.16)
  }
  for(let j=0;j<14;j++){
    const u=j/13
    const a=vec(.011*s,.046,.017+u*.117)
    const end=vec((.057+.72*sin(1.45*u))*s,.024,-.433*cos(u*1.46)+.206*u-.012)
    plume(b,paint(coat,pigment,u*.41),a,end,.079,.121)
  }
  return b
}

function sculpture(f,m,salt){
  const g=new T.Group(),body=new T.Group(),head=new T.Group(),r=rng(salt+':'+m.id)
  const crane=f.id==='reeds',juvenile=m.age<9
  const pigment=m.pigment
  const coat=juvenile?paint(0xb4a080,ivory,.23):crane?0xffefd5:0x829eb5
  const shawl=juvenile?0x866145:crane?0x41404a:0x28405b
  const wing=juvenile?0xb58f6b:crane?0xe6d6c3:0x58809a
  const b=new Batch(),legs=new Batch(),neck=new Batch(),inlay=new Batch()
  g.add(body)
  body.position.y=.504
  body.add(head)
  head.position.set(0,.044,.161)
  // Pale belly, carapace and cascading feather coverts.
  volume(b,coat,0,0,0,.155,.157,.33,0,-.164)
  volume(b,ivory,0,-.04,.109,.121,.125,.203,0,-.08)
  volume(b,coat,0,.018,.174,.124,.149,.138)
  for(let i=0;i<7;i++){
    const u=(i-3)/3
    plume(b,i%2?wing:shawl,vec(.014*u,.059,-.11),vec(u*.105,.134-.052*abs(u),-.465-.074*r()),.041,.032)
  }
  for(const s of sides){
    volume(b,wing,s*.115,.023,-.01,.075,.12,.256,0,-.093)
    // Dark primaries at the trailing edge of the folded wing, a pale
    // shoulder, then a fine fan of secondary feathers with coloured edges.
    for(let row=0;row<3;row++){
      const count=row===0?9:7
      for(let j=0;j<count;j++){
        const u=j/(count-1)
        const c=row===0?paint(shawl,wing,u*.29):row===1?paint(wing,coat,u*.59):paint(coat,ivory,u*.72)
        const base=vec(s*(.105+.034*sin(u*PI)),.105-.117*u,.08+.03*row)
        const tip=vec(s*(.098+.042*sin(u*PI)+row*.027),.121-.217*u+row*.017,
          -.468-.06*cos(u*3.3)+row*.122)
        plume(b,c,base,tip,.036+.006*row,.063,s,1.02+.108*r())
      }
    }
    for(let j=0;j<5+m.markings;j++){
      const u=(j+1)/(6+m.markings)
      const point=vec(s*(.192-.016*u),.11-.13*u,-.067+.089*u)
      b.dot(pigment,point.x,point.y,point.z,.012,.011,.022,0,.37)
    }
    // Slim, jointed legs with the hallux and three splayed toes.
    const x=.066*s,dz=s*.049
    legs.beam(0x574039,x,.48,.033,x,.245,-.027+dz,.017)
    legs.beam(0x765047,x,.25,-.027+dz,x,.003,.071+dz,.013)
    legs.puff(0x50332c,x,.245,-.027+dz,.022,.027,.021)
    for(let j=-1;j<=1;j++)legs.beam(0x9d6e45,x,.015,.071+dz,x+j*.051,.003,.167+dz,.008)
    legs.beam(0x966947,x,.015,.071+dz,x,.003,.021+dz,.007)
  }
  // The neck follows a tapered S-shaped spline, from broad breast to nape.
  const params=crane?[[0,0,0],[0,.151,.093],[0,.32,.058],[0,.525,.029],[0,.675,.115]]:
    [[0,0,0],[0,.189,.086],[0,.35,-.026],[0,.489,-.056],[0,.616,.098]]
  const line=new T.CatmullRomCurve3(params.map(p=>vec(...p)))
  const finishAt=line.getPoint(1)
  for(let j=0;j<=14;j++){
    const u=j/14,p=line.getPoint(u),a=line.getTangent(u)
    const w=.047+.056*(1-u)**3
    const tone=juvenile?coat:crane?paint(shawl,dark,u*.62):paint(coat,ivory,u)
    volume(neck,tone,p.x,p.y,p.z,w,.071,w*1.05,0,atan2(a.z,a.y))
    if(j>1&&j<13)volume(neck,crane?ivory:0x1c3a55,0,p.y,p.z+(crane?-.89:.91)*w,.022,.052,.012,0,atan2(a.z,a.y))
  }
  const y=finishAt.y,z=finishAt.z
  volume(neck,crane?ivory:0xe9e5db,0,y,z,.083,.087,.116)
  volume(neck,shawl,0,y+.015,z+.036,.084,.052,.108)
  volume(neck,crane?0xcb4932:0x588197,0,y+.069,z-.009,.062,.042,.09)
  const length=crane?.334:.424
  pointed(neck,gold,vec(0,y+.009,z+.094),vec(0,y-.017,z+length),.036)
  pointed(neck,0x9f6845,vec(0,y-.003,z+.092),vec(0,y-.02,z+length-.014),.023)
  for(const s of sides){
    volume(neck,0xddab5c,s*.079,y+.028,z+.056,.013,.02,.022)
    volume(neck,0x13101a,s*.086,y+.029,z+.057,.011,.016,.014)
    neck.dot(0xfffadb,s*.096,y+.034,z+.062,.0045,.0045,.0045)
    plume(neck,ivory,vec(s*.064,y+.043,z+.067),vec(s*.097,y+.021,z-.117),.012,.005,s)
    if(!juvenile)for(let j=0;j<(crane?5:3);j++){
      const u=j/(crane?4:2)
      const a=vec(s*.024,y+.076,z)
      const end=vec(s*(.04+u*.09),y+(crane?.28-.123*u:.007-.088*u),z-(crane?.09+.117*u:.367+.108*u))
      const accent=paint(pigment,crane?gold:ivory,r()*.63)
      plume(neck,accent,a,end,.012,.022,s)
      inlay.dot(accent,end.x,end.y,end.z,.009,.015,.009)
    }
    if(!juvenile)for(let j=0;j<3;j++){
      const a=vec(s*.091,.112,.079-j*.058)
      const end=vec(s*(.144+.039*j),crane?.02-.058*j:-.153-.057*j,-.475-.139*j-(crane?0:.178))
      plume(b,paint(pigment,ivory,j*.15),a,end,.016,.072,-s)
      b.dot(ivory,end.x,end.y,end.z,.015,.012,.024)
    }
  }
  const foot=join(legs,g)
  join(b,body);join(neck,head)
  if(inlay.p.length)join(inlay,head,true)
  let wings
  function pose(time,angle,fly,feed,night,phase){
    body.position.y=.505+.006*sin(time*2.1+phase)
    body.rotation.x=-.045*feed+.014*cos(phase+time)
    head.rotation.y=.331*sin(time*.73+phase)
    head.rotation.x=angle+1.769*feed+.022*cos(time*2.718+phase)
    head.rotation.z=.051*cos(time*.711+phase)
    if(fly>.001){
      if(!wings)wings=sides.map(s=>join(featheredWing(crane,pigment,coat,s,r),body))
      for(let i=0;i<2;i++){
        const w=wings[i],flap=sin(time*5.74+phase)
        w.visible=true;w.scale.set(fly,fly,fly)
        w.rotation.z=sides[i]*(.072+.514*flap)
        w.position.set(sides[i]*.065,.068,.002)
      }
      foot.rotation.x=fly*1.31
      foot.position.set(0,.419*(1-cos(foot.rotation.x)),.419*sin(foot.rotation.x))
      if(foot.position.z>0)foot.position.z*=-1
      head.rotation.x=fly*1.24
      head.rotation.y*=.19
    }else{
      if(wings)for(const w of wings)w.visible=false
      foot.rotation.set(0,0,0);foot.position.set(0,0,0)
    }
    body.children[1].material.emissive.set(pigment).multiplyScalar(.038+night*.136)
  }
  return {g,pose,phase:r()*TAU,juvenile,id:m.id}
}

const location={
  pool:[-6.11,1],narrows:[-.448,-1],rushes:[6.77,-1],mouth:[11.13,1],
  haven:[-17.54,0],quay:[6.11,0]
}
const level=(map,x,z)=>map.waterLevel?.(x,z)??-.68
// Reserve a shelf just inside the waterline. Always leave open water through
// the centre of the channel for the ducks and beyond the pier for the fleet.
function perch(map,id){
  const [n,side]=location[id]
  const near=side?map.rWidth(n):0
  let x=side?map.riverX(n)+side*(near-.766):n,z=side?n:map.shore(n)+.884
  for(let k=0;k<10&&map.height(x,z)>-.925;k++){
    if(side)x-=side*.036
    else z+=.046
  }
  return {x,z,yaw:side?-side*1.105:0}
}

function roost(site,seed,season){
  const r=rng(seed+':sedge:'+site),group=new T.Group(),b=new Batch(),nest=new Batch()
  const bloom=season==='Spring'||season==='Summer'
  const stalk=season==='Winter'?0xc6bba1:season==='Autumn'?0xc39354:0x7a9c48
  const darkLeaf=season==='Winter'?0x93a1a0:season==='Autumn'?0x906639:0x34754d
  const rush=season==='Winter'?0xb9a781:0xa68247
  for(let j=0;j<29;j++){
    const x=(r()-.5)*1.88,z=-.278+r()*.327
    const k=r()*.294+.166
    for(let i=0;i<4;i++){
      const a=r()*TAU
      const end=vec(x+.162*sin(a),k*(.56+r()*.72),z+.162*cos(a))
      plume(b,r()>.5?stalk:darkLeaf,vec(x,-.021,z),end,.021,.04,i%2?1:-1)
    }
    if(j%3===0){
      const y=k+.165*r()
      b.beam(darkLeaf,x,-.019,z,x+.033,y,z+.013,.009)
      volume(b,0x714021,x+.033,y,z+.013,.022,.079,.022,0,.047,-.067)
      b.cyl(0xdec685,x+.033,y+.063,z+.013,.006,.073,.006)
    }
  }
  // Broad waxy lily pads with white and amethyst flowers, plus a fine wake.
  for(let j=0;j<26;j++){
    const u=j*2.4,x=cos(u)*(.71+r()*.52),z=.29+sin(u)*.34+r()*.134
    const size=.064+.064*r(),y=.016+.009*r()
    volume(b,tint(darkLeaf,.68+.44*r()),x,y,z,size,.011,size*.88,u)
    if(j%5===0&&bloom){
      for(let k=0;k<10;k++){
        const a=k*TAU/10
        volume(b,j%2?0xfdf4d4:0xcd9ad9,x+.046*cos(a),y+.036,z+.046*sin(a),.057,.016,.023,-a,0,.559)
      }
      b.puff(gold,x,y+.067,z,.022,.019,.022)
    }
  }
  for(let j=0;j<39;j++){
    const a=r()*TAU,k=r()*.195+.069,y=.064+r()*.038,z=.109
    b.rock(tint(rush,.79+r()*.398),cos(a)*k,y,sin(a)*k+z,.184,.034,.068,PI/2-a)
  }
  for(let j=0;j<90;j++){
    const a=j*2.3999,u=a+.883,k=.234+r()*.103,y=.096+r()*.08
    nest.beam(tint(rush,.86+r()*.77),k*cos(a),y,.109+k*sin(a),k*cos(u),y+.022,.109+k*sin(u),.012)
  }
  join(b,group)
  const twigs=join(nest,group)
  const eggs=sides.map((s,i)=>{
    const e=new Batch()
    volume(e,0xb8d4cd,s*.069,.182,.111,.057,.081,.059,0,.11,.211*s)
    for(let j=0;j<9;j++){
      const a=j*TAU/9
      e.dot(0x806f55,s*.069+.042*sin(a),.229,.111+.044*cos(a),.006,.008,.006)
    }
    return join(e,group)
  })
  return {group,twigs,eggs}
}
function waterShadow(){
  const shade=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,vertexShader:`varying vec2 v;
    void main(){ v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
    void main(){
      float a=length(v);
      gl_FragColor=vec4(.013,.029,.033,.36*pow(max(0.,1.-a*a),2.)+.17*(1.-smoothstep(.01,.044,abs(a-.73))));
      #include <colorspace_fragment>
    }`
  }))
  shade.rotation.x=-PI/2
  shade.raycast=()=>{}
  return shade
}
function motion(root,members,f,town,map,spots,time,night){
  const dest=spots[f.site],start=spots[f.from]||dest
  const leg=clamp((town.time-f.departed)/max(.001,f.arrives-f.departed))
  const u=smooth(0,1,leg),arc=sin(PI*leg)
  const x=mix(start.x,dest.x,u),z=mix(start.z,dest.z,u)
  const altitude=arc*(6.25+min(3.14,Math.hypot(start.x-dest.x,start.z-dest.z)*.25))
  const water=level(map,x,z)
  const ahead=atan2(dest.x-start.x,dest.z-start.z)
  root.position.set(x,water+altitude,z)
  root.rotation.y=leg>=1?dest.yaw:mix(mix(start.yaw,ahead,smooth(0,.17,leg)),dest.yaw,smooth(.76,1,leg))
  const leader=f.members.find(m=>m.id===f.leadId)
  const ordered=[leader,...f.members.filter(m=>m!==leader).sort((a,b)=>b.age-a.age)]
  for(let i=0;i<ordered.length;i++){
    const m=ordered[i],model=members.get(m.id)
    const {g,phase,shade}=model
    const s=i%2?-1:1,age=clamp(m.age/9)
    const flying=smooth(0,.36,arc)
    const a=.5+.5*cos(time*.62+phase)
    const feed=smooth(.91,.996,a)*(1-flying)*(night>.65?.09:1)
    const near=i<2
    const tx=near?s*.58:i===2?.087:i===3?-.242:.363
    const tz=near?.237:i===2?.523:i===3?.348:.651
    const scale=(.52+.48*age)*m.scale*(i===0?1.06:.93)
    g.scale.setScalar(scale)
    // Very young birds travel on a parent's back during an evacuation.
    const passenger=m.age<9&&i>=2&&flying>0
    const carrier=passenger?members.get(ordered[i%2].id).g:null
    const offset=passenger?(carrier.position.y+.589*carrier.scale.y):abs(i%3)*.205
    g.position.set(mix(tx,passenger?carrier.position.x:s*(i%3)*.669,flying),
      mix(i<2?-.056:.064,offset,flying),
      mix(tz,passenger?carrier.position.z-.06:-i*.911,flying))
    const look=dest.yaw===0?-s*.72:-dest.yaw*.666+s*.32
    g.rotation.y=(look+.283*sin(time*.47+phase))*(1-flying)
    model.pose(time,night>.6?.72:.014,passenger?0:flying,feed,night,phase)
    shade.visible=arc<.022
    shade.position.set(g.position.x,.021,g.position.z)
    shade.scale.setScalar(scale*(.69+.08*sin(time*2.25+phase)))
  }
}
export class WildlifeWorld {
  constructor(scene,map,town){
    this.scene=scene;this.map=map;this.entries=new Map();this.birds=new Map();this.nests=new Map()
    this.spots=Object.fromEntries(Object.keys(wetlands).map(id=>[id,perch(map,id)]))
    for(const f of ensureWilds(town).families){
      const root=new T.Group()
      root.userData={kind:'herd',key:'herd:'+f.id,id:f.id,dynamic:true}
      scene.add(root);this.entries.set(f.id,root)
      this.birds.set(f.id,new Map())
    }
    this.update(0,0,town,0,['Spring','Summer','Autumn','Winter'][Math.floor((town.time+1/3)/12)%4])
  }
  update(time,dt,town,night=0,season='Spring'){
    for(const f of town.wilds.families){
      const root=this.entries.get(f.id),members=this.birds.get(f.id)
      root.name=f.name
      const spot=this.spots[f.site]
      let nest=this.nests.get(f.id)
      if(nest?.site!==f.site||nest.season!==season){
        if(nest)finish(nest.group)
        nest=roost(f.site,town.seed,season)
        nest.site=f.site;nest.season=season
        nest.group.position.set(spot.x,0,spot.z)
        nest.group.rotation.y=spot.yaw
        nest.group.userData={kind:'herd',key:'herd:'+f.id,id:f.id,dynamic:true}
        this.scene.add(nest.group);this.nests.set(f.id,nest)
      }
      nest.group.position.y=level(this.map,spot.x,spot.z)+.004
      nest.eggs.forEach((e,i)=>e.visible=f.eggs>i)
      nest.twigs.visible=f.eggs>0||f.members.some(m=>m.age<9)
      for(const [id,q] of members){
        const m=f.members.find(m=>m.id===id)
        if(!m||q.juvenile!==(m.age<9)){finish(q.g);finish(q.shade);members.delete(id)}
      }
      for(const m of f.members)if(!members.has(m.id)){
        const model=sculpture(f,m,town.seed),shade=waterShadow()
        root.add(model.g,shade);members.set(m.id,{...model,shade})
      }
      motion(root,members,f,town,this.map,this.spots,time,night)
    }
  }
  dispose(){
    for(const root of this.entries.values())finish(root)
    for(const n of this.nests.values())finish(n.group)
    this.entries.clear();this.birds.clear();this.nests.clear()
  }
}
