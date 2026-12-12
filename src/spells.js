import * as T from 'three'
import { rng, clamp, smooth, TAU } from './geometry.js'

const {sin, cos, PI, max, min, exp} = Math
const rise = (a,b,t)=>smooth(a,b,t)
const windowed=(t,a,b,w=.12)=>rise(a,a+w,t)*(1-rise(b-w,b,t))
const colors={
  harvest:[0xffa11c,0xffef84,0xfffbe2], ward:[0x61acff,0x4bf4ff,0xfffbd4],
  bloom:[0xf658ab,0xff9ed4,0xffeba5], aurora:[0xa25cff,0x44fbd5,0xffb7fa],
  rift:[0x2c59fe,0x39deff,0xe1faff], comet:[0xff891c,0xffd556,0xfffaf0],
  lightning:[0x696afa,0x98deff,0xf1fcff], growth:[0xecaf57,0xffe486,0xfffbca]
}
const duration={aurora:5.9,rift:5.4,comet:4.9,ward:5.4,harvest:5.2,bloom:5.3,lightning:4.05,growth:2.5}
const viewVertex=`
varying vec2 st;
void main(){
  st=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const transparent={transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,forceSinglePass:true}
const colorSpace='\n#include <colorspace_fragment>\n'
function show(host,geom,mat,order=0){
  const m=new T.Mesh(geom,mat)
  m.frustumCulled=false
  m.renderOrder=6+order
  host.add(m)
  return m
}
function uniformShader(fragment,uniforms={},vertex=viewVertex){
  return new T.ShaderMaterial({...transparent,uniforms,vertexShader:vertex,fragmentShader:fragment})
}
// Batch all the motes of a spell into camera-facing quads. Their scale is
// measured in world space so even a close-up stays in register with the town.
function motes(fx,count,get,kind='star'){
  const quad=new T.InstancedBufferGeometry()
  quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  quad.setIndex([0,1,2,0,2,3])
  const centers=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  const paint=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  const spins=new T.InstancedBufferAttribute(new Float32Array(count*2),2).setUsage(T.DynamicDrawUsage)
  quad.setAttribute('centerSize',centers)
  quad.setAttribute('paint',paint)
  quad.setAttribute('spin',spins)
  quad.instanceCount=count
  const material=uniformShader(`
    varying vec2 st;
    varying vec4 tint;
    void main(){
      float r=length(st);
      float a=0.;
      vec3 color=tint.rgb;
      ${kind==='cloud'?`
        a=(1.-smoothstep(.4,1.,r))*.69;
        color*=.94+.145*st.y;
      `:kind==='petal'?`
        float blade=abs(st.x)+.65*st.y*st.y;
        a=1.-smoothstep(.4,.67,blade);
        color*=1.15-.44*st.x;
      `:kind==='glow'?`
        a=pow(max(0.,1.-r),2.7);
        color*=1.45;
      `:`
        float k=abs(st.x)*abs(st.y);
        float cores=(1.-smoothstep(0.,.036,k))*(1.-smoothstep(.03,1.,r));
        a=clamp(1.5*cores+.62*pow(max(0.,1.-r),2.),0.,1.);
        color=mix(color,vec3(1.),(1.-smoothstep(.025,.22,r))*.91);
      `}
      gl_FragColor=vec4(color,tint.a*a);
      ${colorSpace}
    }`,{},`
    attribute vec4 centerSize;
    attribute vec4 paint;
    attribute vec2 spin;
    varying vec2 st;
    varying vec4 tint;
    void main(){
      st=position.xy;
      float a=spin.x;
      vec2 offset=mat2(cos(a),sin(a),-sin(a),cos(a))*vec2(st.x*spin.y,st.y)*centerSize.w;
      vec4 pos=modelViewMatrix*vec4(centerSize.xyz,1.);
      pos.xy+=offset;
      gl_Position=projectionMatrix*pos;
      tint=paint;
    }`)
  if(kind==='glow')material.blending=T.AdditiveBlending
  show(fx.root,quad,material,kind==='glow'?1:5)
  const seeds=Array.from({length:count},()=>Array.from({length:7},()=>fx.rand()))
  const ink=fx.palette
  const write=(i,x,y,z,r,a,c=i%3,angle=0,aspect=1)=>{
    centers.setXYZW(i,x,y,z,max(0,r))
    const col=ink[c%3]
    paint.setXYZW(i,col.r,col.g,col.b,clamp(a))
    spins.setXY(i,angle,aspect)
  }
  fx.steps.push((t,s)=>{
    for(let i=0;i<count;i++)get(write,i,seeds[i],t,s)
    centers.needsUpdate=paint.needsUpdate=spins.needsUpdate=true
  })
}
// Each strip carries the tangent of its centre line. Expanding it in the
// camera's plane keeps the luminous core visible at every viewing angle.
function ribbons(fx,paths,steps=45){
  const n=paths.length*(steps+1)*2
  const shape=new T.BufferGeometry()
  const attribute=(name,d)=>{
    const a=new T.BufferAttribute(new Float32Array(n*d),d).setUsage(T.DynamicDrawUsage)
    shape.setAttribute(name,a)
    return a
  }
  const pos=attribute('position',3), along=attribute('direction',3), ink=attribute('ink',4), side=attribute('edge',2)
  const indices=[]
  for(let j=0;j<paths.length;j++)for(let i=0;i<steps;i++){
    let a=(j*(steps+1)+i)*2
    indices.push(a,a+1,a+2,a+2,a+1,a+3)
  }
  shape.setIndex(indices)
  const mat=uniformShader(`
    varying vec4 vInk;
    varying float vX;
    void main(){
      float u=abs(vX);
      float core=1.-smoothstep(.025,.22,u);
      float a=(1.-smoothstep(0.,1.,u))*.68+.52*core;
      gl_FragColor=vec4(mix(vInk.rgb,vec3(1.),core*.73),min(1.,a)*vInk.a);
      ${colorSpace}
    }`,{},`
    attribute vec3 direction;
    attribute vec4 ink;
    attribute vec2 edge;
    varying vec4 vInk;
    varying float vX;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      vec2 d=(modelViewMatrix*vec4(direction,0.)).xy;
      p.xy+=vec2(d.y,-d.x)/max(.0001,length(d))*edge.x*edge.y;
      gl_Position=projectionMatrix*p;
      vX=edge.x;
      vInk=ink;
    }`)
  show(fx.root,shape,mat,3)
  const tmp=Array.from({length:steps+1},()=>[0,0,0,0,0,0])
  fx.steps.push((t,s)=>{
    let k=0
    for(const path of paths){
      for(let j=0;j<=steps;j++)path(tmp[j],j/steps,t,s,j)
      for(let j=0;j<=steps;j++){
        const a=tmp[max(j-1,0)], b=tmp[min(j+1,steps)]
        const [x,y,z,w,alpha,hue]=tmp[j],c=fx.palette[hue]
        for(let sgn=-1;sgn<=1;sgn+=2) {
          pos.setXYZ(k,x,y,z); along.setXYZ(k,b[0]-a[0],b[1]-a[1],b[2]-a[2])
          ink.setXYZW(k,c.r,c.g,c.b,clamp(alpha));side.setXY(k,sgn,w)
          k++
        }
      }
    }
    for(const a of [pos,along,ink,side])a.needsUpdate=true
  })
}
function plot(out,x,y,z,w,a,hue=0){
  out[0]=x;out[1]=y;out[2]=z;out[3]=w;out[4]=a;out[5]=hue
}
// The circular engraving is painted once, including a small invented alphabet.
// The texture belongs to a cast and can be released with its last visible frame.
function inscription(fx,radius,y,start=0,end=1){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=640
  const c=canvas.getContext('2d')
  c.translate(320,320)
  c.lineCap='round';c.lineJoin='round'
  c.strokeStyle='#fff';c.shadowColor='#fff';c.shadowBlur=8
  function circle(r,w){c.beginPath();c.arc(0,0,r,0,TAU);c.lineWidth=w;c.stroke()}
  function line(points,w){
    c.beginPath()
    points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y))
    c.lineWidth=w;c.stroke()
  }
  circle(299,4);circle(289,1.7);circle(236,3.1);circle(230,1.2)
  const glyphs=[
    [[0,16],[0,-15],[10,-3],[0,4],[-9,-4]],
    [[-9,-11],[9,9],[9,-10],[-9,9],[-9,-11]],
    [[-10,4],[0,-12],[10,4],[0,15],[-10,4]],
    [[8,-10],[-8,-10],[8,8],[-8,8],[0,16]],
    [[0,15],[0,-16],[-10,-7],[9,-7],[0,-16]],
    [[-9,-14],[9,-3],[-9,8],[-9,-14],[-9,15]],
    [[-9,-13],[0,2],[10,-13],[0,2],[0,14]],
  ]
  for(let i=0;i<32;i++){
    c.save();c.rotate(TAU*i/32);c.translate(0,-262)
    line(glyphs[(i*5+fx.code)%glyphs.length],3.8)
    c.restore()
  }
  for(let j=0;j<6;j++){
    c.rotate(TAU/6)
    line([[0,-226],[195,113],[-195,113],[0,-226]],1.07)
    line([[0,-300],[-12,-313],[0,-320],[12,-313],[0,-300]],2.55)
    line([[-12,-213],[0,-195],[12,-213]],3.1)
  }
  const tex=new T.CanvasTexture(canvas)
  const mat=new T.MeshBasicMaterial({...transparent,map:tex,color:fx.palette[1]})
  const m=show(fx.root,new T.PlaneGeometry(radius*2.17,radius*2.17),mat,0)
  m.rotation.x=-PI/2
  m.position.y=y
  fx.steps.push((t,s)=>{
    const u=clamp((t-start)/(end-start))
    const l=windowed(u,0,1,.22)
    m.rotation.z=s*.159
    m.scale.setScalar(.56+.44*rise(0,.22,u)+u*.054)
    m.position.y=y+.09*sin(s*1.81)
    mat.opacity=.85*l
    m.visible=l>.005
  })
}
function spiral(fx,qty,radius,height,start=0,y=.24,turns=1.15){
  const paths=Array.from({length:qty},(_,i)=>(out,v,t,s)=>{
    const u=(t-start)/(1-start)
    const a=(i/qty+v*turns)*TAU+s*.92
    const r=radius*(.96-.49*v+.064*sin(9*v+s*2))
    const len=rise(0,.3,u)
    const j=v*len
    const opacity=windowed(u,0,1,.175)*(sin(PI*v)**.57)
    plot(out,r*cos(a),y+j*height,r*sin(a),.15+.079*sin(PI*v),opacity*(.48+.51*(.5+.5*sin(v*12.6-s*6.3))),i%2)
  })
  ribbons(fx,paths,54)
}
function burst(fx,count,radius,height,delay,base,kind='star'){
  motes(fx,count,(put,i,[a,b,c,d,e,f,g],t,s)=>{
    const u=clamp((t-delay-e*.22)/(.43+g*.325))
    const theta=a*TAU
    const r=(.13+.87*b)*radius*(1-(1-u)**3)
    const y=base+u*(.46+c*.72)*height-u*u*height*.677
    put(i,r*cos(theta),y,r*sin(theta),.066+d*.246,windowed(u,0,1,.18)*(.72+.28*cos(f*21+u*16)),i%3,s*1.18+f*5)
  },kind)
}
function rising(fx,count,radius,height,start=0,kind='star',bottom=.25){
  motes(fx,count,(put,i,[a,b,c,d,e,f,g],t,s)=>{
    const u=clamp((t-start-f*.537)/(.32+.151*c))
    const theta=a*TAU+s*(.19+b*.354)+u*g
    const r=(.32+.71*b)*radius*(1-.29*u)
    const y=bottom+u*height*(.43+.72*c)
    put(i,r*cos(theta),y,r*sin(theta),.08+d*.28,windowed(u,0,1,.22)*(.7+.3*sin(15*u+e*TAU)),i%3,s*.98+f*5,.67+.38*g)
  },kind)
}
function ward(fx){
  inscription(fx,5.68,.57,0,.97)
  const mat=uniformShader(`
    varying vec3 normalV;
    varying vec3 localP;
    uniform float uClock,uFade;
    void main(){
      float l=clamp(1.-abs(normalize(normalV).z),0.,1.);
      float rim=pow(l,2.35);
      float w=localP.y+.035*sin(8.*localP.x+7.*localP.z+uClock*2.);
      float ray=pow(max(0.,cos(12.*w-uClock*3.2)),25.);
      float gleam=pow(max(0.,cos(9.*localP.x+6.*localP.z-2.4*uClock)),7.);
      vec3 c=mix(vec3(.04,.29,1.),vec3(.18,1.,.98),.48+.43*sin(6.*w+uClock));
      c=mix(c,vec3(.84,.99,1.),rim*.78+ray*.23);
      gl_FragColor=vec4(c,uFade*min(1.,.038+.82*rim+(.044+.11*l)*ray+.07*gleam*l));
      ${colorSpace}
    }`,{uClock:{value:0},uFade:{value:0}},`
    varying vec3 normalV;
    varying vec3 localP;
    void main(){
      normalV=normalMatrix*normal;
      localP=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`)
  mat.side=T.FrontSide
  const dome=show(fx.root,new T.SphereGeometry(1,48,25,0,TAU,0,PI/2),mat,2)
  dome.position.y=.06
  fx.steps.push((t,s)=>{
    const r=rise(.026,.26,t)
    dome.scale.set(6.04*(.72+.28*r),max(.001,r*10.8),5.62*(.72+.28*r))
    mat.uniforms.uClock.value=s
    mat.uniforms.uFade.value=windowed(t,0,1,.178)
  })
  const arcs=Array.from({length:5},(_,i)=>(out,u,t,s)=>{
    const k=clamp((t-.022*i)/.90)
    const p=u*PI*.498
    const a=i*TAU/5+s*.364+u*.596
    const f=windowed(k,0,1,.205)*(.22+.78*(.5+.5*cos(u*TAU-s*4.344)))
    plot(out,6.04*cos(a)*cos(p),.13+10.8*sin(p)*rise(.026,.26,t),5.62*sin(a)*cos(p),.16,f*sin(u*PI)**.42,i%2)
  })
  ribbons(fx,arcs,40)
  rising(fx,136,6.13,9.4,.036)
}
function bounty(fx,blossom){
  const radius=blossom?3.63:4.49
  inscription(fx,radius,.29)
  spiral(fx,blossom?3:2,radius,blossom?4.68:5.3,.017,.13,blossom ? .89 : 1.13)
  rising(fx,blossom?140:115,radius,5.47,.006,blossom?'petal':'star')
  if(blossom)burst(fx,57,4.64,3.41,.252,2.77)
  else {
    const sunshafts=Array.from({length:11},(_,i)=>{
      const a=TAU*i/11,r=2.35+fx.rand()*1.11,k=fx.rand()
      return (out,u,t,s)=>{
        const opacity=windowed(t,.06+.11*k,.83+.15*k,.17)*sin(PI*u)**.66*(.24+.16*sin(5*s+12*k))
        plot(out,cos(a)*r+u*1.35,u*(6.3+k*4.39),sin(a)*r,.286+.18*u,opacity,1)
      }
    })
    ribbons(fx,sunshafts,15)
    burst(fx,42,4.68,4.32,.128,1.683,'petal')
  }
}
function aurora(fx){
  inscription(fx,3.15,.19,0,.95)
  const paths=Array.from({length:3},(_,i)=>(out,u,t,s)=>{
    const sway=sin(11.08*u-s*1.46+i*.8)
    const x=(u-.31)*15.57
    const z=2.31*cos(u*8.57+s*.832+i*.679)
    const y=7.35+(i-1)*.85+.983*sway+.991*sin(PI*u)
    const alpha=sin(PI*u)**.64*windowed(t,.049*i,.885+i*.057,.154)
    plot(out,x,y,z,.687+.247*sway,alpha*.86,i)
  })
  ribbons(fx,paths,82)
  const curtains=Array.from({length:52},(_,i)=>{
    const u=(i+.5)/52
    return (out,v,t,s)=>{
      const k=sin(11.08*u-s*1.46+.8)
      const y=7.35+.983*k+.991*sin(PI*u)
      const x=(u-.31)*15.57
      const z=2.31*cos(u*8.57+s*.832+.679)
      const a=sin(PI*u)*windowed(t,.097,.939,.178)*(.18+.134*sin(25.3*u+6*s))*sin(PI*v)
      plot(out,x+.32*v,y-.927+v*(2.9+.71*k),z,.246,a,i%2)
    }
  })
  ribbons(fx,curtains,5)
  motes(fx,97,(put,i,[a,b,c,d,e,f],t,s)=>{
    const u=clamp((t-d*.49)/(.38+.13*e))
    const x=(a-.31)*15.57
    const y=7.12+sin(11.08*a-s*1.46)+u*(1.6+c*3.4)
    put(i,x,y,2.53*cos(a*8.57+s*.832+b),.087+.29*f,windowed(u,0,1,.2),i%3,u)
  })
  spiral(fx,2,2.46,6.11,.02,.18,.852)
}
function rift(fx){
  inscription(fx,2.74,.494,.016,.98)
  const mat=uniformShader(`
    varying vec2 st;
    uniform float uClock,uFade;
    void main(){
      vec2 p=(st-.5)*2.;
      float r=length(p),a=atan(p.y,p.x);
      float swirl=sin(17.*r+3.*a-4.*uClock+1.3*sin(a*4.+uClock));
      float ripple=sin(31.*r+7.*a-5.55*uClock);
      float rim=pow(max(0.,1.-abs(r-.88)*6.),2.);
      float stripe=pow(.5+.5*swirl,3.);
      vec3 c=mix(vec3(.018,.024,.19),vec3(.034,.234,.86),.17+.65*stripe+.119*ripple);
      c+=vec3(.109,.973,1.)*rim+vec3(.08,.29,.57)*pow(1.-min(r,1.),4.);
      gl_FragColor=vec4(c,(1.-smoothstep(.855,1.,r))*uFade*.9);
      ${colorSpace}
    }`,{uClock:{value:0},uFade:{value:0}})
  const portal=show(fx.root,new T.PlaneGeometry(2.23,3.22),mat,1)
  portal.position.set(-.127,1.987,-.938)
  portal.rotation.y=-.071
  fx.steps.push((t,s)=>{
    mat.uniforms.uClock.value=s;mat.uniforms.uFade.value=windowed(t,.017,.958,.192)
    portal.scale.x=.04+.96*windowed(t,.011,.994,.243)
    portal.scale.y=.45+.55*windowed(t,0,1,.17)
  })
  const entwined=Array.from({length:3},(_,i)=>(out,u,t,s)=>{
    const a=u*TAU*.83+i*TAU/3+s*(i%2?-1.73:1.274)
    const r=(1+.117*sin(a*4.5+s*1.37))*(.74+.26*windowed(t,0,1,.212))
    const v=windowed(t,.015,1,.195)*sin(PI*u)**.555
    plot(out,r*cos(a)-.127,2.01+r*sin(a)*1.525,-.66+sin(a*3+s*.83)*.252,.163,v,i%2)
  })
  ribbons(fx,entwined,49)
  motes(fx,94,(put,i,[a,b,c,d,e,f],t,s)=>{
    const u=clamp((t-.03-d*.54)/(.249+.16*e))
    const r=(1-u)**1.72*(1.36+b*1.488)
    const angle=a*TAU+u*2.144
    put(i,r*cos(angle)-.127,1.82+r*sin(angle)*.653,-.578+(1-u)*2.98,.105+f*.201,windowed(u,0,1,.195),i%3,u*3.12)
  })
}
function comet(fx){
  const fall=(q)=>[12.91*(1-q),6.099+9.458*(1-q)+.852*sin(PI*q),-5.97*(1-q)+.893*sin(TAU*q)]
  const stream=Array.from({length:4},(_,i)=>(out,u,t,s)=>{
    const q=clamp(t/.347-u*.398)
    const [x,y,z]=fall(q)
    const a=i*TAU/3+u*5.71+s*1.79
    const r=i===0?0:.27*sin(PI*u)
    const fade=windowed(t,0,.501,.075)*(1-u)**.67
    plot(out,x+r*cos(a),y+r*sin(a),z+r*cos(a),i===0 ? .43 : .127,fade,i%3)
  })
  ribbons(fx,stream,50)
  motes(fx,2,(put,i,d,t,s)=>{
    const [x,y,z]=fall(clamp(t/.347))
    const hit=exp(-(((t-.347)/.049)**2))
    put(i,x,y,z,(i?1.82:.83)+hit*2.201,windowed(t,0,.624,.146)*(i ? .47 : 1),i)
  },'glow')
  motes(fx,1,(put,i,d,t,s)=>{
    const [x,y,z]=fall(clamp(t/.347))
    put(i,x,y,z,.75+1.28*exp(-(((t-.35)/.06)**2)),windowed(t,0,.58,.096),2,s*.839)
  })
  motes(fx,60,(put,i,[a,b,c,d,e,f],t,s)=>{
    const u=clamp((t-.325*a)/(.123+.214*c))
    const [x,y,z]=fall(.93*a)
    put(i,x+(b-.5)*u*1.91,y-u*(.436+e*1.8),z+u*(d-.5)*1.9,.084+f*.171,windowed(u,0,1,.195),i%3,u)
  })
  burst(fx,105,4.57,5.63,.322,5.67)
  inscription(fx,2.884,.264,.303,.97)
}
function lightning(fx){
  // The main flash is spatially confined to a fork in the sky. Its slow
  // afterglow fades back to isolated golden sparks around the prism.
  const paths=[]
  const steps=23
  const trunk=Array.from({length:steps+1},()=>[fx.rand()-.5,fx.rand()-.5])
  for(let i=0;i<6;i++){
    const knots=Array.from({length:steps+1},()=>[fx.rand()-.5,fx.rand()-.5])
    const a=i*TAU/5
    paths.push((out,u,t,s,j)=>{
      const [dx,dz]=i===0?trunk[j]:knots[j]
      const fork=i===0?0:1
      const anchor=i===0?0:(1+i*3)
      const k=anchor/steps
      const q=(1-k)*u*(fork ? .54 : 1)+k
      const drift=sin(q*13)*.647+q*1.262
      const side=fork*u*(i%2?4.72:3.57)
      const jag=1.39*min(1,u*6)*(fork ? .41 : 1)
      const anchorShift=fork*(1-u)*1.39*min(1,k*6)
      const x=drift+side*cos(a)+dx*jag+trunk[anchor][0]*anchorShift
      const z=-1.7*q+side*sin(a)+dz*jag+trunk[anchor][1]*anchorShift
      const y=6.106+q*13.27-u*fork*2.034
      const pulse=exp(-(((t-.195)/.071)**2))+.61*exp(-(((t-.455)/.093)**2))
      const alpha=pulse*(i===0?1.45:1)*rise(0,.083,t)
      plot(out,x,y,z,(i===0 ? .337 : .174)*(1-.38*u),alpha,i===0?1:0)
    })
  }
  ribbons(fx,paths,steps)
  motes(fx,2,(put,i,d,t)=>{
    const intensity=exp(-(((t-.205)/.079)**2))+.706*exp(-(((t-.455)/.093)**2))
    put(i,0,6.119,0,i?3.05:1.32,intensity*.906,i)
  },'glow')
  burst(fx,78,3.545,3.96,.162,5.953)
  inscription(fx,2.811,.23,.192,.989)
  spiral(fx,2,2.662,6.06,.204,.2,.77)
}
function construction(fx){
  motes(fx,26,(put,i,[a,b,c,d,e,f],t)=>{
    const u=clamp((t-.37*d)/(.38+.243*e))
    const r=1.623+b*.322+u*.796
    put(i,cos(a*TAU)*r,.262+u*(.771+1.18*c),sin(a*TAU)*r,.227+.296*u+f*.208,windowed(u,0,1,.259)*.75,2)
  },'cloud')
  rising(fx,33,2.564,3.764,.02)
}
const recipes={ward,harvest:fx=>bounty(fx,false),bloom:fx=>bounty(fx,true),growth:construction,rift,lightning,comet,aurora}

function remove(fx){
  fx.root.removeFromParent()
  for(const m of fx.root.children) {
    m.geometry.dispose()
    m.material.map?.dispose()
    m.material.dispose()
  }
}

export class Spells {
  constructor(scene,map){
    this.scene=scene
    this.map=map
    this.live=[]
    this.serial=0
  }
  cast(spell,position){
    if(!Object.hasOwn(recipes,spell)||!position)return
    const root=new T.Group()
    root.name='spell-'+spell
    root.position.copy(position)
    if(spell==='rift')root.rotation.y=this.map?.slots?.ruins?.[2]??0
    const code=++this.serial
    const fx={
      root,code,steps:[],age:0,duration:duration[spell],
      rand:rng(String(this.map?.seed??'')+spell+code),palette:colors[spell].map(c=>new T.Color(c))
    }
    recipes[spell](fx)
    for(const step of fx.steps)step(0,0)
    this.scene.add(root)
    this.live.push(fx)
    if(this.live.length>8)remove(this.live.shift())
  }
  update(t,dt,town){
    for(let i=this.live.length-1;i>=0;i--){
      const fx=this.live[i]
      fx.age+=max(0,dt)
      if(fx.age>=fx.duration){
        remove(fx)
        this.live.splice(i,1)
      }else{
        for(const step of fx.steps)step(fx.age/fx.duration,fx.age)
      }
    }
  }
  dispose(){
    this.live.forEach(remove)
    this.live.length=0
  }
}
