import * as T from 'three'
import {Batch,vec,TAU,clamp,tint,rng} from './geometry.js'
import {makePerson} from './actors.js'
const {sin,cos,abs,PI}=Math
const sides=[-1,1],gold=0xe5b86e,horn=0xf2d7a0,black=0x141417,leather=0x5c311d
const pearl=0xfdecd3
function rod(b,col,path,n=8,belly=null){
  let prev=vec(1,0,0)
  const curve=new T.CatmullRomCurve3(path.map(p=>vec(...p)))
  const loops=(path.length-1)*3
  for(let i=0;i<=loops;i++){
    const j=Math.min(path.length-2,Math.floor(i/3)),f=i/3-j,at=curve.getPoint(i/loops),tangent=curve.getTangent(i/loops)
    let axis=prev.clone().cross(tangent)
    if(axis.lengthSq()<.0001)axis=vec(0,0,1).cross(tangent)
    axis.normalize()
    const across=tangent.clone().cross(axis).normalize()
    prev=across
    const radius=path[j][3]*(1-f)+path[j+1][3]*f
    const sy=(path[j][4]||path[j][3])*(1-f)+(path[j+1][4]||path[j+1][3])*f
    const base=b.p.length/3
    for(let k=0;k<n;k++){
      const a=k/n*TAU
      const normal=across.clone().multiplyScalar(cos(a)).addScaledVector(axis,sin(a))
      const v=at.clone().addScaledVector(across,cos(a)*radius).addScaledVector(axis,sin(a)*sy)
      const color=tint(col,.87+.11*cos(k*6.28/n*4)+.055*sin(i*2))
      if(belly)color.lerp(tint(belly),clamp(-normal.y*3-1.14)*.88)
      b.p.push(v.x,v.y,v.z);b.n.push(...normal.toArray());b.c.push(...color.toArray())
      if(i){const x=base+k,y=base+(k+1)%n;b.i.push(x-n,x,y,x-n,y,y-n)}
    }
  }
}
// The seven ribs share a wrist. Each bay of skin is sewn to a separate
// curved finger, so the scalloped edge retains continuity when it flexes.
function sail(b,d,s){
  const [,base,rich,light,warm,ink]=d.palette
  const start=[.245,.079,.254],elbow=[.874,.29,-.026],wrist=[1.65,.478,.712]
  const points=[[3.52,.235,-.173],[3.146,.15,-.879],[2.56,.091,-1.38],[1.831,.015,-1.689],[1.18,-.013,-1.645],[.61,.003,-1.25],[.173,.008,-.744],start,elbow]
  const mirror=a=>[s*a[0],a[1],a[2],a[3]]
  const ws=vec(...wrist)
  function point(index,u,v){
    const A=vec(...points[index]),B=vec(...points[index+1])
    const lip=A.lerp(B,v)
    const p=ws.clone().lerp(lip,u)
    p.y+=sin(u*PI)*(.115+.15*Math.max(0,index/6))-.046*sin(PI*v)*u
    const pull=sin(PI*v)*u*u*(index<6?.105:.042)
    p.x+=pull*(wrist[0]-lip.x);p.z+=pull*(wrist[2]-lip.z)
    p.x*=s
    return p
  }
  for(let k=0;k<8;k++){
    const m=20,n=10
    const p0=b.p.length/3
    // The ribs are part of the same draw call, but only the panels of
    // stretched skin get radial coordinates and light-bearing veins.
    while(b.filaments.length<p0*3)b.filaments.push(0,0,0)
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
      const u=i/m,v=j/n,a=point(k,u,v)
      const dx=point(k,u+.001,v).sub(a),dy=point(k,u,v+.001).sub(a)
      const normal=dy.cross(dx).normalize()
      if(normal.y<0)normal.negate()
      const t=clamp((u-.12)*1.13)
      const c=tint(ink).lerp(tint(rich),.22+.73*sin(PI*t*.86)*sin(PI*v)**.39).lerp(tint(base),.35*t)
      const ring=abs(u-.74-.067*cos(TAU*v)),eye=((u-.615)**2*74+(v-.5)**2*14)
      if(k<6){
        c.lerp(tint(light),(.17+.19*sin(v*PI))*Math.max(0,sin(u*PI)))
        c.lerp(tint(warm),.92*clamp((.037-ring)*33))
        if(eye<1.2&&(d.mark===2?k===1||k===2:k%2===d.mark))c.lerp(tint(eye<.27?warm:ink),eye<.67?.98:.65)
        if(j===1||j===n-1)c.lerp(tint(light),.34)
        if(i===m||i===m-1)c.lerp(tint(i===m?warm:ink),.83)
      }
      b.filaments.push(u,v,k<6?1:0)
      if(i===0)normal.set(0,1,0)
      b.p.push(...a.toArray());b.n.push(...normal.toArray());b.c.push(...c.toArray())
      if(i&&j){
        const l=p0+i*(n+1)+j
        if(s<0)b.i.push(l-n-2,l-1,l,l-n-2,l,l-n-1)
        else b.i.push(l-n-2,l,l-1,l-n-2,l-n-1,l)
      }
    }
  }
  for(let i=0;i<=6;i++){
    const A=[...wrist,.045],B=[...points[i],.009]
    const mid=point(i,.55,0)
    rod(b,ink,[mirror(A),[mid.x,mid.y+.02,mid.z,i===0?.054:.026],mirror(B)],6)
    if(i<6){
      const Q=point(i,.98,0),Z=point(i,1.045,0)
      rod(b,warm,[[Q.x,Q.y,Q.z,.017],[Z.x,Z.y-.01,Z.z,.001]],5)
    }
  }
  rod(b,base,[[...start,.126],[...elbow,.099],[1.22,.40,.404,.076],[...wrist,.085],[2.47,.469,.52,.07],[3.16,.34,.22,.038],[3.56,.227,-.196,.001]].map(mirror),10,rich)
  rod(b,horn,[[1.615,.482,.677,.073],[1.77,.557,.927,.041],[1.897,.56,.99,.001]].map(mirror))
  for(let i=0;i<9;i++){
    const u=i/9
    b.rock(i%3===0?warm:light,(1.74+u*1.42)*s,.529-u*u*.158,.697-u*u*.462,.048,.039,.064)
  }
}
function animated(mat,uniforms,wing){
  mat.customProgramCacheKey=()=>wing?'stormwing-wing-4':'stormwing-scale-4'
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    if(wing){
      shader.vertexShader='attribute vec3 panelUV; varying vec3 sailUV;\n'+shader.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n sailUV=panelUV;')
      shader.fragmentShader='varying vec3 sailUV; uniform vec3 silk; uniform float dusk, wingTime, calling;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        vec2 uv = sailUV.xy;
        float rim = uv.x-.74-.067*cos(6.283*uv.y);
        float fw = max(.002, fwidth(rim));
        float fine = (1.-smoothstep(.003,.006+fw,abs(rim+.071))) * (.008/(.008+fw));
        float vein = max(0.,1.-abs(rim)*26.);
        float spar = pow(clamp(abs(2.*uv.y-1.),0.,1.),14.) * smoothstep(.28,.54,uv.x);
        float pulse = .83+.17*sin(wingTime*.72-uv.x*4.);
        totalEmissiveRadiance += silk * sailUV.z * pulse * ((.20+1.60*dusk+1.32*calling)*vein + (.61+1.7*dusk+1.4*calling)*fine + spar*(.05+.59*dusk) + .055*dusk);
      `)
    }
    shader.vertexShader='uniform float wingTime, flight;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    ${wing?`
      float dx=abs(transformed.x)-.222;
      float frac=clamp(dx/3.26,0.,1.);
      float flap=.49*sin(wingTime-frac*1.03)+.175*sin(wingTime*2.-frac*1.4)*frac;
      float angle=mix(.20+.05*sin(wingTime*.34),.023+flap,flight)*smoothstep(0.,.58,dx);
      float sg=sign(transformed.x);
      float top=transformed.y-.08;
      float xx=dx*cos(angle)-top*sin(angle);
      float yy=dx*sin(angle)+top*cos(angle);
      float fold=(1.-flight)*smoothstep(.03,1.2,dx);
      transformed.x=sg*(.222+mix(xx,.20+xx*.095,fold));
      transformed.y=.08+mix(yy,.095+top*.93+sin(frac*3.14159)*.012,fold);
      transformed.z=mix(transformed.z,.34-dx*.625+transformed.z*.26,fold);
    `:`
      float tail=smoothstep(.69,3.0,-transformed.z);
      transformed.x+=tail*.29*sin(wingTime*.53+transformed.z*2.);
      transformed.y+=tail*(sin(wingTime*.57+transformed.z*1.83)*.097+.03);
      float neck=smoothstep(.73,1.76,transformed.z);
      transformed.y+=neck*(.04*sin(wingTime*.53)+.095*(1.-flight));
      transformed.x+=neck*.057*sin(wingTime*.24);
    `}`)
  }
}
export function wyvern(d){
  const root=new T.Group(),b=new Batch(),w=new Batch(),shine=new Batch(),r=rng(d.name)
  const [,base,rich,light,warm,ink]=d.palette
  const uniforms={wingTime:{value:0},flight:{value:1},dusk:{value:0},calling:{value:0},silk:{value:tint(light)}}
  w.filaments=[]
  // A single continuous spine from the tail tip to the back of the skull.
  const spine=[[.04,.16,-3.07,.004],[-.06,.011,-2.73,.038],[-.2,-.066,-2.3,.077],[-.178,-.008,-1.94,.106],[-.022,.097,-1.48,.129],[.018,.064,-1.04,.166],[0,-.026,-.704,.245,.224],[0,-.009,-.283,.287,.297],[0,0,.167,.355,.364],[0,.015,.451,.309,.324],[0,.104,.731,.21,.261],[0,.233,.925,.174,.201],[0,.318,1.143,.164,.174],[0,.335,1.367,.152,.145]]
  rod(b,base,spine,16,warm)
  // The long face has an undercut jaw, flared nostrils and a heavy brow.
  rod(b,base,[[0,.313,1.146,.142,.162],[0,.403,1.39,.257,.235],[0,.382,1.549,.231,.205],[0,.311,1.777,.15,.115],[0,.289,1.923,.13,.102],[0,.273,2.008,.043,.038]],14,rich)
  rod(b,ink,[[0,.21,1.48,.21,.043],[0,.203,1.789,.15,.033],[0,.199,1.966,.082,.015]],10)
  rod(b,warm,[[0,.185,1.458,.197,.066],[0,.159,1.689,.143,.059],[0,.164,1.89,.123,.044],[0,.194,1.977,.046,.013]],10)
  for(const s of sides){
    b.puff(ink,s*.178,.439,1.62,.065,.053,.113,s*.41,-.18)
    shine.puff(0xffbb55,s*.203,.449,1.636,.043,.039,.07,s*.39,-.23)
    b.puff(black,s*.234,.453,1.648,.013,.032,.012)
    b.puff(ink,s*.089,.377,1.88,.027,.019,.044,s*.22)
    b.puff(tint(rich,.77),s*.201,.492,1.505,.074,.057,.211,s*.41,-.25,s*.12)
    rod(b,horn,[[s*.174,.53,1.362,.095],[s*.291,.626,1.15,.073],[s*.326,.722,.937,.048],[s*.433,.868,.827,.001]],9)
    rod(b,warm,[[s*.205,.353,1.424,.074],[s*.352,.426,1.198,.049],[s*.458,.493,.991,.001]],8)
    for(let i=0;i<3;i++)rod(b,rich,[[s*.177,.361-i*.027,1.39-i*.116,.054],[s*(.385-i*.042),.32-i*.036,1.242-i*.18,.036],[s*.397,.397-i*.049,1.112-i*.191,.001]],6)
    for(let i=0;i<4;i++)rod(b,pearl,[[s*(.152-i*.006),.235,1.709+i*.053,.019],[s*(.153-i*.006),.17+(i%2)*.028,1.685+i*.052,.001]],5)
    rod(b,base,[[s*.176,-.057,-.45,.162],[s*.279,-.193,-.636,.147],[s*.336,-.328,-.534,.114],[s*.319,-.426,-.804,.068],[s*.281,-.467,-.718,.058]],9,rich)
    for(let k=-1;k<=1;k++)rod(b,horn,[[s*.278+k*.033,-.47,-.736,.03],[s*.279+k*.057,-.483,-.647,.027],[s*.273+k*.068,-.539,-.596,.002]],6)
    // Split lyre at the tip of the tail.
    rod(b,rich,[[s*.012,.032,-2.679,.034],[s*.143,.087,-2.875,.078,.027],[s*.224,.107,-2.992,.048,.013],[s*.267,.17,-3.205,.001]],7)
    rod(b,warm,[[s*.02,.084,-2.724,.015],[s*.14,.114,-2.868,.016],[s*.216,.13,-3.006,.009],[s*.267,.17,-3.205,.001]],5)
    for(let i=2;i<13;i++){
      const [x,y,z,w]=spine[i]
      for(let n=0;n<3;n++){
        const a=.03+n*.356
        b.rock(n===2?rich:tint(base,.98+r()*.52),x+s*w*cos(a),y+w*sin(a),z,.078*w+.008,w*.20,w*.412,s*.101,-.082,s*a)
      }
    }
    sail(w,d,s)
  }
  for(let i=1;i<spine.length;i++){
    const [x,y,z,width,hy]=spine[i]
    if(i===7||i===8)continue
    const h=hy||width,dz=(.098+.152*r())*(.39+d.crests*.105)
    rod(b,i%3===0?warm:rich,[[x,y+h*.8,z,width*.26],[x,y+h*1.2,z-dz*.36,width*.18],[x,y+h*1.33+dz*.5,z-dz,.002]],7)
  }
  // Raised leather saddle and chest harness. Each rivet has an actual head.
  b.puff(leather,0,.279,-.083,.256,.084,.285)
  for(const z of [-.32,.128]){
    b.puff(0x783e26,0,.327,z,.23,.089,.061)
    for(let i=0;i<11;i++)b.dot(gold,cos(i*PI/10)*.221,.328+sin(i*PI/10)*.073,z+.047,.017)
  }
  for(const s of sides){
    rod(b,leather,[[s*.115,.355,.135,.038],[s*.343,.165,.243,.047],[s*.343,-.135,.326,.037],[s*.215,-.256,.422,.04],[0,-.297,.431,.038]],7)
    for(let i=0;i<5;i++)b.dot(gold,s*.344,.168-i*.067,.25+i*.019,.021)
    rod(b,gold,[[s*.137,.4,.038,.012],[s*.27,.32,.501,.012],[s*.207,.385,.957,.011],[s*.181,.286,1.419,.014]],6)
    b.puff(gold,s*.173,.267,1.534,.041,.042,.033)
  }
  const enamel=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:22,specular:0x3b3630})
  const membrane=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:13,specular:0x493934})
  const eyes=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  animated(enamel,uniforms,false);animated(membrane,uniforms,true);animated(eyes,uniforms,false)
  const wings=w.mesh(membrane,false)
  while(w.filaments.length<wings.geometry.attributes.position.count*3)w.filaments.push(0,0,0)
  wings.geometry.setAttribute('panelUV',new T.Float32BufferAttribute(w.filaments,3))
  // A resting animal folds both wings to its back. Avoid an invisible
  // seven-metre selection target masking the nest and adjacent perches.
  wings.raycast=function(ray,hits){if(uniforms.flight.value>.36)T.Mesh.prototype.raycast.call(this,ray,hits)}
  const body=b.mesh(enamel,false)
  const pupils=shine.mesh(eyes,false)
  for(const m of [body,wings,pupils]){m.frustumCulled=false;root.add(m)}
  const rider=new T.Group()
  rider.position.set(0,.115,-.112);rider.scale.setScalar(.84);rider.rotation.x=.25
  root.add(rider)
  let person=null
  function mount(p,seed){
    if(p&&p.id!==person?.id){
      person=p
      rider.traverse(o=>{if(o.geometry)o.geometry.dispose()});rider.clear()
      const doll=makePerson(p,seed)
      const [a,b]=doll.children[0].children
      a.rotation.z=-.58;b.rotation.z=.58
      a.position.x=-14.8;b.position.x=14.8
      a.rotation.x=b.rotation.x=-.47
      doll.traverse(o=>{if(o.isMesh)o.castShadow=false})
      rider.add(doll)
    }
    rider.visible=!!p
  }
  const seedPhase=r()*TAU
  return {root,mount,animate(t,open,night=0,magic=0){
    uniforms.calling.value=magic
    uniforms.dusk.value=night
    uniforms.wingTime.value=t*(2.72+seedPhase*.088)+seedPhase
    uniforms.flight.value=open
    rider.rotation.x=.228+.041*sin(t*2.99)+.09*magic
    return uniforms.wingTime.value
  }}
}
