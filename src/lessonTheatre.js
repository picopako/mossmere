// Re-stage a recorded lesson, using the two resident models and the very
// same seeded miniature that appears at the foot of the tower in town.
import * as T from 'three'
import {makePerson} from './actors.js'
import {PI,TAU,Mason,shaft,hoop,tip,disk,brass,bronze,gold,sphere,flowers,book,candle,jar} from './insideKit.js'
import {makeCraft} from './spellcraft.js'
import {castSeed} from './threads.js'
import {magicSchool} from './magicSchool.js'
import {smooth} from './geometry.js'

const {cos,sin}=Math
const courts={
 Greenweaving:{stone:0x969378,metal:0x53563b,tile:0x3d6c55,gem:0xcbda7c,anchor:[3.45,5.94,17.44]},
 Hearthsong:{stone:0xb87b4c,metal:0x62331f,tile:0x942f21,gem:0xffba5f,anchor:[-6.29,5.29,17.41]},
 Tidecalling:{stone:0x93afad,metal:0x377574,tile:0x185269,gem:0x90f3fc,anchor:[4.95,5.19,18.42]},
 Starlore:{stone:0x585673,metal:0x332b4f,tile:0x282a47,gem:0xedbaff,anchor:[-1.51,7.67,17.4]}
}

export function lessonCast(town){
 const row=town.events.find(e=>e.lesson&&e.time<=town.time+1e-7&&town.time-e.time<1/12)
 if(!row)return null
 const pupil=town.people.find(p=>p.id===row.personId),teacher=town.people.find(p=>p.id===row.otherId)
 const school=magicSchool(row)
 if(!pupil||!teacher||!school)return null
 return {row,school,pupil,teacher}
}

// The parapet is deliberately low. The original valley, weather and skyline
// are in the background, seen from a different gallery in each court.
function terrace(m,school){
 const {b,r}=m,{metal,stone,tile,gem}=courts[school]
 b.box(metal,0,-.164,.67,8.6,.21,5.01)
 for(let i=-8;i<=8;i++)for(let j=-3;j<7;j++){
  const c=Math.abs(i)===4||j===2||j===-2?tile:stone
  b.box(m.tone(c,.7,.48),.49*i,-.057,.489*j,.482,.114,.481)
 }
 for(const rad of [.93,.985])hoop(b,brass,0,.008,0,rad,.011,64,true)
 for(let i=0;i<32;i++){
  const a=TAU*i/32
  b.box(i%4?bronze:gold,.961*sin(a),.014,.961*cos(a),.025,.015,i%4?.054:.118,a)
 }
 for(const h of [.072,.342]){
  b.box(metal,0,h,-1.34,7.54,.124,.32)
  b.box(brass,0,h+.041,-1.217,7.54,.02,.09)
  b.box(stone,0,h+.081,-1.34,7.54,.042,.372)
 }
 for(let i=-15;i<=15;i++){
  disk(b,m.tone(stone),.24*i,.209,-1.34,.051,.216)
  sphere(b,brass,.24*i,.217,-1.34,.063,.045,.063)
 }
 for(const q of [-1,1]){
  const x=q*2.18,z=-.843
  disk(b,metal,x,.187,z,.235,.371)
  for(const y of [.078,.337,.4])disk(b,brass,x,y,z,.261,.04)
  if(school==='Greenweaving'){
   const pos=j=>[x+.121*sin(j*.59),.411+j*.117,z+.083*cos(j*.59)]
   for(let j=0;j<19;j++){
    const [X,y,Z]=pos(j)
    shaft(b,0x664b2b,[X,y,Z],pos(j+1),.093-j*.003)
    for(let k=0;k<6;k++){
     const a=k*TAU/6+r()*.54,d=.16+r()*.201,t=[X+d*sin(a),y+.17*r(),Z+d*cos(a)]
     shaft(b,0x576032,[X,y,Z],t,.012)
     b.rock(m.pick([0x709447,0x44703e,0x457557,0x9ea34e]),...t,.065,.135,.046,a,.95)
     if(r()<.25)sphere(b,m.pick([0xffcfb5,0xe47c8a,0xffefe9]),...t,.057)
    }
   }
   flowers(m,x,.394,.57,1.35,0xfce2ae)
   disk(b,metal,x,.186,.57,.214,.386)
   flowers(m,q*1.641,.443,-1.34,.75)
  }else if(school==='Hearthsong'){
   b.box(metal,x,1.517,z,.23,2.24,.238)
   for(let j=0;j<13;j++){
    const Y=.53+.147*j
    b.box(brass,x,Y,z,.265,.033,.267)
    b.box(tile,x,Y+.078,z+.13,.092,.09,.04,0,0,PI/4)
    b.box(gold,x,Y+.078,z+.151,.047,.047,.044,0,0,PI/4)
   }
   for(let j=0;j<3;j++){
    const X=x-q*(.28+.23*j),Y=1.43+j*.294
    shaft(b,bronze,[x,Y+.11,z],[X,Y+.13,z],.023)
    shaft(b,bronze,[X,Y+.13,z],[X,Y,z],.012)
    disk(m.g,gem,X,Y-.095,z,.087,.185)
    for(const y of [Y,Y-.18])disk(b,brass,X,y,z,.116,.044)
    tip(b,bronze,X,Y+.043,z,.118,.082)
    for(const s of [-1,1])shaft(b,bronze,[X+s*.068,Y,z+.052],[X+s*.068,Y-.19,z+.052],.01)
    sphere(b,gold,X,Y-.228,z,.033)
   }
   for(let j=0;j<5;j++)candle(m,q*(1.051+j*.217),.444,-1.34,.6+r()*.93,j%2===0)
  }else if(school==='Starlore'){
   disk(b,metal,x,.824,z,.094,.838)
   for(let j=0;j<6;j++)disk(b,j%2?brass:bronze,x,.487+.118*j,z,.11,.045)
   const Y=1.713
   for(let j=0;j<3;j++)m.at(x,Y,z,j*1.03,()=>hoop(b,j===0?gold:brass,0,0,0,.454+j*.032,.019))
   shaft(b,gold,[x,Y-.51,z],[x,Y+.51,z],.012)
   sphere(m.g,gem,x,Y,z,.102)
   for(let j=0;j<11;j++){
    const a=j*TAU/11
    sphere(b,gold,x+sin(a)*.454,Y+cos(a)*.454,z,.031)
   }
   for(let j=0;j<4;j++)book(m,q*1.743,.445+j*.081,-1.34,.492,.262,.077)
  }else{
   // Tapered fluted stone and strands of seed pearls.
   disk(b,stone,x,1.469,z,.159,2.146)
   for(let j=0;j<12;j++){
    const a=TAU*j/12
    disk(b,m.tone(stone),x+.145*sin(a),1.452,z+.145*cos(a),.035,2.201)
   }
   for(const y of [.448,2.33,2.445])disk(b,metal,x,y,z,.225,.096)
   for(let j=0;j<3;j++){
    let prev=[x,2.183,z]
    for(let k=1;k<=23;k++){
     const a=PI*k/23
     const p=[x-q*(.145+j*.107)*sin(a),2.183-(.312+j*.21)*(1-cos(a)),z+.156*sin(a)]
     shaft(b,brass,prev,p,.01)
     sphere(b,k%3?0xffe9d7:gem,...p,.026)
     prev=p
    }
   }
   jar(m,q*1.675,.444,-1.34,1.341,tile)
   jar(m,q*1.948,.444,-1.25,.746,stone)
  }
 }
}

