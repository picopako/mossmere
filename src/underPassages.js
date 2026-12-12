import * as T from 'three'
import {Mason,brass,gold,bronze,ink,pale,ash,stone,lapis,cyan,warm,shaft,hoop,disk,tip,facet} from './underStone.js'
import {TAU,PI,smooth,vec} from './geometry.js'
const {sin,cos,abs,atan2,ceil,max,min}=Math
const wood=0x835433,oak=0xb48750,rope=0xb08c5d,iron=0x354052
const sides=[-1,1]
const sealed=new Set(['archive','vault','heart','orrery'])
export const abyss=-4.65
function sealDoor(m,id,x,y,z,a){
 const root=new T.Group()
 root.position.set(x,y,z);root.rotation.y=a
 m.world.scene.add(root)
 const sculpt=new Mason(m.world,root,id+' portcullis'),b=sculpt.b
 for(const s of sides){
  sculpt.pillar(s*.976,0,0,1.604,.164)
  b.box(bronze,s*.854,.756,0,.077,1.512,.34)
  b.box(gold,s*.89,.755,.14,.046,1.515,.064)
 }
 sculpt.arch(0,1.441,0,1.946,.812,.183,.332,ash)
 const bars=new T.Group()
 root.add(bars)
 const ironwork=new Mason(m.world,bars,id+' lock')
 for(let i=-4;i<=4;i++){
  const h=2.144-i*i*.033
  ironwork.b.box(ink,i*.186,h/2,0,.073,h,.089)
  tip(ironwork.b,bronze,i*.186,.071,0,.084,.26)
 }
 for(const y of [.244,.935,1.452])ironwork.b.box(brass,0,y,0,1.68,.086,.12)
 for(const s of sides){
  ironwork.b.box(ink,0,.948,s*.084,.657,.657,.079,0,0,PI/4)
  ironwork.g.box(0xfc8e48,0,.948,s*.129,.38,.38,.067,0,0,PI/4)
  ironwork.b.box(ink,0,.947,s*.17,.237,.237,.05,0,0,PI/4)
 }
 ironwork.finish();sculpt.finish()
 bars.traverse(o=>{o.castShadow=false})
 let old=null,began=-1
 m.world.ticks.push((time,town)=>{
  const open=town.depths.chambers.find(c=>c.id===id)?.unlocked
  if(open&&old===false)began=time
  old=open
  const f=open?(began<0?1:smooth(0,1.76,time-began)):0
  bars.visible=f<1;bars.position.y=-2.3*f
 })
 m.world.doors.set(id,bars)
}
function edgePoint(X,Y,Z,a,x,y,z){
 return vec(X+x*cos(a)+z*sin(a),Y+y,Z-x*sin(a)+z*cos(a))
}
export function passage(world,{a:from,b:to,kind,length:L}){
 const [x,y,z,r]=world.plan.points[from],[X,Y,Z,R]=world.plan.points[to]
 const a=atan2(X-x,Z-z),start=r*.844,end=L-R*.844,len=end-start
 const root=new T.Group();world.scene.add(root)
 const m=new Mason(world,root,from+'-'+to),b=m.b,g=m.g
 const timber=kind==='trestle'||kind==='catwalk',tunnel=kind==='tunnel',aqueduct=kind==='aqueduct'
 const count=max(4,ceil(len/.366),ceil(abs(Y-y)/.19))
 const grade=t=>(Y-y)*smooth(.088,.912,t)-(kind==='catwalk'?.405:0)*sin(t*PI)
 const width=timber?.77:.825
 const markers=[],passagePoints=[]
 m.at(x,y,z,a,()=>{
  for(let j=0;j<count;j++){
   const t=(j+.5)/count,z=start+len*t,h=grade(t),w=len/count
   if(timber){
    b.box(m.tone(j%3?wood:oak),0,h-.051,z,width*2+.11+m.r()*.125,.155,w-.013)
    for(const s of sides){
     b.box(iron,s*.649,h+.036,z,.071,.031,.065)
     b.box(wood,s*.591,h-.23,z,.191,.247,w+.027)
    }
   }else{
    b.box(iron,0,h-.344,z,width*2+.19,.579,w+.016)
    for(const s of sides){
     b.box(m.tone(ash),s*width*.49,h-.029,z,width-.009,.128,w-.008)
     b.box(m.tone(stone),s*(width+.029),h+.014,z,.183,.281,w-.007)
     b.box(brass,s*(width-.156),h+.034,z,.039,.017,w)
     if(aqueduct){
      b.box(lapis,s*1.057,h-.057,z,.341,.249,w)
      g.box(0x39c6c3,s*1.052,h+.073,z,.223,.02,w-.013)
      b.box(pale,s*1.231,h+.022,z,.124,.196,w)
     }
    }
   }
   if(j%3===1)markers.push([0,h+.043,z])
  }
  if(tunnel){
   // Cross-section cut out of the near wall exposes the buried stair.
   // At each end a full vaulted collar still carries the weight of the roof.
   const back=sin(a)>=0?1:-1
   const bands=max(4,ceil(len/1.08)),depth=len/bands
   for(let i=0;i<=bands;i++){
    const t=i/bands,p=start+len*t,h=grade(t)
    const portal=i===0||i===bands
    const door=portal&&sealed.has(i===0?from:to)
    for(const s of sides){
     const tall=s===back||portal,w=.39+m.r()*.316
     const height=tall?1.45+m.r()*.647:.262+m.r()*.317
     const dx=s*(1.016+w*.76),tint=m.tone(tall?0x354654:0x425168)
     b.pole(tint,dx,h-.74,p,w,1.93,depth*.94,m.r()*.61)
     b.rock(tint,dx,h+height*.377,p,w,height*.676,depth*.745)
     b.rock(m.tone(0x4a596a),dx,h+height*.869,p,w*.878,height*.29,depth*.65)
     if(i%3===1)m.crystals(s*(tall?.965:1.416),h+height*.623,p,3,.529+m.r()*.49,0x9887f5)
     if(portal&&!door)m.pillar(s*1.058,h,p,1.67,.183)
    }
    if(!portal&&i%3===1)m.lamp(back*.783,h,p,.694,true)
    if(portal&&!door){
     m.arch(0,h+1.539,p,2.075,.889,.244,.427)
     // Cut strata over the two keystones beneath an apron of moss.
     if(len>5){
      const offset=p+(i===0?.65:-.65)
      m.arch(0,h+1.536,offset,2.368,.918,.434,1.213,iron)
      for(let k=-2;k<=2;k++){
       const Y=h+2.836-k*k*.131
       b.rock(m.tone(0x495965),k*.591,Y,offset,.706,.45+m.r()*.196,.728)
       if(k===back)m.moss(k*.591,Y+.408,offset,.401)
      }
     }
    }
   }
  }else{
   const supports=max(2,Math.round(len/2.39))
   for(const s of sides){
    for(let j=0;j<=supports;j++){
     const v=j/supports,p=start+len*v,h=grade(v),d=h+y-abyss
     b.box(timber?wood:ash,s*width,h+.336,p,.154,.67,.163)
     b.box(brass,s*width,h+.697,p,.197,.067,.205)
     if(j===1&&s===1&&len>3)m.lamp(s*width,h+.716,p,.545)
     if(j>0&&j<supports&&kind!=='catwalk'){
      if(timber){
       b.box(wood,s*.657,h-d*.5,p,.216,d,.211)
       for(const side of sides)shaft(b,oak,[s*.658,h-1.893,p],[s*.645,h-.408,p+side*min(1.37,len*.266)],.087)
      }else{
       b.pole(m.tone(0x51576a),s*.58,h-d*.5,p,.344,d,.431)
       b.box(m.tone(pale),s*.58,h-.651,p,.672,.199,.63)
      }
     }
    }
    const cord=t=>[s*width,grade(t)+.63-(timber?.28:.161)*abs(sin(t*PI*supports)),start+len*t]
    for(let j=0;j<24;j++)shaft(b,timber?rope:bronze,cord(j/24),cord((j+1)/24),timber?.032:.043)
    if(!timber&&len>3.8)for(let j=0;j<16;j++){
     const point=t=>[s*.611,grade(t)-.745-2.096*(1-abs(sin(t*PI*2)))**2,start+len*t]
     shaft(b,ash,point(j/16),point((j+1)/16),.237,.243)
    }
   }
  }
  const run=kind==='catwalk'?48:32
  for(let i=0;i<=run;i++){
   const t=i/run
   passagePoints.push(edgePoint(x,y,z,a,0,grade(t)+.072,start+t*len))
  }
 })
 function surveyMarks(){
  // Route studs turn gold once a company has brought its survey back.
  const lamp=new T.Group();lamp.position.set(x,y,z);lamp.rotation.y=a
  const guide=new Mason(world,lamp,'survey lights')
  for(const [u,v,w] of markers)guide.g.box(0xffcc66,u,v,w,.105,.018,.105,PI/4)
  guide.finish();world.scene.add(lamp)
  world.ticks.push((time,town)=>{
   lamp.visible=[from,to].every(k=>world.plan.junctions[k]?town.depths.trails?.[k]?.visits:town.depths.chambers.find(c=>c.id===k)?.explored)
  })
 }
 surveyMarks()
 for(const [id,p,h,angle] of [[from,start,y,a],[to,end,Y,a+PI]]){
  if(sealed.has(id))sealDoor(m,id,x+p*sin(a),h+.024,z+p*cos(a),angle)
 }
 m.finish()
 return passagePoints
}

