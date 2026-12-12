import * as THREE from 'three'
import { pack, rng as makeRng } from './geometry.js'

// Miniatures use local +Z for the entrance. Exposed roof tiles and trim are
// geometry so the town stays legible from both street level and above.
const tau = Math.PI * 2
const vec = (x, y, z) => new THREE.Vector3(x, y, z)
const up = vec(0, 1, 0)
// Mineral pigments and oxidised metals. The first swatch of each row is
// the dark edge at a joint, the others are individual slate or clay tiles.
const timbers = ['#503a2a', '#604632', '#423328', '#58432f']
const plaster = ['#e5d8ba','#dcc8a9','#d0b795','#d9c6a6','#cab899']
const palettes = [
  ['#42271e','#95482f','#a35838','#9d5034','#ba6b46','#83402b'],
  ['#513123','#aa5530','#b5653e','#b65f36','#c57146','#985130'],
  ['#41271d','#974e36','#ac5838','#bf7650','#924d33','#af6243'],
  ['#20242a','#455160','#566777','#627282','#667a89','#3f4a5b'],
  ['#2a3031','#596263','#556574','#485565','#667683','#626d78'],
  ['#432d20','#863e27','#a75536','#b26546','#9c4c31','#804129'],
  ['#232327','#50515a','#62626b','#72727d','#585a65','#475059']
]
const stone = ['#837768','#a4907d','#c1af98','#ad9f89','#d2c1a8']
const sun = '#eca239', gold = '#bd8e44', cream = '#e5d3b3', iron = '#343735', walnut = '#422f23'
const stains=['#465029','#58602f','#65703a','#777d42','#8b8b4b']
const wood=['#624832','#6d4e38','#76563e','#856044','#533c29']
const pigment = new THREE.MeshLambertMaterial({vertexColors:true})
const glass = new THREE.MeshLambertMaterial({vertexColors:true,emissive:'#f07816',emissiveIntensity:.5})
// Single draw-ready surface for fine masonry, foliage, the individual edges
// of split timber, and the exposed faces of the hand-lapped roof shingles.
function brush(parent, finishMaterial=pigment) {
  const pos=[], rgb=[], colors=new Map()
  function point(c,p,k){
    let color=colors.get(c)
    if(!color){ color=new THREE.Color(c); colors.set(c,color) }
    pos.push(...p); rgb.push(color.r*k,color.g*k,color.b*k)
  }
  function tri(c,a,b,d,v0=1,v1=v0,v2=v0){point(c,a,v0);point(c,b,v1);point(c,d,v2)}
  function face(c,a,b,d,e,v0=1,v1=v0,v2=v0,v3=v0){
    tri(c,a,b,d,v0,v1,v2);tri(c,a,d,e,v0,v2,v3)
  }
  function finish(){
    if(!pos.length)return
    const geo=new THREE.BufferGeometry()
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
    geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3))
    geo.computeVertexNormals()
    mesh(parent,geo,finishMaterial)
  }
  return {tri,face,finish}
}
function masonry(g, x,y,z, length,height, courses, avg, rng, cols=stone) {
  const b=brush(g), rows=height/courses
  for(let r=0;r<courses;r++) {
    let start=x-length/2, i=0
    while(start<x+length/2-.015) {
      let size=avg*(.74+.55*rng())
      if(i===0&&r%2===1)size*=.49
      if(start+size>x+length/2-avg*.31)size=x+length/2-start
      const end=start+size, a=start+.004, h=y+r*rows+.005, u=h+rows-.01
      const zz=z+.006+rng()*.014, c=cols[Math.floor(rng()*cols.length)]
      b.face(c,[a,h,zz],[end-.003,h+.004*rng(),zz],[end-.005,u,zz],[a+.004*rng(),u-rng()*.005,zz],.77,.91,1.08,.82)
      b.face(c,[a,u,zz],[end-.005,u,zz],[end-.005,u+.006,z-.002],[a,u+.006,z-.002],1.06)
      b.face(c,[a,h,z],[a,h,zz],[a,u,zz],[a,u,z],.56)
      start=end; i++
    }
  }
  b.finish()
}
function halfTimber(g,x,y,z,w,h,c=walnut) {
  box(g,c,x,y,z,w,h,.066)
  const b=brush(g), vertical=h>w
  for(let i=0;i<3;i++){
    const q=(i-1)*.24
    const a=(u,v)=>[x+w*(vertical?q+v:u),y+h*(vertical?u:q+v),z+.0339]
    b.tri(i%2?'#907055':'#251e17',a(-.408+.021*i,0),a(.217+.047*i,.035),a(.124,-.046))
    b.tri(i%2?'#907055':'#251e17',a(.124,-.046),a(.217+.047*i,.035),a(-.408+.021*i,0))
  }
  b.finish()
}
const materials = new Map()
const primitive = new Map()
const unitBox = new THREE.BoxGeometry(1, 1, 1)
const peach = new THREE.DodecahedronGeometry(1, 0)
const octa = new THREE.OctahedronGeometry(1, 0)
function mat(color, lit = false) {
  if (color?.isMaterial) return color
  const key = color + (lit ? '*' : '')
  if (!materials.has(key)) materials.set(key, new THREE.MeshLambertMaterial({
    color, emissive: lit ? '#f07816' : 0, emissiveIntensity: lit ? .5 : 0
  }))
  return materials.get(key)
}
function group(parent, x = 0, y = 0, z = 0, turn = 0) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  g.rotation.y = turn
  if (parent) parent.add(g)
  return g
}
function mesh(g, geometry, color, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, mat(color))
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return m
}
function box(g, c, x,y,z, w,h,d) {
  const m = mesh(g, unitBox, c, x,y,z)
  m.scale.set(w,h,d)
  return m
}
function ball(g, c, x,y,z, w,h=w,d=w, low=false) {
  const m = mesh(g, low ? octa : peach, c, x,y,z)
  m.scale.set(w,h,d)
  return m
}
function cyl(g, c, x,y,z, top, bottom, height, n=10) {
  const k = 'c'+(top/bottom).toFixed(4)+':'+n
  if (!primitive.has(k)) primitive.set(k,new THREE.CylinderGeometry(top/bottom, 1, 1, n))
  const m = mesh(g, primitive.get(k), c, x,y,z)
  m.scale.set(bottom,height,bottom)
  return m
}
function beam(g, c, a, b, width=.08, depth=width) {
  const delta = vec(...b).sub(vec(...a))
  const p = vec(...a).lerp(vec(...b),.5)
  const m = box(g,c,p.x,p.y,p.z,width,delta.length(),depth)
  m.quaternion.setFromUnitVectors(up, delta.normalize())
  return m
}
function faces(g, c, positions) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3))
  geo.computeVertexNormals()
  return mesh(g,geo,c)
}
function quad(arr,a,b,c,d) { arr.push(...a,...b,...c,...a,...c,...d) }
function wedge(g, color, x,y,z, width,height,depth) {
  const p = [], a=width*.5,b=depth*.5
  const A=[x-a,y,z+b], B=[x+a,y,z+b], C=[x,y+height,z+b]
  const D=[x-a,y,z-b], E=[x+a,y,z-b], F=[x,y+height,z-b]
  p.push(...A,...B,...C,...D,...F,...E)
  quad(p,A,C,F,D); quad(p,C,B,E,F); quad(p,A,D,E,B)
  faces(g,color,p)
}
// A continuous bell-shaped under-roof covered with staggered tiles. Each
// shingle has its own raised lip, resulting in soft alternating row shadows.
function tiles(g, palette, length, span, rise, trim, rng, small=false) {
  const half=length/2, run=span/2
  const divisions=Math.max(4,Math.round(Math.hypot(run,rise)/(small?.182:.205)))
  const cols=Math.max(5,Math.round(length/(small?.164:.205)))
  const b=brush(g)
  const height=t=>rise*((1-t)-.16*t*(1-t))
  for(const sign of [-1,1]) {
    const put=(c,a,d,e,f,va=1,vd=va,ve=va,vf=va)=>sign>0
      ? b.face(c,a,d,e,f,va,vd,ve,vf)
      : b.face(c,f,e,d,a,vf,ve,vd,va)
    const coord=(x,t,h=0)=>[x,height(t)+h,sign*run*t]
    const mossZone=rng()*.92-.46
    for(let i=0;i<divisions;i++) {
      const t=i/divisions, u=(i+1)/divisions
      put('#302722',coord(-half,u,-.016),coord(half,u,-.016),coord(half,t,-.016),coord(-half,t,-.016))
      put('#35291f',coord(-half,t,-.081),coord(half,t,-.081),coord(half,u,-.081),coord(-half,u,-.081))
      for(const s of [-1,1]){
        beam(g,wood[1],coord(s*half,t,-.044),coord(s*half,u,-.044),small?.061:.083,small?.057:.069)
      }
      const width=length/cols, stagger=(i%2)*.5, short=cols+i%2
      let last=-half
      for(let j=0;j<short;j++) {
        const left=last+.003
        last=j===short-1?half:(j+1-stagger)*width-half+(rng()-.5)*width*.121
        const right=last-.003
        const end=u+(.018+rng()*.088)/divisions, lip=(small?.024:.032)+rng()*.012
        const l=coord(left+.002,end,lip),r=coord(right-.002,end+.003*(rng()-.5),lip+.004*(rng()-.5))
        const col=palette[1+Math.floor(rng()*(palette.length-1))]
        const shade=.85+rng()*.31
        put(col,l,r,coord(right,t-.002,.001),coord(left,t-.002,.001),shade,shade*.89,.48,.55)
        put(palette[0],coord(left+.002,end,lip-.022),coord(right-.002,end,lip-.023),r,l,.71,.73,1,.91)
        const moss=Math.abs((left/length)-mossZone)<.18 ? .156 : .021
        if(rng()<moss){
          const mx=left+(right-left)*(.24+rng()*.49), c=stains[Math.floor(rng()*stains.length)]
          for(let k=0;k<3;k++){
            const x=mx+(rng()-.5)*.061, dz=.01+rng()*.034, size=.008+rng()*.024
            put(c,coord(x-size,end-.005,lip+.004),coord(x+.022,end-.003,lip+.005),coord(x+size,end-dz,lip+.003),coord(x-.007,end-dz*.94,lip+.006),.67,1.1,.98,.7)
          }
        }
      }
    }
    box(g,'#362a21',0,-.069,run*sign,length+.064,small?.076:.099,small?.051:.087)
    box(g,wood[2],0,-.016,run*sign,length+.069,small?.024:.031,small?.059:.096)
    if(!small)for(let j=0;j<cols;j+=2) {
      const x=-half+(j+.521)*(length/cols)
      beam(g,'#533c2a',coord(x,.797,-.107),coord(x,1.016,-.107),.068,.074)
    }
  }
  b.finish()
  // Rounded half-barrel coping caps with individually aged lip bands.
  const count=Math.round(length/.285), rad=small?.042:.066
  for(let i=0;i<count;i++){
    const x=-half+(i+.5)*length/count
    cyl(g,palette[1+Math.floor(rng()*5)],x,rise+.026,0,rad*.904,rad*1.095,length/count+.028,9).rotation.z=Math.PI/2
    cyl(g,palette[0],x+length/count*.493,rise+.026,0,rad*1.12,rad*1.12,.012,9).rotation.z=Math.PI/2
  }
}
// Radial ashlar courses and stepped conical roofs have separate lower lips.
// The courses taper with the wall and break joint at a different point per row.
function courses(g,y0,y1,low,high,rows,rng,swatches,roof=false,bulge=0) {
  const b=brush(g), dh=(y1-y0)/rows
  const radius=t=>low+(high-low)*t+Math.sin(t*Math.PI)*bulge
  const at=(angle,r,y)=>[Math.sin(angle)*r,y,Math.cos(angle)*r]
  for(let j=0;j<rows;j++){
    const r0=radius(j/rows),r1=radius((j+1)/rows), y=y0+j*dh
    const n=Math.max(8,Math.round(tau*r0/(roof?.193:.296))), da=tau/n
    const shift=(j%2)*da*.467+rng()*.016
    const edge=roof?.025:.009
    for(let k=0;k<n;k++){
      const start=shift+k*da+.002,end=start+da-.005
      const a=r0+edge+rng()*.011, h=y+.006, u=y+dh-.002
      const c=swatches[(roof?1:0)+Math.floor(rng()*(swatches.length-(roof?1:0)))]
      const br=(roof?.76:.83)+rng()*.22
      b.face(c,at(start,a,h),at(end,a,h),at(end,r1+.006,u),at(start,r1+.006,u),br,br*1.09,roof?.53:br*1.03,roof?.4:br*.93)
      if(roof) b.face(swatches[0],at(start,a-.022,h-.012),at(end,a-.022,h-.012),at(end,a,h),at(start,a,h),.69,.61,.85,.79)
      else b.face(c,at(start,r0-.006,h),at(start,a,h),at(start,r1+.007,u),at(start,r1-.008,u),.52)
    }
  }
  b.finish()
}
function cap(g,y0,y1,low,high,rows,rng,palette,bulge=0) {
  const n=24
  for(let i=0;i<rows;i++){
    const r=t=>low+(high-low)*t+Math.sin(t*Math.PI)*bulge
    cyl(g,palette[0],0,y0+(i+.5)*(y1-y0)/rows,0,Math.max(.014,r((i+1)/rows)-.005),r(i/rows)-.006,(y1-y0)/rows+.005,n)
  }
  courses(g,y0,y1,low,high,rows,rng,palette,true,bulge)
}
function barrel(g,x,y,z,s=1) {
  const p=group(g,x,y,z)
  p.scale.setScalar(s*.895)
  const b=brush(p)
  for(let i=0;i<13;i++){
    const a=tau*i/13+.009, f=tau*(i+1)/13-.009
    const point=(u,r,v)=>[r*Math.sin(u),v,r*Math.cos(u)]
    const c=wood[i%5]
    b.face(c,point(a,.193,.013),point(f,.193,.013),point(f,.223,.291),point(a,.223,.291),.67,.61,1.11,1)
    b.face(c,point(a,.223,.291),point(f,.223,.291),point(f,.193,.567),point(a,.193,.567),1,.96,.86,.79)
  }
  b.finish()
  cyl(p,'#30231c',0,.29,0,.186,.186,.562,13)
  for(const [h,r] of [[.045,.204],[.171,.218],[.407,.219],[.53,.206]])cyl(p,iron,0,h,0,r,r,.025,13)
  cyl(p,'#775233',0,.555,0,.168,.168,.038,13)
  for(let i=-1;i<=1;i++)box(p,'#402c1e',i*.082,.575,0,.008,.007,.281)
}
function leafClump(g,x,y,z,size,amount,rng,bloom=0) {
  const b=brush(g)
  const leaves=['#23391d','#4b6028','#617c31','#53652c','#777c37','#334827']
  for(let i=0;i<amount;i++) {
    const a=rng()*tau, w=size*(.11+.13*rng()),h=size*(.53+rng()*.69)
    const dx=x+Math.sin(a)*size*.31,dz=z+Math.cos(a)*size*.32
    const u=dx+Math.sin(a)*h*.83, v=dz+Math.cos(a)*h*.83
    const d=y+h*(rng()*.92+.097)
    const f=[dx,y,dz],end=[u,d,v], m=[(dx+u)*.5,(d+y)*.5+w,(dz+v)*.5]
    const c=leaves[Math.floor(rng()*leaves.length)]
    const left=[m[0]+Math.cos(a)*w,m[1],m[2]-Math.sin(a)*w]
    const right=[m[0]-Math.cos(a)*w,m[1],m[2]+Math.sin(a)*w]
    b.face(c,f,left,end,right,.33,.76,1.39,1.05)
    b.face(c,right,end,left,f,.84,.91,.69,.33)
    if(bloom&&rng()<.42){
      const r=size*(.09+rng()*.081)
      b.tri(bloom,[u-r,d,v],[u+r,d+r*.7,v],[u+r*.12,d+r*1.89,v-r*.31],.77,1,1.24)
      b.tri(bloom,[u-r,d+r*.37,v-r*.918],[u+r*.223,d+r*1.22,v+.024],[u+r,d+r*.37,v-r*.918],.84,1.21,1)
    }
  }
  b.finish()
}
function flowerbox(g,x,y,z,span,rng) {
  box(g,'#493220',x,y,z,span,.111,.154)
  box(g,'#795737',x,y+.049,z+.006,span+.027,.027,.178)
  for (const s of [-1,1]) box(g,'#3c3026',x+s*span*.322,y-.061,z,.034,.076,.178)
  const color=['#c15547','#d6878b','#e5af47','#f2e2c2'][Math.floor(rng()*4)]
  for(let k=0;k<5;k++)leafClump(g,x+(k-2)*span*.19,y+.041,z,.078+rng()*.058,13,rng,color)
}
function windowAt(g,x,y,z,w,h,rng,{shutters,flowers,glow=true,trim=walnut}={}) {
  const frameW=w>.35?.046:.033
  box(g,'#352920',x,y,z+.021,w+.114,h+.111,.075)
  const cols=w>.51?4:w>.31?3:2,rows=h>.465?4:3
  const pane=brush(g,glow?glass:pigment)
  const hues=glow?['#ed9f44','#e28824','#db7a22','#ebac52','#d66b19']:['#33433f','#3c4948','#313936','#444a48','#332f28']
  for(let j=0;j<cols;j++)for(let i=0;i<rows;i++){
    const x0=x+w*(j/cols-.5),y0=y+h*(i/rows-.5),x1=x0+w/cols,y1=y0+h/rows
    const shade=.93+.264*Math.sin(j*5.36+i*1.33+x*11+y*7.98)
    const c=hues[Math.floor(Math.abs(Math.sin(j*2+i*7+y))*4.999)]
    pane.face(c,[x0,y0,z+.076],[x1,y0,z+.076],[x1,y1,z+.076],[x0,y1,z+.076],shade*.88,shade*1.14,shade*1.08,shade*.74)
    if((j+i)%4===0){
      const dx=w/cols,dy=h/rows
      pane.tri(glow?'#fdc869':'#788985',[x0+dx*.1,y0+dy*.73,z+.077],[x1-dx*.14,y1-dy*.12,z+.077],[x0+dx*.47,y1-dy*.12,z+.077],.67,1.35,1.13)
    }
  }
  pane.finish()
  // Louvred outer shutters, lead cames, reveal and a projecting stone sill.
  for(const sign of [-1,1]){
    box(g,trim,x+sign*(w*.5+frameW*.39),y,z+.078,frameW,h+frameW*2,.052)
    box(g,sign===1?'#4e3827':'#624a37',x,y+sign*(h*.5+frameW*.38),z+.075,w+.132,frameW,.069)
  }
  if(y>2||Math.abs(h-.382)<.001){
    // Alternating panes of leaded diamond glass clipped to the reveal.
    const diamonds=h>.5?4:3
    for(let k=1;k<diamonds*2;k++){
      const lo=Math.max(0,k/diamonds-1), hi=Math.min(1,k/diamonds)
      for(const side of [-1,1]){
        const end=t=>[x+side*(t-.5)*w,y+(k/diamonds-t-.5)*h,z+.091]
        beam(g,'#4e3a29',end(lo),end(hi),.012,.015)
      }
    }
    box(g,trim,x,y,z+.098,.027,h,.025)
  }else{
    for(let j=1;j<cols;j++)box(g,trim,x+w*(j/cols-.5),y,z+.089,j===cols/2?.022:.012,h,.027)
    for(let j=1;j<rows;j++)box(g,'#433325',x,y+h*(j/rows-.5),z+.094,w,j===rows/2?.022:.011,.023)
  }
  box(g,'#816146',x,y-h*.5-.061,z+.067,w+.152,.039,.154)
  if(shutters)for(const side of [-1,1]) {
    const a=x+side*(w*.5+.14)
    box(g,'#3b342a',a,y,z+.047,.149,h+.091,.044)
    for(let k=0;k<3;k++)box(g,shutters,a+(k-1)*.049,y,z+.073,.044,h+.076,.017)
    for(const n of [-1,1])box(g,trim,a,y+n*h*.321,z+.091,.161,.024,.028)
  }
  if(flowers)flowerbox(g,x,y-h*.5-.095,z+.15,w+.122,rng)
}
function arch(g,c,x,y,z,w,h,d) {
  const r=w*.5
  box(g,c,x,y+(h-r)/2,z,w,h-r,d)
  cyl(g,c,x,y+h-r,z,r,r,d,14).rotation.x=Math.PI/2
}
function door(g,x,z,style,w=.64,h=1.33,base=.106) {
  arch(g,'#35261d',x,base,z+.034,w+.158,h+.086,.109)
  arch(g,style,x,base,z+.099,w,h,.036)
  const r=w/2
  for(let i=1;i<7;i++){
    const dx=w*(i/7-.5), ph=h-r+Math.sqrt(r*r-dx*dx)
    box(g,'#34291f',x+dx,base+ph*.5,z+.125,.009,ph,.014)
    box(g,'#7f6445',x+dx-.009,base+ph*.5,z+.124,.004,ph,.013)
  }
  for(const k of [-1,1])halfTimber(g,x+k*(r+.045),base+(h-r)/2,z+.098,.074,h-r,wood[1])
  const b=brush(g)
  for(let j=0;j<11;j++){
    const a=j*Math.PI/11+.009,t=(j+1)*Math.PI/11-.009
    const pt=(angle,rad)=>[x+Math.cos(angle)*rad,base+h-r+Math.sin(angle)*rad,z+.136]
    b.face(wood[j%4],pt(a,r+.006),pt(a,r+.079),pt(t,r+.079),pt(t,r+.006),.79,1.1,.97,.68)
  }
  b.finish()
  for(const k of [0,1]){
    const y=base+.239+k*h*.39
    box(g,iron,x-w*.288,y,z+.147,w*.396,.035,.03)
    for (const v of [-.395,-.182])ball(g,'#9c865e',x+w*v,y,z+.164,.013,.012,.012,true)
  }
  ball(g,gold,x+w*.31,base+.511,z+.18,.042)
  cyl(g,walnut,x,base+h-.256,z+.146,.127,.127,.043,12).rotation.x=Math.PI/2
  cyl(g,mat(sun,true),x,base+h-.256,z+.174,.093,.093,.019,12).rotation.x=Math.PI/2
  for(const a of [-1,1])box(g,'#49321e',x,base+h-.256,z+.191,.015,.172,.015).rotation.z=a*.75
  box(g,stone[0],x,base*.39,z+.146,w+.352,base*.793,.478)
  for(let i=0;i<3;i++)box(g,stone[1+i],x+(i-1)*(w+.364)/3,base*.847,z+.147,(w+.342)/3,base*.35,.494)
}
function lamp(g,x,y,z) {
  box(g,iron,x,y+.192,z+.119,.026,.027,.302)
  box(g,mat('#ffae38',true),x,y,z+.237,.106,.169,.106)
  for(const a of [-1,1])for(const s of [-1,1])box(g,iron,x+a*.056,y,z+.237+s*.056,.011,.199,.011)
  cyl(g,iron,x,y+.122,z+.238,.022,.136,.084,4).rotation.y=.785
  cyl(g,iron,x,y-.113,z+.238,.106,.041,.054,4).rotation.y=.785
  ball(g,gold,x,y-.151,z+.238,.021)
}
function flue(g,x,y,z,h,rng,wide=.39) {
  const p=group(g,x,y,z)
  const w=wide*.896,d=w*.899
  box(p,'#65574c',0,h/2,0,w,h,d)
  const agedBrick=['#866650','#94725b','#785c47','#af927a','#bba189','#b4a08a']
  const chars=['#4e392d','#624739','#715038','#5b4739']
  for(let i=0;i<4;i++){
    const side=group(p,0,0,0,i*Math.PI/2)
    const len=i%2?d:w, off=(i%2?w:d)*.5
    masonry(side,0,.284,off,len,h-.432,Math.max(3,Math.round((h-.432)/.093)),.172,rng,agedBrick)
    masonry(side,0,h-.154,off+.008,len,.123,1,.213,rng,chars)
  }
  box(p,'#9b7355',0,h-.132,0,w+.08,.065,d+.079)
  box(p,'#513d32',0,h-.032,0,w+.122,.068,d+.119)
  box(p,'#191916',0,h+.004,0,w*.822,.012,d*.818)
  for(const s of [-1,1]){
    box(p,'#765843',0,h+.025,s*(d*.5+.016),w+.112,.053,.077)
    box(p,'#624935',s*(w*.5+.018),h+.025,0,.074,.053,d-.043)
  }
  // Glazed chimney pots keep the smoke clear of the slates.
  const paired=wide>.41, pots=paired?2:1
  const rise=.121+.113*Math.abs(Math.cos(h*13+x))
  for(let i=0;i<pots;i++){
    const mid=(i-(pots-1)*.5)*w*.47, r=w*(paired?.178:.261)
    cyl(p,'#79503e',mid,h+rise*.5,0,r*.823,r,rise,8)
    cyl(p,'#996347',mid,h+rise,0,r*1.09,r*1.09,.053,8)
    cyl(p,'#211d1b',mid,h+rise+.027,0,r*.743,r*.743,.004,8)
  }
  const point=new THREE.Object3D()
  point.position.set(0,h+rise+.033,0)
  point.userData.smoke=true
  p.add(point)
}
function dormer(g, x,y,z, scale, palette, trim, color,rng) {
  const p=group(g,x,y,z)
  p.scale.setScalar(scale)
  box(p,color,0,.295,-.384,.92,.59,.82)
  wedge(p,color,0,.59,-.384,.92,.545,.82)
  for(const s of [-1,1]) halfTimber(p,s*.442,.312,.034,.061,.632,trim)
  box(p,trim,0,.59,.043,.922,.069,.073)
  for(const s of [-1,1])beam(p,trim,[s*.432,.61,.046],[0,1.087,.046],.049,.065)
  windowAt(p,0,.304,.049,.419,.382,rng)
  const crest=palette===palettes[3]||palette===palettes[4]?'#bb9054':'#719081'
  for(const sign of [-1,1]){
    beam(p,trim,[sign*.583,.596,.234],[0,1.177,.234],.077,.079)
    beam(p,crest,[sign*.533,.583,.281],[0,1.13,.281],.029,.035)
    box(p,trim,sign*.532,.555,.233,.047,.169,.051)
    ball(p,gold,sign*.532,.477,.233,.042,.066,.042,true)
  }
  cyl(p,trim,0,.796,.088,.122,.122,.099,8).rotation.x=Math.PI/2
  cyl(p,crest,0,.796,.143,.089,.089,.017,8).rotation.x=Math.PI/2
  box(p,cream,0,.796,.158,.08,.08,.017).rotation.z=Math.PI/4
  ball(p,gold,0,1.188,.251,.066,.099,.063,true)
  tiles(group(p,0,.573,-.336,Math.PI/2),palette,1.23,1.24,.665,trim,rng,true)
}
// Cut the plaster to the actual underside of the overhanging eaves. This
// closes the little triangular gaps visible from a low side-on camera.
function closeGables(g,w,d,h,rise,color,trim,over=.59,curve=.16){
  const run=(d+over)*.5
  for(const k of [-1,1]){
    const side=group(g,k*w*.5,0,0,k*Math.PI/2), b=brush(side)
    const top=x=>{
      const t=Math.abs(x)/run
      return h+rise*((1-t)-curve*t*(1-t))+.002
    }
    for(let j=-6;j<6;j++){
      const a=j*d/12, e=(j+1)*d/12
      b.face(color,[a,h-.011,.001],[e,h-.011,.001],[e,top(e),.001],[a,top(a),.001],.91,.87,.53,.61)
      beam(side,trim,[a,top(a)-.041,.028],[e,top(e)-.041,.028],.065,.067)
    }
    b.finish()
  }
}
// Two tones of stone at ground level and a lattice of timber frame a plaster
// shell. The gable ends also carry their own trusswork and attic window.
function houseShell(g,w,d,h,rise,trim,color,palette,rng,second=false, bareEnd=false) {
  const front=d/2, side=w/2
  box(g,'#655646',0,.164,0,w+.058,.329,d+.058)
  box(g,color,0,(h+.23)/2,0,w,h-.23,d)
  for(let i=0;i<4;i++){
    const p=group(g,0,0,0,i*Math.PI/2), z=i%2?side:front, width=i%2?d:w
    masonry(p,0,.015,z+.029,width+.071,.308,2,.288,rng)
    halfTimber(p,0,h-.069,z+.018,width+.059,.096,trim)
    halfTimber(p,0,.35,z+.022,width+.057,.083,trim)
    if(second)halfTimber(p,0,1.732,z+.03,width+.091,.133,trim)
    // Wide rafters darken the plaster at the eaves. The sunward end of
    // each gable has raking braces and the back carries a pair of casements.
    if(i%2===0){
      const b=brush(p)
      b.face(color,[-width/2,h-.357,z+.002],[width/2,h-.357,z+.002],[width/2,h-.034,z+.002],[-width/2,h-.034,z+.002],1,1,.39,.39)
      b.face(color,[-width/2,.367,z+.003],[width/2,.367,z+.003],[width/2,.651,z+.003],[-width/2,.651,z+.003],.58,.54,1,1)
      b.finish()
      if(i===2 || bareEnd){
        for(let side of [-1,1]){
          halfTimber(p,side*width*.394,h/2+.117,z+.012,.063,h-.276,trim)
          windowAt(p,side*width*.224,1.007,z,.364,.473,rng,{glow:side===-1})
          if(second)windowAt(p,side*width*.244,2.29,z,.405,.502,rng,{glow:side===1})
          beam(p,trim,[side*(.5*width-.03),.382,z+.028],[side*width*.315,h-.06,z+.028],.062,.058)
        }
      }
    }
  }
  for(const k of [-1,1])for(const sideSign of [-1,1]){
    const x=k*(side-.012),z=sideSign*(front-.009)
    box(g,trim,x,h/2,z,.094,h,.094)
    for(const u of [.31,h-.17])box(g,'#5f4735',x,u,z,.115,.057,.111)
  }
  const end=group(g,0,0,0,Math.PI/2)
  wedge(end,color,0,h-.01,0,d,rise,w-.02)
  closeGables(g,w,d,h,rise,color,trim)
  for (const k of [-1,1]) {
    const p=group(end,0,0,k*side,k===1?0:Math.PI)
    halfTimber(p,0,h-.055,.021,d,.085,trim)
    halfTimber(p,0,h+rise*.393,.022,.085,rise*.837,trim)
    for (const s of [-1,1]){
      beam(p,trim,[s*(front-.04),h,0],[s*.04,h+rise*.5,.029],.064,.075)
      beam(p,trim,[s*(front-.04),.37,0],[s*(front-.536),.97,.019],.067,.087)
    }
    for(const s of [-1,1]){
      const x=s*front*.56
      halfTimber(p,x,h+rise*.146,.021,.053,rise*.301,trim)
      if(!bareEnd || k===1)beam(p,trim,[s*(front-.046),h-.138,.025],[s*(front-.51),h-.593,.025],.055,.078)
    }
    if(!bareEnd || k===1)windowAt(p,0,.97,0,.475,.52,rng,{glow:k===1})
    if(second)windowAt(p,0,2.364,0,.602,.648,rng,{shutters:palette[2]})
  }
  tiles(group(g,0,h+.046,0),palette,w+.567,d+.59,rise,trim,rng)
}
function climbingRoses(g,x,z,height,rng) {
  const side=x>0?1:-1
  let last=[x,.038,z+.089]
  for(let i=0;i<19;i++){
    const y=.083+i/19*height, a=x+Math.sin(y*6)*.067*side
    const pt=[a,y,z+.106]
    beam(g,'#5c4930',last,pt,.011,.012)
    last=pt
    leafClump(g,a+(rng()-.5)*.142,y,z+.101,.078+rng()*.046,9,rng,i%4?'#bf7779':'#d6adb1')
  }
}
function gableCottage(g,w,d,h,r,trim,color,palette,shutters,rng,a) {
  const z=d*.5, shell=group(g,0,0,0,Math.PI/2)
  houseShell(shell,d,w,h,r+.19,trim,color,palette,rng,false,true)
  door(g,-a*.48,z,shutters)
  windowAt(g,a*.493,1.022,z,.513,.591,rng,{flowers:true})
  windowAt(g,0,h+.406,z+.109,.551,.578,rng,{shutters,flowers:true})
  box(g,trim,0,h-.008,z+.086,w+.07,.116,.13)
  lamp(g,-a*1.008,1.246,z)
  const cover=group(g,-a*.487,1.57,z+.305)
  box(cover,trim,0,-.04,0,1.203,.083,.683).rotation.x=.245
  const shingles=brush(cover)
  for(let j=0;j<4;j++)for(let k=0;k<7;k++){
    const x0=(k-3.5)*.171,z0=-.363+j*.18,x1=x0+.166,z1=z0+.184
    const c=palette[1+Math.floor(rng()*5)]
    shingles.face(c,[x0,.054-z1*.25,z1],[x1,.054-z1*.25,z1],[x1,.032-z0*.25,z0],[x0,.032-z0*.25,z0],1.1,.921,.56,.61)
  }
  shingles.finish()
  for(const dx of [-.485,.485]){
    box(cover,trim,dx,-.776,.244,.075,1.38,.075)
    beam(cover,trim,[dx,-.41,.244],[dx,-.099,-.138],.057)
  }
  const dorm=group(g,0,0,-.21,-a*Math.PI/2)
  dormer(dorm,0,h+.205,w*.47,.862,palette,trim,color,rng)
  flue(g,a*.574,h+.174,-.37,r+.286,rng)
  barrel(g,a*1.186,0,z+.162,.81)
  climbingRoses(g,a*(w*.5-.085),z,h-.033,rng)
}
const mossSlate=['#233432','#344b44','#45635b','#4f675c','#566d61','#40564f']
const verdigris=['#233c38','#426f62','#548476','#3f756a','#6c9585','#517264']
const russet=['#4b2d20','#873c26','#a4462d','#96442a','#ad5837','#763821']
const heather=['#312c32','#514755','#645967','#756571','#57495b','#675565']
const straw=['#604227','#946432','#ab7b41','#c4944d','#aa8243','#b0874a']
const paleClay=['#513524','#ad6640','#bd7543','#c78653','#bb7242','#a7603d']
const cottageStyles=[
  [2.75,2.16,1.82,1.398,palettes[3]], [2.58,2.33,1.78,1.52,palettes[1]],
  [3.115,1.808,1.544,1.197,straw], [2.416,1.968,1.744,1.245,palettes[4]],
  [2.31,1.881,1.522,1.154,russet], [2.877,1.768,1.801,1.221,palettes[5]],
  [1.92,2.18,2.44,1.296,mossSlate], [2.611,2.611,1.633,1.694,straw],
  [2.434,2.179,2.135,1.469,palettes[2]], [2.641,2.098,1.711,1.266,heather],
  [2.971,2.033,1.886,1.255,palettes[0]], [2.748,2.157,1.744,1.156,mossSlate],
  [2.474,2.027,1.552,1.013,paleClay], [2.141,1.923,1.643,.984,palettes[3]],
  [2.634,2.343,1.223,2.485,palettes[4]]
]
// Choosing the structural family from the lot prevents duplicate homes even
// in a fully expanded town. Timber grades, pitches, finish and details still
// come from the town-specific seed and remain stable through upgrades.
function profileIndex(seed,rng){
  const id=String(seed).match(/(?:^|-)(cottages|home[0-4]|cottage-[1-9])$/)?.[1]
  if(id==='cottages')return 0
  if(id?.startsWith('home'))return 1+Number(id.slice(4))
  if(id)return 5+Number(id.slice(8))
  return Math.floor(rng()*cottageStyles.length)
}
function cottage(g,rng,level,seed,era) {
  const index=profileIndex(seed,rng), style=cottageStyles[index]
  const perturb=(value,span)=>value+(rng()-.5)*span
  const w=perturb(style[0],.179),d=perturb(style[1],.139),h=perturb(style[2],.096)+(level>1?.128:0),r=perturb(style[3],.151)
  const color=plaster[Math.floor(rng()*plaster.length)],trim=timbers[Math.floor(rng()*4)]
  const palette=style[4], z=d*.5
  const shutters=['#345650','#384950','#6f4130','#425548','#6e5838'][Math.floor(rng()*5)]
  const a=rng()>.5?-1:1
  const entrance=[-a*.53,-a*.48,-.235,-a*.53,-.36,-.606,-.39,0,0,-.694,0,-.46,-.801,-.794,0][index]
  if(era===0&&index<6){
    croft(g,rng,index,w,d,h,r,color,trim,palette,shutters,entrance)
    return
  }
  if(era===1&&index>=6){
    // Newly founded trades arrive with their tools. Their first addition
    // is a small ventilated work loft or an upper loading hatch.
    const craft=makeRng(seed+'-apprentice')
    if(index===7||index===11)littleTower(group(g,w*.424,0,-d*.319),craft,2.584,.433,trim,color,paleClay,false)
    else if(index===6||index===8||index===10||index===14){
      const side=group(g,index===6?-.39:index===10?w*.244:0,0,0,Math.PI/2)
      dormer(side,.173,h+.154,index===10?w*.256:index===6?w*.477:w*.5,.849,palette,trim,color,craft)
    }else roofLantern(g,index===12?-.241:index===13?-.337:0,h+r-.044,index===13?.18:0,trim,.844)
  }
  if(era>=2){
    const finish=makeRng(seed+'-guild')
    if([0,1,2,5,9,11].includes(index)){
      merchantHouse(g,finish,index,w,d,r,color,trim,palette,shutters,entrance,era)
      return
    }
    if(index===7){
      roundLoft(g,finish,w,h,shutters,era)
      return
    }
    // The original kiln, hoist, weaving shed and distinctive shop fronts
    // stay in business. On narrow plots the extension grows up at the rear.
    rearWing(g,finish,index,w,d,h,r,color,trim,palette,shutters,era,a)
  }
  if(index!==0&&index!==1&&index!==3){
    artisanCottage(g,rng,index,w,d,h,r,palette,color,trim,shutters)
    return
  }
  const variation=index===0?2:index
  if(variation<2) {
    gableCottage(g,w,d,h,r,trim,color,palette,shutters,rng,a)
    return
  }
  houseShell(g,w,d,h,r,trim,color,palette,rng)
  door(g,-a*.53,z,shutters)
  halfTimber(g,-a*.051,h*.514+.086,z+.023,.059,h-.267,trim)
  windowAt(g,a*.57,1.01,z,.543,.59,rng,{shutters,flowers:true})
  lamp(g,-a*1.079,1.23,z)
  for (const s of [-1,1]) beam(g,trim,[s*(w/2-.039),h-.51,z+.033],[s*(w/2-.415),h-.07,z+.033],.092,.112)
  if(variation===2){
    for(const dx of [-.616,.616])dormer(g,dx,h+.314,z+.043,.776,palette,trim,color,rng)
    climbingRoses(g,-a*(w*.5-.067),z,h-.277,rng)
  } else {
    dormer(g,-a*.459,h+.216,z+.103,.95+rng()*.19,palette,trim,color,rng)
  }
  if(variation===3) {
    const turret=group(g,a*(w*.5-.061),0,z-.009)
    cyl(turret,stone[1],0,.191,0,.555,.584,.382,8)
    cyl(turret,color,0,1.478,0,.49,.49,2.585,8)
    for(const y of [.384,1.541,2.748])cyl(turret,trim,0,y,0,.519,.533,.114,8)
    for (let i=-2;i<=1;i++){
      const front=group(turret,0,0,0,(i+.5)*Math.PI/4)
      windowAt(front,0,2.242,.436,.165,.367,rng)
    }
    cap(turret,2.732,3.781,.637,.033,7,rng,verdigris,-.051)
    courses(turret,.023,.392,.571,.556,3,rng,stone)
    for(let i=-1;i<=1;i++){
      const front=group(turret,0,0,0,(i+.5)*Math.PI/4)
      windowAt(front,0,.924,.438,.158,.39,rng,{glow:i===0})
    }
    ball(turret,gold,0,3.819,0,.068,.144,.068)
    const table=group(g,a*(w*.5-.099),0,z+.572)
    shelves(table,.682,.337)
    for(let i=0;i<3;i++)pot(table,(i-1)*.202,.59,0,.084,[mossSlate[3],wood[3],'#5d3932'][i],rng)
    barrel(g,-a*(w/2+.009),0,z+.115,.83)
    flue(g,-a*(w*.309),h+.37,-.588,r-.024,rng)
  } else {
    flue(g,a*(w*.328),h+.37,-.278,r+.042,rng)
    barrel(g,a*(w/2+.009),0,z+.115,.83)
    if(variation===4)climbingRoses(g,a*(w*.5-.066),z,h-.143,rng)
  }
  if(level>1) {
    const p=group(g,w*.5+.27,0,.1)
    box(p,color,0,.642,0,.65,1.284,1.5)
    box(p,palette[3],0,1.428,0,.992,.168,1.74).rotation.z=-.32
    windowAt(p,0,.79,.75,.311,.466,rng,{flowers:true})
  }
}
function stripedCanopy(g,width,depth,color,n=7) {
  const b=brush(g), w=width/n
  for(let k=0;k<n;k++){
    const x=-width/2+w*k, c=k%2===1?cream:color
    const fall=u=>.006*Math.sin(18*u)-.042*Math.sin(u*Math.PI)
    const at=(u,v)=>[x+v*w,depth*(.142-.281*u)+fall(u)+Math.cos(v*tau)*.004,depth*(u-.5)]
    for(let j=0;j<5;j++){
      const a=j/5, d=(j+1)/5, shade=.9+.12*Math.cos(j*.9)
      b.face(c,at(d,0),at(d,1),at(a,1),at(a,0),shade,shade*.95,1,1)
      b.face(c,at(a,0),at(a,1),at(d,1),at(d,0),.65)
    }
    const rim=(u)=>[x+w*u,-depth*.142-.141-.014*Math.sin(u*Math.PI),.5*depth-.009]
    b.face(c,rim(0),rim(1),at(1,1),at(1,0),.73,.89,.76,.72)
    b.face(c,at(1,0),at(1,1),rim(1),rim(0),.61)
  }
  b.finish()
}
function pennant(g,x,y,z,c) {
  cyl(g,walnut,x,y+.369,z,.021,.024,.747,6)
  ball(g,gold,x,y+.779,z,.073)
  const pts=[]
  const a=[x,y+.711,z],b=[x+.385,y+.66,z+.066],f=[x+.72,y+.773,z-.031]
  const j=[x,y+.398,z],k=[x+.385,y+.341,z+.066]
  quad(pts,j,k,b,a);quad(pts,a,b,k,j)
  pts.push(...k,...f,...b,...b,...f,...k)
  faces(g,c,pts)
}
// A vented dovecote for the cottages, glazed beacon for the coaching inn.
function roofLantern(g,x,y,z,trim,scale,lit=false){
  const p=group(g,x,y,z)
  p.scale.setScalar(scale)
  cyl(p,trim,0,-.086,0,.366,.383,.651,8)
  cyl(p,'#956637',0,.201,0,.397,.414,.105,8)
  cyl(p,cream,0,.473,0,.344,.357,.505,8)
  for(let i=0;i<8;i++){
    const side=group(p,0,0,0,(i+.5)*tau/8)
    box(side,trim,.137,.478,.317,.048,.509,.047)
    if(lit){
      box(side,walnut,0,.469,.326,.211,.366,.023)
      box(side,'#f49932',0,.47,.343,.172,.329,.014).material=mat('#f49932',true)
      for(const s of [-1,1])beam(side,trim,[s*.084,.31,.351],[-s*.084,.628,.351],.017)
    }else{
      cyl(side,walnut,0,.535,.326,.082,.082,.057,9).rotation.x=Math.PI/2
      box(side,walnut,0,.451,.329,.157,.169,.032)
      box(side,wood[2],0,.365,.371,.214,.037,.181)
    }
  }
  cyl(p,trim,0,.735,0,.461,.381,.116,8)
  const finishes=lit?['#457166','#408477','#31635f']:['#b3693f','#92402a','#af5230']
  const width=i=>.034+.466*(1-i/6)**1.36
  for(let i=0;i<6;i++)cyl(p,finishes[i%3],0,.831+i*.116,0,width(i+1),width(i)+.019,.129,8)
  for(let i=0;i<8;i++){
    const a=group(p,0,0,0,tau*i/8)
    for(let j=0;j<6;j++)beam(a,lit?gold:'#663e2f',[0,.776+j*.116,width(j)+.023],[0,.892+j*.116,width(j+1)+.023],.019)
  }
  cyl(p,gold,0,1.541,0,.014,.056,.391,8)
  ball(p,gold,0,1.53,0,.085,.101,.085)
  if(lit){
    const arrow=group(p,0,1.697,0,.405)
    box(arrow,gold,0,0,0,.557,.024,.025)
    for(const s of [-1,1]){
      beam(arrow,gold,[.278,0,0],[.154,s*.059,0],.028)
      beam(arrow,gold,[-.125,0,0],[-.281,s*.077,0],.046)
    }
  }
}
function inn(g,rng,level,seed,era) {
  const trim=timbers[Math.floor(rng()*4)],color=plaster[Math.floor(rng()*5)]
  const palette=palettes[[0,1,2,2,5,4][Math.floor(rng()*6)]]
  const awningColor=['#923629','#396053','#8b3828','#986032'][Math.floor(rng()*4)]
  const twin=rng()>.27
  const w=3.811+rng()*.181,d=2.526+rng()*.147,h=(era===0?1.937:2.952)+rng()*.124, z=d*.5
  const rise=1.425+rng()*.143
  if(era===0){
    workshop(g,w,d,h,color,trim,rng)
    reedGable(g,rng,w,d,h,rise,color,trim)
  }else{
    houseShell(g,w,d,h,rise,trim,color,palette,rng,true)
    roofLantern(g,-.149,h+rise,-.033,trim,1.04,true)
  }
  for (const side of [-1,1]) {
    if(era)for (const dx of [-1.501,-.658,.658,1.501])
      box(g,trim,dx,2.313,z*side,.1,1.177,.126)
    for (const dx of [-1.53,-.648,.648,1.53])
      beam(g,trim,[dx,1.403,z*side],[dx,1.766,(z+.167)*side],.139,.116)
    if(era&&side===1)for(const dx of [-.965,0,1.078]) {
      windowAt(g,dx,2.341,z,.493,.61,rng,{flowers:dx!==0})
    }
    windowAt(g,side*1.146,.949,z,.593,.596,rng,{shutters:'#4d5946'})
  }
  door(g,0,z,'#494536',.816,1.414)
  lamp(g,-.609,1.07,z+.03)
  const awning=group(g,0,1.696,z+.392)
  stripedCanopy(awning,1.557,.841,awningColor,7)
  for (const a of [-1,1]) {
    box(g,trim,a*.706,.743,z+.713,.071,1.486,.077)
    beam(g,trim,[a*.705,1.232,z+.71],[a*.705,1.63,z+.231],.071,.073)
    dormer(g,a*(twin?.885:1.186),h+.216,z+.094,twin?1.026:.819,palette,trim,color,rng)
    if(era)for (const side of [-1,1])beam(g,trim,[a*1.798,1.772,side*(z+.021)],[a*1.512,2.077,side*(z+.021)],.055,.072)
  }
  if(!twin)dormer(g,0,h+.187,z+.126,1.135,palette,trim,color,rng)
  flue(g,1.428,h+.27,-.316,1.516+rng()*.254,rng,.419)
  climbingRoses(g,1.744,z+.03,1.379,rng)
  if(era===0)woodpile(group(g,-1.749,0,z+.227),rng,6)
  else innBay(g,rng,color,trim,palette,era)
  const sign = group(g,1.832,1.622,z+.64,.391)
  hareSign(sign)
  barrel(g,1.539,0,z+.19)
  barrel(g,1.083,0,z+.221,.813)
  if(level>1)barrel(g,-1.693,0,z+.387)
}
function innBay(g,rng,color,trim,palette,era){
  const bay=group(g,-1.964,0,1.009)
  cyl(bay,stone[0],0,.235,0,.657,.715,.47,8)
  cyl(bay,color,0,1.696,0,.635,.621,2.541,8)
  for(const v of [.375,1.768,2.915])cyl(bay,trim,0,v,0,.705,.693,.158,8)
  for(let j=-3;j<=1;j++){
    const a=j*tau/8
    box(bay,trim,Math.sin(a)*.607,1.68,Math.cos(a)*.607,.095,2.56,.096).rotation.y=a
    const side=group(bay,0,0,0,a+Math.PI/8)
    windowAt(side,0,2.383,.572,.238,.493,rng)
    if(j%2!==0)windowAt(side,0,1.019,.569,.181,.44,rng)
  }
  courses(bay,.008,.444,.69,.658,3,rng,stone)
  const y=era===3?4.043:2.958
  if(era===3){
    cyl(bay,color,0,3.484,0,.708,.666,1.103,8)
    for(const h of [2.973,3.168,4.037])cyl(bay,trim,0,h,0,.786,.748,.114,8)
    for(let j=0;j<8;j++)windowAt(group(bay,0,0,0,(j+.5)*tau/8),0,3.579,.653,.274,.419,rng)
  }
  cap(bay,y,y+1.509,.891,.037,10,rng,rng()>.57?palettes[3]:palette,-.097)
  pennant(bay,0,y+1.472,0,'#91432d')
}
function hareSign(sign){
  box(sign,walnut,0,.288,-.254,.103,.114,.93)
  box(sign,walnut,0,-.22,0,.637,.574,.1)
  box(sign,'#552d22',0,-.228,.056,.536,.46,.051)
  for(const x of [-.171,.171])box(sign,iron,x,.156,0,.042,.199,.046)
  // A little gilded hare on the sign echoes the inn's name.
  ball(sign,gold,-.035,-.301,.109,.156,.107,.042)
  ball(sign,gold,.084,-.216,.112,.084,.079,.048)
  ball(sign,gold,.036,-.124,.11,.036,.107,.026).rotation.z=.421
  ball(sign,gold,.121,-.112,.112,.038,.108,.028).rotation.z=-.079
  ball(sign,cream,-.193,-.279,.107,.046)
  ball(sign,walnut,.109,-.211,.157,.016)
}
function smithy(g,rng) {
  const palette=palettes[[3,3,4,6,2][Math.floor(rng()*5)]],trim=timbers[Math.floor(rng()*4)]
  const p=group(g,-.723,0,0)
  houseShell(p,2.025,2.17,1.962,1.216+rng()*.187,trim,plaster[Math.floor(rng()*5)],palette,rng)
  door(p,-.33,1.08,'#644632')
  windowAt(p,.533,.91,1.093,.343,.529,rng)
  dormer(p,-.24,2.036,1.149,.87,palette,trim,'#c5b29b',rng)
  const shed=group(g,1.096,0,0)
  box(shed,stone[0],0,.088,0,1.692,.176,2.267)
  for(const z of [-.973,.979]) {
    box(shed,trim,.75,.876,z,.143,1.755,.144)
    beam(shed,trim,[.75,1.183,z],[.352,1.652,z],.114,.111)
    beam(shed,trim,[.866,1.694,z],[-.858,2.251,z],.141,.146)
  }
  for(let i=0;i<6;i++){
    const x=.781-i*.3
    box(shed,palette[1+(i%3)],x,1.765+.098*i,0,.37,.093,2.531).rotation.z=-.242
  }
  const yt=.295
  box(shed,'#705d52',0,.694,-.472,1.16,1.32,.796)
  for(const k of [-1,1]){
    const side=group(shed,k*.58,0,-.472,k*Math.PI/2)
    masonry(side,0,.171,0,.791,1.179,8,.271,rng,stone.slice(0,3))
  }
  masonry(group(shed,0,0,-.874,Math.PI),0,.171,0,1.166,1.18,8,.304,rng,stone.slice(0,3))
  flue(shed,0,1.284,-.496,2.207+rng()*.517,rng,.543+rng()*.15)
  const sheet=brush(shed)
  for(let i=0;i<8;i++){
    const px=.913-i*.223, py=1.797+i*.073
    for(let j=0;j<12;j++){
      const a=-1.239+j*.208, b=a+.201
      sheet.face(palette[1+Math.floor(rng()*5)],[px,py,b],[px,py,a],[px-.226,py+.069,a],[px-.226,py+.069,b],1.05,.89,.59,.57)
    }
  }
  sheet.finish()
  for(const x of [-.481,.481])for(let k=0;k<5;k++)
    box(shed,stone[(k+1)%3],x,yt+k*.202,-.025,.207,.193,.206)
  arch(shed,'#352525',0,.27,.001,.842,.878,.143)
  box(shed,'#783c31',0,.31,.118,1.23,.225,.534)
  const coals=brush(shed,glass)
  for(let j=0;j<35;j++){
    const x=(rng()-.5)*.793,z=.035+rng()*.233,y=.408+rng()*.084
    const c=j%2?'#f9a430':'#bb2d05',h=.042+rng()*.214
    coals.tri(c,[x-.061,y,z],[x+.064,y,z],[x+.03,y+h,z-.057],1.49,1.04,.43)
    coals.tri(c,[x+.075,y,z],[x-.041,y,z],[x+.03,y+h,z-.057],.89,.81,.43)
  }
  coals.finish()
  const block=group(shed,.026,.12,1.26)
  cyl(block,'#845132',0,.197,0,.276,.307,.409,8)
  box(block,iron,0,.451,0,.417,.106,.289)
  box(block,iron,0,.563,0,.214,.182,.19)
  box(block,'#4a5360',0,.69,0,.48,.118,.251)
  cyl(block,'#77808a',.352,.693,0,.015,.125,.298,7).rotation.z=-Math.PI/2
  barrel(g,-1.561,0,1.278,.817)
  lamp(p,-.883,1.33,1.107)
}
function farm(g,rng) {
  const trim=timbers[Math.floor(rng()*4)], palette=palettes[[1,1,2,3,5][Math.floor(rng()*5)]]
  const w=2.662+rng()*.117, d=2.146+rng()*.146, h=1.907+rng()*.11, z=d*.5
  const p=group(g,0,0,0,Math.PI/2)
  houseShell(p,d,w,h,1.409+rng()*.169,trim,wood[1+Math.floor(rng()*3)],palette,rng)
  for(let i=0;i<13;i++) {
    const x=(i-6)*.205
    halfTimber(g,x,.991,z+.106,.193,1.693,wood[1+Math.floor(rng()*3)])
  }
  for(const side of [-1,1]) {
    const siding=group(g,side*(w*.5+.056),0,0,side*Math.PI/2)
    for(let j=-5;j<=5;j++)halfTimber(siding,j*d/11,1.087,.006,d/11-.009,1.449,wood[Math.floor(rng()*5)])
    halfTimber(siding,0,.358,.029,d+.061,.073,trim)
    for(let k of [-1,1])beam(siding,trim,[k*(d*.5-.076),.412,.052],[k*.074,1.777,.052],.069,.061)
  }
  halfTimber(g,0,1.818,z+.13,w+.13,.093,'#957358')
  for (const s of [-1,1]) {
    halfTimber(g,s*1.303,.961,z+.169,.109,1.774,'#85664d')
    box(g,walnut,s*.329,.786,z+.189,.725,1.541,.127)
    for(let k=0;k<6;k++)halfTimber(g,s*(.078+k*.098),.779,z+.264,.092,1.349,wood[Math.floor(rng()*4)])
    for(const y of [.213,1.321])box(g,iron,s*.486,y,z+.321,.229,.028,.029)
    beam(g,'#ae855b',[s*.065,.135,z+.321],[s*.591,1.421,z+.321],.069,.056)
    beam(g,'#ae855b',[s*.591,.135,z+.321],[s*.065,1.421,z+.321],.069,.055)
    beam(g,'#664831',[s*1.257,1.962,z+.063],[0,3.216,z+.063],.083,.081)
  }
  windowAt(g,0,2.366,z+.104,.575,.563,rng,{glow:false})
  const bales=rng()>.33?3:2
  for(let j=0;j<bales;j++) {
    const b=group(g,1.192+.1*(j%2),.193+(j===2?.389:0),z+.332+(j===1?.426:0),j*.079)
    box(b,j===2?'#c7a463':'#b7904c',0,0,0,.638,.374,.429)
    for(const s of [-1,1])box(b,'#735736',s*.186,0,0,.026,.391,.447)
    const grain=brush(b)
    for(let n=0;n<44;n++){
      const u=(rng()-.5)*.612,v=(rng()-.5)*.357
      grain.tri(n%2?'#ad8144':'#dac487',[u-.058,v,.216],[u+.051,v+.019,.216],[u,v+.015,.217])
    }
    grain.finish()
  }
  barrel(g,-1.243,0,z+.249,.936)
  const vent=group(g,0,h+1.365,-.366)
  box(vent,cream,0,.167,0,.496,.476,.496)
  for (let n=0;n<3;n++) box(vent,walnut,0,.098+n*.093,.254,.335,.047,.04)
  cyl(vent,'#76514a',0,.618,0,.035,.511,.44,4).rotation.y=.785
  pennant(vent,0,.772,0,'#b34424')
}
function mill(g,rng) {
  const trim=timbers[Math.floor(rng()*4)],rim=wood[2+Math.floor(rng()*2)]
  const tiled=palettes[[0,2,1,3,5][Math.floor(rng()*5)]]
  const linen=['#d2c4aa','#e2d1ac','#c9b896','#bda783'][Math.floor(rng()*4)]
  const patina=['#553c2c','#6b4734','#36564f'][Math.floor(rng()*3)]
  const tower=group(g,0,0,0,-Math.PI/12)
  cyl(tower,stone[0],0,.251,0,1.222,1.292,.51,12)
  cyl(tower,'#766b5a',0,2.186,0,.739,1.185,3.578,24)
  const ashlar=['#b4a58c','#c7b59c','#9e8f7e','#aa9580','#c9bba1','#aea18b','#a38e77']
  courses(g,.029,.52,1.279,1.224,3,rng,stone)
  courses(g,.503,3.819,1.207,.778,20,rng,ashlar)
  cyl(tower,'#a18f72',0,.519,0,1.223,1.233,.151,12)
  cyl(tower,trim,0,3.762,0,.824,.838,.152,12)
  door(g,0,1.181,patina,.704,1.361,.108)
  lamp(g,.546,1.171,.95)
  for(let k=0;k<12;k++) {
    const a=(k+.5)*tau/12, q=group(g,0,0,0,a)
    beam(q,'#694832',[0,2.271,.995],[0,3.78,.811],.048,.056)
    const a2=tau/12
    for(const k of [-1,1]){
      const v=k===1?1.988:2.316
      beam(q,trim,[0,v,1.507],[Math.sin(a2)*1.51,k===1?2.316:1.988,Math.cos(a2)*1.51],.022,.024)
    }
    if(k%2===0)leafClump(q,0,1.834,1.45,.154,26,rng,'#c9a399')
    beam(q,trim,[0,1.053,1.049],[0,1.822,1.472],.092,.087)
    box(q,trim,0,2.063,1.51,.053,.682,.055)
    for (const y of [1.975,2.368])
      beam(q,y>2?rim:trim,[0,y,1.51],[Math.sin(tau/12)*1.51,y,Math.cos(tau/12)*1.51],.044,.048)
  }
  for(let k=0;k<6;k++) {
    const q=group(g,0,0,0,k*tau/6)
    if(k!==0)windowAt(q,0,1.056,1.115,.318,.472,rng,{shutters:patina})
    windowAt(q,0,2.908,.894,.31,.48,rng,{shutters:patina})
  }
  cyl(g,trim,0,1.713,0,1.571,1.47,.159,12)
  cyl(g,'#8c6748',0,1.82,0,1.572,1.578,.079,12)
  const spire=4.921+rng()*.265
  cap(g,3.806,spire,1.108,.109,9,rng,tiled,.162+rng()*.116)
  cyl(g,walnut,0,3.794,0,1.095,1.044,.109,24)
  cyl(g,'#a78251',0,spire+.022,0,.063,.155,.207,12)
  for(let i=0;i<24;i++){
    const p=group(g,0,0,0,tau*i/24)
    beam(p,wood[i%4],[0,3.512,.816],[0,3.736,1.034],.057,.047)
    box(p,'#493729',0,1.744,1.282,.031,.046,.481)
  }
  pennant(g,0,spire+.069,0,'#943822')
  for(const x of [-.625,.694])climbingRoses(g,x,.947,1.2+rng()*.347,rng)
  cyl(g,trim,0,3.962,.87,.131,.163,1.663,14).rotation.x=Math.PI/2
  const spin=group()
  for (let k=0;k<4;k++) {
    const p=group(spin)
    p.rotation.z=k*Math.PI/2
    box(p,'#513c2d',0,1.127,0,.072,2.269,.089)
    for(const x of [.043,.491])box(p,'#775439',x,1.389,0,.026,1.766,.029)
    const cloth=brush(p), band=rng()>.4?6:5
    for(let i=0;i<10;i++){
      const y=.519+i*.19, color=i===band?'#9d684f':linen
      box(p,rim,.257,y,.013,.562,.022,.038)
      if(i===9)break
      const next=y+.189
      const bend=.038+Math.sin(i*.34)*.026
      cloth.face(color,[.045,y,0],[.263,y,bend],[.263,next,bend],[.045,next,0],.81,1.04,1.12,.91)
      cloth.face(color,[.263,y,bend],[.487,y,.01],[.487,next,.01],[.263,next,bend],1.11,.902,.81,1.04)
      cloth.face(color,[.044,next,0],[.487,next,.01],[.487,y,.01],[.044,y,0],.74,.89,.81,.97)
    }
    cloth.finish()
    beam(p,'#75583e',[.029,.156,0],[.483,.55,0],.025,.026)
    box(p,rim,.254,2.256,0,.577,.037,.042)
    for(const x of [.041,.49]){
      box(p,'#9c472b',x,1.38,.043,.034,1.763,.018)
      for(let i=0;i<5;i++)box(p,cream,x,.539+.406*i,.058,.059,.042,.031)
    }
    beam(p,walnut,[0,.164,.143],[.484,.588,.069],.022)
    beam(p,walnut,[0,.167,.143],[.046,2.241,.069],.016)
    const badge=group(p,.263,.613+.19*band,.083)
    box(badge,'#723723',0,0,0,.195,.194,.02).rotation.z=Math.PI/4
    box(badge,cream,0,0,.016,.123,.123,.018).rotation.z=Math.PI/4
    box(badge,walnut,0,0,.033,.065,.065,.019).rotation.z=Math.PI/4
  }
  cyl(spin,trim,0,0,.065,.168,.206,.198,16).rotation.x=Math.PI/2
  cyl(spin,'#5a4d3d',0,0,.185,.108,.134,.087,14).rotation.x=Math.PI/2
  cyl(spin,'#a58456',0,0,.232,.061,.057,.047,6).rotation.x=Math.PI/2
  for(let i=0;i<8;i++){
    const a=group(spin)
    a.rotation.z=i*Math.PI/4
    beam(a,gold,[-.084,.132,.167],[.084,.132,.167],.031)
    ball(a,gold,0,.144,.189,.025,.025,.021,true)
  }
  const sails=pack(spin)
  sails.name='The mill sails'
  sails.position.set(0,3.962,1.695)
  sails.rotation.z=-.489-rng()*.297
  sails.userData.dynamic=true
  let spinRate=.373
  sails.userData.tick=(_time,dt,town)=>{
    // The miller sets the brake in gales. The heavy shaft coasts to rest.
    const wind=town?.climate?.today?.wind??15
    const target=town?.weather==='Storm'||wind>40?0:Math.max(0,Math.min(.756,(wind-3)*.031))
    spinRate+=(target-spinRate)*(1-Math.exp(-dt*1.28))
    sails.rotation.z+=dt*spinRate
  }
  g.add(sails)
  barrel(g,-.831,0,.968,.944)
}
function stall(g,x,z,a,c,fruit,rng) {
  const p=group(g,x,0,z,a)
  const trim='#5a402c'
  const width=1.699+rng()*.103
  for(const s of [-1,1])for(const b of [-1,1])box(p,trim,s*.713,.783,b*.386,.047,1.559-b*.242,.053)
  box(p,trim,0,.411,0,1.528,.513,.761)
  for (let i=0;i<8;i++)box(p,i%2?'#956b42':'#805838',(i-3.5)*.187,.417,.382,.169,.564,.033)
  box(p,'#ad8559',0,.722,0,1.683,.105,.944)
  box(p,trim,0,1.71,-.392,1.701,.079,.086)
  box(p,trim,0,1.402,.393,1.701,.077,.086)
  for(const s of [-1,1])beam(p,trim,[s*.714,1.444,.484],[s*.714,1.771,-.495],.044,.046)
  for(let s=-1;s<2;s++){
    const n=group(p,s*.489,.781,.113)
    box(n,'#6b482d',0,.025,0,.477,.097,.589)
    for(const y of [-1,1]) {
      box(n,'#966b41',0,.124,y*.266,.477,.121,.035)
      box(n,'#805633',y*.221,.124,0,.032,.127,.529)
    }
    for(let j=0;j<4;j++)for(let i=0;i<5;i++){
      const color=fruit[s+1]
      ball(n,color,(j-1.5)*.093,.179+rng()*.042,(i-2)*.094,.058,.066,.061,true)
    }
    for(let j=-1;j<=1;j++)ball(n,fruit[s+1],j*.103,.258,.013,.063,.065,.059)
  }
  stripedCanopy(group(p,0,1.609,0),width,.996,c,9)
}
function market(g,rng) {
  const fabrics=['#994439','#3b695f','#b26e2e','#545c68','#793f37']
  const choose=()=>fabrics.splice(Math.floor(rng()*fabrics.length),1)[0]
  const crop=['#d79534','#658041','#ae3928','#673854','#b6572b','#91a049','#894831','#d29a30']
  const fruits=()=>Array.from({length:3},()=>crop[Math.floor(rng()*crop.length)])
  const offset=(rng()-.5)*.214
  stall(g,-1.834,-.182+offset,.357+rng()*.209,choose(),fruits(),rng)
  stall(g,1.841,-.152-offset,-.356-rng()*.226,choose(),fruits(),rng)
  stall(g,offset,-1.477,-.076+rng()*.136,choose(),fruits(),rng)
  const p=group(g,0,0,.667+rng()*.069)
  const water='#759790', light='#bccfc5'
  cyl(p,stone[0],0,.098,0,1.047,1.148,.174,12)
  cyl(p,'#706456',0,.245,0,.889,.951,.239,24)
  courses(p,.16,.364,.978,.94,2,rng,stone)
  cyl(p,'#629488',0,.367,0,.875,.864,.08,12)
  for(let k=0;k<12;k++){
    const q=group(p,0,0,0,k*tau/12)
    box(q,stone[2+k%3],0,.387,.913,.484,.171,.173)
  }
  cyl(p,'#b5a183',0,.614,0,.132,.209,.441,16)
  for(const v of [.452,.516,.757,.811])cyl(p,stone[2],0,v,0,v>.7?.187:.247,v>.7?.193:.263,.047,16)
  cyl(p,stone[2],0,.861,0,.449,.171,.211,12)
  cyl(p,'#c3bba4',0,.975,0,.487,.466,.105,12)
  cyl(p,water,0,1.038,0,.414,.421,.051,12)
  for(let i=0;i<6;i++) {
    const q=group(p,0,0,0,i*tau/6)
    for (let j=0;j<8;j++){
      const v=t=>[0,1.057+.139*t-.811*t*t,.406+.348*t]
      beam(q,j%2?light:water,v(j/8),v((j+1)/8),.022+j*.001,.024)
    }
    ball(q,light,0,.434,.768,.107,.066,.086)
  }
  cyl(p,'#c59656',0,1.19,0,.063,.131,.316,10)
  cyl(p,stone[2],0,1.318,0,.216,.098,.134,16)
  cyl(p,stone[1],0,1.401,0,.229,.219,.052,16)
  cyl(p,water,0,1.433,0,.194,.193,.023,16)
  ball(p,light,0,1.521,0,.039,.145,.041)
  const spray=group()
  for(let i=0;i<12;i++){
    const a=i*tau/12, r=.636+(i%3)*.076
    ball(spray, i%3===2?'#f7ffff':'#b1cec8', Math.sin(a)*r,.46+rng()*.167,Math.cos(a)*r,.039,.071,.034,true)
  }
  const droplets=pack(spray)
  droplets.userData.dynamic=true
  droplets.userData.tick=(time)=>{droplets.position.y=Math.sin(time*5)*.058; droplets.rotation.y=time*.638}
  p.add(droplets)
  barrel(g,-2.214,0,.717,.791)
  barrel(g,2.211,0,.741,.902)
}
function garden(g,x,z,scale,rng) {
  const p=group(g,x,0,z)
  p.scale.setScalar(scale*1.16)
  const hue=['#c75738','#cc9826','#cf788a','#dacfb1'][Math.floor(rng()*4)]
  for(let i=0;i<6;i++){
    const angle=i*tau/6, radius=.087+rng()*.164
    const dx=Math.sin(angle)*radius,dz=Math.cos(angle)*radius
    const h=.092+rng()*.136
    ball(p,'#394625',dx,h*.38,dz,.134,h*.73,.127,true)
    leafClump(p,dx,h*.474,dz,h*1.126,12,rng,hue)
  }
}
// Each level adds a visible detail to the same model, without rerolling the seed.
function improve(g,type,level,rng) {
  if (type==='inn') {
    if(level>=2)flowerbox(g,0,1.986,1.507,.786,rng)
    if(level>=3)flue(g,-1.396,3.125,-.608,1.527,rng,.353)
    if(level>=4)pennant(g,.023,4.599,-.164,'#df2938')
  } else if (type==='mill') {
    for(let i=0;i<Math.min(3,level-1);i++){
      const p=group(g,.936+.257*i,0,.919-.261*i)
      cyl(p,stone[1],0,.267,0,.287,.287,.169,12).rotation.z=Math.PI/2
      cyl(p,walnut,-.001,.277,0,.071,.071,.177,8).rotation.z=Math.PI/2
    }
  } else if(type==='market') {
    for(const [i,x] of [-1,1].entries()){
      if(level>i+1){
        const p=group(g,x*1.772,0,1.309,-x*.503)
        p.scale.setScalar(.628)
        stall(p,0,0,0,x<0?'#88609b':'#629f41',['#e37732','#d9ae35','#af305b'],rng)
      }
    }
    if(level>=4)for(const s of [-1,1])pennant(g,s*1.571,1.722,-.724,'#287e9e')
  } else if(type==='farm'){
    for(let i=0;i<level-1;i++){
      const p=group(g,-1.689,0,-.553+i*.579,-.255)
      box(p,'#bc8e46',0,.242,0,.524,.502,.539)
      for(let j=0;j<3;j++) box(p,'#e2b95c',0,.25+j*.112,0,.568,.057,.564)
      cyl(p,'#d39a46',0,.643,0,.119,.477,.308,4).rotation.y=Math.PI/4
      box(p,walnut,0,.268,.297,.168,.043,.029)
    }
  } else if(type==='smithy'){
    if(level>=2) {
      const rack=group(g,-1.849,0,.352,.376)
      for(const y of [.18,.798])box(rack,walnut,0,y,0,.114,.107,1.049)
      for(let i=0;i<4;i++){
        const z=(i-1.5)*.236
        box(rack,i%2 ? '#6c7283':'#9da098',-.066,.52,z,.138,.948,.12)
        box(rack,'#473731',-.066,1.124,z,.082,.331,.078)
      }
    }
    if(level>=3)flue(g,1.506,1.274,-.782,1.842,rng,.432)
    if(level>=4)lamp(g,1.809,1.226,1.12)
  }
}
export function makeVillage(type,seed,level=1,era=1) {
  const rng=makeRng(seed)
  const g=group()
  g.name=type
  const create = ({inn,smithy,cottage,mill,farm,market})[type] || cottage
  create(g,rng,level,seed,era)
  if(era>0)tradeWorks(g,type,makeRng(seed+'-works'),era)
  const gardenRng=makeRng(seed+'-garden')
  if(type!=='market'){
    const x = ({farm:1.455, inn:2.011, smithy:1.963, mill:1.021})[type] || 1.462
    garden(g,x,type==='mill'?-.159:.052,.923,gardenRng)
    garden(g,-x,type==='mill'?-.332:-.486,.791,gardenRng)
    if(type!=='smithy' && type!=='farm')garden(g,x-.168,type==='mill'?.659:.611,.716,gardenRng)
  }
  if(level>1)improve(g,type,level,rng)
  return g
}

