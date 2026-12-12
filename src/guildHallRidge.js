import {PI,TAU,tint,shaft,hoop,tip,disk,facet,brass,ink,bronze,gold,cyan,sin,cos,walnut,oak,ebony,flax,teal,ivory,sphere,candle,shelf} from './insideKit.js'
import {sides,gear,desk,rod,station,wheel,dark,jade} from './guildHallKit.js'

const X=.36,R=3.98,lapis=0x153253,glaze=0x287e84

function rose(m,stage){
  const {b}=m,slab=(c,y,r,h)=>b.shape(rod,c,X,y,0,r,h,r)
  for(const [c,y,r,h] of [[ebony,-.552,4.173,.135],[brass,-.476,4.197,.055],[walnut,-.326,4.114,.273],[ink,-.289,4.139,.189],[gold,-.159,4.168,.047],[ebony,-.094,4.085,.092],[jade,-.025,4.086,.05]])slab(c,y,r,h)
  for(let j=0;j<24;j++){
    const a=(j+.5)*TAU/24
    b.box(brass,X+sin(a)*4.11,-.29,cos(a)*4.11,.244,.122,.051,a)
    b.box(teal,X+sin(a)*4.151,-.29,cos(a)*4.151,.085,.085,.03,a,0,PI/4)
  }
  for(const [r,c] of [[3.94,brass],[3.693,gold],[3.43,brass],[2.94,brass],[2.876,bronze],[2.269,brass],[1.345,brass],[1.242,gold],[.388,brass]]){
    hoop(b,c,X,.006,0,r,.016,72,true)
  }
  for(let i=0;i<120;i++){
    const a=i*TAU/120
    b.box(i%5===0?ivory:brass,X+sin(a)*3.561,.014,cos(a)*3.561,.032,.011,i%5?.104:.185,a)
    if(i%3===0)b.box(m.tone(i%2?0x204951:lapis),X+sin(a)*3.193,.006,cos(a)*3.193,.46,.012,.453,a)
    if(i%5)continue
    b.box(i%10?gold:flax,X+sin(a)*3.194,.016,cos(a)*3.194,.157,.012,.157,a+PI/4)
    if(i%10)continue
    shaft(b,brass,[X+sin(a)*1.329,.008,cos(a)*1.329],[X+sin(a)*2.881,.006,cos(a)*2.881],.011)
    for(const q of sides)shaft(b,gold,[X+sin(a+q*.174)*.37,.014,cos(a+q*.174)*.37],[X+sin(a)*1.245,.014,cos(a)*1.245],.019)
  }
  if(stage>1)for(let i=0;i<48;i++){
    const a=(i+.5)*TAU/48
    b.box(i%2?glaze:ivory,X+sin(a)*3.815,.006,cos(a)*3.815,.386,.013,.166,a)
  }
  disk(b,brass,X,.015,0,.329,.02)
  disk(b,ink,X,.026,0,.262,.02)
  b.dot(gold,X,.041,0,.229,.031,.229)
}
function cupola(m,stage){
  const {b}=m
  // Meridians climb a curved, truncated copper shell. Its two centre leaves
  // roll sideways on the inner rail to uncover a field of gilded stars.
  const base=2.426,steps=11
  const point=(a,t,r=R)=>[r*sin(a)*cos(t),base+2.74*sin(t),-r*cos(a)*cos(t)]
  function segment(b,g,i,r){
    const da=PI/16,a=(i+.5)*da
    for(let j=0;j<steps;j++){
      const t=(j+.5)*.091,rad=r*cos(t),pitch=Math.atan2(r*sin(t),2.74*cos(t))
      const h=.091*Math.hypot(2.74*cos(t),r*sin(t))
      const [x,y,z]=point(a,t,r)
      const c=stage>=2&&j>7?glaze:j%4===0?0x193e5c:lapis
      b.box(m.tone(c,.91,.13),x,y,z,rad*da+.027,h+.014,.083,-a,pitch)
      shaft(b,j%4?bronze:gold,point(i*da,t,.966*r),point((i+1)*da,t,.966*r),j%4?.01:.025)
      shaft(b,brass,point(i*da,t-.046,r),point(i*da,t+.046,r),.068)
      if(j===steps-1)shaft(b,gold,point(i*da,t,r),point((i+1)*da,t,r),.078)
      for(let k=0;k<4;k++){
        const s=.009+m.r()**6*.034
        const p=point((i+m.r())*da,t+(m.r()-.5)*.066,r-.107)
        p[1]-=.065
        facet(g,m.pick([0x9edaff,0xeaf5ff,gold,0x688aaf]),...p,s)
      }
    }
  }
  for(const side of sides){
    const o=m.mobile(X,0,0,(b,g)=>{
      for(let i=0;i<3;i++)segment(b,g,side>0?i:-1-i,3.72)
    },(o,t)=>{
      const split=.134+.33*(1-m.world.day.value)+.11*sin(t*.446+side*.037)
      o.rotation.y=-side*split
    })
    o.name='Copper shutter'
  }
  m.at(X,0,0,0,()=>{
    for(let i=-8;i<8;i++)if(i>2||i< -3)segment(m.b,m.g,i,R)
    for(let i=-3;i<3;i++)segment(m.b,m.g,i,R+.019)
    for(const q of sides){
      const a=q*.546
      for(let i=1;i<=steps;i++)shaft(b,gold,point(a,(i-1)*.091),point(a,i*.091),.034)
    }
    for(let i=0;i<48;i++){
      const a=i*PI/48-PI/2,a1=a+PI/48
      shaft(b,bronze,point(a,.008),point(a1,.008),.097)
      shaft(b,gold,point(a,.044),point(a1,.044),.038)
      facet(b,gold,...point(a,.013,R-.097),.038)
    }
  })
}
function telescope(m,stage){
  const {b,g}=m,z=-1.565
  for(const [c,y,r,h] of [[ink,.1,.85,.2],[bronze,.203,.812,.073],[brass,.26,.709,.05],[teal,.31,.658,.085],[bronze,.43,.458,.21],[brass,.56,.415,.117],[lapis,.974,.327,.798],[gold,1.348,.433,.087],[jade,1.459,.55,.161],[bronze,1.566,.579,.104]]){
    disk(b,c,X,y,z,r,h)
  }
  for(let i=0;i<16;i++) {
    const a=i*TAU/16
    disk(b,i%4?brass:gold,X+sin(a)*.333,.968,z+cos(a)*.331,.032,.698)
  }
  gear(m,X,1.357,z+.552,.342,21,.405)
  gear(m,X+.45,1.357,z+.557,.127,8,-.405*21/8,.13)
  for(const q of sides){
    shaft(b,brass,[X+.413*q,1.558,z+.15],[X+.039*q,2.162,z],.089)
    sphere(b,brass,X,2.178,z,.331)
  }
  const o=m.mobile(X,2.181,z,(b,g)=>{
    const tube=(c,y,r,h)=>b.shape(rod,c,0,y,0,r,h,r)
    for(const [c,y,r,h] of [[ebony,-1.552,.143,.52],[brass,-1.699,.164,.058],[gold,-1.442,.191,.191],[teal,-1.223,.228,.423],[brass,-.972,.277,.261],[lapis,-.619,.314,.741],[brass,.026,.38,.725],[glaze,.984,.401,1.416],[bronze,1.662,.488,.237],[brass,1.957,.519,.544],[dark,2.242,.499,.032],[gold,2.275,.523,.049],[lapis,2.306,.477,.044]])tube(c,y,r,h)
    for(const [y,r] of [[-1.284,.258],[-1.142,.241],[-.788,.343],[-.395,.345],[.276,.427],[.527,.424],[.633,.423],[1.416,.436],[1.566,.489],[1.781,.527],[2.114,.553]])tube(gold,y,r,.052)
    for(let i=0;i<16;i++){
      const a=TAU*i/16
      disk(b,brass,sin(a)*.405,1.042,cos(a)*.405,.023,.956)
      facet(b,ivory,sin(a)*.531,1.957,cos(a)*.531,.047)
    }
    sphere(g,0x1faccd,0,2.351,0,.439,.105,.439)
    sphere(g,0x24369c,0,2.376,0,.393,.091,.397)
    sphere(g,0x82dfff,-.17,2.449,.077,.143,.017,.126)
    sphere(g,ivory,-.187,2.461,.117,.049,.018,.059)
    if(stage>=1){
      for(const y of [.726,1.361])b.box(brass,-.241,y,.409,.104,.089,.424)
      disk(b,bronze,-.241,.996,.584,.091,1.31)
      disk(b,gold,-.241,1.651,.584,.119,.164)
      disk(g,cyan,-.241,1.74,.584,.084,.037)
    }
  },(o,t)=>{
    o.rotation.set(1.052+.137*sin(t*.395),1.033+.221*cos(t*.242),0,'YXZ')
  })
  o.name='The transit telescope'
  m.light(2.072,2.796,-.361,cyan,1.71,1.82,0)
  for(const q of sides){
    const xx=X+q*1.26
    disk(b,ink,xx,.228,z-.885,.251,.456)
    disk(b,brass,xx,.462,z-.885,.326,.092)
    candle(m,xx,.51,z-.885,1.456,true)
  }
}

