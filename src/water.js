import {riverGarden} from './riverGarden.js'
import * as T from 'three'
import { Batch, rng, smooth, clamp } from './geometry.js'

const lakeY = -.68
const {sin,cos,abs,max,min} = Math
const mix = (a,b,t) => a+(b-a)*t
const damZ = -2.6

// Keep the sloping transition inside the 58 cm timber weir. A breach
// pushes a separate surge across the low western towpath below the bridge.
function reach(map,x,z) {
  if(z<=-12.7 || z>=11.7)return [0,0,0]
  const dx=x-map.riverX(z),width=map.rWidth(z),bank=abs(dx)-width
  const surge=1-smooth(.46,1,Math.hypot((x+10.7)/7.5,(z-6.24+.13*(x+10.7))/5.32))
  if(bank>2.2)return [0,0,surge]
  const down=smooth(damZ-.19,damZ+.19,z)
  const upper=(1-down)*smooth(-12.7,-11.54,z)*(1-smooth(.26,2.2,bank))
  const lower=down*(1-smooth(1.35,4.3,z))*(1-smooth(.22,1.05,bank))
  return [upper,lower,surge]
}

// Tileable wave slopes and two scales of turbulence. The same maps are used
// in stream coordinates, on the lake, and in the falling water's time domain.
let waveTexture
function waterNoise() {
  if(waveTexture) return waveTexture
  const r=rng('ripples'), n=256
  const low=new Float32Array(n*n), fine=new Float32Array(n*n)
  for(const [size, amplitude] of [[4,.44],[8,.28],[16,.19],[32,.13],[64,.09],[128,.06]]){
    const a=Float32Array.from({length:size*size},()=>r()*2-1)
    for(let y=0;y<n;y++){
      const f=y*size/n, j=f|0, iy=j*size, jy=((j+1)%size)*size
      const fy=(f-j)**2*(3-2*(f-j))
      for(let x=0;x<n;x++){
        const h=x*size/n,i=h|0,k=(i+1)%size
        const fx=(h-i)**2*(3-2*(h-i))
        const d=mix(mix(a[iy+i],a[iy+k],fx),mix(a[jy+i],a[jy+k],fx),fy)
        low[x+n*y]+=d*amplitude
        if(size>=16) fine[x+n*y]+=d*amplitude*2.44
      }
    }
  }
  const pixels=new Uint8ClampedArray(4*n*n)
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){
    const i=x+n*y
    pixels[i*4]=128+1010*(low[(x+1)%n+n*y]-low[(x+n-1)%n+n*y])
    pixels[i*4+1]=128+1010*(low[x+n*((y+1)%n)]-low[x+n*((y+n-1)%n)])
    pixels[i*4+2]=128+182*low[i]
    pixels[i*4+3]=128+154*fine[i]
  }
  const tex=new T.DataTexture(new Uint8Array(pixels.buffer),n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  waveTexture=tex
  return tex
}

// A bank-height field for the reflected tree line. Projecting reflected rays
// into the field avoids rendering the entire valley a second time per frame.
function riverbanks(map){
  const n=192, bytes=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){
    const x=(i+.5)*64/n-32,z=(j+.5)*64/n-32,d=map.distance(x,z), k=4*(i+n*j)
    const meadow=smooth(-.25,.65,d)
    const h=meadow*(.65+.25*sin(1.3*x-.63*z)+.1*cos(3.7*x+2.3*z))
    const bridge=map.onBridge(x,z)
    const quay=abs(x+.78)<1.1&&z>14.25&&z<19.25
    bytes[k]=min(255,(.12*meadow+.45*h+.2*smooth(12,21,abs(x)))*255)
    bytes[k+1]=meadow*255
    bytes[k+2]=bridge?255:quay?178:0
    bytes[k+3]=255
  }
  const field=new T.DataTexture(bytes,n,n)
  field.minFilter=field.magFilter=T.LinearFilter
  field.needsUpdate=true
  return field
}

