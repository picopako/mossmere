// The rooftop nocturnal at Starfall Tower. Its three pinions run at
// different rates, but a cam on each one seats at the tenth evening bell.
// The entire animation is a function of town time, including the stardust.
import * as T from 'three'
import {Batch,TAU,rng,smooth} from './geometry.js'

const {sin,cos,PI,abs,pow}=Math
const brass=0xe4a34b, light=0xffda87, burnish=0x965426, copper=0xc6723c,
  lapis=0x142944, teal=0x35acbb, ivory=0xf7ebcb,
  silver=0xa9cfe4, purple=0x785084, bronze=0x58301b
const stone=new T.IcosahedronGeometry(1,2)

export function alignment(time){
  const hour=((time*24+8)%24+24)%24
  const h=hour-22
  const gathering=smooth(-1.17,-.13,h)*smooth(1.12,.39,h)
  const wings=smooth(-.42,.015,h)*smooth(.98,.46,h)
  const flash=smooth(.26,0,abs(h))
  return {h,gathering,wings,flash}
}

class Brasswork extends Batch{
  ring(c,x,y,z,r,t,n=48,ry=0,rx=0){
    this.shape(new T.TorusGeometry(r,t,6,n),c,x,y,z,1,1,1,ry,rx)
  }
  turn(c,x,y,z,profile,n=24){
    const p=profile.map(([r,t])=>new T.Vector2(r,t))
    this.shape(new T.LatheGeometry(p,n),c,x,y,z,1)
  }
  radial(c,r,a,w,h,z=.036,d=.017){
    this.box(c,sin(a)*r,cos(a)*r,z,w,h,d,0,0,-a)
  }
  seg(c,a,b,r){
    this.beam(c,...a,...b,r)
  }
  curve(c,points,r,n=16){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    this.shape(new T.TubeGeometry(path,n,r,6,false),c,0,0,0,1)
  }
  jewel(c,x,y,z,rx,ry,rz,angle=0){
    this.dot(c,x,y,z,rx,ry,rz,0,0,angle)
  }
  flower(x,y,z,r,c=brass){
    this.ring(c,x,y,z,r*.71,r*.077,16)
    for(let j=0;j<8;j++){
      const a=j*PI/4
      this.jewel(j%2?c:light,x+r*.61*sin(a),y+r*.61*cos(a),z+.009,r*.116,r*(j%2?.39:.706),r*.12,-a)
    }
    this.puff(c,x,y,z+.019,r*.29)
    this.jewel(teal,x,y,z+.038,r*.19,r*.21,r*.17)
  }
  attach(parent,mat){
    const part=this.mesh(mat,false)
    part.receiveShadow=false
    parent.add(part)
    return part
  }
}

function metalFinish(){
  // A broad cool reflection and a fine warm glint over the dark enamel.
  // The local crystal illuminates the brass at night without a scene light.
  const mat=new T.MeshPhongMaterial({vertexColors:true,shininess:34,specular:0x9c7852})
  const lit={value:.22}
  mat.onBeforeCompile=s=>{
    s.uniforms.magic=lit
    s.fragmentShader='uniform float magic;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float fres=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),2.);
      float edge=pow(abs(dot(normal,normalize(vec3(-.3,.73,.59)))),12.);
      outgoingLight+=diffuseColor.rgb*(.17+magic*.31+edge*.54);
      outgoingLight+=fres*vec3(.055,.139,.179)*(.3+magic);
      #include <opaque_fragment>`)
  }
  return {mat,lit}
}

