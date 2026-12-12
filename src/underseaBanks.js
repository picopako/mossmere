import * as T from 'three'
import {TAU,PI} from './geometry.js'
import {cos,sin,abs,hypot,brass,gold,bronze,ash,ink,cyan,shaft,facet,tip,hoop} from './underStone.js'

const wood=0x6c4532,oak=0xb16e41,rope=0xf3c594,iron=0x242534
const bedrock=[0x20354d,0x31445e,0x304458,0x183744,0x243955,0x192945]
const stone=[0x47646f,0x5b7882,0x41687a,0x4c625c]
const gems=[0x42bfbd,0xa37ed9,0x6b9ee1,0x53d2e0]
const hex=new T.CylinderGeometry(.81,1,1,6)
export function shore(m){
 const {r,b}=m
 // A few submerged foundations form a causeway that once spanned the sea.
 // None of the arches occupy the central shipping channel.
 for(const s of [-1,1]){
   let broken=0
   for(let j=0;j<6;j++){
     const x=s*(5.14+2.21*j),z=-14.72-.48*sin(j*2.43)+.48*r()
     const intact=j!==3&&r()>.29
     const h=intact?3.56:.42+2.15*r()
     b.box(m.tone(ink),x,.16,z,1.47,.82,1.38)
     m.pillar(x,.5,z,h,.42,!intact)
     if(intact&&broken){
       // Broken aqueduct, truncated at the nearest intact pier on either side.
       const u=(x+broken.x)/2,v=(z+broken.z)/2,a=Math.atan2(-(z-broken.z)*s,abs(x-broken.x))
       m.at(u,4.15,v,a,()=>{
         m.arch(0,-1.61,0,hypot(x-broken.x,z-broken.z),1.67,.28,.76,ash)
         b.box(m.tone(ash),0,.31,0,2.53,.42,1.21)
         b.box(0x5b7074,0,.56,0,2.45,.12,1.39)
         if(r()>.47)m.ivy(.2,.41,.67,1.15,2.64)
       })
     }
     if(intact&&j%2===1)m.lamp(x,h+.63,z,.53,true)
     broken=intact?{x,z}:null
   }
 }
 // Layered slate columns with an asymmetrical lip. At the front the chisel
 // tapers to sea level so the ferry remains legible from the orbit camera.
 const phase=r()*TAU
 for(let row=0;row<3;row++){
   const count=102+16*row
   for(let i=0;i<count;i++){
     const a=TAU*(i+.55*r())/count
     const l=(1+.037*sin(7*a+phase)+.026*sin(a*11-.45))
     const x=Math.sign(cos(a))*Math.sqrt(abs(cos(a)))*(24.85+1.32*row)*l
     const z=Math.sign(sin(a))*Math.sqrt(abs(sin(a)))*(15.71+1.17*row)*l
     const back=sin(a)<0
     const h=(1.22+row*.74+2.39*r()+sin(9*a+phase))*(back?.86:.38)*(1-.27*row)
     const w=.89+r()*1.46
     if(abs(x)<3&&z>0)continue
     b.shape(hex,m.tone(m.pick(bedrock),.7),x,h*.425-.39,z,w,h+.79,w*.93,r()*TAU,(r()-.5)*.13,(r()-.5)*.26)
     if(row<2&&r()<.83){
       const side=r()*.69+.41
       facet(b,m.pick(bedrock),x*.932,h*.25-.19,z*.93,side,h*.37+.37,side)
     }
     if(row===0&&r()<.24)m.crystals(x*.99,h*.75-.23,z*.98,3,.5+.87*r(),m.pick(gems))
   }
 }
 for(const s of [-1,1]){
   for(const [x,z] of [[22.83,-5.56],[21.28,-12.79],[21.94,12.38],[16.83,13.84],[6.21,-14.49]]){
     const h=(2.4+r()*3.04)*(z<0?1:.68)
     m.crystals(s*x,.39,z,5,h,m.pick(gems))
     for(let j=0;j<9;j++){
       const w=.5+r()*.67
       facet(b,m.pick(bedrock),x*s+(r()-.5)*2.38,.23,z+(r()-.5)*1.79,w,r()*1.39,w)
     }
   }
 }
 tidegates(m)
 // Massive keystones on the approach to the quay.
 for(const x of [-2.04,2.04]){
   b.box(ash,x,.05,15.25,.92,1.58,2.06)
   m.pillar(x,.5,15.61,1.58,.33)
   m.lamp(x,2.21,15.61,1.04)
   b.box(brass,x,.88,14.66,1.01,.07,.94)
   m.crystals(x*1.52,.22,15.36,4,1.29,0x67a6de)
 }
 for(let j=0;j<14;j++){
   b.box(m.tone(wood,.88,.42),0,.333+j*.042,14.53+j*.253,3.49,.18,.244)
   for(const x of [-1.29,1.29])b.box(gold,x,.429+j*.042,14.53+j*.253,.055,.03,.054)
 }
 for(const x of [-1.47,1.47])b.cyl(wood,x,.32,14.64,.148,1.39,.148)
}