function atlas(m,x,z,exhibits){
  const {b}=m
  for(const [c,y,r,h] of [[bronze,.07,.513,.152],[brass,.174,.421,.051],[walnut,.473,.136,.556],[brass,.766,.435,.061]])disk(b,c,x,y,z,r,h)
  sphere(b,lapis,x,1.371,z,.454)
  hoop(b,gold,x,1.371,z,.572,.029)
  hoop(b,bronze,x,1.371,z,.541,.031,44,true)
  m.mobile(x,1.371,z,(b,g)=>{
    for(let i=0;i<12;i++){
      const a=i*TAU/12
      shaft(b,brass,[sin(a)*.397,-.227,cos(a)*.397],[sin(a)*.397,.227,cos(a)*.397],.015)
    }
    for(let j=0;j<exhibits.length;j++){
      const a=j*1.049,c=exhibits[j].color
      facet(g,c,sin(a)*.477,.151*sin(6*a+.1),cos(a)*.477,.048*exhibits[j].grade)
    }
    hoop(b,brass,0,0,0,.613,.026)
    hoop(b,gold,0,0,0,.643,.028,48,true)
  },(o,t)=>o.rotation.set(.417,t*.379,.2))
  m.light(x,1.37,z,0x4f82ff,1.77,1.28,.668)
}
export function observatory(m,{stage,exhibits}){
  const {b,g}=m
  rose(m,stage)
  cupola(m,stage)
  for(let i=0;i<8;i++){
    const a=(i-3.5)*PI/8,r=3.94
    m.at(X+sin(a)*r,0,-cos(a)*r,-a,()=>{
      b.box(ebony,0,1.232,0,1.627,2.464,.16)
      if((i===3||i===4)&&stage>=1){
        g.box(0x2c5f9b,0,1.349,.095,1.4,1.91,.066)
        for(let k=0;k<48;k++)facet(g,ivory,(m.r()-.5)*1.227,.442+1.76*m.r(),.157,m.r()*.023)
        m.arch(0,1.247,.163,1.341,.997,.083,.156,brass)
        for(let k=-1;k<2;k++)b.box(brass,.314*k,1.309,.164,.018,1.776,.047)
      }else{
        m.at(0,0,.293,0,()=>shelf(m,1.388,1.927,'book',4))
      }
    })
    const a1=a-PI/16
    m.pillar(X+sin(a1)*r,0,-cos(a1)*r,2.369,.116)
  }
  m.pillar(X+3.94,0,0,2.369,.116)
  desk(m,-2.094,1.526,-1.014,true)
  atlas(m,2.932,1.218,exhibits)
  telescope(m,stage)
  if(stage===3)for(const q of sides){
    const x=X+q*2.079,y=2.837,z=-1.773
    shaft(b,gold,[x,y,z],[x,4.175,z],.016)
    sphere(b,brass,x,y,z,.297)
    sphere(g,q===1?cyan:gold,x,y,z,.226)
    m.mobile(x,y,z,(b,g)=>{
      hoop(b,brass,0,0,0,.441,.026,36,true)
      sphere(g,ivory,.44,0,0,.066)
      hoop(b,gold,0,0,0,.493,.018,45)
    },(o,t)=>o.rotation.set(t*.59,.67,q*.474))
  }
  station(m,-1.222,-1.274,2.226,'Master','Aligning the eyepiece','judge')
  station(m,-1.468,1.116,-.995,'Journeyman','Copying a star chart','write')
  station(m,1.864,-1.657,-1.537,'Apprentice','Setting the brass sight','judge',[1.557,-.593])
  station(m,2.206,.98,1.328,'Journeyman','Reading the celestial atlas','read')
  station(m,.723,.284,2.948,'Apprentice','Watching the transit','listen')
}
