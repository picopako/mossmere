import {oldBridge} from './riverStone.js'
import {frontiers,outside} from './regionTerrain.js'
import { Foliage } from './botany.js'
import { waterways } from './water.js'
import * as T from 'three'
import {Batch,rng,clamp,smooth,TAU,PI,tint,vec} from './geometry.js'

const {sin,cos,abs,hypot,max,min}=Math
export const waterY=-.68
export function plan(seed){
  const rand=rng(seed+'land'), f=rand()*2-1, wave=rand()*1.4-.7
  const {outposts,routes,relief,roadDist}=frontiers(seed)
  const ax=rand()*TAU,az=rand()*TAU
  const warp=(x,z)=>{
    const w=smooth(2.3,6.8,abs(x+9))*smooth(2.6,5.3,hypot(x+1.35,z+7.95))*smooth(16,11,z)*(1-.77*smooth(8,12,x))
    return [x+w*(1.08*sin(z*.248+ax)+.34*cos(x*.46+az)),z+w*(1.18*cos(x*.27+az)+.26*sin(z*.28+ax))]
  }
  const bend=(x,z)=>.075*sin(x*1.53+z*.85)+.055*cos(z*1.63-x*.76)+.035*sin(3*x+2.5*z)
  const riverX=z=>-10.5+1.28*sin(z*.36+wave)+.116*z+f*.35
  const rWidth=z=>2.05+.23*cos(z*1.08)+.31*cos(.51*z+1.2)+.65*smooth(8,15,z)
  const shore=x=>15.05+.95*cos(x*.55)+.5*sin(.33*x+f*2)-min(4.36,.011*x*x)
  const distance=(x,z)=>min(abs(x-riverX(z))-rWidth(z),shore(x)-z)+bend(x,z)*1.85
  function height(x,z) {
    const river=distance(x,z)
    let ground=.06+(.14*sin(x*.66+f)*cos(z*.54)+.092*sin(z*.76+x*.52))*(.14+smooth(8,16,hypot(x,z)))
    const castle=hypot((x+1.35)*.88,(z+7.95)*1.25)
    ground+=1.91*(1-smooth(4.21,5.92,castle+bend(x,z)*1.25))
    ground+=.98*(1-smooth(2.7,5.45,hypot(x-13,(z+3.75)*1.1)))
    ground+=.7*(1-smooth(2.85,5,hypot(x+17.25,z+6.15)))
    ground+=smooth(17,25,abs(x))*(1.6+1.3*sin(x)*cos(z*.52))
    ground+=smooth(11.75,18,-z)*(1.7+1.55*cos(x*.67)+1.25*sin(z*.84+x*.32))
    const mountains=smooth(16,29,-z)*max(0,4+2.8*sin(x*.65+z*.2)+3.8*cos(z*.78+x*.2)+.8*sin(x*1.4-z))
    const shelf=smooth(10.8,12.7,-z)*(2.6+1.6*(.5+.5*sin(x*1.13+z*.54)))
    const base=-.68+((ground+.68)*smooth(-.35,.72,river)-1.18*(1-smooth(-1.6,-.28,river))) + shelf+mountains
    return relief(x,z,base)
  }
  const slots={
   castle:[-1.35,-7.95,.04], market:[.9,2.65,-.13], inn:[5.65,-2.42,-.42], smithy:[-5.14,-.75,.35], chapel:[6.26,-8.8,-.25], farm:[16.1,2.5,-.47], mill:[13,-3.75,-.39], wizard:[-16.35,2.15,.44], ruins:[-17.25,-6.15,.22],
   cottages:[-3.92,6.42,.32],
  }
  const extras=[[4.9,8.52,-.39],[9.52,9.66,-.26],[.65,10.78,.36],[-4.05,11.44,-.28],[10.6,-10.4,.16],[16.37,-9.5,-.46],[20.55,-4.64,-.85],[20.22,1.38,-.35],[14.45,9.56,-.9],[-16.72,8.62,.46],[-21.54,4.4,.3],[-21,-1.8,.42],[20.42,-10.1,-.52],[21.46,6.5,-.65]]
  const initial=5
  const expansions=extras.slice(initial)
  for(let i=expansions.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[expansions[i],expansions[j]]=[expansions[j],expansions[i]]}
  extras.slice(0,initial).forEach((s,i)=>slots['home'+i]=s)
  expansions.forEach((s,i)=>slots['cottage-'+(i+1)]=s)
  for(const k of Object.keys(slots)){
    const s=slots[k]
    if(!['castle','mill','ruins','farm'].includes(k))[s[0],s[1]]=warp(s[0],s[1])
    if(k.startsWith('home')||k.startsWith('cottage')||k==='cottages') { s[0]+=rand()*.56-.28;s[1]+=rand()*.56-.28;s[2]+=rand()*.65-.325 }
  }
  for(const [id,pt] of Object.entries(slots)){
    if(id.startsWith('cottage-'))pt[1]=min(pt[1],shore(pt[0])-2.25)
  }
  const bridgeZ=2.52,bx=riverX(bridgeZ)
  const paths=[
    [[-21,5.3],[-16,4.48],[bx-3.3,bridgeZ],[bx,bridgeZ],[bx+3.35,bridgeZ],[-4,2.15],[.7,2.4],[5.4,1.23],[9.64,.18],[13.38,-.22],[18.84,.36],[24,2.5]],
    [[-1.3,-5.62],[-1.27,-3.6],[-1.48,-.88],[-.8,1.88],[.5,4.52],[1.04,6.5],[-.2,8.45],[-1.17,10.75],[-.65,14.8]],
    [[-5.62,1.68],[-6.35,5],[-5.57,8.6],[-3,8.82],[0,8.14],[3.36,6.48],[6.96,6.4],[8.04,4.1],[8.82,.22],[8.92,-3.31],[7.69,-5.68],[5.47,-5.3],[3.76,-3.31],[-1.36,-2.45]],
    [[-16.05,4.22],[-14.21,.41],[-14.94,-2.41],[-17.2,-4.54]],
    [[-16.07,4.45],[-15,7.21],[-13.76,9.85],[-15.21,12.65]],
    [[7.14,6.48],[7.31,9.48],[5.13,11.52],[1.11,13.13],[-.41,13.58]],
    [[13.42,-.31],[15.61,-2.7],[15.72,-6.87],[11.31,-7.4],[7.69,-5.68]],
    [[17.94,.3],[18.14,4.15],[15.72,5.13],[12.11,5.71],[7.89,5.4]]
  ]
  const lines=paths.map(coords=>new T.CatmullRomCurve3(coords.map(([x,z])=>vec(x,0,z))).getSpacedPoints(coords.length*8).map(v=>warp(v.x,v.z)))
  for(const line of lines)for(const pt of line) {
    const [x,z]=pt
    if(x>-18&&x<-4&&abs(z-bridgeZ)>1.1)pt[0]+=Math.sign(x-riverX(z))*max(0,1.18-distance(x,z))
  }
  lines.push(...Object.values(routes))
  const track=(x,z)=>{let d=1e3; for(const line of lines) for(const a of line){let l=(a[0]-x)**2+(a[1]-z)**2;if(l<d)d=l}return Math.sqrt(d)}
  const onBridge=(x,z)=>abs(z-bridgeZ)<1.22&&abs(x-bx)<3.6
  const walkY=(x,z)=>onBridge(x,z)?max(height(x,z),.19+.43*(1-((x-bx)/3.56)**2)):height(x,z)
  return {outposts,routes,roadDist,warp,height,riverX,rWidth,shore,distance,slots,lines,track,walkY,bridgeZ,bx,onBridge,seed}
}

