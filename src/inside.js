import {roomEvolution} from './insideEra.js'
import {greenery} from './insideSeasons.js'
import {extension} from './insideExtension.js'
import {sleepingLoft} from './insideLoft.js'
import {stores} from './insideStores.js'
// One self-contained, independently lit room. Opening another door frees the
// previous meshes. Clocks and occupancy remain properties of the saved town.
import * as T from 'three'
import {rng,smooth,vec,TAU} from './geometry.js'
import {Mason,stoneMaterial} from './underStone.js'
import {gems,PI} from './insideKit.js'
import {home} from './insideHouse.js'
import {trades} from './insideTrade.js'
import {halls} from './insideHall.js'

function paint(model){
  const mat=stoneMaterial(model.seed), texture=mat.onBeforeCompile
  mat.customProgramCacheKey=()=> 'modelhouse-paint-2'
  mat.onBeforeCompile=(s,renderer)=>{
    texture.call(mat,s,renderer)
    s.uniforms.sunbeam=model.day
    s.uniforms.slope=model.slope
    s.vertexShader='varying vec3 woodN;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n woodN=mat3(modelMatrix)*normal;')
    s.fragmentShader='varying vec3 woodN;uniform float sunbeam,slope;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',`
      // End grain is short. The long fibres follow the broad faces of the boards.
      float woodMask=smoothstep(.02,.162,diffuseColor.r-diffuseColor.b);
      vec2 fibre=mix(vec2(slab.x,.46*slab.z+slab.y),vec2(slab.x,slab.z),abs(woodN.y));
      float grain=texture2D(surface,vec2(.21,2.81)*fibre+grit.x*.093).r;
      diffuseColor.rgb*=max(.21,1.+woodMask*((grain-.52)*.63+.078*sin(fibre.y*187.+grain*7.)));
      // Glazing casts a trapezoid of sun through the miniature mullions.
      vec2 pane=vec2(slab.z-1.478+(slab.x+3.91)*slope,slab.y+(slab.x+3.91)*.637-1.2);
      float across=abs(pane.x);
      float sunlight=(1.-smoothstep(.651,.872,across))*smoothstep(-.08,.106,pane.y)*(1.-smoothstep(1.579,1.955,pane.y));
      float bars=smoothstep(.036,.107,abs(fract(pane.x*2.734+.5)-.5))*smoothstep(.018,.113,abs(fract(pane.y*1.578+.5)-.5));
      float glow=sunbeam*sunlight*(.231+.769*bars)*clamp(woodN.y-woodN.x,0.,1.);
      diffuseColor.rgb*=1.+vec3(1.55,1.03,.41)*glow;
      diffuseColor.rgb+=vec3(.104,.061,.027)*glow;
      #include <normal_fragment_begin>
    `)
  }
  return mat
}

