import * as T from 'three'
import {PI,TAU} from './geometry.js'
import {sin,cos,min,max,abs,brass,bronze,gold,cyan,ink,pale,ash,warm,shaft,hoop,tip,disk,facet} from './underStone.js'
const pearl=0xe2d8b3,jade=0x117875,sea=0x1d4e60,violet=0xc568dd
const cap=new T.CylinderGeometry(.82,1,1,12)
const flared=new T.CylinderGeometry(.34,1,1,16)
const orb=new T.SphereGeometry(1,24,12)
const both=[-1,1]

function coronet(b,x,y,z,r,tone=gold){
 for(let j=0;j<12;j++){
   const a=j*PI/6,u=x+.93*r*sin(a),v=z+.93*r*cos(a)
   tip(b,tone,u,y+(j%2?.107:.216)*r,v,r*.098,(j%2?.36:.61)*r)
 }
 hoop(b,brass,x,y,z,r*.93,.074*r,24,true)
}
function onion(m,x,y,z,r,c){
 const {b,g}=m
 disk(b,bronze,x,y,z,r*1.089,.193)
 disk(b,gold,x,y+.119,z,r*1.16,.066)
 const R=t=>r*(.053+Math.sqrt(1-t)*(.791+.34*sin(t*PI*1.39)))
 const level=t=>y+.135+1.34*r*t
 for(let i=0;i<8;i++){
   const a=i/8,d=(i+1)/8
   const frustum=new T.CylinderGeometry(R(d),R(a),level(d)-level(a),24)
   b.shape(frustum,m.tone(c,.8,.26),x,(level(d)+level(a))*.5,z,1)
   frustum.dispose()
   for(let j=0;j<12;j++){
     const h=j*PI/6
     const p=t=>[x+R(t)*sin(h),level(t),z+R(t)*cos(h)]
     shaft(b,brass,p(a),p(d),.026*r)
   }
 }
 const top=level(1)
 tip(b,gold,x,top+.36*r,z,.116*r,1.27*r)
 b.puff(gold,x,top+.076*r,z,.187*r,.182*r,.187*r)
 g.dot(warm,x,top+.53*r,z,.083*r,.132*r,.083*r)
}
function tower(m,x,z,h,r,stage,c){
 const {b,g}=m
 disk(b,ink,x,.15,z,r*1.38,.3)
 b.shape(cap,m.tone(pale),x,h*.5,z,r+.17,h,r+.17)
 for(let y=.2;y<h;y+=.62)disk(b,m.tone(ash),x,y,z,r+.15-y*.163/h,.068)
 disk(b,brass,x,h-.316,z,r+.061,.115)
 for(let i=0;i<8;i++){
   const a=PI*i/4
   m.at(x,0,z,a,()=>{
     b.box(ink,0,h-.868,r-.006,.303,.807,.075)
     ;(stage>=3?g:b).box(stage>=3?warm:sea,0,h-.814,r+.041,.151,.618,.049)
     b.box(brass,0,h-.482,r+.053,.237,.237,.039,0,0,.785)
   })
 }
 if(stage>=3)onion(m,x,h,z,r*1.135,c)
 else{
   disk(b,m.tone(ash),x,h,z,r+.099,.231)
   for(let i=0;i<9;i++){
     const a=i*TAU/9
     b.box(m.tone(ash),x+r*.86*sin(a),h+.15,z+r*.86*cos(a),r*.46,.19+m.r()*.36,r*.33,a)
   }
   m.ivy(x,h+.21,z+r,.84,1.6)
 }
}

