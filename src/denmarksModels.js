import * as T from 'three'
import {rng,Batch,TAU,PI,tint} from './geometry.js'
import {shaft,disk,hoop,facet,tip} from './underStone.js'
const {sin,cos,abs,hypot,max,min}=Math
const honey=0xffbc42,white=0xfff0c2,gold=0xe7ad54,iron=0x504858,wood=0x573820
const prism=new T.CylinderGeometry(.8,1,1,6)
const six=new T.CylinderGeometry(1,1,1,6)
const comb=new T.CylinderGeometry(1,1,1,6,1,true)
const hue=(h,s,l)=>new T.Color().setHSL((h+1)%1,s,l,T.SRGBColorSpace)
const colors={
  golem:[0x69574b,0x817574,0x48e1db],slime:[0x75412c,0xbd8a43,0xffb535],
  dragon:[0x3a2d3d,0x473e55,0xff6725],wolf:[0x635346,0x746b59,0xf5e8a3],
  spider:[0x413c52,0x66516d,0x9eddf9],wraith:[0x413e58,0x7b8296,0x87feec]
}
const blades=[0x539a48,0x2c8052,0x739642,0x8da034,0x61835b]
const bark=[0x493126,0x74523d,0x614230,0x734230]
function branch(m,a,c,height,s=.094){
  const {b,r}=m
  const [x,y,z]=a
  const knots=[a]
  let last=a
  for(let i=1;i<=5;i++){
    const f=i/5,next=[x+c*f+.16*sin(i*1.18),y+f*height,z+(r()-.5)*.26]
    b.beam(m.pick(bark),...last,...next,s*(1.8-f))
    if(i>=2){
      const side=i%2?-1:1
      const end=[last[0]+.29*side,last[1]+.29,last[2]-.09]
      b.beam(m.pick(bark),...last,...end,.056)
      b.beam(wood,...end,end[0]+.06*side,end[1]+.29,end[2]-.06,.032)
      b.beam(wood,...end,end[0]+.21*side,end[1]+.11,end[2]-.09,.022)
      for(let j=0;j<4;j++)b.rock(m.pick(blades),...end,.063,.156,.061,r()*TAU,.6,(r()-.51)*2)
    }
    knots.push(next)
    last=next
  }
  return h=>{
    const f=max(0,min(5,(h-y)*5/height)),j=min(4,Math.floor(f))
    return knots[j].map((v,i)=>v+(f-j)*(knots[j+1][i]-v))
  }
}
function silk(m){
  const {b,g,r,accent,depth}=m
  const silver=0xc3daf1
  const bough={}
  for(const s of [-1,1]){
    bough[s]=branch(m,[s*1.04,.05,-.24],s*.23,2.87+s*.17,.122)
    for(let j=0;j<6;j++){
      const y=.48+r()*.85,[x,,v]=bough[s](y),z=v+.142+r()*.076
      b.puff(0xb08572,x,y,z,.21,.052,.17)
      b.puff(0xedbc89,x,y+.015,z,.197,.05,.162)
    }
  }
  const cy=1.79,radial=14
  const spokes=Array.from({length:radial},(_,i)=>{
    const a=(i+.52)*TAU/radial
    const edge=1.15/max(abs(cos(a)),abs(sin(a)))
    return [edge*cos(a),edge*sin(a)*.97,(-.17+r()*.19)]
  })
  const point=(k,f)=>[spokes[k][0]*f,cy+spokes[k][1]*f,spokes[k][2]*f+.125*(1-f)]
  const limit=depth===2?.51:depth===1?.83:1
  for(let i=0;i<radial;i++){
    const angle=(i+.52)*TAU/radial
    const x=cos(angle)*1.1
    const end=abs(x)>.75?bough[Math.sign(x)](cy+1.06*sin(angle)):
      sin(angle)>0?bough[Math.sign(x)](3.1):[x,.16,.066]
    b.beam(silver,...point(i,0),...point(i,1),.012)
    b.beam(silver,...point(i,1),...end,.015)
    for(let j=1;j<=8;j++){
      const f=.032+j*.112
      if(f>limit&&r()>.3)continue
      const a=point(i,f),d=point((i+1)%radial,f)
      const mid=[(a[0]+d[0])*.5,(a[1]+d[1])*.5-.054*f,(a[2]+d[2])*.5-.03*f]
      shaft(g,0x9eb9ce,a,mid,.007)
      shaft(g,0x9eb9ce,d,mid,.007)
      if(r()<.42)facet(g,i%2?0xe6f7ff:accent,...mid,.024,.034,.024)
    }
  }
  // Patterned eggs wrapped in crossing bands of spun silk.
  for(let i=0;i<4-depth;i++){
    const x=(i-1.5)*.41,y=.46+.18*r(),z=.32+.28*r()
    b.puff(0x94b4c3,x,y,z,.174,.279,.168,i)
    for(let j=0;j<8;j++){
      const h=j/7-.5,w=.171*Math.sqrt(1-h*h*3)
      b.puff(j%2?silver:0x7c8faa,x,y+h*.48,z,w,.069,w,i,.104*sin(j),.226*cos(j))
    }
    const anchor=point(9+i,.53)
    b.beam(0xccdddd,x,y+.19,z,...anchor,.011)
  }
  // The tiny embroidered centre is a shed skin, still caught in the silk.
  const cc=0x3d2339
  b.puff(cc,0,cy+.08,.138,.179,.219,.139)
  b.puff(accent,0,cy+.088,.202,.131,.160,.106)
  for(let i=0;i<4;i++)for(const side of [-1,1]){
    const k=side*(.23+.04*cos(i*1.7)),v=cy-.21+i*.14
    b.beam(cc,0,cy+.05,.16,k,v,.26,.021)
    b.beam(cc,k,v,.26,k*1.56,v+(i<2?-.18:.21),.08,.015)
    facet(g,white,k,v,.26,.022)
  }
}
function shrine(m){
  const {b,g,r,depth,accent,light,drift}=m
  const brick=[0x584f6e,0x67587d,0x727095,0x847788]
  for(const s of [-1,1]){
    for(let j=0;j<6-(depth===2&&s===1?3:0);j++){
      const y=.34+j*.264
      b.box(m.pick(brick),s*.91,y,-.24,.484+j%2*.031,.258,.532,.066*(r()-.5))
      if(j===5||j===0){
        b.box(0xa4968e,s*.91,y+.119,-.24,.617,.071,.642)
        b.box(gold,s*.91,y+.045,-.24,.53,.046,.598)
      }
      b.box(0x35314b,s*.91,y,.038,.171,.183,.044)
      facet(g,light,s*.91,y,.064,.041,.072,.021)
    }
    if(depth<2||s===-1)tip(b,brick[3],s*1.046,2.02,-.24,.187,.42)
    for(let i=0;i<4;i++){
      const x=s*(.5+r()*.51),z=.17+.47*r()
      const h=.2+.23*r()
      b.cyl(white,x,h*.5+.144,z,.057,h,.057)
      facet(g,light,x,h+.2,z,.052,.101,.05)
    }
  }
  for(let i=-5;i<=5;i++){
    if(depth===2&&i>-2)continue
    const a=i*PI/11
    const x=sin(a)*.916,y=1.762+cos(a)*.916
    b.box(m.pick(brick),x,y,-.235,.258,i===0?.689:.487,.534,0,0,-a)
    b.box(i===0?gold:0x564765,x,y,.04,.178,.23,.069,0,0,-a)
    facet(g,accent,x,y,.082,.049,.091,.031)
    if(i===0||i===-3||i===3){
      tip(b,0x635881,x,y+.345,-.23,.097,.389)
      facet(g,light,x,y+.553,-.23,.049)
    }
    if(i%2===0){
      const len=3+Math.floor(r()*6)
      for(let j=0;j<len;j++)b.rock(m.pick(blades),x+sin(j*2.6)*.04,y-.053*j,.154,.053,.083,.041,j)
    }
  }
  // Broken moon dial suspended inside the ruin.
  if(depth<2){
    hoop(b,gold,0,1.37,-.174,.525,.027,44)
    hoop(g,light,0,1.37,-.174,.482,.013,42)
    for(let i=0;i<12;i++){
      const a=TAU*i/12
      shaft(b,white,[.501*sin(a),1.37+.501*cos(a),-.174],[.599*sin(a),1.37+.599*cos(a),-.174],.016)
    }
    for(let i=0;i<9;i++)drift.dot(i%2?accent:light,.194*cos(i*TAU/9),1.37+.22*sin(i*TAU/9),-.14,.039,.078,.039)
    drift.dot(white,0,1.37,-.14,.155,.284,.155)
  }
}
function hoard(m){
  const {b,g,drift,r,accent,light,depth}=m
  const sandstone=[0x635454,0x847262,0x968566,0xbfae87]
  // Slabs and basalt fragments surrounding a dislodged stone mask.
  for(let i=0;i<10;i++){
    const a=TAU*(i+.5)/10,x=1.03*sin(a),z=-1.04*cos(a)
    const h=(.55+r()*.54)*(.63+.46*cos(a))
    disk(b,m.pick(sandstone),x,.157+h*.5,z,.194,h)
    disk(b,0xb99962,x,.158+h,z,.235,.069)
    disk(g,accent,x,.196+h,z,.17,.032)
    if(cos(a)>.57&&depth<2)drift.dot(light,x,h+.582,z,.117,.262,.117)
  }
  const y=1.26-depth*.19
  b.box(0x4c4343,0,y,-.236,1.39,1.738,1.18,.08)
  for(let i=0;i<5;i++)b.box(m.pick(sandstone),0,y-.631+i*.312,-.187,1.481,.294,1.154,.057*sin(i))
  for(const s of [-1,1]){
    const x=.395*s
    b.box(0x332d32,x,y,.444,.591,.294,.165)
    b.box(sandstone[3],x,y+.237,.495,.697,.203,.254,0,0,s*.163)
    b.box(sandstone[2],x,y-.218,.475,.536,.181,.213,0,0,-s*.21)
    b.box(iron,s*.717,y,-.078,.318,1.08,.661)
    disk(b,gold,s*.73,y+.553,-.073,.312,.104)
    if(depth<2)g.box(light,x,y,.541,.399,.061,.046)
    b.box(0x6b5d51,s*.234,y-.638,.49,.398,.179,.229)
    for(let j=0;j<3;j++)b.box(gold,s*.704,y+.733+j*.123,-.222,.161,.053,.459)
  }
  b.box(0xb3a183,0,y-.025,.651,.186,.571,.21)
  b.box(0x483939,0,y-.44,.49,.732,.077,.134)
  disk(b,gold,0,y+.852,-.177,.731,.094)
  disk(b,iron,0,y+.97,-.177,.683,.145)
  for(let i=0;i<7;i++){
    const a=TAU*i/7,x=.507*sin(a),z=.498*cos(a)-.172
    b.pole(0xb39662,x,y+1.142,z,.097,.37,.092)
    facet(g,accent,x,y+1.389,z,.067,.12,.067)
  }
  if(depth<2)drift.dot(light,0,y+1.63,-.161,.253,.481,.257)
}
function amber(m){
  const {b,g,drift,r,accent,light,depth}=m
  // Open tubes with thick rims closely interlock on a hexagonal lattice.
  for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
    const x=(i+.5*j)*.479,z=j*.416
    if(hypot(x,z)>1.08||depth===2&&r()>.61)continue
    const h=.25+(1.073-z)*(1.24-abs(x)*.53)*(.62+.39*r())*(1-depth*.27)
    const c=m.pick([0xa7561c,0xbb6b22,0xd98536,0x753b30])
    b.shape(prism,c,x,.125+h*.5,z,.276,h,.276)
    b.shape(comb,0x77411b,x,h+.172,z,.232,.172,.232)
    b.shape(comb,0xeaae5a,x,h+.209,z,.211,.096,.211)
    g.shape(six,accent,x,h+.202,z,.212,.051,.212)
    for(let q=0;q<6;q++){
      const a=TAU*q/6,u=TAU*(q+1)/6
      shaft(b,gold,[x+.234*sin(a),h+.251,z+.234*cos(a)],[x+.234*sin(u),h+.251,z+.234*cos(u)],.029)
    }
    if(r()>.34){
      const w=.082+r()*.118
      const y=h+.33+r()*.53
      drift.puff(light,x,y,z,w)
      drift.puff(white,x-w*.52,y+w*.31,z+w*.762,w*.179)
      g.puff(honey,x,h+.23,z,.137,.101,.137)
    }
    if(i%2===0)b.puff(0xffbf35,x,h+.113,z+.202,.035,.152,.039)
  }
}
function ribs(m){
  const {b,g,depth,r,light}=m
  const bone=[0xd5be91,0xd2b889,0xb8a177,0xe3d3a8]
  b.puff(0x443328,0,.413,-.142,.915,.671,.988)
  for(let i=0;i<18;i++){
    const a=r()*TAU,w=.52+r()*.35
    b.rock(m.pick(blades),w*sin(a),.72+.287*r(),w*cos(a),.41,.184,.4)
  }
  // A broken rib cage arches out of the slope on both sides of the burrow.
  for(let i=0;i<6;i++){
    const z=-1+i*.311,top=1.71-.107*abs(2-i)-.13*depth
    const point=(s,j)=>[s*(1.017*cos(j*PI/14)+.103),.129+top*sin(j*PI/14),z-.036*j]
    for(const s of [-1,1]){
      let p=point(s,0)
      for(let j=1;j<=6;j++){
        const next=point(s,j)
        b.beam(m.pick(bone),...p,...next,.127-.009*j)
        b.rock(m.pick(bone),...p,.13-.008*j,.123-.007*j,.121-.009*j)
        p=next
      }
    }
    b.puff(bone[0],0,top+.1,z-.215,.279,.131,.281)
    tip(b,bone[1],0,top+.243,z-.15,.119,.291)
  }
  b.puff(0x271e21,0,.451,.89,.395,.362,.207)
  b.puff(bone[3],0,1.461,.73,.67,.529,.513)
  b.rock(bone[2],0,1.19,1.023,.398,.36,.322)
  for(const s of [-1,1]){
    b.puff(0x31282a,s*.318,1.487,1.069,.192,.247,.19)
    if(depth===0)facet(g,light,s*.312,1.441,1.27,.088,.058,.036)
    b.beam(bone[0],s*.441,1.608,.776,s*.93,2.039,.646,.131)
    b.beam(bone[2],s*.93,2.039,.646,s*1.034,2.485,.581,.092)
    b.beam(bone[3],s*.757,1.91,.696,s*.677,2.227,.677,.072)
    b.rock(0x47302c,.124*s,1.178,1.298,.051,.066,.081)
    b.beam(white,s*.246,1.043,1.202,s*.212,.777,1.283,.069)
    for(let i=0;i<5;i++)facet(g,light,s*.413,.422+r()*.426,.994,.021)
  }
}
function nest(m){
  const {b,g,r,accent,light,depth}=m
  const coals=[0x302f3f,0x272936,0x503842,0x59393a]
  // A crown of fresh obsidian, hot at the feet, cool and glassy at the tips.
  for(let i=0;i<19;i++){
    const a=TAU*i/19,x=1.056*sin(a),z=1.056*cos(a)
    const h=(.163+r()*.286+1.8*(1-cos(a))*.5)*(1-depth*.27)
    b.shape(prism,m.pick(coals),x,.142+h*.5,z,.17,h,.157,a,.212)
    b.shape(spike,m.pick(coals),1.22*sin(a),.142+h*1.071,1.22*cos(a),.161,.36,.149,a,.201)
    if(cos(a)<.12)shaft(g,0xf77422,[x,.19,z],[x*.99,h*.77,z*.984],.023)
  }
  for(let i=0;i<62;i++){
    const a=TAU*r(),w=.761+r()*.217,y=.332+r()*.334
    const p=q=>[w*sin(q),y+.09*cos(q*5),w*cos(q)]
    shaft(b,m.pick(bark),p(a),p(a+.852),.058)
  }
  for(let i=0;i<39;i++){
    const a=TAU*r(),w=.718*r()
    g.rock(i%2?accent:light,w*sin(a),.277,w*cos(a),.138,.09,.14)
  }
  if(depth<2)for(let i=0;i<3;i++){
    const x=(i-1)*.419,z=i===1?.397:-.17
    b.puff(i===1?0x4c3647:0x593837,x,.818,z,.391,.54,.376)
    for(let j=0;j<6;j++){
      const f=j/6,a=TAU*f,w=.295
      g.dot(light,x+w*sin(a),.804,z+w*cos(a),.119,.209,.129)
      b.puff(0xb96239,x+.29*sin(a),.976,z+.29*cos(a),.119,.119,.119)
    }
    facet(g,honey,x,1.303,z,.113,.1,.11)
  }
}
const spike=new T.CylinderGeometry(0,1,1,6)
const models={dragon:nest,spider:silk,slime:amber,wolf:ribs,wraith:shrine,golem:hoard}
// Remnants persist even in the last stage, after every wall has fallen.
function remnant(m){
  const {b,g,accent,creature}=m
  const k=creature.species
  if(k==='spider'){
    for(let i=0;i<3;i++){
      const x=(i-1)*.41,h=i===1?.67:.42
      b.pole(wood,x,h*.5,-.16,.108,h,.113)
      b.puff(0xaed9de,x,h,-.16,.176,.22,.171)
      for(let j=0;j<4;j++)b.puff(0x738ca1,x,h-.094+.061*j,-.16,.173,.033,.173,i,.15)
    }
  }else if(k==='wolf'){
    for(let i=-2;i<=2;i++){
      const x=i*.329
      b.beam(0xe3cc9e,x-.1,-.1,.176,x,.81-.11*abs(i),.15,.091)
      b.beam(0xd2b889,x,.81-.11*abs(i),.15,x,.958-.11*abs(i),-.13,.065)
    }
  }else if(k==='golem'||k==='wraith'){
    for(let i=-1;i<=1;i++){
      const x=.43*i,h=i===0?.93:.53
      b.box(colors[k][1],x,h/2,-.19,.414,h,.387)
      b.box(gold,x,h-.088,-.19,.428,.052,.402)
      facet(g,accent,x,h-.23,.003,.075,.116,.036)
    }
  }else for(let i=-2;i<=2;i++){
    const x=.354*i,z=-.17+.127*cos(i*4),h=.792-.156*abs(i)
    b.shape(prism,colors[k][1],x,h*.47,z,.21,h,.21)
    if(k==='slime')g.shape(six,accent,x,h,z,.16,.08,.16)
    else b.shape(spike,colors[k][0],x,h+.146,z,.163,.373,.163)
  }
}
function response(m,state){
  const {b,g}=m
  if(state==='friendly'){
    for(const side of [-1,1]){
      const x=side*.78,z=.94
      b.cyl(wood,x,.523,z,.049,1.054,.049)
      b.cyl(gold,x,.936,z,.123,.066,.123)
      g.cyl(honey,x,1.04,z,.087,.196,.087)
      tip(b,0x38514b,x,1.225,z,.176,.205)
      b.puff(gold,x,1.369,z,.038)
    }
    disk(b,wood,0,.205,1.235,.275,.163)
    disk(b,0xca7f4e,0,.284,1.235,.321,.097)
    for(let j=0;j<6;j++)b.puff(j%2?0xffdb7d:0xc64135,.161*sin(j),.393,1.235+.153*cos(j),.091)
  }else if(state==='raided'){
    let last=null
    for(let i=-4;i<=4;i++){
      const x=1.35*sin(i*.251),z=1.35*cos(i*.251),h=.471+.067*sin(i*9.543)
      b.pole(wood,x,h*.5,z,.058,h,.058)
      b.pole(0xcd9b66,x,h+.049,z,.047,.121,.046)
      tip(b,0xd8ac77,x,h+.148,z,.039,.091)
      if(last)shaft(b,0xad7a40,last,[x,h*.71,z],.031)
      last=[x,h*.71,z]
      if(i%2===0)b.box(0xd44838,x,h-.11,z+.063,.123,.229,.031,i*.251,0,-.069)
    }
  }
}
function glade(m,site,world){
  const {b,g,r,accent,depth}=m
  const {x,y,z,size}=site
  const [dark,earth]=colors[m.creature.species]
  const ground=(u,v)=>(world.map.height(x+(u*site.v+v*site.u)*size,z+(v*site.v-u*site.u)*size)-y)/size
  const wild=depth>=2
  // Follow local relief, including the change of grade on the western bank.
  for(let i=0;i<63;i++){
    const a=i*2.4,d=1.333*Math.sqrt(i/63),u=d*sin(a),v=d*cos(a)
    const h=ground(u,v),w=max(.164,d*.29)
    const c=wild?m.pick([0x536c3d,0x66734a,0x5e6754]):r()<.38?dark:earth
    const high=depth===3?h+.032:max(h+.053,.181-.106*d)
    const low=min(-.07,h-.16)
    b.rock(tint(c,.77+.32*r()),u,(high+low)/2,v,w,(high-low)*.69,w,r()*TAU)
  }
  if(depth!==3){
    b.rock(earth,0,-.142,0,1.202,.38,1.078)
    b.cyl(dark,0,.057,0,.951,.167,.948)
  }
  const flowerMix=[accent,white,0xffdc7e,0xf09598,0xe4e8fe]
  for(let i=0;i<(wild?61:26);i++){
    const a=i*2.4,d=depth===3?1.55*Math.sqrt(r()):.981+.446*r()
    const u=d*sin(a),v=d*cos(a),h=ground(u,v)+.057
    for(let j=0;j<3;j++){
      const c=wild?m.pick(blades):m.pick([0x364244,0x3b564e,0x557a56,0x526839])
      const b1=a+j*2.1
      b.dot(c,u+.069*sin(b1),h+.082,v+.069*cos(b1),.061,.22,.064,b1,.892)
    }
    if(wild||r()<.17){
      const dy=.26+.171*r()
      const col=m.pick(flowerMix)
      b.beam(0x38562c,u,h-.119,v,u,h+dy,v,.011)
      for(let j=0;j<5;j++){
        const q=TAU*j/5
        b.dot(col,u+.073*sin(q),h+dy,v+.073*cos(q),.053,.038,.083,q,-.156)
      }
      b.dot(honey,u,h+dy+.02,v,.056,.052,.06)
    }
    if(i%5===0)g.dot(accent,u,h+.107,v,.028,.05,.039)
  }
}
function flecks(m,parent,site){
  const {r,accent,depth}=m
  const count=depth>1?11:29
  const geometry=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(new Float32Array(count*3),3)
  geometry.setAttribute('position',pos)
  const points=new T.Points(geometry,new T.PointsMaterial({size:1.95,color:accent,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.79}))
  points.frustumCulled=false
  const pieces=Array.from({length:count},()=>[r()*TAU,.14+r()*.33,.279+r()*1.023])
  parent.add(points)
  return (time,night)=>{
    for(let i=0;i<count;i++){
      const [a,k,d]=pieces[i],q=a+time*k,f=.5+.5*sin(a+time*k*1.493)
      pos.setXYZ(i,site.size*d*sin(q),site.size*(.238+f*(depth>=2?.91:2.24)),site.size*d*cos(q))
    }
    pos.needsUpdate=true
    points.material.opacity=.44+.47*night
  }
}
export function denModel(root,row,world){
  const {creature,c,stage,state}=row,site=root.userData.site
  const r=rng(world.map.seed+'|'+c.name+'|'+c.visits)
  const gene=creature.genome
  const light=hue(gene.hue,.79,.61)
  const accent=new T.Color(colors[creature.species][2]).lerp(light,.28)
  const b=new Batch(),g=new Batch(),drift=new Batch()
  const m={b,g,drift,r,accent,light,depth:stage,creature,pick:xs=>xs[Math.floor(r()*xs.length)]}
  glade(m,site,world)
  if(stage<3)models[creature.species](m)
  else remnant(m)
  if(stage===1)response(m,state)
  const mesh=b.mesh()
  world.materials?.apply(mesh.material,'stone')
  root.add(mesh)
  const lightMesh=g.mesh(new T.MeshLambertMaterial({vertexColors:true,emissive:accent,emissiveIntensity:.29}),false)
  root.add(lightMesh)
  const floating=drift.p.length?drift.mesh(new T.MeshLambertMaterial({vertexColors:true,emissive:accent,emissiveIntensity:.44}),false):null
  if(floating)root.add(floating)
  const angle=site.yaw+r()*.15-.071
  for(const o of root.children){
    o.scale.setScalar(site.size)
    o.rotation.y=angle
  }
  const flutter=stage<3?flecks(m,root,site):null
  return (time,night)=>{
    lightMesh.material.emissiveIntensity=.26+.34*night+.08*sin(time*1.81)
    if(floating){
      floating.position.y=site.size*.094*sin(1.84*time+gene.individual*TAU)
      floating.material.emissiveIntensity=.34+.37*night+.24*sin(time*1.678)
    }
    flutter?.(time,night)
  }
}