function salvage(m,x,z,angle){
 const {b}=m
 m.at(x,0,z,angle,()=>{
   for(const d of [-.51,.51]){
     b.box(wood,d,.36,0,.99,.72,.71)
     for(let j=-2;j<=2;j++)b.box(m.tone(oak),d+j*.185,.37,.361,.179,.66,.069)
     for(const side of [-1,1])b.box(iron,d+.374*side,.37,0,.041,.75,.856)
     b.box(rope,d,.365,.407,.92,.061,.065,0,0,.52)
   }
   b.cyl(wood,-.38,1.06,0,.32,.66,.32)
   for(const y of [.83,1.22])b.cyl(bronze,-.38,y,0,.341,.071,.341)
   const a=m.r()*PI
   for(let i=0;i<20;i++){
     const s=m.r()*.079+.053
     b.cyl(m.tone(gold),.41+.33*sin(a+i),.743+m.r()*.102,.19*cos(i),s,.062,s)
   }
 })
}
export function island(m,s,stage){
 const {b,r}=m,rad=s.r
 const tones=s.kind==='whale'?[0x785e51,0x9a7158,0x67504b]:stone
 const phase=r()*TAU,y=m.root.position.y
 // Limestone shelves break into a seeded ring of eroded columns, backed by
 // a jagged fan of talus that continues just below the surface.
 b.cyl(m.tone(tones[0]),0,-y*.66,0,rad*.851,1.25*y,rad*.94)
 const n=39
 for(let i=0;i<n;i++){
   const a=TAU*i/n,w=.61+r()*.61
   const k=rad*(.74+.073*sin(a*3+phase)+.062*cos(a*5+phase))
   const H=(.56+r()*.48)*y
   const x=k*cos(a),z=k*sin(a)
   b.shape(hex,m.tone(m.pick(tones)),x,-y+H*.51-.17,z,w,H+.34,w*.95,a+.52)
   const h=.16+r()*.69
   facet(b,m.tone(m.pick(tones)),x*1.22,-y-.12,z*1.22,w*.88,h,w*.83)
   if(i%3===0){
     for(let j=0;j<7;j++){
       const dx=x*1.12+.26*sin(j),dz=z*1.12+.26*cos(j),l=.23+.51*r()
       b.pole(m.tone(0x15605a),dx,-y+.43*l,dz,.035,l,.04,j,0,-.34)
       b.dot(m.tone(0x5c9e79),dx+.2*l,-y+l*.92,dz,.112,.28,.077,j,.38)
     }
   }
 }
 // Radial masonry. Blocks are individually bevelled and laid on a sloping
 // rubble base, with gaps along the outside edge on the younger dig.
 for(let ring=1;ring<6;ring++){
   const R=(.125+ring*.116)*rad,N=ring*6+3
   for(let i=0;i<N;i++){
     const a=TAU*(i+.5*(ring%2))/N
     if(ring>4&&sin(a*6+phase)+r()>.82)continue
     const c=m.tone(m.pick(tones),.75,.51)
     b.box(c,R*sin(a),-.102-r()*.025,R*cos(a),R*TAU/N*.97,.238,rad*.121,a)
   }
 }
 b.cyl(tones[2],0,-.13,0,rad*.251,.29,rad*.251)
 archaeology(m,s,stage)
 // Jetty and survey camp face the main channel regardless of bank.
 m.at(0,0,0,s.angle,()=>{
   const len=stage>=1?10:5
   for(let i=0;i<len;i++){
     const Z=rad*(.65+i*.049),Y=-i*(y-.33)*.105
     b.box(m.tone(stage?wood:ash),0,Y-.039,Z,stage?1.668:1.37,.178,rad*.047)
     if(stage)for(const x of [-.578,.578])b.box(brass,x,Y+.053,Z,.054,.021,.056)
   }
   for(const sign of [-1,1]){
     for(const i of [0,len-1]){
       const z=rad*(.65+i*.049),h=y+.51-i*(y-.33)*.105
       b.cyl(stage?wood:ash,.73*sign,-y+h*.5,z,.106,h,.12)
       b.cyl(stage?gold:ink,.73*sign,-y+h-.12,z,.137,.06,.137)
     }
     if(stage>=1){
       m.lamp(.75*sign,.51,rad*.65,.49,stage>=4)
       shaft(b,rope,[sign*.73,.43,rad*.65],[sign*.73,-y+.72,rad*1.09],.029)
     }
   }
   if(stage>=2)salvage(m,-1.35,rad*.59,.23)
   if(stage>=1){
     b.cyl(wood,1.119,.96,rad*.667,.049,2.09,.063)
     tip(b,gold,1.119,2.09,rad*.667,.09,.36)
     for(let i=0;i<6;i++)b.box(i===1?gold:0x9c334f,1.19+.133*i,1.78,rad*.667+.05*sin(i*1.25),.144,.359-.047*i,.027)
   }
 })
}

