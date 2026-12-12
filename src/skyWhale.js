// A humpback's tail beats in the vertical plane. Its long pectorals bank and
// twist separately. The saddle and blowholes stay on the rigid thorax.
import * as T from 'three'
import {Batch,TAU,clamp,smooth,rng,tint,vec} from './geometry.js'

const {min,max,sin,cos,PI,abs,floor,pow}=Math
const sides=[-1,1],ink=0x0c1124,brass=0xb47b3a,leather=0x59332c,gold=0xfad887
const pearl=0xc7f8f0
const earth=new T.SphereGeometry(1,12,8)
const bead=new T.SphereGeometry(1,6,4)
class Pigment extends Batch{
  puff(...args){this.shape(bead,...args)}
}
const mix=(a,b,t)=>a+(b-a)*t
const axis=(row,u)=>{
  const f=clamp(u)*(row.length-1),i=min(floor(f),row.length-2),t=f-i
  const a=row[max(0,i-1)],b=row[i],c=row[i+1],d=row[min(i+2,row.length-1)]
  return b.map((n,k)=>n+t*.5*((c[k]-a[k])+t*((2*a[k]-5*n+4*c[k]-d[k])+t*(3*(n-c[k])+d[k]-a[k]))))
}

// Swept cross sections, continuous through the seam. Reuse the shell normals
// on the granular, countershaded skin.
function sweep(batch,m,n,sample,flip=false){
  const points=[],colors=[],idx=[]
  for(let i=0;i<=m;i++)for(let j=0;j<n;j++){
    const [x,y,z,c]=sample(i/m,TAU*j/n)
    points.push(x,y,z);colors.push(c.r,c.g,c.b)
    const l=i*n+j,k=i*n+(j+1)%n
    if(i)flip?idx.push(l-n,k,l,l-n,k-n,k):idx.push(l-n,l,k,l-n,k,k-n)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx);g.computeVertexNormals();batch.add(g);g.dispose()
}
function piping(b,color,path,radius,steps=path.length*2,segments=5){
  const g=new T.TubeGeometry(new T.CatmullRomCurve3(path),steps,radius,segments)
  b.add(g,color);g.dispose()
}

