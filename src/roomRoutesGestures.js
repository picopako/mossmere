import * as T from 'three'
import {Batch,vec} from './geometry.js'
import {ring,disk,sphere,facet,cup,oak,tea,honey,brass,gold,flax,ivory,teal,wine,leaf} from './insideKit.js'

const {PI,sin,cos}=Math
const both=[-1,1]
function book(b){
  for(const q of both){
    b.box(teal,.09*q,0,0,.188,.021,.248,0,0,.21*q)
    b.box(flax,.089*q,.02,0,.171,.034,.229,0,0,.21*q)
    for(let i=0;i<6;i++)b.box(i?tea:wine,.089*q,.038,-.075+.029*i,.129,.004,.007,0,0,.21*q)
    b.box(brass,.158*q,-.013,-.102,.041,.043,.023,0,0,.21*q)
  }
  b.box(wine,.007,.024,.058,.017,.009,.227)
}
function jug(b){
  disk(b,brass,0,-.033,.049,.103,.169)
  disk(b,gold,0,.039,.049,.109,.019)
  disk(b,teal,0,-.041,.049,.104,.08)
  b.beam(brass,0,-.046,.143,0,.082,.271,.028)
  b.puff(gold,0,.081,.269,.046,.033,.043)
  ring(b,brass,0,.039,.038,.097,PI/2)
}
function tankard(b){
  cup(b,wine,0,-.054,.034,.068,.146)
  ring(b,gold,.054,.017,.034,.053)
  disk(b,brass,0,-.054,.034,.078,.022)
  disk(b,honey,0,.094,.034,.067,.01)
  for(let j=0;j<7;j++)b.puff(ivory,.035*sin(j),.101,.034+.034*cos(j),.033,.022,.031)
}
function basket(b,produce=false){
  disk(b,tea,0,-.059,0,.122,.117)
  for(let i=0;i<4;i++)ring(b,i%2?oak:honey,0,-.096+.031*i,0,.123,0,PI/2)
  for(let i=0;i<11;i++)b.dot(produce?leaf:honey,.088*sin(2.21*i),.024+.011*sin(i),.077*cos(3.01*i),.036,.052,.037)
}
function paddle(b){
  b.beam(tea,0,-.024,0,0,.025,.402,.014)
  b.box(oak,0,.026,.389,.152,.017,.169)
  sphere(b,honey,0,.074,.382,.067,.056,.081)
  for(let i=0;i<3;i++)b.box(flax,0,.12,.345+i*.033,.064,.006,.011,.401)
}
function silk(b){
  b.box(oak,0,0,0,.237,.041,.065)
  for(const q of both)b.rock(brass,.105*q,0,0,.067,.024,.032)
  for(let i=-4;i<=4;i++)disk(b,i%3?teal:flax,i*.014,.021,0,.018,.041)
}
function propGeometry(k,b,g){
  switch(k){
    case 'read': case 'study':book(b);break
    case 'water':jug(b);break
    case 'toast':tankard(b);break
    case 'weave':silk(b);break
    case 'bake':paddle(b);break
    case 'polish':b.box(wine,0,.01,.01,.091,.071,.128);b.box(gold,0,.049,.012,.094,.008,.021);break
    case 'write':
      b.beam(tea,0,-.066,.038,.071,.137,-.089,.009)
      b.puff(ivory,.067,.127,-.08,.023,.127,.043,0,-.488,-.279)
      b.beam(honey,0,-.061,.037,.077,.167,-.118,.007)
      break
    case 'judge':
      ring(b,brass,0,.124,0,.077)
      disk(b,teal,0,.124,0,.065,.012)
      b.beam(oak,0,-.021,0,0,.056,0,.014)
      break
    case 'lift':
      b.box(oak,0,-.026,.012,.317,.237,.231)
      for(const q of both)b.box(brass,q*.111,-.026,.012,.019,.241,.235)
      b.box(wine,0,.01,.133,.093,.065,.013)
      break
    case 'care':case 'serve':
      disk(b,brass,0,-.033,0,.173,.016)
      cup(b,ivory,0,-.025,.014,.097,.09)
      disk(b,honey,0,.061,.014,.082,.005)
      break
    case 'sort':case 'sell':basket(b,k==='sell');break
    case 'light':case 'bell':
      b.beam(oak,0,-.039,-.04,0,.189,.168,.01)
      if(k==='bell')b.puff(brass,0,.189,.168,.064,.063,.064)
      else facet(g,0xffb362,0,.214,.168,.031,.071,.031)
      break
  }
}
function organ(s,brassMat,light){
  // The pianist faces -Z. The two ranks of stops and indicator buttons
  // belong to the organ, and must never move with a nod or a breath.
  const row=new T.Group()
  s.keys=[]
  for(let j=-3;j<=3;j++){
    const b=new Batch(),g=new Batch()
    b.box(0xffe2a1,0,0,0,.049,.019,.207)
    b.box(brass,0,0,.078,.049,.023,.021)
    // Valve stems lift over the keys. Polished brass catches the footlights.
    b.cyl(brass,-j*.055,.364,.47,.026,.202,.026)
    b.cyl(tea,-j*.055,.467,.47,.048,.058,.048)
    b.cyl(gold,-j*.055,.498,.47,.052,.019,.052)
    g.puff(0xffbd56,-j*.055,.489,.421,.031,.034,.021)
    const key=b.mesh(brassMat,false)
    key.position.set(-j*.054,.87,.434)
    key.add(g.mesh(light,false))
    row.add(key);s.keys.push(key)
  }
  return row
}
export function equip(s,cloth,light){
  const k=s.spot.gesture
  s.prop=null;s.keys=null;s.drops=null
  if(!k)return
  const b=new Batch(),g=new Batch()
  propGeometry(k,b,g)
  const root=k==='organ'?organ(s,cloth,light):new T.Group()
  root.name=k
  if(b.p.length)root.add(b.mesh(cloth,false))
  if(g.p.length)root.add(g.mesh(light,false))
  if(k==='water'){
    s.drops=[]
    for(let j=0;j<8;j++){
      b.puff(0x7fbdb9,0,0,0,.009,.026,.009)
      const drop=b.mesh(light,false)
      root.add(drop);s.drops.push(drop)
    }
  }
  s.root.add(root)
  s.prop=root
}
const p=vec(),q=vec()
export function gesture(s,t,walking){
  const {doll,spot,head,prop}=s,k=spot.gesture
  const seat=spot.sit||0,step=sin(t*10.5),beat=sin(t*3.8),lift=.5-.5*cos(t*2.36)
  const hands=doll.userData.arms
  const stoop=['sort','knead','water','polish','serve','write'].includes(k)
  const seated=!!seat&&!walking
  if(!walking){
    doll.rotation.x=stoop?.09+.073*beat:k==='organ'?.095+.034*sin(4.09*t):0
    doll.position.y+=seat
    head.rotation.x+=k==='read'||k==='write'?.319:stoop?.133:k==='judge'||k==='listen'?-.22:0
    if(k==='read')head.rotation.y=.18*sin(2.93*t)
    if(k==='organ')head.rotation.z=.083*sin(t*6.11)
  }
  for(const leg of doll.children[0].children)if(leg.name==='Boot'){
    if(seated){leg.rotation.x=-.232;leg.rotation.y=Math.sign(leg.position.x)*.087}
  }
  for(const {shoulder:a,elbow:b,side:r} of hands){
    let up=.124,bend=.219,spread=.158,turn=0
    if(walking)up+=r*step*.28
    else switch(k){
      case 'organ':up=1.19+.084*sin(t*8+r);bend=.773+.098*sin(t*13+r);turn=.347*sin(t*3.52+r);break
      case 'read':case 'study':up=.604;bend=1.55+.056*beat;spread=.054;break
      case 'water':up=.812+.184*lift;bend=.761;turn=-r*.42;break
      case 'weave':up=1.031+r*.269*beat;bend=.929-r*.38*beat;turn=.41*beat;break
      case 'toast':if(r>0){up=.594+.375*lift;bend=.85+1.14*lift;turn=-.113}break
      case 'bell':case 'light':if(r>0){up=1.12+.37*beat;bend=.57+.14*beat;turn=-.31}break
      case 'listen':if(r>0){up=.616;bend=1.26+.22*beat;turn=.18}break
      case 'judge':if(r>0){up=.891;bend=1.682+.112*sin(t*1.459);turn=-.174}break
      case 'write':up=.75;bend=r>0?.952+.078*sin(9.26*t):.876;turn=r>0?-.153+.291*sin(4.32*t):.351;break
      case 'knead':up=.812+.246*beat;bend=.795;break
      case 'polish':if(r>0){up=1.19+.373*beat;bend=.941+.088*beat;turn=.304*sin(t*2)}break
      case 'bake':case 'sell':case 'sort':case 'lift':case 'serve':case 'care':
        up=.629+.18*lift;bend=1.301-.122*beat;turn=-r*.093;break
    }
    a.rotation.set(-up,turn,r*spread,'YXZ')
    b.rotation.x=-bend
  }
  prop.visible=!walking
  if(walking)return
  if(k==='organ'){
    prop.position.y=seat
    prop.rotation.y=spot.angle-s.root.rotation.y
    for(const [i,key] of s.keys.entries()){
      const touch=sin(t*8.188+i*4.462)>.43
      key.position.y=touch?.866:.897
      key.children[0].visible=touch
    }
    return
  }
  if(!prop.children.length)return
  // Keep carried objects level in the doll's frame. The endpoints come
  // from the shoulder, elbow and wrist transforms on this particular person.
  hands[1].hand.getWorldPosition(p)
  if(!['toast','write','judge','polish','bell','light'].includes(k)){
    hands[0].hand.getWorldPosition(q);p.lerp(q,.5)
  }
  prop.position.copy(s.root.worldToLocal(p))
  prop.rotation.x=k==='read'||k==='study'?-.411:k==='toast'?-.625*lift:k==='water'?.88*lift:0
  if(k==='water'){
    for(const [i,o] of s.drops.entries()){
      const f=(t*1.91+i/8)%1,y=-.312*f*f,z=.124*f,a=prop.rotation.x
      o.visible=lift>.461&&lift-f*.136>.39
      o.position.set(.018*sin(i*8),.075+y*cos(a)+z*sin(a),.273+z*cos(a)-y*sin(a))
    }
  }
}