const surfaceShader=`
  // Two independent wave systems run downstream. The larger swells turn
  // into lake ripples near the mouth, retaining cross-wind at the outlet.
  vec2 p=waterCoord.xy;
  float depth=max(0.,waterCoord.z);
  float channel=1.-smoothstep(12.,18.,p.y);
  vec2 course=vec2(mix(p.x,waterCoord.w,channel),p.y);
  vec2 uvA=course*vec2(.12,.185)-flowTime*vec2(.012,.085);
  vec2 uvB=vec2(p.x-.29*p.y,p.y+.28*p.x)*vec2(.22,.47)-flowTime*vec2(-.037,.084);
  vec4 a=texture2D(waveMap,uvA);
  vec4 b=texture2D(waveMap,uvB+.022*a.rg);
  vec4 fine=texture2D(waveMap,p*vec2(.53,.97)+.04*a.ba-flowTime*vec2(.093,.16));
  vec2 gust=(a.rg-.5)*.43+(b.gr-.5)*.264+(fine.rg-.5)*.21;
  gust+=vec2(.032*sin(3.32*p.x-1.1*flowTime+5.4*a.b),.064*cos(6.2*p.y-flowTime*1.31+4.*a.b));
  float bubbly=smoothstep(.38,.85,.57*a.a+.43*b.a);
  float run=length((p-cascade)*vec2(.61,1.04));
  float pool=1.-smoothstep(.43,1.78,run+.5*(b.b-.5));
  vec2 flank=vec2(abs(p.x-cascade.x)-1.01,p.y-cascade.y-.84);
  float whirl=length(flank*vec2(1.,.8))+.17*(a.b-.5);
  float spillPool=1.-smoothstep(.15,1.19,whirl);
  pool=max(pool,.86*spillPool);
  gust+=spillPool*.13*cos(whirl*15.4-flowTime*6.9)*flank;
  gust*=vec2(.88,1.03)*(1.+.22*channel+.33*pool);
  float backwater=ecology.y*(1.-smoothstep(-3.1,-2.38,p.y))*(1.-pool);
  float lowFlow=(1.-ecology.z)*channel;
  gust*=1.-.27*backwater-.18*lowFlow;
  vec3 eye=inverseTransformDirection(isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition),viewMatrix);
  vec3 waveN=normalize(vec3(gust.x,1.,gust.y));
  vec3 reflected=reflect(-eye,waveN);
  float grazing=1.-max(0.,dot(eye,waveN));
  // Near rays pick up stone and timber. Steeper rays see forest or sky.
  vec2 ray=reflected.xz/max(.33,reflected.y);
  vec3 nearBank=texture2D(bankMap,(p+.92*ray+.17*(a.rg-.5))/64.+.5).rgb;
  vec3 farBank=texture2D(bankMap,(p+3.85*ray+.51*(b.rg-.5))/64.+.5).rgb;
  float tree=smoothstep(.08,.61,farBank.r+.48*(b.a-.5)+.24*(a.a-.5));
  float stone=smoothstep(.08,.93,nearBank.g);
  vec3 sky=mix(vec3(.62,.77,.84),vec3(.36,.61,.77),max(0.,reflected.y));
  vec3 foliage=mix(vec3(.023,.056,.036),vec3(.20,.21,.064),smoothstep(.23,.82,.7*a.b+.3*b.a));
  vec3 reflection=mix(sky,foliage,tree*.87);
  reflection=mix(reflection,vec3(.124,.124,.079),stone*.83);
  reflection=mix(reflection,vec3(.151,.091,.048),nearBank.b*.75);
  // Shallow gravel remains visible along the banks under the surface.
  float shoal=1.-smoothstep(.05,1.03,depth+(b.b-.5)*.38+(a.b-.5)*.26);
  vec4 gravel=texture2D(waveMap,p*.257+gust*.061);
  float caustic=1.-smoothstep(.006,.058,abs(a.b*.59+b.b*.41-.55));
  vec3 bed=mix(vec3(.054,.097,.074),vec3(.32,.263,.164),gravel.a);
  bed*=.72+.44*gravel.b+.39*caustic;
  vec3 deep=mix(vec3(.009,.082,.12),vec3(.020,.255,.26),smoothstep(.18,.83,.54*a.b+.31*b.b+.15*fine.a));
  deep*=.82+.27*channel+.16*(1.-tree);
  vec3 surface=mix(deep,bed,shoal*.82);
  // Silt swirls in the current. Slow backwaters collect denser, olive
  // surface growth, while the plume disperses as it enters open water.
  float plume=ecology.w*smoothstep(1.,4.,p.y)*(1.-smoothstep(7.,15.,p.y));
  float load=ecology.x*(.55+.45*channel+.11*backwater)+.27*plume;
  float eddy=.58*a.b+.29*b.b+.13*gravel.a;
  float murk=clamp(load*(.8+.49*eddy+.1*shoal),0.,1.);
  vec3 sediment=mix(vec3(.062,.053,.024),vec3(.269,.181,.058),clamp(eddy+.2*shoal,0.,1.));
  vec3 algae=mix(vec3(.042,.084,.024),vec3(.18,.242,.048),smoothstep(.19,.82,eddy));
  vec3 stain=mix(sediment,algae,smoothstep(.23,.68,.65*a.a+.24*b.b+.15*backwater));
  surface=mix(surface,stain,murk);
  float fresnel=.085+.51*pow(grazing,2.55)+.091*abs(gust.y)+.025*b.a;
  surface=mix(surface,reflection,fresnel);
  surface*=1.-.34*stone-.23*nearBank.b-.14*tree;
  surface+=.16*vec3(.35,.65,.68)*max(0.,gust.y+.3*gust.x);
  // The sparkles track the camera's reflection cone. A broad glimmer
  // surrounds a much narrower sun glint on small capillary waves.
  float facet=dot(gust,vec2(-.53,.90))+.076*(b.a-.5)+.024*(fine.a-.5);
  float lobe=.55+.45*clamp(dot(reflected,vec3(-.53,.68,-.51)),0.,1.);
  float sun=max(0.,facet+.112*lobe);
  float glint=smoothstep(.282,.384,sun)*.53+smoothstep(.367,.451,sun)*1.9;
  glint+=.11*smoothstep(.22,.39,abs(facet));
  glint*=.49+.58*smoothstep(.18,.64,a.b+.24*(b.b-.5));
  float edge=1.-smoothstep(.024,.20,depth+.17*(a.b-.44)+.069*(fine.a-.48));
  // A narrow, dark contact band under a broken rim of reflected sky.
  float rim=abs(depth-.085+.067*(b.b-.54)+.054*(fine.a-.5));
  surface*=1.-edge*.43;
  glint+=.66*(1.-smoothstep(.004,.026,rim))*smoothstep(.28,.73,fine.a);
  glint+=1.54*smoothstep(.37,.49,sun+.061*fine.a)*smoothstep(.36,.72,b.a);
  float front=sin(13.*run-flowTime*6.+2.8*a.a+2.4*b.b);
  float froth=(.08+.89*bubbly)*edge;
  froth+=pool*(.38+.51*bubbly+.35*gravel.a);
  froth+=spillPool*.64*smoothstep(.32,.96,sin(16.*whirl-flowTime*6.9+2.1*b.a));
  froth+=(1.-smoothstep(1.,3.66,run))*.45*smoothstep(.52,1.,front)*bubbly;
  float streamers=pow(max(0.,1.-abs(.51-a.b)*13.),2.)*smoothstep(.545,.771,b.a);
  froth+=streamers*(.22+.48*channel);
  float spill=length(vec2(waterCoord.w*.59,(p.y+2.135)*1.47));
  froth+=ecology.y*(.24+.48*ecology.z+.2*ecology.w)*(1.-smoothstep(.24,1.16,spill+.19*(a.b-.5)))*(.27+.83*bubbly);
  float scum=pow(murk,2.)*smoothstep(.54,.76,eddy+.11*(fine.a-.5))*(.28+shoal*.39+backwater*.23);
  surface=mix(surface,vec3(.289,.344,.084),scum);
  vec3 frothColor=mix(vec3(.72,.863,.87),vec3(.513,.427,.206),murk);
  surface=mix(surface,frothColor,min(1.,froth));
  glint*=1.-.48*murk;
  // Sheltered shallows freeze first. The cataract and the deep navigation
  // channel keep flowing through a hard frost. Fissures stay fixed on shore.
  vec4 crystal=texture2D(waveMap,p*.187);
  float crust=freeze*(1.03-.43*ecology.z+.32*backwater);
  float iceEdge=depth*.65+.19*crystal.a+.27*gravel.a+.48*pool;
  float ice=smoothstep(iceEdge,iceEdge+.16,crust)*smoothstep(0.,.15,freeze);
  float vein=1.-smoothstep(.003,.026,abs(crystal.b+gravel.b*.15-.55));
  vec3 frost=mix(vec3(.21,.48,.57),vec3(.72,.87,.91),.66*gravel.a+.33*crystal.a);
  surface=mix(surface,frost+vein*.185+edge*.15,ice);
  diffuseColor.rgb=surface+vec3(1.,.92,.71)*glint*lobe*(1.-.84*ice);
  // Project the four bridge lanterns into the disturbed reflection ray.
  if (archLight.z>.005 && abs(p.y-archLight.y)<9.) {
    vec2 imagePos=abs(p-archLight.xy+ray*2.44+.23*(fine.rg-.5));
    vec2 dist=(imagePos-vec2(2.97,.993))*vec2(1.2,.69);
    float lamp=1./(1.+dot(dist,dist)*7.2);
    totalEmissiveRadiance+=vec3(1.,.40,.078)*archLight.z*lamp*lamp*(.39+1.39*b.a)*(1.-.95*ice);
  }
`