// Smaller workshops share wall construction, while their roof trusses,
// overhangs and street-facing work areas are unique to their use.
function workshop(g,w,d,h,color,trim,rng){
  box(g,'#635141',0,.153,0,w+.064,.31,d+.071)
  box(g,color,0,h/2+.121,0,w,h-.24,d)
  for(let i=0;i<4;i++){
    const wall=group(g,0,0,0,i*Math.PI/2), width=i%2?d:w, z=(i%2?w:d)/2
    masonry(wall,0,.011,z+.037,width+.065,.291,2,.299,rng)
    halfTimber(wall,0,.333,z+.026,width+.068,.087,trim)
    halfTimber(wall,0,h-.038,z+.026,width+.071,.112,trim)
    halfTimber(wall,width*.5-.008,h*.5,z+.018,.09,h,trim)
    if(i){
      windowAt(wall,0,.932,z+.028,.403,.471,rng,{glow:i!==2})
      for(const s of [-1,1]) {
        beam(wall,trim,[s*(width*.5-.049),h-.077,z+.028],[s*(width*.5-.409),h-.502,z+.028],.062,.067)
        if(h>1.882)halfTimber(wall,s*(width*.5-.277),h/2+.12,z+.014,.054,h-.263,trim)
      }
    }
  }
}
function shelves(g,w,d){
  for(const k of [-1,1])for(const s of [-1,1])box(g,wood[1],k*(w*.5-.043),.274,s*(d*.5-.039),.053,.551,.049)
  for(const y of [.194,.547])box(g,wood[3],0,y,0,w,.064,d)
}
function pot(g,x,y,z,r,c,rng){
  const p=group(g,x,y,z)
  cyl(p,c,0,r*.528,0,r,r*.689,r*1.054,10)
  cyl(p,c,0,r*1.344,0,r*.466,r,r*.633,10)
  cyl(p,c,0,r*1.791,0,r*.541,r*.439,r*.337,10)
  cyl(p,'#31261b',0,r*1.97,0,r*.392,r*.391,.011,10)
  if(rng()>.482)leafClump(p,0,r*1.915,0,r*.951,11,rng)
}
function woodpile(g,rng,n=4){
  for(let row=0;row<n;row++)for(let i=0;i<n-row;i++){
    const x=(i-(n-row-1)*.5)*.214,z=(rng()-.5)*.089
    const y=.116+.186*row
    cyl(g,wood[1+Math.floor(rng()*3)],x,y,z,.105,.109,.807,9).rotation.x=Math.PI/2
    for(const k of [-1,1])cyl(g,'#c69d68',x,y,z+k*.405,.086,.084,.014,9).rotation.x=Math.PI/2
  }
}
function skirtRoof(g,palette,rng,levels){
  const b=brush(g)
  for(let k=0;k<4;k++){
    const turn=k*Math.PI/2
    const corner=(q,t,off=0)=>{
      const [y,w,d]=q, half=(k%2?d:w)/2, depth=(k%2?w:d)/2
      const x=(2*t-1)*half,z=depth+off
      return [x*Math.cos(turn)+z*Math.sin(turn),y,z*Math.cos(turn)-x*Math.sin(turn)]
    }
    for(let m=1;m<levels.length;m++){
      const low=levels[m-1],high=levels[m]
      const rowCount=Math.max(2,Math.round(Math.hypot(high[0]-low[0],(high[1]-low[1])*.5,(high[2]-low[2])*.5)/.208))
      const interp=t=>low.map((v,j)=>v+(high[j]-v)*t)
      b.face(palette[0],corner(low,0),corner(low,1),corner(high,1),corner(high,0),.68)
      b.face(walnut,corner(low,1),corner(low,0),corner(high,0),corner(high,1),.56)
      for(let i=0;i<rowCount;i++){
        const a=interp(i/rowCount),c=interp((i+1)/rowCount)
        const count=Math.max(2,Math.round(a[k%2?2:1]/.207))
        for(let j=0;j<count+(i%2);j++){
          const lo=Math.max(0,(j-i%2*.5)/count)+.0015,hi=Math.min(1,(j+1-i%2*.5)/count)-.0015
          const lip=.029+rng()*.018
          b.face(palette[1+Math.floor(rng()*5)],corner(a,lo,lip),corner(a,hi,lip),corner(c,hi,.009),corner(c,lo,.009),1.076,.962,.45,.612)
        }
      }
      beam(g,palette[1],corner(low,0,.011),corner(high,0,.011),.068,.069)
    }
  }
  const [h,w,d]=levels.at(-1)
  box(g,palette[1],0,h,0,w+.041,.083,d+.033)
  b.finish()
}
function leanToRoof(g,width,depth,h,rise,palette,rng){
  const angle=Math.atan2(rise,depth), b=brush(g)
  box(g,wood[0],0,h+rise*.5-.048,0,width,.087,Math.hypot(rise,depth)).rotation.x=angle
  const rows=Math.ceil(Math.hypot(rise,depth)/.204),cols=Math.ceil(width/.213)
  const p=(x,t,dy=0)=>[x,h+rise*(1-t)+dy,depth*(t-.5)]
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
    const x0=-width/2+k*width/cols+.003,x1=x0+width/cols-.005, v=(j+1)/rows,u=j/rows
    b.face(palette[1+Math.floor(rng()*5)],p(x0,v,.037),p(x1,v,.037),p(x1,u,.005),p(x0,u,.005),1,.934,.507,.452)
  }
  box(g,trimColor(palette),0,h-.03,depth*.5,width+.049,.076,.06)
  b.finish()
}
function trimColor(palette){return palette===straw?'#876236':'#513c2d'}
function thatchRoof(g,rng,width,span,y,rise){
  const half=width/2, run=span/2
  const b=brush(g)
  for(const dir of [-1,1]){
    const edge=(x,t,dy=0)=>[x,y+rise*(1-t*t*.269-t*.731)+dy,run*t*dir]
    const face=(c,a,d,e,f,v)=>dir>0?b.face(c,a,d,e,f,v,v*.78,.52,.65):b.face(c,f,e,d,a,.65,.52,v*.78,v)
    for(let k=0;k<5;k++){
      const u=k/5,v=(k+1)/5
      face('#67472b',edge(-half,v,-.063),edge(half,v,-.063),edge(half,u,-.063),edge(-half,u,-.063),.848)
      face('#503720',edge(-half,u,-.071),edge(half,u,-.071),edge(half,v,-.071),edge(-half,v,-.071),.659)
      const count=Math.round(width/.064)
      for(let j=0;j<count;j++){
        const a=-half+j*width/count,d=a+width/count+.002,h=.057+rng()*.047,e=v+.023*rng()
        face(straw[1+Math.floor(rng()*5)],edge(a,e,h),edge(d,e,h+.008),edge(d,u,.046),edge(a,u,.046),.88+rng()*.317)
        if(k===4)face(straw[1+Math.floor(rng()*3)],edge(a,e,-.102),edge(d,e,-.109),edge(d,e,h),edge(a,e,h),.87)
      }
    }
    for(let j of [-1,1])for(let k=0;k<5;k++)beam(g,'#765332',edge(j*half,k/5,-.028),edge(j*half,(k+1)/5,-.028),.084,.157)
    box(g,'#493724',0,y-.112,dir*run,width+.026,.058,.093)
  }
  b.finish()
  cyl(g,'#bb8b50',0,y+rise+.048,0,.123,.123,width+.052,10).rotation.z=Math.PI/2
  for(let i=0;i<11;i++)cyl(g,'#745431',(i-5)*width/11,y+rise+.049,0,.13,.13,.024,9).rotation.z=Math.PI/2
}
function gableFront(g,w,d,h,r,color,trim,palette,rng){
  const shell=group(g,0,0,0,Math.PI/2)
  houseShell(shell,d,w,h,r,trim,color,palette,rng,false,true)
}
function frontPanel(g,x,z,w,h,trim){
  box(g,trim,x,h*.5,z+.039,w+.064,h+.056,.071)
  for(let i=0;i<7;i++)halfTimber(g,x+(i-3)*w/7,h*.5,z+.09,w/7-.011,h-.076,wood[1+i%3])
  for(const sign of [-1,1])beam(g,'#957152',[x+sign*w*.451,.107,z+.141],[x-sign*w*.451,h-.112,z+.141],.047,.039)
}
function artisanCottage(g,rng,id,w,d,h,r,palette,color,trim,shutters){
  const z=d/2
  if(id===2){
    workshop(g,w,d,h,color,trim,rng)
    wedge(group(g,0,0,0,Math.PI/2),color,0,h,0,d,r,w)
    thatchRoof(g,rng,w+.417,d+.51,h+.066,r)
    closeGables(g,w,d,h,r,color,trim,.51,-.269)
    for(const k of [-1,1]){
      const end=group(g,k*w*.5,0,0,k*Math.PI/2)
      halfTimber(end,0,h+r*.409,.032,.08,r*.817,trim)
      for(const s of [-1,1])beam(end,trim,[s*d*.422,h+.046,.037],[0,h+r*.582,.037],.065,.07)
    }
    door(g,-.235,z+.028,wood[3],.572,1.261)
    for(const x of [-1.034,.788])windowAt(g,x,.932,z+.023,.385,.411,rng,{shutters:x>0?shutters:null})
    flue(g,-.988,h+.149,-.191,r+.31,rng,.43)
    roofLantern(g,.721,h+r+.102,-.021,trim,.531)
    woodpile(group(g,w*.429,0,z+.143,Math.PI/2),rng,4)
    const horse=group(g,-.987,0,z+.42,.106)
    for(const k of [-1,1])for(const s of [-1,1])beam(horse,wood[2],[k*.303,.014,s*.171],[k*.303,.458,-s*.087],.047)
    box(horse,trim,0,.437,0,.981,.068,.087)
    return
  }
  if(id===4){
    workshop(g,w,d,h,color,trim,rng)
    door(g,-.36,z+.011,shutters,.604,1.263)
    windowAt(g,.549,.896,z,.421,.468,rng,{flowers:true})
    const upper=group(g,0,h-.033,.089)
    box(upper,'#533e2b',0,.041,0,w+.393,.148,d+.442)
    box(upper,color,0,.532,0,w+.276,1.017,d+.279)
    for(let i=0;i<4;i++){
      const a=group(upper,0,0,0,i*Math.PI/2),ww=(i%2?d:w)+.271,zz=(i%2?w:d)*.5+.147
      for(let j=0;j<4;j++)halfTimber(a,(j/3-.5)*(ww-.043),.543,zz,.074,.931,trim)
      halfTimber(a,0,.975,zz,ww+.115,.078,trim)
      for(let x of [-ww*.36,0,ww*.36])beam(a,trim,[x,-.362,zz-.172],[x,.055,zz+.023],.071)
      for(const x of [-ww*.293,ww*.293])windowAt(a,x,.543,zz+.027,.398,.442,rng)
    }
    const balcony=group(upper,0,.031,z+.457)
    box(balcony,wood[2],0,.023,0,w+.106,.083,.598)
    box(balcony,trim,0,.439,.252,w+.124,.063,.064)
    for(let i=-7;i<=7;i++)box(balcony,wood[1],i*w/14,.226,.249,.031,.416,.031)
    for(const s of [-1,1]){
      beam(balcony,trim,[s*w*.43,-.426,-.417],[s*w*.43,.019,.273],.081)
      flowerbox(balcony,s*w*.303,.421,.326,.471,rng)
    }
    wedge(group(upper,0,0,0,Math.PI/2),color,0,1.024,0,d+.264,r,w+.256)
    closeGables(upper,w+.276,d+.279,1.024,r,color,trim,.46)
    tiles(group(upper,0,1.067,0),palette,w+.694,d+.739,r,trim,rng)
    flue(upper,-w*.298,1.146,-.299,r+.132,rng)
    // Barrel-vaulted loft with a round leaded fanlight, tucked into the
    // southern slope of the balcony house.
    const loft=group(upper,.037,1.067+.277*r+.144,(d+.739)*.341)
    box(loft,color,0,-.174,-.336,.749,.429,.681)
    box(loft,trim,0,-.209,.033,.747,.071,.104)
    cyl(loft,trim,0,0,-.372,.356,.356,.805,20).rotation.x=Math.PI/2
    cyl(loft,cream,0,0,.039,.301,.301,.032,20).rotation.x=Math.PI/2
    cyl(loft,walnut,0,0,.064,.241,.241,.033,20).rotation.x=Math.PI/2
    const lens=cyl(loft,gold,0,0,.093,.208,.208,.028,20)
    lens.rotation.x=Math.PI/2
    lens.material=mat('#e49749',true)
    for(let j=0;j<4;j++)box(loft,trim,0,0,.121,.434,.024,.031).rotation.z=j*Math.PI/4
    ball(loft,gold,0,0,.14,.057,.057,.04,true)
    for(let j=0;j<12;j++){
      const a=Math.PI*(j+.5)/12, hood=group(loft)
      hood.rotation.z=a
      for(let k=0;k<4;k++)box(hood,palette[1+(j+k)%5],.382,0,.063-k*.238,.052,.115,.246)
      box(hood,'#688175',.382,0,.175,.074,.109,.055)
      box(hood,gold,.381,0,.204,.021,.109,.011)
    }
    ball(loft,gold,0,.417,.15,.059,.086,.056,true)
    for(let j=-6;j<=6;j++)ball(balcony,j%2?gold:trim,j*w/14,.236,.258,.063,.083,.045,true)
    return
  }
  if(id===5){
    const main=group(g,0,0,-.327)
    houseShell(main,w,d,h,r,trim,color,palette,rng)
    door(main,-.606,z+.022,wood[3])
    for(const off of [-.82,.64])flue(main,off,h+.14,-.128,r+.204+rng()*.263,rng,.32)
    const wing=group(g,.714,0,.694)
    gableFront(wing,1.263,1.688,1.599,1.054,'#cdb99b',trim,paleClay,rng)
    windowAt(wing,0,.93,.864,.677,.524,rng)
    const shelf=group(wing,0,0,1.094)
    shelves(shelf,.98,.294)
    for(let i=-2;i<=2;i++){
      ball(shelf,'#be873f',i*.178,.652,0,.084,.079,.143)
      for(let j of [-1,1])box(shelf,'#e5be7b',i*.178,.723,j*.039,.087,.009,.017).rotation.y=.278
    }
    stripedCanopy(group(wing,0,1.368,1.055),1.163,.484,'#9f4e31',7)
    return
  }
  if(id===6){
    const p=group(g,-.39,0,0)
    gableFront(p,w,d,h,r,color,trim,palette,rng)
    door(p,0,z+.014,'#415550')
    windowAt(p,0,1.921,z+.052,.582,.527,rng,{shutters:wood[2]})
    windowAt(p,0,h+.338,z+.067,.289,.327,rng)
    halfTimber(p,0,1.539,z+.033,w+.039,.113,trim)
    flue(p,-.488,h+.042,-.673,r+.17,rng)
    const shed=group(g,1.061,0,0,Math.PI/2)
    leanToRoof(shed,d+.22,1.338,1.257,.685,palette,rng)
    for(let s of [-1,1])box(shed,trim,s*d*.429,.683,.519,.081,1.361,.09)
    const rack=group(g,1.023,0,z+.097)
    for(let s of [-1,1])box(rack,wood[3],s*.501,.603,0,.041,1.207,.045)
    box(rack,wood[3],0,1.187,0,1.144,.051,.053)
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.231
      box(rack,['#833625','#476075','#a47c32','#385350'][i],x,.782,.016,.194,.757+rng()*.153,.035)
      box(rack,cream,x,.489,.036,.189,.027,.011)
    }
    return
  }
  if(id===7){
    const radius=w*.5
    cyl(g,'#7d6d5b',0,h*.5,0,radius*.931,radius,h,24)
    courses(g,0,h,radius+.015,radius*.946,12,rng,stone)
    for(let i=0;i<8;i++){
      const side=group(g,0,0,0,i*Math.PI/4)
      if(i===0)door(side,0,radius,wood[2])
      else windowAt(side,0,.949,radius*.982,.352,.433,rng,{flowers:i%2===1})
    }
    cap(g,h-.042,h+r,radius+.328,.123,13,rng,palette,.118)
    cyl(g,wood[1],0,h-.047,0,radius+.299,radius+.261,.084,24)
    flue(g,0,h+r-.587,0,1.003,rng,.385)
    const canopy=group(g,0,1.41,radius+.247)
    leanToRoof(canopy,1.135,.646,0,.212,palettes[5],rng)
    for(const k of [-1,1])box(canopy,trim,k*.473,-.703,.224,.06,1.406,.06)
    return
  }
  if(id===8){
    gableFront(g,w,d,h,r,wood[3],trim,palette,rng)
    frontPanel(g,0,z+.047,1.171,1.456,trim)
    halfTimber(g,0,1.572,z+.051,w+.042,.12,trim)
    box(g,iron,0,2.002,z+.087,.766,.74,.11)
    const hatch=group(g,0,1.618,z+.109)
    for(let k=-2;k<=2;k++)halfTimber(hatch,k*.141,.359,0,.13,.682,wood[(k+3)%4])
    for(const k of [1,-1]){
      beam(hatch,trim,[-.343,.353+k*.292,.043],[.343,.353-k*.292,.043],.049)
      windowAt(g,k*.833,.952,z+.039,.27,.481,rng)
    }
    box(g,trim,0,2.812,z+.332,.104,.112,1.079)
    beam(g,wood[1],[0,2.377,z+.01],[0,2.798,z+.478],.062)
    cyl(g,iron,0,2.76,z+.723,.137,.137,.072,12).rotation.z=Math.PI/2
    box(g,'#836647',0,1.825,z+.847,.021,1.893,.023)
    const hay=group(g,0,.612,z+.845)
    box(hay,'#c19951',0,0,0,.513,.397,.409)
    for(const k of [-1,1])box(hay,'#755930',k*.141,0,0,.031,.427,.433)
    flue(g,-.532,h+.152,-.544,r+.103,rng,.344)
    return
  }
  if(id===9){
    workshop(g,w,d,h,color,trim,rng)
    skirtRoof(g,palette,rng,[[h,w+.438,d+.442],[h+r*.741,w-.152,d-.195],[h+r,w-1.327,.103]])
    door(g,-.694,z,wood[3])
    const oriel=group(g,.474,0,z+.211)
    box(oriel,wood[1],0,.719,0,1.051,1.281,.413)
    windowAt(oriel,0,.897,.237,.908,.626,rng)
    for(const k of [-1,1]){
      const side=group(oriel,k*.54,.006,.063,k*Math.PI/2)
      windowAt(side,0,.897,.001,.269,.539,rng)
    }
    stripedCanopy(group(oriel,0,1.427,.126),1.464,.719,'#9d7530',9)
    for(let i=0;i<14;i++)box(oriel,['#5c382d','#405345','#6e4836','#724237'][i%4],(i-6.5)*.059,.419,.266,.052,.171+rng()*.076,.102)
    dormer(g,.326,h+.151,z+.023,.844,palette,trim,color,rng)
    flue(g,-.851,h+.261,-.336,r+.137,rng)
    return
  }
  if(id===10){
    for(const k of [-1,1]){
      const cabin=group(g,k*w*.244,0,k*.106)
      const rise=r+(k>0?.062:-.117), walls=h+(k>0?.132:-.11)
      gableFront(cabin,w*.49,d,walls,rise,k>0?color:'#cda884',trim,k>0?palettes[5]:palettes[1],rng)
      door(cabin,k*.206,z+.024,k>0?shutters:wood[3],.49,1.238)
      windowAt(cabin,-k*.402,.962,z+.036,.261,.449,rng)
      windowAt(cabin,0,walls+.352,z+.059,.412,.419,rng,{flowers:true})
    }
    flue(g,0,h+.194,-.334,r+.416,rng,.451)
    return
  }
  if(id===11){
    workshop(g,w,d,h,color,trim,rng)
    skirtRoof(g,palette,rng,[[h,w+.476,d+.458],[h+r,w*.371,.418]])
    door(g,-.46,z+.027,wood[3])
    windowAt(g,.587,.923,z+.025,.553,.529,rng,{shutters:wood[2]})
    const cupola=group(g,0,h+r-.056,0)
    box(cupola,wood[0],0,.257,0,.587,.567,.58)
    for(let i=0;i<4;i++){
      const p=group(cupola,0,0,0,i*Math.PI/2)
      for(let k=0;k<5;k++)box(p,wood[3],0,.135+.073*k,.309,.484,.045,.059).rotation.x=.398
    }
    skirtRoof(cupola,palette,rng,[[.536,.903,.903],[1.027,.036,.036]])
    ball(cupola,gold,0,1.051,0,.063,.141,.063)
    for(const k of [0,1,2])barrel(g,.762+.331*(k%2),k===2?.458:0,z+.236,.792)
    return
  }
  if(id===12){
    const p=group(g,-.254,0,0)
    workshop(p,w,d,h,color,trim,rng)
    const shell=brush(p),width=w+.351,run=d*.5+.168
    for(const sign of [-1,1]){
      const front=sign===1
      const at=(u,x,op=0)=>[x,h+(r+op)*Math.cos(u*1.571),sign*(run+op)*Math.sin(u*1.571)]
      for(let j=0;j<11;j++){
        const a=j/11,b=(j+1)/11
        const e0=at(b,-width/2,-.014),e1=at(b,width/2,-.014),e2=at(a,width/2,-.014),e3=at(a,-width/2,-.014)
        shell.face('#5a3a29',e0,e1,e2,e3)
        shell.face('#38261f',e3,e2,e1,e0)
        for(let i=0;i<13;i++){
          const x=-width/2+i*width/13,z1=x+width/13-.004
          const A=at(b,x,.032),B=at(b,z1,.032),C=at(a,z1),D=at(a,x)
          const c=palette[1+Math.floor(rng()*5)]
          if(front)shell.face(c,A,B,C,D,1,.94,.582,.496)
          else shell.face(c,D,C,B,A,.496,.582,.94,1)
        }
        for(const s of [-1,1]){
          const x=s*w/2
          const point=[x,h,0],a1=at(a,x),a2=at(b,x)
          shell.tri(color,point,a1,a2);shell.tri(color,point,a2,a1)
          beam(p,trim,at(a,s*width*.493),at(b,s*width*.493),.065,.061)
        }
      }
    }
    shell.finish()
    door(p,-.547,z+.035,'#70362c',.581,1.258)
    windowAt(p,.462,.947,z+.024,.589,.526,rng)
    const table=group(p,.562,0,z+.239)
    shelves(table,1.16,.43)
    for(let j=0;j<4;j++)pot(table,(j-1.5)*.252,.591,.013,.084+rng()*.047,palette[j+1],rng)
    const kiln=group(g,1.294,0,.167)
    cyl(kiln,'#85462f',0,.617,0,.469,.555,1.202,16)
    courses(kiln,0,1.229,.547,.477,9,rng,['#8a5340','#93503b','#ab5b39','#ac6d51'])
    cap(kiln,1.204,1.667,.522,.154,4,rng,palettes[5],.096)
    flue(kiln,0,1.505,0,1.813,rng,.388)
    arch(kiln,'#34251e',0,.182,.513,.465,.634,.056)
    arch(kiln,mat('#dc6928',true),0,.211,.548,.314,.46,.048)
    return
  }
  if(id===13){
    const house=group(g,-.337,0,.18)
    houseShell(house,w,d,h,r,trim,color,palette,rng)
    door(house,-.457,z+.007,wood[2],.584,1.283)
    windowAt(house,.37,.896,z+.019,.438,.551,rng,{flowers:true})
    const tower=group(g,.921,0,-.408)
    box(tower,stone[0],0,1.713,0,1.442,3.437,1.427)
    for(let i=0;i<4;i++){
      const side=group(tower,0,0,0,i*Math.PI/2)
      masonry(side,0,0,.719,1.454,3.341,19,.312,rng)
      for(const y of [1.161,2.466,3.42])box(side,stone[2],0,y,.727,1.507,.114,.128)
      windowAt(side,0,2.926,.758,.431,.527,rng,{shutters:wood[1]})
      windowAt(side,0,1.814,.747,.201,.539,rng,{glow:i%2===0})
    }
    skirtRoof(tower,verdigris,rng,[[3.486,1.894,1.894],[3.803,1.356,1.356],[4.794,.037,.037]])
    ball(tower,gold,0,4.824,0,.062,.121,.062)
    return
  }
  if(id===14){
    const front=g=>group(g,0,0,0,Math.PI/2)
    const shell=front(g)
    box(shell,stone[0],0,.187,0,d,.389,w)
    box(shell,color,0,.744,0,d,h-.322,w)
    wedge(g,color,0,h,0,w,r,d)
    tiles(group(shell,0,h+.037,0),palette,d+.512,w+.478,r,trim,rng)
    closeGables(shell,d,w,h,r,color,trim,.478)
    for(const k of [-1,1]){
      const wall=group(g,k*w*.5,0,0,k*Math.PI/2)
      masonry(wall,0,.011,.014,d,.359,2,.287,rng)
      halfTimber(wall,0,.412,.033,d+.026,.084,trim)
      windowAt(wall,0,.797,.034,.591,.376,rng,{shutters:wood[2]})
      for(let dx of [-.405,.405])halfTimber(wall,dx*d,.826,.021,.061,.873,trim)
    }
    for(const k of [-1,1]){
      const facing=group(g,0,0,k*z,k===1?0:Math.PI)
      for(const s of [-1,1]){
        beam(facing,trim,[s*(w*.5-.086),.291,.057],[s*w*.348,1.58,.057],.109,.121)
        beam(facing,trim,[s*w*.348,1.58,.057],[0,h+r-.219,.057],.107,.119)
      }
      halfTimber(facing,0,1.617,.068,w*.787,.097,trim)
      halfTimber(facing,0,2.552,.063,.074,1.797,trim)
      windowAt(facing,0,2.117,.109,.478,.532,rng,{shutters:wood[1]})
      if(k===1)door(facing,0,.03,shutters,.683,1.38)
      else windowAt(facing,0,.907,.041,.658,.516,rng)
    }
    flue(g,-.651,h+.234,-.734,r-.178,rng,.341)
    const wheel=group(g,.858,.449,z+.263,.197)
    wheel.rotation.x=-.176
    for(let i=0;i<14;i++){
      const a=tau*i/14,t=tau*(i+1)/14
      const at=u=>[.422*Math.sin(u),.422*Math.cos(u),0]
      beam(wheel,wood[1],at(a),at(t),.052)
      if(i%2===0)beam(wheel,wood[2],[0,0,0],at(a),.035)
    }
    cyl(wheel,iron,0,0,.011,.084,.081,.121,10).rotation.x=1.571
  }
}