// z, beam, top, bottom and height of the jaw hinge.
const keel=[
  [-5.82,.009,.092,.088,.09],[-5.47,.32,.186,-.049,.05],[-5.025,.39,.31,-.28,0],
  [-4.45,.248,.378,-.349,0],[-3.93,.31,.505,-.479,0],[-3.27,.517,.667,-.617,0],
  [-2.47,.77,.864,-.853,0],[-1.73,1.093,1.022,-1.02,0],[-.93,1.302,1.104,-1.138,0],
  [0,1.489,1.144,-1.208,0],[.93,1.554,1.15,-1.22,-.032],[1.46,1.544,1.14,-1.2,-.09],
  [1.94,1.508,1.084,-1.155,-.118],[2.48,1.429,.968,-1.057,-.096],
  [2.92,1.267,.788,-.905,-.043],[3.32,1.078,.622,-.757,.017],
  [3.63,.798,.48,-.597,.095],[3.844,.551,.367,-.436,.132],
  [3.954,.336,.296,-.228,.148],[4.003,.136,.237,.036,.154],[4.016,.005,.159,.15,.155]
]
function body(w){
  const {r,calf}=w
  const width=calf?1.046:1,round=(calf?1.142:1)*w.brow
  const base=tint(calf?0x405b80:0x212e57),deep=tint(calf?0x447fa2:0x145576)
  const blue=tint(w.hue),light=tint(calf?0xffeedc:0xe2dfc8)
  const offset=TAU*r(),vein=TAU*r()
  // A single section function also locates surface jewellery and tubercles.
  function at(row,a){
    const [z,x,top,low,hinge]=row,ny=cos(a),nx=sin(a)
    const lip=hinge+.058*smooth(3.293,2.01,z)*smooth(1.26,2.03,z)
    const zone=smooth(-1.44,1.56,z)*smooth(4.01,3.56,z)
    const v=clamp(-ny*4)*zone,g=.5+.5*cos(46*a+.35*sin(z*4))
    const jaw=zone*pow(clamp(1-abs(ny)*11),2)
    const shape=1-.021*v*g*g-.043*jaw+.035*zone*pow(clamp(1-abs(ny+.18)*6),2)
    return [x*nx*shape*width*mix(1,w.jaw,smooth(2.16,3.58,z)),lip+ny*((ny>0?top-lip:lip-low)*shape)*(ny>0?mix(1,round,smooth(1.95,3.36,z)):1),z]
  }
  w.pt=(z,a)=>{
    let lo=0,hi=1
    for(let j=0;j<16;j++){
      const k=(lo+hi)/2
      if(axis(keel,k)[0]<z)lo=k
      else hi=k
    }
    return vec(...at(axis(keel,(lo+hi)/2),a))
  }
  sweep(w.hide,calf?71:94,calf?72:96,(u,a)=>{
    const row=axis(keel,u),[x,y,z]=at(row,a),ny=cos(a)
    const color=base.clone().lerp(deep,clamp(.39+.45*sin(a*2.12+vein+z*.71)+.13*cos(a*11+z*.7)))
    const dapples=sin(z*19+x*6+y*7)+sin(a*34+z*5+offset)+sin(a*17+z*9-1.3*cos(x*9+y*11))
    const spots=clamp((dapples-.73)*.63)
    color.lerp(blue,spots*.54)
    const mask=smooth(-1.35,1.52,z)*smooth(4.005,3.72,z)
    const white=smooth(-.08,-.4,ny+.18*(mask-.48)+.039*sin(11*z)+.014*dapples)
    color.lerp(light,white)
    // Pleats are ridges of actual tissue, with a warm dark core.
    if(ny<0)color.multiplyScalar(1-pow(.5+.5*cos(46*a+.35*sin(4*z)),2)*mask*.57)
    if(abs(ny)<.045)color.lerp(tint(ink),mask)
    color.multiplyScalar(.965+.128*r())
    return [x,y,z,color]
  })
  // Nostril slits sit just ahead of the saddle.
  for(const s of sides){
    const p=w.pt(2.575,.107*s)
    w.hard.puff(deep,...p.toArray(),.082,.049,.183,-s*.19,.373)
    w.hard.puff(ink,p.x,p.y+.035,p.z,.036,.027,.154,-s*.19,.373)
    const seam=[],lower=[]
    for(let i=0;i<=34;i++){
      const z=mix(1.965,4.013,sin(i*PI/68))
      const p=w.pt(z,s*PI/2)
      seam.push(p.clone().add(vec(.034*s,-.008,.018*smooth(3.25,3.82,z))))
      lower.push(p.clone().add(vec(.031*s,-.054,.012*smooth(3.25,3.82,z))))
    }
    seam.push(vec(0,.147,4.034))
    lower.push(vec(0,.104,4.023))
    piping(w.hide,ink,seam,.029)
    piping(w.hide,0xa69a81,lower,.025)
    for(let i=0;i<4;i++){
      // Rows of tubercles: broad mounds supporting little sensorial hairs.
      for(let j=0;j<7;j++){
        const a=(.273+.341*i+.05*r())*s,z=2.36+.216*j+.12*r()
        const p=w.pt(z,a),n=w.pt(z,a).sub(w.pt(z,a+.02*s)).cross(vec(0,0,s)).normalize()
        const size=(.039+.064*r())*(calf?.65:1)
        w.hide.puff(blue,...p.toArray(),size*.78,size*.51,size*.914)
        if(r()<.64){
          p.addScaledVector(n,size*.378)
          w.hard.puff(r()<.17?gold:0x80adbf,...p.toArray(),size*.56,size*.375,size*.57)
        }
      }
    }
    // Small fields of marine acorn barnacles on the cheek.
    if(!calf)for(const [z,a,count] of [[2.89,1.754,14],[3.44,1.807,9],[1.511,1.257,6],[-2.7,.748,9]]){
      for(let i=0;i<count;i++){
        const b=a+.142*(r()-.5),p=w.pt(z+.48*(r()-.5),b*s),sz=.021+.051*r()
        const norm=vec(s*sin(b),cos(b),smooth(1.6,4,z)*.8).normalize()
        w.hard.pole(0xb89d7c,...p.toArray(),sz,sz,sz,0,0,-s*b)
        p.addScaledVector(norm,sz*.43)
        w.hard.puff(0xf9e8bb,...p.toArray(),sz*.78,sz*.31,sz*.78,0,0,-s*b)
        p.addScaledVector(norm,sz*.27)
        w.hard.dot(0x4c4640,...p.toArray(),sz*.52,sz*.27,sz*.52,0,0,-s*b)
      }
    }
    // Random markings have bilateral correspondences like star maps.
    for(let j=0;j<65;j++){
      const z=-4.7+8.32*r(),a=.52+.568*r()+sin(z*2+offset)*.16
      if(z>1.95&&a>1.02)continue
      const p=w.pt(z,s*a),size=.013+.038*r()**3
      const b=j%7===0?w.glow:w.hide
      b.puff(j%7===0?pearl:r()<.32?0x90dae4:0x5287a6,...p.toArray(),size,size,size*1.35)
    }
    // A row of pale markings on the flank follows the same curve in
    // mother and calf. The smaller flecks round it vary per animal.
    for(let i=0;i<w.dots;i++){
      const u=i/(w.dots-1)
      const z=-1.23+2.63*u,a=1.077+.143*sin(TAU*u+w.crest)+.061*cos(11.54*u)
      const p=w.pt(z,s*a),size=.046+.024*sin(4.77*u+w.crest)
      w.glow.puff(pearl,...p.toArray(),size*.689,size*.705,size)
      for(let k=0;k<3;k++){
        const mark=w.pt(z-.056*(k+1),s*(a-.062-.044*k))
        w.hide.puff(0x57b5c0,...mark.toArray(),.023,.027,.022)
      }
    }
    eye(w,s)
  }
  // Dorsal knuckles and a swept-back sickle rise above the tail stock.
  sweep(w.hide,24,18,(u,a)=>{
    const v=1-u,bow=.27*u*u
    return [cos(a)*.148*v,-.08+.783+.707*u,-2.965-.175*u-bow+.642*pow(v,1.86)*sin(a),base.clone().lerp(blue,.32+.22*cos(a))]
  })
  for(let i=0;i<7;i++){
    const p=w.pt(-3.53-i*.203,0),s=.11-.009*i
    w.hide.puff(base,...p.toArray(),s*.74,s,s*1.82,0,-.3)
  }
}