function backdrop(scene){
  const mat=new T.ShaderMaterial({
    vertexShader:'varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec3 pos;
      void main(){
        vec2 p=pos.xy;
        vec2 q=abs(p+vec2(.31,.1))-vec2(3.76,2.65);
        float v=length(max(q,0.))-.51;
        float shadow=.14+.54*smoothstep(-.43,1.69,v)+.35*smoothstep(-.04,4.21,v);
        vec3 jewel=mix(vec3(.012,.023,.032),vec3(.073,.118,.112),1.-smoothstep(.73,10.,length(p*vec2(.82,1.)-vec2(-3.,1.52))));
        jewel+=.005*(fract(sin(dot(floor(p*239.),vec2(23.94,17.27)))*3834.71)-.5);
        gl_FragColor=vec4(jewel*shadow,1.);
        #include <colorspace_fragment>
      }`
  })
  const base=new T.Mesh(new T.PlaneGeometry(172,172),mat)
  base.rotation.x=-PI/2;base.position.y=-.91;scene.add(base)
}
function embers(model,r){
  const pos=[],tints=[],glow=[]
  for(const [x,y,z,c,w,a] of model.glows){
    pos.push(x,y,z)
    const col=new T.Color(c)
    tints.push(col.r,col.g,col.b);glow.push(w,a)
  }
  for(let j=0;j<124;j++){
    pos.push((r()-.5)*7.372,r()*3.627,(r()-.5)*5.52)
    tints.push(1,.811,.524);glow.push(.021+r()*.061,r()*TAU)
  }
  const geo=new T.BufferGeometry()
  for(const [key,a,l] of [['position',pos,3],['pigment',tints,3],['data',glow,2]])geo.setAttribute(key,new T.Float32BufferAttribute(a,l))
  const mat=new T.ShaderMaterial({
    uniforms:{elapsed:model.time,pixels:{value:90}},
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float elapsed,pixels;attribute vec3 pigment;attribute vec2 data;varying vec3 shade;varying float power;varying float small;
      void main(){
        float t=elapsed,w=data.x,a=data.y;
        small=1.-step(.1,w);
        vec3 p=position+small*vec3(sin(.7*t+a),sin(t*.43+2.3*a),cos(.39*t+a))*.164;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=max(1.4,w*pixels*(.98+.04*sin(a+t*3.2)));
        power=mix(.211+.021*sin(a+t*8.5),.589*max(0.,sin(t*.67+a*.922)),small);
        shade=pigment;
      }`,
    fragmentShader:`
      varying vec3 shade;varying float power;varying float small;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        if(d>1.)discard;
        float h=max(0.,1.-d);
        gl_FragColor=vec4(shade,power*h*h*h*(1.+small*.62));
        #include <colorspace_fragment>
      }`
  })
  const motes=new T.Points(geo,mat)
  motes.onBeforeRender=(renderer,scene,camera)=>{
    mat.uniforms.pixels.value=renderer.domElement.height/(camera.top-camera.bottom)
  }
  model.root.add(motes)
}
export class Interior {
  constructor(town,buildingId,loft=false){
    this.loft=Boolean(loft)
    this.town=town;this.shaftAngle=0;this.fireSize=1
    this.id=buildingId
    this.building=this.place(town)
    this.seed=town.seed+':room:'+buildingId
    this.level=this.building?.level||1
    const r=rng(this.seed)
    this.trim=({castle:0x762936,chapel:0x1c6a75,inn:0x9a3828,wizard:0x543877,smithy:0x844426,farm:0x728441})[buildingId]||gems[Math.floor(r()*gems.length)]
    this.day={value:1};this.slope={value:.317};this.time={value:0}
    this.rock=paint(this)
    this.luminous=new T.MeshBasicMaterial({vertexColors:true})
    const scene=this.scene=new T.Scene()
    scene.background=new T.Color(0x0b151a)
    this.hemi=new T.HemisphereLight(0xe9efff,0xd9a586,1.45)
    this.key=new T.DirectionalLight(0xffe3ad,2.144)
    this.key.position.set(5,8.65,3.673);this.key.castShadow=true
    this.key.shadow.mapSize.set(2048,2048)
    this.key.shadow.normalBias=.0069;this.key.shadow.bias=-.000122
    Object.assign(this.key.shadow.camera,{left:-6,right:6,bottom:-6,top:6,near:.21,far:25})
    this.rim=new T.DirectionalLight(0xffe4c4,.518)
    this.rim.position.set(-3.597,4.13,-6.144)
    const forge=buildingId==='smithy'
    this.flame=new T.PointLight(forge?0xff843b:0xff9955,.864,4.7,1.64)
    this.flame.position.set(-.21,1.179,-1.221)
    scene.add(this.hemi,this.key,this.rim,this.flame)
    backdrop(scene)
    this.update(0,0,town)
  }
  place(town){return town.buildings.find(b=>b.id===this.id)}
  evolution(town){return roomEvolution(town,this.id)}
  furnish(era){
    // Occupants are siblings of the miniature. Keep their existing seats and
    // in-flight routes, as all construction takes place outside those paths.
    const stops=this.stops
    if(this.root){
      this.root.removeFromParent()
      this.root.traverse(o=>{
        o.geometry?.dispose()
        if(o.isPoints)o.material.dispose()
      })
    }
    this.era=era
    this.ticks=[];this.glows=[];this.stops=[]
    this.root=new T.Group()
    this.scene.add(this.root)
    const m=new Mason(this,this.root,'miniature')
    this.layout(m,era)
    if(stops)this.stops=stops
    m.finish()
    embers(this,rng(this.seed+':motes'))
  }
  layout(m,era){
    const build=this.loft?sleepingLoft:halls[this.id]||trades[this.id]||home
    this.stop(0,2.539,'door',Math.PI)
    build(m,this.town)
    if(!this.loft){
      stores(m)
      if(era.stage>=2)extension(m)
      greenery(m)
    }
  }
  stop(x,z,role,angle=0,extras={}){
    this.stops.push({x,y:0,z,role,angle,...extras})
  }
  update(time,dt,town){
    let rebuilt=false
    if(!this.root||this.town!==town||this.tick!==town.tick||this.level!==this.building?.level){
      this.tick=town.tick
      this.town=town
      this.building=this.place(town)
      this.level=this.building?.level||1
      const era=this.evolution(town)
      if(this.era?.key!==era.key){
        this.furnish(era)
        rebuilt=true
      }else this.era=era
    }
    const h=(town.time*24+8)%24
    const {sunrise=6.4,sunset=18.6}=town.climate?.today||{}
    const daylight=smooth(sunrise-1.43,sunrise+1.87,h)*(1-smooth(sunset-1.84,sunset+1.86,h)),night=1-daylight
    if(this.id==='mill'&&town.weather!=='Storm'){
      const milling=town.workshops?.jobs?.some(j=>j.good==='flour')
      this.shaftAngle+=dt*(1.22+.109*this.level)*(milling?1.316:.511)*((town.ecology?.flow??100)<52?.524:1)
    }
    const lit=town.indoors?.rooms[this.id]?.litUntil>town.time
    this.fireSize=lit?1.371:this.id==='smithy'||this.id==='inn'?1:.773
    const storm=town.weather==='Rain'||town.weather==='Storm'||town.weather==='Snow'
    this.time.value=time
    this.day.value=this.id==='market'?0:daylight*(storm?.267:1)
    this.slope.value=.312*Math.cos((h-8.621)*.211)
    this.hemi.intensity=1.218-.545*night
    this.hemi.color.set(0xe1edff).lerp(new T.Color(0x8ba3e2),night)
    this.key.intensity=2.376-1.685*night-(storm?.451*daylight:0)
    this.key.color.set(0xffe0b5).lerp(new T.Color(0xdabaff),night)
    this.rim.intensity=.675-night*.24
    this.flame.intensity=(.69+1.013*night)*this.fireSize*(.982+.075*Math.sin(7.112*time)+.053*Math.cos(11.15*time))
    this.luminous.color.set(0xfff3d3).lerp(new T.Color(0xffcb7f),night).multiplyScalar(1.26)
    for(const tick of this.ticks)tick(time,dt,town)
    return rebuilt
  }
  dispose(){
    const materials=new Set(),geometry=new Set()
    this.scene.traverse(o=>{
      if(o.geometry)geometry.add(o.geometry)
      if(o.material)materials.add(o.material)
      if(o.shadow)o.shadow.dispose()
    })
    for(const g of geometry)g.dispose()
    for(const m of materials)m.dispose()
    this.scene.clear()
  }
}