// A fixed outer meridian with a blue enamel limb, silver vernier marks,
// repoussé flower settings, and tapered scrolls on the two trunnions.
function meridian(root,material,accent){
  const b=new Brasswork()
  b.turn(bronze,0,-1.252,0,[[.146,0],[.164,.067],[.249,.102],[.247,.155],[.188,.192],[.287,.223],[.252,.304],[.09,.322]])
  b.turn(brass,0,-1.249,0,[[.17,.021],[.188,.055],[.151,.067],[.251,.093],[.252,.121],[.213,.136],[.184,.169],[.296,.205],[.296,.222],[.256,.23]])
  b.turn(lapis,0,-1.249,0,[[.268,.222],[.236,.276],[.224,.306]])
  for(let i=0;i<18;i++){
    const a=i*TAU/18
    b.dot(i%2?light:teal,.275*sin(a),-.998,.275*cos(a),.019,.032,.019)
  }
  b.ring(bronze,0,0,-.018,.983,.068,80)
  b.ring(lapis,0,0,.025,.986,.048,80)
  b.ring(brass,0,0,.033,1.043,.025,80)
  b.ring(light,0,0,.05,.927,.013,80)
  b.ring(burnish,0,0,.048,1.019,.014,80)
  b.ring(light,0,0,.058,1.024,.006,80)
  for(let i=0;i<144;i++){
    const a=i*TAU/144
    b.radial(i%3?brass:ivory,.982,a,i%3?.007:.012,i%3?.026:.056,.077,.009)
    if(i%12===0){
      b.radial(brass,.986,a,.083,.103,.083,.029)
      b.jewel(i%36?accent:ivory,.985*sin(a),.985*cos(a),.106,.035,.07,.028,-a)
      b.puff(light,.914*sin(a),.914*cos(a),.08,.017)
    }else if(i%6===0)b.dot(light,1.04*sin(a),1.04*cos(a),.075,.022,.022,.018)
  }
  for(const side of [-1,1]){
    const turn=(path,z=0)=>path.map(([x,y])=>[x*side,y,z])
    b.curve(burnish,turn([[.078,-1.172],[.534,-1.057],[.94,-.765],[1.171,-.202],[1.185,.07]]),.036)
    b.curve(light,turn([[.115,-1.151],[.572,-.998],[.956,-.673],[1.14,-.203],[1.162,.02]],.025),.009)
    b.curve(brass,turn([[.153,-1.057],[.54,-1.173],[.866,-1.056],[.875,-.895],[.755,-.876],[.744,-.951],[.807,-.96]],.014),.019,24)
    b.curve(light,turn([[.27,-1.071],[.554,-1.114],[.659,-1.025],[.592,-.937],[.551,-.983]],.012),.011)
    b.curve(brass,turn([[1.088,-.426],[1.34,-.247],[1.414,.104],[1.268,.247],[1.194,.166],[1.239,.106],[1.282,.137]],.014),.023,24)
    b.curve(light,turn([[1.014,-.68],[1.235,-.441],[1.397,-.164],[1.322,-.098],[1.295,-.16]],.017),.012)
    b.curve(copper,turn([[1.057,.016],[1.131,.368],[1.004,.645],[.841,.687],[.839,.61],[.903,.615]],-.032),.016)
    for(let j=0;j<5;j++){
      const a=(j+1)*.117+.79
      b.jewel(j%2?copper:brass,side*1.088*sin(a),1.088*cos(a),.004,.02,.065,.021,-side*a)
    }
    b.seg(brass,[side*.885,0,0],[side*1.227,0,0],.039)
    b.puff(burnish,side*1.127,0,0,.101)
    b.flower(side*1.14,0,.086,.13)
    for(let j=0;j<2;j++){
      const u=side*(1.251+j*.146),v=-.311+j*.398
      b.seg(brass,[u,v,0],[u,v-.295,0],.0065)
      b.puff(light,u,v-.309,0,.028)
      b.dot(accent,u,v-.384,0,.043,.082,.043)
      b.dot(light,u,v-.469,0,.022,.034,.022)
    }
  }
  // The crown is an open crescent on a real tapered pedestal.
  b.turn(brass,0,1.017,0,[[.049,0],[.071,.058],[.039,.091],[.063,.117],[.045,.13]],12)
  const moon=[]
  for(let i=0;i<=20;i++){
    const a=.85+(TAU-1.7)*i/20
    moon.push([.159*sin(a),1.27+.159*cos(a),0])
  }
  for(let i=0;i<20;i++){
    const radius=.007+.037*pow(sin((i+.5)*PI/20),1.4)
    b.seg(i%3===0?light:brass,moon[i],moon[i+1],radius)
    b.puff(brass,...moon[i],radius)
  }
  b.flower(0,1.312,0,.078)
  b.attach(root,material)
}

