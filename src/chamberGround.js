// The stonework follows the shoreline. At a landing the quay always reaches
// the entire first tread, even where the generator bites into the coastline.
import {TAU,PI,rng,tint} from './geometry.js'
import {sin,cos,abs,min,max,hypot,brass,bronze,ash,facet,shaft} from './underStone.js'

const paving={
 gate:[0xa69885,0x9d937e,0x98816a,0x78675d],
 font:[0x4b9493,0x488882,0x617f8f,0x438481],
 garden:[0x5b7862,0x51705b,0x506658,0x5b735e],
 archive:[0xba8550,0x996344,0x73483c,0x805638],
 vault:[0xa86f43,0x78513e,0xbf905b,0xaf855d],
 orrery:[0x495276,0x495b79,0x343b62,0x3c5374],
 heart:[0x363344,0x3c333e,0x5c4547,0x584349]
}
const accents={gate:0xb69863,font:0x93c9ad,garden:0x547056,archive:0xb18146,vault:0xda9d3f,orrery:0xe7bb81,heart:0x8b4e3d}
const natural=new Set(['garden','font','heart'])
const ray=(a,r)=>[r*sin(a),r*cos(a)]
const along=(A,B,q)=>[A[0]+(B[0]-A[0])*q,A[1]+(B[1]-A[1])*q]
const raise=(p,y)=>[p[0],y,p[1]]
function tile(b,colour,normal,...points){
 const c=colour.isColor?colour:tint(colour),k=b.p.length/3
 for(const p of points){b.p.push(...p);b.n.push(...normal);b.c.push(c.r,c.g,c.b)}
 b.i.push(k,k+1,k+2)
 if(points.length===4)b.i.push(k,k+2,k+3)
}
function edge(b,a,d,y1,y2,c){
 const sx=d[0]-a[0],sz=d[1]-a[1],n=hypot(sx,sz)
 if(n<.001)return
 tile(b,c,[-sz/n,0,sx/n],raise(a,y2),raise(a,y1),raise(d,y1),raise(d,y2))
}
function surface(b,p,q,l,u,y,c){
 const a=along([0,0],p,l),d=along([0,0],p,u),e=along([0,0],q,u),f=along([0,0],q,l)
 const pts=[raise(a,y),raise(d,y),raise(e,y)]
 if(l>0)pts.push(raise(f,y))
 tile(b,c,[0,1,0],...pts)
}
// Four different construction traditions. The square halls use chamfered
// ashlar. The well and grotto follow a natural fracture. The high court has
// scalloped chapels and the hearth fractures along a set of mineral veins.
export function footprint(seed,id,radius,exits=[]){
 const r=rng(seed+'-bedrock-'+id)
 const phase=r()*TAU,q=r()*TAU,skew=(r()-.5)*.21
 const sample=a=>{
  const X=sin(a),Z=cos(a),x=abs(X),z=abs(Z),k=sin(a*3+phase),j=sin(a*5+q)
  const landing=exits.some(e=>cos(a-e)>.919)
  let size
  switch(id){
   case 'gate':size=max(min(.699/x,1.082/z),min(1.171/x,.63/z))+.041*k;break
   case 'font':size=.93+.071*j+.116*k-.061*X+.026*sin(a*11+phase);break
   case 'archive':size=min((1-.129*X)/x,(.91-.153*Z)/z,1.53/(x+z))+.085*k;break
   case 'orrery':size=.933+.102*cos(5*a+skew)+.093*cos(2*a)-.102*Z;break
   case 'vault':size=min(1.074/x,.965/z,1.55/(x+z))-.09*Z+.09*cos(a*6+skew);break
   case 'garden':size=.963+.154*k+.108*j+.068*cos(11*a+skew)+.046*X;break
   case 'heart':size=.93+.106*j+.086*k+.117*cos(9*a+phase);break
   default:size=1
  }
  // Room seal, outer piers, shelf backs and stair sockets.
  if(Z>.81)size=max(size,.975)
  if(id==='gate'&&Z>.906)size=.894/Z
  if(id==='orrery'&&Z<.19)size=max(size,.956)
  if(id==='archive'&&(X<-.15||Z<-.45))size=max(size,.968)
  return {a,open:landing||id==='gate'&&Z>.76||id==='archive'&&cos(a-1.201)>.95,
   r:radius*min(1.202,max(landing?.978:.794,size))}
 }
 const n=id==='gate'?32:id==='heart'?36:id==='orrery'?40:id==='vault'?24:48
 return Array.from({length:n},(_,k)=>sample(k*TAU/n))
}
// Lay oak planks or dressed stone between intersections with the outline.
// Paired rows start half a block apart, leaving the cut ends against the wall.
function courses(m,id,rim,R){
 const {b,r}=m
 const timber=id==='archive',jewel=id==='vault'
 const size=timber?.263:jewel?.584:.49,step=timber?1.841:jewel?size:.845
 const points=rim.map(p=>ray(p.a,p.r))
 const span=z=>{
  const cuts=[]
  for(let i=0;i<points.length;i++){
   const [u,v]=points[i],[x,y]=points[(i+1)%points.length]
   if((v<z)!==(y<z))cuts.push(u+(x-u)*(z-v)/(y-v))
  }
  const left=cuts.filter(n=>n<0),right=cuts.filter(n=>n>0)
  return left.length&&right.length?[max(...left),min(...right)]:[0,0]
 }
 const n=Math.ceil(R*1.202/size)
 for(let j=-n;j<=n;j++){
  const z=j*size
  const a=span(z-size*.495),d=span(z+size*.495),f=span(z)
  const left=max(a[0],d[0],f[0]),right=min(a[1],d[1],f[1])
  if(right-left<.21)continue
  const shift=(!jewel&&j%2)?.5:0
  let i=Math.floor(left/step-shift)
  let x=left
  while(x<right){
   const end=min(right,(++i+shift)*step)
   const w=end-x,c=(end+x)*.5
   if(w>.052){
    const colour=jewel?(i+j)%2?0xb58351:0x924b3e:m.pick(paving[id])
    const top=.005*r()
    b.box(m.tone(colour,.86,.282),c,top-.042,z,w-.013,.084,size-.012)
    if(timber&&w>.71){
     const grain=m.tone(0x452b22)
     for(let k=0;k<2;k++)b.box(grain,c+(r()-.5)*w*.31,top+.001,z+(k-.5)*.131,.3*w+r()*.27*w,.004,.01)
     for(const side of [-1,1])b.box(bronze,c+side*(w*.5-.08),top+.002,z,.037,.011,.037)
    }
    if(jewel&&w>.35)b.box(brass,end,top+.012,z+.5*size,.114,.033,.114,PI*.25)
   }
   x=end
  }
 }
}
export function chamberFloor(m,id,exits){
 const {b,r,world}=m,[,Y,,R]=world.sites[id]
 const rim=footprint(world.seed,id,R,exits)
 const d=Y-(world.abyss??-3.08)+.36
 const shore=natural.has(id),cols=paving[id]||paving.gate,gilt=accents[id]||brass
 const bands=id==='garden'?6:id==='font'?13:9
 const plinth=id==='vault'||id==='gate'
 const coursesFloor=plinth||id==='archive'
 if(coursesFloor)courses(m,id,rim,R)
 for(let i=0;i<rim.length;i++){
  const curr=rim[i],next=rim[(i+1)%rim.length],a=curr.a
  const p=ray(a,curr.r),q=ray(next.a,next.r),mid=along(p,q,.5)
  const [x,z]=mid,w=hypot(p[0]-q[0],p[1]-q[1])
  const theta=Math.atan2(p[1]-q[1],q[0]-p[0])
  const buried=shore?-.26:-.134
  surface(b,p,q,0,1,-.035,coursesFloor?m.tone(cols[3],.58,.147):id==='garden'?0x47583c:0x37323b)
  // Insets never cross joints. A fine dark reveal gives separate flagstones.
  if(!coursesFloor)for(let tier=0;tier<bands;tier++){
   const l=tier/bands,u=(tier+1)/bands,inner=tier===0?0:l+.0018
   const spacing=.006/(l+.08),e=along(p,q,spacing),f=along(p,q,1-spacing)
   let colour=m.pick(cols)
   if(id==='orrery'&&(tier===bands-2||tier===3))colour=i%2?0xd4a563:0x997642
   if(id==='font'&&tier>5&&(tier+2*i)%5===1)colour=i%3?0xa5cab1:0xdab771
   if(id==='heart'&&tier>2&&(i%4===0||i%7===0))colour=0xa0533d
   const y=-.009+r()*.013
   surface(b,e,f,inner,u-.0018,y,m.tone(colour,.858,.276))
   edge(b,[e[0]*u,e[1]*u],[f[0]*u,f[1]*u],-.04,y,0x28242c)
  }
  edge(b,p,q,buried,.001,m.tone(gilt,.64,.31))
  edge(b,p,q,-d,buried,m.tone(id==='heart'?0x422738:id==='garden'?0x2d4f4a:0x354355))
  if(shore){
   // Broken sheer strata underneath the water gardens. Set back the upper
   // lithic faces so that bridge feet and the archivist's chute stay clear.
   const col=id==='garden'?0x3b5852:id==='font'?0x435c63:0x433247
   const size=.42+.49*r(),h=.42+d*(.54+.41*r())
   const y=curr.open?-.129:-.069+.084*r()
   b.pole(m.tone(col),x*.97,y-h/2,z*.97,size,h,size*.733,a,.06*r(),.09*r())
   facet(b,m.tone(col,1.11,.36),x*.97,y-.097,z*.97,size,.138,size*.79)
   if(id==='heart'&&!curr.open&&i%2===0){
    const height=.46+r()*1.968
    b.pole(m.tone(0x593642),x,.27*height,z,.388,height,.413,a,.127*sin(a),.127*sin(a+2))
    b.rock(m.tone(0x874c45),x,.77*height,z,.31,.17,.32)
   }
   if(id==='garden'){
    const t=.495+.382*r()
    facet(b,m.tone(m.pick(cols)),x*t,-.035,z*t,.325+.297*r(),.069+.064*r(),.47+.24*r())
   }
   if(curr.open||next.open)continue
   if(id!=='heart'&&r()<.71)m.moss(x*.967,.052,z*.967,.27+r()*.369)
   if(id==='garden'&&i%2===1)m.ivy(x,.03,z,.52,.7+r()*2.21)
   if(id==='font'&&i%3===0){
    const s=.38+r()*.48
    m.crystals(x,-.14,z,3,s,r()<.5?0x66cda9:0x58c6cb)
   }
  }else{
   const apron=id==='archive'?0x583838:id==='orrery'?0x404967:0x615659
   const depth=id==='archive'?.252:.44
   b.box(m.tone(apron),x,-.294,z,w+.064,.396,depth,theta)
   b.box(m.tone(gilt),x,-.157,z,w+.032,.068,depth+.108,theta)
   if(i%2===0||plinth){
    const width=id==='orrery'?.321:.426+.128*r()
    if(id==='archive'){
     const timber=m.tone(0x573632)
     b.box(timber,x,-d*.5,z,.198,d,.198,theta)
     shaft(b,timber,[x,-1.97,z],[q[0],-.466,q[1]],.074)
     b.box(bronze,x,-.675,z,.218,.204,.219,theta)
    }else{
     b.pole(m.tone(apron),x,-d*.5-.058,z,width,d,width*.96,theta)
     b.cyl(m.tone(ash),x,-.617,z,width*1.049,.179,width*1.049,theta)
     if(id==='orrery')shaft(b,brass,[x,-1.376,z],[x*1.044,-.567,z*1.044],.068)
    }
   }
   if(curr.open||next.open)continue
   if(id==='archive'){
    b.box(m.tone(0x73483c),x,.121,z,.113,.379,.116,theta)
    if(i%4===3)m.ivy(x,.029,z,.41,.45+r())
   }else if(id==='orrery'){
    b.box(m.tone(0x566681),x,.113,z,w+.024,.272,.211,theta)
    b.box(brass,x,.261,z,w+.036,.041,.256,theta)
   }else{
    b.box(m.tone(id==='gate'?ash:0x9c735b),x,.072,z,w-.027,.247,.288,theta)
    if(i%3===0)b.box(gilt,x,.224,z,.244,.091,.31,theta)
   }
  }
 }
}
