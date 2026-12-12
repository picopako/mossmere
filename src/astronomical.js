// The two wardens of Highkeep. All pivots use the face of the clock as
// their origin. The mechanism follows town time, including paused replays.
import * as T from 'three'
import {Batch,smooth,TAU} from './geometry.js'

const pi=Math.PI
const gold=0xe6aa48, brass=0xb47129, bronze=0x7a401f, highlight=0xffdc8b,
  steel=0xbeceda, silver=0xe1f0e6, copper=0xa95427, walnut=0x452522,
  dark=0x181929, blue=0x132c48, lapis=0x244e70, jade=0x107179,
  teal=0x134a52, coral=0xb83339, port=0x7a2233, skin=0xffd598, pearl=0xffebbc
const disks=new Map()
function disc(n){
  if(!disks.has(n))disks.set(n,new T.CylinderGeometry(1,1,1,n,1,false,pi/n))
  return disks.get(n)
}
function pivot(parent,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}
// One indexed draw per articulated piece, including every rivet, applied
// enamel, turned collar and gear tooth. No textures or external art.
class Plate extends Batch{
  circle(c,x,y,z,r,d,n=24){this.shape(disc(n),c,x,y,z,r,d,r,0,pi/2)}
  band(c,x,y,z,r,t,n=32){
    this.shape(new T.TorusGeometry(r,t,6,n),c,x,y,z,1)
  }
  needle(c,x,y,z,r,ang=0){
    const points=[]
    for(let j=0;j<8;j++){
      const a=ang+pi*j/4, l=j%2?r*.24:r
      points.push([x+Math.cos(a)*l,y+Math.sin(a)*l])
    }
    this.relief(c,points,z,.003)
  }
  relief(c,points,z,d=.006){
    const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
    this.shape(new T.ExtrudeGeometry(path,{depth:d,bevelEnabled:false,steps:1}),c,0,0,z,1)
  }
  turned(c,x,y,z,profile,n=16){
    const path=profile.map(([r,h])=>new T.Vector2(r,h))
    this.shape(new T.LatheGeometry(path,n),c,x,y,z,1)
  }
  spoke(c,x,y,z,r,a,w,h,d){
    this.box(c,x+Math.sin(a)*r,y+Math.cos(a)*r,z,w,h,d,0,0,-a)
  }
  arm(c,a,b,w){
    const [x,y,z]=a,[u,v,t]=b
    this.beam(c,x,y,z,u,v,t,w)
  }
  finish(parent,material){
    const piece=this.mesh(material,false)
    piece.receiveShadow=false
    parent.add(piece)
    return piece
  }
}