// Mineral strata and crater rims are painted into the geometry from the
// world's seed. Each moon has its own geology and celestial longitude.
function moon(b,x,r,id,random){
  const globe=new T.SphereGeometry(r,34,22)
  const pos=globe.attributes.position,colors=[]
  const palette=[[0x5e3831,0xb75f38,0xe99355,0xffd797,0xf8b376],
    [0x444559,0x808192,0x9fa7b4,0xddd9d3,0xf6ecd9],
    [0x113b5c,0x166579,0x38bfb2,0x86dbca,0xe1e8bf]][id]
  const phase=random()*TAU, holes=[]
  for(let i=0;i<16;i++){
    const a=random()*TAU,h=random()*2-1,k=Math.sqrt(1-h*h)
    holes.push([k*cos(a),h,k*sin(a),.08+random()*.237])
  }
  for(let i=0;i<pos.count;i++){
    const a=pos.getX(i)/r,h=pos.getY(i)/r,z=pos.getZ(i)/r
    const q=cos(phase+z*7+a*4)*sin(h*13+z*3+a*6)
    let f=.56+.15*sin(4*a+phase+h*3)+q*.2
    if(id===0)f+=.24*sin(18*h+.8*cos(6*a+2*z)+phase)+.15*sin(41*h+q*2)
    else if(id===1){
      f+=.15
      for(const [xx,yy,zz,rad] of holes){
        const d=Math.hypot(a-xx,h-yy,z-zz)/rad
        f+=d<.77?-.29:d<1.06?.18:0
      }
    }else f+=.27*sin(h*9+z*5+q+phase)*cos(5*a-h)
    const c=new T.Color(palette[Math.max(0,Math.min(4,Math.floor(f*5)))])
    colors.push(c.r,c.g,c.b)
  }
  globe.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  b.shape(globe,0xffffff,x,0,0,1)
  if(id===0){
    for(let j=0;j<6;j++)b.ring(j===3?burnish:j%2?goldDust:chestnut,x,0,0,r*(1.28+j*.096),r*(j===3?.026:.049),40,0,1.192)
  }else if(id===2){
    b.ring(light,x,0,0,r*1.32,.006,32,.4,.852)
    b.shape(stone,ivory,x+r*1.24,0,-r*.49,.031)
  }
}
const goldDust=0xd7a85e,chestnut=0x965336
function orbit(root,mat,id,random){
  const b=new Brasswork(),r=[.794,.734,.566][id]
  b.ring([copper,brass,silver][id],0,0,0,r,id===1?.012:.009,64)
  b.ring(id===2?teal:light,0,0,0,r-.024,.0048,64)
  const count=24-id*4
  for(let j=0;j<count;j++){
    const a=TAU*j/count
    b.radial(j%3?brass:light,r-.012,a,.008,j%3?.033:.058,0,.012)
  }
  b.flower(-r,0,.01,.042+id*.007)
  moon(b,r,[.157,.127,.093][id],id,random)
  const body=b.attach(root,mat)
  body.name=['The ringed moon','The ivory moon','The jade moon'][id]
  body.rotation.order='ZYX'
  return {r,body,phase:random()*TAU}
}