function eye(w,s){
  const q=w.pt(2.407,1.373*s),f=w.calf?1.06:.916
  const direction=vec(s*.878,.125,.455).normalize(),up=vec(-s*.125,.992,-.024).normalize()
  function pupil(b,color,l,x,y,z,dy=0,dz=0){
    const v=q.clone().addScaledVector(direction,l*f).addScaledVector(up,dy*f).add(vec(0,0,dz*f))
    b.shape(earth,color,v.x,v.y,v.z,x*f,y*f,z*f,-s*.478,0,s*.116)
  }
  pupil(w.hide,0x193653,.011,.074,.163,.271,.014)
  const eyelid={center:q.clone().addScaledVector(up,.023),index:-1}
  w.eyelids.push(eyelid)
  const layers=[w.glow,w.hard]
  const starts=layers.map(b=>b.p.length)
  pupil(w.hard,0x121b2c,.036,.076,.125,.21)
  pupil(w.hard,0x84511e,.097,.03,.107,.129,.012,.016)
  pupil(w.glow,0xba8632,.109,.029,.094,.11,.011,.021)
  pupil(w.hard,0x100d16,.127,.027,.085,.086,.01,.028)
  pupil(w.glow,0xfffbdb,.154,.011,.022,.022,.053,.063)
  pupil(w.glow,0x99d6e0,.154,.008,.009,.011,.044,.018)
  layers.forEach((b,i)=>{
    if(!b.eyes)b.eyes=new Map()
    for(let j=starts[i];j<b.p.length;j+=3)b.eyes.set(j,eyelid)
  })
  const arch=[],wrinkle=[]
  for(let j=-8;j<=8;j++){
    const v=j/8,top=.156-.128*v*v
    arch.push(q.clone().addScaledVector(direction,.026).add(vec(0,top,.256*v)))
    wrinkle.push(q.clone().addScaledVector(direction,.013).add(vec(0,top+.07,.287*v)))
  }
  piping(w.hide,0x416580,arch,.032)
  piping(w.hide,0x2d485d,wrinkle,.013)
}

