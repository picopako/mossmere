import {PI,TAU,tint,shaft,hoop,tip,disk,facet,brass,ink,bronze,gold,pale,warm,cyan,sin,cos,max,min,abs,floor,sqrt,walnut,oak,tea,ebony,honey,flax,ivory,iron,clay,teal,sky,leaf,red,wine,gems,ring,sphere,cup,jar,bottle,flowers,candle,food,book,shelf,table,chair,barrel,basket,tapestry} from './insideKit.js'
const chalk=0xc9b599,slate=0x786e64
const both=[-1,1]
const paints=[0xffecca,0xf1d6ad,0xe6dec2,0xffdfaa,0xcbe8dd,0xd4d9c8,0xd0dded]
export function plinth(m,stone=false){
  const {b,r,world:{era:{stage,family},trim}}=m
  // The bottom two mouldings are cut walnut, with brass fillets and pinned
  // corner caps. The top course is a mixture of face stone and exposed brick.
  for(const [y,w,h,d,c] of [[-.686,8.58,.133,6.584,ebony],[-.61,8.472,.052,6.476,brass],[-.538,8.36,.13,6.36,tea],[-.459,8.511,.048,6.51,oak],[-.422,8.477,.029,6.474,gold],[-.273,8.358,.28,6.354,ebony],[-.113,8.317,.052,6.315,honey],[-.084,8.215,.034,6.21,ebony]])b.box(c,0,y,0,w,h,d)
  for(const q of both){
    for(const k of both){
      const x=q*4.052,z=k*3.044
      b.box(bronze,x,-.26,z,.356,.304,.356)
      b.box(brass,x,-.261,z,.37,.248,.37)
      for(let i=0;i<3;i++)sphere(b,gold,x+.177*q,-.352+i*.089,z+.026*k,.027)
      for(let i=0;i<3;i++)sphere(b,gold,x+.026*q,-.352+i*.089,z+.177*k,.027)
      b.cyl(tea,x*.931,-.815,z*.93,.191,.193,.191)
    }
    for(let i=0;i<16;i++)b.box(m.tone(tea,.72,.52),-3.649+i*.486,-.272,3.178*q,.478,.265,.027)
    for(let i=0;i<12;i++)b.box(m.tone(tea,.72,.52),4.18*q,-.272,-2.642+i*.48,.024,.265,.473)
    for(let j=-2;j<=2;j++)b.box(brass,4.198*q,-.272,j*1.181,.025,.122,.122,0,.785)
  }
  for(let j=-3;j<=3;j++)b.box(brass,j*1.031,-.272,3.198,.126,.126,.024,0,0,.785)
  for(const q of both){
    b.box(walnut,4.026*q,-.035,0,.159,.106,6.181)
    b.box(oak,0,-.034,3.028*q,7.904,.114,.145)
    b.box(brass,3.972*q,.023,0,.017,.009,5.966)
    b.box(brass,0,.024,2.984*q,7.924,.011,.021)
  }
  if(stone||(!family&&stage>=2)){
    const isMarble=m.world.id==='chapel'||m.world.id==='castle'
    for(let i=0;i<16;i++)for(let j=0;j<12;j++){
      const x=(i-7.5)*.496,z=(j-5.5)*.496
      const border=i===1||i===14||j===1||j===10
      const c=stage===3?(i+j)%2?trim:0xe8cea0
        :stage===2?border?trim:(i+j)%2?0x896553:0xd0ad7c
        :isMarble?(i+j)%2?0x927f69:0xd4be97:stage?0xb39176:0x83776d
      b.box(m.tone(c,.81,.357),x,-.039+r()*.007,z,.491,.077,.491)
      if((isMarble||stage>=2)&&(i+j)%2)b.box(m.tone(stage>=2?gold:0xa89a7c),x,.004,z,.122,.009,.122,.785)
    }
  }else{
    const colors=stage===0?0x8c6a51:stage===1?m.pick([0x966038,0x96582d,0x986644,0xa7704a,0x956242]):stage===2?0xdca76d:0x9d542d
    for(let j=0;j<23;j++){
      const z=(j-11)*5.936/23
      let x=-3.963
      while(x<3.95){
        const w=min(3.963-x,(x<-3.95?.52:1.51)+r()*1.46)
        b.box(m.tone(colors,.781,.455),x+w/2,-.034+r()*.004,z,w-.009,.067,.251)
        for(const q of both)for(const k of both)b.cyl(walnut,x+w*.5+q*(w*.5-.064),.002,z+.069*k,.01,.009,.01)
        x+=w
      }
    }
  }
}
function panel(m,x,w,h,stone,paint){
  const {b,r}=m
  b.box(stone?0x564e4d:paint,x,h*.5,-.128,w,h,.274)
  if(stone){
    for(let j=0;j<h/.268;j++){
      const Y=.134+j*.268
      let u=0
      while(u<w-.011){
        let l=min(w-u,(j%2&&u===0?.163:.326)+r()*.377)
        if(w-u-l<.122)l=w-u
        b.box(m.tone(paint,.737,.481),x-w*.5+u+l*.5,Y,.016+r()*.015,l-.012,.254,.089)
        u+=l
      }
    }
  }else{
    const n=Math.ceil(w/.198)
    for(let i=0;i<n;i++)b.box(m.tone(tea),x+(i-(n-1)*.5)*w/n,.546,.054,w/n-.006,1.088,.081)
    for(let i=0;i<4;i++)b.box(i%2===0?oak:walnut,x,[.09,.203,1.015,1.129][i],.091,w,i===0?.168:.061,.126)
  }
}
function post(m,x,h,stone){
  const {b}=m
  const c=stone?0xae9880:tea
  b.box(c,x,h*.5,.112,.218,h,.243)
  if(stone){
    for(let j=0;j<h/.45;j++)b.box(m.tone(c),x,j*.45+.216,.176,.278,.432,.271)
  }
  for(const f of [0,1]){
    b.box(stone?slate:walnut,x,f?h-.169:.169,.12,.324,.347,.333)
    b.box(stone?chalk:oak,x,f?h-.312:.312,.134,.367,.079,.367)
    b.box(brass,x,f?h-.235:.235,.13,.351,.032,.36)
  }
}
function traverse(m,w,h,stone){
  const {b}=m
  b.box(stone?slate:walnut,0,h+.019,0,w+.212,.219,.471)
  b.box(stone?chalk:oak,0,h+.112,0,w+.252,.092,.541)
  b.box(stone?brass:honey,0,h+.065,.246,w+.231,.033,.025)
  if(!stone)for(const q of both)b.beam(tea,q*(w/2-.154),h-.816,.091,q*(w/2-1.038),h-.073,.091,.101)
}
export function arch(m,x,y,z,w,h,ornate=false){
  const {b,g,r}=m
  const R=w*.493,H=h-R
  const colors=ornate?m.pick([[0xfddb94,0x66c5d9,0x3477ad,0xb04c55],[0xf6d986,0xbf7270,0x3da7ac,0x6c5098],[0x619acc,0xb97045,0x779aca,0xf7d28a]]):paints
  for(const q of both){
    b.box(tea,x+q*R,y+H*.5,z+.036,.113,H,.094)
    b.box(brass,x+q*(R-.047),y+H*.5,z+.08,.012,H,.027)
  }
  const sx=w/10,sy=H/13
  for(let i=0;i<10;i++)for(let j=0;j<13;j++){
    const X=x+sx*(i-4.5),Y=y+(j+.5)*sy
    const c=ornate?colors[m.r()>.935?0:Math.min(3,Math.floor(Math.abs(4.5-i)*.67+.277))]:m.pick(colors)
    g.box(m.tone(c,.806,.233),X,Y,z,sx+.002,sy+.002,.022)
  }
  for(let j=0;j<36;j++){
    const a=-PI/2+(j+.5)*PI/36
    const u=sin(a),v=cos(a)
    b.box(tea,x+u*R,y+H+v*R,z+.034,.129,.097,.121,0,0,-a)
    g.box(ornate?colors[(j>>2)%4]:m.pick(colors),x+u*R*.497,y+H+v*R*.497,z,.082,R,.029,0,0,-a)
  }
  for(let i=0;i<6;i++){
    const a=(i/5-.5)*PI
    shaft(b,iron,[x,y+H,z+.072],[x+sin(a)*R,y+H+cos(a)*R,z+.072],.017)
  }
  for(let j=-7;j<7;j++){
    for(const k of both){
      const B=k*H*.259
      let a=-R,d=R
      const center=H*.5+H*.126*j
      const u=(-center)*R/B,v=(H-center)*R/B
      a=max(a,min(u,v));d=min(d,max(u,v))
      if(a<d)shaft(b,iron,[x+a,y+center+B*a/R,z+.048],[x+d,y+center+B*d/R,z+.048],.0097)
    }
  }
  for(let k=-1;k<2;k++)b.box(tea,x+k*R*.5,y+H*.5,z+.081,.045,H,.039)
  for(let j=0;j<=2;j++)b.box(tea,x,y+j*H*.5,z+.081,w,.054,.056)
  b.box(ornate?chalk:honey,x,y-.068,z+.066,w+.225,.131,.253)
  ring(b,brass,x,y+H,z+.085,R*.403)
  m.light(x,y+H*.671,z+.252,ornate?0xffce83:0xffe3bb,2.55,1.44,.772)
}
export function roomShell(m,{stone=false,height=3.434,paint=0xd6ba8c,open=false,basilica=false,roof=true}={}){
  const {b,r,world:{era:{stage},trim}}=m,h=height
  if(stage===2)paint=stone?0xb2a18e:0xd7b28a
  if(stage===3)paint=stone?0xe0ccad:0xb1c8bd
  m.world.eaves=h
  plinth(m,stone)
  m.at(0,0,-2.948,0,()=>{
    if(!open)panel(m,0,8,h,stone,paint)
    if(open)for(const q of both)panel(m,2.95*q,1.94,h*.625,false,paint)
    traverse(m,8,h,stone)
    for(const x of [-3.91,-1.504,1.503,3.91])post(m,x,h,stone)
    if(!open)for(const q of both){
      arch(m,q*2.687,1.212,.095,basilica?1.668:1.352,h-1.521,basilica||stage===3)
      if(!stone&&stage)for(const k of both){
        // Tied velvet side curtains.
        const a=m.world.trim
        for(let j=0;j<9;j++){
          const off=(j-4)*.048
          const fib=tint(a,.754+.242*cos(j*3))
          const x=q*2.688+k*(.718+off),Y=h-.21
          b.beam(fib,x,Y,.256,q*2.688+k*(.782+off*.45),1.987,.263,.051)
          b.beam(fib,q*2.688+k*(.782+off*.45),1.987,.263,x,1.051+r()*.076,.233,.051)
        }
        b.box(gold,q*2.688+k*.782,1.975,.277,.254,.067,.153)
      }
    }
  })
  m.at(-3.928,0,0,PI/2,()=>{
    if(!open)panel(m,0,5.962,h,stone,paint)
    traverse(m,5.963,h,stone)
    for(const x of [-2.848,.076,2.848])post(m,x,h,stone)
    if(!open){
      arch(m,1.476,1.208,.089,1.544,h-1.509,basilica||stage===3)
      if(stage)tapestry(m,-1.334,2.121,.175,1.133,1.62,trim,1)
    }
  })
  if(stage){
    // Carved dentils on the new cornice, then enamelled fretwork and a
    // scalloped silk valance above the back wall.
    for(const [x,z,angle,width] of [[0,-2.707,0,7.84],[-3.693,0,PI/2,5.92]]){
      m.at(x,h-.176,z,angle,()=>{
        b.box(stage===1?oak:trim,0,0,0,width,.218,.099)
        for(const s of both)b.box(stage===1?honey:gold,0,s*.108,.041,width,.032,.058)
        for(let i=-Math.floor(width/.41);i<=width/.41;i++){
          const X=i*.203
          b.box(i%3||stage===1?honey:gold,X,0,.069,.081,.081,.038,0,0,PI/4)
        }
        if(stage===3)for(let i=0;i<5;i++){
          for(let j=-8;j<=8;j++){
            const depth=.064+.266*cos(j*.184)
            b.box(tint(trim,.94+.299*cos(j*2.73)),(i-2+j/17)*width/5,-.107-depth/2,.051,width/85+.002,depth,.055)
            b.box(brass,(i-2+j/17)*width/5,-.11-depth,.056,width/85,.024,.063)
          }
        }
      })
    }
  }
  // Exposed rafter ends with metal straps.
  for(const x of [-3.934,-1.501,1.505,3.919]){
    b.box(walnut,x,h,-2.745,.22,.246,1.22)
    b.box(tea,x,h-.256,-2.671,.176,.216,.694,-.001,-.678)
    b.box(iron,x,h,-2.262,.245,.265,.069)
    b.box(honey,x,h,-2.126,.186,.199,.017)
    sphere(b,brass,x,h,-2.107,.034)
  }
  if(roof){
    const peak=h+(basilica?1.348:1.052)
    for(let i=-15;i<=15;i++){
      const top=(peak-h-.064)*(1-Math.abs(i)/16)
      b.box(m.tone(stone?0x817771:paint),i*.249,h+.119+top*.5,-2.964,.25,top,.084)
    }
    const rr=m.pick([0x384b5d,0x554454,0x304850,0x385361,0x693932])
    for(const q of both){
      b.beam(tea,q*4.206,h+.117,-2.945,0,peak,-2.945,.142)
      b.beam(tea,q*2.965,h+.124,-2.944,q*1.356,peak-.335,-2.945,.088)
      for(let j=0;j<29;j++){
        const u=(j+.5)/29
        b.box(m.tone(rr),q*u*4.23,peak-(peak-h-.094)*u+.117,-2.987,.168,.091,.661,0,0,-q*.252)
      }
    }
    b.box(tea,0,(h+peak)*.5,-2.944,.191,peak-h,.216)
    if(!m.world.era.family&&m.world.id!=='inn'){
      ring(b,brass,0,h+.539,-2.792,.249)
      b.box(gold,0,h+.542,-2.789,.181,.18,.085,0,0,.785)
    }
    sphere(b,brass,0,peak+.13,-2.935,.116)
    tip(b,gold,0,peak+.317,-2.935,.097,.29)
  }
}
export function carpet(m,x,z,w,d,c,accent=flax){
  const {b}=m
  b.box(tint(c,.53),x,.011,z,w,.021,d)
  b.box(c,x,.024,z,w-.076,.014,d-.084)
  for(const q of both){
    for(const r of [.077,.137]){
      b.box(accent,x+q*(w*.5-r),.032,z,.021,.012,d-.151)
      b.box(accent,x,.032,z+q*(d*.5-r),w-.141,.012,.022)
    }
    for(let j=0;j<w/.048-2;j++)b.box(flax,x-w*.5+.056+j*.048,.009,z+q*d*.502,.024,.01,.09+m.r()*.057)
    for(let j=0;j<d/.232-2;j++)b.box(accent,x+q*(w*.5-.226),.034,z-d*.5+.215+j*.232,.064,.012,.064,.785)
  }
  const rr=min(.461,min(w,d)*.192)
  for(const r of [rr,rr*.37])b.box(r===rr?tint(accent,.8):accent,x,.034,z,r*1.112,.014,r*1.112,.785)
  b.box(tint(c,.72),x,.041,z,rr*.852,.009,rr*.852,.785)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    b.box(gold,x+sin(a)*rr*.72,.045,z+cos(a)*rr*.72,rr*.23,.012,rr*.396,a)
  }
}
export function fire(m,x,z,s=1,forge=false){
  const {b,g,r}=m
  const w=s*1.943,h=s*1.385
  b.box(0x392a24,x,h*.56,z,w,h*1.12,.724)
  b.box(0x232021,x,.581*s,z+.364,w*.731,h*.81,.077)
  for(const q of both){
    for(let j=0;j<5;j++)b.box(m.tone(forge?0x5e5754:0x907b68),x+q*w*.43,s*(.121+j*.239),z+.238,.352*s,.229*s,.642*s)
  }
  for(let j=0;j<9;j++){
    const a=j*PI/8-PI/2
    b.box(m.tone(0xaa9180),x+sin(a)*.753*s,.721*s+.61*s*cos(a),z+.41,.29*s,.29*s,.388*s,0,0,-a)
  }
  b.box(tea,x,h+.088,z+.208,w+.287,.18,.888)
  b.box(oak,x,h+.166,z+.216,w+.333,.068,.969)
  b.box(0x887266,x,.064,z+.536,w+.093,.15,1.126*s)
  for(let j=0;j<10;j++){
    b.box(m.tone(forge?0x5e5452:0x93674d),x,s*(1.681+j*.222),z-.018,(1.36-min(.371,j*.096))*s,.211*s,.619*s)
    if(j%2===0)b.box(walnut,x+.135,s*(1.681+j*.222),z+.294*s,.014,.205*s,.021)
  }
  b.box(0x6e5546,x,3.85*s,z-.024,1.22*s,.254*s,.765*s)
  b.box(0x443330,x,4.038*s,z-.024,.857*s,.163*s,.416*s)
  for(let i=0;i<9;i++){
    const X=x+(r()-.5)*.95*s,Z=z+.657+r()*.152
    b.pole(m.tone(0x40251c),X,.241*s,Z,.094*s,.716*s,.093*s,r()*.7,PI/2+r()*.15)
    facet(g,m.pick([0xba3b15,0xff6915,0xffb526]),X,.31*s,Z,.147*s,.102*s,.165*s)
  }
  // Offset, curved tongues of fire. Hot cores show through the iron grate
  // while each layer rises and leans with a slightly different period.
  for(let layer=0;layer<3;layer++){
    m.mobile(x,.252*s,z+.581+layer*.113,(_b,g)=>{
      for(let i=-3;i<=3;i++){
        const X=(i+.42*(r()-.5))*.133*s
        const h=(.442+.273*r())*(1-.75*abs(X))*(1-layer*.216)*s
        const phase=r()*TAU,rad=(.072+r()*.052)*s
        const hot=tint(layer===2?0xffffb4:0xffd351,1),cool=tint(layer===2?0xff9425:0xe9410b,1)
        for(let j=0;j<8;j++){
          const u=j/7,R=rad*max(.008,.791+.46*sin(PI*u*1.362)-.492*u),c=hot.clone().lerp(cool,u)
          for(let k=0;k<7;k++){
            const a=TAU*k/6,v=g.p.length/3
            g.p.push(X+R*sin(a)+.083*u*cos(phase+u*5),u*h,R*.73*cos(a))
            g.n.push(sin(a),0,cos(a))
            g.c.push(c.r,c.g,c.b)
            if(k&&j)g.i.push(v-8,v-7,v,v-8,v,v-1)
          }
        }
      }
    },(o,t)=>{
      const u=t*(5.549+layer*1.564)+layer
      o.scale.y=m.world.fireSize*(.859+.118*sin(u)+.082*cos(u*2.643))
      o.rotation.z=.078*cos(u*1.547)
    })
  }
  for(const y of [.275,.404])b.box(iron,x,y*s,z+.922,1.051*s,.032,.044)
  for(let j=-2;j<=2;j++)b.box(iron,x+j*.198*s,.311*s,z+.926,.024,.289*s,.044)
  m.light(x,.578*s,z+.973,0xff872a,3.453,4.884,2.364)
  m.light(x,.318*s,z+.881,0xff9a21,1.884,2.113,1.373)
  for(const q of both){candle(m,x+q*.796*s,h+.205,z+.314,.975);candle(m,x+q*.606*s,h+.205,z+.229,.741)}
  if(!forge){
    const color=m.world.trim
    ring(b,brass,x,h+.849,z+.391,.351)
    if(m.world.id==='inn'){
      // The Gilded Hare in relief, leaping across a dark enamel roundel.
      m.at(x,h+.849,z+.431,0,()=>{
        b.cyl(0x353040,0,0,-.023,.338,.066,.338,0,PI/2)
        b.puff(gold,-.034,-.023,.049,.163,.097,.042,0,0,.326)
        b.puff(gold,.134,.067,.051,.079,.069,.049)
        b.puff(ivory,-.209,-.024,.062,.042)
        b.puff(ink,.157,.081,.099,.012)
        for(const q of both){
          b.puff(gold,.041+.042*q,.179,.06,.032,.129,.022,0,0,.562-q*.21)
          b.beam(gold,-.094,-.071,.053,-.191,-.151+q*.022,.048,.031)
          b.beam(gold,.041,-.057,.053,.183,-.048+q*.031,.053,.027)
        }
      })
    }else{
      b.box(color,x,h+.841,z+.393,.479,.475,.091,0,0,.785)
      b.box(gold,x,h+.848,z+.452,.181,.181,.044,0,0,.785)
    }
    for(const q of both){
      b.box(iron,x+q*.524*s,.31*s,z+.941,.084,.377,.117)
      sphere(b,brass,x+q*.524*s,.512*s,z+.941,.078)
    }
  }
}
export function setTable(m,x,z,w,d,c,home=true){
  m.at(x,0,z,0,()=>{
    const {b}=m
    table(m,w,d,.576)
    b.box(c,0,.588,0,.445,.016,d+.064)
    for(const q of both){
      b.box(flax,q*.181,.6,0,.024,.012,d+.064)
      b.box(c,0,.501,(d*.5+.024)*q,.445,.163,.024)
      for(const k of both)b.box(flax,k*.18,.501,(d*.5+.039)*q,.024,.158,.013)
    }
    food(m,w*.237,.58,d*.095,.99,home)
    food(m,-w*.28,.58,-d*.103,.963)
    bottle(m,w*.387,.58,-d*.295,1.179)
    cup(b,ivory,-w*.397,.587,d*.244,.083,.117)
    cup(b,clay,w*.173,.585,d*.351,.07,.114)
    candle(m,0,.613,-.041,.977,true)
  })
}
function bed(m,x,z,c){
  const {b,r}=m
  m.at(x,0,z,0,()=>{
    for(const q of both)for(const k of both){
      const h=k<0?1.091:.605
      b.box(tea,q*.612,h*.5,k*.921,.097,h,.089)
      sphere(b,honey,q*.612,h,k*.921,.082)
    }
    b.box(tea,0,.219,0,1.284,.271,1.898)
    b.box(oak,0,.549,-.894,1.267,.683,.11)
    b.box(honey,0,.895,-.894,1.264,.077,.114)
    b.box(tea,0,.369,.897,1.231,.282,.065)
    b.box(flax,0,.383,0,1.187,.164,1.727)
    for(const q of both)sphere(b,ivory,q*.276,.466,-.57,.263,.068,.173)
    for(let i=0;i<8;i++)for(let j=0;j<7;j++){
      const X=(i-3.5)*.146,Z=(j-3)*.159+.217
      b.box((i+j)%2?m.tone(c):m.tone(flax),X,.479,Z,.148,.025,.16)
      if((i+j)%2)b.box(flax,X,.494,Z,.057,.006,.057,.785)
    }
    b.box(c,0,.485,.786,1.21,.051,.2)
    if(m.world.era.stage>=2){
      b.box(tea,0,1.755,-.947,1.407,.112,.103)
      b.box(honey,0,1.76,-.207,1.418,.105,.115)
      for(const q of both){
        b.box(tea,q*.616,1.143,-.209,.064,1.215,.065)
        sphere(b,gold,q*.616,1.895,-.209,.078)
      }
      // The open tester leaves the sleepers visible from the cutaway.
      const family=m.world.era.family
      for(let j=-6;j<=6;j++){
        const n=family.length?family[(j+6)%family.length]:null
        const dye=m.world.era.stage===3&&n?gems[n.id%gems.length]:c
        const drop=.22-.08*abs(j)/6
        b.box(dye,j*.101,1.718-drop*.5,-.158,.102,drop,.062)
        b.box(flax,j*.101,1.728-drop,-.121,.092,.033,.012)
      }
    }
    if(m.world.era.stage>=2)for(const q of both){
      b.beam(oak,q*.62,.976,-.93,q*.62,1.751,-.93,.043)
      b.beam(oak,q*.62,1.755,-.93,q*.62,1.771,-.227,.045)
      for(let j=0;j<11;j++)b.box(tint(c,.76+.26*cos(j*1.87)),q*.608+(r()-.5)*.019,1.397,-.923+j*.063,.079,.743+r()*.097,.071)
    }
  })
}
// Domestic details refer to the exterior of the specific house: the rose
// bower, dyer's lines, grain hoist, bookbinder and cooper are all distinct.
const workplaces={
  cottages:'rose',home0:'herb',home1:'wood',home2:'pot',home3:'nest',home4:'baker',
  'cottage-1':'tailor','cottage-2':'clock','cottage-3':'hoist','cottage-4':'book',
  'cottage-5':'toys','cottage-6':'cooper','cottage-7':'potter','cottage-8':'beacon','cottage-9':'wheel'
}
function houseMark(m,theme){
  const {b,r,g,world:w}=m
  const x=2.459,z=-2.117
  const rail=3.117
  b.box(tea,x,rail,-2.596,2.789,.077,.119)
  for(const q of both)b.beam(tea,x+q*1.152,rail,-2.632,x+q*1.152,rail-.239,-2.123,.047)
  b.box(honey,x,rail-.237,z,2.404,.058,.067)
  if(theme==='clock'||theme==='book'||theme==='wood'){
    // Clock hands read simulation time independently of the camera.
    const X=-.305,Y=2.143,Z=-2.027
    b.cyl(flax,X,Y,Z,.338,.06,.338,0,PI/2)
    for(let j=0;j<12;j++){
      const a=TAU*j/12
      b.box(tea,X+sin(a)*.269,Y+cos(a)*.269,Z+.047,.023,.067,.019,0,0,-a)
    }
    for(const minute of [true,false])m.mobile(X,Y,Z+.071+(minute?.017:0),b=>{
      const l=minute?.222:.155
      b.box(iron,0,l*.5,0,.026,l,.024);sphere(b,gold,0,0,0,.046)
    },o=>{o.rotation.z=-TAU*(w.town.time*24+8)/(minute?1:12)})
  }
  if(theme==='rose'||theme==='herb'){
    let start=[x-1.145,rail-.218,z]
    for(let i=1;i<=31;i++){
      const v=i/31,a=x+2.29*(v-.5),h=rail-.217-.378*sin(v*PI)
      shaft(b,leaf,start,[a,h,z],.017);start=[a,h,z]
      for(const q of both){
        b.rock(m.tone(leaf),a+q*.046,h-.059,z,.073,.124,.051,0,0,.76*q)
        if(i%3===0){
          if(theme==='rose')sphere(b,m.pick([0xe3738e,0xd14647,0xf4b499]),a+q*.047,h-.117,z+.047,.064)
          else for(let j=0;j<3;j++)b.rock(m.tone(0x899748),a+q*.066,h-.231,z+.027,.027,.21,.029,0,0,r()-.43)
        }
      }
    }
  }else if(theme==='wheel'||theme==='cooper'||theme==='potter'){
    const X=2.649,Y=1.95,R=.67
    ring(b,theme==='wheel'?tea:bronze,X,Y,z,R)
    ring(b,oak,X,Y,z,R*.923)
    for(let j=0;j<12;j++){
      const a=j*TAU/12
      b.box(theme==='potter'?clay:honey,X+.327*sin(a),Y+.327*cos(a),z,.039,.603,.043,0,0,-a)
      sphere(b,brass,X+.61*sin(a),Y+.61*cos(a),z+.031,.031)
    }
    sphere(b,tea,X,Y,z,.121);sphere(b,brass,X,Y,z+.098,.05)
  }else if(theme==='hoist'){
    ring(b,tea,x,2.627,z,.23)
    sphere(b,brass,x,2.62,z,.057)
    for(const q of both)shaft(b,honey,[x+q*.227,2.627,z],[x+q*.227,1.68,z],.019)
    b.rock(0xcca367,x,1.728,z,.337,.404,.271)
    ring(b,tea,x,1.97,z,.228,0,PI/2)
  }else if(theme==='beacon'||theme==='pot'){
    for(let j=0;j<4;j++){
      const X=x+(j-1.5)*.526,y=2.316+.197*cos(j*1.719)
      shaft(b,iron,[X,rail-.239,z],[X,y,z],.013)
      b.cyl(brass,X,y-.037,z,.137,.051,.137)
      g.cyl(theme==='pot'?[0x48b9c7,0xe482bf,0xca8041,0x638cbc][j]:0xffcb59,X,y-.156,z,.121,.221,.121)
      b.cyl(iron,X,y-.285,z,.128,.054,.128)
      m.light(X,y-.152,z,theme==='pot'?cyan:warm,1.223,1.314,.678)
    }
  }else if(theme==='tailor'||theme==='toys'){
    for(let j=0;j<7;j++){
      const X=x+(j-3)*.294,h=(theme==='tailor'?.576:.196)+r()*.15,c=m.pick(gems)
      b.box(c,X,rail-.218-h*.5,z+.065,.283,h,.051)
      b.box(flax,X,rail-.173-h,z+.091,.274,.04,.026)
      b.box(honey,X,rail-.237,z+.096,.042,.145,.041)
    }
  }else if(theme==='baker'){
    for(let j=0;j<5;j++){
      const X=x+(j-2)*.39
      shaft(b,flax,[X,rail-.236,z],[X,2.46,z],.01)
      for(const q of both)ring(b,0xc77d36,X+.063*q,2.418,z,.101)
      b.box(0xe39a4d,X,2.325,z,.244,.043,.042)
    }
  }else if(theme==='nest'){
    basket(m,3.332,2.993,-2.584,.846)
    for(const q of both){
      b.rock(0x384353,3.335+.141*q,3.289,-2.544,.082,.071,.144)
      sphere(b,0x2a3140,3.355+.139*q,3.34,-2.431,.066)
      b.dot(honey,3.355+.139*q,3.329,-2.36,.031,.019,.052)
    }
  }else if(theme==='wood'){
    for(let i=0;i<5;i++)b.pole(m.tone(oak),x,2.922+floor(i/2)*.114,z-.278+(i%2)*.168,.079,2.221,.079,0,0,PI*.5)
  }
}
export function home(m){
  const {b,r}=m,w=m.world,c=w.trim
  const {stage}=w.era
  const theme=workplaces[w.id]||'mixed'
  roomShell(m,{stone:theme==='clock'||theme==='beacon',paint:m.pick([0xdfc8a7,0xdbc692,0xcfc0a8,0xc1b5aa,0xb8bd9e]),height:3.15+stage*.145+r()*.11})
  if(stage)houseMark(m,theme)
  fire(m,-.304,-2.511,.949)
  const fabric=m.pick([c,teal,wine,0x5d658d,m.pick(gems)])
  if(stage)carpet(m,.242,.424,2.148+stage*.47,2.741+stage*.387,stage===3?teal:fabric,stage===3?gold:flax)
  bed(m,-2.661,-1.304,stage?c:0xb5a281)
  m.at(-3.546,0,-1.844,0,()=>{table(m,.416,.472,.462);candle(m,0,.463,0,1.086,true)})
  const recipe=theme==='book'||theme==='tailor'?'book':theme==='pot'?'pot':'mixed'
  m.at(3.193,0,-.632,-.672,()=>shelf(m,1.442,1.404+stage*.296+r()*.21,recipe,stage>=2?4:3))
  m.at(2.12,0,-2.221,0,()=>{
    table(m,2.19,.703,.729)
    for(let i=0;i<4;i++){
      const X=(i-1.5)*.516
      if(theme==='baker')food(m,X,.741,.057,1.014,i===3)
      else if(theme==='book')book(m,X,.74,.04,.383,.334,.069)
      else if(theme==='pot'||theme==='potter')jar(m,X,.735,.056,.97+r()*.393,m.pick(gems))
      else if(theme==='tailor')for(let j=0;j<3;j++)disk(b,m.pick(gems),X+(j-1)*.13,.818,.079,.051,.154)
      else flowers(m,X,.731,.028,1.1)
    }
    for(let i=0;i<4;i++)bottle(m,.77-i*.211,.736,-.214,.856)
    candle(m,-.819,.734,-.18,1.026,true)
  })
  flowers(m,3.451,0,-2.111,1.823)
  if(r()>.414){
    m.at(-3.492,0,1.817,PI/2,()=>shelf(m,1.533,1.521,'mixed',3))
  }else{
    barrel(m,-3.355,1.411)
    barrel(m,-3.224,2.212,.856)
    flowers(m,-3.193,.637,2.239,.931)
  }
  setTable(m,-1.694,1.68,stage>=2?1.783:1.612,stage>=2?1.102:.875,c)
  if(stage>=2){
    for(const q of both)chair(m,-1.694+q*.441,2.518,PI,walnut,stage===3)
  }
  chair(m,-2.819,1.743,PI*.5);chair(m,-.581,1.694,-PI*.5)
  if(theme==='baker')basket(m,2.661,0,1.935,1.301)
  if(stage)m.at(2.182,0,1.938,r()*.44-.216,()=>{
    table(m,1.223,.665,.399)
    flowers(m,.322,.401,.076,1.163)
    book(m,-.233,.404,0,.463,.285,.069)
    if(theme==='tailor')b.box(teal,-.214,.524,0,.518,.124,.533)
    else if(theme==='book')book(m,-.179,.478,-.043,.362,.285,.091,red)
    else candle(m,-.174,.48,.017,.925)
  })
  if(stage){
    chair(m,3.314,1.714,-PI*.563,tea,stage===3)
    flowers(m,3.39,0,2.493,1.313)
  }else{
    barrel(m,3.338,2.319,.941)
    barrel(m,2.633,2.152,.788)
  }
  if(r()>.29)basket(m,-1.468,0,-1.858,.828)
  for(const p of both)w.stop(-2.665+.275*p,-.023,'bed',PI,{bed:{x:-2.665+.275*p,y:.518,z:-1.874,angle:0}})
  w.stop(-1.997,.856,'table',.26);w.stop(-1.335,.856,'table',-.26)
  w.stop(-.504,-.971,'fire',2.994);w.stop(1.822,-1.366,'work',3.048)
  w.stop(2.647,.363,'shelf',2.61);w.stop(1.292,1.121,'guest',-.607)
}