function palace(m,stage){
 const {r,b,g}=m
 const intact=stage>=3,awake=stage===4
 // The sunken rotunda. A double stair rises between two fractured minarets.
 for(let i=0;i<5;i++){
   b.box(m.tone(pale),0,.102+i*.161,3.21-.239*i,2.93-.17*i,.19,.285)
   b.box(brass,0,.185+i*.161,3.337-.239*i,2.93-.17*i,.039,.052)
 }
 disk(b,ink,0,.328,-.283,2.77,.681)
 disk(b,brass,0,.661,-.283,2.821,.069)
 disk(b,m.tone(pale),0,.752,-.283,2.758,.111)
 m.dial(0,.83,-.283,1.9,cyan,stage>=2)
 const arch=9
 for(let i=0;i<arch;i++){
   const a=TAU*(i+.5)/arch
   const h=3.37
   const x=sin(a)*2.429,z=cos(a)*2.429-.283
   const broken=i===0||i===7||i===8||i===1||i===4&&r()>.45
   const ruin=broken&&!intact
   m.pillar(x,.83,z,ruin?.92+r()*.85:h,.268,ruin)
   if(intact||[2,5].includes(i)){
     const d=a+PI/arch
     m.at(sin(d)*2.281,0,cos(d)*2.281-.283,d,()=>{
       m.arch(0,4.296,0,1.659,.996,.218,.411,pale)
       b.box(ash,0,5.393,0,1.72,.252,.635)
       b.box(gold,0,5.54,0,1.74,.071,.69)
       if(!intact||i===3||i===6)m.ivy(.49,5.329,.29,.383,1.464)
     })
   }
 }
 for(const s of both){
   tower(m,s*3.47,-.59,s===1?3.521:4.062,.507,stage,jade)
   m.lamp(s*1.791,.02,2.714,.902,awake)
   m.crystals(2.37*s,.021,-2.86,4,2.334,0x568acc)
 }
 if(intact){
   disk(b,sea,0,5.606,-.283,2.483,.181)
   onion(m,0,5.707,-.283,2.32,jade)
   coronet(b,0,6.364,-.283,2.332)
 }
 if(stage>=2){
   m.light(0,2.55,-.291,0x5de7ea,5.94,6.23,3.82)
   m.mobile(0,2.84,-.29,(b,g)=>{
     g.puff(cyan,0,0,0,.636,.643,.636)
     for(let i=0;i<3;i++){
       const a=i*PI/3
       for(let j=0;j<24;j++){
         const p=k=>[cos(k*PI/12)*cos(a),sin(k*PI/12),cos(k*PI/12)*sin(a)]
         shaft(b,gold,p(j),p(j+1),.033)
       }
     }
   },(o,t)=>{o.rotation.y=t*.53;o.position.y=2.61+.17*cos(t*.96)})
 }
 if(awake){
   m.light(0,6.2,-.29,0xffb34c,7.5,3.13,6.19)
   // A procession of pearl moons revolving beneath the dome.
   m.mobile(0,5.632,-.283,(b,g)=>{
     hoop(b,brass,0,0,0,3.189,.044,48,true)
     for(let i=0;i<21;i++){
       const a=TAU*i/21
       const x=3.189*sin(a),z=3.189*cos(a),y=sin(i*2.39)*.28
       shaft(b,gold,[x,0,z],[x,y,z],.025)
       g.dot(0xffdb89,x,y,z,.104,.226,.104)
     }
   },(o,t)=>{o.rotation.set(.056*sin(t*.51),t*.202,.13)})
 }
}

function bell(m,stage){
 const {b}=m
 const y=4.759
 for(const s of both){
   tower(m,s*2.128,-.23,stage>=3||s<0?y:y*.667,.664,stage,0x65588e)
   m.pillar(s*2.026,0,1.494,stage>=2?2.516:1.191,.293,stage<2)
   m.lamp(s*2.021,stage>=2?2.63:1.14,1.49,.611)
 }
 if(stage>=3){
   m.arch(0,y-.71,-.23,4.301,1.82,.419,.63,pale)
   b.box(0x5e382e,0,y-.46,-.22,4.267,.37,.53)
   for(const x of [-1.211,1.211])b.box(brass,x,y-.459,-.22,.11,.43,.58)
   m.ivy(-1.801,4.214,.002,.64,2.69)
 }else{
   b.box(0x724631,.43,.301,.91,3.33,.34,.48,.876,.08,-.085)
   m.crystals(-.886,.09,-1.26,5,2.41,0xf0ae68)
 }
 for(let i=0;i<3;i++)disk(b,[ink,bronze,ash][i],0,.11+.177*i,-.21,1.693-i*.142,.237)
 const awake=stage>=4
 // The bell rests on the stone plinth until its crossbeam has been raised.
 m.mobile(0,stage>=3?4.275:2.669,-.202,(b,g)=>{
   shaft(b,brass,[0,.18,0],[0,-.59,0],.109)
   b.puff(bronze,0,-.891,0,.817,.585,.817)
   b.shape(cap,0x9f6b38,0,-1.181,0,.974,1.092,.974)
   for(const [h,r] of [[-.694,.827],[-.774,.885],[-1.361,.938],[-1.562,1.018],[-1.717,1.199]])hoop(b,gold,0,h,0,r,.054,24,true)
   b.shape(flared,brass,0,-1.706,0,1.207,.433,1.207)
   for(let i=0;i<21;i++){
     const a=i*TAU/21
     ;(awake?g:b).box(awake?0xffd176:sea,.893*sin(a),-1.079,.893*cos(a),.129,.236,.065,a,0,PI*.25)
   }
   b.puff(ink,0,-2.021,0,.203,.298,.203)
 },(o,t)=>{o.rotation.z=awake?.469*sin(t*1.772):stage<3?.21:0})
 if(awake){
   m.light(0,2.026,.175,0xffbd60,4.517,4.502,3.922)
   for(const s of both)m.crystals(s*2.559,0,-1.552,4,1.775,0xffaf4c)
 }
}