function surface(map, clock, parent, impact, ecology,freeze,archLight) {
  // Match the shoreline triangulation. Culling dry triangles keeps the
  // material and its texture lookups off most of the screen.
  const n=264, geo=new T.PlaneGeometry(64,64,n,n)
  geo.rotateX(-Math.PI/2)
  const pos=geo.attributes.position, flow=new Float32Array(pos.count*2)
  const future=new Float32Array(pos.count),moving=[]
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), z=pos.getZ(i)
    flow[2*i]=lakeY-map.height(x,z)
    flow[2*i+1]=x-map.riverX(z)
    const [upper,lower,surge]=reach(map,x,z)
    future[i]=flow[2*i]+.91*upper+.88*surge
    if(upper||lower||surge)moving.push({i,upper,lower,surge,depth:flow[2*i]})
  }
  const idx=geo.index.array,keep=[]
  for(let i=0;i<idx.length;i+=3) {
    if(max(future[idx[i]],future[idx[i+1]],future[idx[i+2]])>-.2) keep.push(idx[i],idx[i+1],idx[i+2])
  }
  geo.setIndex(keep)
  const channelDepth=new T.BufferAttribute(flow,2).setUsage(T.DynamicDrawUsage)
  pos.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('channelDepth',channelDepth)
  const banks=riverbanks(map)
  const mat=new T.MeshLambertMaterial()
  // Water owns its own surface and seasonal lighting. The village's general
  // snow and pigment treatment is intended for solid architecture.
  mat.userData.worn=true
  mat.onBeforeCompile=s=>{
    s.uniforms.flowTime=clock
    s.uniforms.ecology=ecology
    s.uniforms.waveMap={value:waterNoise()}
    s.uniforms.freeze=freeze
    s.uniforms.bankMap={value:banks}
    s.uniforms.cascade={value:impact}
    s.uniforms.archLight=archLight
    s.vertexShader='attribute vec2 channelDepth; varying vec4 waterCoord;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      waterCoord=vec4(position.xz,channelDepth);
      transformed.y+=.009*sin(position.x*2.6+position.z*4.7+flowTime*1.5)*smoothstep(.14,.66,channelDepth.x);`)
    s.vertexShader='uniform float flowTime;\n'+s.vertexShader
    s.fragmentShader='uniform float flowTime; uniform vec4 ecology; uniform vec3 archLight; uniform vec2 cascade; uniform float freeze; uniform sampler2D waveMap, bankMap; varying vec4 waterCoord;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+surfaceShader)
  }
  mat.addEventListener('dispose',()=>banks.dispose())
  const river=new T.Mesh(geo,mat)
  river.name='The Glass River'
  river.receiveShadow=true
  river.position.y=lakeY
  parent.add(river)
  let rise=0,drop=0,overflow=0
  map.waterLevel=(x,z)=>{
    const [u,d,s]=reach(map,x,z)
    return lakeY+u*rise-d*drop+s*overflow
  }
  return (up,down,over)=>{
    if(up===rise&&down===drop&&over===overflow)return
    rise=up;drop=down;overflow=over
    for(const {i,upper,lower,surge,depth} of moving){
      const offset=upper*rise-lower*drop+surge*overflow
      pos.setY(i,offset)
      flow[2*i]=depth+offset
    }
    if(moving.length){
      const first=moving[0].i, n=moving[moving.length-1].i-first+1
      for(const attr of [pos,channelDepth]){
        attr.clearUpdateRanges()
        attr.addUpdateRange(first*attr.itemSize,n*attr.itemSize)
        attr.needsUpdate=true
      }
    }
  }
}

const waterfallShader=`
  // A vertical coordinate of zero is the lip of the falls. Each row's
  // parameter is proportional to flight time, so foam accelerates downhill.
  float x=sheet.x;
  float f=sheet.y;
  float narrow=min(sheet.z,1.);
  float branch=step(1.5,sheet.z);
  float across=sheet.w;
  vec2 p=vec2(x*.66,(f-flowTime*1.19)*.37);
  vec4 mergeFlow=texture2D(waveMap,p*vec2(.38,1.43));
  vec4 wisps=texture2D(waveMap,vec2(x*.91,f*.195-flowTime*.257)+.032*mergeFlow.rg);
  vec4 thread=texture2D(waveMap,p*vec2(1.83,1.19)+.078*wisps.bb);
  float upright=smoothstep(-.24,.11,f);
  float body=clamp(.46+1.32*(wisps.b-.5)+.58*(thread.a-.5)+.32*(mergeFlow.a-.5),0.,1.);
  float thin=.68*pow(max(0.,2.*abs(thread.b-.5)),2.);
  float crest=exp(-pow(abs(f-.1)*5.1,2.));
  float streak=smoothstep(.58,.88,thread.b+.23*wisps.a);
  float air=clamp(.17+.71*body+.19*thin+.22*crest+.25*narrow+.17*max(0.,f)+.14*streak,0.,1.);
  vec3 fall=mix(vec3(.035,.142,.19),vec3(.827,.976,1.13),pow(air,1.66));
  vec4 eddies=texture2D(waveMap,vec2(x*.25,f*2.06-.53*flowTime)+.018*wisps.rg);
  vec3 head=mix(vec3(.015,.091,.119),vec3(.253,.487,.51),smoothstep(.33,.93,eddies.b+.18*eddies.a));
  head+=smoothstep(.69,.94,eddies.a+.34*(thread.b-.5))*vec3(.47,.53,.52);
  float edge=smoothstep(.0,.11,min(across,1.-across)+.047*(thread.b-.48));
  diffuseColor.rgb=mix(head,fall,upright);
  diffuseColor.rgb+=streak*.19*upright*smoothstep(.39,.8,mergeFlow.a);
  diffuseColor.rgb*=1.-branch*(.14+.26*(1.-wisps.a));
  diffuseColor.a*=mix(.96,min(1.,.37+.65*body+.25*crest+.07*narrow),upright)*edge;
  diffuseColor.a*=1.-branch*(.16+.31*smoothstep(.75,1.,f));
`

function waterfall(map,rand,parent,clock,impact,ecology){
  const center=impact.x, crest=2.41, lipZ=-12.12
  const shelf=new Batch()
  // Broken ledges close the gap between the upper stream and the terrain.
  const stone=[0x534f45,0x6a6359,0x7e7462,0x4e5148,0x645c50,0x686456]
  const pick=a=>a[Math.floor(rand()*a.length)]
  for(let i=0;i<7;i++){
    const x=center+(i-3)*.49
    shelf.rock(pick(stone),x,.49+rand()*.15,-12.08,.69+rand()*.16,1.68+rand()*.17,.8+rand()*.32,rand(),-.18,rand()*.31-.16)
    shelf.rock(pick(stone),x,1.94+rand()*.06,-12.46,.72,.32+rand()*.13,.79,rand())
  }
  for(let k=0;k<2;k++){
    const side=k?1:-1
    for(let i=0;i<13;i++){
      const u=i/12, x=center+side*(1.77+.41*rand()+.79*u),z=-11.2-u*4.31
      const h=map.height(x,z)
      const ry=.54+.79*rand(), y=max(1.22+1.03*u,h-.04)+.4*rand()
      const rx=.53+rand()*.47
      shelf.rock(pick(stone),x,y,z,rx,ry,.76,rand(),rand()*.79-.38,rand()*.39-.19)
      if(rand()>.35) shelf.puff(pick([0x63912e,0x616e2c,0x527227]),x,y+ry*.74,z,rx*.74,ry*.24,.61,rand())
      if(i<4){
        shelf.rock(pick(stone),x,.23,z+.58,rx,1.12+rand()*.39,.73,rand())
        shelf.rock(pick(stone),x-side*.19,-.49,z+1.27,.61,.35+.54*rand(),.63,rand())
      }
    }
  }
  // The two lateral shelves interrupt the main sheet at different heights.
  // Use a separate stream of random values so they never re-roll other props.
  const ledgeRandom=rng(map.seed+':tufa')
  const shelves=[[-1.15,1.26,-11.12,.82],[1.29,.92,-10.97,.66]]
  for(const [x,y,z,width] of shelves){
    const sign=Math.sign(x)
    for(let i=0;i<6;i++){
      const h=y-.23-i*.325, scale=1+i*.053
      const a=ledgeRandom(),u=center+x+sign*(a-.26)*.26
      shelf.rock(i===0?0x81796b:i%2?0x464944:0x626053,u,h,z,width*.89*scale,.35+a*.083,.659+.18*a,a*.46,.05,.12*(a-.5))
      shelf.rock(0x777264,u+.28*sign,h+.092,z+.31,.44,.154,.43,a*.31,-.13,.11)
    }
    for(let i=0;i<15;i++){
      const angle=ledgeRandom()*3.9-1.68
      const u=center+x+sign*(width*.79+.31*cos(angle)),v=z+.49*sin(angle)
      const h=y-.053-.17*abs(sin(angle))-.33*max(0,sin(angle))
      const r=.095+.17*ledgeRandom()
      shelf.rock(0x5a594c,u,h-.13,v,r,.21,r*1.28,angle)
      shelf.puff(i%3?0x5f8136:0x93a244,u,h,v,r*.92,.123,r*1.3,angle)
      for(let j=0;j<4;j++){
        const a=angle+j*1.61
        shelf.beam(0x739437,u,h,v,u+.18*cos(a),h+.11+.16*ledgeRandom(),v+.14*sin(a),.018)
      }
    }
    for(let i=0;i<5;i++){
      const u=center+x+sign*(.17+ledgeRandom()*.36),v=z+1.17+.56*ledgeRandom()
      shelf.rock(i%2?0x69625b:0x474943,u,-.69,v,.13+ledgeRandom()*.23,.12+.31*ledgeRandom(),.38,ledgeRandom())
    }
  }
  const cliff=shelf.mesh()
  cliff.name='Mossy spillway'
  cliff.material.userData.worn=true
  cliff.material.onBeforeCompile=s=>{
    s.uniforms.waveMap={value:waterNoise()}
    s.vertexShader='varying vec3 cragPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncragPos=position;')
    s.fragmentShader='varying vec3 cragPos; uniform sampler2D waveMap;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 grain=vec2(cragPos.x+.39*cragPos.z,cragPos.y+.48*cragPos.z);
      vec4 grit=texture2D(waveMap,grain*vec2(.19,.39));
      vec4 fleck=texture2D(waveMap,grain*.86);
      float patina=.62*grit.b+.26*grit.a+.12*fleck.a;
      diffuseColor.rgb*=.42+.83*patina+.41*fleck.a;
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.74,1.22,.63),smoothstep(.59,.68,patina));
      diffuseColor.rgb*=.67+.33*smoothstep(-.71,.37,cragPos.y);
      float strata=abs(fract(cragPos.y*3.1+.18*grain.x+.29*grit.b+.085*fleck.a)-.5);
      diffuseColor.rgb*=.82+.26*smoothstep(.02,.13,strata)+.24*smoothstep(.44,.497,strata);
    `)
  }
  parent.add(cliff)

  const pos=[], index=[], attrs=[]
  // A broad, translucent sheet flows over the ledge. Narrow threads break
  // away at different speeds, catching light in front of the main curtain.
  function curtain(origin,width,reach,lift,offset,main,head=crest,lip=lipZ,drift=0){
    const cols=main?64:8, rows=main?40:21
    const start=pos.length/3, upper=main?12:0
    for(let j=0;j<=rows;j++){
      const f=(j-upper)/(rows-upper)*1.047
      for(let i=0;i<=cols;i++){
        const u=i/cols, span=origin+(u-.5)*width
        const spread=1+max(f,0)*.074
        const wave=.048*sin(span*9)+.018*cos(span*22.31)+.033*sin(span*3.81)
        const y=head+wave+lift+(f<0?-f*.72:-(head-lakeY+lift)*f*f)
        const x=center+span*spread+.038*f*sin(span*6.04)+min(f,0)*.69+f*drift
        const z=lip+offset+.11*cos(span*4.25)+wave+(f<0?f*7.8:reach*f)
        pos.push(x,y,z)
        attrs.push(span,f,main?0:head===crest?1:2,u)
        if(i&&j){
          const a=start+j*(cols+1)+i
          index.push(a-cols-2,a-1,a,a-cols-2,a,a-cols-1)
        }
      }
    }
  }
  curtain(0,3.21,1.51,0,0,true)
  for(let i=0;i<9;i++) curtain((i-4)*.346+(rand()-.5)*.23,.082+rand()*.24,1.53+rand()*.39,.006+rand()*.022,.039+rand()*.088,false)
  for(const [x,y,z,width] of shelves){
    const drift=-Math.sign(x)*.26
    curtain(x,width,1.47,.09,.18,false,y,z,drift)
    for(let j=-2;j<=2;j++){
      curtain(x+j*width*.193,.09+.11*ledgeRandom(),1.47+.3*ledgeRandom(),.091,.24,false,y,z,drift)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('course',new T.Float32BufferAttribute(attrs,4))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
  mat.onBeforeCompile=s=>{
    s.uniforms.flowTime=clock
    s.uniforms.ecology=ecology
    s.uniforms.waveMap={value:waterNoise()}
    s.vertexShader='uniform float flowTime; attribute vec4 course; varying vec4 sheet;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      sheet=course;
      transformed.z+=.027*sin(11.*course.y-flowTime*12.4+course.x*13.3);
      transformed.x+=.037*smoothstep(.12,.95,course.y)*sin(7.*course.y-7.9*flowTime+course.x*3.8);
    `)
    s.fragmentShader='uniform float flowTime; uniform vec4 ecology; uniform sampler2D waveMap; varying vec4 sheet;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+waterfallShader+`
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.19,.96,.54),ecology.x*.65);
    `)
  }
  const curtainMesh=new T.Mesh(geo,mat)
  curtainMesh.name='Whitewater Falls'
  curtainMesh.receiveShadow=true
  parent.add(curtainMesh)
}

// The spray follows small ballistic arcs. Billboards fade from a dense core
// to soft suspended mist, with no per-frame allocations or texture uploads.
function spray(rand,parent,clock,impact){
  const n=284, shape=new T.InstancedBufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3))
  shape.setIndex([0,1,2,0,2,3])
  const motes=[]
  for(let i=0;i<212;i++) motes.push(rand(),rand(),rand(),rand())
  const flankRand=rng('falls:spray')
  for(let i=212;i<n;i++){
    const side=i%2?1:-1
    motes.push(flankRand(),.5+side*(.32+.07*flankRand()),flankRand(),flankRand())
  }
  shape.setAttribute('splash',new T.InstancedBufferAttribute(new Float32Array(motes),4))
  shape.instanceCount=n
  const mat=new T.MeshLambertMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,color:0xe1f8ff})
  shape.setAttribute('normal',new T.Float32BufferAttribute([0,.7,.7,0,.7,.7,0,.7,.7,0,.7,.7],3))
  mat.onBeforeCompile=s=>{
    s.uniforms.flowTime=clock
    s.vertexShader='uniform float flowTime; attribute vec4 splash; varying vec3 sprayCoord;\n'+s.vertexShader.replace('#include <project_vertex>',`
      float mist=step(.69,splash.w);
      float cycle=fract(flowTime*(1.52+splash.z*.94-mist*1.63)+splash.x);
      float size=mix(.009+.039*splash.z,.116+.27*splash.z,mist)*(.69+.4*cycle);
      float azimuth=splash.z*72.;
      vec3 center=vec3((splash.y-.5)*3.05,0.,.03);
      center.z+=smoothstep(.59,1.07,abs(center.x))*.99;
      center.x+=cycle*(.52*cos(azimuth)+.18*mist);
      center.y+=mix(3.08*cycle*(1.-cycle)*(.34+.58*splash.w),.33*cycle+.16*splash.w,mist);
      center.z+=cycle*(.56+.51*sin(azimuth))+.14*cos(splash.x*31.);
      vec4 mvPosition=modelViewMatrix*vec4(center,1.);
      mvPosition.xy+=position.xy*size*vec2(1.,mix(1.31,.85,mist));
      gl_Position=projectionMatrix*mvPosition;
      sprayCoord=vec3(position.xy,sin(cycle*3.1415926)*mix(.88,.26,mist));
    `)
    s.fragmentShader='varying vec3 sprayCoord;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      diffuseColor.a*=sprayCoord.z*(1.-smoothstep(.03,1.,dot(sprayCoord.xy,sprayCoord.xy)));
    `)
  }
  const particles=new T.Mesh(shape,mat)
  particles.name='Falling mist'
  particles.position.set(impact.x,lakeY+.021,impact.y)
  particles.frustumCulled=false
  particles.renderOrder=2
  parent.add(particles)
  return particles
}