// Times are hours relative to the local solar event. With the simulator's
// default rate this is a four-second performance, twice per town day.
export function highkeepPhase(town){
  const hour=((town?.time??0)*24+8)%24
  const sunset=town?.climate?.today?.sunset??18.75
  const offset=hour<(12+sunset)*.5?hour-12:hour-sunset
  const open=smooth(-.75,-.25,offset)*smooth(4/3,1,offset)
  const step=smooth(-.41,-.13,offset)*smooth(1.13,.89,offset)
  const bow=(c,w)=>smooth(w,0,Math.abs(offset-c))
  return {hour,offset,open,step,salute:bow(.25,.18)+bow(.75,.18),
    strike:bow(0,.158)+bow(.5,.158)+bow(1,.158)}
}
function dial(parent,metal){
  const p=new Plate()
  p.circle(bronze,0,0,-.046,.398,.122,60)
  p.circle(gold,0,0,.018,.383,.029,60)
  p.circle(dark,0,0,.035,.356,.016,64)
  p.circle(blue,0,0,.047,.244,.009,48)
  for(const [r,t,c] of [[.393,.009,brass],[.377,.009,highlight],[.359,.006,bronze],
    [.323,.0027,gold],[.249,.004,gold],[.24,.0026,bronze],[.176,.0024,brass],[.093,.003,brass]])p.band(c,0,0,.05,r,t,64)
  // Raised Roman numerals are made from little strips of brass.
  const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  for(let j=0;j<60;j++){
    const a=j*TAU/60
    p.spoke(j%5?gold:highlight,0,0,.052,.341,a,j%5?.0037:.008,j%5?.014:.026,.005)
    if(j%5===0){
      const x=Math.sin(a)*.369,y=Math.cos(a)*.369
      p.puff(creamStone,x,y,.053,.0091,.0091,.005)
    }
    if(j%5)continue
    const text=roman[j/5], ca=Math.cos(a),sa=Math.sin(a)
    const point=(x,y)=>[x*ca+y*sa,y*ca-x*sa,.054]
    const line=(x1,y1,x2,y2)=>p.arm(highlight,point(x1,y1),point(x2,y2),.0037)
    for(let k=0;k<text.length;k++){
      const x=(k-(text.length-1)/2)*.025, c=text[k]
      if(c==='I')line(x,.263,x,.307)
      if(c==='X'||c==='V'){
        line(x-.01,.307,c==='V'?x:x+.01,.263)
        line(x+.01,.307,c==='V'?x:x-.01,.263)
      }
      line(x-.008,.308,x+.008,.308)
      line(x-.008,.262,x+.008,.262)
    }
  }
  for(let i=0;i<36;i++){
    const a=i*2.39, r=.095+.135*((i*7)%37)/37
    p.needle(i%3?gold:silver,r*Math.sin(a),r*Math.cos(a),.052,.0035+.006*(i%5===0))
  }
  for(let i=0;i<16;i++){
    const a=TAU*i/16
    p.spoke(i%2?brass:gold,0,0,.057,.069,a,.006,i%2?.022:.046,.005)
  }
  p.circle(blue,0,0,.059,.053,.011,32)
  // Engraved zodiac divisions on the inner track.
  for(let j=0;j<12;j++){
    const a=(j+.5)*TAU/12
    p.spoke(brass,0,0,.058,.209,a,.002,.057,.003)
    const ax=a+pi/12,x=.209*Math.sin(ax),y=.209*Math.cos(ax)
    p.needle(j%3?gold:pearl,x,y,.058,j%3?.012:.017,ax)
    p.dot(j%2?jade:coral,x,y,.063,.004,.004,.005)
  }
  p.finish(parent,metal)
  const sky=pivot(parent), s=new Plate()
  // A small sun and a pearl satellite travel on opposing ends of the
  // engraved ecliptic, one full turn per day.
  s.band(brass,0,0,.068,.134,.0024,48)
  s.circle(gold,0,.134,.07,.022,.011,12)
  for(let j=0;j<8;j++)s.spoke(highlight,0,.134,.07,.031,j*pi/4,.005,.013,.006)
  s.puff(silver,0,-.134,.068,.02,.02,.01)
  s.finish(sky,metal)
  const hands=[]
  for(const minute of [false,true]){
    const at=pivot(parent,0,0,minute?.115:.093)
    const b=new Plate(), r=minute?.312:.207, w=minute?.012:.019, c=minute?pearl:gold
    b.relief(c,[[-w*.58,-.085],[w*.58,-.085],[w*.35,r*.6],[w,r*.72],[0,r],[-w,r*.72],[-w*.35,r*.6]],-.004,.009)
    b.band(c,0,-.066,0,minute?.013:.018,.004,12)
    b.dot(minute?jade:coral,0,r*.715,.007,w*.47,w*1.4,.004)
    b.circle(brass,0,0,.006,minute?.026:.037,.015,18)
    if(minute)b.puff(coral,0,0,.016,.017,.017,.011)
    b.finish(at,metal)
    hands.push(at)
  }
  return {sky,hands}
}
const creamStone=0xf6d58e

