import * as T from 'three'
import {chamberWorks,relic} from './chamberWorks.js'
import {entry,treasuryDoor} from './chamberWalks.js'
import {chamberFloor as layFloor} from './chamberGround.js'
export {anchor,approach} from './chamberWalks.js'
import {sin,cos,abs,min,hypot,brass,gold,bronze,ink,pale,ash,stone,lapis,cyan,warm,shaft,hoop,disk,tip,facet} from './underStone.js'
import {TAU, PI, smooth} from './geometry.js'

const wine=0x812646,wood=0x764536,ebony=0x422936
const sides=[-1,1]
function banner(m,x,y,z,w,h,c){
  const {b}=m
  b.cyl(brass,x,y,z,.039,w+.25,.039,0,0,PI/2)
  for(const s of sides)b.dot(gold,x+s*(w*.5+.129),y,z,.088,.076,.076)
  for(let i=-4;i<=4;i++){
    const len=h*(1-.042*abs(i)),dz=.041*cos(i*1.3)
    b.box(abs(i)===4?brass:m.tone(c,.84,.18),x+i*w/9,y-len/2,z+dz,w/8.8,len,.045)
  }
  b.box(gold,x,y-.46*h,z+.078,w*.401,w*.401,.04,0,0,PI*.25)
  b.box(c,x,y-.46*h,z+.113,w*.282,w*.282,.032,0,0,PI*.25)
  b.dot(gold,x,y-.461*h,z+.142,w*.068,w*.144,.031)
}
function peak(m,x,y,z,h,r){
  const {b}=m
  b.cyl(ink,x,y+.07,z,r*1.14,.15,r*1.14)
  tip(b,lapis,x,y+h*.51,z,r,h)
  for(let i=0;i<4;i++){
    const k=1-i*.225
    b.cyl(i===0?brass:0x436c76,x,y+h*(1-k)+.055,z,r*k*1.03,.082,r*k*1.03)
  }
  b.cyl(brass,x,y+h,z,.04,.37,.04)
  b.dot(gold,x,y+h+.206,z,.094,.184,.094)
}
function tomb(m,x,z,s){
  const {b,g}=m
  m.at(x,0,z,s,()=>{
    b.box(ash,0,.143,0,1.11,.294,1.07)
    b.box(pale,0,.345,0,.95,.146,.95)
    b.cyl(ink,0,.557,0,.395,.31,.395)
    b.cyl(stone,0,.811,0,.366,.435,.366)
    b.box(pale,0,1.068,0,.85,.113,.85)
    // A weathered hood, heavy folded mantle, and a tiny inset votive flame.
    b.pole(ash,0,1.585,0,.405,1.04,.356)
    b.rock(stone,0,2.216,0,.318,.381,.302)
    b.rock(ink,0,2.215,.203,.212,.241,.163)
    for(const d of sides){
      b.beam(pale,d*.298,1.973,.005,d*.18,1.641,.386,.169)
      b.dot(brass,d*.083,2.258,.362,.034,.019,.015)
      b.beam(stone,d*.19,1.151,.26,d*.126,1.782,.21,.097)
    }
    b.cyl(brass,0,1.714,.411,.183,.076,.183)
    g.dot(0xffde94,0,1.847,.404,.108,.192,.108)
    m.light(0,1.903,.432,warm,1.94,2.4,.69)
  })
}
function gate(m){
  const {b,g}=m
  const cloth=m.pick([wine,0x873336,0x234f60,0x6d3465])
  m.dial(0,0,.407,1.49,gold,false)
  for(const s of sides){
    const x=s*1.74
    m.pillar(x,0,-1.142,2.99,.499)
    m.pillar(x+s*.71,0,-1.142,2.17,.305)
    peak(m,x,3.065,-1.142,1.65,.613)
    peak(m,x+s*.71,2.23,-1.142,.936,.383)
    banner(m,x+s*.279,2.671,-.572,.773,1.829,cloth)
    m.lamp(s*1.931,.08,.115,1.15)
    tomb(m,s*2.299,1.654,-s*.455)
    for(let j=0;j<3;j++)b.box(m.tone(ash),s*(2.277-j*.254),.051-j*.229,2.446+j*.404,.638,.481,.517)
    m.ivy(x,3.1,-.725,.87,m.r()+.63)
  }
  m.arch(0,2.83,-1.142,3.45,1.738,.506,.856,pale)
  m.arch(0,2.662,-1.142,2.97,1.53,.163,.764,ash)
  for(let j=0;j<7;j++){
    const y=2.78+.659*(1-(j-3)**2/14.4)
    b.cyl(brass,(j-3)*.347,y,-1.142,.021,.619,.021)
    g.dot(j===3?cyan:warm,(j-3)*.347,y-.299,-1.142,.06,.107,.06)
  }
  hoop(b,gold,0,4.573,-.631,.397,.047,20)
  g.dot(0xffdf93,0,4.594,-.628,.182,.338,.098)
  m.light(0,4.593,-.57,0xffdc8d,2.52,1.81,.993)
  for(let j=0;j<11;j++){
    const width=3.09-.072*j,y=-.143-j*.248,z=3.364+.361*j
    b.box(m.tone(ash),0,y-.287,z,width,.588,.412)
    b.box(m.tone(pale),0,y-.033,z,width+.054,.116,.415)
    for(const s of sides)b.box(ink,s*(width/2+.047),y+.043,z,.193,.348,.398)
    if(j===3||j===8)for(const s of sides)m.lamp(s*(width/2+.047),y+.179,z,.821)
  }
}
// A single bent sheet follows the floor drain and folds over the lip of the
// island. The same arc-length coordinate drives both ripples and white water.
function runnel(m,nodes){
  const path=new T.CatmullRomCurve3(nodes.map(p=>new T.Vector3(...p))),pos=[],coords=[],ix=[]
  const points=path.getSpacedPoints(80)
  let last=0
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[min(i+1,80)]
    const a=hypot(q.x-p.x,q.z-p.z)>.0003?Math.atan2(q.x-p.x,q.z-p.z):last
    last=a
    const w=.195+.054*sin(i*.295)+.061*smooth(-2,-3,p.y)
    for(const s of sides){
      const x=p.x+s*w*cos(a),z=p.z-s*w*sin(a)
      pos.push(x,p.y,z);coords.push(s,i/80)
      if(i%3===0&&p.y>0&&p.y<.095&&p.x<3.27)m.b.box(m.tone(ash),x,.016,z,.103,.091,.37,a)
    }
    const j=i*2
    if(i)ix.push(j-2,j-1,j,j,j-1,j+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2));geo.setIndex(ix)
  const clock={value:0}
  const material=new T.ShaderMaterial({uniforms:{clock},side:T.DoubleSide,vertexShader:`
    varying vec2 st;
    void main(){
      st=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,fragmentShader:`
    uniform float clock;
    varying vec2 st;
    void main(){
      float t=st.y*76.-clock*4.2;
      float n=sin(st.x*8.+sin(t*.49))+sin(st.x*19.-t*.82)+sin(.74*t+st.x*3.);
      float foam=smoothstep(1.38,2.79,n)+smoothstep(.74,1.,abs(st.x))*.38;
      vec3 c=mix(vec3(.017,.247,.284),vec3(.464,.853,.888),foam);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`})
  const sheet=new T.Mesh(geo,material)
  m.root.add(sheet)
  m.world.ticks.push(t=>{clock.value=t})
  const end=points[80]
  for(let k=0;k<3;k++)m.mobile(end.x,end.y+.219,end.z,(b,g)=>hoop(g,0x4cabb8,0,0,0,.504,.013,21,true),(o,t)=>{
    const u=(t*.812+k/3)%1
    o.scale.set(.25+.931*u,1-u,.25+.831*u);o.position.y=end.y+.21-.054*u
  })
}
function font(m){
  const {b,g}=m
  m.at(-1.19,0,-.065,.18,()=>{
    for(let j=0;j<3;j++)disk(b,[ink,ash,pale][j],0,.071+j*.148,0,2.104-j*.106,.147)
    disk(g,0x238d9d,0,.449,0,1.734,.04)
    hoop(g,0xcbe2ad,-.517,.481,1.032,.21,.035,16,true)
    m.g.box(0xcbe2ad,.059,.481,1.032,.739,.023,.065)
    for(const x of [.266,.376])m.g.box(0xcbe2ad,x,.481,1.114,.056,.027,.198)
    for(let i=0;i<3;i++)m.mobile(-1.19,.475,-.065,(b,g)=>hoop(g,0x62c3ca,0,0,0,1,.011,36,true),(o,t)=>{
      const a=(t*.317+i/3)%1
      o.scale.setScalar(.419+a*1.226)
    })
    for(let i=0;i<20;i++){
      const a=i*TAU/20
      b.box(m.tone(stone),1.821*sin(a),.549,1.821*cos(a),.57,.221,.253,a)
      if(i%5===0)b.dot(gold,1.821*sin(a),.72,1.821*cos(a),.137,.168,.137)
      if(i%2===1)disk(b,0x538655,sin(a)*1.37,.482,cos(a)*1.37,.127+.132*m.r(),.024)
    }
    for(let i=0;i<6;i++){
      const a=i*TAU/6
      for(let j=0;j<9;j++){
        const q=t=>[sin(a)*(.615+.77*t),1.89+.297*t-1.709*t*t,cos(a)*(.615+.77*t)]
        shaft(g,j%2?0x68d4da:0x60c9ce,q(j/9),q((j+1)/9),.044)
      }
      hoop(g,0x64e5de,1.368*sin(a),.482,1.368*cos(a),.227,.013,14,true)
    }
    m.pillar(0,.425,0,1.191,.372)
    disk(b,brass,0,1.739,0,.807,.198)
    disk(g,0x43e6da,0,1.851,0,.768,.042)
    m.crystals(0,1.874,0,4,1.087)
    m.light(0,1.38,0,cyan,5.1,2.3,1.432)
  })
  m.at(-2.825,0,-1.005,1.21,()=>{
    for(let i=-1;i<=1;i++){
      const h=i===1?1.612:2.968
      m.pillar(i*1.833,0,0,h,.29,i===1)
      if(i<1)peak(m,i*1.833,h+.031,0,.924,.33)
      m.ivy(i*1.833,h,.257,.68,1.38)
    }
    m.arch(-.922,2.83,0,1.821,.906,.268,.454)
    m.crystals(.371,.021,.246,4,.849)
  })
  m.moss(-.821,.038,2.329,.491)
  m.lamp(.926,.036,2.479,.933)
}
function shelves(m,x,z,a,w,h){
  const {b}=m
  m.at(x,0,z,a,()=>{
    b.box(ebony,0,h*.5,0,w,h,.38)
    for(const s of sides){
      b.box(wood,s*w*.49,h*.5,.164,.132,h,.391)
      b.box(brass,s*w*.49,h-.093,.217,.159,.086,.402)
    }
    for(let j=0;j<6;j++){
      const y=.118+j*h/6
      b.box(wood,0,y,.18,w,.078,.422)
      let u=-w*.462
      while(u<w*.402){
        const col=m.pick([0x38736e,0xbb8f59,0x98403f,0x694562,0x2f4b69,0x95704b,0xb57245])
        const tall=(.65+.277*m.r())*(h/6-.079),width=.067+.088*m.r()
        if(m.r()>.115){
          b.box(m.tone(col),u,y+.043+tall*.5,.281,width-.009,tall,.223)
          if(m.r()>.39)b.box(brass,u,y+.039+tall*.737,.399,width*.84,.027,.018)
        }
        u+=width
      }
    }
    b.box(bronze,0,h,0,w+.241,.129,.731)
    b.box(brass,0,h+.081,0,w+.13,.042,.638)
  })
}
function tome(b,x,y,z,a,c,s=1){
  for(const j of [-1,1])b.box(c,x,y+j*.079*s,z,.414*s,.031*s,.297*s,a)
  b.box(0xe1c8a3,x,y,z,.375*s,.138*s,.281*s,a)
  b.box(brass,x,y+.099*s,z,.083*s,.019*s,.084*s,a,0,.1)
}
function archive(m){
  const {b}=m
  const fall=(m.world.abyss??-3.08)-m.root.position.y-.113
  runnel(m,[[-1.64,.026,-2.731],[-.923,.039,-1.692],[.371,.033,-1.414],[1.606,.029,-.798],[2.339,.032,.53],[3.22,.035,1.278],[3.685,.071,1.462],[3.97,.002,1.561],[4.31,-.678,1.714],[4.57,.613*fall,1.819],[4.63,fall,1.89]])
  for(const [x,z] of [[.774,-1.293],[1.012,-1.189],[1.249,-1.071]])b.box(m.tone(pale),x,.053,z,.211,.092,.651,-.438)
  for(let i=0;i<6;i++){
    const x=1.21+i*.242
    b.cyl(m.tone(0xd8c39b),x,.07,-2.358+m.r()*.47,.064,.369,.064,m.r()*.712,PI/2)
  }
  for(let j=0;j<2;j++){
    const a=[1.86,1.327][j],x=[-3.201,-3.255][j],z=[.932,-1.117][j],h=[2.621,3.611][j]
    shelves(m,x,z,a,1.985,h)
    m.at(x,0,z,a,()=>{
      m.arch(0,h+.136,0,1.976,1.108,.185,.296,pale)
      for(const s of sides)b.cyl(brass,s*.966,h+.081,0,.068,.466,.068)
      hoop(b,brass,0,h+.381,0,.351,.045,18)
      m.g.dot(warm,0,h+.397,0,.089,.207,.081)
      if(j===1)m.ivy(0,h+.16,.382,1.209,1.19)
    })
  }
  m.at(-.506,0,.154,.363,()=>{
    for(const s of sides)for(const j of sides)b.box(wood,s*.738,.43,j*.362,.145,.859,.166)
    b.box(wood,0,.838,0,1.844,.175,.961)
    b.box(brass,0,.806,0,1.864,.044,.984)
    for(const s of sides)b.box(0xe6c99a,s*.182,.989,0,.389,.054,.504,0,0,s*.202)
    for(let j=0;j<3;j++)tome(b,-.618,1.013+j*.177,-.073,j*.25,wine)
    m.lamp(.608,.937,.034,.478)
    b.box(wood,.062,.429,.904,.721,.116,.397)
    for(const x of [-.23,.32])b.box(ebony,x,.192,.906,.087,.423,.264)
  })
  for(let i=0;i<6;i++){
    const a=TAU*i/6
    m.mobile(-.836+cos(a)*1.052,2.122+i*.136,-.434+sin(a),b=>tome(b,0,0,0,a,[wine,lapis,bronze][i%3],1.191),(o,t)=>{
      o.position.y=2.005+i*.174+.15*sin(t+a);o.rotation.y=t*.27+a;o.rotation.z=.42*sin(t*.714+a)
    })
  }
  for(let j=0;j<7;j++)tome(b,-1.887+m.r()*.423,.148+j*.16,1.9,m.r(),m.pick([wine,lapis,wood]))
  m.lamp(1.17,.036,2.225,1.089)
  m.light(-1.493,1.873,.162,0xffae65,5.397,3,1.727)
}
function orrery(m){
  const {b,g}=m
  // One interrupted bay is open to the landing if the bridge enters through
  // the apse. The dome rib above it survives on a projecting corbel.
  const opening=entry('orrery',m.world)
  for(let i=-3;i<=3;i++){
    const a=i*.465,x=3.744*sin(a),z=-3.744*cos(a),h=3.256-.27*abs(i)
    if(opening.north&&(i===opening.side*2||i===opening.side)){
      b.box(brass,x,h-.122,z,.539,.255,.567)
      b.cyl(bronze,x,h-.319,z,.196,.188,.196)
      facet(g,0x85dbc8,x,h-.562,z,.126,.213,.126)
    }else m.pillar(x,0,z,h,.281)
    peak(m,x,h+.061,z,.873+(3-abs(i))*.275,.356)
    if(i<3){
      const q=a+.2325
      m.at(3.64*sin(q),0,-3.64*cos(q),-q,()=>{
        m.arch(0,h-.175,0,1.757,1.12,.256,.396,pale)
        if(i===-3||i===2)banner(m,0,h+.211,0,.802,2.42,lapis)
        else m.ivy(.447,h+.074,.12,.692,1.047)
      })
    }
  }
  m.dial(0,0,-.431,2.48,warm)
  for(let j=0;j<4;j++)disk(b,[ink,brass,lapis,gold][j],0,.218+j*.163,-.431,1.19-j*.201,.17)
  b.pole(brass,0,1.461,-.431,.316,1.394,.316)
  b.cyl(gold,0,1.392,-.431,.456,.125,.456)
  for(const s of sides){
    m.pillar(s*2.018,.06,-.431,1.964,.283)
    b.cyl(brass,s*1.883,2.406,-.431,.181,.65,.181,0,0,PI/2)
    b.cyl(gold,s*2.233,2.406,-.431,.299,.089,.299,0,0,PI/2)
    m.lamp(s*1.394,0,1.526,.893)
  }
  for(let j=0;j<4;j++){
    const r=2.015-j*.315
    m.mobile(0,2.409,-.431,(b,g)=>{
      hoop(b,j%2?gold:brass,0,0,0,r,.052,48)
      for(let i=0;i<32;i++){
        const a=TAU*i/32
        if(i%4===0)b.dot(gold,r*cos(a),r*sin(a),0,.099,.099,.092)
        else b.box(0xfcd38c,r*cos(a),r*sin(a),0,.109,.029,.036,0,0,a)
      }
      const c=[0x86d5ff,0xf5ad59,0xffcf7f,0xbbaaf7][j]
      facet(g,c,r,0,0,.186+j*.023)
      hoop(b,gold,r,0,0,.286,.024,16,true)
      if(j<3){
        facet(g,[0x9cd4c8,0xcc869c,0x9ea2ff][j],-r,0,0,.123+j*.026)
        hoop(b,brass,-r,0,0,.213,.018,12,true)
      }
    },(o,t)=>{
      o.rotation.order='YXZ';o.rotation.y=j===0?0:j*.84+t*.086
      o.rotation.x=[.184,.885,1.353,-.622][j];o.rotation.z=t*(j%2?-.251:.217)+j*1.862
    })
  }
  facet(g,0xffd683,0,2.419,-.431,.49)
  m.light(0,2.435,-.431,0xffb24a,6.865,4.218,2.71)
}
function chest(m,x,z,a,open){
  m.at(x,0,z,a,()=>{
    const {b}=m
    b.box(wood,0,.278,0,1.093,.536,.637)
    for(const s of sides){
      b.box(brass,s*.377,.27,0,.087,.553,.693)
      b.box(brass,s*.539,.273,0,.059,.581,.693)
    }
    b.box(gold,0,.443,.343,.113,.198,.044)
    b.box(ink,0,.423,.365,.04,.079,.018)
    if(open){
      b.box(wood,0,.874,-.361,1.128,.618,.197,0,-.148)
      b.box(ebony,0,.874,-.244,.929,.439,.039,0,-.148)
      for(let j=0;j<24;j++)b.cyl(m.tone(gold),m.r()*.879-.44,.531+m.r()*.131,m.r()*.484-.242,.094,.05,.094,m.r(),m.r()*.56)
    }else b.cyl(wood,0,.532,0,.339,1.071,.339,0,0,PI/2)
    for(const s of sides)b.box(brass,s*.378,open?.838:.717,open?-.351:0,.086,open?.667:.216,open?.229:.673,0,open?-.148:0)
  })
}
function vault(m){
  const {b}=m
  const [X,Z,yaw]=treasuryDoor(m.world)
  m.at(X,0,Z,yaw,()=>{
    for(let i=-2;i<=2;i++)for(let j=0;j<7-abs(i);j++)b.box(m.tone(ash),i*.819,.269+j*.548,-.358,.811,.537,.86)
    for(const s of sides){
      m.pillar(s*1.873,0,.081,2.597,.31)
      peak(m,s*1.873,2.648,.081,1.263,.452)
      banner(m,s*1.721,2.688,.507,.577,1.611,wine)
      m.lamp(s*1.731,0,.947,1.083)
    }
    m.arch(0,2.437,.081,3.749,1.79,.484,.683,pale)
    m.light(0,1.724,.69,0x61ffbb,2.959,2.02,1.06)
  })
  // The gate rises in its tracks when explorers break the seal. During
  // a partial survey the lock already lifts a little above the threshold.
  let wasOpen,began=-Infinity,turn=0,lift=0
  relic(m,'The bronze vault door',X+.34*sin(yaw),0,Z+.34*cos(yaw),(b,g)=>{
    b.shape(new T.CylinderGeometry(1,1,1,32),ink,0,0,.132,1.679,.231,1.679,0,PI*.5)
    for(let i=0;i<28;i++){
      const a=i*TAU/28
      b.box(m.tone(bronze),1.423*sin(a),1.423*cos(a),.335,.302,.321,.221,0,0,-a)
      b.dot(gold,1.423*sin(a),1.423*cos(a),.472,.065,.065,.041)
      if(i%4===0)shaft(b,brass,[0,0,.364],[1.228*sin(a),1.228*cos(a),.364],.078)
    }
    for(const r of [1.625,1.237,.658,.496])hoop(b,gold,0,0,.404,r,.051,40)
    b.box(brass,0,0,.468,.727,.727,.136,0,0,PI*.25)
    g.dot(0x83ffc7,0,0,.6,.257,.411,.113)
  },(o,c,time)=>{
    const open=!!c.explored
    // Only animate a live discovery. A restored game starts in the state
    // recorded by its expedition ledger, even on the very first frame.
    if(open&&wasOpen===false){
      began=time
      lift=o.position.y-1.724
      turn=o.rotation.z
    }
    wasOpen=open
    const elapsed=time-began
    const survey=c.progress||0
    o.rotation.y=yaw
    o.rotation.z=open?turn-(turn+TAU/7)*smooth(0,.784,elapsed):-.319*survey
    o.position.y=1.724+(open?lift+(2.602-lift)*smooth(.594,1.974,elapsed):.193*survey)
  })
  for(const [x,z,R] of [[1.516,1.033,1.089],[2.832,.256,.698],[-1.277,.416,.731],[-1.366,2.167,.56]]){
    b.rock(0xba7a32,x,.073,z,R,.443*R,R*.765)
    for(let i=0;i<41;i++){
      const a=TAU*m.r(),r=Math.sqrt(m.r())*R,dx=x+cos(a)*r,dz=z+sin(a)*r*.787,y=.126+.395*R*(1-(r/R)**2)
      if(i%7===0)b.dot(m.pick([cyan,0xa9ffc3,0xed4274,0x875daf]),dx,y+.051,dz,.118,.142,.11)
      else b.cyl(m.tone(gold),dx,y,dz,.128,.048+.125*m.r(),.128,a,.46*m.r())
    }
    m.light(x,.916,z,0xffb344,2.987,1.742,.587)
  }
  if(entry('vault',m.world).north)chest(m,1.941,1.862,-.443,true)
  else chest(m,-2.068,-.64,.429,true)
  chest(m,-1.781,.819,.38,false)
}
function garden(m){
  const {b,g}=m, violetLight=0xd89cff
  const flowers=m.pick([[0xce7ea5,0xbe6ea4,0x8a608d,0xf0abbb],[0xe490a0,0xba69a2,0xdf7396,0xfbaaaa],[0x9b86cc,0x9977bf,0x8c6baa,0xd591c1]])
  // A luminous grotto with a bent elder tree, mineral flowers and shelf fungi.
  for(let i=0;i<23;i++){
    const a=m.r()*TAU,r=1.5+m.r()*1.736,x=sin(a)*r,z=cos(a)*r
    if((z<-.69&&abs(x)<1.19)||abs(x+1.86)<.686)continue
    m.moss(x,.067,z,.386+m.r()*.381)
    if(i%2===0)m.crystals(x,.094,z,3,.442+m.r()*.48,i%4?violetLight:cyan)
  }
  m.at(1.14,0,.061,0,()=>{
    let px=0,pz=0
    for(let j=0;j<6;j++){
      const x=.31*sin(j*1.05),z=-.154*j
      b.beam(m.tone(0x573d48),px,j*.599,pz,x,(j+1)*.599,z,.537-j*.063)
      for(let i=0;i<3;i++){
        const a=j*2.011+i*2.113
        if(!j){
          b.beam(0x5c383c,0,.349,0,cos(a)*1.279,.13,sin(a)*1.279,.209)
          b.beam(0x513a37,cos(a)*1.279,.13,sin(a)*1.279,cos(a+.133)*1.938,.016,sin(a+.133)*1.938,.114)
          m.moss(cos(a+.133)*1.89,.023,sin(a+.133)*1.89,.392)
        }
        if(j>=2){
          const R=1.288+.632*m.r(),u=x+R*cos(a),v=z+R*sin(a),h=(j+1)*.599+m.r()*.806
          b.beam(0x654451,x,(j+.269)*.599,z,(x+u)*.5,h-.542,(z+v)*.5,.168)
          b.beam(0x80535a,(x+u)*.5,h-.542,(z+v)*.5,u,h,v,.109)
          for(let k=0;k<5;k++){
            const X=u+.433*sin(k*2),Z=v+.478*cos(k*2),Y=h+m.r()*.53
            facet(b,m.tone(m.pick(flowers)),X,Y,Z,.564,.466,.524)
            for(let j=0;j<3;j++)g.dot(0xffbdd0,X+.468*sin(j*2),Y+.218,Z+.477*cos(j*2),.055,.071,.048)
          }
          if(i===0||j%2===0){
            shaft(b,brass,[u,h,v],[u,h-.921,v],.014)
            g.dot(0xffb9c9,u,h-.983,v,.102,.191,.102)
            m.light(u,h-.982,v,0xff88b4,2.502,.835,.739)
          }
        }
      }
      px=x;pz=z
    }
    m.crystals(.43,.167,.411,5,2.127,violetLight)
    m.crystals(-.97,.135,.922,5,1.246,cyan)
  })
  for(let i=0;i<25;i++){
    const x=m.r()*3.77-1.184,z=1.6+.78*m.r(),h=.133+.231*m.r()
    b.cyl(pale,x,h/2,z,.038,h,.038)
    facet(g,i%3?0x74cfdd:0xd6a3ff,x,h,z,h*.477,.096,h*.477)
  }
  for(let i=0;i<9;i++){
    const phase=i*2.39
    for(const side of sides)m.mobile(0,0,0,(b,g)=>{
      g.dot(i%2?0x97f2df:0xffdec6,side*.062,0,0,.089,.023,.084)
    },(o,t)=>{
      o.position.set(.176+1.923*sin(phase+t*.621),1.86+.58*cos(t*1.381+phase),.77+1.53*cos(phase+t*.621))
      o.rotation.y=phase+t*.621;o.rotation.z=side*(.415+.653*sin(t*14.42+phase))
    })
  }
  m.light(.21,2,.194,0xff7bda,5.4,2.4,1.67)
}
function heart(m){
  const {b,g}=m
  m.dial(0,0,0,2.433,cyan)
  const opening=entry('heart',m.world)
  for(const s of sides){
    const approach=opening.side===s&&opening.north
    const x=approach?1.062:2.396,z=approach?-2.568:-1.534
    if(opening.side!==s)tomb(m,2.553*s,1.228,-s*.865)
    m.pillar(s*x,0,z,3.412,.34)
    peak(m,s*x,3.461,z,1.54,.443)
    banner(m,s*x,3.171,z+.424,.644,1.634,0x275865)
    m.crystals(s*2.758,0,-.539,4,1.236)
    for(let i=0;i<12;i++){
      const u=i/11,X=s*(x-(x-.563)*u),Y=3.18-.723*u-.498*sin(u*PI)
      b.box(brass,X,Y,z-(z+.382)*u,.177,.077,.139,0,0,i%2?.072:.892)
    }
  }
  for(let j=0;j<4;j++)disk(b,[ink,brass,lapis,gold][j],0,.243+j*.179,0,.98-j*.144,.179)
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    tip(b,brass,.689*sin(a),.958,.689*cos(a),.113,.783)
    g.dot(cyan,.689*sin(a),1.373,.689*cos(a),.063,.149,.063)
  }
  m.mobile(0,2.539,0,(b,g)=>{
    b.dot(0x1eacb7,0,0,0,.832,1.373,.832)
    g.dot(0x6cfff3,0,0,0,.678,1.515,.678,PI/4)
    for(let i=0;i<4;i++){
      const a=i*PI/2
      for(const s of sides)shaft(g,0xc3fff7,[.837*sin(a),0,.837*cos(a)],[0,1.427*s,0],.029)
    }
  },(o,t)=>{o.rotation.y=t*.502;o.position.y=2.543+.149*sin(1.817*t)})
  for(let j=0;j<2;j++){
    const radius=j?1.327:1.671
    m.mobile(0,2.528,0,(b,g)=>{
      hoop(b,j?brass:gold,0,0,0,radius,.04,48)
      for(let i=0;i<16;i++){
        const a=TAU*i/16
        b.box(lapis,radius*cos(a),radius*sin(a),0,.208,.218,.088,0,0,a)
        const c=i%2?cyan:0xeaffea
        for(const s of sides)g.box(c,(radius+.041*s)*cos(a),(radius+.041*s)*sin(a),.058,.023,.129,.021,0,0,a+s*.254)
        g.box(c,radius*cos(a),radius*sin(a),.056,.078,.024,.023,0,0,a)
      }
    },(o,t)=>{o.rotation.order='YXZ';o.rotation.y=j?.592:-.36;o.rotation.x=j?1.917:1.03;o.rotation.z=t*(j?.367:-.265)})
  }
  m.light(0,2.195,0,0x4affef,6.943,5.359,3.864)
}
const original={gate,font,archive,orrery,vault,garden,heart}
export const monuments=Object.fromEntries(Object.entries(original).map(([id,sculpt])=>[id,m=>{
  sculpt(m)
  chamberWorks(m,id)
  if(m.root.scale.x<0){
    for(let i=m.firstGlow;i<m.world.glows.length;i++){
      const light=m.world.glows[i]
      light[0]=2*m.root.position.x-light[0]
    }
  }
}]))

export function chamberFloor(m,id){
  const {flip}=entry(id,m.world)
  m.root.scale.x=flip
  m.firstGlow=m.world.glows.length
  layFloor(m,id,(m.world.exits?.[id]||[]).map(a=>flip*a))
}