export function lessonTheatre(world){
 const scene=lessonCast(world.town)
 if(!scene)return null
 const {pupil,teacher,school,row}=scene,{anchor,gem}=courts[school]
 const root=new T.Group(),seed=castSeed(world.town,row)
 root.name=school+' gallery'
 root.position.set(...anchor)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.74,metalness:.12})
 const lit=new T.MeshBasicMaterial({vertexColors:true})
 const m=new Mason({seed,glows:[]},root,'gallery')
 terrace(m,school)
 root.add(m.b.mesh(mat,false))
 if(m.g.p.length)root.add(m.g.mesh(lit,false))
 const fx=makeCraft(school,seed,true)
 root.add(fx.root)
 const shadow=new T.MeshBasicMaterial({color:0x211615,transparent:true,opacity:.32,depthWrite:false})
 const figures=[teacher,pupil].map((p,i)=>{
  const q=i?1:-1
  const a=makePerson(p,world.town.seed)
  a.userData={...a.userData,key:'person:'+p.id,kind:'person',id:p.id,person:p}
  a.scale.setScalar(1.22)
  a.position.set(q*1.243,.006,.019)
  const shade=new T.Mesh(new T.CircleGeometry(.25,30),shadow)
  shade.rotation.x=-PI/2
  shade.position.set(a.position.x,.009,a.position.z)
  shade.scale.y=.692
  root.add(a,shade)
  return a
 })
 const key=new T.PointLight(0xffe6bf,3.7,4.8,1.69);key.position.set(-.21,1.85,1.39)
 const rim=new T.PointLight(gem,3.1,3.7,1.73);rim.position.set(.15,1.33,-.42)
 root.add(key,rim)
 world.scene.add(root)
 const start=world.visualTime
 function update(time){
  const t=Math.max(0,time-start)*.93
  fx.update(t)
  const age=(t+.4)%10.1,watch=smooth(.31,2.3,age)*(1-smooth(6.9,9.1,age))
  rim.intensity=.68+watch*(2.34+.39*sin(5.1*t))
  for(const [i,actor] of figures.entries()){
   const dir=i?1:-1
   actor.userData.animate(t,false)
   actor.rotation.y=-dir*(.712+.069*sin(t*1.7+i))
   const face=actor.getObjectByName('Head')
   face.rotation.x+=.24-.44*watch
   face.rotation.y-=dir*.251
  }
 }
 update(start)
 return {root,figures,update,title:school+' · '+pupil.name.split(' ')[0]+' & '+teacher.name.split(' ')[0],kind:'lesson',row,school,fx,dispose(){
  root.removeFromParent()
  fx.dispose()
  const meshes=new Set()
  root.traverse(o=>{if(o.geometry)meshes.add(o.geometry)})
  for(const g of meshes)g.dispose()
  mat.dispose();lit.dispose();shadow.dispose()
 }}
}