function escapement(parent,mat,x,y,z,r,n,shade){
  const wheel=pivot(parent,x,y,z), p=new Plate()
  p.band(shade,0,0,0,r*.869,r*.077,n*2)
  p.band(highlight,0,0,r*.049,r*.845,r*.018,n*2)
  p.circle(bronze,0,0,0,r*.261,r*.212,16)
  p.circle(gold,0,0,r*.12,r*.159,r*.062,12)
  p.box(walnut,0,0,r*.156,r*.176,r*.032,r*.015,0,0,.61)
  for(let i=0;i<6;i++)p.spoke(shade,0,0,0,r*.524,i*TAU/6,r*.098,r*.637,r*.11)
  for(let i=0;i<n;i++)p.spoke(shade,0,0,0,r*.972,i*TAU/n,r*2.94/n,r*.179,r*.137)
  p.finish(wheel,mat)
  return wheel
}
function belfry(parent,mat){
  const p=new Plate()
  const y=.542
  p.circle(dark,0,y,-.006,.151,.071,32)
  p.band(brass,0,y,.034,.151,.013,32)
  for(const s of [-1,1]){
    p.turned(gold,.129*s,.351,.096,[[.029,0],[.026,.029],[.011,.058],[.009,.185],[.023,.196],[.023,.221]],10)
    p.arm(brass,[s*.13,.562,.097],[0,.692,.097],.015)
    p.puff(highlight,.129*s,.58,.095,.018)
    p.arm(bronze,[s*.124,.382,.1],[s*.194,.317,0],.017)
  }
  p.box(brass,0,.636,.1,.192,.025,.099)
  p.box(gold,0,.619,.099,.056,.029,.059)
  p.finish(parent,mat)
  const bell=pivot(parent,0,.623,.115),b=new Plate()
  b.turned(gold,0,0,0,[[.009,-.161],[.088,-.155],[.096,-.144],[.094,-.133],[.076,-.122],[.057,-.082],[.051,-.036],[.039,-.021],[.018,-.017],[.018,0]],28)
  b.turned(bronze,0,0,0,[[.074,-.117],[.071,-.109]],28)
  b.turned(highlight,0,0,0,[[.095,-.145],[.097,-.14]],28)
  b.puff(bronze,0,-.166,0,.025,.031,.025)
  b.finish(bell,mat)
  return bell
}

