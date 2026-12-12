// Repairs are keyed to the expedition ledger. A replay opened on a later day
// builds directly in that condition. The people and the renderer use the same
// survey and recovery records, without a second simulation clock.
import {TAU,PI,rng} from './geometry.js'
import {entry,treasuryDoor} from './chamberWalks.js'
import {sin,cos,abs,brass,gold,bronze,ink,pale,ash,lapis,warm,shaft,hoop,disk,tip,facet} from './underStone.js'

const oak=0x8b5030,ebony=0x472b2d,plum=0xa34f59
const sides=[-1,1]
export function relic(m,name,x,y,z,draw,update){
 const refresh=(o,time)=>update(o,m.world.town?.depths?.chambers?.find(c=>c.id===m.root.userData.id)??{},time)
 const o=m.mobile(x,y,z,draw,refresh)
 o.name=name
 refresh(o,0)
 return o
}
function tapestry(b,x,z,w,l,c){
 b.box(c,x,.017,z,w,.024,l)
 for(const q of sides){
  b.box(brass,x+q*(w*.5-.076),.033,z,.068,.013,l-.075)
  b.box(bronze,x+q*(w*.5-.147),.034,z,.024,.013,l-.136)
  b.box(brass,x,.033,z+q*(l*.5-.076),w-.088,.012,.051)
  for(let k=0;k<16;k++)b.box(0xc99856,x+(k-7.5)*w/16,.023,z+q*(l*.5+.048),w/20,.02,.113)
 }
 for(let k=0;k<7;k++){
  const u=z+(k-3)*l/8
  b.box(brass,x,.032,u,.24,.016,.24,PI*.25)
  b.box(c,x,.045,u,.156,.014,.156,PI*.25)
  for(const q of sides)b.box(0xcf9361,x+q*w*.314,.04,u,.085,.012,.085,PI*.25)
 }
}
function pendant(m,x,y,z,len,col){
 const {b,g}=m
 shaft(b,brass,[x,y,z],[x,y-len,z],.023)
 disk(b,bronze,x,y-len,z,.179,.108)
 disk(b,brass,x,y-len-.417,z,.137,.081)
 facet(g,col,x,y-len-.231,z,.177,.286,.177)
 for(const q of sides)shaft(b,brass,[x+.16*q,y-len,z],[x+.119*q,y-len-.414,z],.023)
 m.light(x,y-len-.25,z,col,3.285,2.75,.807)
}
// Two standards go up at different stages of the first expedition. The
// weighted hem stays clear of the stone sentries, even when it swings.
function standards(m){
 for(const q of sides)relic(m,'Guild standard '+q,3.499*q,0,.37,(b,g)=>{
  const cloth=q<0?0x9d293b:0x246b80
  disk(b,ash,0,.115,0,.305,.232)
  shaft(b,bronze,[0,.218,0],[0,3.64,0],.068)
  shaft(b,brass,[0,3.359,0],[-q*1.31,3.359,0],.052)
  facet(b,gold,0,3.675,0,.132,.318,.132)
  for(let i=0;i<11;i++){
   const x=-q*(.129+.107*i),z=.073*sin(i*.843),h=1.723-.077*abs(i-5)
   b.box(i===0||i===10?gold:cloth,x,3.33-h*.5,z,.127,h,.061)
   b.box(brass,x,3.363-h,z,.117,.102,.084)
   b.box(gold,x,3.143,z,.129,.044,.089)
   if(i>1&&i<9)b.box(brass,x,2.598,z+.044,.122,.077+.158*(3-abs(i-5)),.057)
  }
  facet(g,0xffd777,-q*.661,2.605,.147,.137,.198,.091)
 },(o,c,t)=>{
  o.visible=q<0?!!c.explored:!!c.recovered
  o.rotation.y=q*(.167+.127*sin(t+q))
 })
}
// The surveyors divert the well across the lower lip of the island. An
// undershot wheel and a pair of trestles appear once the chalice is back.
function mill(m){
 const x=-2.735,z=1.812,y=1.233
 const depth=(m.world.abyss??-4.65)-m.root.position.y
 relic(m,'Mill race',x,0,z,(b,g)=>{
  for(const q of sides){
   b.box(0x795138,-.165,.211,q*.405,3.242,.356,.107)
   for(const end of sides)b.beam(oak,.664*end,.01,.51*q,0,y,.51*q,.103)
   b.box(bronze,0,y,.51*q,.318,.287,.18)
  }
  shaft(b,brass,[0,y,-.705],[0,y,.705],.089)
  b.box(oak,-.184,.091,0,3.198,.145,.854)
  for(let i=0;i<9;i++){
   const p=t=>[-1.774-t*.738,.243+t*t*(depth-.243),(i-4)*.078+.046*t*cos(i)]
   const c=[0x3ca9a9,0x78d4c5,0x317b93][i%3]
   g.box(c,-.162,.239,0.078*(i-4),3.241,.052,.088)
   for(let j=0;j<9;j++)shaft(g,c,p(j/9),p((j+1)/9),.048)
  }
 },(o,c)=>{o.visible=!!c.recovered})
 relic(m,'Waterwheel',x,y,z,(b,g)=>{
  for(const q of sides){
   hoop(b,oak,0,0,.252*q,.951,.092,30)
   hoop(b,brass,0,0,.324*q,.956,.028,30)
   for(let j=0;j<8;j++){
    const a=TAU*j/8
    b.beam(bronze,0,0,.253*q,.917*sin(a),.917*cos(a),.253*q,.062)
    b.dot(gold,.952*sin(a),.952*cos(a),.343*q,.041,.041,.046)
   }
  }
  for(let j=0;j<18;j++){
   const a=TAU*j/18
   b.box(oak,1.045*sin(a),1.045*cos(a),0,.083,.31,.692,0,0,-a)
   b.box(brass,1.166*sin(a),1.166*cos(a),0,.097,.051,.711,0,0,-a)
  }
  // The buckets on the lower rim travel from the bowl to the spill.
 },(o,c,t)=>{o.visible=!!c.recovered;o.rotation.z=-.728*t})
}
// An explorer's station takes shape over the course of repeated descents.
function stair(m,r){
 standards(m)
 const {b}=m
 const stripe=m.pick([0x366361,0xa33a33,0x2f5f80])
 const w=2.36+.27*r(),s=1.767+.227*r()
 const z=-2.72,x=-1.141*entry('gate',m.world).side
 // A velvet runner ends at the brass seal. An inlaid border leads up from
 // the carved steps, underneath the party and through the pointed arch.
 tapestry(b,0,.749,1.541,5.321,0x6a2840)
 for(let j=0;j<11;j++){
  const h=-.11-.248*j,d=3.364+.361*j
  b.box(0x782a39,0,h,d,1.227,.023,.361)
  b.box(0x651f30,0,h-.125,d+.181,1.227,.251,.036)
  for(const q of sides){
   b.box(brass,.532*q,h+.017,d,.058,.023,.361)
   b.box(brass,.532*q,h-.125,d+.206,.059,.251,.024)
  }
 }
 // Bell hanger above the rear stair, with a weighted rope and clapper.
 m.at(x,0,0,0,()=>{
  for(const q of sides){
   b.box(ebony,q*1.26,2.15,z,.22,4.33,.22)
   b.beam(oak,q*1.26,3.25,z,0,4.98,z,.136)
   b.beam(ebony,q*1.27,3.14,z,q*1.26,2.21,z+.794,.104)
   b.box(brass,q*1.26,3.412,z,.254,.121,.258)
  }
  b.box(oak,0,4.182,z,3.135,.208,.269)
  b.box(brass,0,4.196,z+.149,2.924,.044,.034)
  m.light(0,3.269,z+.613,0xffab64,2.876,2.718,.45)
 })
 relic(m,'Bell of the first descent',x,4.13,z,(b)=>{
  shaft(b,brass,[0,0,0],[0,-.87,0],.061)
  facet(b,gold,0,-.92,0,.149,.176,.149)
  for(let i=0;i<8;i++){
   const u=i/7
   disk(b,i===7?brass:0x855635,0,-.12-u*.675,0,.245+.282*(u**2),.101)
  }
  disk(b,gold,0,-.31,0,.285,.04)
 },(o,c,t)=>{o.rotation.z=c.occupants?.length ? .45*sin(2.49*t) : .028*sin(t)})
 relic(m,'Canvas over the explorers’ table',x,0,z,(b,g)=>{
  for(const q of sides){
   const x=q*w*.5
   for(const side of sides)b.box(ebony,x,1.072,side*s*.5,.133,2.14,.133)
   b.box(oak,x*.673,.72,0,.17,1.35,.17)
   for(let i=0;i<9;i++){
    const u=i/8
    b.box(i%2?stripe:0xd3b780,x*.55,2.201,(u-.5)*s,w*.661,.08,s*.128,0,0,-q*.367)
    b.box(i%2?stripe:0xe9c989,x*1.14,1.849,(u-.5)*s,.064,.222+.064*(i%2),s*.127)
   }
  }
  b.box(oak,0,.774,0,w*.72,.14,.816)
  b.box(0xffdeaf,0,.856,0,1.36,.019,.74,.117)
  for(let i=0;i<8;i++)b.box(0x794621,(i-3)*.124,.869,sin(i)*.138,.16,.012,.036,.58*sin(i))
  for(let i=0;i<3;i++)g.dot(warm,.664+i*.086,1.04,.11-i*.118,.038,.156,.038)
 },(o,c)=>{o.visible=c.visits>=3})
 // Each journey leaves another little ribbon tied to the left-hand stair.
 for(let k=0;k<6;k++)relic(m,'Traveller’s ribbon '+(k+1),-1.436+.039*k,-.01-k*.244,3.467+k*.36,b=>{
  b.box(k%2?stripe:plum,-.113,-.154,0,.163,.446,.112,0,.31,.26)
  b.box(gold,-.155,-.284,.013,.18,.038,.131,0,.31,.26)
 },(o,c)=>{o.visible=(c.visits||0)>=1+k*2})
}
function well(m,r){
 mill(m)
 const {b}=m
 const y=2.34+.89*r(),n=3+Math.floor(2*r()),width=3.49/n
 // The missing arches on the left of the spring have a surviving aqueduct
 // on the high bank. Three glazed spillways feed the turquoise basin.
 const x0=-.968,z=-2.637
 for(let i=0;i<=n;i++){
  const x=x0-1.74+width*i
  b.box(m.tone(0x638986),x,y*.48,z,.254,y,.431)
  b.box(m.tone(pale),x,.143,z,.428,.288,.586)
  b.box(brass,x,y-.213,z,.332,.116,.538)
  if(i<n)m.arch(x+width*.5,y-.164,z,width,.576,.158,.385,0x709f98)
 }
 b.box(ash,x0,y+.436,z,3.92,.19,.715)
 b.box(0x71b8a8,x0,y+.547,z,3.82,.061,.612)
 for(const q of sides)b.box(m.tone(0xb9b59e),x0,y+.611,z+q*.356,3.93,.283,.117)
 for(let k=-1;k<2;k++){
  const x=x0+k*.824
  b.box(bronze,x,y+.482,z+.354,.387,.397,.618)
  b.box(ink,x,y+.484,z+.683,.287,.263,.085)
  const H=y+.52
  relic(m,'Falling spring water '+k,x,0,z+.711,(b,g)=>{
   for(let j=0;j<5;j++){
    const p=u=>[(j-2)*.046,H-(H-.433)*u*u,(.989+.054*j)*u]
    for(let i=0;i<16;i++)shaft(g,[0x4bafb4,0x338a9b,0x90e0dd,0x287389,0x61ced0][j],p(i/16),p((i+1)/16),.029)
   }
  },(o,c)=>{o.visible=k===0||!!c.explored})
  for(let j=0;j<2;j++)relic(m,'Spray',x,.52,z+1.729,(b,g)=>{
   for(let i=0;i<7;i++)facet(g,0x9eecec,(r()-.5)*.46,r()*.21,(r()-.5)*.37,.022+r()*.029)
  },(o,c,t)=>{o.visible=k===0||!!c.explored;o.position.y=.51+.19*abs(sin(t*5.3+j*2.19+k))})
 }
 // Turquoise drainage stones follow the near side of the pool.
 for(let i=0;i<13;i++){
  const x=-1.351+i*.129,z=1.66+.141*i
  b.box(m.tone(lapis),x,0,z,.383,.048,.205,.7)
  b.box(m.tone(0x549e9a),x,.026,z,.266,.032,.205,.7)
 }
}
function roseWindow(m,h){
 // The copied seal is set in the front of the scriptorium's pediment.
 relic(m,'Rose of the drowned stacks',-.819,h+1.914,-2.24,(b,g)=>{
  hoop(b,bronze,0,0,0,1.072,.109,36)
  hoop(b,gold,0,0,.09,1.075,.042,36)
  hoop(b,gold,0,0,.098,.33,.026,24)
  for(let j=0;j<12;j++){
   const a=TAU*j/12
   b.beam(brass,0,0,0,1.018*sin(a),1.018*cos(a),0,.042)
   const u=a+TAU/24
   g.dot(j%2?0x3a93a6:0xffac52,.68*sin(u),.68*cos(u),0,.167,.353,.062,0,0,-u)
  }
  facet(g,0xffdc94,0,0,.088,.236)
 },(o,c)=>{o.visible=!!c.recovered})
}
function enamel(m,height,col){
 // Fill the back of the broken shell with overlapping scales when the north
 // star comes home. Leave the sightline to the rings.
 relic(m,'Enamelled half dome',0,0,0,b=>{
  for(let j=0;j<6;j++){
   const u=.446+j*.082,d=3.695*cos(u*1.435),y=3.351+height*sin(u*1.57)
   for(let i=-6;i<=6;i++){
    const a=i*.197
    const pitch=-Math.atan2(height*1.57*cos(u*1.57),3.695*1.435*sin(u*1.435))
    b.box(m.tone(col),d*sin(a),y+.056,-d*cos(a),d*.204,.083,.487,-a,pitch)
    b.box(brass,d*sin(a),y+.109,-d*cos(a),.036,.046,.502,-a,pitch)
   }
  }
 },(o,c)=>{o.visible=!!c.recovered})
}
function blossom(m,r){
 // A graft from the recovered knot reaches across the bare half of the grove.
 // The branch itself grows in. The dangling petals catch the turquoise light.
 relic(m,'Bough of the Orchard Knot',1.135,1.873,-.186,(b,g)=>{
  b.beam(ebony,0,0,0,-1.426,1.31,0,.198)
  for(let i=0;i<8;i++){
   const x=-1.851-r()*1.771,z=-1.615+i*.432,y=1.475+r()*.805
   b.beam(0x744441,-1.426,1.31,0,x,y,z,.105)
   b.beam(0xbd774d,x,y,z,x-.096,y-.797,z+.134,.023)
   for(let j=0;j<6;j++){
    const a=j*TAU/6
    const X=x+.34*sin(a),Z=z+.396*cos(a)
    facet(b,m.tone(j%2?0xfb9e89:0xd86a87),X,y,Z,.373,.257,.336)
    facet(g,0xffbd96,X,y+.214,Z,.107,.118,.103)
   }
   facet(b,0xffd7ab,x,y+.137,z,.273)
   facet(g,0xf7a837,x-.096,y-.826,z+.134,.136,.191,.143)
  }
 },(o,c)=>{o.visible=!!c.explored;o.scale.setScalar(c.recovered?1:.419)})
}
function gallery(m,r){
 const {b}=m,h=2.29+.42*r()
 roseWindow(m,h)
 tapestry(b,-.452,1.909,1.651,2.012,0x335a68)
 // The upper library balustrade and the western stack carry oil lamps.
 for(const q of sides)pendant(m,-.732+q*1.349,h+.694,-2.317,.512,0xffbb79)
 pendant(m,-2.812,3.054,1.368,.831,0xffc667)
 m.light(-.501,h+1.085,-1.692,0xffcca3,4.527,2.887,.68)
 // A later wooden scriptorium spans the two oldest stacks. A broad carved
 // spiral stair reaches its balcony and continues into a broken watch turret.
 const cx=-1.85,cz=-1.739
 b.cyl(m.tone(0x533435),cx,h*.534,cz,.108,h*1.118,.108)
 const n=16+Math.floor(r()*3)
 for(let j=0;j<=n;j++){
  const a=-PI*.32+j/n*PI*1.32
  const y=.098+(h-.098)*j/n,x=cx+.486*sin(a),z=cz+.486*cos(a)
  b.box(m.tone(oak),x,y-.062,z,.252,.118,.84,a)
  const u=cx+.87*sin(a),v=cz+.87*cos(a)
  if(j%2===0)shaft(b,brass,[u,y,v],[u,y+.471,v],.032)
  if(j<n){
   const a1=a+PI*1.32/n
   shaft(b,brass,[u,y+.501,v],[cx+.87*sin(a1),y+.501+h/n,cz+.87*cos(a1)],.043)
  }
 }
 const z=-2.891
 m.at(-.35,0,0,0,()=>{
  for(const q of sides){
   const x=q*1.97-.421
   b.box(oak,x,h*.5,z+.074,.216,h,.213)
   b.beam(ebony,x,h-1.02,z+.032,x-q*.967,h-.084,z+.177,.117)
  }
  for(let i=0;i<5;i++)b.box(m.tone(oak),-.483,h,z+.216*(i-2),4.392,.112,.209)
  for(let i=0;i<10;i++)b.box(ebony,-2.49+i*.46,h+.403,z+.48,.072,.756,.066)
  b.box(brass,-.431,h+.748,z+.48,4.36,.092,.098)
  const colour=m.pick([0x457a68,0x3e6675,0x882f39])
  const stacks=2+Math.floor(2*r())
  for(let i=0;i<stacks;i++){
   const x=-.468+(i-(stacks-1)/2)*(3.96/stacks),w=3.96/stacks
   const H=h+.858+.355*r()
   b.box(ebony,x,H,z-.144,w-.023,1.69,.385)
   for(let j=0;j<3;j++){
    const y=h+.161+j*.503
    b.box(oak,x,y,z+.041,w,.075,.347)
    for(let k=0;k<10;k++){
     const u=x+(k-4.5)*w*.09
     b.box(m.tone(m.pick([0x3a5f56,0x663f44,0x72466e,0x826942,0x374564])),u,y+.213,z+.157,w*.083,.322+r()*.119,.171)
     if(k%2===0)b.box(gold,u,y+.126,z+.252,w*.078,.025,.035)
    }
   }
   const peak=H+1.137
   for(let j=0;j<4;j++){
    const s=1-j/4
    b.box(m.tone(colour),x,peak+j*.164,z,w*s+.12,.211,.94*s+.18)
    b.box(brass,x,peak+j*.164-.068,z,w*s+.146,.04,.946*s+.209)
   }
   tip(b,bronze,x,peak+.704,z,.13,.574)
   facet(m.g,0xffcf7d,x,peak+1.031,z,.068,.114,.068)
  }
 })
 relic(m,'Recovered catalogue',.565,h+.514,z+.54,(b,g)=>{
  for(let i=0;i<12;i++){
   const k=(i-5.5)*.097
   b.box(i===0||i===11?bronze:0xecbb78,k,-.426,.046*cos(i),.102,.823-.035*abs(k),.05)
   if(i>1&&i<10)b.box(ebony,k,-.321+.092*sin(i*1.56),.102,.054,.046,.023)
  }
 },(o,c)=>{o.visible=!!c.recovered})
}
function dome(m,r){
 const {b}=m,height=2.08+.93*r(),col=m.pick([0x427b83,0x325576,0x34676b,0x684479])
 enamel(m,height,col)
 const radius=3.695
 for(let i=-2;i<=2;i++){
  const a=.465*i
  const x=3.428*sin(a),z=-3.428*cos(a)
  pendant(m,x,3.22-.25*abs(i),z,.503,i%2?0xffb76c:0x94c8ff)
 }
 m.light(0,5.472,-1.262,0x8fccff,5.387,3.33,.742)
 // Brass ribs spring from the apse and meet the broken roof over the orrery.
 // Keep the front open to the working instrument.
 for(let i=-3;i<=3;i++){
  const a=i*.465,h=3.256-.27*abs(i)
  const arch=(a,t)=>{
   const rad=radius*cos(t*1.435),y=h+.092+(3.26-h+height)*sin(t*1.57)
   return [rad*sin(a),y,-rad*cos(a)]
  }
  for(let j=0;j<13;j++){
   const u=j/13,v=(j+1)/13
   const p=arch(a,u),q=arch(a,v)
   shaft(b,j%4===0?gold:brass,p,q,.058)
   if(j%4===0)facet(b,brass,...p,.114)
   if(i<3&&j>8+(i+3)%3){
    const next=arch(a+.465,u)
    shaft(b,m.tone(col),p,next,.131)
   }
  }
 }
 disk(b,brass,0,3.32+height,0,.602,.131)
 tip(b,col,0,3.94+height,0,.593,1.24)
 facet(b,gold,0,4.604+height,0,.119,.219,.119)
 relic(m,'Restored north star',0,4.787+height,0,(b,g)=>{
  for(let i=0;i<8;i++){
   const a=i*TAU/8
   g.dot(i%2?0xffcb6f:0xfff3c2,.211*sin(a),.21+.211*cos(a),0,.056,i%2?.162:.258,.057,0,0,-a)
  }
  facet(g,0xffc665,0,.223,0,.152)
 },(o,c,t)=>{o.visible=!!c.explored;o.rotation.y=.467*sin(t*.597)})
}
function treasury(m,r){
 const {b}=m
 const levels=3+Math.floor(3*r()),cover=m.pick([0x66402a,0x633037,0x3e454f])
 const [X,Z,yaw]=treasuryDoor(m.world)
 m.at(X,0,Z,yaw,()=>{
  for(const q of sides){
   // Tapered red granite pylons with facing gryphons and grooved caps.
   const x=q*2.072,z=-.666,height=3.343+r()*.886
   b.box(0x573935,x,height*.483,z,.88,height,.896)
   for(let i=0;i<9;i++){
    const k=1.22-i*.031
    b.box(m.tone(i%4?0x944c3e:brass),x,(i+.5)*height/9,z,k,height/9-.014,k)
   }
   for(let i=0;i<3;i++)b.box(i%2?bronze:gold,x,height+.092*i,z,1.07+.11*i,.095,1.07+.11*i)
   m.light(x,height+.864,z+.791,0xffd28b,3.291,2.963,.63)
   b.rock(0xb98242,x,height+.634,z,.324,.489,.3)
   b.rock(gold,x,height+.862,z+.134,.269,.241,.329)
   b.dot(ink,x-q*.151,height+.93,z+.374,.046,.046,.049)
   for(let i=0;i<5;i++){
    const u=i/4
    b.rock(m.tone(0xdbaa55),x+q*(.228+.058*i),height+.702-.457*u,z-.142,.106,.62-.18*u,.176,0,0,-q*.436)
   }
  }
  for(let k=0;k<levels;k++){
   const width=3.44-k*.584
   b.box(m.tone(cover),0,3.596+k*.219,-.511,width,.227,1.12)
   b.box(brass,0,3.683+k*.219,-.511,width+.08,.077,1.237)
  }
  b.cyl(0x2d1922,0,1.725,.096,1.662,.067,1.662,0,PI/2)
  // The panel behind the lock is hidden until the door opens.
  for(let k=0;k<7;k++){
   const a=k*TAU/7,x=sin(a)*1.099,y=1.718+cos(a)*1.09
   hoop(b,bronze,x,y,.152,.222,.038,15)
   b.dot(gold,x,y,.182,.115,.165,.062)
  }
  for(let k=0;k<9;k++){
   const h=r()*.615
   b.cyl(m.tone(brass),-.592+k*.151,.468+h*.491,.261,.085,h+.112,.085)
   b.cyl(gold,-.592+k*.151,.537+h,.261,.088,.038,.088)
  }
 })
}
function orchard(m,r){
 const {b}=m
 blossom(m,r)
 const capColour=m.pick([0x7abeb0,0x4999ad,0xbe8dae,0xf19986])
 const n=5+Math.floor(r()*4)
 // Shelf mushrooms rise on the eroded upper bank, with translucent gills
 // below their velvet caps. New fruiting bodies fill in after the root seal.
 for(let i=0;i<n;i++){
  const a=2.183+i/(n-1)*2.52
  const x=3.154*sin(a),z=3.154*cos(a),h=.665+1.652*r(),w=.315+.437*r()
  if(cos(a+Math.abs(m.world.exits?.garden?.[0]??0))>.954)continue
  m.moss(x,.035,z,.687)
  const lean=(r()-.5)*.608
  const cap=(b,g)=>{
   b.pole(m.tone(0xbbb68a),0,h*.462,0,.116,h,.128,0,.061,-lean*.29)
   const offset=h*.136*lean
   b.rock(m.tone(capColour),offset,h,0,w,.434*w,w*.862)
   for(let j=0;j<12;j++){
    const k=j*TAU/12
    shaft(g,j%2?0x698d7b:0xb3d7ad,[offset,h-.341*w,0],[offset+w*.93*sin(k),h-.056*w,.77*w*cos(k)],.013)
    if(j%2===0)b.dot(pale,offset+.512*w*sin(k),h+w*.344,.491*w*cos(k),.074,.031,.071)
   }
  }
  if(i%2===0)m.at(x,0,z,a,()=>cap(b,m.g))
  else relic(m,'New crystal caps',x,0,z,cap,(o,c)=>o.scale.setScalar(c.explored?1:.18))
  if(i%2===0)m.light(x,h-.18,z,0x79c99b,1.899,1.21,.48)
 }
 relic(m,'Fruit of the glass orchard',1.14,0,-.43,(b,g)=>{
  for(let k=0;k<31;k++){
   const a=k*2.399,radius=.862+r()*.73,y=1.945+r()*1.331
   const p=[radius*cos(a),y,radius*sin(a)]
   shaft(b,0x925136,p,[p[0]*.896,y+.725,p[2]*.844],.018)
   g.dot(k%3?0xffac66:0xff7757,...p,.109,.158,.104)
  }
 },(o,c,t)=>{o.visible=!!c.recovered;o.rotation.y=.045*sin(.942*t)})
}
function ribs(m,r){
 const {b}=m
 const bone=m.pick([0xb2977c,0xbaa38a,0xc4ae8d])
 const slot=entry('heart',m.world)
 m.light(0,3.224,-1.047,0xffaf69,5.476,2.82,.55)
 // Arched fossil ribs spring out of the stone and wrap around the hearth.
 // Their unequal heights and broken points are stable for a given cave.
 for(const s of sides)for(let j=0;j<5;j++){
  const z=(j-2)*.949-.145,h=5.32-.302*j+r()*.419
  if(s===slot.side&&(slot.north?j===0:j===4))continue
  const path=t=>[s*(2.642+.67*sin(t*PI)-1.84*t*t),h*sin(t*PI*.468),z-.308*t]
  const limit=6+Math.floor(r()*3)-Math.floor(j*.67)
  for(let k=0;k<limit;k++){
   const u=k/8,v=(k+1)/8
   const width=.231-.137*u
   b.beam(m.tone(bone),...path(u),...path(v),width)
   if(k===1||k===4)b.rock(m.tone(0x805635),...path(u),width*1.269,.136,width*1.269)
  }
  const point=path(limit/8)
  if(limit<7)b.rock(0xdac9a8,...point,.106,.127,.099)
  else b.beam(0xdac3a5,...point,...path(1.13),.079)
  if(j<2)m.light(s*2.541,1.11,z,0xff5535,3.09,1.832,.76)
 }
 relic(m,'Breath of the First Hearth',0,0,0,(b,g)=>{
  for(let i=0;i<13;i++){
   const a=TAU*i/13+.12
   const len=.54+r()*1.087
   tip(g,i%2?0xf16c3c:0xffb15b,1.168*sin(a),.207+len*.5,1.168*cos(a),.124,len)
  }
 },(o,c,t)=>{
  o.visible=!!c.explored
  o.scale.y=.816+.12*sin(t*3.82)+.067*sin(t*6.575)
  o.rotation.y=sin(.812*t)*.285
 })
}
const works={gate:stair,font:well,archive:gallery,orrery:dome,vault:treasury,garden:orchard,heart:ribs}
export function chamberWorks(m,id){
 works[id]?.(m,rng(m.world.seed+' : works : '+id))
}