function paintGround(map,rand) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=3072
  const ctx=canvas.getContext('2d')
  ctx.scale(24,24);ctx.translate(64,64)
  const spot=(x,z,r,color,sy=1)=>{
    ctx.save();ctx.translate(x,z);ctx.scale(1,sy)
    let gradient=ctx.createRadialGradient(0,0,0,0,0,r)
    gradient.addColorStop(0,color);gradient.addColorStop(1,'transparent')
    ctx.fillStyle=gradient;ctx.fillRect(-r,-r,r*2,r*2);ctx.restore()
  }
  ctx.fillStyle='#70823f';ctx.fillRect(-64,-64,128,128)
  for(let j=0;j<3950;j++){
    const x=rand()*116-58,z=rand()*84-59
    spot(x,z,.5+rand()*4,['#4e803670','#384e2c59','#adc25289','#bbbe6580','#466c2955'][j%5])
  }
  for(const [x,z] of Object.values(map.outposts)){
    spot(x,z,7.59,'#55402ccc')
    spot(x,z,5.32,'#b7976e')
    for(let i=0;i<36;i++){
      const a=i*TAU/36
      spot(x+cos(a)*4.2,z+sin(a)*4.2,1.16,'#ac8d6188')
    }
  }
  for(let j=0;j<86000;j++){
    let x=rand()*102-51,z=rand()*60-44,w=rand()*.104+.025
    ctx.fillStyle=['#e6e87749','#f7ed9a3f','#216e4827','#5d912831'][j%4]
    ctx.fillRect(x,z,w,w*.66)
  }
  for(const [i,line] of map.lines.entries()){
    const w=i===0?1.92:i===1?1.75:i===2?1.35:1.12
    ctx.lineCap=ctx.lineJoin='round'
    for(const [pad,c] of [[.39,'#82765091'],[.2,'#9781569e'],[0,'#917d61'],[-.21,'#a59074']]){
      ctx.beginPath()
      for(const [x,z] of line)ctx.lineTo(x,z)
      ctx.strokeStyle=c;ctx.lineWidth=w+pad;ctx.stroke()
    }
    for(const [x,z] of line)for(let k=0;k<36;k++){
      const u=x+(rand()-.5)*w*1.32,v=z+(rand()-.5)*w*1.32
      ctx.fillStyle=['#79563384','#e2cfa55e','#e0cba466','#9b8663ae'][k%4]
      ctx.beginPath();ctx.ellipse(u,v,.025+rand()*.106,.021+rand()*.052,rand()*2,0,TAU);ctx.fill()
    }
  }
  spot(.86,2.63,4.86,'#99744ade')
  for(const [id,[x,z]] of Object.entries(map.slots)){
    if(!id.includes('-'))spot(x,z,id==='castle'?6.2:3.3,'#423018b2',.84)
  }
  return {canvas,spot}
}