// The two outer leaves swing clear before the brass stages travel out.
// Matching enamel on both sides keeps the hinges readable in profile.
function cabinet(parent,mat,s){
  const p=new Plate(), x=.598*s, edge=.805*s
  const paint=s<0?port:teal, enamel=s<0?coral:jade
  const arch=(x,w,b,t)=>{
    const arr=[[x-w,b],[x+w,b]]
    for(let i=0;i<=16;i++)arr.push([x+w*Math.cos(i*pi/16),t-w+w*Math.sin(i*pi/16)])
    return arr
  }
  // The oak carcass is bedded into the slope of the slate roof.
  p.relief(walnut,arch(x,.222,-.372,.431),-.361,.285)
  p.relief(brass,arch(x,.215,-.365,.423),-.081,.022)
  p.relief(blue,arch(x,.195,-.351,.402),-.061,.01)
  p.relief(dark,arch(x,.173,-.192,.377),-.052,.121)
  p.relief(blue,arch(x,.163,-.15,.362),.069,.007)
  for(const k of [-1,1]){
    const post=x+.185*k
    p.turned(brass,post,-.387,.031,[[.023,0],[.03,.009],[.021,.039],[.017,.18],[.03,.189],[.031,.221],[.017,.234],[.016,.578],[.03,.601],[.028,.617]],10)
    p.box(walnut,post,.031,-.034,.043,.388,.161)
    for(const v of [-.365,-.209,-.163,.206])p.cyl(highlight,post,v,.031,.025,.013,.025)
  }
  p.box(bronze,x,-.365,-.063,.453,.045,.274)
  p.box(gold,x,-.389,.046,.46,.017,.093)
  p.box(brass,x,-.17,.029,.448,.029,.194)
  p.box(gold,x,-.155,.119,.433,.011,.036)
  p.box(bronze,x,-.19,.109,.427,.014,.048)
  for(let i=0;i<15;i++){
    const a=pi*(i+.5)/15
    p.spoke(brass,x,.216,.021,.205,a-pi/2,.046,.031,.194)
    p.spoke(i%2?gold:highlight,x,.216,.12,.205,a-pi/2,.042,.014,.019)
  }
  p.turned(gold,x,.414,.024,[[.031,0],[.031,.012],[.014,.019],[.01,.042],[.014,.05],[.001,.105]],10)
  p.dot(enamel,x,.461,.024,.029,.041,.029)
  for(const k of [-1,1]){
    p.puff(gold,x+.188*k,.273,.07,.018)
    p.arm(bronze,[x,-.445,-.151],[x+k*.145,-.361,.041],.014)
  }
  for(let j=0;j<8;j++){
    const a=j*pi/7
    p.needle(gold,x+Math.cos(a)*.155,.194+Math.sin(a)*.155,.081,j%2?.009:.014)
  }
  p.finish(parent,mat)
  const hinge=pivot(parent,edge,0,.176)
  const leaf=new Plate(), cx=-s*.203
  leaf.relief(bronze,arch(cx,.202,-.144,.416),-.017,.034)
  for(const k of [-1,1]){
    const face=.021*k
    leaf.relief(k>0?paint:blue,arch(cx,.18,-.123,.389),face-.004,.008)
    leaf.relief(k>0?enamel:lapis,arch(cx,.152,-.099,.36),face*1.28-.003,.006)
    leaf.relief(k>0?paint:blue,arch(cx,.146,-.094,.354),face*1.49-.003,.006)
    for(const t of [-1,1]){
      leaf.box(gold,cx+t*.167,.062,.03*k,.01,.336,.01)
      leaf.arm(brass,[cx,.304,face*1.78],[cx+t*.119,.122,face*1.78],.006)
      leaf.arm(brass,[cx,-.061,face*1.78],[cx+t*.119,.122,face*1.78],.006)
    }
    leaf.band(gold,cx,.122,.039*k,.094,.006,24)
    leaf.band(brass,cx,.122,.039*k,.073,.004,24)
    leaf.needle(highlight,cx,.122,.041*k,.085)
    leaf.needle(gold,cx,.122,.043*k,.053,pi/4)
    leaf.puff(k>0?pearl:enamel,cx,.122,.051*k,.023,.023,.013)
    for(let i=0;i<7;i++){
      const a=i*pi/6
      leaf.puff(highlight,cx+.165*Math.cos(a),.206+.158*Math.sin(a),.032*k,.006)
    }
    for(const v of [-.077,.264]){
      leaf.box(brass,-s*.061,v,.03*k,.157,.016,.017)
      leaf.dot(highlight,-s*.14,v,.035*k,.022,.019,.012)
    }
  }
  for(const v of [-.084,.081,.259])leaf.cyl(gold,0,v,0,.018,.094,.018)
  leaf.finish(hinge,mat)
  const large=escapement(parent,mat,x-s*.043,-.276,.073,.093,20,gold)
  const small=escapement(parent,mat,x+s*.102,-.276,.073,.052,11,brass)
  return {hinge,large,small}
}

