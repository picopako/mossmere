import * as T from 'three'
import {Batch, rng, tint, TAU, PI, clamp, smooth, vec} from './geometry.js'

export const {sin,cos,abs,min,max,hypot,floor}=Math
export const brass=0xbf8647, gold=0xffce73, bronze=0x86552c, ink=0x263041, pale=0xb4b4a8, ash=0x697383, stone=0x878b89, lapis=0x316172, cyan=0x6efce9, warm=0xffbe55, moss=0x4a754a, plum=0x875292
const geo={
  pillar:new T.CylinderGeometry(1,1,1,16),
  pin:new T.CylinderGeometry(0,1,1,7),
  cap:new T.CylinderGeometry(.7,1,1,8),
  tube:new T.CylinderGeometry(1,1,1,5,1,true),
  crystal:new T.CylinderGeometry(.78,1,1,5),
  gem:new T.IcosahedronGeometry(1,0)
}
const matrix=new T.Matrix4(), quat=new T.Quaternion(), scale=vec(), pos=vec()
const axis=vec(0,1,0)
export function shaft(b,c,a,d,r,ry=r){
  const dir=vec(d[0]-a[0],d[1]-a[1],d[2]-a[2]),l=dir.length()
  if(l<.0001)return
  quat.setFromUnitVectors(axis,dir.normalize())
  matrix.compose(pos.set((a[0]+d[0])/2,(a[1]+d[1])/2,(a[2]+d[2])/2),quat,scale.set(r,l,ry))
  b.add(geo.tube,c,matrix)
}
export function hoop(b,c,x,y,z,r,t=.04,n=40,flat=false){
  let point=i=>[x+r*cos(i*TAU/n),y+(flat?0:r*sin(i*TAU/n)),z+(flat?r*sin(i*TAU/n):0)]
  for(let i=0;i<n;i++)shaft(b,c,point(i),point(i+1),t)
}
export function disk(b,c,x,y,z,r,h){b.shape(geo.pillar,c,x,y,z,r,h,r)}
export function tip(b,c,x,y,z,r,h){b.shape(geo.pin,c,x,y,z,r,h,r)}
export function facet(b,c,x,y,z,r,h=r,d=r){b.shape(geo.gem,c,x,y,z,r,h,d)}