function groundMesh(map,canvas){
  const g=new T.PlaneGeometry(64,64,264,264)
  g.rotateX(-PI/2)
  const a=g.attributes.position, colors=[]
  for(let i=0;i<a.count;i++){
    let x=a.getX(i),z=a.getZ(i),y=map.height(x,z)
    a.setY(i,y)
    g.attributes.uv.setXY(i,(x+64)/128,(64-z)/128)
    const c=new T.Color(0xffffff)
    if(y<0)c.lerp(new T.Color('#ecbd74'),smooth(0,-.62,y))
    if(z<-10.6||y>2.6||abs(x)>19)c.lerp(new T.Color('#98a9ae'),clamp((y-1)/11))
    colors.push(...c.toArray())
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({map:tex,vertexColors:true}))
  mesh.receiveShadow=true;mesh.castShadow=true
  return mesh
}

const canopyColors=['#549941','#77ae39','#459241','#90bd37','#3c934e','#61a63b','#87b93a','#599c3d']
const stoneColors=['#939083','#827f71','#938979','#b3a087','#85827c','#bdb49b']
const flowerColors=['#f7c543','#fff4bb','#ffc45d','#f47459','#fff5d2','#fb87a7','#aa90fa']
const pineGeo=new T.ConeGeometry(1,1,8,1)
function forest(map,paint,rand,parent) {
  let leaves=new Batch(), trunks=new Batch(), life=new Batch(), crags=new Batch()
  const {height,riverX,rWidth,slots,track,distance,bx,bridgeZ}=map
  const pick=a=>a[Math.floor(rand()*a.length)], k=(a,b)=>a+(b-a)*rand()
  const shadow=(x,z,size)=>paint.spot(x,z,size,'#243a2390',.82)
  const lumps=Array.from({length:7},(_,variant)=>{
    const r=rng('outcrop'+map.seed+variant),g=new T.IcosahedronGeometry(1,2),a=g.attributes.position
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
      const n=1+.112*sin(3.74*x+variant+z*5.85)+.078*cos(3.52*z-1.31*x+y*4.5)+.06*sin(y*13+z*6.9)
      a.setXYZ(i,x*n+.093*y,y*n*.93+.077*x,z*n)
    }
    g.computeVertexNormals()
    const normals=g.attributes.normal
    for(let i=0;i<a.count;i++){
      const n=vec().fromBufferAttribute(normals,i).lerp(vec().fromBufferAttribute(a,i).normalize(),.52).normalize()
      normals.setXYZ(i,n.x,n.y,n.z)
    }
    return g
  })
  function addRock(x,y,z,s,h=s*.8,deep=s*.86){
    if(s>.54){
      crags.shape(lumps[(rand()*7)|0],tint(pick(stoneColors),k(.54,.93)),x,y,z,s,h,deep,rand()*TAU,k(-.19,.19),k(-.28,.28))
      if(s>.68){
        const q=rand()
        for(let j=0;j<6;j++)foliage.branch(j%2,x+cos(j)*s*.58,y+h*.59,z+sin(j)*deep*.57,s*.82,.49*s,j,.63,.44+q*.37)
      }
      return
    }
    crags.rock(pick(stoneColors),x,y,z,s,h,deep,rand()*2,k(-.22,.22),k(-.19,.19))
    if(y>-.35 && rand()<.45)leaves.rock(pick(['#7e9e42','#7e9a4a','#73863a']),x,y+h*.74,z,s*.72,h*.285,deep*.78,rand())
  }
  const foliage=new Foliage(map.seed)
  function addBush(x,z,s=.5) {
    let y=height(x,z)
    if(y<-.35)return
    shadow(x,z,1.53*s)
    const type=rand()<.63?1:0
    for(let j=0;j<6;j++) foliage.branch(type,x,y-.09,z,s*k(1.17,1.58),s*k(.98,1.57),j*1.047,.24+rand()*.62,k(.62,1.11))
  }
  function addPine(x,z,s,deep=false) {
    const y=height(x,z)
    if(y<-.21)return
    const l=s*k(2.69,3.71), br=k(.65,.99)
    trunks.pole('#574334',x,y+l*.437,z,s*.083,l*.938,s*.083)
    if(!deep)shadow(x,z,s*1.51)
    if(deep){
      for(let k=0;k<4;k++) foliage.branch(2,x,y+.12,z,l*.695,l,k*PI/2+rand()*.31,.131,br)
      return
    }
    for(let j=0;j<5;j++){
      const w=s*(1.64-j*.217)
      for(let i=0;i<6;i++){
        const a=i*TAU/6+j*2.3
        foliage.branch(2,x,y+l*(.093+j*.168),z,w*.792,s*(1.55-.128*j),a,k(.31,.76)-j*.055,br*(.7+j*.105))
      }
    }
    for(let j=0;j<3;j++)foliage.branch(2,x,y+l*.741,z,s*.53,l*.283,2.1*j,.106,br*1.23)
  }
  function addOak(x,z,s,pink=false) {
    const y=height(x,z), bark=pick(['#57402f','#473624','#634734'])
    if(y<-.23)return
    shadow(x,z,s*1.78)
    trunks.pole(bark,x,y+.55*s,z,.115*s,1.37*s,.125*s,rand(),.03,.07)
    const type=pink?3:rand()>.49?1:0, light=k(.78,1.14)
    for(let j=0;j<8;j++){
      const a=j*2.4+x,h=j<5?k(1.41,1.83):k(1.95,2.31),r=s*(j<5?k(.62,1.04):k(.12,.52))
      const cx=x+sin(a)*r,cz=z+cos(a)*r,cy=y+h*s
      const ax=x+.54*(cx-x),ay=y+(.92+rand()*.37)*s,az=z+.42*(cz-z)
      trunks.beam(bark,x,y+s*.62,z,ax,ay,az,.069*s)
      trunks.beam(bark,ax,ay,az,cx,cy,cz,.038*s)
      const l=s*k(.95,1.38)
      for(let i=0;i<4;i++) {
        const b=a+i*PI*.5+rand()*.53
        foliage.branch(type,cx-.16*r*sin(b),cy-s*.38,cz-.16*r*cos(b),l,l*k(.85,1.17),b,k(.17,.88),light*k(.81,1.25))
        const u=b+.67
        foliage.branch(type,cx+.41*l*sin(b),cy-.16*l,cz+.41*l*cos(b),l*.766,l*.772,u,k(.11,.37),light*k(.84,1.3))
      }
    }
  }
  // Keep the same random draws and the same four draw calls. The workers
  // clear whole crowns, trunks and boulders when a terrace reaches their site.
  const batches=[trunks,crags,leaves,foliage],ranges=[]
  function trackObject(draw,isStone=false){
    return (...args)=>{
      const x=args[0],z=args[isStone?2:1],margin=Math.min(.95,(args[isStone?3:2]??.5)*.58)
      const start=batches.map(b=>b.i.length)
      draw(...args)
      for(const [i,b] of batches.entries()){
        if(b.i.length>start[i])ranges.push({i,x,z,margin,start:start[i],end:b.i.length})
      }
    }
  }
  const rock=trackObject(addRock,true),oak=trackObject(addOak),pine=trackObject(addPine),bush=trackObject(addBush)
  const trees=[
    [-6.5,-5.28,1.22,1],[3.87,-6.91,1.04,1],[-7.05,-9.79,1.5,0],[-5.29,-11.6,1.69,0],
    [8.9,-6.5,.84,0],[8.36,-2.4,.85,1],[10.12,-1.35,.73,0],[-6.77,4.54,.79,0],
    [-2.22,4.36,.61,0],[3.33,6.81,.69,0],[6.46,4.17,.87,0],
    [2.71,11,.89,1],[-6.03,12.67,1.01,0],[12.07,11.53,1.1,1],
    [-14.74,5.64,1,1],[-19.08,-2.8,1.14,0],[-14.18,-7.72,1.26,1],[17.66,-1.42,1.28,0],
    [18.96,6.76,1.39,1],[4.06,-11.12,1.21,0],[10.75,-6.86,.78,0],
  ]
  for(const [x,z,s,pink] of trees)oak(...map.warp(x,z),s*k(.93,1.07),!!pink)
  const reserved=Object.values(slots)
  const clear=(x,z,r)=>!reserved.some(p=>(p[0]-x)**2+(p[1]-z)**2<r*r)
  const glades=[[-26,-4],[26,-3],[29,2],[-29,1],[12,-21],[-6,-20]]
  for(let i=0;i<1210;i++){
    const x=k(-31.4,31.4),z=k(-27,16.7), rear=z<-12.65
    if(hypot(x-14.65,z+13.05)<2.45)continue // Keep the aerie ledge open.
    if(Object.values(map.outposts).some(([a,b])=>hypot(x-a,z-b)<6.42)||map.roadDist(x,z)<1.35||glades.some(([a,b])=>hypot(x-a,z-b)<4.65))continue
    if(!rear && abs(x)<19.5 && !(x<-12.8&&z<12.5))continue
    if(distance(x,z)<.5 || (!rear && (!clear(x,z,2.48)||hypot(x+17.25,z+6.15)<4.2)) || (!rear &&track(x,z)<1.13)) continue
    if((!rear&&rand()<.36)||(rear&&z<-18&&rand()<.31))continue
    if(rear||rand()<.7)pine(x,z,k(.78,1.97),rear||abs(x)>23)
    else oak(x,z,k(.74,1.42),rand()<.09)
  }
  for(let i=0;i<126;i++){
    const x=k(-27,27), z=k(-19.2,-12),y=height(x,z)
    if(hypot(x-14.65,z+13.05)<2.45)continue
    if(abs(x-riverX(z))>2.42&&map.roadDist(x,z)>2.42){
      rock(x,y-.59,z,k(.71,1.89),k(.75,1.86),k(.74,1.58))
      if(i%2===0)pine(x,z+.49,k(.82,1.62),true)
    }
  }
  for(let i=0;i<450;i++){
    let z=k(-12.2,17),x=riverX(z)+(rand()>.5?-1:1)*(rWidth(z)+k(-.68,.45))
    if(i>280){x=k(-23,23);z=map.shore(x)+k(-.52,.68)}
    const y=height(x,z),s=k(.085,.48)
    if(map.onBridge(x,z)||abs(x-riverX(z))<1.12)continue
    rock(x,max(-.79,y-.062),z,s,s*k(.42,1.28),s*k(.75,1.4))
    if(rand()<.2)bush(x,z-.02,.25+rand()*.45)
  }
  for(let i=0;i<45;i++){
    let a=i/45*TAU, x=-1.35+sin(a)*5.44, z=-7.95+cos(a)*3.97
    if(abs(x+1.3)<1.42&&z>-7)continue
    const h=height(x,z)
    rock(x,h-.47,z,k(.55,.88),k(.82,1.18),k(.53,.82))
    if(i%2===0)bush(x,z,.54)
  }
  for(let i=0;i<570;i++){
    let x=k(-23,22),z=k(-12.4,14.89)
    if(distance(x,z)<.68||track(x,z)<1.29||!clear(x,z,2.21)||(x>8.5&&x<16&&z>.4&&z<9.1))continue
    if(rand()<.69)bush(x,z,k(.24,.86))
    else rock(x,height(x,z)-.11,z,k(.21,.49))
  }
  for(let i=0;i<5200;i++){
    const x=k(-22.7,22.7),z=k(-12,15)
    const y=height(x,z)
    if(y<-.19||track(x,z)<.97||(x>8.66&&x<15.8&&z>.6&&z<9.1)||!clear(x,z,1.65)) continue
    let flower=rand()<.14, c=pick(flowerColors),s=k(.08,.18)
    for(let j=0;j<(flower?6:3);j++){
      const xx=x+k(-.26,.26), zz=z+k(-.22,.22),yy=height(xx,zz),l=s*k(.7,1.22)
      life.dot(pick(['#638333','#749938','#839b3d','#b1ab54','#808a32']),xx,yy+.044,zz,.021,l,.025,rand()*3,k(-.32,.32),k(-.58,.58))
      if(flower)life.dot(c,xx,yy+l+.03,zz,.042,.035,.042,rand(),rand(),rand())
    }
  }
  const meshes=batches.map(b=>b.mesh())
  parent.add(meshes[0],life.mesh(null,false),meshes[1],meshes[2],meshes[3])
  function clearSites(cleared){
    const changed=new Set()
    for(const range of ranges){
      const {i,x,z,margin,start,end}=range
      if(range.felled||!cleared(x,z,margin))continue
      const index=meshes[i].geometry.index
      index.array.fill(0,start,end)
      changed.add(index);range.felled=true
    }
    for(const index of changed)index.needsUpdate=true
  }
  return {canopy:meshes[3],clearSites}
}

