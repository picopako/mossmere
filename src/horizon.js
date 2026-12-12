import * as T from 'three'
import {skyAlmanac} from './horizonAlmanac.js'
import {Curtains,borealisGLSL} from './horizonCurtains.js'
import {coronaGLSL} from './horizonCorona.js'
import {rng, clamp, smooth, TAU} from './geometry.js'
import {rangeGeometry,rockFragment,rockVertex,seaFragment,seaVertex} from './horizonTerrain.js'

// The same air mass crosses the cloud plane and pockets of vapour on the
// mountainside. A repeatable lookup table keeps the broad gradients stable
// as the camera passes between buildings near the edge of the map.
function weatherMap(seed){
  const rand=rng(seed+':sky-air'),size=256
  const tex=new T.DataTexture(Uint8Array.from({length:size*size},()=>Math.floor(256*rand())),size,size,T.RedFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipmapLinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

const air=`
uniform sampler2D lattice;
uniform vec3 solar,lunar,zenith,rim;
uniform float time,night,gold,frost,weather,lunation,curtain,drift,twinkle,highCloud,shower;
float val(vec2 p){
  vec2 f=fract(p);
  return texture2D(lattice,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
}
float fbm(vec2 p){
  mat2 turn=mat2(1.74,-1.08,1.08,1.74);
  float a=.532*val(p);
  p=turn*p+vec2(72.,24.);a+=.261*val(p);
  p=turn*p+vec2(27.,99.);a+=.133*val(p);
  p=turn*p+vec2(88.,39.);a+=.074*val(p);
  return a;
}
`

const vaultVertex=`
varying vec3 ray;
void main(){
  ray=position;
  vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
  gl_Position=clip.xyww;
}`
const vaultFragment=air+coronaGLSL+borealisGLSL+`
varying vec3 ray;
const float PI=3.14159265;
float starfield(vec2 position, float density){
  vec2 tile=floor(position);
  vec2 uv=(tile+.5)/256.;
  float scatter=texture2D(lattice,uv).r;
  float size=texture2D(lattice,uv+vec2(.328125,.234375)).r;
  float b=texture2D(lattice,uv+vec2(.12890625,.6171875)).r;
  vec2 offset=fract(position)-(.16+.68*vec2(size,b));
  float scale=.011+.028*size*size;
  vec2 d=offset/scale;
  return step(density,scatter)*(.676+.283*sin(twinkle*(1.+b)+size*63.))*(exp(-dot(d,d))+.1*exp(-dot(d,d)*.12));
}
vec3 nightSky(vec3 d,vec3 body,float nearMoon){
  vec2 stars=d.xz/(d.y+1.24);
  float s=starfield(stars*57.,.843)+starfield(stars*93.+9.,.84)*.68;
  float nebula=fbm(stars*6.+37.);
  float dust=pow(max(0.,1.-abs(dot(d,normalize(vec3(.66,-1.,-.21))))),8.);
  body+=vec3(.102,.098,.163)*dust*smoothstep(.32,.8,nebula);
  body+=vec3(.83,.89,1.)*s*smoothstep(.008,.088,d.y)*2.17;
  if(coverage>0.)return body;
  if(curtain>.014)body+=auroralLight(d);
  float moonlight=.5+.5*cos(lunation);
  body+=vec3(.24,.32,.46)*pow(nearMoon,155.)*.58*moonlight;
  vec3 east=normalize(cross(lunar,vec3(0.,1.,0.)));
  vec2 xy=vec2(dot(d,east),dot(d,cross(east,lunar)))/.029;
  if(nearMoon>.993&&dot(xy,xy)<1.2){
    float n=sqrt(max(0.,1.-dot(xy,xy)));
    float phase=xy.x*sin(lunation)+n*cos(lunation);
    float terminator=smoothstep(-.053,.05,phase);
    float grey=fbm(7.*xy)+.12*val(42.*xy);
    vec3 moon=vec3(1.13,1.19,1.36)*(.69+.39*grey)*(.037+terminator*(.78+.28*n));
    body=mix(body,moon,(1.-smoothstep(.955,1.024,dot(xy,xy)))*smoothstep(.002,.084,moonlight));
  }
  // As the world advances through the debris stream, each successive
  // particle burns out lower in the atmosphere. Motes travel away from the
  // same radiant. The random seed changes between streaks, never mid-flight.
  if(shower>.0&&d.z<-.45&&d.y>.02){
    vec2 point=d.xy/max(.38,-d.z);
    for(int i=0;i<3;i++){
      float t=time*(.38+float(i)*.12)+float(i)*9.86;
      float f=fract(t);
      vec2 k=vec2(floor(t),float(i)*19.);
      vec2 start=vec2(-.65+1.28*val(k),.161+.324*val(k+7.));
      vec2 dir=normalize(vec2(start.x+.17,-.49+.3*val(k+2.)));
      vec2 v=point-start;
      float x=dot(v,dir),r=abs(dot(v,vec2(dir.y,-dir.x)));
      float tip=f*.553-x;
      float tail=smoothstep(-.004,.003,tip)*(1.-smoothstep(.002,.117,tip))*exp(-r*1210.);
      float fire=exp(-length(vec2(tip,r))*476.);
      float burn=smoothstep(.0,.053,f)*(1.-smoothstep(.31,.59,f));
      body+=shower*burn*vec3(1.,.83,.48)*(1.9*fire+tail);
    }
  }
  return body;
}
void main(){
  vec3 d=normalize(ray);
  float height=clamp(d.y,0.,1.);
  float sun=max(0.,dot(d,solar)),moon=max(0.,dot(d,lunar));
  float opal=1.-exp(-height*4.35);
  vec3 sky=mix(rim,zenith,opal);
  float totality=smoothstep(.82,1.,coverage);
  if(totality>0.){
    // Beyond the shadow, all four horizons are still lit by the sun.
    vec3 dusk=mix(vec3(1.03,.39,.119),vec3(.135,.188,.266),smoothstep(.01,.155,height));
    dusk=mix(dusk,vec3(.003,.009,.034),1.-exp(-8.2*max(0.,height-.092)));
    sky=mix(sky,dusk,totality);
  }
  vec3 glow=mix(vec3(1.,.913,.676),vec3(1.,.422,.126),gold);
  float haze=pow(sun,9.)*.252+pow(sun,71.)*.365+pow(sun,351.)*.35;
  float glare=pow(1.-coverage,3.);
  sky+=glow*haze*(1.-night)*(1.-weather*.78)*glare;
  float starlight=coverage>0.?totality:night;
  if(starlight>.018)sky=mix(sky,nightSky(d,sky,moon),starlight);
  float disk=smoothstep(.999545,.999645,sun);
  sky+=glow*.76*pow(sun,1268.)*(1.-night)*glare;
  if(coverage>0.&&sun>.974)sky=eclipseLight(d,sky,glow,sun);
  else sky+=glow*disk*2.*(1.-night);
  // A curved virtual cloud deck. The last cap of thickness on the lit
  // side takes the sun, with a second plane of wind-sheared ice above it.
  if(d.y>-.052){
    vec2 p=d.xz/(.18+height)*1.9;
    vec2 w=vec2(-.042,.008)*time*drift;
    float cirrus=fbm(p*vec2(.41,1.7)+w*.42+vec2(97.,8.));
    p+=w+vec2(.32,-.17)*cirrus;
    vec2 toward=normalize(solar.xz+vec2(.001))*.123;
    float a=fbm(p*.92),light=fbm(p*.92+toward);
    float small=fbm(p*2.85+vec2(17.,29.)+w*.48);
    float detail=val(p*15.19+small*1.31);
    float billow=a*.745+small*.19+detail*.065;
    float density=billow+weather*.366+highCloud-.27*coverage*pow(sun,11.)-.118*curtain;
    float cover=smoothstep(.511,.623,density);
    float thickness=smoothstep(.512,.793,density);
    float edge=clamp(.48+3.3*(a-light)+.63*(small-.42),0.,1.);
    vec3 shade=mix(vec3(.358,.436,.552),vec3(.31,.211,.257),gold);
    vec3 lit=mix(vec3(1.,.976,.887),vec3(1.14,.579,.268),gold);
    vec3 cloud=mix(shade,lit,clamp((1.-thickness)*edge+.21*edge+.083,0.,1.));
    cloud+=glow*pow(sun,9.)*(.75-.45*thickness);
    cloud=mix(cloud,vec3(.234,.282,.36)*(.76+.83*edge),weather*.81);
    cloud=mix(cloud,mix(vec3(.012,.021,.069),vec3(.084,.116,.209),edge)+vec3(.15,.22,.37)*pow(moon,45.)*(.5+.5*cos(lunation)),night);
    cloud=mix(cloud,mix(vec3(.007,.013,.036),vec3(.17,.237,.297),edge*edge)+
      vec3(.94,.24,.068)*exp(-height*17.),totality);
    cloud+=curtain*vec3(.007,.045,.053)*edge;
    float wisps=smoothstep(.552,.761,cirrus)*.17;
    float fade=smoothstep(-.051,.046,d.y);
    sky=mix(sky,cloud,(.91*cover+wisps*(1.-cover))*fade);
  }
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
}`

const uniform=value=>({value})
const morning=new T.Color(0x6397c6),clear=new T.Color(0x4989c2),twilight=new T.Color(0x9a7c9c)
const silver=new T.Color(0x9ba3b5),midnight=new T.Color(0x0b173a),deep=new T.Color(0x172744)
const mist=new T.Color(0xdce4e1),warm=new T.Color(0xffb47e),dark=new T.Color(0x293d68)
const up=new T.Color(0xd8e8e9),overcast=new T.Color(0xb3c3c8)
const auroraRim=new T.Color(0x247a83),auroraZenith=new T.Color(0x221951)
const eclipseRim=new T.Color(0xb2745c)

export class Horizon{
  constructor(scene,town){
    const random=rng(town.seed+'-firmament')
    random() // the first draw is the orbital offset shared with the almanac
    this.driftOffset=2.5+random()*337
    this.root=new T.Group()
    this.root.name='The high passes'
    this.root.visible=false
    this.root.userData.dynamic=true
    this.uniforms={
      lattice:uniform(null),time:uniform(0),night:uniform(0),gold:uniform(0),weather:uniform(0),
      shower:uniform(0),frost:uniform(0),drift:uniform(1),twinkle:uniform(0),highCloud:uniform(0),
      folds:uniform(null),pole:uniform(new T.Vector2()),violet:uniform(0),
      transit:uniform(new T.Vector3()),coverage:uniform(0),
      solar:uniform(new T.Vector3()),lunar:uniform(new T.Vector3()),rim:uniform(new T.Color()),
      zenith:uniform(new T.Color()),curtain:uniform(0),lunation:uniform(0)
    }
    scene.add(this.root)
  }
  build(seed){
    this.uniforms.lattice.value=weatherMap(seed)
    this.curtains=new Curtains(seed)
    this.uniforms.folds.value=this.curtains.texture
    const globe=new T.SphereGeometry(430,36,22)
    const canopy=new T.ShaderMaterial({uniforms:this.uniforms,side:T.BackSide,depthWrite:false,
      vertexShader:vaultVertex,fragmentShader:vaultFragment})
    const sky=new T.Mesh(globe,canopy)
    sky.name='The firmament'
    sky.frustumCulled=false
    sky.renderOrder=8002
    this.root.add(sky)
    const slate=new T.ShaderMaterial({uniforms:this.uniforms,vertexShader:rockVertex,fragmentShader:air+rockFragment,side:T.DoubleSide})
    for(let i=0;i<3;i++){
      const range=new T.Mesh(rangeGeometry(seed,i),slate)
      range.name=['The green hills','The crags','The high ice'][i]
      range.renderOrder=7997+i
      this.root.add(range)
    }
    // Overlap the shipping lane and cross-fade its animated ripples before
    // the edge of the local water mesh (z=70). Keep the two planes apart.
    const bay=new T.PlaneGeometry(620,280)
    bay.rotateX(-Math.PI/2);bay.translate(0,-.65,180)
    const sea=new T.Mesh(bay,new T.ShaderMaterial({uniforms:this.uniforms,transparent:true,vertexShader:seaVertex,fragmentShader:air+seaFragment}))
    sea.name='The outer bay';sea.renderOrder=7996;this.root.add(sea)
    this.root.traverse(o=>{o.raycast=()=>{};o.userData.dynamic=true})
  }
  update(time,town,camera,night){
    this.root.visible=!!camera?.isPerspectiveCamera
    if(!this.root.visible)return
    const u=this.uniforms
    if(!u.lattice.value)this.build(town.seed)
    const hour=(town.time*24+8)%24
    const {sunrise=6,sunset=18,wind=14}=town.climate?.today||{}
    const phase=(hour-sunrise)/(sunset-sunrise)
    const span=Math.sin(Math.PI*clamp(phase))
    const gold=1-smooth(.002,.54,span)
    const clouds=({Rain:.78,Storm:1,Snow:.82,Mist:.57})[town.weather]||0
    const year=(town.time+1/3)/48
    const cold=clamp(.47-.53*Math.cos((year-.34)*TAU))
    const horizontal=clamp((phase-.5)*1.11,-.58,.58)
    const height=.091+.53*span-.13*cold*span
    u.solar.value.set(Math.sin(horizontal),height,-Math.cos(horizontal)).normalize()
    const midnightArc=((hour-sunset+24)%24)/(24-sunset+sunrise)
    const rising=clamp(midnightArc)*Math.PI
    const moonAngle=.314-.75*clamp(midnightArc)
    // Make a long, shallow arc above the saddle, visible in the shore lens.
    const moonHeight=.086+.082*(1-(1-Math.sin(rising))**2.3)
    u.lunar.value.set(Math.sin(moonAngle),moonHeight,-Math.cos(moonAngle)).normalize()
    const almanac=skyAlmanac(town)
    const eclipse=almanac.eclipse
    u.coverage.value=eclipse.coverage
    u.transit.value.set(eclipse.x,eclipse.y,eclipse.radius)
    night=Math.max(night,eclipse.darkness)
    u.lunation.value=almanac.angle
    u.shower.value=almanac.active?(1-clouds)**2:0
    const aurora=almanac.aurora
    this.curtains.project(time,aurora)
    u.curtain.value=aurora.strength
    u.pole.value.set(aurora.tilt,(68-aurora.latitude)*.011)
    u.violet.value=clamp(.18+.41*aurora.winter+.55*aurora.magic)
    u.frost.value=clamp(cold*.62+(town.climate?.snow||0)*.022)
    u.weather.value=clouds
    u.time.value=time+this.driftOffset
    u.twinkle.value=time*.87
    u.drift.value=.54+.025*wind
    u.highCloud.value=.018*Math.cos(year*TAU)
    u.gold.value=gold
    u.night.value=clamp(night)
    u.zenith.value.copy(clear).lerp(morning,.39*cold).lerp(twilight,gold*.9).lerp(silver,clouds).lerp(midnight,night)
    u.rim.value.copy(up).lerp(mist,.29*cold).lerp(warm,gold*.96).lerp(overcast,clouds).lerp(dark,night)
    u.zenith.value.lerp(deep,night*clouds*.64)
    if(aurora.strength>.014){
      u.rim.value.lerp(auroraRim,aurora.strength*.42)
      u.zenith.value.lerp(auroraZenith,aurora.strength*.44)
    }
    if(eclipse.active)u.rim.value.lerp(eclipseRim,smooth(.82,1,eclipse.coverage)*.58)
  }
  dispose(){
    const mats=new Set()
    for(const object of this.root.children){object.geometry.dispose();mats.add(object.material)}
    for(const m of mats)m.dispose()
    this.uniforms.lattice.value?.dispose()
    this.uniforms.folds.value?.dispose()
    this.root.removeFromParent()
  }
}