// The first hearth. Banded reeds, split oak, clay daub and hand-cut
// shingles give way to fired tiles when a household acquires a new floor.
function reedGable(g,rng,w,d,h,r,color,trim){
  wedge(group(g,0,0,0,Math.PI/2),color,0,h,0,d,r,w)
  thatchRoof(g,rng,w+.417,d+.51,h+.066,r)
  closeGables(g,w,d,h,r,color,trim,.51,-.269)
  for(const s of [-1,1]){
    const end=group(g,s*w*.5,0,0,s*Math.PI/2)
    halfTimber(end,0,h+r*.455,.043,.078,r*.916,trim)
    for(const k of [-1,1])beam(end,trim,[k*d*.423,h,.025],[0,h+r*.592,.025],.064)
  }
}

function croft(g,rng,id,w,d,h,r,color,trim,palette,shutters,entrance){
  const z=d/2, step=entrance>0?-1:1
  const wall=1.464+.134*(h-1.35)+rng()*.085
  const pitch=.794+.216*r+rng()*.19
  const timbered=id===1||id===5
  const daub=timbered?wood[2]:color
  workshop(g,w,d,wall,daub,trim,rng)
  if(timbered){
    const count=Math.ceil(w/.173)
    for(let j=0;j<count;j++){
      const x=w*((.5+j)/count-.5)
      halfTimber(g,x,(wall+.322)*.5,z+.014,w/count-.006,wall-.34,wood[Math.floor(rng()*4)])
    }
  }
  // Different lot shapes leave different roof profiles even at founding.
  if(id===0||id===4){
    wedge(group(g,0,0,0,Math.PI/2),color,0,wall,0,d,pitch,w)
    closeGables(g,w,d,wall,pitch,color,trim)
    tiles(group(g,0,wall+.046,0),palette,w+.567,d+.59,pitch,trim,rng)
    if(id===0){
      for(const x of [-.616,.616])dormer(g,x,wall+.199,z+.023,.683,palette,trim,color,rng)
    }else dormer(g,0,wall+.108,z+.019,.813,palette,trim,color,rng)
  }else if(id===1){
    wedge(g,daub,0,wall,0,w,pitch,d)
    const end=group(g,0,0,0,Math.PI/2)
    closeGables(end,d,w,wall,pitch,daub,trim)
    tiles(group(end,0,wall+.046,0),palette,d+.567,w+.59,pitch,trim,rng)
    windowAt(g,0,wall+.323,z+.056,.339,.347,rng,{shutters:wood[1],flowers:true})
  }else{
    reedGable(g,rng,w,d,wall,pitch,daub,trim)
    if(id===3)dormer(g,-step*w*.178,wall+.11,z+.071,.723,straw,trim,color,rng)
  }
  door(g,entrance,z+.036,shutters,.553,1.223)
  const paneX=step*(id===3?.31:w*.209)
  windowAt(g,paneX,.916,z+.046,.396,.446,rng,{shutters,flowers:id%3===0})
  const stud=(paneX+entrance)/2
  halfTimber(g,stud,.914,z+.049,.062,wall-.342,trim)
  lamp(g,stud,1.143,z+.093)
  for(const s of [-1,1])beam(g,trim,[s*(w*.5-.063),wall-.41,z+.054],[s*(w*.5-.412),wall-.064,z+.054],.064)
  if(id===0||id===1)climbingRoses(g,step*(w*.5-.067),z+.031,wall-.104,rng)
  if(id===3)littleTower(group(g,step*w*.49,0,z-.037),rng,1.984,.391,trim,color,verdigris,false)
  if(id===4)balcony(g,0,wall+.064,z,1.125,trim,shutters,rng)
  if(id===0||id===2)woodpile(group(g,step*w*.246,0,z+.279),rng,4)
  else if(id===3)pot(g,step*w*.424,0,z+.424,.174,verdigris[2],rng)
  else barrel(g,step*(w*.5-.179),0,z+.286,.777)
  flue(g,id===1?-.371:-step*w*.282,wall+.107,id===1?-.682:-.263,pitch+.272,rng,.321)
  if(id===5)flue(g,.724,wall+.082,-.232,pitch+.164,rng,.316)
}

