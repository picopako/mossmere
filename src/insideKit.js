// Scale in these workshops is one unit to a little over five feet. All of the
// small objects share the cutaway's paint and light batches, including flames.
import * as T from 'three'
import {PI,TAU,tint,vec,Batch} from './geometry.js'
import {Mason,shaft,hoop,tip,disk,facet,brass,ink,bronze,gold,pale,warm,cyan} from './underStone.js'
export {PI,TAU,tint,vec,Batch,Mason,shaft,hoop,tip,disk,facet,brass,ink,bronze,gold,pale,warm,cyan}
export const {sin,cos,max,min,abs,floor,sqrt}=Math
export const walnut=0x593121,oak=0x985b33,tea=0x6c4027,ebony=0x311f1c,honey=0xb67c44,flax=0xe8ce9e,ivory=0xffe7c2,iron=0x36363b,clay=0xb75a37,teal=0x257674,sky=0x7fa9c3,leaf=0x56703c,red=0x983837,wine=0x762735
export const gems=[0xb54838,0x2d7983,0x975781,0xc8862b,0x738941,0x345784,0x533c6b]
const arc=new T.TorusGeometry(1,.076,6,32)
export function ring(b,c,x,y,z,r,ry=0,rx=0){b.shape(arc,c,x,y,z,r,r,r,ry,rx)}
const ball=new T.SphereGeometry(1,12,8)
export function sphere(b,c,x,y,z,w,h=w,d=w){b.shape(ball,c,x,y,z,w,h,d)}
const taper=new T.CylinderGeometry(1,.7,1,12)
export function cup(b,c,x,y,z,w=.1,h=.15){
  b.shape(taper,c,x,y+h*.5,z,w,h,w)
  disk(b,tint(c,.45),x,y+h+.001,z,w*.865,.004)
  ring(b,tint(c,1.18),x,y+h,z,w,0,PI/2)
}
export function jar(m,x,y,z,s=1,c=clay){
  const {b}=m
  disk(b,tint(c,.64),x,y+.017*s,z,.101*s,.032*s)
  sphere(b,c,x,y+.16*s,z,.14*s,.159*s,.14*s)
  disk(b,c,x,y+.279*s,z,.079*s,.089*s)
  disk(b,tint(c,1.25),x,y+.327*s,z,.093*s,.023*s)
  disk(b,tea,x,y+.341*s,z,.07*s,.026*s)
  disk(b,flax,x,y+.168*s,z,.142*s,.028*s)
}
export function bottle(m,x,y,z,s=1,c=null){
  const {b}=m
  c??=m.pick([0x255244,0x235866,0x815229,0x733e3c,0x33456c])
  disk(b,c,x,y+.093*s,z,.077*s,.166*s)
  sphere(b,c,x,y+.173*s,z,.077*s,.068*s,.077*s)
  disk(b,c,x,y+.264*s,z,.033*s,.12*s)
  disk(b,tint(c,1.65),x,y+.319*s,z,.042*s,.027*s)
  disk(b,honey,x,y+.34*s,z,.029*s,.033*s)
  if(m.r()>.27)disk(b,flax,x,y+.137*s,z,.078*s,.067*s)
}
export function flowers(m,x,y,z,s=1,petal=null,base=clay){
  const {b,r}=m
  cup(b,base,x,y,z,.15*s,.237*s)
  const c=petal??m.pick([0xe7ae37,0xeee5c9,0xcb6788,0xad737b,0xd44943,0xa387cf])
  for(let i=0;i<14;i++){
    const a=r()*TAU,h=(.22+r()*.23)*s,dx=sin(a)*s*(.057+r()*.159),dz=cos(a)*s*(.057+r()*.16)
    const Y=y+.195*s
    b.beam(leaf,x,Y,z,x+dx,Y+h,z+dz,.009*s)
    b.rock(m.pick([0x59723c,0x71924a,0x385534]),x+dx*.81,Y+h*.51,z+dz*.81,.041*s,.104*s,.026*s,a,.65)
    if(i<9&&petal!==false){
      for(let j=0;j<4;j++)facet(b,m.tone(c,.82,.49),x+dx+cos(j*PI/2)*.034*s,Y+h,z+dz+sin(j*PI/2)*.038*s,.043*s,.034*s,.043*s)
      facet(b,gold,x+dx,Y+h+.016*s,z+dz,.026*s)
    }
  }
}
export function candle(m,x,y,z,s=1,stem=false){
  const {b,g}=m
  disk(b,brass,x,y+.015*s,z,.113*s,.035*s)
  if(stem){
    disk(b,bronze,x,y+.164*s,z,.035*s,.263*s)
    sphere(b,brass,x,y+.217*s,z,.067*s)
    cup(b,brass,x,y+.275*s,z,.116*s,.058*s)
    y+=.326*s
  }
  const w=s*.052,h=s*(.187+m.r()*.083)
  disk(b,ivory,x,y+h*.5,z,w,h)
  disk(b,ink,x,y+h+.022*s,z,.009*s,.066*s)
  sphere(g,0xffb533,x,y+h+.072*s,z,.047*s,.071*s,.047*s)
  tip(g,0xffd46a,x,y+h+.13*s,z,.038*s,.116*s)
  sphere(g,0xffffbe,x,y+h+.06*s,z+.016*s,.031*s,.053*s,.03*s)
  m.light(x,y+h+.117*s,z,0xff9945,1.71*s,2.77,1.07*s)
}
export function food(m,x,y,z,s=1,fruit=false){
  const {b}=m
  cup(b,flax,x,y,z,.196*s,.061*s)
  if(fruit){
    for(let i=0;i<10;i++){
      const a=TAU*i/6,rr=i<6?.112:.051
      facet(b,m.pick([0xb3322a,0xce4729,0xe0b427,0x7d9936]),x+sin(a)*rr*s,y+(i<6?.084:.167)*s,z+cos(a)*rr*s,.066*s)
    }
  }else{
    sphere(b,0xcd8638,x,y+.097*s,z,.177*s,.085*s,.116*s)
    for(const q of [-1,0,1])b.rock(0xf2bd6d,x+q*.073*s,y+(.176-abs(q)*.012)*s,z,.013*s,.009*s,.079*s,.2)
  }
}
export function book(m,x,y,z,w=.36,d=.27,h=.078,c=null){
  const {b}=m
  c??=m.pick(gems)
  b.box(flax,x,y+h*.5,z,w*.973,h*.82,d*.975)
  for(const q of [0,1])b.box(c,x,y+h*q,z,w,h*.146,d)
  b.box(tint(c,.74),x,y+h*.5,z+d*.489,w,h,.022)
  for(const q of [-1,1])b.box(brass,x+q*w*.319,y+h*.5,z+d*.536,.019,h,.016)
}
export function shelf(m,w=1.84,h=2.25,kind='book',levels=4){
  const {b,r}=m
  const d=.463
  b.box(ebony,0,h*.5,-d*.39,w,h,.069)
  for(const q of [-1,1]){
    b.box(tea,q*w*.48,h*.5,0,.098,h,d)
    b.box(oak,q*w*.48,h*.5,.204,.119,h,.073)
    b.box(brass,q*w*.48,h*.84,.246,.071,.046,.039)
  }
  for(let i=0;i<levels;i++){
    const Y=.133+(h-.2)/levels*i,H=(h-.2)/levels-.086
    b.box(oak,0,Y-.069,0,w,.109,d)
    b.box(honey,0,Y-.029,d*.48,w,.032,.054)
    let x=-w*.5+.124
    while(x<w*.5-.183){
      const k=kind==='mixed'?m.pick(['book','pot','ale']):kind
      if(k==='book'){
        const width=.065+r()*.088,height=H*(.671+r()*.312),c=m.pick([...gems,tea,walnut,flax,clay])
        if (x+width>w*.5-.082)break
        x+=width*.5
        b.box(c,x,Y+height*.5,.016,width,height,.323)
        b.box(tint(c,.59),x,Y+height*.5,.185,width,height,.033)
        b.box(flax,x,Y+height,.003,width*.766,.009,.266)
        for(const q of [.17,.78,.85])b.box(brass,x,Y+height*q,.204,width,.012,.009)
        x+=width*.5+.013
      }else if(k==='ale'){
        x+=.088;bottle(m,x,Y,.059,H*2.395);x+=.099
      }else{
        if(x>w*.5-.37)break
        x+=.144;jar(m,x,Y,.014,H*2.34,m.pick([tea,clay,ivory,teal,0x46688b]));x+=.156
      }
    }
  }
  b.box(tea,0,h-.03,0,w+.153,.105,d+.075)
  b.box(honey,0,h+.026,0,w+.204,.043,d+.101)
  for(let i=0;i<4;i++)if(r()>.43)candle(m,-w*.35+i*w*.23,h+.05,0,.753+r()*.35)
}
export function table(m,w=1.8,d=.82,h=.584,c=oak){
  const {b}=m
  for(const q of [-1,1]){
    for(const k of [-1,1]){
      const x=(w*.5-.127)*q,z=k*(d*.5-.105)
      b.cyl(tea,x,h*.46,z,.061,h*.917,.061,PI/8)
      for(const f of [.102,.713,.819])b.cyl(c,x,h*f,z,.079,.067,.079)
    }
    b.box(walnut,0,h-.12,q*(d*.5-.113),w-.214,.156,.067)
    b.box(walnut,q*(w*.5-.121),h-.124,0,.078,.148,d-.19)
    b.box(tea,q*(w*.5-.127),h*.232,0,.074,.07,d-.13)
  }
  const n=Math.ceil(d/.223)
  for(let i=0;i<n;i++)b.box(m.tone(c),0,h-.044,(i-(n-1)*.5)*d/n,w,.088,d/n-.006)
}
export function chair(m,x,z,a,c=tea,tall=false){
  m.at(x,0,z,a,()=>{
    const {b}=m
    for(const q of [-1,1])for(const k of [-1,1]){
      const h=k===-1?(tall?1.251:.868):.31
      b.box(c,q*.164,h/2,k*.161,.054,h,.055)
      if(k===-1)sphere(b,honey,q*.164,h,-.161,.041)
    }
    b.box(oak,0,.302,0,.413,.084,.411)
    if(tall)b.box(wine,0,.362,0,.404,.069,.396)
    b.box(c,0,tall?1.106:.752,-.16,.365,.122,.058)
    for(const i of [-1,0,1])b.box(tall?red:c,i*.092,tall?.706:.556,-.163,.065,tall?.762:.322,.048)
  })
}
export function barrel(m,x,z,s=1,y=0){
  const {b}=m
  b.cyl(ebony,x,y+s*.36,z,.309*s,s*.697,.309*s)
  for(let i=0;i<13;i++){
    const a=TAU*i/13,c=m.tone(oak,.671,.544)
    for(const q of [-1,1])b.box(c,x+sin(a)*.292*s,y+(.362+q*.178)*s,z+cos(a)*.292*s,.144*s,.36*s,.046*s,a,-q*.13)
  }
  disk(b,oak,x,y+.729*s,z,.272*s,.034*s)
  for(let i=-2;i<3;i++)b.box(tea,x+i*.093*s,y+.747*s,z,.007*s,.006*s,s*sqrt(.272**2-(i*.093)**2)*2)
  for(const h of [.078,.283,.423,.659])disk(b,iron,x,y+h*s,z,(h===.078||h===.659?.307:.339)*s,.049*s)
}
export function basket(m,x,y,z,s=1,material=oak){
  const {b}=m
  cup(b,material,x,y,z,s*.282,s*.289)
  for(let i=0;i<7;i++)ring(b,i%2?tea:honey,x,y+(.03+.04*i)*s,z,(.215+i*.011)*s,0,PI/2)
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    b.box(honey,x+sin(a)*s*.248,y+s*.139,z+cos(a)*s*.248,s*.027,s*.285,s*.027,a,.23)
  }
}
export function tapestry(m,x,y,z,w,h,c,pattern=0){
  const {b}=m
  b.box(tint(c,.68),x,y,z,w,h,.052)
  for(let i=0;i<17;i++){
    const k=i-8,u=k*w/17,f=cos(i*1.03)
    b.box(tint(c,.86+f*.197),x+u,y,z+.048+f*.027,w/17+.004,h,.068)
    b.box(brass,x+u,y-h/2-.036,z+.049+f*.026,w/17-.012,.08+m.r()*.093,.042)
    if(i===1||i===15)b.box(gold,x+u,y,z+.086+f*.027,.02,h*.963,.033)
  }
  for(const q of [-1,1])b.box(gold,x,y+h*.45*q,z+.118,w*.88,.025,.029)
  const U=min(w,h)*.28
  if(pattern%2===0){
    ring(b,gold,x,y,z+.113,U)
    for(let j=0;j<8;j++){
      const a=TAU*j/8,rr=j%2?.37:.5
      b.box(gold,x+sin(a)*U*.51,y+cos(a)*U*.51,z+.157,U*.12,U*rr,.024,0,0,-a)
    }
    b.box(flax,x,y,z+.159,U*.491,U*.491,.019,0,0,.785)
  }else{
    b.box(gold,x,y,z+.152,U*.13,U*1.71,.021)
    for(const q of [-1,1])for(let j=0;j<3;j++)b.box(gold,x+q*U*.396,y+U*(j*.486-.42),z+.15,U*.886,U*.122,.018,0,0,q*.617)
    b.box(flax,x,y+U*1.03,z+.15,U*.34,U*.34,.02,0,0,.785)
  }
  b.box(brass,x,y+h*.5+.047,z+.013,w+.227,.056,.063)
  for(const q of [-1,1])sphere(b,gold,x+q*(w*.5+.13),y+h*.5+.046,z,.057)
}