// Beam distance, mean chord-line height, leading and trailing edges,
// half thickness and angle of attack. The flukes fork beyond the peduncle.
const pectoral=[
 [1.239,-.403,1.916,.694,.206,.087],[1.507,-.443,1.868,.535,.263,.16],
 [1.792,-.49,1.57,.266,.199,.162],[2.112,-.56,1.307,-.094,.149,.218],
 [2.643,-.72,.941,-.68,.122,.188],[3.153,-.854,.456,-1.091,.108,.164],
 [3.589,-.927,-.061,-1.45,.092,.057],[3.917,-.903,-.611,-1.756,.082,.015],
 [4.296,-.77,-1.28,-2.022,.049,-.06],[4.476,-.589,-1.936,-2.182,.038,-.137],
 [4.482,-.516,-2.3,-2.307,.002,0]]
const fluke=[
 [0,.014,-4.81,-5.554,.191,.083],[.336,.027,-4.937,-5.945,.181,.102],
 [.878,.105,-5.025,-5.901,.15,.138],[1.412,.108,-5.143,-5.931,.11,.132],
 [1.94,.048,-5.302,-6.042,.095,.17],[2.343,-.097,-5.602,-6.167,.061,.215],
 [2.684,-.304,-6.019,-6.293,.038,.238],[2.902,-.437,-6.42,-6.42,.003,0]]
function foil(w,s,wing){
  const {calf,r}=w,offset=r()*TAU
  const span=wing?(calf?.837:1)*w.armSpan:(calf?.92:1)*w.flukeSpan
  const u0=wing?1.28:0,aqua=tint(w.hue),under=tint(0xeddcc1)
  const axisRows=wing?pectoral:fluke
  const point=(u,a)=>{
    const [distance,y,front,back,depth,pitch]=axis(axisRows,u)
    const v=sin(a),ny=cos(a),inner=smooth(0,.155,u)*smooth(1,.84,u)
    const notch=(1+cos(u*TAU*(wing?10:14)))*.5
    const edge=inner*(wing?.081:.045)*notch*pow(v,12)
    const chord=.5*(front-back)*v+edge,beam=(distance-u0)*span+u0
    return [s*beam,y+ny*depth+pitch*chord,(front+back)*.5+chord]
  }
  sweep(w.hide,wing?67:47,calf?12:16,(u,a)=>{
    const [x,y,z]=point(u,a)
    const ny=cos(a),v=sin(a)
    const frost=sin(9*x+17*z+offset)*.065+.079*sin(x*18-z*13+offset)
    const tone=tint(wing?0x193252:0x2e476b).lerp(aqua,clamp(.182+.14*sin(x*7+z*4)+.27*ny-.2*v))
    const leading=wing?smooth(.275,.815,v+frost+u*.302):smooth(.9,1,v+frost)
    const aft=smooth(.828,1,-v+frost)
    const bright=max(leading,wing?aft*.34:aft*.91,smooth(.723,.951,u+frost*.423))
    const underside=wing?.876:smooth(-.1,.3,w.blaze-.18*sin(u*13+w.crest)+.31*v+frost)
    tone.lerp(under,clamp(bright+underside*smooth(.18,-.71,ny))*smooth(-.08,.28,u))
    if(!wing&&ny>0){
      const stripe=smooth(-.079,.141,u-.75+w.blaze*.65+frost-.196*cos(v*4+w.crest))
      tone.lerp(tint(0x83b2bd),.47*stripe)
    }
    tone.multiplyScalar(.94+.139*r())
    return [x,y,z,tone]
  },s>0)
  if(wing){
    for(let i=1;i<10;i++){
      const u=i/10,p=point(u,PI/2),sz=(1.4-u)*.075
      w.hide.puff(0xd8d5bf,...p,sz*1.45,sz*.874,sz)
    }
    // White leading edge with a scattered milky wash on the upper fin.
    for(let i=0;i<66;i++){
      const u=.22+.691*r(),a=.8-r()*.94,sz=.017+.036*r()
      w.hide.dot(r()<.34?0x93c2c3:0xfdead0,...point(u,a),sz,.018,sz*1.19,.6*s)
    }
  }
  // Each side has its own pale blue motes and raised scar tissue.
  for(let i=0;i<22;i++){
    const u=.105+r()*.774,sz=.01+.024*r()
    w.glow.dot(0x8be5ec,...point(u,-.38-.355*r()),sz*1.05,sz*.66,sz*1.65,s*.28)
  }
}