function warden(parent,mat,s){
  const isSun=s<0
  const paint=isSun?port:lapis, enamel=isSun?coral:jade
  const trim=isSun?gold:steel, line=isSun?highlight:silver
  const belt=isSun?bronze:teal, hair=isSun?copper:blue
  const carriage=pivot(parent,s*.596,-.144,.064)
  const deck=new Plate()
  deck.turned(brass,0,0,0,[[.001,-.036],[.115,-.034],[.131,-.026],[.132,-.014],[.126,-.011],[.123,-.004],[.001,-.004]],20)
  deck.cyl(blue,0,0,0,.118,.009,.118)
  for(const k of [-1,1]){
    deck.box(bronze,k*.057,-.025,-.161,.035,.026,.298)
    deck.box(gold,k*.057,-.011,-.161,.036,.005,.302)
    deck.arm(bronze,[k*.057,-.037,-.026],[k*.057,-.083,-.243],.009)
  }
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    deck.dot(gold,.124*Math.cos(a),-.014,.124*Math.sin(a),.009,.011,.009)
  }
  deck.finish(carriage,mat)
  const base=pivot(carriage)
  const p=new Plate()
  // Boots, knee pins and the raised hem of a fluted enamel coat.
  for(const k of [-1,1]){
    p.puff(belt,k*.032,.021,.014,.019,.018,.036)
    p.arm(trim,[k*.032,.019,0],[k*.027,.128,0],.013)
    p.puff(brass,k*.03,.065,0,.02,.02,.019)
    p.circle(gold,k*.031,.065,.016,.009,.008,8)
  }
  p.turned(paint,0,0,0,[[.023,.076],[.082,.077],[.084,.092],[.063,.126],[.041,.169],[.038,.186]],14)
  for(let i=0;i<14;i++){
    const a=i*TAU/14,sn=Math.sin(a),cs=Math.cos(a)
    p.arm(i%2?enamel:trim,[.082*sn,.085,.082*cs],[.042*sn,.163,.042*cs],i%2?.009:.0043)
    p.dot(line,.081*sn,.085,.081*cs,.009,.013,.009)
  }
  p.cyl(brass,0,.161,0,.049,.027,.049)
  p.dot(enamel,0,.161,.052,.015,.019,.009)
  p.finish(base,mat)
  const torso=pivot(base,0,.169,0), t=new Plate()
  t.turned(enamel,0,0,0,[[.04,-.004],[.052,.029],[.062,.07],[.048,.086],[.017,.097]],12)
  t.turned(line,0,0,0,[[.059,.077],[.053,.092],[.014,.109]],12)
  for(let i=0;i<3;i++)t.puff(gold,0,.018+i*.021,.055+i*.003,.006)
  t.cyl(creamStone,0,.103,0,.017,.054,.017)
  // Porcelain mask, a turned-up nose, painted eyes and a curling wig.
  t.puff(skin,0,.159,.01,.055,.061,.056)
  t.puff(hair,0,.175,-.014,.06,.058,.055)
  for(const k of [-1,1]){
    t.puff(dark,k*.02,.161,.061,.0054,.008,.005)
    t.puff(0xed8a60,k*.031,.147,.052,.01,.005,.006)
    t.puff(hair,k*.047,.174,.017,.016,.023,.025)
    t.puff(hair,k*.052,.143,.001,.019,.024,.022)
    t.puff(hair,k*.045,.126,-.012,.019,.021,.022)
    t.puff(trim,k*.052,.131,.031,.008,.013,.007)
    t.arm(hair,[k*.012,.175,.061],[k*.029,.173,.056],.0034)
    t.puff(trim,k*.066,.064,0,.029,.021,.036)
  }
  t.puff(creamStone,0,.149,.064,.006,.007,.006)
  t.puff(port,0,.135,.061,.01,.003,.003)
  t.turned(gold,0,0,0,[[.058,.189],[.063,.197],[.058,.212]],16)
  for(let i=0;i<7;i++){
    const a=TAU*i/7
    t.dot(i%2?line:gold,.054*Math.sin(a),.213,.053*Math.cos(a),.012,.023,.014)
  }
  t.dot(enamel,0,.202,.059,.01,.017,.009)
  if(isSun){
    t.circle(gold,0,.166,-.05,.091,.012,30)
    t.band(highlight,0,.166,-.039,.088,.005,32)
    for(let j=0;j<22;j++){
      const a=j*TAU/22
      t.spoke(j%2?gold:brass,0,.166,-.049,.102,a,.012,j%2?.045:.029,.011)
      t.dot(highlight,.116*Math.sin(a),.166+.116*Math.cos(a),-.047,.01,.01,.009)
    }
  }else{
    // An actual pierced crescent, with a small star hanging in the hollow.
    const arc=[]
    for(let j=0;j<=28;j++){
      const a=-.542+j/28*(pi+1.084)
      arc.push([.018+.107*Math.sin(a),.166+.107*Math.cos(a)])
    }
    for(let j=0;j<=26;j++){
      const a=pi-j/26*pi
      arc.push([-.037+.092*Math.sin(a),.166+.092*Math.cos(a)])
    }
    t.relief(silver,arc,-.071,.016)
    t.needle(highlight,-.01,.279,-.052,.038)
    for(let j=0;j<8;j++){
      const a=j/7*2.61+.212
      t.dot(gold,.019+.09*Math.sin(a),.166+.09*Math.cos(a),-.052,.005,.005,.007)
    }
  }
  // Repoussé feather vanes spread behind each figure.
  for(const k of [-1,1])for(let j=0;j<4;j++){
    const x=k*(.14-j*.009), y=.109-j*.032
    t.relief(j%2?trim:line,[[k*.041,.035],[k*.056,.079],[x,y],[x-k*.016,y-.029],[k*.067,.016]],-.043-j*.003,.006)
    t.arm(brass,[k*.058,.041,-.033],[x-k*.014,y-.012,-.033],.003)
  }
  t.finish(torso,mat)
  const arms=[]
  for(const k of [-1,1]){
    const arm=pivot(torso,k*.064,.063,.013), a=new Plate()
    const inside=k===-s
    a.arm(paint,[0,0,0],[k*.024,-.061,.006],.015)
    a.puff(trim,k*.024,-.061,.006,.018)
    a.arm(enamel,[k*.024,-.061,.006],[k*.068,-.072,.047],.013)
    a.puff(line,k*.059,-.069,.041,.014)
    a.puff(skin,k*.069,-.071,.048,.015)
    if(inside){
      a.arm(gold,[k*.065,-.124,.048],[k*.074,.055,.049],.005)
      a.puff(trim,k*.074,.038,.049,.014)
      a.needle(line,k*.074,.071,.049,.043)
      a.dot(enamel,k*.074,.071,.055,.012,.014,.008)
    }
    a.finish(arm,mat)
    arms.push({k,arm,inside})
  }
  return {carriage,base,torso,arms}
}

