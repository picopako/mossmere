import * as T from 'three'
import {PI,TAU,tint,shaft,hoop,disk,brass,ink,bronze,gold,warm,sin,cos,walnut,oak,tea,ebony,honey,flax,ivory,iron,sphere,book,table,candle} from './insideKit.js'

export const sides=[-1,1], dark=0x1c2932, jade=0x1c6467
export const rod=new T.CylinderGeometry(1,1,1,24)
export function wheel(b,c,x,y,z,r,d){
  b.shape(rod,c,x,y,z,r,d,r,0,PI/2)
}
export function drum(b,c,x,y,z,r,d){
  b.shape(rod,c,x,y,z,r,d,r,0,0,PI/2)
}
// Working parts are attached at the actual arbor rather than the mesh centre.
export function gear(m,x,y,z,r,teeth,ratio,phase=0){
  return m.mobile(x,y,z,b=>{
    for(let i=0;i<teeth;i++){
      const a=i*TAU/teeth
      b.box(brass,sin(a)*r,cos(a)*r,0,2.63*r/teeth,5.8*r/teeth,r*.19,0,0,-a)
    }
    hoop(b,bronze,0,0,0,r*.884,r*.108,32)
    hoop(b,gold,0,0,.086*r,r*.91,r*.027,32)
    for(let i=0;i<6;i++){
      const a=i*PI/3
      shaft(b,brass,[0,0,0],[sin(a)*r*.89,cos(a)*r*.89,0],.062*r)
    }
    wheel(b,brass,0,0,0,r*.207,r*.41)
    wheel(b,iron,0,0,r*.21,r*.122,r*.122)
  },o=>o.rotation.z=m.world.motion*ratio+phase)
}

export function foundation(m,w,d,stone=false){
  const {b}=m,x=.48
  for(const [c,y,h,e] of [[ebony,-.554,.154,.25],[brass,-.46,.05,.27],[tea,-.266,.35,.15],[dark,-.268,.224,.18],[brass,-.1,.05,.22],[honey,-.056,.054,.1]]){
    b.box(c,x,y,0,w+e,h,d+e)
  }
  for(const q of sides){
    for(let i=-9;i<=9;i++){
      const X=x+i*w/19
      b.box(i%3?brass:gold,X,-.269,q*(d/2+.096),.098,.098,.035,0,0,PI/4)
      if(!(i%3))b.box(jade,X,-.269,q*(d/2+.127),.058,.058,.039,0,0,PI/4)
    }
    for(let i=-6;i<=6;i++)b.box(brass,x+q*(w/2+.098),-.269,i*d/13,.022,.074,.073,PI/4)
  }
  const n=stone?13:23
  for(let j=0;j<n;j++){
    const z=(j-(n-1)*.5)*d/n
    const count=stone?18:j%2?3:4
    for(let i=0;i<count;i++){
      const X=x+(i-(count-1)*.5)*w/count
      b.box(m.tone(stone?((j+i)%2?0xb1a083:0x735b48):oak,.73,.5),X,-.044,z,w/count-.009,.088,d/n-.007)
      if(!stone)for(const q of sides)b.box(ebony,X+q*(w/count*.5-.063),.002,z,.035,.006,.036)
    }
  }
}
export function desk(m,x,z,yaw=0,survey=false){
  m.at(x,0,z,yaw,()=>{
    const {b}=m
    table(m,1.71,.781,.71,honey)
    b.box(walnut,0,.711,0,1.213,.016,.666)
    b.box(flax,.018,.725,.02,.752,.017,.48)
    if(survey){
      for(const r of [.18,.118])hoop(b,ink,.02,.736,.02,r,.008,22,true)
      for(let i=0;i<14;i++)disk(b,ink,(m.r()-.5)*.669,.737,(m.r()-.5)*.417,.014,.007)
    }else{
      for(let i=0;i<6;i++)b.box(tea,-.051,.736,i*.071-.16,.385+m.r()*.196,.008,.011)
    }
    book(m,-.582,.715,-.057,.332,.392,.113)
    candle(m,.647,.714,-.144,.957,true)
    disk(b,ink,.503,.793,.209,.067,.135)
    shaft(b,ebony,[.513,.791,.209],[.413,1.17,.202],.015)
    b.rock(ivory,.422,1.12,.209,.045,.126,.034,0,0,.244)
  })
}
export function lantern(m,x,y,z,s=1){
  const {g,b}=m
  for(const h of [-1,1]){
    b.cyl(brass,x,y+s*.21*h,z,.204*s,.057*s,.204*s)
    b.pole(bronze,x,y+s*.274*h,z,.183*s,.098*s,.183*s,0,h<0?PI:0)
  }
  g.cyl(warm,x,y,z,.142*s,.425*s,.142*s)
  for(let i=0;i<6;i++){
    const a=i*PI/3
    disk(b,bronze,x+sin(a)*s*.145,y,z+cos(a)*s*.145,.017*s,.4*s)
  }
  m.light(x,y,z,0xffa45a,2.15*s,1.99,1.28*s)
}
// A leaded window with a gilded fanlight. All panes sit behind the tracery.
export function fanlight(m,x,y,z,w,h,hue=0xffdb86){
  const {b,g}=m,r=w*.5
  m.at(x,y,z,0,()=>{
    b.box(ebony,0,h*.45,0,w+.17,h*.9,.124)
    wheel(b,ebony,0,h*.9,0,r+.09,.11)
    wheel(g,hue,0,h*.9,.067,r,.044)
    b.box(oak,0,-.074,.06,w+.36,.131,.32)
    b.box(brass,0,.005,.174,w+.33,.026,.075)
    g.box(hue,0,.45*h,.076,w,h*.89,.047)
    for(let i=0;i<=6;i++)b.box(i%3?bronze:tea,-r+w*i/6,h*.45,.153,i%3?.035:.065,h*.9,.077)
    for(let i=0;i<=5;i++)b.box(tea,0,h*.18*i,.147,w+.048,.044,.074)
    for(let i=0;i<=12;i++){
      const a=i*PI/12
      shaft(b,bronze,[0,h*.9,.121],[r*cos(a),h*.9+r*sin(a),.121],.024)
    }
    for(const R of [r,r*.53,.136])hoop(b,brass,0,.9*h,.157,R,.028,36)
    m.light(0,h*.65,.18,hue,w*1.47,1.05,.93)
  })
}
export function station(m,x,z,angle,role,activity,gesture,via){
  m.world.stop(x,z,role,angle,{activity,gesture,via})
}