function coral(m,x,y,z,h,colour){
 const {b,g,r}=m
 const branch=(x,y,z,angle,l,order)=>{
   const a=x+l*sin(angle),d=y+l*cos(angle),e=z+(r()-.5)*l
   shaft(b,m.tone(colour),[x,y,z],[a,d,e],.033*order*h)
   if(order>1){
     branch(a,d,e,angle+.212+r()*.6,l*.69,order-1)
     branch(a,d,e,angle-.224-r()*.63,l*.87,order-1)
   }else g.dot(m.tone(colour),a,d,e,.066*h,.094*h,.062*h)
 }
 branch(x,y,z,(r()-.5)*.776,h*.418,3)
}
function scallop(m,x,y,z,r,c){
 const {b}=m
 for(let i=-3;i<=3;i++){
   const a=i*.375
   b.dot(m.tone(c),x+.322*r*sin(a),y+.296*r,z+.317*r*cos(a),.176*r,.541*r,.117*r,a,.72)
 }
 b.dot(brass,x,y+.177*r,z,.144*r,.177*r,.147*r)
}
// The old flood gates hang from broken chains. Their arches remain visible
// through the narrow clefts between the islands and the enclosing cliffs.
function tidegates(m){
 const {b,g,r}=m
 for(const s of [-1,1]){
   m.at(s*22.635,0,-2.725,-s*PI*.395,()=>{
     b.box(0x0c1623,0,.981,-.794,3.164,3.75,1.078)
     b.box(0x123340,0,1.483,-.211,2.749,3.918,.13)
     for(const d of [-1,1]){
       m.pillar(d*1.399,.096,.07,3.883,.394)
       m.lamp(d*1.399,4.108,.074,.742,false)
       m.pillar(1.931*d,.066,-.328,2.904,.336,true)
       m.crystals(d*1.69,.2,.916,4,1.655,0x4fbabb)
       b.box(brass,d*1.377,.116,.387,1.318,.379,1.721)
       for(let j=0;j<14;j++){
         const y=4.14-j*.222
         hoop(b,j%2===0?brass:bronze,d*(1.26-.276*sin(j*.241)),y,.506,.129,.028,8)
       }
     }
     m.arch(0,3.94,.105,2.832,1.587,.419,.72,ash)
     m.arch(0,3.787,-.13,2.189,1.204,.169,.31,ink)
     for(let j=-4;j<=4;j++){
       const Y=3.631-.553*abs(j/4)
       b.box(0x71493a,j*.255,Y*.5,.063,.078,Y,.139)
       b.box(brass,j*.255,Y+.076,.065,.101,.202,.172)
       g.box(0x25788e,j*.255+.119,Y*.392,-.085,.079,Y*.81,.073)
     }
     m.light(0,.576,.58,cyan,3.81,2.221,1.531)
     m.ivy(1.191,4.02,.606,.992,2.486)
     m.ivy(-1.083,3.871,.667,.532,1.851)
   })
   for(let j=0;j<9;j++){
     const a=(j+.5)*TAU/9
     m.at(s*21.793,0,-2.669,0,()=>{
       coral(m,sin(a)*1.539,.031,cos(a)*1.434,.59+.597*r(),m.pick([0xcf7e65,0x51b1b5,0xa0629a]))
     })
   }
 }
 // Hanging gardens on the basalt. Tiers of shell-like fungi catch the
 // blue-green glimmer from below. Deep cracks are threaded with quartz.
 const shelves=[[-6.17,-15.32],[8.63,-15.03],[-23.51,4.621],[23.549,4.51],[-23.1,-10.831],[22.3,-10.164],[-15.36,15.04],[15.62,15.039]]
 for(const [x,z] of shelves){
   const height=z<0?3.623:1.886
   for(let k=-2;k<=2;k++){
     const X=x+k*.477,Y=height*(.833+r()*.363),Z=z+(r()-.5)*1.88
     b.shape(hex,m.tone(0x274056),X,Y*.44,Z,.873,Y*1.16,.918,.351)
     for(let j=0;j<17;j++){
       const a=r()*TAU,y=(r()*.761+.079)*Y,rad=.087+.241*r()
       const u=X+.681*sin(a),v=Z+.681*cos(a)
       b.puff(m.tone(0x63766e),u,y,v,rad,.067,rad)
       g.cyl(m.tone(0x438f94),u,y-.034,v,rad*.971,.065,rad*.971)
     }
     if(k%2===0)m.ivy(X,Y*.961,Z+.611,.631,Y*.867)
   }
 }
}

