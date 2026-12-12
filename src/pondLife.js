// Sheltered shelves between Whitewater Falls and the millpond gate.
import * as T from 'three'
import {Batch,rng,clamp,smooth,TAU,tint,vec} from './geometry.js'
const {sin,cos,max,min,abs,sqrt,pow}=Math
const PI=Math.PI
const sides=[-1,1]
const hot=0xffae22
const blooms=[[0xe75771,0xffebe5],[0xfb96af,0xfff1d6],[0xbf80da,0xffe1ef],[0xf8b575,0xffffdd],[0xf87881,0xfff5ca]]
const leafPaint=[0x397350,0x598946,0x3a8860,0x78963c,0x458751,0x437757]
const choice=(r,list)=>list[Math.floor(r()*list.length)]
function grain(b,p,color){
 b.p.push(...p);b.c.push(color.r,color.g,color.b);b.n.push(0,1,0)
}
function square(b,i,stride){
 const q=i-stride
 b.i.push(i,q,q-1,q-1,i-1,i)
}
function paint(b,mat,name){
 const mesh=b.mesh(mat,false)
 mesh.name=name;mesh.userData.dynamic=true
 mesh.geometry.computeVertexNormals()
 return mesh
}
// Capillary veins need a ribbon, not a tube. Their widths taper at the
// margins. One pair of triangles replaces 32 for every little segment.
function stroke(b,paint,from,to,width){
 const start=b.p.length/3,dx=to[0]-from[0],dz=to[2]-from[2]
 const inv=width/Math.max(.0001,Math.hypot(dx,dz)),color=new T.Color(paint)
 for(const p of [from,to])for(const d of sides)grain(b,[p[0]+dz*d*inv,p[1]+.00082,p[2]-dx*d*inv],color)
 square(b,start+3,2)
}
function pad(b,x,z,size,angle,r){
 const col=new T.Color(choice(r,leafPaint)),vein=new T.Color(0xa7b647)
 const N=48,rows=6,height=.024+r()*.012,warp=r()*TAU
 const pos=(u,v)=>{
  const a=angle+u*6.002
  const dist=size*v*(1+.033*sin(7*a)+.018*cos(13*a))
  return [x+dist*sin(a),height+v*v*(.015+.012*sin(a*3+warp))+.0032*cos(12*a)*v,z+dist*cos(a)*.927]
 }
 for(let i=0;i<=N;i++){
  for(let j=0;j<=rows;j++){
   const v=j/rows,a=i/N
   const c=col.clone().lerp(vein,(i%4===0?.18:0)+v**8*.12).multiplyScalar((.69+.32*v)*(.936+.15*r()))
   grain(b,pos(a,max(.007,v)),c)
   if(i&&j)square(b,b.p.length/3-1,rows+1)
  }
 }
 for(let j=0;j<12;j++){
  const u=j/12
  for(let k=0;k<4;k++){
   const from=pos(u,.065+k*.204),to=pos(u,.269+k*.204)
   stroke(b,tint(0xadbc71,.76),from,to,.00185-.0003*k)
  }
 }
 // Clear beads of dew catch white sky over the waxy surface.
 for(let i=0;i<3;i++){
  const [u,y,v]=pos(r(),.26+.52*r()),d=(.004+.014*r())*min(1,size*5)
  b.rock(0x749b76,u,y+.003,v,d,d*.65,d)
  b.dot(0xe1f4cb,u-.24*d,y+.58*d,v+.29*d,d*.43,d*.23,d*.43)
 }
}
function flower(b,x,z,s,palette,r,n){
 const pink=new T.Color(palette[0]),cream=new T.Color(palette[1])
 // Five sepals and a green calyx clasp the flower at water level.
 b.puff(0x4c7637,x,.021+.027*s,z,.069*s,.071*s,.07*s)
 for(let i=0;i<5;i++){
  const a=n+TAU*i/5
  b.dot(0x527c43,x+.057*s*sin(a),.024+.031*s,z+.057*s*cos(a),.035*s,.019*s,.071*s,a,-.28)
 }
 for(let i=b.closed.length;i<b.p.length;i++)b.closed.push(b.p[i])
 const petal=(a,length,w,angle,layer)=>{
  const bend=.26+.14*r(),sweep=r()*.076-.038
  const tangent=cos(a),normal=sin(a)
  const root=.021*layer+.048,grainScale=.84+r()*.22
  const baseTone=cream.clone().lerp(pink,.94-.11*layer)
  // Store the tightly folded bud as a second position for every petal.
  for(let j=0;j<=8;j++){
   const v=j/8,profile=pow(max(.0004,sin(PI*pow(v,.864))),.69)
   for(let i=0;i<=4;i++){
    const u=(i-2)*.5,across=(u*w*profile+sweep*v)*s
    const curl=(.029*u*u+.005*cos(u*PI*3))*profile
    function place(rot,spread){
     const d=(.022+length*v*cos(rot)-curl*sin(rot))*s
     const rise=(length*v*sin(rot)+bend*length*v*v+curl*cos(rot))*s
     return [x+d*normal+across*tangent*spread,.029+root*s+rise,z+d*tangent-across*normal*spread]
    }
    const c=baseTone.clone().lerp(cream,.23+.46*v-.19*u*u).multiplyScalar((.61+.63*v+.046*cos(3*u*PI))*grainScale)
    grain(b,place(angle,1),c)
    // At dusk the tips curl back in and meet over the pollen. The outer
    // petals wrap a slightly larger arc than the tightly furled inner ones.
    const folded=(.029*(1-v)+.006+.057*(1-layer*.092)*sin(PI*v))*s
    const foldW=(u*w*profile*.397+sweep*v*(1-v)*.437)*s
    b.closed.push(x+folded*normal+foldW*tangent,
      .026+s*(.031+.007*layer+v*(.224-.009*layer)+.004*abs(u)),
      z+folded*tangent-foldW*normal)
    if(j&&i)square(b,b.p.length/3-1,5)
   }
  }
 }
 for(let l=0;l<4;l++){
  const count=13-l*2
  for(let k=0;k<count;k++)petal(k*TAU/count+n+l*2.34+.071*r(),(.256-l*.039)*(.84+r()*.27),.056-.006*l,.042+l*.228+r()*.134,l)
 }
 b.rock(0xd87920,x,.03+s*.143,z,.067*s,.047*s,.067*s)
 for(let j=0;j<29;j++){
  const a=j*2.4+n,d=(.013+.053*sqrt(j/29))*s
  const y=.032+(.161+.046*r())*s
  b.beam(hot,x+.54*d*sin(a),.02+.124*s,z+.54*d*cos(a),x+d*sin(a),y,z+d*cos(a),.0047*s)
  b.rock(j%3?0xffc532:0xf88e0a,x+d*sin(a),y,z+d*cos(a),.008*s,.013*s,.008*s,a,0,.12)
 }
 for(let i=b.closed.length;i<b.p.length;i+=3){
  b.closed.push(x+(b.p[i]-x)*.38,.027+(b.p[i+1]-.027)*.74,z+(b.p[i+2]-z)*.38)
 }
}
function reed(b,x,z,level,r){
 const scale=.73+r()*.53
 for(let i=0;i<11;i++){
  const a=i*2.4+r(),h=(.56+r()*.66)*scale,lean=.12+r()*.46
  const c=new T.Color(choice(r,[0x536f2a,0x8faa3e,0x446d35,0x829639,0x628035]))
  const wide=.009+.027*r()
  for(let j=0;j<=7;j++){
   const v=j/7,k=lean*v**1.62,w=wide*(1-v**1.97)
   for(let m=-1;m<=1;m++){
    grain(b,[x+k*sin(a)+w*m*cos(a),level-.1+h*v-.27*lean*v**4+(m===0?.006:0),z+k*cos(a)-w*m*sin(a)],c.clone().multiplyScalar((.47+.76*v)*(m===0?1.23:.92)))
    if(j&&m>-1)square(b,b.p.length/3-1,3)
   }
  }
 }
 for(let i=0;i<2;i++){
  const h=.97*scale+r()*.19,dx=(r()-.5)*.27,dz=(r()-.5)*.28
  const y=level+h
  b.beam(0x889849,x,level-.09,z,x+dx,y+.085,z+dz,.0085)
  b.puff(0x894621,x+dx,y,z+dz,.027,.117,.027,0,dz*.76,-dx*.83)
  b.puff(0xc2773e,x+dx,y+.09,z+dz,.017,.037,.017)
  b.dot(0xe5b969,x+dx,y+.125,z+dz,.009,.039,.009)
 }
}
function insect(){
 const b=new Batch(),w=new Batch(),teal=0x1a8495,dark=0x122235,mint=0x54d8bf
 b.puff(dark,0,0,.016,.035,.028,.058)
 b.puff(teal,0,.011,.016,.033,.023,.052)
 b.puff(0x172331,0,.004,.079,.043,.024,.03)
 for(let i=0;i<10;i++){
  const rad=.016-i*.00076,z=-.026-i*.024
  b.puff(i%3?0x11729b:0x215776,0,.004+.017*i*i*.01,z,rad,.83*rad,.022)
  b.cyl(i%2?mint:dark,0,.005+.017*i*i*.01,z+.009,rad+.0009,.005,rad+.0009,0,PI/2)
 }
 for(const side of sides){
  b.puff(0x0b524b,side*.025,.009,.084,.023,.024,.024)
  b.puff(0x16a49b,side*.029,.017,.089,.019,.018,.015)
  b.puff(0x173a53,side*.034,.022,.097,.014,.011,.009)
  b.puff(0xd6f4dc,side*.033,.028,.104,.0037)
  b.beam(dark,.011*side,.027,.061,.018*side,.027,-.011,.0049)
  b.beam(0xcd9840,.029*side,.001,.041,.033*side,.001,.005,.0037)
  for(let j=0;j<3;j++){
   const z=.016*j
   b.beam(dark,0,-.001,z,side*.039,-.029,z-.025,.0037)
   b.beam(dark,side*.039,-.029,z-.025,side*.026,-.056,z+.025,.0026)
   b.beam(mint,side*.025,.019,z-.011,side*.03,.01,z,.0031)
  }
  for(let i=0;i<2;i++){
   const coord=(v,u)=>{
    const extent=(i?.243:.272)*v
    const width=(i?.046:.032)*pow(max(.0001,sin(PI*pow(v,i?.81:1.23))),.56)
    return [side*(.015+extent),.018+.031*v+.006*sin(v*PI)+.004*(1-u*u),.038-i*.044+v*(i?-.104:.061)+width*u]
   }
   for(let j=0;j<=15;j++){
    const f=j/15
    for(let n=0;n<=4;n++){
     const value=new T.Color(0xc9f6fd).lerp(new T.Color(0x41b0ac),.48+.44*sin(f*4+n*.23))
     grain(w,coord(f,(n-2)/2),value)
     if(n&&j)square(w,w.p.length/3-1,5)
    }
    if(j){
     for(const v of [-1,0,1])stroke(w,v&&j>11&&j<15?0x6c3416:0x27474b,coord((j-1)/15,v),coord(f,v),v===1?.0018:.00078)
     if(j%2)stroke(w,0x3d7874,coord(f,-.95),coord(f-.038,.99),.00067)
     else{
      stroke(w,0x2f877e,coord(f-.01,-.95),coord(f-.028,0),.00058)
      stroke(w,0x2f877e,coord(f+.017,.84),coord(f-.028,0),.00058)
     }
    }
   }
  }
 }
 const body=b.mesh(new T.MeshPhongMaterial({vertexColors:true,shininess:67,specular:0x74bfab,emissive:0x02151b}),false)
 const wing=w.mesh(new T.MeshPhongMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.57,specular:0x99eef5,shininess:29}),false)
 return {body,wing}
}
function flight(root,clock){
 const {body,wing}=insect()
 const wings=new T.InstancedMesh(wing.geometry,wing.material,5)
 const flies=new T.InstancedMesh(body.geometry,body.material,5)
 wing.material.forceSinglePass=true
 wing.material.onBeforeCompile=shader=>{
  shader.uniforms.beat=clock
  shader.vertexShader='uniform float beat;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float flap=sin(beat*42.+instanceMatrix[3].x*15.)*.24+.047;
   transformed.y+=abs(position.x)*flap;
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   float facing=abs(dot(normalize(vViewPosition),normalize(vNormal)));
   diffuseColor.rgb*=vec3(.74+.35*sin(facing*12.),1.,1.3-.34*cos(facing*14.));
   diffuseColor.a=clamp(diffuseColor.a+.27-.46*diffuseColor.g,.19,.84);
  `)
 }
 wings.name='Iridescent wings';flies.name='Pond hawkers'
 for(const m of [flies,wings]){m.frustumCulled=false;m.userData.dynamic=true;root.add(m)}
 return {flies,wings}
}
function effects(root,flowers,pads){
 const shade=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:`varying vec2 coord;void main(){coord=uv-.5;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 coord;void main(){
    gl_FragColor=vec4(.009,.031,.026,.61*(1.-smoothstep(.14,.5,length(coord))));
  }`
 }),flowers.length+pads.length)
 const at=new T.Object3D()
 for(const [i,p] of [...flowers,...pads].entries()){
  at.position.set(p.x+.014,.012,p.z+.025)
  at.scale.setScalar(p.scale ? .612*p.scale : p.r*2.46)
  at.updateMatrix()
  shade.setMatrixAt(i,at.matrix)
 }
 shade.renderOrder=-1
 shade.userData.dynamic=true
 shade.name='Shade on the water'
 root.add(shade)
 const rings=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 coord; varying float sparkle;
   void main(){coord=uv-.5;sparkle=instanceColor.x;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 coord;varying float sparkle;void main(){
   float d=length(coord);
   float l=exp(-abs(d-.463)*203.)+.44*exp(-abs(d-.393)*112.);
   float a=.45+.45*cos(atan(coord.x,coord.y)*2.5+.4);
   gl_FragColor=vec4(.85,.97,1.,l*sparkle*a);
  }`
 }),30)
 const sparks=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 coord;varying float shine;
   void main(){coord=uv-.5;shine=instanceColor.x;vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    p.xy+=position.xy*length(instanceMatrix[0].xyz);gl_Position=projectionMatrix*p;}`,
  fragmentShader:`varying vec2 coord;varying float shine;void main(){
   float d=length(coord);
   gl_FragColor=vec4(1.,.8,.168,(exp(-d*9.)+.94*exp(-d*d*682.))*shine);
  }`
 }),76)
 sparks.name='Gold fireflies';rings.name='Water rings'
 for(const m of [rings,sparks]){m.frustumCulled=false;m.userData.dynamic=true;root.add(m)}
 return {rings,sparks,shade}
}

export function waterGarden(map,parent,clock){
 const r=rng(map.seed+'|millpond garden')
 const b=new Batch(),leaves=new Batch(),rushes=new Batch()
 b.closed=[]
 const flowers=[],pads=[],stalks=[]
 function place(side,z0,shift,scale,paint){
  const x=map.riverX(z0)+side*(map.rWidth(z0)*.582+shift)
  const z=z0+(r()-.5)*.07
  flowers.push({x,z,scale})
  flower(b,x,z,scale,blooms[paint],r,r()*TAU)
  for(let j=0;j<28;j++){
   const a=2.399*j+side*.9,dist=.129+.148*sqrt(j)
   const xx=x+cos(a)*dist,zz=z+sin(a)*dist
   const rad=.083+.145*r()
   if(abs(xx-map.riverX(zz))<.67||map.height(xx,zz)>-.745||zz> -3.61||zz< -8.7)continue
   if(pads.some(p=>Math.hypot(xx-p.x,zz-p.z)<(p.r+rad)*.84))continue
   pads.push({x:xx,z:zz,r:rad})
   pad(leaves,xx,zz,rad,r()*TAU,r)
   const onset=sin(xx*42+zz*17)*.28+.31
   for(let i=stalks.length;i<leaves.p.length;i+=3)stalks.push(xx,zz,onset)
  }
 }
 place(-1,-5.54,0,1.19,0)
 place(-1,-6.24,-.16,.91,1)
 place(-1,-5.28,-.601,.718,3)
 place(-1,-6.95,.055,.759,2)
 place(-1,-4.38,-.124,.89,2)
 place(-1,-4.86,.18,.636,1)
 place(1,-5.1,.041,.96,0)
 place(1,-5.8,-.14,.817,1)
 place(1,-6.83,-.101,1.05,2)
 place(1,-7.48,-.243,.657,3)
 for(const side of sides)for(let i=0;i<11;i++){
  const z=-7.68+i*.359+.133*r()
  let x=map.riverX(z)+side*(map.rWidth(z)+r()*.33)
  let y=map.height(x,z)
  if(y>.14||y<-.82)continue
  reed(rushes,x,z,y,r)
 }
 const opening={value:1},taint={value:0},breeze={value:1},growth={value:1}
 const petals=paint(b,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,specular:0x4f2531,shininess:31}),'The water lilies')
 petals.geometry.setAttribute('bud',new T.Float32BufferAttribute(b.closed,3))
 const plates=paint(leaves,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,specular:0x476644,shininess:41}),'Waxed lily pads')
 plates.geometry.setAttribute('stalk',new T.Float32BufferAttribute(stalks,3))
 const stems=paint(rushes,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Reed beds')
 parent.add(petals,stems);petals.add(plates)
 for(const mesh of [petals,plates,stems]){
  mesh.geometry.computeBoundingSphere()
  mesh.geometry.boundingSphere.radius+=.25
  const plant=mesh===stems,flower=mesh===petals
  const mat=mesh.material
  mat.userData.worn=true
  mat.customProgramCacheKey=()=>mesh.name+'-life-1'
  mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{pollution:taint,hours:clock,unfold:opening,breeze,leafGrowth:growth})
   shader.vertexShader=(flower?'attribute vec3 bud;':plant?'':'attribute vec3 stalk;')+'uniform float unfold,hours,breeze,leafGrowth;varying vec3 leafPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    leafPoint=position;
    ${flower?'transformed=mix(bud,position,unfold);':''}
    ${!flower&&!plant?`float leafSize=smoothstep(stalk.z,stalk.z+.45,leafGrowth);
      transformed.xz=mix(stalk.xy,position.xz,leafSize);
      transformed.y-=.024*(1.-leafSize);`:''}
    ${plant?`float gust=sin(1.96*hours+position.z*3.3+position.x)*breeze;
     transformed.x+=.069*gust*smoothstep(-.18,.89,position.y);
     transformed.z+=.028*gust*smoothstep(-.18,.89,position.y);`:
    `transformed.y+=.007*sin(hours*1.8+position.x*2.+position.z*2.8);
     transformed.z+=.0045*sin(hours*1.19+position.z*3.1);`}
   `)
   shader.fragmentShader='uniform float pollution; varying vec3 leafPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float grain=fract(sin(dot(floor(leafPoint.xz*520.),vec2(13.439,4.3115)))*4118.724);
    float flecks=sin(leafPoint.x*99.+sin(leafPoint.z*73.))*sin(leafPoint.z*147.+sin(leafPoint.x*68.));
    float age=clamp(pollution+.18*pollution*flecks,0.,1.);
    diffuseColor.rgb*=.951+.08*grain+.047*flecks;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.167,.047)*(.41+diffuseColor.g),age);
   `)
  }
 }
 const {flies,wings}=flight(petals,clock)
 const {rings,sparks,shade}=effects(petals,flowers,pads)
 for(const mesh of [flies,wings,rings,sparks]){
  mesh.boundingSphere=new T.Sphere(vec(map.riverX(-5.6),.42,-5.6),4.8)
  mesh.frustumCulled=true
 }
 const obj=new T.Object3D(),c=new T.Color()
 const lightSeeds=Array.from({length:76},()=>[r(),r(),r(),r(),r()])
 function set(mesh,i,x,y,z,s,light){
  obj.position.set(x,y,z);obj.scale.setScalar(s);obj.updateMatrix()
  mesh.setMatrixAt(i,obj.matrix)
  if(light!=null)mesh.setColorAt(i,c.setScalar(light))
 }
 function update(town){
  const climate=town?.climate,daylight=climate?.today
  const time=clock.value,days=(town?.time||0)+1/3,hour=days%1*24
  const dawn=daylight?.sunrise??6,dusk=daylight?.sunset??18
  const sun=smooth(dawn-.11,dawn+1.9,hour)*(1-smooth(dusk-1.5,dusk+.27,hour))
  const wet=town?.weather==='Storm'||town?.weather==='Rain'
  const dirty=clamp(((town?.ecology?.pollution??0)-12)/76)
  const vigour=smooth(1,14,climate?.temperature??17)*(1-smooth(.03,.71,climate?.ice||0))
  const season=days%48
  const health=(.26+.74*smooth(0,9,season))*(1-smooth(25,36,season))*(1-.88*dirty)
  const flourish=health*vigour
  growth.value=clamp(health*(.64+.49*vigour))
  shade.count=growth.value>.71?flowers.length+pads.length:flowers.length
  breeze.value=min(1.77,(daylight?.wind??10)/18)
  opening.value=clamp(.071+sun*1.23*(wet?.61:1)*flourish)
  taint.value=clamp(.87*dirty+.66*(1-vigour)+.48*(1-health))
  const p=flowers[0]
  const water=map.waterLevel?.(p.x,p.z)??-.68
  petals.position.y=water-.68*(1-smooth(.005,.21,flourish))
  petals.visible=flourish>.015
  if(!petals.visible)return
  const wingCount=wet?0:Math.round(5.5*flourish*sun)
  wings.count=flies.count=min(5,wingCount)
  for(let i=0;i<flies.count;i++){
   const home=flowers[[0,8,3,6,9][i]],phase=2.33*i
   const u=time*(.973-.083*i)+phase
   const dart=smooth(-.16,.78,sin(u*.77-1.7))
   const x=home.x+.092+.053*sin(u*1.33)+dart*(.59*cos(u*.83)+.16)
   const z=home.z+.064+.062*cos(u*.92)+.42*dart*sin(u*1.47)
   const y=.32*home.scale+.039+.045*sin(u*2.081)+.271*dart
   obj.rotation.set(-.121+.081*sin(u),1.43+.281*cos(u)+dart*sin(u*1.13),.129*sin(u*1.08),'YXZ')
   set(flies,i,x,y,z,i===0?1.01:.786+.096*cos(phase))
   wings.setMatrixAt(i,obj.matrix)
  }
  obj.rotation.set(0,0,0)
  rings.count=wet?30:9
  for(let i=0;i<rings.count;i++){
   const v=(time*(wet?.79:.43)+i*.618)%1
   const f=flowers[i%10]
   set(rings,i,f.x+.296*sin(5.1*i+.97),.014,f.z+.393*cos(2.62*i),.031+v*(wet?.61:.75),.67*(1-v)*smooth(0,.15,v))
  }
  sparks.count=wet?0:Math.round(76*(1-sun)*flourish)
  for(let i=0;i<sparks.count;i++){
   const [a,b,k,u,v]=lightSeeds[i]
   const f=flowers[i%10],w=time*(.43+.42*k)+TAU*v
   set(sparks,i,f.x+sin(w)*.54+(a-.5)*.89,.16+b*.74+.166*sin(1.47*w),f.z+.54*cos(w*1.47),.089+u*.17,.06+1.51*pow(max(0,sin(w*4.3)),1.68))
  }
  for(const m of [rings,sparks,wings,flies]){
   m.visible=!!m.count;m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
 return {update,petals,plates,stems,flies,wings,rings,sparks,flowers,pads,opening,taint,growth}
}
