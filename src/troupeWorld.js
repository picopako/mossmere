import * as T from 'three'
import {Batch,vec,PI,TAU,rng,tint,clamp,smooth} from './geometry.js'
import {ensureTroupe,theatreMark} from './troupe.js'

const {sin,cos,atan2,abs}=Math
const oak=0x723c24, deep=0x34201c, ink=0x181522, brass=0xca8a3d, gold=0xf4c365, red=0x8c1c32,
 velvet=0xba293c,black=0x201f26, teal=0x146468, ivory=0xfbe5b0, navy=0x143154, shell=0xffdeb7
const side=[-1,1], tire=new T.TorusGeometry(1,.095,5,22),edge=new T.TorusGeometry(1,.047,5,25)
const cone=new T.CylinderGeometry(.05,1,1,8)
const bell=new T.CylinderGeometry(1,.27,1,9,1,true)
function arc(b,c,x,y,z,rx,ry,from,to,r,n=14){
  for(let i=0;i<n;i++){
    const a=from+(to-from)*i/n,d=a+(to-from)/n
    b.beam(c,x+rx*cos(a),y+ry*sin(a),z,x+rx*cos(d),y+ry*sin(d),z,r)
  }
}
function star(b,c,x,y,z,s){
  for(let i=0;i<4;i++){
    const a=i*PI/4
    b.dot(c,x,y,z,s*.216,s*(i%2?.72:1),s*.12,0,0,a)
  }
}
function lantern(b,g,x,y,z,size=1){
  const s=size
  b.cyl(deep,x,y-.13*s,z,.11*s,.046*s)
  b.cyl(gold,x,y+.116*s,z,.115*s,.026*s)
  b.shape(cone,brass,x,y+.189*s,z,.138*s,.154*s,.138*s)
  b.dot(gold,x,y+.268*s,z,.035*s,.077*s,.035*s)
  g.cyl(0xffc76b,x,y,z,.096*s,.246*s)
  for(const q of side)for(const j of side)b.beam(deep,x+q*.058*s,y-.122*s,z+j*.058*s,x+q*.067*s,y+.129*s,z+j*.067*s,.012*s)
}
function stage(b,g,c,r){
  for(let i=0;i<15;i++){
    const x=(i-7)*.159
    b.box(tint(oak,.87+r()*.33),x,.583,0,.156,.095,1.348)
    b.box(tint(navy,.6+r()*.59),x,1.189,-.553,.157,1.17,.063)
  }
  for(const q of side){
    b.box(deep,0,.479,q*.562,2.434,.249,.149)
    b.box(c,0,.511,q*.646,2.291,.194,.032)
    b.box(brass,0,.604,q*.694,2.5,.042,.066)
    b.box(gold,0,.436,q*.675,2.377,.032,.032)
    for(let i=-5;i<=5;i++)star(b,gold,i*.205,.521,q*.668,.063)
    b.box(teal,q*1.124,1.211,-.055,.157,1.201,1.052)
    for(let k=-2;k<3;k++)b.box(oak,q*1.211,1.2,k*.197,.04,1.172,.044)
    b.box(gold,q*1.24,1.214,.012,.043,.038,1.112)
    for(let i=0;i<=3;i++){
      const y=.75+i*.286
      b.box(brass,q*1.227,y,.015,.057,.042,1.049)
    }
    for(const j of side){
      const x=q*1.156,z=j*.563
      b.cyl(brass,x,1.201,z,.077,1.295)
      b.cyl(gold,x,1.822,z,.138,.107)
      b.cyl(gold,x,.744,z,.11,.183)
      for(let i=0;i<=4;i++)b.cyl(deep,x,.859+i*.208,z,.089,.028)
      lantern(b,g,x,2.042,z,.889)
    }
  }
  // Starlit backcloth, a painted mountain range and a gold leaf moon.
  for(let i=0;i<56;i++)star(g,i%3?0xffd591:0xbceeff,(r()-.5)*1.868,.846+r()*.873,-.493,.009+r()*.023)
  g.cyl(0xffe8a8,.321,1.456,-.478,.153,.032,.153,0,PI/2)
  for(let i=0;i<14;i++){
    const x=(i-6.5)*.163
    b.dot(i%2?0x48718a:0x487690,x,.735,-.435,.21,.18+r()*.361,.012)
    b.dot(i%2?0x104644:0x297066,x,.699,-.407,.25,.143+r()*.2,.016)
  }
  // Curved roof is rolled in little strips of painted copper.
  for(let i=-8;i<=8;i++){
    const a=i*.126
    b.box(tint(c,i%2?.85:1.14),0,1.506+.561*cos(a),.832*sin(a),2.46,.057,.114,0,-a*.72)
  }
  for(let i=-5;i<=5;i++){
    b.box(i%2?brass:gold,i*.239,1.951,0,.031,.031,.706)
    b.dot(gold,i*.221,1.781,.685,.11,.127,.036)
    b.dot(i%2?velvet:red,i*.221,1.811,.709,.11,.125,.033)
    g.puff(0xffbf55,i*.221,1.699,.716,.03)
  }
  for(const q of side){
    for(let i=0;i<6;i++){
      const x=q*(.774+i*.051)
      b.puff(i%2?red:velvet,x,1.322,.462,.083,.473+r()*.129,.072,0,0,q*(.151-i*.036))
      b.puff(i%2?velvet:red,x,.829,.471,.062,.226,.066,0,0,-q*.36)
    }
    b.cyl(gold,q*.945,1.003,.509,.127,.028,.114)
    b.beam(gold,q*.936,.989,.548,q*.879,.822,.617,.02)
    b.dot(brass,q*.879,.813,.621,.041,.064,.039)
    arc(b,brass,q*.524,1.888,.755,.516,.151,PI,TAU,.018)
  }
  b.box(gold,0,1.846,.72,2.459,.03,.039)
  b.box(oak,0,1.909,.653,2.551,.11,.093)
  for(let i=-6;i<=6;i++)b.puff(brass,i*.189,1.916,.709,.029)
  // A stamped sunburst crest above the painted cornice.
  b.cyl(brass,0,2.064,.638,.236,.043,.236,0,PI/2)
  b.cyl(c,0,2.064,.674,.196,.053,.196,0,PI/2)
  star(g,0xffda75,0,2.064,.713,.178)
  for(let i=0;i<=12;i++){
    const a=i*PI/12
    b.dot(gold,.264*cos(a),2.064+.264*sin(a),.646,.03,i%2?.087:.124,.032,0,0,a-PI/2)
  }
  for(let i=0;i<7;i++)g.cyl(0xffcd78,(i-3)*.226,.663,.704,.035,.048)
  b.box(oak,0,.616,.695,2.269,.065,.141)
  b.box(c,0,1.904,-.695,2.442,.151,.064)
  b.box(c,0,1.138,-.609,2.259,1.025,.048)
  for(let i=-3;i<=3;i++)star(b,brass,i*.308,1.184,-.647,.121)
}
function drawWheel(){
  const w=new Batch()
  w.shape(tire,black,0,0,0,.336)
  w.shape(tire,oak,0,0,.016,.302)
  w.shape(edge,brass,0,0,.036,.287)
  for(let i=0;i<6;i++){
    w.box(i%2?brass:0xb26630,0,0,0,.037,.611,.048,0,0,i*PI/6)
    for(const f of side)w.dot(gold,f*.298*sin(i*PI/6),f*.298*cos(i*PI/6),.048,.018)
  }
  w.cyl(deep,0,0,0,.089,.146,.089,0,PI/2)
  w.cyl(gold,0,0,.082,.061,.052,.061,0,PI/2)
  return w.mesh()
}
function harness(b,c,r){
  const coat=pick(r,[0xab6539,0x8a4c31,0x6d3d28,0xd0b896]),mane=0x33231c
  b.puff(coat,0,.714,0,.507,.245,.214)
  b.puff(coat,-.312,.733,0,.258,.254,.222)
  b.puff(coat,.281,.748,0,.211,.249,.212)
  b.puff(coat,.381,.981,0,.179,.352,.148,0,0,-.556)
  b.puff(coat,.557,1.207,0,.221,.142,.118,0,0,-.315)
  b.puff(coat,.707,1.104,0,.197,.109,.093,0,0,-.534)
  b.puff(0x403031,.812,1.039,0,.111,.079,.1)
  b.puff(ivory,.705,1.173,0,.146,.027,.043,0,0,-.554)
  for(let i=0;i<8;i++)b.puff(mane,.203+i*.036,1.057+i*.034,.05,.053,.156,.086,0,0,-.697)
  for(const q of side){
    b.dot(coat,.493,1.374,q*.082,.061,.118,.039,0,q*.22,.276)
    b.puff(ink,.633,1.235,q*.113,.026,.022,.014)
    b.puff(gold,.629,1.243,q*.126,.006)
    b.puff(black,.868,1.059,q*.065,.026,.021,.014)
    b.beam(deep,.481,1.311,q*.107,.781,1.021,q*.106,.018)
    b.beam(brass,.799,1.151,q*.101,.72,.987,q*.102,.017)
    b.beam(oak,.303,.787,q*.24,-1.42,.525,q*.367,.035)
    b.beam(deep,-.89,.674,q*.29,.75,1.036,q*.107,.012)
    b.puff(brass,.696,1.081,q*.112,.042)
    b.puff(c,-.081,.756,q*.191,.303,.207,.058)
    for(let i=-2;i<=2;i++)b.dot(gold,-.081+i*.103,.681,q*.248,.027,.055,.018)
    b.puff(deep,.184,.799,q*.208,.057,.186,.046)
    b.puff(gold,.187,.797,q*.257,.039)
  }
  for(let i=0;i<7;i++)b.puff(mane,-.486-i*.038,.831-i*.059,.012*sin(i),.086-i*.005,.134,.045,0,0,-.344)
  b.puff(c,.524,1.392,0,.056,.21,.044,0,0,.486)
  b.puff(gold,.478,1.519,0,.046,.105,.034,0,0,.52)
}
function pick(r,a){return a[Math.floor(r()*a.length)]}
function limb(){
  const b=new Batch()
  b.puff(0x824e36,0,-.079,0,.097,.173,.077)
  b.beam(0x66442c,0,-.174,0,.025,-.37,0,.059)
  b.puff(0x493322,.025,-.358,0,.059,.072,.054)
  b.beam(0xe6ceb1,.023,-.36,0,-.019,-.551,0,.048)
  b.puff(0x241d1a,.002,-.564,0,.072,.047,.054,0,0,.183)
  return b.mesh()
}
function parts(parent,b,glow,material){
  const form=b.mesh(material)
  parent.add(form)
  if(glow?.p.length){
    const lamps=glow.mesh(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),false)
    parent.add(lamps)
    return lamps
  }
}
function performer(role,palette,random){
  const b=new Batch(),g=new Batch(),skin=pick(random,[0xb77b56,0xc38859,0x8d583c,0xf2bb8c])
  const hue=palette[role],hat=role%2?red:teal
  b.puff(hue,0,.35,0,.113,.176,.091)
  b.cyl(hue,0,.267,0,.109,.157,.102)
  b.cyl(gold,0,.345,0,.111,.022,.096)
  b.cyl(ivory,0,.472,0,.093,.039)
  b.puff(skin,0,.567,0,.089,.114,.081)
  b.puff(deep,-.041,.592,0,.072,.11,.082)
  for(const q of side){
    b.puff(black,.072,.584,q*.035,.012,.014,.012)
    b.puff(velvet,.06,.549,q*.051,.014,.009,.012)
    b.puff(hue,0,.438,q*.094,.071,.056,.058)
    b.beam(hue,0,.441,q*.109,.088,.365,q*.117,.041)
    b.beam(hue,.086,.365,q*.115,.155,role===1?.518:.437,q*.045,.034)
    b.puff(skin,.161,role===1?.521:.445,q*.035,.038)
    b.beam(black,-q*.054,.242,q*.062,q*.04,.053,q*.052,.046)
    b.puff(oak,.01+q*.041,.034,q*.057,.071,.031,.041)
  }
  b.puff(skin,.089,.563,0,.024,.016,.018)
  b.cyl(hat,0,.671,0,.139,.028)
  b.puff(hat,-.028,.699,0,.126,.071,.105,0,0,.15)
  b.cyl(gold,0,.681,0,.099,.018,.107)
  b.puff(ivory,-.088,.781,0,.041,.111,.029,0,0,.62)
  if(role===1){
    b.beam(gold,.082,.545,0,.447,.609,0,.014)
    b.shape(bell,gold,.441,.61,0,.097,.173,.097,0,0,-1.39)
    b.cyl(oak,.526,.628,0,.076,.009,.076,0,0,-1.39)
    arc(b,brass,.211,.529,0,.091,.066,.41*PI,2.6*PI,.014)
    b.box(red,.326,.478,0,.116,.205,.009)
    star(b,brass,.326,.469,.009,.053)
  }else if(role===3){
    b.cyl(oak,.163,.68,0,.024,1.323)
    b.cyl(gold,.163,1.062,0,.046,.143)
    b.box(brass,.163,1.262,0,.641,.041,.035)
    for(const q of side){
      b.cyl(brass,.163+q*.27,1.136,0,.012,.249)
      lantern(b,g,.163+q*.27,.992,0,.68)
    }
    lantern(b,g,.163,1.473,0,.93)
    b.box(hue,.163,.938,0,.242,.521,.021)
    star(b,gold,.163,.982,.016,.104)
  }else if(role===0){
    b.beam(brass,.147,.465,0,.234,.865,0,.013)
    star(g,0xffd771,.233,.862,0,.055)
  }else{
    b.box(oak,.174,.347,0,.201,.19,.266)
    for(let k=0;k<6;k++)b.cyl(gold,.205,.49,k*.039-.093,.016,.184+sin(k)*.061)
  }
  const m=new T.Group()
  parts(m,b,g)
  return m
}
function puppet(role){
  const b=new Batch()
  if(role==='drake'){
    b.puff(teal,-.006,0,0,.146,.075,.065)
    b.puff(teal,-.126,.073,.012,.05,.122,.048,0,0,.58)
    b.puff(teal,-.2,.159,.011,.096,.054,.048)
    b.dot(gold,-.165,.208,0,.032,.068,.026,0,0,-.46)
    b.puff(gold,-.212,.175,.059,.013)
    arc(b,teal,.163,.048,0,.118,.072,PI,TAU*1.11,.022)
    b.dot(brass,.28,.114,0,.024,.056,.023)
    for(let k=0;k<4;k++){
      b.dot(k%2?brass:0x38bfa9,.034+k*.043,.103+k*.012,0,.046,.154-k*.019,.018,0,0,-.455)
    }
  }else{
    b.puff(velvet,0,0,0,.07,.106,.041)
    b.puff(shell,0,.138,.006,.055,.062,.044)
    b.puff(gold,0,.172,0,.066,.043,.05)
    b.dot(red,-.031,.23,0,.027,.059,.019,0,0,.41)
    b.beam(gold,.063,.05,0,.179,.179,0,.013)
    b.dot(ivory,.172,.18,0,.026,.104,.018,0,0,-.45)
    for(const q of side)b.beam(black,q*.023,-.069,0,q*.071,-.201,0,.022)
    b.puff(gold,-.047,.011,.04,.067,.083,.021)
    star(b,red,-.047,.011,.066,.046)
  }
  b.cyl(0xd4b78d,0,.404,-.014,.004,.615)
  const actor=b.mesh()
  actor.material.emissive.set(role==='drake'?0x235451:0x63342b)
  return actor
}
function wagonPipe(c){
  const obj=new T.Group(),b=new Batch(),g=new Batch()
  b.box(oak,0,.396,0,1.121,.19,.749)
  b.box(c,0,.627,0,.934,.29,.557)
  b.box(gold,0,.763,0,1.046,.067,.606)
  for(let i=-5;i<=5;i++){
    const h=.911+.126*abs(i)
    b.cyl(deep,i*.087,h/2+.354,.217,.038,h-.069)
    b.cyl(i%2?brass:gold,i*.087,h/2+.354,.233,.034,h)
    b.cyl(gold,i*.087,h+.346,.233,.041,.048)
    b.box(black,i*.087,.918,.265,.05,.051,.013)
  }
  for(const y of [.595,.848,1.063])b.box(brass,0,y,.304,1.013,.047,.036)
  for(const q of side){
    b.cyl(teal,q*.536,.991,.161,.045,1.26)
    lantern(b,g,q*.536,1.742,.161,.79)
  }
  star(b,brass,0,.621,.297,.137)
  b.box(oak,.703,.451,0,.67,.053,.047)
  parts(obj,b,g)
  return obj
}
// One transparent pass for the four corner lamps, proscenium lights
// and little fireflies that rise out of the showman's wand at dusk.
function footlights(r){
  const pos=[],uv=[],props=[],index=[]
  function flare(x,y,z,size,spark=0){
    const start=pos.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(x,y,z);uv.push(u,v);props.push(size,spark)
    }
    index.push(start,start+1,start+2,start,start+2,start+3)
  }
  for(const q of side)for(const j of side)flare(q*1.156,2.042,j*.563,1.37)
  for(let i=-3;i<=3;i++)flare(i*.226,.697,.774,.56)
  flare(0,2.064,.751,1.18)
  for(let i=0;i<39;i++)flare((r()-.5)*1.51,1.121,.78+r()*.492,.075+r()*.139,i+1)
  const geo=new T.BufferGeometry()
  for(const [key,array,n] of [['position',pos,3],['uv',uv,2],['props',props,2]])geo.setAttribute(key,new T.Float32BufferAttribute(array,n))
  geo.setIndex(index)
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{clock:{value:0},dusk:{value:0},playing:{value:0}},
    vertexShader:`attribute vec2 props;
      uniform float clock,dusk,playing;
      varying vec2 coord;
      varying float glow;
      void main(){
        vec3 p=position;
        coord=uv-.5;
        glow=.075+.49*dusk;
        if(props.y>0.){
          float f=fract(clock*(.126+.035*sin(props.y))+.618033989*props.y);
          p.y+=f*2.25;
          p.x+=sin(props.y+clock*1.7)*(.23+f*.4);
          p.z+=.19*cos(clock+props.y);
          glow=playing*sin(f*3.14159)*(.84+.45*cos(props.y+clock*4.5));
        }
        vec4 v=modelViewMatrix*vec4(p,1.);
        v.xy+=coord*props.x;
        v.z+=.094;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec2 coord;
      varying float glow;
      void main(){
        float light=max(0.,1.-length(coord)*2.);
        gl_FragColor=vec4(1.,.49,.114,light*light*light*glow);
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.raycast=()=>{}
  return mesh
}
function pose(route,s,root,o,map,offset=0){
  const u=clamp(s/route.length)
  const p=route.curve.getPointAt(u),t=route.curve.getTangentAt(u)
  const angle=-atan2(t.z,t.x)
  const x=p.x-t.z*offset,z=p.z+t.x*offset,y=map.walkY(x,z)+.047
  if(o===root)root.position.set(x,y,z)
  else o.position.set(x-root.position.x,y-root.position.y,z-root.position.z)
  return angle
}
export class TroupeWorld{
  constructor(scene,map,town){
    const s=ensureTroupe(town),r=rng(town.seed+' actors'),c=pick(r,[0x176f72,0x254b75,0x8c1d37,0x623567])
    const root=this.root=new T.Group()
    root.name=s.name;root.userData={id:'troupe',key:'troupe',kind:'troupe',dynamic:true}
    scene.add(root)
    this.map=map
    const m=(x,z)=>{const [u,v]=map.warp(x,z);return vec(u,0,v)}
    const bridge=(offset)=>vec(map.bx+offset,0,map.bridgeZ)
    const curve=new T.CatmullRomCurve3([m(-22,5.41),m(-16.1,4.77),bridge(-3.48),bridge(0),bridge(3.48),
      m(-5.63,2.286),m(-3.621,2.178),m(-2.516,2.417),m(-1.567,3.943),m(-.317,5.176),m(.738,5.696),m(2.418,5.708),
      m(4.726,5.637),m(6.28,5.725),m(7.93,5.33),m(11.87,5.387),m(15.34,5.311),m(18.01,5.235),m(23.22,7.625)])
    this.route={curve,length:curve.getLength()}
    const slots=curve.getSpacedPoints(480)
    const indexAt=(p)=>{let j=0;for(let i=1;i<slots.length;i++)if(slots[i].distanceToSquared(p)<slots[j].distanceToSquared(p))j=i;return this.route.length*j/480}
    this.bridge=indexAt(bridge(-.74))
    this.mark=indexAt(m(...theatreMark))
    this.start=indexAt(m(-14.4,3.4))
    const stageObj=this.stage=new T.Group(),team=this.team=new T.Group()
    const b=new Batch(),g=new Batch()
    stage(b,g,c,r)
    this.lights=parts(stageObj,b,g)
    root.add(stageObj,team)
    const h=new Batch()
    harness(h,c,r)
    parts(team,h)
    this.legs=[]
    const leg=limb()
    for(const q of side)for(const j of side){
      const l=leg.clone();l.position.set(q*.32,.604,j*.134)
      team.add(l);this.legs.push(l)
    }
    this.organ=wagonPipe(c);root.add(this.organ)
    this.wheels=[]
    const wheel=drawWheel()
    for(const q of side)for(const j of side){
      const w=wheel.clone()
      w.position.set(q*.803,.351,j*.688)
      w.rotation.y=j<0?PI:0
      stageObj.add(w);this.wheels.push(w)
    }
    for(const j of side){
      const w=wheel.clone();w.position.set(0,.309,j*.389)
      w.scale.setScalar(.88);w.rotation.y=j<0?PI:0
      this.organ.add(w);this.wheels.push(w)
    }
    this.cast=s.company.map(a=>{
      const o=performer(a.id,[red,0x325986,teal,velvet],r)
      root.add(o);return o
    })
    this.hero=puppet('knight');this.dragon=puppet('drake')
    this.flares=footlights(r)
    stageObj.add(this.hero,this.dragon,this.flares)
    this.paints=new Set()
    root.traverse(o=>{if(o.material?.isMeshLambertMaterial)this.paints.add(o.material)})
    this.paints.delete(this.dragon.material);this.paints.delete(this.hero.material)
    for(const m of this.paints)m.emissive.set(0xff7f27)
    this.update(0,0,town,0)
  }
  update(time,dt,town,night=0){
    const s=town.troupe
    const root=this.root
    root.visible=!!s?.present
    if(!root.visible)return
    const hour=(town.time*24+8)%24
    const go=hour<13||hour>=22,shows=s.performing,progress=hour<8?this.start+(this.bridge-this.start)*clamp((hour-6)*.5):hour<13?this.bridge+(this.mark-this.bridge)*smooth(7.3,13,hour):hour<22?this.mark:this.mark+(this.route.length-3-this.mark)*smooth(22,24,hour)
    this.station=progress
    const {map,route}=this,angle=pose(route,progress,root,root,map)
    this.stage.rotation.y=angle
    this.stage.rotation.z=.026*(map.walkY(root.position.x+.87,root.position.z)-map.walkY(root.position.x-.87,root.position.z))+(go?.009*sin(8*time):0)
    this.stage.position.y=go?.012*sin(12*time):0
    this.lights.material.color.setScalar(1.11+night*.83+sin(time*4.7)*.073)
    const u=this.flares.material.uniforms
    u.dusk.value=night;u.clock.value=time;u.playing.value=shows?1:0
    for(const m of this.paints){
      m.color.setScalar(1+night*.85)
      m.emissiveIntensity=night*(shows?.052:.026)
    }
    this.team.rotation.y=pose(route,progress+2.161,root,this.team,map)
    this.team.rotation.z=sin(time*(go?7:2.2))*(go?.038:.016)
    this.organ.rotation.y=pose(route,progress-2.22,root,this.organ,map)
    for(let i=0;i<this.legs.length;i++)this.legs[i].rotation.z=go?.41*sin(time*7+i*PI/2):.044*sin(i*4.76)
    for(const w of this.wheels)w.rotation.z=(w.position.z>0?-1:1)*progress/.345
    for(const [i,o] of this.cast.entries()){
      const gap=[-1.56,3.6,-3.32,-4.14][i]
      o.rotation.y=pose(route,progress+gap,root,o,map,i===0?.587:i===2?-.14:.122)+(go?PI/2:[.76,-.94,.24,.61][i])
      o.rotation.x=sin(time*4+i)*.042
      o.position.y+=(go?.053:.017)*abs(sin(time*(go?6:3.25)+i))
    }
    for(const doll of [this.dragon,this.hero]){
      doll.material.emissiveIntensity=.1+night*.68
      doll.material.color.setScalar(1.18+night*1.79)
    }
    const rhythm=shows?time*2.63:time*.93
    this.hero.position.set(-.361+.131*sin(rhythm),.953+.077*abs(sin(rhythm)),.511)
    this.hero.rotation.z=.207*sin(rhythm)
    this.dragon.position.set(.299+.121*cos(rhythm),1.152+.104*sin(rhythm),.531)
    this.dragon.rotation.z=.219*sin(rhythm)
  }
  dispose(){
    const gs=new Set(),ms=new Set()
    this.root.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)ms.add(o.material)})
    for(const g of gs)g.dispose()
    for(const m of ms)m.dispose()
    this.root.removeFromParent()
  }
}