export function waterways(map,rand,parent) {
  const clock={value:0},waves={value:0},impact=new T.Vector2(map.riverX(-11.68),-10.61)
  const ecology={value:new T.Vector4(0,0,1,0)}
  const freeze={value:0}
  const archLight={value:new T.Vector3(map.bx,map.bridgeZ,0)}
  const reshape=surface(map,waves,parent,impact,ecology,freeze,archLight)
  waterfall(map,rand,parent,clock,impact,ecology)
  const plume=spray(rand,parent,clock,impact)
  const gardens=riverGarden(map,parent,clock,ecology,freeze)
  let previous=0
  return (t,town)=>{
    const {sunrise=6,sunset=18}=town?.climate?.today??{},hour=((town?.time||0)*24+8)%24
    archLight.value.z=1-smooth(sunrise-1.65,sunrise+.55,hour)*(1-smooth(sunset-1.05,sunset+1.72,hour))
    freeze.value=town?.climate?.ice||0
    const state=town?.ecology
    const dam=clamp(state?.dam??0)
    const rate=clamp((state?.flow??100)/100)
    const flood=state?.flooded?1:0
    const dirt=clamp(((state?.pollution??5)-5)/95)
    const reserve=clamp((state?.storage??100)/100)
    const rise=(.49+.14*reserve)*dam+.28*flood,drop=.37*dam*(.6+.4*(1-rate))
    reshape(rise,drop,.88*flood)
    gardens(rise,drop,.88*flood,town)
    ecology.value.set(dirt,dam,rate,flood)
    // Integrate phase instead of rescaling absolute time when a sluice opens.
    // The spring above the spillway continues to feed the impounded water.
    if(t<previous)waves.value=0
    waves.value+=(t<previous?t:t-previous)*(.23+.77*rate)
    previous=t
    clock.value=t
    impact.y=-10.61+1.51*(Math.sqrt(1-rise/3.09)-1)
    plume.position.set(impact.x,lakeY+rise+.021,impact.y)
  }
}