function bloom(m,stage){
 const {b,g,r}=m,awake=stage===4
 const trunk=0x583c45
 let prev=[0,0,0]
 for(let i=1;i<=12;i++){
   const q=[.363*sin(i*.44),i*.311,-.563+.292*cos(i*.57)]
   b.beam(m.tone(trunk),...prev,...q,.531-i*.023)
   prev=q
 }
 const blossom=stage===0?[0x27685c,0x357c69]:stage===1?[0x48745c,0xc65e96]:[0xe28dbe,0xd561a8,0xffc3ca,0xbf529e]
 // Heavy branches bend over the water. Hanging racemes have individual
 // lengths, asymmetrical fills, and a second flowering when the tree wakes.
 for(let i=0;i<12;i++){
   const a=i*TAU/12+r()*.3
   const q=sin(a),w=cos(a),d=1.726+r()*1.423
   const h=2.776+r()*1.768+stage*.121
   let p=[.31*sin(a),1.557+r()*1.67,-.394]
   for(let j=1;j<=4;j++){
     const t=j*.25
     const v=[q*d*t,h*t+p[1]*(1-t)+sin(t*PI)*.57,w*d*t-.337]
     b.beam(trunk,...p,...v,.237-.039*j)
     if(j>=3){
       const count=stage>=2?19:10
       for(let k=0;k<count;k++){
         const rad=.262+r()*.353
         facet(b,m.tone(m.pick(blossom)),v[0]+r()*1.373-.704,v[1]+r()*.76-.42,v[2]+r()*1.298-.73,rad,rad*.677,rad)
       }
     }
     p=v
   }
   if(stage>=2){
     for(let k=0;k<5;k++){
       const h=.473+r()*2.335
       const x=p[0]+r()*.909-.451,z=p[2]+r()*.943-.472
       shaft(b,0x573849,[x,p[1],z],[x,p[1]-h,z],.022)
       for(let j=0;j<11;j++){
         const rad=.176-.011*j
         const c=j<5?0xe88dad:j<8?0xa35094:0x81519c
         b.dot(m.tone(c),x+.052*sin(j*3),p[1]-h*j/11,z+.042*cos(j*4),rad,.154,rad)
       }
       if(awake)g.dot(0xffc1cb,x,p[1]-h,z,.055,.139,.051)
     }
   }
   b.beam(trunk,.153,.714,-.41,1.514*q,.017,1.418*w,.109)
   m.moss(1.879*q,.053,1.831*w,.725)
 }
 for(const side of both){
   m.crystals(side*2.19,.046,-1.93,5,1.576,violet)
   if(stage>=2)m.lamp(1.973*side,.02,1.812,.75)
 }
 if(awake){
   m.light(0,3.91,-.433,0xff7cb1,5.151,2.67,3.57)
   m.mobile(0,2.071,0,(b,g)=>{
     for(let i=0;i<76;i++){
       const a=r()*TAU,d=1.37+r()*2.717
       g.dot(m.pick(blossom),d*sin(a),r()*3.537-1.65,d*cos(a),.056,.024,.037,a,r(),r())
     }
   },(o,t)=>{o.rotation.y=.167*t;o.position.y=2.081+.28*sin(.788*t)})
 }
}

