import * as T from 'three'
import {Mason,sin,cos,min,max,hypot,tip,facet} from './underStone.js'
import {TAU,PI,rng,clamp,smooth} from './geometry.js'
import {abyss} from './underPassages.js'

function pool(world){
  // Moving caustics trace the deepest part of the hand-cut cavern. The
  // irregular rim fades into the background even when the camera is turned.
  const uniforms={tide:{value:0},base:{value:new T.Color(0x07101b)}}
  const material=new T.ShaderMaterial({uniforms,vertexShader:`
    varying vec2 p;
    void main(){
      vec4 w=modelMatrix*vec4(position,1.);
      p=w.xz;
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,fragmentShader:`
    uniform float tide;
    uniform vec3 base;
    varying vec2 p;
    float wave(vec2 q){
      return sin(q.x+sin(q.y*1.47))*.36+sin(1.64*q.y+q.x*.67)*.29+.26*cos(q.x*2.3-q.y*1.417);
    }
    void main(){
      float t=tide*.4;
      float n=wave(p*.37);
      vec2 cell=abs(p/vec2(30.55,22.71));
      float r=pow(pow(cell.x,4.)+pow(cell.y,4.),.25)+.055*n;
      vec2 q=p*1.46+vec2(sin(p.y*.83+t),cos(p.x*1.16-t))*.19;
      float a=wave(q+vec2(.44*t,.53*t));
      float b=wave(q.yx*1.37+vec2(.32*t,-.77*t));
      float foam=pow(max(0.,1.-abs(a+b*.79)*2.79),3.);
      float speck=pow(max(0.,1.-abs(b+sin(p.y*8.49-t*1.6)*.17)*5.8),4.);
      vec3 deep=vec3(.002,.025,.047);
      vec3 jade=vec3(.008,.209,.234);
      float shelf=smoothstep(-.57,.9,n+.43*a+.21*b);
      vec3 c=mix(deep,jade,.16+shelf*.72);
      c+=vec3(.034,.256,.29)*(.22*foam+.32*speck)*shelf;
      c=mix(base,c,1.-smoothstep(.71,1.048,r));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`})
  const sheet=new T.Mesh(new T.PlaneGeometry(160,160),material)
  sheet.rotation.x=-PI*.5;sheet.position.y=abyss
  world.scene.add(sheet)
  world.ticks.push(t=>{uniforms.tide.value=t})
}
// Erode a section through the basalt for every span and every chamber.
// Cliffs between branches cast shadows into the water below.
function clearance(plan,x,z){
  const [gateX,,gateZ]=plan.sites.gate
  let d=hypot(x-gateX,z-gateZ-clamp(z-gateZ,0,7.32))-1.779
  for(const [X,,Z,r] of Object.values(plan.points))d=min(d,hypot(x-X,z-Z)-r)
  for(const {a,b,length} of plan.links){
    const [u,,v]=plan.points[a],[X,,Z]=plan.points[b]
    const dx=X-u,dz=Z-v,t=clamp(((x-u)*dx+(z-v)*dz)/(length*length))
    d=min(d,hypot(x-u-dx*t,z-v-dz*t)-1.43)
  }
  return d
}
// A spillway is part of the cliff. Visiting the spring and surveying the
// flooded library unjam the grates, progressively feeding the underground sea.
function spillway(world,m,{x,z,id},height){
  const {b}=m,y=abyss+height
  m.at(x,y,z,0,()=>{
    b.box(0x1a2634,0,-height*.5,-.652,3.357,height,1.868)
    b.box(0x142233,0,.817,-.381,2.086,1.761,.82)
    for(const s of [-1,1]){
      m.pillar(1.201*s,-1.353,0,2.651,.339)
      m.pillar(1.845*s,-1.609,-.271,2.412,.241,true)
      m.crystals(1.447*s,1.411,-.241,3,.754,s>0?0x4da59a:0x409ebb)
      m.ivy(1.46*s,1.273,.33,.45,1.97)
    }
    for(let i=-3;i<=3;i++)b.box(0xa87c4e,.283*i,.85,.114,.082,2.001-.094*i*i,.168)
    m.arch(0,1.246,0,2.42,1.017,.327,.655)
    b.box(0x455e68,0,-.132,.215,2.219,.337,.938)
    for(let j=0;j<36;j++){
      const a=TAU*j/36
      facet(b,m.tone(0x374755),1.951*sin(a),-height+.116,1.74+1.275*cos(a),.25+m.r()*.329,.35+m.r()*.534,.429)
    }
  })
  const time={value:0}
  const material=new T.ShaderMaterial({
    uniforms:{time},transparent:true,side:T.DoubleSide,depthWrite:false,
    vertexShader:`
    varying vec2 st;
    void main(){
      st=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    varying vec2 st;
    uniform float time;
    void main(){
      float u=st.x,v=st.y,t=time*.79-v;
      float veil=smoothstep(.013,.21,min(u,1.-u));
      float threads=.42*sin(u*53.+1.6*sin(10.*u+6.*t))+.32*cos(99.*u+8.*t)+.33*sin(231.*u+10.*t);
      float rush=.259*sin(54.*t+threads)+.3*cos(21.*t+10.*u);
      vec3 c=mix(vec3(.029,.21,.241),vec3(.61,.98,1.),clamp(.46+threads*.635+rush*.54+v*.23,0.,1.));
      gl_FragColor=vec4(c,veil*clamp(.51+threads*.475+rush*.24,.16,.846));
      #include <colorspace_fragment>
    }`
  })
  const geo=new T.PlaneGeometry(1,1,12,27)
  const {position:p,uv}=geo.attributes
  for(let i=0;i<p.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    p.setXYZ(i,(u-.5)*(1.96-.48*v),.117-height*v*v,.187+v*1.725+.131*sin(u*13)*v)
  }
  geo.computeBoundingSphere()
  const falls=new T.Mesh(geo,material)
  falls.name='spillway:'+id
  falls.position.set(x,y,z)
  world.scene.add(falls)
  world.ticks.push((t,town)=>{
    falls.visible=!!town.depths.chambers.find(c=>c.id===id)?.explored
    time.value=t
  })
  for(let i=0;i<3;i++){
    m.mobile(x,abyss+.033+.012*i,z+1.942,(b,g)=>{
      for(let j=0;j<12;j++){
        const a=TAU*j/12
        facet(g,0x85e4dd,.739*sin(a),0,.439*cos(a),.077,.137+m.r()*.24,.121)
      }
    },(o,t)=>{
      o.visible=falls.visible
      const r=(t*.79+i/3)%1
      o.scale.set(1+.777*r,.928-.869*r,1+.842*r)
      o.rotation.y=sin(t*.831+i)*.39
    })
  }
}
function rim(world){
  const root=new T.Group()
  world.scene.add(root)
  const m=new Mason(world,root,'basalt fault'),{b,r}=m
  const phase=TAU*r()
  const [gateX,,gateZ]=world.sites.gate
  const springs=[]
  for(const s of [-1,1]){
    const candidates=[]
    for(let i=3;i<21;i++){
      const x=s*i,z=-15.29-.84*r()
      const d=min(clearance(world.plan,x,z),clearance(world.plan,x,z+2.74))
      if(d>2.22)candidates.push({x,z,id:s<0?'font':'archive',score:d+r()*3})
    }
    if(candidates.length)springs.push(candidates.sort((a,b)=>b.score-a.score)[0])
  }
  for(let u=-30;u<=30;u+=1.29)for(let v=-21;v<=21;v+=1.26){
    let x=u+(r()-.5)*1.18,z=v+(r()-.5)*1.18
    const d=clearance(world.plan,x,z)
    if(d<.871||springs.some(q=>hypot(x-q.x,z-q.z-1.49)<3.131))continue
    const draught=.62*sin(.48*x+.22*z+phase)+.71*cos(.68*z+phase-.17*x)+.43*sin(.96*x-.223*z)
    const edge=((x/29.71)**6+(z/20.621)**6)**(1/6)-.041*draught
    if(edge>1.063)continue
    const wall=smooth(.817,1,edge)
    const shelf=smooth(2.97,8.13,d+1.529*draught)
    if(shelf<.271&&wall<.093&&r()>.116)continue
    const depth=smooth(13,-15,z),w=min(d*1.075,.91+r()*.928)
    const H=(.64+shelf*(2.71+1.83*depth)+wall*(.99+2.19*depth))*(.645+r()*.718)
    const h=min(H,d*1.76+1.45),y=abyss+h
    const tint=wall>.53?0x263241:0x34454f
    // Keep the entrance quay accessible even at a jagged shoreline.
    if(z>gateZ+5.35&&z<gateZ+10.12&&x<gateX&&x>gateX-3.14-w)x=gateX-3.14-w
    b.pole(m.tone(tint),x,abyss+h*.461,z,w,h*1.12,w*(.742+r()*.263),TAU*r(),.091*(r()-.5),.132*(r()-.5))
    facet(b,m.tone(wall>.5?0x384357:0x455567),x,y-.118,z,w*.898,.29+r()*.542,w*.884)
    if(d>2.38&&r()<.429){
      const s=.551+1.666*r()
      tip(b,m.tone(0x414d61),x,y+s*.34,z,w*.612,s*(1.016+r()*1.417))
      facet(b,m.tone(0x4a596f),x+w*.52,y+.151,z-.29,w*.427,s*.466,w*.38)
    }else if(r()<.105){
      m.crystals(x,y+.116,z,3,1.62*r()+.836,r()<.47?0x407dac:0x3bbfb2)
    }else if(r()<.071)m.moss(x,y+.217,z,w*.655)
  }
  for(const q of springs)spillway(world,m,q,4.672+r()*1.361)
  m.finish()
}
function shimmer(world){
  const r=rng(world.seed+'-cave-motes')
  const entries=world.glows.slice()
  for(let i=0;i<491;i++){
    const a=r()*TAU,R=Math.sqrt(r())
    entries.push([sin(a)*24.8*R,r()*6.71-1.723,cos(a)*15.58*R,i%4?0x87ece1:0xffc477,.029+r()*.059,TAU*r()])
  }
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geo.setIndex([0,1,2,0,2,3])
  const centers=[],colours=[]
  for(const [x,y,z,c,size,phase] of entries){
    centers.push(x,y,z,size)
    const col=new T.Color(c);colours.push(col.r,col.g,col.b,phase)
  }
  geo.setAttribute('centerSize',new T.InstancedBufferAttribute(new Float32Array(centers),4))
  geo.setAttribute('pigment',new T.InstancedBufferAttribute(new Float32Array(colours),4))
  geo.instanceCount=entries.length
  const time={value:0}
  const mat=new T.ShaderMaterial({uniforms:{time},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float time;
      attribute vec4 centerSize,pigment;
      varying vec2 st;
      varying vec4 tint;
      void main(){
        float a=pigment.a;
        float glow=step(.14,centerSize.w);
        vec3 center=centerSize.xyz+(1.-glow)*vec3(sin(time*.42+a),cos(time*.72+a*13.),sin(a+time*.46))*.488;
        vec4 p=modelViewMatrix*vec4(center,1.);
        float f=.812+.136*sin(time*(2.+sin(a))+a)+.067*sin(time*6.3+a*4.);
        p.xy+=position.xy*centerSize.w*f;
        p.z+=glow*.115;
        gl_Position=projectionMatrix*p;
        tint=vec4(pigment.rgb*f,mix(.82+.13*sin(time*4.+a),.38,glow));
        st=position.xy;
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec4 tint;
      void main(){
        float a=max(0.,1.-length(st));
        gl_FragColor=vec4(tint.rgb,tint.a*pow(a,2.75));
        #include <colorspace_fragment>
      }`})
  const o=new T.Mesh(geo,mat);o.frustumCulled=false;o.renderOrder=3
  o.raycast=()=>{}
  world.scene.add(o)
  world.ticks.push(t=>{time.value=t})
}
export function cavern(world){pool(world);rim(world);shimmer(world)}