// The gold piping and oxidised fittings sit on broad, arched bands.
// Sling eyes are low enough to be visible below the deck of the town.
function tack(w){
  const {hard,glow}=w
  for(const s of sides){
    const fasten=[]
    for(const start of [-1.233,1.616]){
      const aft=start<0,handle=[],pipingL=[],pipingR=[]
      const fit=(t,x)=>{
        const a=.413+t*1.007,z=start+(aft?-.284:.269)*sin(t*PI/2)+x
        const n=vec(s*sin(a),cos(a),aft?-.223:.04)
        return w.pt(z,a*s).addScaledVector(n,.034)
      }
      for(let i=0;i<=16;i++){
        const f=i/16,p=fit(f,0)
        handle.push(p);pipingL.push(fit(f,-.068));pipingR.push(fit(f,.068))
        if(i%2===1)hard.dot(gold,p.x+s*.067*sin(.413+1.007*f),p.y+.068*cos(.413+1.007*f),p.z,.027)
      }
      piping(hard,leather,handle,.084,21,8)
      piping(hard,brass,pipingL,.029)
      piping(hard,brass,pipingR,.029)
      const p=handle.at(-1),q=p.clone().add(vec(s*.136,0,0))
      fasten.push(q)
      hard.puff(0x88623f,...p.toArray(),.108,.179,.179)
      const torus=new T.TorusGeometry(.127,.031,6,22)
      hard.shape(torus,gold,...q.toArray(),1,1,1,s*PI/2)
      torus.dispose()
      hard.dot(0x158a9a,...q.toArray(),.081,.119,.088)
      glow.dot(0xc6fff8,q.x+s*.056,q.y,q.z,.039,.072,.059)
    }
    const chain=[]
    for(let i=0;i<=48;i++){
      const t=i/48,drip=sin(PI*t),z=mix(fasten[0].z,fasten[1].z,t)
      const p=w.pt(z,(1.425+.209*drip)*s)
      p.x+=s*mix(.153,.115,drip)
      p.y+=.048*drip;p.z=z
      chain.push(p)
      if(i%4===0){
        hard.puff(i%8===0?gold:0x4eafb3,...p.toArray(),.051,.05,.069)
        const end=p.clone().add(vec(0,-.093-.083*drip+sin(i*.492)*.032,0))
        hard.beam(brass,...p.toArray(),...end.toArray(),.011)
        hard.dot(gold,...end.toArray(),.035,.064,.038)
      }
    }
    piping(hard,brass,chain,.017)
    // A small drop pendant marks the village's seal on each side.
    const hanger=chain[20].clone().add(vec(s*.027,0,0))
    const drop=hanger.clone().add(vec(0,-.395,0))
    hard.beam(gold,...hanger.toArray(),...drop.toArray(),.021)
    const loop=new T.TorusGeometry(.139,.018,5,20)
    hard.shape(loop,gold,...drop.toArray(),1.36,1,1,s*PI/2,PI/2)
    loop.dispose()
    hard.dot(brass,...drop.toArray(),.073,.188,.12)
    glow.dot(0x60e2c9,...drop.toArray(),.10,.148,.092)
    hard.puff(gold,drop.x,drop.y-.204,drop.z,.035)
  }
}