function archaeology(m,s,stage){
 const {b,r}=m
 const wet=s.kind==='whale'||s.kind==='choir'
 const flowers=s.kind==='bloom'
 for(let j=0;j<17;j++){
   const angle=s.angle+.49+(TAU-.98)*j/16
   const x=s.r*.8*sin(angle),z=s.r*.8*cos(angle)
   const ground=-.208
   const c=flowers?0xe693bd:wet?m.pick([0xb56046,0xf0936b,0xe6c285]):m.pick([0x70b895,0x449f90,0x9972ab])
   for(let i=0;i<4;i++){
     const a=angle+i*1.653
     const h=r()*.372+.231
     const X=x+.416*sin(a),Z=z+.445*cos(a)
     b.pole(m.tone(0x245350),X,ground+h*.41,Z,.066,h,.063,a,.261)
   }
   if(j%3===0){
     b.shape(hex,m.tone(0x375470),x,-.197,z,.382,.591,.384)
     coral(m,x,ground+.225,z,.49+r()*.818,c)
   }else if(wet)scallop(m,x,ground,z,.55+r()*.423,0xbda081)
   else{
     m.moss(x,ground+.135,z,.467)
     for(let i=0;i<6;i++){
       const a=i*1.046
       b.dot(m.tone(c),x+.172*sin(a),ground+.391,z+.157*cos(a),.086,.193,.104,a,.59)
     }
   }
 }
 const shade=wet?0x365364:0x556774
 for(const side of [-1,1]){
   const a=s.angle+side*(.959+r()*.235)
   m.at(.611*s.r*sin(a),-.087,.611*s.r*cos(a),a,()=>{
     if(s.kind==='palace')return
     const H=.481+1.025*r()
     b.box(m.tone(shade),0,.23,0,.736,.455,.754)
     b.cyl(m.tone(ash),0,H*.5+.425,0,.244,H,.26)
     b.box(bronze,0,H+.435,0,.588,.066,.551)
     b.box(m.tone(shade),0,H+.504,0,.685,.088,.658)
     if(stage>=3)m.lamp(0,H+.551,0,.519,true)
     else m.moss(.039,H+.541,.041,.526)
     if(stage>=2){
       b.cyl(m.tone(0x844c3a),side*.543,.241,.203,.206,.379,.211)
       b.cyl(brass,side*.543,.412,.203,.228,.054,.228)
       b.puff(0xa66c4a,side*.793,.256,-.118,.244,.238,.202)
       hoop(b,gold,side*.79,.439,-.118,.129,.036,12,true)
     }
   })
 }
}