// The warm light of every brazier is baked into its surrounding masonry, so
// even long colonnades cost the renderer a single lighting pass.
function illuminate(b,lights){
  const {p,c,n}=b
  for(const [x,y,z,col,r,amount] of lights){
    const color=new T.Color(col),inv=1/(r*r)
    for(let i=0;i<p.length;i+=3){
      const a=x-p[i], d=y-p[i+1], e=z-p[i+2]
      const distance=(a*a+d*d+e*e)*inv
      if(distance>1)continue
      const l=(a*n[i]+d*n[i+1]+e*n[i+2])/Math.sqrt(.01+distance*r*r)
      const f=(.16+.84*max(0,l))*(1-distance)**2*amount/(1+distance*12)
      c[i]+=(c[i]+.22)*color.r*f
      c[i+1]+=(c[i+1]+.22)*color.g*f
      c[i+2]+=(c[i+2]+.22)*color.b*f
    }
  }
}
function attach(b,host,m){
  const o=b.mesh(m,false)
  o.receiveShadow=m.isMeshLambertMaterial===true
  host.add(o)
  return o
}
export class Mason{
  constructor(world,root,name){
    this.world=world;this.root=root;this.r=rng(world.seed+'-'+name)
    this.b=new Batch();this.g=new Batch();this.lights=[]
  }
  tone(c,k=.78,range=.43){return tint(c,k+this.r()*range)}
  pick(a){return a[floor(this.r()*a.length)]}
  finish(){
    illuminate(this.b,this.lights)
    if(this.b.p.length)attach(this.b,this.root,this.world.rock).castShadow=true
    if(this.g.p.length)attach(this.g,this.root,this.world.luminous)
  }
  light(x,y,z,c,r,k=1.7,halo=.95){
    this.lights.push([x,y,z,c,r,k])
    if(halo)this.world.glows.push([x+this.root.position.x,y+this.root.position.y,z+this.root.position.z,c,halo,this.r()*TAU])
  }
  // Rotate only newly added vertices. Repeated architectural details stay batched.
  at(x,y,z,a,draw){
    const {b,g}=this,ib=b.p.length,ig=g.p.length,il=this.lights.length,ih=this.world.glows.length
    draw()
    const C=cos(a),S=sin(a)
    function shift(o,start){
      for(let i=start;i<o.p.length;i+=3){
        const X=o.p[i],Z=o.p[i+2],nx=o.n[i],nz=o.n[i+2]
        o.p[i]=x+C*X+S*Z;o.p[i+1]+=y;o.p[i+2]=z-S*X+C*Z
        o.n[i]=C*nx+S*nz;o.n[i+2]=-S*nx+C*nz
      }
    }
    shift(b,ib);shift(g,ig)
    const shiftLight=(l,ox=0,oz=0)=>{
      const X=l[0]-ox,Z=l[2]-oz
      l[0]=x+C*X+S*Z+ox;l[1]+=y;l[2]=z-S*X+C*Z+oz
    }
    for(let i=il;i<this.lights.length;i++)shiftLight(this.lights[i])
    for(let i=ih;i<this.world.glows.length;i++)shiftLight(this.world.glows[i],this.root.position.x,this.root.position.z)
  }
  mobile(x,y,z,draw,tick){
    const b=new Batch(),g=new Batch(),o=new T.Group()
    o.position.set(x,y,z);this.root.add(o)
    draw(b,g)
    if(b.p.length)attach(b,o,this.world.rock)
    if(g.p.length)attach(g,o,this.world.luminous)
    this.world.ticks.push(t=>tick(o,t))
    return o
  }
  lamp(x,y,z,size=1,magic=false){
    const {b,g}=this,c=magic?cyan:warm
    b.cyl(ink,x,y+.09*size,z,.193*size,.18*size,.193*size)
    b.cyl(brass,x,y+.187*size,z,.227*size,.06*size,.227*size)
    b.cyl(bronze,x,y+.385*size,z,.085*size,.385*size,.085*size)
    b.shape(geo.cap,brass,x,y+.595*size,z,.216*size,.21*size,.216*size,0,PI)
    b.cyl(gold,x,y+.704*size,z,.245*size,.045*size,.245*size)
    for(let i=0;i<5;i++){
      const a=i*TAU/5,r=.09*size
      tip(g,i===0?0xfff9c8:c,x+r*sin(a),y+(.84+this.r()*.086)*size,z+r*cos(a),size*.097,(.315+this.r()*.218)*size)
    }
    this.light(x,y+.93*size,z,c,3.65*size,4.6,1.36*size)
  }
  pillar(x,y,z,h=2.8,w=.39,broken=false){
    const b=this.b
    b.box(ash,x,y+.113,z,w*2.54,.226,w*2.54)
    b.box(this.tone(pale),x,y+.285,z,w*2.24,.144,w*2.24)
    b.cyl(ink,x,y+.375,z,w*1.129,.105,w*1.129)
    const n=max(1,Math.round((h-.51)/.48))
    for(let i=0;i<n;i++){
      const H=(h-.508)/n,r=w*(.87+.05*this.r())
      b.cyl(this.tone(i===n-1&&broken?ash:stone),x,y+.41+(i+.5)*H,z,r,H-.008,r,PI/8+(this.r()-.5)*.087)
    }
    if(broken){this.ivy(x,y+h-.1,z+w*.6,.68,.8);return}
    for(let i=0;i<4;i++){
      const a=PI*.25+PI*.5*i
      b.cyl(this.tone(pale,.6),x+.82*w*cos(a),y+h*.5+.098,z+.82*w*sin(a),w*.21,h-.57,w*.21)
    }
    b.cyl(brass,x,y+.512,z,w*1.012,.087,w*1.012)
    b.cyl(brass,x,y+h-.234,z,w*1.019,.087,w*1.019)
    b.box(pale,x,y+h-.085,z,w*2.201,.178,w*2.201)
    b.box(ash,x,y+h+.048,z,w*2.53,.099,w*2.53)
  }
  arch(x,y,z,w,h,thick=.28,depth=.56,colour=stone){
    const {b}=this,k=max(6,Math.round(w*2.3))
    for(const s of [-1,1]){
      let last
      for(let i=0;i<=k;i++){
        const t=i/k
        const X=x+s*w*.5*(1-t*t),Y=y+h*(t*1.48-.48*t*t)
        if(i){
          const dx=X-last[0],dy=Y-last[1],a=Math.atan2(dy,dx)
          b.box(this.tone(colour,.92,.27),(X+last[0])/2,(Y+last[1])/2,z,hypot(dx,dy)+.018,thick,depth,0,0,a)
          for(const j of [-1,1])b.box(i===k?gold:brass,(X+last[0])/2,(Y+last[1])/2,z+j*depth*.514,hypot(dx,dy)+.048,.051,.044,0,0,a)
        }
        last=[X,Y]
      }
    }
    b.box(pale,x,y+h,z,thick*1.37,thick*1.37,depth*1.23,0,0,PI*.25)
    b.box(brass,x,y+h,z+depth*.656,thick*.93,thick*.93,.088,0,0,PI*.25)
  }
  ivy(x,y,z,w,h){
    const {b,r}=this
    for(let j=0;j<max(2,w*3);j++){
      const dx=x+(r()-.5)*w,len=h*(.55+.45*r()),a=r()*TAU
      let px=dx
      for(let i=0;i<len;i+=.164){
        const X=dx+sin(i*5+a)*.077
        shaft(b,0x3a5830,[px,y-i+.14,z],[X,y-i,z+.023],.015)
        for(const s of [-1,1])b.dot(this.tone(this.pick([moss,0x698442,0x3a7153])),X+s*.075,y-i,z+.049,.087,.146,.052,0,.2,s*.6)
        px=X
      }
    }
  }
  crystals(x,y,z,n=5,h=1,c=cyan){
    const {b,g,r}=this
    for(let i=0;i<n;i++){
      const a=TAU*i/n+.3,l=i?h*(.27+.48*r()):h,w=l*(.136+r()*.064)
      const dx=x+(i?h*.272:0)*cos(a),dz=z+(i?h*.272:0)*sin(a),lean=i?.27+r()*.48:.07
      const ux=cos(a)*sin(lean),uz=sin(a)*sin(lean),uy=cos(lean)
      const q=new T.Quaternion().setFromUnitVectors(axis,vec(ux,uy,uz))
      const put=(target,geometry,color,d,s,radius)=>{
        matrix.compose(pos.set(dx+ux*d*l,y+uy*d*l,dz+uz*d*l),q,scale.set(radius,s*l,radius))
        target.add(geometry,color,matrix)
      }
      put(b,geo.crystal,tint(c,.68),.295,.71,w)
      put(g,geo.pin,this.tone(c,.56,.48),.811,.34,w*.788)
      shaft(g,tint(c,.72),[dx+w*.62,y,dz+w*.55],[dx+ux*l*.62+w*.52,y+uy*l*.62,dz+uz*l*.62+w*.422],.012)
    }
    this.light(x,y+.68*h,z,c,h*1.8,1.35,h*.61)
  }
  moss(x,y,z,r){
    for(let i=0;i<6;i++){
      const a=this.r()*TAU,k=r*(.21+this.r()*.49)
      facet(this.b,this.tone(this.pick([moss,0x658448,0x446549])),x+.59*r*cos(a),y,z+.59*r*sin(a),k,.095+k*.19,k*.67)
    }
  }
  dial(x,y,z,r,c,lit=true){
    const {b,g}=this
    disk(b,ink,x,y+.032,z,r,.069)
    disk(b,lapis,x,y+.071,z,.895*r,.045)
    hoop(b,brass,x,y+.091,z,.96*r,.061,32,true)
    hoop(lit?g:b,c,x,y+.105,z,.691*r,.021,32,true)
    for(let i=0;i<24;i++){
      const a=TAU*i/24
      b.box(i%3?brass:gold,x+sin(a)*r*.832,y+.105,z+cos(a)*r*.832,.051,.042,r*(i%3?.086:.19),a)
      if(i%3===0)b.box(gold,x+sin(a)*r*.427,y+.104,z+cos(a)*r*.427,.038,.046,r*.472,a)
    }
    disk(b,brass,x,y+.121,z,.235*r,.042)
    disk(lit?g:b,c,x,y+.148,z,.13*r,.035)
  }
}