export function astronomicalClock(gable){
  const root=pivot(gable,0,.43,.111)
  root.name='The Two Wardens'
  const metal=new T.MeshPhongMaterial({vertexColors:true,shininess:27,specular:0x665331})
  const {sky,hands}=dial(root,metal)
  const bell=belfry(root,metal)
  const sides=[-1,1].map(s=>({s,...cabinet(root,metal,s),...warden(root,metal,s)}))
  root.userData.dynamic=true
  root.userData.tick=(_time,_dt,town)=>{
    const {hour,offset,open,step,salute,strike}=highkeepPhase(town)
    hands[0].rotation.z=-TAU*hour/12
    hands[1].rotation.z=-TAU*(hour%1)
    sky.rotation.z=-TAU*(hour-12)/24
    bell.rotation.z=.429*strike*Math.cos(offset*TAU)
    for(const {s,hinge,large,small,carriage,base,torso,arms} of sides){
      const beat=Math.sin(offset*TAU*2), sway=Math.cos(offset*TAU)
      hinge.rotation.y=s*open*2.63
      large.rotation.z=s*(TAU*hour/3+open*1.4)
      small.rotation.z=pi/11-large.rotation.z*(20/11)
      carriage.visible=open>.065
      carriage.position.z=.117+step*.189
      carriage.scale.z=.41+.59*step
      base.rotation.y=s*(-.21+step*(beat*.44-.1))
      torso.rotation.x=salute*.53
      torso.rotation.z=s*step*(.083*sway+salute*.137)
      for(const {arm,k,inside} of arms){
        arm.rotation.z=k*(inside?.05+step*(.84+.55*beat):-.28+step*(.28+.34*sway))
      }
    }
  }
  root.userData.tick(0,0)
  return root
}