function prism(root,energy){
  // Brilliant-cut spellglass, with a moving caustic reflected in each facet.
  const data=[],v=(a,r,h)=>[r*cos(a),h,r*sin(a)]
  const sections=[[0,-.433],[.193,-.127],[.222,.071],[.161,.227],[0,.428]]
  for(let j=0;j<4;j++)for(let i=0;i<9;i++){
    const [r,y]=sections[j],[s,h]=sections[j+1],a=(i+(j%2)*.5)*TAU/9,b=a+TAU/9,k=(j%2?-.5:.5)*TAU/9
    const p=v(a,r,y),q=v(b,r,y),u=v(a+k,s,h),w=v(b+k,s,h)
    if(r)data.push(...p,...u,...q)
    if(s)data.push(...q,...u,...w)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(data,3))
  geo.computeVertexNormals()
  const mat=new T.ShaderMaterial({
    uniforms:{energy,phase:{value:0}},
    vertexShader:`
      varying vec3 n,p;
      void main(){p=position;n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
    `,
    fragmentShader:`
      varying vec3 n,p;
      uniform float energy,phase;
      void main(){
        vec3 N=normalize(n);
        float glint=.5+.5*sin(phase+N.x*7.+N.y*4.+p.y*8.);
        float vein=abs(sin(dot(vec3(10.,6.,19.),p)+phase*.47+N.y*4.));
        float heart=pow(max(0.,1.-abs(p.y)*2.2),2.);
        vec3 color=mix(vec3(.034,.043,.38),vec3(.048,.86,1.08),glint*.83+heart*.4);
        color+=vec3(.44,1.12,1.18)*(heart*energy+pow(vein,28.)*.37);
        color+=vec3(.71,.91,1.)*pow(glint,14.)*.84;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  })
  const gem=new T.Mesh(geo,mat)
  root.add(gem)
  return gem
}

// One instanced billboard pass for the glass bloom, orbit trails, points
// of the constellation and all the motes which stream from the roof.
function starDust(root){
  const quad=new T.PlaneGeometry(1,1),g=new T.InstancedBufferGeometry()
  g.setIndex(quad.index)
  g.setAttribute('position',quad.attributes.position)
  function attr(name,k){
    const a=new T.InstancedBufferAttribute(new Float32Array(256*k),k)
    a.setUsage(T.DynamicDrawUsage)
    g.setAttribute(name,a)
    return a
  }
  const origin=attr('source',3),params=attr('glint',3),tone=attr('tint',3)
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 source,glint,tint;
      varying vec2 p;
      varying vec3 rgb;
      varying float rays;
      void main(){
        p=position.xy*2.;
        rgb=tint*glint.y;
        rays=glint.z;
        vec4 pos=modelViewMatrix*vec4(source,1.);
        pos.xy+=position.xy*glint.x;
        gl_Position=projectionMatrix*pos;
      }
    `,
    fragmentShader:`
      varying vec2 p;
      varying vec3 rgb;
      varying float rays;
      void main(){
        float r=length(p);
        if(r>=1.)discard;
        float u=1.-r;
        float crosshair=exp(-abs(p.x*p.y)*125.);
        float beam=rays*crosshair*u*u;
        float core=pow(u,4.)*.9+pow(u,28.)*1.3;
        gl_FragColor=vec4(rgb*(core+beam),1.);
        #include <colorspace_fragment>
      }
    `
  })
  const sparks=new T.Mesh(g,m)
  sparks.frustumCulled=false
  sparks.renderOrder=4
  root.add(sparks)
  const palette=[0x46dffa,0xffbf62,0xbe96ff,0xd5fdff,0x67f9d4].map(c=>new T.Color(c))
  let n=0
  return {
    put(x,y,z,size,alpha,c=0,ray=0){
      if(alpha<.003)return
      const color=palette[c]
      origin.setXYZ(n,x,y,z)
      params.setXYZ(n,size,alpha,ray)
      tone.setXYZ(n++,color.r,color.g,color.b)
    },
    flush(){
      g.instanceCount=n
      n=0
      origin.needsUpdate=params.needsUpdate=tone.needsUpdate=true
    }
  }
}