// A projecting gallery with pierced oak balustrade, carved knees and a
// deep sill. The broad ones carry a shop blind and the narrow ones herbs.
function balcony(g,x,y,z,width,trim,dye,rng,awning=false){
  const p=group(g,x,y,z)
  box(p,trim,0,0,.243,width+.149,.13,.552)
  for(let j=0;j<5;j++)box(p,wood[2+j%2],0,.079,.05+j*.098,width+.111,.041,.092)
  for(const s of [-1,1]){
    const u=s*width*.447
    beam(p,trim,[u,-.415,.039],[u,-.014,.45],.091,.087)
    box(p,trim,s*width/2,.303,.236,.06,.056,.492)
    box(p,trim,s*width/2,.501,.236,.06,.056,.492)
    for(const k of [0,1])box(p,trim,s*width/2,.282,.041+k*.441,.083,.541,.083)
    ball(p,gold,s*width/2,.581,.481,.054,.076,.054)
  }
  const count=Math.ceil(width/.422)
  for(let i=0;i<count;i++){
    const left=width*(i/count-.5),right=left+width/count
    for(const [a,b] of [[left,right],[right,left]])beam(p,trim,[a,.105,.491],[b,.471,.491],.034,.043)
    if(i)box(p,trim,left,.277,.491,.064,.403,.055)
  }
  box(p,wood[2],0,.501,.491,width+.154,.069,.079)
  if(awning)stripedCanopy(group(p,0,-.033,.403),width+.118,.847,dye,count*2+1)
  else flowerbox(p,.098,.431,.557,width*.678,rng)
}

