import {Batch,PI,tint,TAU} from './geometry.js'

const {sin,cos,max}=Math
const elm=0x784525,oak=0x492f25,honey=0xb87340,ash=0xc49569,rope=0xd2a76d
const brass=0xe7ac42,gold=0xffd875,verdigris=0x328781,slate=0x21373f,bronze=0x956332,iron=0x342f34
const enamel=[0x99293e,0x3d8389,0x313968,0x95602e,0x7a3874,0x2a6851]
const sides=[-1,1],pick=(rand,choices)=>choices[Math.floor(rand()*choices.length)]
function part(root,piece,x,y,z){
  const m=piece.mesh()
  root.add(m);m.position.set(x,y,z)
  return m
}
function hoop(b,c,x,y,z,r,gap=.022,n=12,front=false){
  for(let i=0;i<n;i++){
    const a=i*TAU/n,d=(i+1)*TAU/n
    if(front)b.beam(c,x+r*sin(a),y+r*cos(a),z,x+r*sin(d),y+r*cos(d),z,gap)
    else b.beam(c,x+r*sin(a),y,z+r*cos(a),x+r*sin(d),y,z+r*cos(d),gap)
  }
}
function cut(b,c,x,y,z,bottom,top,h,n=12){
  const r=(bottom+top)*.5
  for(let i=0;i<n;i++){
    const a=i*TAU/n
    b.box(tint(c,i%2?1:.87),x+r*sin(a),y,z+r*cos(a),max(top,bottom)*TAU/n,.028,Math.hypot(h,bottom-top),a,Math.atan2(h,bottom-top))
  }
}
// A timber derrick with a striped counterweight, rope tackle and sled. The
// free line and roof load move together as the carpenter turns the wheel.
function hoist({root,b,jobs,site}){
  const axle=-.81,depth=.58,mast=1.84
  b.box(honey,axle,.94,depth,.137,1.912,.135)
  b.box(elm,axle+.862,mast,depth,2.48,.122,.118)
  for(let i=0;i<2;i++)b.box(ash,axle+.862,mast+.086,depth+(i-.5)*.11,2.46,.064,.05)
  for(const y of [.2,.68,1.23,1.735,1.88])b.box(iron,axle,y,depth,.164,.058,.165)
  b.box(brass,axle,1.966,depth,.174,.062,.171)
  b.beam(oak,axle,.82,depth,axle+1.27,mast,depth,.068)
  for(const d of sides){
    b.beam(rope,axle,1.91,depth+d*.045,-1.06,.039,depth+d*.361,.019)
    b.beam(rope,axle,1.452,depth+d*.058,.12,mast-.1,depth+d*.045,.014)
  }
  b.beam(rope,-1.006,1.84,depth,-1.006,1.394,depth,.029)
  for(let i=0;i<4;i++)b.box(i===1?brass:slate,-1.006,1.344-i*.091,depth,.235,.079,.273)
  for(const x of [axle,1.137]){
    b.cyl(iron,x,mast,depth,.113,.174,.113,0,PI/2)
    b.cyl(brass,x,mast,depth,.057,.209,.057,0,PI/2)
  }
  const wheel=new Batch()
  hoop(wheel,oak,0,0,0,.254,.046,16,true)
  hoop(wheel,brass,0,0,.019,.237,.019,16,true)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    wheel.beam(honey,0,0,0,.319*sin(a),.319*cos(a),0,.027)
    wheel.dot(bronze,.253*sin(a),.253*cos(a),.034,.039)
  }
  wheel.cyl(iron,0,0,0,.069,.256,.069,0,PI/2)
  wheel.cyl(brass,0,0,.113,.049,.071,.049,0,PI/2)
  const crank=part(root,wheel,axle,.82,depth+.159)
  b.beam(rope,axle+.08,.804,depth+.044,axle+.08,mast,depth+.044,.013)
  const line=new Batch(),load=new Batch()
  for(const side of sides){
    line.beam(rope,.028*side,0,0,.028*side,-1,0,.012)
    load.beam(rope,0,0,0,side*.298,-.27,0,.017)
    load.beam(iron,side*.338,-.25,-.134,side*.338,-.25,.134,.031)
  }
  load.cyl(brass,0,0,0,.061,.089,.061,0,PI/2)
  for(let i=0;i<4;i++){
    load.box(i%2?honey:ash,0,-.282-i*.061,.015*(i%2),.879-i*.049,.055,.231)
  }
  for(const x of [-.283,.283])load.box(iron,x,-.374,0,.041,.265,.272)
  const cable=part(root,line,1.137,mast,depth),sled=part(root,load,1.137,.91,depth)
  const init=site.id.length*1.38
  jobs.push((time,row,night)=>{
    const work=row.hold!=='Sheltering from the storm'&&night<.57
    const a=work?time*1.31+init:0
    const draw=.747-.381*cos(a)
    cable.scale.y=draw;sled.position.y=mast-draw
    sled.rotation.y=sin(a)*.177
    crank.rotation.z=draw*6.81
  })
}
// A small roofing crew in work clothes. Their hammer pivots at the shoulder.
function roofer({root,jobs},x,y,z,dye,angle){
  const worker=new Batch()
  for(const s of sides){
    worker.box(iron,.057*s,.035,.021,.081,.074,.138)
    worker.beam(0x4d4037,.057*s,.04,0,.046*s,.235,.021,.055)
    worker.rock(0x4d3a2b,.056*s,.12,.03,.058,.073,.063)
  }
  worker.pole(dye,0,.287,.011,.153,.247,.114)
  worker.cyl(0x37201b,0,.216,.011,.152,.038,.118)
  worker.box(0xe1b75f,0,.213,.135,.057,.033,.026)
  worker.box(0x755537,0,.294,.121,.139,.135,.047)
  worker.puff(0xe29f6f,0,.467,.061,.093,.109,.094)
  worker.rock(0x532f21,0,.43,.116,.083,.065,.052)
  worker.puff(0xebaf74,0,.46,.15,.029)
  for(const s of sides)worker.dot(iron,.038*s,.475,.15,.016)
  worker.cyl(0xc58340,0,.542,.049,.164,.022,.153)
  worker.pole(0xe4a458,0,.584,.046,.112,.077,.099)
  worker.cyl(elm,0,.565,.046,.119,.021,.111)
  worker.beam(dye,-.112,.36,.03,-.17,.293,.14,.055)
  worker.beam(0xf6d1a2,-.17,.293,.14,-.132,.341,.2,.042)
  const body=part(root,worker,x,y,z)
  body.rotation.y=angle
  const arm=new Batch()
  arm.beam(dye,0,0,0,.06,-.068,.093,.064)
  arm.beam(0xf8d5a9,.06,-.068,.093,.018,.008,.218,.04)
  arm.puff(0xd79569,.018,.008,.216,.049)
  arm.beam(ash,.018,-.043,.178,.018,.159,.3,.026)
  arm.box(iron,.018,.16,.295,.073,.06,.164,0,.94)
  arm.box(0xb7a990,.018,.146,.315,.079,.072,.069,0,.94)
  const mallet=part(body,arm,.112,.375,.074)
  jobs.push((t,row,night)=>{
    body.visible=night<.57&&row.hold!=='Sheltering from the storm'
    const a=Math.sin(t*6.3)
    mallet.rotation.x=.32+a*.745
    body.rotation.x=.026+.029*a
  })
}
export function raiseFrame(k){
  const {b,random:r,site}=k
  // Cross bracing ties the temporary roof saddle directly into both slopes.
  for(const s of sides){
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.681,z=.759*s
      b.box(elm,x,-.467,z,.101,1.527,.111)
      for(const dy of [-.07,.147,.254])b.box(dy<0?iron:rope,x,dy,z,.117,.045,.122)
      if(i<3)b.beam(honey,x,-.72,z,x+.681,.1,z,.054)
    }
    b.box(oak,0,-.09,s*.753,2.417,.122,.14)
    for(let i=0;i<4;i++)b.box(tint(ash,.76+.31*r()),0,.021,s*(.329+i*.169),2.49-r()*.197,.088,.16,0,0,(r()-.5)*.009)
    for(let j=0;j<5;j++){
      const z=(j-2)*.221
      b.beam(elm,s*.693,-.48,z,0,.349,z,.064)
      b.beam(oak,s*.632,-.308,z,-s*.632,-.308,z,.051)
    }
  }
  if(site.stage===1){
    b.box(honey,0,.365,0,.13,.13,1.292)
    hoist(k)
  }else{
    // Take down the hoist and raise a pair of unfinished gables over the
    // breach. Spare tiles are stacked ready for the last course.
    for(const side of sides)for(let i=0;i<6;i++){
      for(let j=-3;j<=3;j++){
        if(side===1&&i>2&&j>0)continue
        const verdant=pick(r,[0x286466,0x4e9794,0x46898f,0x2c757a])
        b.box(verdant,side*(.075+i*.128),.755-i*.114,j*.166,.242,.066,.161,0,0,-side*.681)
      }
    }
    for(const side of sides){
      for(const end of sides){
        b.beam(brass,0,.883,.573*end,.843*side,.115,.573*end,.036)
        b.beam(honey,0,.782,.554*end,.799*side,.082,.554*end,.056)
      }
      for(let j=1;j<=3;j++)b.beam(ash,.074*side,.718,j*.166,.777*side,.099,j*.166,.026)
      b.beam(oak,.371*side,.085,.565,0,.57,.565,.042)
      b.beam(oak,.717*side,.085,.565,0,.085,.565,.038)
    }
    b.box(bronze,0,.829,0,.124,.076,1.279)
    b.box(brass,0,.864,0,.079,.057,1.288)
    b.box(oak,0,.449,.567,.096,.763,.081)
    for(const s of sides){
      b.dot(brass,0,.906,s*.603,.097,.149,.095)
      b.cyl(bronze,0,1.082,s*.603,.023,.367,.023)
      b.dot(gold,0,1.237,s*.603,.052,.085,.052)
      for(let i=0;i<6;i++){
        const x=s*(.063+i*.08)
        b.box(i===0||i===5?gold:0xa22f36,x,1.109+.021*sin(i*.838),s*.603+.035*sin(i*1.172),.088,.181-.013*i,.027)
      }
      for(let i=0;i<5;i++)b.box(i%2?0x386661:0x2e5759,.84*s,.087+.038*i,.676,.266,.03,.238)
    }
    b.dot(brass,0,.419,.615,.078,.081,.043)
  }
  for(let i=0;i<6;i++)b.box(i%2?honey:ash,.22,.097+.057*i,.722,.698,.051,.217)
  for(let j=0;j<2;j++)b.pole(honey,-.607+j*.323,-.674,.94,.043,1.928,.043)
  for(let i=0;i<9;i++)b.box(ash,-.447,.111-.193*i,.982,.396,.043,.059)
  roofer(k,-.275,.065,.701,pick(r,enamel),PI*.5)
}
function markRing(k,r,y){
  const {b,site}=k
  const n=Math.min(site.finished,12)
  for(let i=0;i<n;i++){
    const a=(i-(n-1)/2)*TAU/12
    b.dot(gold,sin(a)*r,y,cos(a)*r,.043,.058,.049)
  }
}
function openTower(k,r,h,c){
  const {b,g,site}=k
  for(let j=0;j<8;j++){
    const a=j*PI/4,x=r*sin(a),z=r*cos(a)
    const bright=site.mark==='lantern'
    b.cyl(bronze,x,h*.5+.192,z,.036,h,.036)
    for(const y of [.207,.212+h])b.cyl(gold,x,y,z,.058,.061,.058)
    if(bright){
      const u=a+PI/8
      for(let d=0;d<3;d++)g.box([0x378bc9,0x87e2d8,0x4eabe9][(d+j)%3],sin(u)*r*.921,.207+h*(d+.5)/3,cos(u)*r*.921,r*.65,h*.296,.018,u)
      b.box(gold,sin(u)*r*.937,.217+h*.5,cos(u)*r*.937,.076,.076,.027,u,0,PI/4)
    }
  }
  const y=h+.257
  b.cyl(c,0,y,0,r+.149,.089,r+.149)
  hoop(b,gold,0,y+.044,0,r+.142)
  cut(b,c,0,y+.155,0,r+.142,r*.759,.199)
  cut(b,verdigris,0,y+.39,0,r*.751,.047,.315)
  for(let j=0;j<8;j++){
    const a=j*PI/4
    b.beam(brass,(r+.142)*sin(a),y+.054,(r+.142)*cos(a),r*.759*sin(a),y+.256,r*.759*cos(a),.018)
    b.beam(brass,r*.759*sin(a),y+.256,r*.759*cos(a),0,y+.609,0,.014)
  }
  b.cyl(brass,0,y+.61,0,.026,.266,.026)
  b.dot(gold,0,y+.756,0,.061,.145,.067)
}
function cupola(k,tone){
  const {b,g}=k
  for(let i=0;i<8;i++){
    const a=(i+.5)*PI/4
    b.box(tone,.284*sin(a),.476,.284*cos(a),.248,.554,.094,a)
    const x=.335*sin(a),z=.335*cos(a)
    g.box(0xffbb58,x,.467,z,.117,.231,.019,a)
    g.rock(0xf5c565,x,.58,z,.059,.074,.059)
    b.box(brass,x,.351,z,.154,.044,.045,a)
    b.cyl(brass,.352*sin(a+PI/8),.472,.352*cos(a+PI/8),.023,.55,.023)
  }
  b.cyl(gold,0,.762,0,.443,.067,.443)
  b.puff(brass,0,.946,0,.351,.448,.351)
  for(let j=0;j<12;j++){
    const a=j*PI/6
    b.puff(j%3?0xeebf51:0xf6d05b,.245*sin(a),1.01,.245*cos(a),.118,.308,.118)
    b.beam(bronze,.434*sin(a),.763,.434*cos(a),.313*sin(a),.887,.313*cos(a),.028)
  }
  b.cyl(bronze,0,1.414,0,.027,.258,.027)
  b.dot(gold,0,1.536,0,.089,.146,.089)
}
function rooftopGarden(k){
  const {b,random:r}=k
  b.cyl(bronze,0,.221,0,.432,.133,.432)
  b.cyl(oak,0,.291,0,.393,.033,.393)
  for(const s of sides){
    hoop(b,brass,0,.654,s*.148,.394,.026,16,true)
    b.beam(verdigris,.312*s,.244,-.19,.379*s,.642,-.16,.028)
    b.beam(verdigris,.312*s,.244,.19,.379*s,.642,.16,.031)
  }
  const bloom=pick(r,[0xff407e,0xff9070,0xefefdf,0xb394e5])
  for(let j=0;j<22;j++){
    const a=TAU*j/22,dx=sin(a),dz=cos(a)
    for(let i=0;i<5;i++){
      const dist=.418+i*.052, y=.351-.113*i
      b.rock(pick(r,[0x3b7131,0x5b8633,0x5e994f]),dx*dist,y,dz*dist,.087,.106,.139,a,i*.21)
      if(r()<.51)b.puff(bloom,dx*(dist+.043),y+.085,dz*(dist+.043),.061)
    }
  }
  for(let i=0;i<43;i++){
    const a=TAU*r(),x=.388*sin(a),y=.653+.388*cos(a),z=r()*.32-.13
    b.rock(0x3f7f4d,x,y,z,.092)
    if(r()<.73)b.puff(bloom,x+.047,y+.024,z+.051,.067)
  }
  b.beam(brass,0,1.061,0,0,1.173,0,.024)
  b.dot(gold,0,1.203,0,.081,.133,.081)
}
function weathervane(k){
  const {b,jobs,root,site}=k
  b.cyl(bronze,0,.296,0,.26,.146,.26)
  cut(b,verdigris,0,.493,0,.334,.054,.336)
  b.cyl(brass,0,.895,0,.039,.88,.039)
  for(const y of [.646,.787,.973,1.096])b.puff(gold,0,y,0,.072)
  for(const s of sides){
    b.beam(gold,-s*.26,.889,s*.26,s*.26,.889,-s*.26,.019)
    b.beam(gold,-s*.26,.889,-s*.26,s*.26,.889,s*.26,.019)
  }
  const vane=new Batch()
  vane.beam(gold,-.416,0,0,.418,0,0,.023)
  vane.dot(gold,.445,0,0,.161,.093,.056)
  for(let i=-1;i<=1;i++)vane.box(brass,-.414+i*.052,0,0,.069,.154,.034,0,0,-.42)
  if(site.mark==='rooster'){
    vane.puff(gold,.023,.261,0,.221,.172,.089)
    vane.puff(brass,-.017,.266,.055,.151,.117,.067)
    vane.puff(gold,.186,.424,0,.104,.162,.086)
    vane.dot(brass,.306,.45,0,.094,.046,.039)
    for(const s of sides)vane.dot(iron,.227,.459,s*.071,.018)
    for(let i=0;i<3;i++)vane.dot(0xe85823,.108+i*.047,.571,0,.059,.079,.055)
    for(let i=0;i<6;i++)vane.rock(i%2?bronze:gold,-.216-i*.028,.391-i*.026,0,.074,.239,.055,0,0,.41+i*.18)
    for(const s of sides)vane.beam(brass,.059*s,0,0,.056*s,.198,0,.026)
  }else{
    for(let i=0;i<9;i++){
      const a=PI*i/8,x=.346*cos(a),y=.042+.4*sin(a)
      vane.beam(i%2?brass:verdigris,x,0,0,x,y,0,.024)
      if(i>0)vane.beam(gold,x,y,0,.346*cos(a-PI/8),.042+.4*sin(a-PI/8),0,.039)
      vane.puff(gold,x,y,0,.045)
    }
  }
  const rotor=part(root,vane,0,1.217,0)
  jobs.push(time=>{rotor.rotation.y=.63*sin(time*.933)+.32*sin(time*1.42)})
}
function watchBell(k){
  const bell=new Batch()
  bell.puff(gold,0,-.216,0,.16,.163,.162)
  bell.cyl(brass,0,-.145,0,.052,.203,.052)
  bell.pole(brass,0,-.349,0,.224,.199,.222)
  bell.cyl(gold,0,-.434,0,.248,.047,.248)
  bell.beam(bronze,0,-.419,0,0,-.52,0,.027)
  bell.puff(brass,0,-.537,0,.063)
  const m=part(k.root,bell,0,.848,0)
  k.jobs.push(t=>{m.rotation.z=.476*sin(2.89*t)*(.31+.57*Math.pow(cos(.57*t),4))})
}
export function finishRoof(k){
  const {b,site,random:r}=k
  const c=pick(r,enamel)
  // Flashing runs down onto the old slate. Iron bands and vertical
  // straps continue down both pitches instead of ending at the ridge.
  b.cyl(0x5c3428,0,-.307,0,.339,.871,.339)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    b.box(0x674435,.329*sin(a),-.334,.329*cos(a),.05,.754,.054,a)
    const u=a+PI/8
    b.box(0x835436,.314*sin(u),-.327,.314*cos(u),.205,.782,.036,u)
    for(const y of [-.179,-.416])b.dot(brass,.362*sin(a),y,.362*cos(a),.024)
  }
  for(const y of [-.179,-.416,-.66])hoop(b,bronze,0,y,0,.348,.023,8)
  cut(b,0x255254,0,-.213,0,.558,.367,.265)
  for(let j=0;j<12;j++){
    const a=j*PI/6
    b.beam(0x91c8b1,.555*sin(a),-.344,.555*cos(a),.366*sin(a),-.081,.366*cos(a),.015)
  }
  hoop(b,brass,0,-.344,0,.559,.014)
  b.cyl(verdigris,0,-.061,0,.395,.135,.395)
  b.cyl(bronze,0,.049,0,.423,.116,.423)
  b.cyl(c,0,.116,0,.402,.118,.402)
  for(const y of [.044,.183])hoop(b,gold,0,y,0,.415)
  markRing(k,.422,.113)
  if(site.mark==='arbor')rooftopGarden(k)
  else if(site.mark==='shrine')cupola(k,c)
  else if(site.mark==='rooster'||site.mark==='vane')weathervane(k)
  else{
    openTower(k,.327,.664,c)
    if(site.mark==='bell')watchBell(k)
  }
}