function gaze(m,stage){
 const {b}=m
 const awake=stage>=4,c=0x58ffdf
 for(const s of both){
   m.crystals(s*2.218,.139,-.817,6,1.818+stage*.541,0x439fb6)
   m.crystals(s*1.954,.114,1.149,4,1.26,0x9c52b8)
 }
 for(let k=0;k<4;k++){
   disk(b,k%2===0?ink:brass,0,k*.21+.109,0,2.011-k*.174,.215)
 }
 const height=stage>=3?3.081:2.217
 b.shape(flared,sea,0,1.416,0,1.189,1.375,1.189)
 // The bronze eyelids are two separate articulated curves. The gem inside
 // moves behind their rims and follows the current across the hall.
 m.mobile(0,height,0,(b,g)=>{
   b.shape(orb,sea,0,0,0,1.623,.998,.999)
   b.shape(orb,0xb0ddd1,0,.025,.19,1.566,.912,.865)
   for(const s of both)for(let i=0;i<22;i++){
     const p=j=>{
       const a=PI*j/22
       return [1.966*cos(a),s*1.169*sin(a)**1.328,.579]
     }
     shaft(b,gold,p(i),p(i+1),.128)
     if(i%2===0){
       const [x,y,z]=p(i)
       tip(b,brass,x,y+s*.217,z,.126,.57)
     }
   }
   for(let i=0;i<7;i++)hoop(b,brass,0,0,.536+i*.027,.77+i*.037,.021)
   b.shape(orb,0x143252,0,0,.861,.833,.833,.316)
   ;(awake?g:b).shape(orb,awake?c:0x2e7471,0,0,1.04,.763,.763,.181)
   b.shape(orb,ink,0,0,1.146,.185,.623,.132)
   g.puff(0xffffff,.173,.414,1.222,.102,.108,.078)
   for(let i=0;i<31;i++){
     const a=TAU*i/31
     const p=j=>[j*cos(a),j*sin(a),1.196-.199*(j-.52)]
     shaft(b,i%3?sea:gold,p(.528),p(.719),.019)
   }
 },(o,t)=>{
   o.rotation.x=-.687
   o.rotation.y=awake?.364*sin(.721*t):0
   o.position.y=height+(awake?.192*sin(t*1.421):0)
   o.scale.y=awake?min(1,.152+60*(1-cos(t*1.586))):stage<2?.271:.86
 })
 if(stage>=2){
   m.light(0,height+.61,.896,c,5,2.94,2.331)
   m.mobile(0,height,0,(b,g)=>{
     hoop(b,brass,0,0,0,2.173,.092,56)
     for(let i=0;i<29;i++){
       const a=TAU*i/29
       ;(awake?g:b).box(awake?c:gold,2.303*sin(a),2.303*cos(a),0,.076,.216,.06,0,0,-a)
     }
   },(o,t)=>{o.rotation.set(-.687,0,.107*t)})
 }
}