// The gable is stepped in separate courses so that at street level the
// capstones and their shadows stand clear of the tiled roof behind them.
function stairGable(g,w,z,h,r,color,trim,rng){
  const end=group(g,0,h-.041,z+.278),steps=5,unit=(w+.43)/(steps*2+1)
  for(let i=-steps;i<=steps;i++){
    const u=1-Math.abs(i)/(steps+.5),y=.206+(r+.184)*u
    box(end,color,i*unit,y/2,0,unit+.001,y,.168)
    box(end,stone[i%2?3:2],i*unit,y+.049,0,unit+.054,.098,.236)
    if(i%2===0)box(end,trim,i*unit,y*.5,.091,.051,y,.048)
  }
  box(end,trim,0,.053,.082,w+.568,.118,.133)
  windowAt(end,0,.572,.123,.512,.568,rng,{shutters:wood[2],flowers:true})
  for(const s of [-1,1]){
    beam(end,trim,[s*w*.349,.093,.106],[s*w*.216,.493,.106],.056)
    box(end,stone[1],s*w*.422,.273,.092,.161,.161,.071).rotation.z=Math.PI/4
  }
  ball(end,gold,0,r+.603,0,.069,.125,.069)
}

// A household's colour, entrance, proportions and trade survive the
// rebuilding. Some houses keep a ridge parallel to the street, others
// turn it through a quarter-turn to fit a new loft over the pavement.
function merchantHouse(g,rng,id,w,d,r,color,trim,palette,shutters,entrance,era){
  const z=d/2, h=2.866+rng()*.306, rise=r+.042
  const cross=id===1||id===5, step=entrance>0?-1:1
  const roof=palette===straw?paleClay:palette
  if(cross){
    workshop(g,w,d,h,color,trim,rng)
    wedge(g,color,0,h,0,w,rise,d)
    const shell=group(g,0,0,0,Math.PI/2)
    closeGables(shell,d,w,h,rise,color,trim)
    tiles(group(shell,0,h+.038,0),roof,d+.571,w+.59,rise,trim,rng)
    for(const s of [-1,1]){
      const wall=group(g,w*.5*s,0,0,s*Math.PI/2)
      halfTimber(wall,0,1.728,.044,d+.092,.145,trim)
      windowAt(wall,0,2.314,.042,.589,.638,rng,{shutters})
    }
  }else if(id===9||id===11){
    workshop(g,w,d,h,color,trim,rng)
    skirtRoof(g,roof,rng,[[h,w+.49,d+.462],[h+rise*.697,w-.059,d-.251],[h+rise,w*.519,.297]])
    for(let j=1;j<=3;j++){
      const wall=group(g,0,0,0,j*Math.PI/2)
      halfTimber(wall,0,1.728,j===2?z+.044:w/2+.044,j===2?w:d,.133,trim)
      windowAt(wall,0,2.315,j===2?z+.044:w/2+.044,.548,.579,rng,{shutters})
    }
  }else houseShell(g,w,d,h,rise,trim,color,roof,rng,true)
  door(g,entrance,z+.012,shutters)
  halfTimber(g,0,1.717,z+.067,w+.169,.151,trim)
  const dx=step*w*.207, divider=(dx+entrance)*.5
  windowAt(g,dx,.974,z+.029,w*.261,.641,rng,{shutters,flowers:id!==2})
  lamp(g,entrance-step*.473,1.173,z+.043)
  halfTimber(g,divider,.978,z+.054,.079,1.286,trim)
  for(const s of [-1,1]){
    const x=s*(w/2-.084)
    halfTimber(g,x,h*.5,z+.043,.117,h,trim)
    beam(g,trim,[x,h-.103,z+.069],[x-s*.376,h-.477,z+.069],.072)
    beam(g,trim,[x,1.797,z+.068],[x-s*.354,2.149,z+.068],.061)
    windowAt(g,s*w*.217,2.354,z+.047,.478,.671,rng,{flowers:id===5})
  }
  for(const x of [-.182,.182])halfTimber(g,x,(h+1.743)/2,z+.048,.096,h-1.736,trim)
  for(const s of [-1,1])beam(g,trim,[s*.182,1.845,z+.049],[-s*.182,h-.137,z+.049],.046)
  if(id===0||id===2){
    for(const x of [-w*.231,w*.231])dormer(g,x,h+.191,z+.074,.881,roof,trim,color,rng)
  }else if(cross){
    if(era===3)stairGable(g,w,z,h,rise,color,trim,rng)
    else windowAt(g,0,h+.377,z+.049,.563,.567,rng,{flowers:true})
  }else dormer(g,0,h+.211,z+.058,.812,roof,trim,color,rng)
  if(id===0||id===1)climbingRoses(g,step*(w*.5-.069),z+.056,h-.216,rng)
  if(id===2||id===5)stripedCanopy(group(g,dx,1.577,z+.306),1.273,.684,shutters)
  else if(era===2)flowerbox(g,step*w*.217,1.983,z+.138,.798,rng)
  if(id===5)flue(g,-.426,h+.168,-.316,rise+.25,rng,.378)
  if(id===11)roofLantern(g,0,h+rise,0,trim,.859,era===3)
  else flue(g,cross?.408:-w*.373,h+.215,-.29,rise+.23,rng,.438)
  if(era===3){
    balcony(g,0,1.734,z+.065,w*.814,trim,shutters,rng,id===9)
    if(id===0||id===2||id===9)roofLantern(g,id===2?.326:0,h+rise,-.038,trim,id===9?1.03:.896,id!==2)
    if(id===11){
      const wing=group(g,w*.435,0,-d*.303)
      littleTower(wing,rng,h+.613,.481,trim,color,verdigris,true)
    }
  }
  if(id===9||id===11)barrel(g,w*.377,0,z+.288,.843)
  else woodpile(group(g,step*.689,0,z+.316),rng,id===2?6:4)
}