// Each landing has its own function. The small travelling lamps belong to
// the surveyors. Heavy equipment and a canvas roof arrive on the fourth visit.
export function junction(world,id){
 const info=world.plan.stations[id],[x,y,z,r]=world.plan.points[id]
 const root=new T.Group();root.position.set(x,y,z);root.name=info.name
 root.userData={key:'junction:'+id,kind:'junction',id}
 world.scene.add(root);world.junctions.set(id,root)
 const m=new Mason(world,root,id+' landing'),{b}=m,d=y-abyss
 const tones=[0x655a56,0x4c584d,0x4a5866,0x665166,0x91705b,0x69574b,0x48586c,0x3d5863]
 const accent=tones[info.style]
 b.cyl(iron,0,-.5*d,0,r*.81,d,r*.95)
 for(const y of [-.85,-d*.67]){
  b.cyl(ink,0,y,0,r*.976,.217,r*.938)
  b.cyl(bronze,0,y+.106,0,r*.985,.065,r*.976)
 }
 b.cyl(ash,0,-.177,0,r,.338,r*.974)
 b.cyl(bronze,0,-.24,0,r*1.028,.093,r*1.027)
 for(let i=-3;i<=3;i++){
  const v=Math.max(.52*r,Math.sqrt(r*r-(i*.25*r)**2)*.919)
  for(const s of sides)b.box(m.tone(i%2?accent:ash),s*v*.5,-.051,i*.244*r,v-.009,.144,.244*r-.008)
 }
 // A compass buried in the landing has an inlaid ray for each real exit.
 const exits=world.exits[id]
 disk(b,ink,0,.022,0,.658,.026)
 hoop(b,brass,0,.044,0,.609,.035,16,true)
 hoop(b,brass,0,.044,0,.365,.014,16,true)
 b.box(gold,0,.05,0,.183,.024,.183,PI/4)
 for(const a of exits)m.at(0,0,0,a,()=>{
  b.box(bronze,0,.029,r*.526,.222,.021,r*.772)
  b.box(gold,0,.041,r*.532,.048,.014,r*.697)
  for(const s of sides)b.box(brass,s*.087,.049,r*.695,.072,.028,.293,-s*.69)
 })
 let angle=0,best=2
 for(let j=0;j<48;j++){
  const a=TAU*j/48,clear=max(...exits.map(e=>cos(e-a)))
  if(clear<best){best=clear;angle=a}
  if(clear>.789||j%2)continue
  const w=r*(.29+m.r()*.316)
  m.at(r*sin(a),0,r*cos(a),a,()=>{
   b.box(m.tone(accent),0,-.071,.028,.284*r,.343,.297)
   b.box(m.tone(pale),0,.129,.024,.282*r,.096,.344)
   if(j%6===0){
    b.pole(m.tone(0x455261),0,-d*.518,-.246,w,d*.945,w*.701)
    facet(b,m.tone(0x515d6c),0,-.47,-.095,w*.763,.451,w*.635)
    b.box(bronze,0,.259,.042,.297,.238,.271)
    b.cyl(brass,0,.431,.042,.216,.108,.213)
   }else if(m.r()<.63)m.ivy(0,.134,.213,.35,.803+m.r()*1.32)
  })
 }
 const ledge=r*1.052
 m.at(ledge*sin(angle),0,ledge*cos(angle),angle,()=>{
  b.cyl(iron,0,-d/2,0,1.033,d,.902)
  b.cyl(accent,0,-.132,0,1.123,.262,1.123)
  b.cyl(bronze,0,-.223,0,1.141,.084,1.14)
  for(let j=-3;j<=3;j++)m.at(.998*sin(j*.47),0,.998*cos(j*.47),j*.47,()=>{
   const h=.123+.25*m.r()
   b.box(m.tone(ash),0,h*.5,0,.454,h,.232)
   b.box(m.tone(pale),0,h+.038,0,.477,.075,.259)
   if(j%3===1)m.ivy(.115,h+.044,.145,.193,.751)
  })
  if(info.style%2===1)m.crystals(-.548,.269,.857,4,.952+m.r()*.455,0x58b5c3)
  else m.moss(.45,.308,.855,.391)
  for(let j=0;j<10;j++)facet(b,m.tone(ash),m.r()*1.5-.75,.05,.206+m.r()*.595,.16,.147,.094)
 })
 m.finish()
 const camp=new T.Group(),settled=new T.Group()
 for(const node of [camp,settled]){
  node.position.set(ledge*sin(angle),.029,ledge*cos(angle));node.rotation.y=angle
  root.add(node)
 }
 const baseGlows=world.glows.length
 const lantern=new Mason(world,camp,id+' beacon')
 lantern.lamp(-.822,.025,-.308,.763)
 lantern.b.box(wood,.731,.21,-.238,.491,.411,.495)
 for(const i of [-1,1])lantern.b.box(brass,.731+i*.146,.21,-.238,.047,.424,.507)
 lantern.finish()
 // Glow positions for a restored station are local to its own miniature.
 // Draw the lit geometry rather than leaving a sprite above an empty pier.
 const workshop=new Mason(world,settled,id+' workbench')
 const woodwork=workshop.b,glow=workshop.g
 const fabric=[0xad4431,0x21808a,0x852e5c,0x38735d,0xbc7736,0x4e5ca3,0x3b6171,0x966ca9][info.style]
 if(info.style%3===0){
  for(const s of sides){
   woodwork.cyl(wood,s*.559,.834,.316,.072,1.765,.075)
   woodwork.box(fabric,s*.439,1.908,.133,1.041,.108,1.44,0,0,-s*.502)
   woodwork.box(brass,s*.869,1.664,.133,.091,.088,1.451)
   for(let k=-3;k<=3;k++)woodwork.box(fabric,s*.847,1.52,.129+k*.2,.066,.235,.188)
  }
  woodwork.box(wood,0,.605,.159,1.29,.104,.779)
  for(const a of sides)woodwork.box(wood,a*.416,.307,.159,.16,.614,.517)
  if(info.style===3)workshop.crystals(0,.657,.116,5,.86,0xae79ff)
  else{
   woodwork.box(0xe5c58c,0,.666,.128,.732,.043,.489)
   for(const s of sides)woodwork.cyl(pale,s*.34,.711,.128,.064,.52,.064,0,PI/2)
   glow.dot(warm,.282,.993,.28,.094,.184,.081)
  }
 }else if(info.style%3===1){
  for(const s of sides){
   woodwork.box(wood,s*.463,1.106,.248,.161,2.271,.16)
   shaft(woodwork,oak,[s*.462,.05,-.459],[s*.462,1.828,.269],.088)
  }
  woodwork.box(brass,0,2.301,.212,1.597,.236,.241)
  hoop(woodwork,bronze,0,1.665,.156,.566,.092,20)
  hoop(glow,0xffbf59,0,1.665,.145,.456,.021,20)
  for(let i=0;i<8;i++){
   const a=i*TAU/8
   shaft(woodwork,oak,[0,1.665,.155],[cos(a)*.567,1.665+sin(a)*.567,.157],.042)
  }
  woodwork.cyl(wood,0,.441,.117,.401,.861,.426)
  for(const h of [.177,.71])disk(woodwork,brass,0,h,.117,.43,.055)
 }else{
  workshop.pillar(-.607,.021,.22,1.581,.145)
  workshop.pillar(.607,.021,.22,1.581,.145)
  workshop.arch(0,1.449,.22,1.201,.91,.162,.26)
  workshop.crystals(0,0,.169,5,1.489,0x82dbf7)
 }
 workshop.finish()
 world.glows.length=baseGlows
 world.ticks.push((time,town)=>{
  const seen=town.depths.trails?.[id]?.visits||0
  camp.visible=seen>0;settled.visible=seen>=4
 })
}
// The entrance stair stops at a timber quay. A short ladder connects its
// fixed deck to a ferry that floats at lake level whatever the site elevation.
export function ferry(m){
 const {b,world}=m,[,y]=world.sites.gate
 const h=-2.647,depth=y+h-abyss
 const z=7.73
 for(let i=-2;i<=2;i++){
  b.box(m.tone(wood),0,h-.085,z+i*.237,3.133,.171,.228)
  for(const s of sides)b.box(iron,s*1.093,h+.009,z+i*.237,.069,.024,.072)
 }
 for(const s of sides){
  b.box(wood,s*1.126,h-.21,z,.178,.271,1.38)
  shaft(b,wood,[s*1.069,-.613,3.29],[s*1.104,h-.394,z-.281],.17)
  for(const v of [-1,1]){
   const X=s*1.336,Z=z+v*.459
   b.cyl(m.tone(wood),X,h-depth*.5,Z,.143,depth+.739,.143)
   b.cyl(oak,X,h+.362,Z,.158,.048,.158)
   for(const H of [.215,.268])b.cyl(rope,X,h+H,Z,.165,.043,.165)
  }
  shaft(b,oak,[s*1.335,h-depth*.85,z-.43],[s*1.32,h-.153,z+.429],.103)
  b.cyl(wood,s*1.088,h-depth*.5+.299,5.566,.157,depth+.93,.157)
 }
 for(const x of [-1.783,-1.478])b.cyl(bronze,x,h-depth*.5,z,.043,depth+.27,.043)
 for(let i=.06;i<depth;i+=.266)b.box(oak,-1.631,h-i,z,.479,.062,.117)
 m.lamp(1.087,h,z,.475)
 const water=abyss-y
 shaft(b,rope,[-1.34,h+.247,z+.454],[-2.217,water+.35,z+.854],.024)
 const boat=m.mobile(-2.261,water,z-.195,(b,g)=>{
  for(let j=-4;j<=4;j++){
   const w=.594-.023*j*j,Y=.127+.006*j*j
   b.box(wood,0,Y-.076,j*.286,w*2,.156,.297)
   for(const s of sides){
    b.box(wood,s*w,Y+.086,j*.286,.097,.324,.322,-s*j*.131,0,-s*.204)
    b.box(oak,s*(w+.034),Y+.251,j*.286,.13,.044,.33,-s*j*.131)
   }
   if(j%4===0)b.box(oak,0,Y+.146,j*.286,w*1.98,.085,.22)
  }
  for(const s of sides)b.box(oak,0,.389,s*1.306,.413,.287,.086)
  b.box(wood,0,.299,-.57,.512,.35,.43)
  for(const d of [-.166,.166])b.box(bronze,d,.3,-.569,.047,.36,.443)
  g.dot(warm,-.339,.52,.025,.071,.12,.075)
 },(o,t)=>{
  o.position.y=water+.039*sin(1.711*t)
  o.rotation.set(.026*cos(t),.113,.046*sin(1.277*t))
 })
 boat.name='Ferry to the Sunless Sea'
 boat.userData={kind:'boarding',key:'dive'}
}