function constellation(root,random){
  // The feather pattern is mirrored about the fixed meridian, but the
  // upper flight path and inner joints differ between town seeds.
  const pts=[[1.036,.103],[1.423,.327],[1.637,.752],[2.079,.803],[2.624,1.167],
    [2.396,.541],[2.191,.374],[2.354,.178],[2.046,.018],[2.123,-.269],
    [1.81,-.32],[1.828,-.613],[1.553,-.511],[1.327,-.234],[1.66,.123],[1.902,.398]]
    .map(([x,y],i)=>[x+(random()-.5)*.091,y+(random()-.5)*.092,.04+.117*sin(i)])
  const path=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,8],[8,9],[9,10],[10,11],[11,12],[12,13],
    [1,14],[2,15],[4,15],[15,6],[6,14],[14,8],[14,10],[10,12],[12,14],[14,15],[13,14]]
  const g=new T.BufferGeometry()
  const line=new T.BufferAttribute(new Float32Array((path.length*2+3)*6),3)
  line.setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',line)
  const pattern=new T.LineSegments(g,new T.LineBasicMaterial({color:0x9ff5ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
  pattern.renderOrder=3
  pattern.frustumCulled=false
  root.add(pattern)
  const vertices=Array.from({length:pts.length},()=>new T.Vector3())
  return (dust,t,w,moons)=>{
    pattern.visible=w>.01
    if(!pattern.visible)return
    pattern.material.opacity=.64*w
    let cursor=0
    function link(a,b){
      line.setXYZ(cursor++,a.x,a.y,a.z)
      line.setXYZ(cursor++,b.x,b.y,b.z)
    }
    for(let i=0;i<3;i++)link(moons[i],moons[(i+1)%3])
    for(const k of [-1,1]){
      for(let j=0;j<pts.length;j++){
        const [x,y,z]=pts[j]
        const p=vertices[j]
        const stretch=w*(.936+.037*cos(t*4.9))
        p.set((1.014+(x-1)*stretch)*k,y*stretch+.093*w*sin(t*5+x),z+sin(t*3+j*.15)*.132)
        dust.put(p.x,p.y,p.z,j%3?.179:.271,w*(.52+.25*cos(t*10+j)),j%4===0?1:3,1.5)
      }
      for(const [a,b] of path)link(vertices[a],vertices[b])
    }
    line.needsUpdate=true
  }
}

// This transform is attached as a unit by geometry.pack. Only the seven
// drawables below survive the packing step. The ward and its gears never
// read the simulation's random stream.
export function starfallOrrery(shaft,seed){
  const random=rng('starfall-dial:'+seed)
  const root=new T.Group()
  root.name='The Starfall Orrery'
  root.position.set(0,6.561,0)
  root.rotation.y=-1.728
  shaft.add(root)
  const {mat,lit}=metalFinish()
  const accent=[teal,purple,0x1b9da3,0x4771b3][Math.floor(random()*4)]
  meridian(root,mat,accent)
  const hoops=[0,1,2].map(i=>orbit(root,mat,i,random))
  const crystal=prism(root,lit)
  const dust=starDust(root)
  const trace=constellation(root,random)
  const moons=hoops.map(()=>new T.Vector3())
  const marks=Array.from({length:80},()=>[random(),random(),random()])
  const goals=[2.61,.475,-1.55],tilts=[.71,1.066,-.684],rates=[.79,-1.25,1.55]
  root.userData.dynamic=true
  root.userData.tick=(visualTime,dt,town)=>{
    const day=town?.time??0
    const {h,gathering,wings,flash}=alignment(day)
    const t=day*24
    const energy=.25+.29*gathering+.235*wings+.21*flash
    lit.value=energy
    crystal.rotation.y=t*2.97+gathering*3.117
    crystal.position.y=.028*sin(t*6.389)
    crystal.scale.setScalar(1+.145*gathering+.18*flash)
    crystal.material.uniforms.phase.value=t*6.071
    // Each ellipse sits on its own tilted axle, with a counterweight
    // opposite the moon. At the strike the three axles lock together.
    for(let i=0;i<3;i++){
      const {body,phase,r}=hoops[i]
      const free=t*rates[i]+phase
      // Choose the shortest turn once at the projected strike. Re-choosing
      // during the approach would reverse a moon crossing the opposite pole.
      const atBell=(t-h)*rates[i]+phase-goals[i]
      const delta=Math.atan2(sin(atBell),cos(atBell))+h*rates[i]
      body.rotation.z=gathering>0?goals[i]+delta*(1-gathering):free
      body.rotation.y=-.331+.46*sin(t*1.23+i)*(1-gathering)
      body.rotation.x=tilts[i]+.33*sin(t*1.93+phase)+.68*gathering*sin(h*4.17+i)
      const p=moons[i]
      p.set(r,0,0).applyQuaternion(body.quaternion)
      dust.put(p.x,p.y,p.z+.113,.523,.192+.373*gathering,[1,3,4][i])
    }
    dust.put(0,crystal.position.y,.236,1.616+flash*.621,.117+energy*.202)
    dust.put(0,.01,.262,.427+.213*flash,.08+.293*flash,3,1)
    dust.put(0,1.315,.052,.241,.345+gathering*.41,1,1)
    for(const side of [-1,1]){
      dust.put(side*1.136,0,.149,.235,.21+.654*gathering,0,1)
      dust.put(side*1.394,-.298,.033,.214,.116+.471*gathering,2,1)
    }
    // Twisted threads of dust feed the crystal, then disperse through
    // the brasswork and trace the silhouette of the skybird.
    if(gathering>.001){
      for(let j=0;j<marks.length;j++){
        const [u,v,f]=marks[j], q=(t*(.504+.251*v)+u)%1
        const a=TAU*(2.05*q+.169*v)+j%3*TAU/3+t*.61
        const r=(.251+v*.111+q*1.431)*(.541+.463*wings)
        const light=gathering*sin(q*PI)*(.224+.521*f)
        dust.put(cos(a)*r,q*2.372-1.113+.204*sin(t*4+v),sin(a)*r*.61,(.038+f*.081)*(.72+.571*wings),light,j%5,1)
      }
    }
    trace(dust,t,wings,moons)
    dust.flush()
  }
  root.userData.tick(0,0)
  return root
}