// The pigment uses coordinates on the unswum animal so the mineral pattern
// remains in place as the skin bends. One small repeating texture supplies
// independent values for the dapple, scratches and pinpricks.
function enamel(w){
  const size=128,r=rng('pigment|'+w.seed),data=new Uint8Array(size*size*4)
  for(let i=0;i<data.length;i++)data[i]=floor(r()*256)
  const noise=w.noise=new T.DataTexture(data,size,size,T.RGBAFormat)
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipMapLinearFilter
  noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.generateMipmaps=true;noise.needsUpdate=true
  const material=new T.MeshPhongMaterial({vertexColors:true,specular:0x243847,shininess:35})
  material.onBeforeCompile=shader=>{
    shader.uniforms.granules={value:noise}
    shader.vertexShader='varying vec3 bronze;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bronze=position;')
    shader.fragmentShader='uniform sampler2D granules; varying vec3 bronze;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 uvWhale = vec2(.67*bronze.x-.73*bronze.y+.18*bronze.z, .28*bronze.x+.73*bronze.y+.93*bronze.z);
      vec4 wale=texture2D(granules, uvWhale*.082);
      vec4 grain=texture2D(granules,uvWhale*.747 + wale.br*.006);
      vec4 dapple=texture2D(granules, uvWhale*.027 + wale.rr*.0033);
      float wet=.65+.31*grain.x+.203*wale.g+.242*dapple.b;
      float stardust=smoothstep(.685,.785,wale.b*dapple.r+.086*grain.g);
      float dust=smoothstep(.868,.91,grain.a)*.174;
      float shade=1.0-smoothstep(.12,.28,diffuseColor.r);
      diffuseColor.rgb=diffuseColor.rgb*wet+shade*(.26*stardust+dust)*vec3(.64,.81,1.);
      diffuseColor.rgb += shade*vec3(.006,.04,.049)*smoothstep(.231,.833,dapple.r)*smoothstep(.27,.678,grain.b);
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float sheen=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=vec3(.021,.137,.17)*sheen*sheen;
      #include <opaque_fragment>
    `)
  }
  return material
}

function jointChain(root,all,joints){
  const chain=[]
  let parent=root
  for(const p of joints){
    const bone=new T.Bone()
    bone.position.copy(p)
    if(chain.length)bone.position.sub(chain.at(-1).point)
    parent.add(bone);parent=bone
    chain.push({index:all.length,bone,point:p});all.push(bone)
  }
  return chain
}
function rig(w){
  const center=new T.Bone(),bones=[center]
  w.root.add(center)
  w.peduncle=jointChain(center,bones,[-2.31,-2.94,-3.66,-4.47,-5.02,-5.556].map(z=>vec(0,0,z)))
  w.blades=sides.map(s=>jointChain(center,bones,[1.32,1.981,2.764,3.51,4.039].map((x,i)=>vec(x*s,-.45-.097*i,1.16-.549*i))))
  for(const eye of w.eyelids){
    const [{index,bone}]=jointChain(center,bones,[eye.center])
    eye.index=index;eye.bone=bone
  }
  const skin=w.skeleton=new T.Skeleton(bones)
  w.root.updateMatrixWorld(true);skin.calculateInverses()
  const pigment=enamel(w)
  const metal=new T.MeshPhongMaterial({vertexColors:true,specular:0x785b39,shininess:46})
  const gleam=new T.MeshBasicMaterial({vertexColors:true})
  const midnight=w.midnight={value:0},pulse=w.pulse={value:0}
  gleam.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{midnight,pulse})
    shader.vertexShader='uniform float midnight,pulse;\n'+shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      float flare=max(.0,sin(pulse+.62*position.z));
      vec3 tint=color.b<.19 ? vec3(1.44,1.26,1.01) : vec3(.245,1.21,1.38)+vec3(.24,.72,.81)*flare;
      vColor.rgb*=mix(vec3(1.07),tint,midnight);
    `)
  }
  for(const [batch,mat,name] of [[w.hide,pigment,'Indigo and ivory'],[w.hard,metal,'Jewellery'],[w.glow,gleam,'Starlight']]){
    const idx=[],weights=[]
    for(let i=0;i<batch.p.length;i+=3){
      const blink=batch.eyes?.get(i)
      if(blink){
        idx.push(blink.index,0,0,0)
        weights.push(1,0,0,0)
        continue
      }
      const x=batch.p[i],z=batch.p[i+2],wing=i>=batch.armStart&&i<batch.armEnd
      const chain=wing?w.blades[x>0?1:0]:w.peduncle
      const d=wing?abs(x):-z
      const distance=j=>wing?abs(chain[j].point.x):-chain[j].point.z
      let j=0
      while(j<chain.length-1&&distance(j)<d)j++
      const [a,b]=[j?distance(j-1):distance(0)-(wing ? .1 : .27),distance(j)]
      const f=clamp((d-a)/(b-a))
      idx.push(j?chain[j-1].index:0,chain[j].index,0,0)
      weights.push(1-f,f,0,0)
    }
    const g=batch.mesh(mat).geometry
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4))
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    const mesh=new T.SkinnedMesh(g,mat)
    mesh.bind(skin,new T.Matrix4())
    mesh.name=name
    mesh.boundingSphere=new T.Sphere(vec(0,0,-1),7.46)
    mesh.castShadow=mat!==gleam;mesh.receiveShadow=mat!==gleam
    w.root.add(mesh)
  }
  w.hide=w.hard=w.glow=null
}