function details(map,rand,parent){
  const b=new Batch(), {height,bx,bridgeZ:bz}=map
  const {floor}=Math, color=a=>a[floor(rand()*a.length)]
  const masonry=['#af997e','#bfa78e','#a88b73','#9a8367','#d5bf9e']
  const lampSpots=[]
  const bridgeGlass=oldBridge(b,map,lampSpots)
  function lamp(x,y,z) {
    b.cyl('#503b32',x,y+.66,z,.052,1.32,.052)
    b.cyl('#6d5040',x,y+.17,z,.11,.37,.11)
    b.cyl('#412f2c',x,y+1.17,z,.153,.094,.153)
    b.box('#ffb74b',x,y+1.334,z,.21,.29,.21,.44)
    b.shape(pineGeo,'#443b38',x,y+1.62,z,.221,.21,.221)
    b.dot('#fbce69',x,y+1.761,z,.047,.098,.047)
    lampSpots.push([x,y+1.35,z])
  }
  for(const [x,z] of [[3.88,4.2],[-1.95,1.65],[-3.12,-2.46],[8.93,1.34],[4.66,-5.82],map.warp(-1.89,7.34),[-3.36,9.76],[7.64,10.94],[-14.89,-1.1]])lamp(x,height(x,z),z)
  for(let i=0;i<12;i++){
    const z=-3.09-i*.188,y=height(-1.3,z)
    b.box(color(masonry),-1.3,y-.103,z,2.39,.316,.32)
    for(const d of [-1,1])b.box('#b7a287',-1.3+d*1.32,y-.036,z,.275,.42,.325)
  }
  // Three patchwork strips of grain and flowering vegetables.
  for(const [x,z,w,d,crop] of [[11.44,2.97,4.23,3.02,0],[10.56,7.41,3.16,2.38,1],[14.37,7.49,3.35,2.56,0]]){
    const y=height(x,z)
    b.box('#9d6234',x,y+.028,z,w,.09,d)
    for(let i=-w/2+.12;i<w/2;i+=.296){
      b.box('#b2763c',x+i,y+.091,z,.196,.102,d*.992)
    }
    for(const side of [1,-1]){
      for(let u=0;u<=4;u++){
        const xx=x+w*(u/4-.5),zz=z+d*.54*side
        b.box('#8d512c',xx,y+.29,zz,.101,.68,.103)
        b.box('#d29b5d',xx,y+.63,zz,.125,.078,.122)
      }
      for(const h of [.21,.48])b.box('#bd8142',x,y+h,z+d*.54*side,w,.082,.078)
    }
  }
  // A little quay and mooring ropes.
  for(let i=0;i<16;i++)b.box(color(['#8a5431','#a87340','#c68b4e','#b27a49']),-.78,-.045,14.2+i*.32,2.02,.184,.302,.012*rand())
  for(let i=0;i<=3;i++)for(const side of [1,-1]){
    const x=-.78+side*.99,z=14.79+i*1.38
    b.pole('#74482e',x,-.45,z,.136,1.62,.136)
    b.cyl('#dfb47a',x,.354,z,.137,.046,.137)
    b.cyl('#ddb574',x,.21,z,.13,.13,.13)
  }
  for(let i=0;i<4;i++){
    const x=-.13-(i%2)*.46,z=15.51+floor(i/2)*.54
    b.box('#986036',x,.28,z,.43,.46,.42)
    for(let a of [-1,1])b.box('#d09d5e',x,.28+a*.18,z,.47,.048,.462)
  }
  parent.add(b.mesh(),bridgeGlass)
  return lampSpots
}

export function makeValley(map){
  const parent=new T.Group(),rand=rng(map.seed+'valley'),paint=paintGround(map,rand)
  const {canopy,clearSites}=forest(map,paint,rand,parent),lamps=details(map,rand,parent)
  const ground=groundMesh(map,paint.canvas)
  parent.add(ground)
  const flow=waterways(map,rand,parent)
  const horizon=outside(map,canopy,parent,ground)
  return {parent,flow,lamps,ground,canopy,horizon,clearSites}
}