function littleTower(g,rng,h,r,trim,color,roof,high){
  cyl(g,stone[0],0,.299,0,r,r*1.105,.59,8)
  courses(g,0,.54,r*1.099,r,4,rng,stone)
  cyl(g,color,0,h*.5+.218,0,r,r,h-.427,8)
  for(const y of [.539,h-1.039,h-.047])cyl(g,trim,0,y,0,r*1.134,r*1.091,.113,8)
  for(let i=0;i<8;i++){
    const p=group(g,0,0,0,i*tau/8)
    box(p,trim,0,(h+.509)*.5,r,.069,h-.508,.071)
    const wall=group(p,0,0,0,Math.PI/8)
    if(i%2===0||high)windowAt(wall,0,h-.563,r*.931,r*.44,.497,rng)
    if(i%2===0&&h>3.2)windowAt(wall,0,1.664,r*.926,r*.414,.473,rng,{glow:false})
  }
  const peak=h+(high?1.428:.928)
  cap(g,h-.046,peak,r+.22,.039,8,rng,roof,high?-.083:.017)
  if(high)pennant(g,0,peak-.041,0,'#923c2e')
  else ball(g,gold,0,peak,0,.078,.137,.078)
}

function roundLoft(g,rng,w,h,shutters,era){
  const radius=w/2,r=radius*.843,y=h+1.237
  cyl(g,stone[0],0,h/2,0,radius*.934,radius,h,24)
  courses(g,0,h,radius+.015,radius*.946,12,rng,stone)
  for(let i=0;i<8;i++){
    const wall=group(g,0,0,0,i*Math.PI/4)
    if(i===0)door(wall,0,radius,wood[2])
    else windowAt(wall,0,.949,radius*.982,.352,.433,rng,{flowers:i%2===1})
  }
  cap(g,h-.051,h+.331,radius+.185,r,3,rng,paleClay)
  cyl(g,cream,0,h+.711,0,r,r,.872,12)
  for(let j=0;j<12;j++){
    const p=group(g,0,0,0,j*tau/12)
    windowAt(p,0,y-.547,r*.971,.296,.468,rng,{glow:j%3!==1})
    box(p,wood[1],.278,y-.518,r*.963,.061,1.064,.048)
  }
  cyl(g,wood[0],0,y-.091,0,r+.115,r+.087,.168,12)
  cap(g,y-.038,y+1.398,r+.289,.131,10,rng,verdigris,.137)
  if(era===3){
    roofLantern(g,0,y+1.352,0,wood[1],1.098,true)
    balcony(g,0,h+.201,r-.023,1.366,wood[0],shutters,rng,true)
  }else ball(g,gold,0,y+1.437,0,.135,.239,.135)
}

