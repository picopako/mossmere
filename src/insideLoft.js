import {PI,TAU,shaft,tip,facet,brass,gold,ink,sin,cos,abs,sqrt,walnut,oak,tea,ebony,honey,flax,ivory,teal,wine,gems,ring,sphere,jar,flowers,candle,book,table,basket,tapestry} from './insideKit.js'
import {portrait} from './insideExtension.js'
import {plinth,carpet} from './insideHouse.js'

const sides=[-1,1]
function pallet(m,q,j){
  const {b,r,world:w}=m,x=q*2.537,z=j*1.018,angle=-q*PI/2
  const {family,stage}=w.era
  const person=family[2*(j+2)+(q>0?1:0)]
  const c=!stage?0xab9076:person?gems[person.id%gems.length]:w.trim
  const d=stage?m.pick([flax,0xe8b77c,0xb8c1ac]):0xd1b78d
  m.at(x,0,z,angle,()=>{
    b.box(walnut,0,.129,0,.837,.158,1.702)
    for(const s of sides){
      b.box(oak,s*.406,.188,0,.069,.168,1.761)
      for(const t of sides){
        const h=t<0?.63:.312
        b.box(tea,s*.392,h*.5,t*.852,.082,h,.094)
        sphere(b,honey,s*.392,h,t*.852,.061)
      }
    }
    b.box(oak,0,.411,-.842,.751,.431,.082)
    b.box(honey,0,.608,-.841,.781,.055,.111)
    b.box(flax,0,.262,0,.759,.132,1.612)
    sphere(b,ivory,0,.334,-.551,.288,.067,.167)
    for(let i=-2;i<3;i++)for(let k=0;k<7;k++){
      const a=i*.149,f=k*.159-.274,h=.342-.009*abs(i)+.006*cos(k*3.3+i)
      b.box(m.tone((i+k)%2?c:d,.853,.259),a,h,f,.151,.043,.161)
      if((i+k)%2)b.box(d,a,h+.023,f,.056,.008,.056,.785)
      if(abs(i)===2)b.box((i+k)%2?c:d,i*.197,.284,f,.044,.133,.161)
    }
    b.box(c,0,.365,.736,.812,.069,.154)
    b.box(gold,0,.401,.716,.791,.007,.015)
    for(let i=-5;i<=5;i++)b.box(flax,i*.068,.311,.824,.028,.105+r()*.064,.022)
    if(stage&&person)book(m,.239,.409,.637,.241,.171,.041,c)
    if(stage>=2){
      // A little tester over each headboard. Its colour repeats the sitter's
      // coat in the portrait. The sleepers and their paths remain uncovered.
      for(const k of sides){
        b.box(tea,k*.423,.841,-.859,.054,1.673,.075)
        b.beam(oak,k*.423,1.166,-.833,k*.423,1.533,-.401,.041)
        sphere(b,brass,k*.423,1.709,-.839,.052)
      }
      b.box(oak,0,1.536,-.661,.889,.074,.613)
      b.box(c,0,1.411,-.356,.895,.216,.057)
      for(let i=-3;i<=3;i++){
        const y=1.296-.092*cos(i*.482)
        b.box(c,i*.127,y+.056,-.353,.127,.117,.058)
        b.box(flax,i*.127,y,-.351,.127,.031,.067)
      }
      if(stage===3)for(let k=-3;k<=3;k++){
        b.box(k%2?c:flax,k*.112,1.599,-.682,.113,.049,.64)
        b.box(brass,k*.112,1.393,-.312,.05,.064,.017,0,0,PI/4)
      }
    }
  })
  w.stop(1.452*q,z,'bed',q*PI/2,{bed:{x:q*3.088,y:.378,z,angle}})
}
function roof(m){
  const {b,g,r,world:w}=m
  const paint=[0xb89c86,0xe1ce99,0xa8bdb6,0x597f8d][w.era.stage]
  for(let j=-19;j<20;j++){
    const h=4.226-abs(j)*.145
    b.box(m.tone(paint,.89,.14),j*.207,h*.5,-2.941,.207,h,.191)
  }
  for(const q of sides){
    b.box(walnut,3.977*q,.679,0,.188,1.342,6.021)
    for(let i=0;i<28;i++)b.box(m.tone(oak),3.886*q,.664,-2.846+i*.211,.071,1.247,.207)
    for(const y of [.129,1.303])b.box(tea,q*3.899,y,0,.206,.155,6.114)
    b.box(honey,q*3.841,1.375,0,.141,.06,6.119)
    for(const z of [-2.8,-1.54,-.51,.51,1.54,2.68]){
      b.box(walnut,3.816*q,.724,z,.176,1.451,.157)
      const t=z < -1.53 ? 0:z < -1?3.415:3.714
      b.beam(tea,q*4.193,1.284,z,t*q,4.308-t*.721,z,.144)
      if(t>0) b.beam(oak,q*3.811,.783,z,q*3.738,1.562,z,.077)
    }
    b.beam(honey,q*4.271,1.313,-2.643,0,4.395,-2.643,.066)
    for(let i=0;i<23;i++){
      const x=(i+.5)*.187
      b.box(m.tone(0x525967),q*x,4.447-.725*x,-2.271,.248,.091,1.461,0,0,-q*.627)
      b.box(m.tone(0x646e76),q*x,4.431-.725*x,-1.741,.246,.106,.451,0,0,-q*.627)
    }
    b.box(tea,1.225*q,1.573,-2.754,.136,3.149,.169)
    b.box(tea,2.988*q,1.026,-2.755,.145,2.1,.172)
    b.beam(oak,1.218*q,1.439,-2.731,2.482*q,2.402,-2.731,.089)
    if(w.era.stage)tapestry(m,q*2.113,1.527,-2.629,.716,1.017,w.trim,q===1?1:0)
    for(const z of [-2.7,2.708])sphere(b,brass,q*3.799,1.237,z+.091,.054)
  }
  b.box(tea,0,1.294,-2.744,7.831,.111,.151)
  b.box(tea,0,4.234,-2.229,.192,.213,1.712)
  // A deep round oculus frames a painted night sky, a rising moon and distant pines.
  const y=2.496
  sphere(g,0x254a82,0,y,-2.687,.967,.967,.049)
  for(const [rad,c,z] of [[1.026,tea,-2.646],[.956,honey,-2.595],[.916,brass,-2.583]])ring(b,c,0,y,z,rad)
  sphere(g,0xa4ebff,.244,y+.186,-2.595,.319,.319,.038)
  for(let i=0;i<43;i++){
    const a=r()*TAU,u=.879*sqrt(r())
    facet(g,0xc3f6ff,u*cos(a),y+u*sin(a),-2.583,.009+r()*.014)
  }
  for(let k=-6;k<7;k++){
    const x=k*.121,h=y-sqrt(.835-x*x),v=.158+r()*.346
    for(let i=0;i<3;i++)tip(b,0x172635,x,h+v*(.171+i*.228),-2.568,.116-i*.023,v*.56,.041)
  }
  for(const j of [-1,0,1])b.box(walnut,j*.462,y,-2.503,.047,2*sqrt(.901**2-(j*.462)**2),.068)
  b.box(tea,0,y-.372,-2.491,1.638,.062,.083)
  m.light(.22,2.556,-2.283,0x80cdff,3.666,1.437,2.219)
}
function toys(m){
  const {b,world:w}=m
  // Carved rocking horse with two curved runners, a yarn mane and a saddle.
  m.at(-.959,0,.984,.391,()=>{
    for(const q of sides){
      for(let i=-5;i<5;i++)shaft(b,honey,[i*.083,.043+i*i*.005,q*.137],[(i+1)*.083,.043+(i+1)**2*.005,q*.137],.028)
      for(const k of sides)b.beam(tea,.238*k,.071,.137*q,.139*k,.292,.089*q,.049)
    }
    sphere(b,oak,0,.332,0,.28,.111,.133)
    sphere(b,w.trim,-.017,.405,0,.146,.066,.144)
    b.beam(oak,.152,.341,0,.257,.607,0,.137)
    sphere(b,oak,.309,.611,0,.153,.079,.086)
    for(const q of sides){
      facet(b,walnut,.227,.703,q*.054,.04,.078,.021)
      sphere(b,ink,.316,.641,q*.083,.017)
      for(let i=0;i<7;i++)sphere(b,flax,.124+i*.014,.403+i*.035,q*.053,.041)
    }
    b.beam(flax,-.241,.352,0,-.362,.187,0,.057)
  })
  basket(m,.993,0,.952,1.097)
  for(let i=0;i<7;i++)sphere(b,m.pick(gems),.993+.149*sin(i),.293+.056*cos(i*3),.952+.141*cos(i),.094)
  for(let i=0;i<5;i++)b.box(m.pick(gems),.818+m.r()*.49,.069,1.312+m.r()*.42,.129,.131,.126,m.r())
}
function mobile(m){
  const {b,world:w}=m
  for(const q of sides){
    const X=q*2.072
    b.beam(tea,X,2.963,-2.567,X,2.963,-.883,.094)
    shaft(b,brass,[X,2.951,-.934],[X,2.627,-.934],.018)
    m.mobile(X,2.638,-.934,b=>{
      for(let i=0;i<9;i++){
        const a=TAU*i/9,x=.474*sin(a),z=.474*cos(a),h=.491+.207*abs(cos(a))
        const person=w.era.family[i]
        const c=person?gems[person.id%gems.length]:gold
        shaft(b,brass,[0,0,0],[x,-.114,z],.013)
        shaft(b,honey,[x,-.114,z],[x,-h,z],.009)
        if(i%2)for(let k=0;k<4;k++)b.box(c,x,-h,z,.057,.186,.042,0,0,PI*k/4)
        else {
          sphere(b,c,x,-h,z,.099)
          ring(b,gold,x,-h,z,.137,0,PI*.39)
        }
      }
      sphere(b,gold,0,-.064,0,.131)
    },(o,t)=>{o.rotation.y=q*.229*t;o.rotation.x=.061*sin(t*1.394)})
  }
}
export function sleepingLoft(m){
  const {b,world:w}=m
  plinth(m);roof(m)
  const {stage}=w.era
  if(stage)carpet(m,0,.011,1.865+stage*.31,3.377+stage*.197,stage===3?teal:w.trim)
  if(stage===3)mobile(m)
  for(let j=-2;j<=2;j++)for(const q of sides)pallet(m,q,j)
  m.at(0,0,-2.153,0,()=>{
    table(m,2.837,.625,.718)
    for(const q of sides){
      candle(m,q*1.269,.722,-.027,1.103,true)
      candle(m,q*1.082,.722,.095,.811)
    }
    flowers(m,-.731,.722,-.019,1.227)
    for(let i=0;i<4;i++)book(m,.643,.732+.077*i,-.007,.482-i*.032,.323,.076)
    jar(m,.211,.724,-.071,.842,teal)
    if(stage)portrait(m,-.196,.974,-.138,.606)
  })
  // A cedar keepsake chest bound in two narrow brass straps.
  m.at(-1.128,0,2.371,-.138,()=>{
    b.box(walnut,0,.181,0,.841,.332,.516)
    b.box(oak,0,.392,0,.864,.104,.533)
    for(const q of sides){
      b.box(brass,.296*q,.231,0,.071,.431,.548)
      for(let i=0;i<4;i++)sphere(b,gold,.296*q,.086+i*.094,.282,.016)
    }
    b.box(brass,0,.321,.285,.102,.151,.033)
    sphere(b,ink,0,.321,.306,.024)
    book(m,.067,.453,0,.312,.231,.062)
  })
  if(stage)toys(m)
  // Recessed ladder hatch, framed flush with the floor.
  b.box(ebony,0,.013,2.552,1.168,.038,.822)
  for(const q of sides){
    b.box(oak,q*.562,.071,2.555,.093,.117,.894)
    b.box(honey,q*.382,.158,2.717,.07,.317,.072)
    sphere(b,brass,q*.382,.324,2.717,.049)
  }
  for(let i=0;i<4;i++)b.box(tea,0,.039,2.274+.187*i,.791,.046,.059)
  w.flame.position.set(-.764,1.427,-1.673)
  w.ticks.push(()=>{
    w.rim.color.set(0x78c9ff);w.rim.intensity=1.415
    w.flame.intensity*=1.68
  })
}