// Each blow is a puff from paired nostrils. The first particles rise almost
// vertically. Lower, later droplets spread downwind as the vapour fades.
function blow(w){
  const p=w.pt(2.575,.107)
  const r=w.r,n=260,points=[],center=[]
  for(let j=0;j<n;j++){
    points.push(j%2?1:-1,r(),r(),r())
    center.push(0,0,0)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(center,3))
  g.setAttribute('spray',new T.Float32BufferAttribute(points,4))
  const mist=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{elapsed:{value:0},midnight:w.midnight},
    vertexShader:`
      attribute vec4 spray;
      uniform float elapsed;
      varying float veil;
      void main(){
        float f=elapsed*.43-.544*spray.z;
        vec3 p=vec3(spray.x*(.143+f*.147),.0,.0);
        p.x+=sin(spray.y*6.283)*f*.943*spray.w;
        p.y=f*(2.946+1.079*spray.w)-2.3*f*f;
        p.z=f*(.17+.59*spray.w*cos(spray.y*6.283))-f*f*.967;
        float age=smoothstep(0.,.02,f)*(1.-smoothstep(.23,.776,f));
        veil=age*(spray.w<.21?.72:.16);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=(spray.w<.21?.019:.104+f*.265)*520.*projectionMatrix[1][1]*length(modelMatrix[0].xyz);
        if(projectionMatrix[3][3]==.0)gl_PointSize/=max(1.,-eye.z);
        gl_PointSize=clamp(gl_PointSize,1.,96.);
      }`,
    fragmentShader:`
      varying float veil;
      uniform float midnight;
      void main(){
        float p=length(gl_PointCoord-.5);
        gl_FragColor=vec4(mix(vec3(.71,.9,1.),vec3(.117,.265,.375),midnight),veil*(1.-smoothstep(0.,.5,p)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  w.spray=new T.Points(g,mist)
  w.spray.position.set(0,p.y+.034,p.z)
  w.spray.frustumCulled=false
  w.spray.raycast=()=>{}
  w.root.add(w.spray)
}

export class SkyWhale{
  constructor(seed,id='elder'){
    this.seed=seed+'|flight|'+id
    const r=this.r=rng(this.seed)
    this.root=new T.Group()
    this.calf=id==='calf'
    this.phase=TAU*r()
    this.period=12+6*r()
    const family=rng(seed+'|fluke')
    this.hue=[0x5798b1,0x6589af,0x3fabb2,0x467ba8,0x657eb7][floor(family()*5)]
    this.brow=.91+.159*family()
    this.jaw=.926+.122*family()
    this.armSpan=.935+.106*family()
    this.flukeSpan=.889+.148*family()
    this.blaze=.35+.196*family()
    this.dots=6+floor(family()*4)
    this.crest=TAU*family()
    this.eyelids=[]
    this.hide=new Pigment();this.hard=new Pigment();this.glow=new Pigment()
    body(this)
    if(!this.calf)tack(this)
    for(const s of sides)foil(this,s,false)
    for(const batch of [this.hide,this.hard,this.glow])batch.armStart=batch.p.length
    for(const s of sides)foil(this,s,true)
    for(const batch of [this.hide,this.hard,this.glow])batch.armEnd=batch.p.length
    rig(this)
    blow(this)
    this.pt=null
    this.update(0,0)
  }
  update(time,night=0){
    const phase=time*(this.calf?1.54:1.044)+this.phase
    for(const [i,{bone}] of this.peduncle.entries()){
      const bend=(.08+.019*i)*sin(phase-.59*i)
      bone.rotation.set(bend,.036*sin(phase*.594-.47*i),.027*sin(phase-.493*i))
    }
    for(const [j,chain] of this.blades.entries()){
      const s=sides[j]
      for(const [i,{bone}] of chain.entries()){
        const pull=sin(phase-.47*i-.355*s-.831)
        bone.rotation.set(.032*cos(phase-.171*i),s*.033*sin(phase+.421*i),s*pull*(i===0?.197:.083))
      }
    }
    const t=(time+this.phase*2)%this.period
    const lid=smooth(0,.191,abs(t-3.337))
    for(const eye of this.eyelids)eye.bone.scale.y=.043+.957*lid
    this.spray.visible=t<3.1
    this.spray.material.uniforms.elapsed.value=t
    this.midnight.value=night
    this.pulse.value=time*1.83+this.phase
  }
  dispose(){
    this.root.traverse(o=>{
      o.geometry?.dispose();o.material?.dispose()
    })
    this.root.removeFromParent()
    this.skeleton.dispose();this.noise.dispose()
  }
}
