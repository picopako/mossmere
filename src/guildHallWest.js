import {PI,TAU,tint,shaft,hoop,disk,brass,ink,bronze,gold,sin,cos,walnut,oak,tea,ebony,honey,flax,ivory,clay,teal,wine,sphere,jar,tapestry,flowers,shelf,basket,candle} from './insideKit.js'
import {sides,drum,station,foundation,fanlight,lantern,gear,desk} from './guildHallKit.js'

const shades=[0xbc2b43,0x285b8c,0x179898,0xe09d2a,0x74568f,0xda6241,0x406851]
function spool(b,x,y,z,c,s=1){
  disk(b,tea,x,y+.195*s,z,.053*s,.39*s)
  for(const h of [.041,.286])disk(b,honey,x,y+h*s,z,.122*s,.041*s)
  for(let j=0;j<6;j++)disk(b,tint(c,j%2?1:.82),x,y+(.077+j*.034)*s,z,.104*s,.036*s)
}
function cloth(m,b,x,y,z,w,h,c,n=19){
  for(let i=0;i<n;i++){
    const a=(i/(n-1)-.5)*w,t=cos(a*17),d=z+t*.023
    const color=i===1||i===n-2?gold:i===2||i===n-3?flax:tint(c,.85+t*.2)
    b.box(color,x+a,y,d,w/n+.012,h,.052)
    b.box(i%2?gold:flax,x+a,y-h*.5-.043,d,.022,.086+m.r()*.041,.019)
    for(const q of sides)b.box(q===-1?flax:brass,x+a,y+q*h*.395,d+.033,w/n+.012,.021,.023)
  }
  for(const q of [-1,0,1]){
    const Y=y+q*h*.219
    b.box(q===0?ivory:gold,x,Y,z+.073,w*.236,w*.236,.023,0,0,PI/4)
    b.box(wine,x,Y,z+.089,w*.15,w*.15,.015,0,0,PI/4)
    b.box(gold,x,Y,z+.099,w*.087,w*.087,.017,0,0,PI/4)
  }
}
function dyeHouse(m,stage,exhibits){
  const {b}=m
  foundation(m,9.03,6.28)
  b.box(0xd6b38a,.481,1.545,-3.084,9.021,3.09,.187)
  for(let j=-21;j<=21;j++){
    const h=(21.5-Math.abs(j))*.072
    b.box(m.tone(0xbc7a4f),.42+j*.207,3.09+h*.5,-3.087,.208,h,.163)
  }
  for(const y of [.087,.689,2.952])b.box(tea,.456,y,-2.933,8.964,.188,.178)
  for(const x of [-3.823,-2.093,-.683,.476,1.775,3.054,4.787]){
    const h=4.547-Math.abs(x-.45)*.347
    b.box(walnut,x,h*.5,-2.967,.145,h,.219)
    b.box(honey,x,h*.456,-2.814,.097,h*.903,.07)
  }
  for(const q of sides){
    b.box(ebony,.456+q*2.26,3.883,-2.945,4.954,.215,.621,0,0,-q*.332)
    b.box(brass,.456+q*2.26,3.883,-2.626,4.954,.043,.034,0,0,-q*.332)
    shaft(b,tea,[.451,4.51,-2.881],[.451+2.131*q,3.005,-2.881],.112)
  }
  for(const [i,x] of [-2.927,-1.377,2.414,3.923].entries())fanlight(m,x,.886,-2.918,i%3?.975:1.218,1.594,i%3?0xf4c184:0xf3ab54)
  for(const side of sides){
    const x=side<0?-3.918:4.876
    b.box(tea,x,.257,.041,.193,.514,6.093)
    b.box(honey,x,.512,.042,.22,.064,6.133)
    b.box(walnut,x,1.627,-1.48,.215,3.254,3.039)
    b.box(brass,x,3.213,-1.48,.269,.097,3.067)
    for(let j=0;j<=4;j++){
      b.box(oak,x-side*.112,1.577,-2.91+j*.686,.114,3.154,.119)
    }
    const f=side<0?m.pick(shades):teal
    m.at(x-side*.157,0,-1.514,-side*PI/2,()=>tapestry(m,0,1.901,0,1.682,2.009,f,side===1?1:0))
  }
  if(stage>0){
    const x=.507
    tapestry(m,x,3.482,-2.584,1.08,1.627,exhibits[0]?.color||wine,1)
    for(const q of sides){
      const a=2.011*q+.417
      shaft(b,tea,[a,3.769,-2.914],[a,3.769,-1.581],.053)
      shaft(b,brass,[a,3.769,-1.601],[a,3.422,-1.601],.019)
      lantern(m,a,3.151,-1.601,.813)
    }
  }
  if(stage>=2){
    for(const q of sides){
      const X=.473+q*3.749
      b.box(oak,X,2.948,-1.439,1.205,.113,3.147)
      // Keep the dye vats clear. A pair of braces transfer the load to the wall.
      for(const z of [-2.413,-.188]){
        shaft(b,walnut,[X+.499*q,1.088,z],[X-.381*q,2.917,z],.123)
        b.box(honey,X+.516*q,1.178,z,.168,.554,.224)
        b.box(brass,X+.432*q,1.239,z,.073,.143,.168)
      }
      b.box(walnut,X,2.849,.041,1.242,.213,.174)
      b.box(brass,X,2.849,.141,1.182,.047,.043)
      for(let i=0;i<3;i++){
        const j=i+(q>0?3:0)
        const c=exhibits[j]?.color||shades[j]
        m.at(X-.63*q,0,-2.42+i*.918,-q*PI/2,()=>{
          const h=1.346+.22*(exhibits[j]?.grade||1)
          cloth(m,b,0,3.397-h*.5,0,.717,h,c,13)
          drum(b,honey,0,3.396,0,.058,.873)
        })
      }
      flowers(m,X,3.003,-.104,.81)
    }
  }
  if(stage===3){
    let p
    for(let j=0;j<=36;j++){
      const f=j/36,y=3.719+.421*cos(TAU*f),x=-3.443+7.667*f,z=-1.528
      if(p)shaft(b,brass,p,[x,y,z],.015)
      if(j%2){
        const hue=exhibits[j%6]?.color||shades[j%7]
        b.box(hue,x,y-.123,z,.277,.239,.04)
        b.box(hue,x,y-.228,z,.194,.194,.042,0,0,PI/4)
        b.dot(gold,x,y-.163,z+.047,.056,.067,.024)
      }
      p=[x,y,z]
    }
  }
}
function vat(m,x,z,c,s){
  const {b,g}=m
  for(const [y,r,h,col] of [[.053,.655,.105,ebony],[.34,.612,.587,bronze],[.089,.647,.055,brass],[.417,.618,.047,brass],[.65,.662,.095,bronze],[.695,.655,.036,gold],[.719,.603,.02,ink],[.735,.562,.019,c]]){
    disk(b,col,x,y*s,z,r*s,h*s)
  }
  for(let i=0;i<18;i++){
    const a=i*TAU/18
    b.box(m.tone(tea),x+sin(a)*.592*s,.326*s,z+cos(a)*.592*s,.171*s,.528*s,.062*s,a)
    sphere(b,brass,x+sin(a)*.627*s,.527*s,z+cos(a)*.627*s,.028*s)
  }
  for(const q of sides)hoop(b,brass,x+q*.496*s,.546*s,z+.376*s,.106*s,.019*s,16)
  shaft(b,honey,[x-.108*s,.725*s,z],[x-.356*s,1.349*s,z+.214*s],.049*s)
  for(let i=0;i<8;i++){
    const a=i*2.398,r=.11+.352*m.r()
    sphere(g,tint(c,1.65),x+s*r*sin(a),.744*s,z+s*r*cos(a),.051*s,.011*s,.027*s)
  }
  m.mobile(x,.728*s,z,b=>{
    for(let i=0;i<3;i++)hoop(b,tint(c,1.73),0,.026*s,0,s*(.13+i*.139),.008,28,true)
  },(o,t)=>o.scale.setScalar(.83+.106*sin(t*2.811+x)))
}
// The shuttle crosses when the shed is open. Its beat and the two opposing
// heddles are driven off the same angle as the toothed wheels.
function loom(m,stage){
  const {b,world}=m,x=.416,z=-1.616,c=world.era.thread
  const phase=()=>world.motion*2.536
  for(const q of sides){
    for(const p of sides){
      const X=x+q*1.264,Z=z+p*.596
      b.box(tea,X,1.238,Z,.149,2.476,.166)
      for(const h of [.117,.806,1.478,2.147,2.491])b.box(honey,X,h,Z,.177,.071,.177)
      b.box(brass,X,2.386,Z,.165,.129,.181)
      sphere(b,gold,X,2.597,Z,.087)
      shaft(b,walnut,[X,2.103,Z],[X-.369*q,2.46,Z],.061)
    }
    for(const y of [.196,1.284,2.49])b.box(m.tone(oak),x+q*1.265,y,z,.18,.148,1.411)
    b.box(oak,x,2.469,z+q*.598,2.778,.176,.189)
    b.box(ebony,x,.254,z+q*.498,2.713,.157,.167)
    b.box(gold,x,2.484,z+q*.694,2.439,.021,.023)
  }
  for(const [y,d] of [[2.19,-.398],[.854,.607]]){
    drum(b,tea,x,y,z+d,.126,3.132)
    for(const q of sides)drum(b,gold,x+1.454*q,y,z+d,.168,.113)
    drum(b,flax,x,y,z+d,.164,2.319)
  }
  for(let i=0;i<71;i++){
    const k=i-35,X=x+k*.0307
    shaft(b,i%7?flax:gold,[X,2.177,z-.439],[X,.92,z+.62],.009)
  }
  for(const q of sides)m.mobile(x,1.602,z-.024+q*.099,b=>{
    for(const h of sides)b.box(tea,0,.265*h,0,2.247,.051,.061)
    for(let i=0;i<21;i++)disk(b,brass,(i-10)*.105,0,0,.007,.516)
  },o=>o.position.y=1.635+q*.134*cos(phase()))
  const shuttle=m.mobile(x,1.094,z+.547,b=>{
    drum(b,brass,0,0,0,.055,.61)
    drum(b,c,0,0,0,.076,.31)
    for(const s of sides)b.rock(oak,s*.266,0,0,.132,.071,.081)
  },o=>o.position.x=x+.817*sin(phase()))
  shuttle.name='Flying shuttle'
  const web=m.mobile(x,.941,z+.762,b=>{
    cloth(m,b,0,-.377,0,1.948,.754,c,46)
  },o=>o.scale.y=.488+world.progress*.556)
  web.name='Brocade on the beam'
  gear(m,x+1.311,.84,z+.77,.222,18,2.536)
  if(stage>=1)gear(m,x+1.311,1.19,z+.77,.13,11,-2.536*18/11,.16)
  if(stage>=2){
    for(let i=0;i<9;i++)spool(b,x+(i-4)*.251,2.573,z+.6,i%2?c:shades[i%7],.724)
  }
}
function wheel(m){
  const {b}=m,x=3.546,z=1.932
  for(const q of sides){
    b.box(walnut,x+q*.531,.222,z,.136,.444,.647)
    shaft(b,tea,[x+.521*q,.422,z],[x,1.041,z],.06)
  }
  b.box(oak,x,.302,z,1.642,.159,.504)
  m.mobile(x,1.139,z+.113,b=>{
    hoop(b,tea,0,0,0,.676,.058,46)
    hoop(b,honey,0,0,.02,.689,.021,46)
    for(let i=0;i<16;i++){
      const a=i*TAU/16
      shaft(b,brass,[0,0,0],[sin(a)*.662,cos(a)*.662,0],.019)
      sphere(b,oak,sin(a)*.453,cos(a)*.453,0,.049)
    }
    b.cyl(bronze,0,0,0,.09,.26,.09,0,PI/2)
  },o=>o.rotation.z=m.world.motion*3.118)
  for(const q of sides)shaft(b,flax,[x-.317,.569,z],[x-.929,.656+q*.086,z],.009)
  spool(b,x-.892,.382,z,teal,1.25)
}
export function dyeworks(m,{stage,exhibits}){
  const {b}=m
  dyeHouse(m,stage,exhibits)
  loom(m,stage)
  vat(m,-2.939,-1.716,0x223486,1.145)
  vat(m,-3.054,-.114,0xba173a,1.067)
  vat(m,-3.081,1.404,0xc37b16,.949)
  m.at(3.715,0,-1.499,-PI/2,()=>shelf(m,2.287,1.683,'pot',3))
  desk(m,2.985,.154,-1.132)
  for(let i=0;i<3;i++)spool(b,-3.557+i*.377,.027,2.39,shades[i],1.73)
  basket(m,-2.271,.017,2.431,1.238)
  for(let j=0;j<5;j++)sphere(b,shades[j],-2.267+.151*sin(j*1.416),.396,2.414+.16*cos(j*1.416),.121)
  if(stage>=1)wheel(m)
  if(stage>=2){
    m.at(-1.278,0,2.142,-.211,()=>{
      b.box(walnut,0,.3,0,.855,.587,.531)
      for(let i=0;i<5;i++)b.box(exhibits[i]?.color||shades[i],0,.555+i*.097,0,.89,.093,.61,(i-2)*.04)
      b.box(gold,0,.753,.361,.093,.514,.044)
    })
  }
  station(m,-.714,-.381,PI,'Master','Throwing the shuttle','weave')
  station(m,-2.071,-.198,-1.57,'Journeyman','Testing the dye bath','judge')
  station(m,2.229,1.596,1.117,'Apprentice','Winding yarn','weave',[1.257,1.387])
  station(m,2.291,.177,1.731,'Journeyman','Copying a pattern','write',[1.254,.17])
  station(m,-1.944,1.295,-1.567,'Apprentice','Checking the mordant','listen')
}