export function stoneMaterial(seed){
  const n=256,r=rng(seed+'gossamer'),f=new Float32Array(n*n)
  for(let k=4;k<=n;k*=2){
    const grid=Float32Array.from({length:k*k},()=>r()-.5)
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const a=x*k/n,b=y*k/n,u=a%1,v=b%1,i=floor(a),j=floor(b),l=(i+1)%k,h=(j+1)%k
      f[x+y*n]+=((1-u)*grid[i+k*j]+u*grid[l+k*j])*(1-v)+((1-u)*grid[i+k*h]+u*grid[l+k*h])*v
    }
  }
  const bytes=new Uint8Array(n*n*4)
  for(let i=0;i<f.length;i++)bytes.set([clamp(125+f[i]*78,0,255),r()*255,128,255],i*4)
  const tex=new T.DataTexture(bytes,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.needsUpdate=true
  const m=new T.MeshLambertMaterial({vertexColors:true})
  m.onBeforeCompile=s=>{
    s.uniforms.surface={value:tex}
    s.vertexShader='varying vec3 slab;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n slab=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 slab; uniform sampler2D surface;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 coord=vec2(slab.x+.58*slab.y,slab.z-.77*slab.y);
      vec2 grit=texture2D(surface,coord*.238).rg-.5;
      float fissure=texture2D(surface,coord*.067).r-.5;
      diffuseColor.rgb*= (.99+grit.x*.97+grit.y*.24+fissure*.43)*mix(.31,1.,smoothstep(-4.,.6,slab.y));
    `)
  }
  m.addEventListener('dispose',()=>tex.dispose())
  return m
}