// Additional rooms on the deep plots preserve the original workshop and
// loading door. Some customers commission a prospect tower, some a drying
// loft with a raised lantern, others a whole second gable.
function rearWing(g,rng,id,w,d,h,r,color,trim,palette,shutters,era,a){
  const side=({3:a,4:1,6:1,8:1,10:-1,12:-1,13:-1,14:1})[id]
  const x=side*(w/2-.168), z=-d*.5+.14
  const rise=Math.max(3.31,h+r+.398)+rng()*.277, high=era===3
  const wing=group(g,x,0,z,side*Math.PI/2)
  if(id===3||id===6||id===10){
    littleTower(wing,rng,rise+(high?.682:0),id===6?.553:.492,trim,color,id===3?verdigris:palette,high)
    return
  }
  const width=id===13?1.257:1.419,depth=1.168
  const wall=rise-.223+(high?.351:0)
  workshop(wing,width,depth,wall,id===12?wood[3]:color,trim,rng)
  for(let j=0;j<4;j++){
    const face=group(wing,0,0,0,j*Math.PI/2)
    const w=j%2?depth:width,z=(j%2?width:depth)/2
    halfTimber(face,0,wall-1.034,z+.059,w+.104,.137,trim)
    windowAt(face,0,wall-.577,z+.035,.537,.542,rng,{shutters:j===0?shutters:null})
    if(j===0){
      windowAt(face,0,1.073,z+.026,.517,.648,rng,{flowers:true})
      halfTimber(face,0,1.689,z+.041,w+.097,.113,trim)
      for(const s of [-1,1])beam(face,trim,[s*(w/2-.067),1.71,z+.044],[-s*(w/2-.067),wall-1.081,z+.044],.086)
    }
    for(const s of [-1,1]){
      beam(face,trim,[s*(w/2-.107),wall-.994,z+.046],[s*(w/2-.317),wall-.741,z+.046],.069)
      box(face,trim,s*(w/2-.043),wall-.536,z+.033,.078,1.103,.08)
    }
  }
  if(id===4||id===13){
    skirtRoof(wing,palette,rng,[[wall,width+.379,depth+.386],[wall+.299,width-.106,depth-.159],[wall+.953,.089,.086]])
    if(high){
      roofLantern(wing,0,wall+.914,0,trim,.822,id===13)
      balcony(wing,0,wall-1.033,depth/2,1.037,trim,shutters,rng)
    }
  }else{
    wedge(wing,color,0,wall,0,width,.937,depth)
    const roof=group(wing,0,0,0,Math.PI/2)
    closeGables(roof,depth,width,wall,.937,color,trim)
    tiles(group(roof,0,wall+.047,0),palette,depth+.561,width+.59,.937,trim,rng)
    if(high){
      stairGable(wing,width,depth/2,wall,.937,color,trim,rng)
      flue(wing,-.308,wall+.085,-.271,1.222,rng,.329)
    }else windowAt(wing,0,wall+.273,depth/2+.025,.284,.267,rng)
  }
}