function whale(m,stage){
 const {b,g,r}=m
 const c=0xe1d7b7,awake=stage===4
 // A baleen skull, paired mandibles, arched ribs, then the small caudal
 // vertebrae curve down into the lagoon.
 for(let i=0;i<18;i++){
   const x=-1.576+i*.328,cz=.468*sin(i*.343)-.326
   const width=.37+1.12*sin(PI*(i+3)/21)
   const top=1.541*width+.31
   b.puff(m.tone(c),x,top,cz,.199,.218,.34-.009*i)
   b.beam(pale,x,top,cz,x+.286,top+width*.39,cz,.114)
   if(i>10)continue
   for(const s of both){
     const p=j=>[x+.139*sin(PI*j/6),top-(top-.081)*(1-cos(j*PI/12)),cz+s*(.163+width*sin(j*PI/8))]
     for(let j=0;j<6;j++)shaft(b,m.tone(c),p(j),p(j+1),.113-.008*j)
   }
 }
 b.puff(c,-2.373,1.917,-.337,1.169,.846,1.226)
 for(const s of both){
   b.puff(ink,-2.666,1.961,-.337+s*1.025,.534,.393,.251)
   if(stage>=3)g.puff(cyan,-2.696,1.937,-.337+s*1.242,.21,.171,.11)
   for(let j=0;j<8;j++){
     const p=(q,h)=>[-2.737-q*.228,1.767-q*.132-h,-.337+s*(.106+.733*cos(q*PI/16))]
     shaft(b,c,p(j,0),p(j+1,0),.259-.014*j)
     shaft(b,pale,p(j,.599),p(j+1,.599),.128)
     shaft(b,pearl,p(j+.35,.09),p(j+.35,.338+r()*.149),.045)
   }
 }
 for(let i=0;i<9;i++)m.crystals(-2.74+.611*i,-.11,-1.937-r()*.64,3,.571+r()*.869,0x56aadc)
 if(stage>=2)m.light(0,1.351,.013,0x55cbff,4.694,4.683,3.016)
 if(awake){
   // Luminous spirit, modelled in elliptical sections with a separate,
   // articulated tail. Small fins sit against the lifted sides of its body.
   const blue=0x30789a
   const animal=m.mobile(.203,4.517,-.419,(b,g)=>{
     b.shape(orb,blue,-.443,0,0,1.729,.746,.759)
     b.shape(orb,0xa4e7e1,-.552,-.257,0,1.564,.529,.683)
     b.puff(blue,-1.598,.019,0,.804,.652,.668)
     for(const s of both){
       b.puff(ink,-1.606,.027,s*.621,.163,.109,.096)
       g.dot(cyan,-1.639,.056,s*.693,.056,.057,.046)
       b.puff(blue,.127,-.177,s*.917,.291,.116,.844,-s*.682,.321,.08)
       shaft(b,ink,[-2.189,-.226,.361*s],[-1.017,-.21,.742*s],.032)
       for(let j=0;j<14;j++)g.dot(cyan,-1.562+j*.175,.419+.064*cos(j),s*(.653-.021*abs(j-7)),.031,.047,.041)
     }
     b.puff(blue,.672,.538,0,.247,.498,.078,0,0,-.532)
   },(o,t)=>{o.position.y=5.417+.34*cos(t);o.rotation.set(.26+.098*sin(2*t),.12+.361*sin(t*.56),.14*sin(t*1.348))})
   const tail=m.mobile(.802,0,0,(b,g)=>{
     b.shape(cap,blue,.628,.006,.004,.252,1.648,.264,0,0,-PI*.5)
     for(const s of both){
       b.puff(blue,1.592,.005,s*.639,.378,.094,.836,s*.59,0,.029)
       g.dot(cyan,1.866,.042,s*1.023,.067,.074,.231,s*.59)
     }
   },(o,t)=>{o.rotation.z=.386*sin(t*2.033)})
   animal.add(tail)
 }
}

function choir(m,stage){
 const {r,b}=m
 const count=stage>=2?17:11
 const notes=[0x8b8cf5,0x4e94d5,0xb683f3,0xff9cde]
 for(let i=0;i<count;i++){
   const a=(i/(count-1)-.5)*PI*1.194,x=2.423*sin(a),z=-2.412*cos(a)
   const high=.497+.415*cos(a*4.056)+.105*r()
   const h=1.419+2.551*high+(stage>=3?.758:0)
   const tinting=notes[i%4]
   b.shape(cap,m.tone(0x617bad),x,h*.5,z,.271,h,.271)
   for(const y of [.285,h-.377,h-.078])b.cyl(brass,x,y,z,.285,.092,.285)
   m.mobile(x,h+.279,z,(b,g)=>{
     tip(stage===4?g:b,tinting,0,0,0,.231,.633)
   },(o,t)=>{if(stage===4)o.position.y=h+.231+.492*max(0,sin(t*2.633-i*1.07))**2})
 }
 m.dial(0,.061,.22,1.642,violet,stage>=2)
 for(let j=-8;j<=8;j++){
   b.box(pearl,j*.167,.408,1.004,.16,.264,.637)
   if(j%3)b.box(ink,(j+.5)*.167,.581,.906,.114,.107,.395)
 }
 if(stage>=3)m.light(0,1.419,-.91,violet,5.331,4.521,3.719)
}
export const sanctuaries={palace,bell,bloom,gaze,whale,choir}