function tradeWorks(g,type,rng,era){
  if(type==='market')marketHall(g,rng,era)
  if(type==='farm'||type==='mill')grainHouse(g,rng,era,type==='mill')
  if(type==='smithy')ironWorks(g,rng,era)
  if(type==='inn'&&era>=2){
    // The long open gallery belongs to the coaching rooms above the inn.
    balcony(g,.12,1.769,1.307,3.074,timbers[0],'#a3442b',rng)
    const wing=group(g,2.011,0,-1.028)
    const y=era===3?4.549:3.517
    littleTower(wing,rng,y,.62,timbers[0],plaster[1],verdigris,era===3)
  }
}

function grainHouse(g,rng,era,mill){
  // A covered weighing platform grows into a grain store. Stay behind
  // the sail plane and clear of the wagon doors and stacked straw bales.
  const p=group(g,mill?-1.363:1.433,0,mill?-.916:-.656,mill?-.252:.134)
  const w=1.317,d=1.214
  if(era===1){
    for(const x of [-.541,.541])for(const z of [-.492,.492])box(p,wood[1],x,.741,z,.083,1.504,.083)
    leanToRoof(p,1.51,1.391,1.402,.302,straw,rng)
    for(let i=0;i<4;i++)barrel(p,i%2?.25:-.25,0,i<2?.274:-.274,.798)
    return
  }
  const h=(mill?2.515:2.889)+(era===3?.863:0)
  if(mill){
    workshop(p,w,d,h,wood[2],timbers[0],rng)
    frontPanel(p,0,d/2,.89,1.403,timbers[0])
    windowAt(p,0,h-.604,d/2+.042,.526,.487,rng,{shutters:'#475554'})
    for(const s of [-1,1]){
      const end=group(p,s*w*.5,0,0,s*Math.PI/2)
      box(end,timbers[0],0,1.537,0,d+.177,.116,.148)
      windowAt(end,0,h-.562,.068,.615,.482,rng)
      beam(end,wood[1],[-.461,1.61,.035],[.461,h-.014,.035],.071)
    }
    skirtRoof(p,palettes[1],rng,[[h,w+.417,d+.417],[h+.493,w-.16,d-.142],[h+1.087,.394,.137]])
    if(era===3)roofLantern(p,0,h+1.042,0,wood[0],.851)
  }else{
    cyl(p,stone[1],0,h/2,0,.631,.69,h,16)
    courses(p,.035,h,.692,.639,Math.ceil(h/.172),rng,stone)
    for(const y of [.384,1.478,h-.821,h-.086])cyl(p,wood[0],0,y,0,.706,.726,.111,16)
    door(p,0,.688,wood[1],.521,1.219)
    for(let j=0;j<8;j++)windowAt(group(p,0,0,0,j*Math.PI/4),0,h-.472,.65,.244,.342,rng,{glow:false})
    cap(p,h-.05,h+1.108,.851,.042,8,rng,era===3?russet:straw,.052)
    if(era===3)pennant(p,0,h+1.065,0,'#984525')
  }
}

function ironWorks(g,rng,era){
  const p=group(g,.302,0,-.796)
  if(era===1){
    flue(p,0,1.922,0,1.475,rng,.519)
    return
  }
  // Brick-built furnace with flared skirt, iron ties and a second stack.
  const brick=['#644134','#874733','#954f3e','#ad6345','#b66d4a','#8f5441']
  const h=era===3?4.976:4.14
  cyl(p,brick[0],0,h*.5,0,.243,.598,h,12)
  courses(p,0,h,.601,.249,Math.ceil(h/.142),rng,brick)
  for(let j=0;j<5;j++){
    const r=.632-.087*j
    cyl(p,iron,0,j*h*.238,0,r,r+.013,.092,12)
  }
  cyl(p,brick[0],0,h+.025,0,.36,.316,.168,12)
  cyl(p,'#151512',0,h+.111,0,.257,.257,.019,12)
  for(let j=0;j<10;j++)box(group(p,0,0,0,j*tau/10),brick[1+j%4],0,h+.186,.266,.127,.214,.092)
  const point=new THREE.Object3D()
  point.position.y=h+.227
  point.userData.smoke=true
  p.add(point)
  if(era===3){
    const gantry=group(g,1.488,0,-.193)
    for(const s of [-1,1]){
      box(gantry,iron,s*.317,1.664,0,.087,3.338,.113)
      beam(gantry,iron,[s*.303,2.142,0],[-s*.303,3.203,0],.065)
    }
    box(gantry,wood[1],0,3.308,0,.864,.118,.837)
    flue(gantry,0,2.976,0,1.449,rng,.511)
  }
}

function marketHall(g,rng,era){
  const p=group(g,0,0,-1.492)
  for(const s of [-1,1]){
    for(const k of [-1,1]){
      const post=group(p,s*1.033,0,k*.534)
      box(post,stone[1],0,.137,0,.283,.268,.29)
      box(post,walnut,0,1.156,0,.136,1.891,.137)
      box(post,wood[3],0,1.926,0,.229,.127,.228)
      beam(post,wood[2],[0,1.471,0],[-s*.458,1.992,0],.091)
      beam(post,wood[2],[0,1.621,0],[0,1.998,-k*.32],.087)
    }
    box(p,walnut,0,2.052,s*.538,2.651,.168,.182)
    lamp(p,1.033*s,1.446,.607)
  }
  if(era===1){
    stripedCanopy(group(p,0,2.241,0),2.729,1.668,'#97452c',13)
    return
  }
  const roof=era===2?russet:verdigris
  const h=era===2?2.209:3.206
  if(era===3){
    box(p,cream,0,2.633,0,2.409,1.106,1.282)
    for(let i=0;i<4;i++){
      const wall=group(p,0,0,0,i*Math.PI/2)
      const z=i%2?1.207:.647, w=i%2?1.273:2.398
      box(wall,wood[0],0,2.146,z,w+.137,.117,.128)
      box(wall,wood[0],0,3.107,z,w+.148,.137,.114)
      const bays=i%2?1:3
      for(let j=0;j<bays;j++){
        const x=w*((j+.5)/bays-.5)
        windowAt(wall,x,2.617,z+.028,.493,.611,rng)
        halfTimber(wall,x+w/(bays*2),2.638,z+.041,.093,1.061,wood[1])
      }
    }
    balcony(p,0,2.096,.661,2.318,wood[1],'#944838',rng)
  }
  skirtRoof(p,roof,rng,[[h,2.994,1.857],[h+.191,2.45,1.438],[h+.919,1.531,.151]])
  if(era===3)roofLantern(p,0,h+.852,0,wood[0],.909,true)
  else for(const s of [-1,1])pennant(p,s*.646,h+.92,0,'#913f28')
}
