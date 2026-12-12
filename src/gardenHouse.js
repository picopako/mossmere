import * as T from 'three'
import {TAU,PI,tint,vec} from './geometry.js'
const {sin,cos,max,sqrt,abs}=Math
const lead=0x224742,green=0x47897a,brass=0xdba54c,gold=0xffce70,stone=0xc0a384,ivory=0xe3cba2,dark=0x665342
const cyl=new T.CylinderGeometry(1,1,1,24)
function glass(b,c,a,d,e,f){
 const n=b.p.length/3,v=vec(...d).sub(vec(...a)).cross(vec(...e).sub(vec(...a))).normalize()
 const color=new T.Color(c)
 for(const u of [a,d,e,f]){b.p.push(...u);b.n.push(v.x,v.y,v.z);b.c.push(color.r,color.g,color.b)}
 b.i.push(n,n+1,n+2,n,n+2,n+3)
}
const point=(r,a,y,z)=>[r*sin(a),y,z+r*cos(a)]
function circle(b,c,x,y,z,r,d,n=32){
 for(let j=0;j<n;j++){
  const u=TAU*j/n,v=TAU*(j+1)/n
  b.beam(c,x+sin(u)*r,y,z+cos(u)*r,x+sin(v)*r,y,z+cos(v)*r,d)
 }
}
export function lantern(b,l,x,y,z,s=1){
 b.cyl(lead,x,y+.033*s,z,.096*s,.064*s,.096*s)
 l.pole(0xffcd65,x,y+.154*s,z,.077*s,.209*s,.077*s)
 b.cyl(brass,x,y+.27*s,z,.102*s,.018*s,.102*s)
 b.dot(lead,x,y+.29*s,z,.123*s,.067*s,.123*s,PI/4)
 b.rock(gold,x,y+.366*s,z,.027*s)
}
function wing(b,p,l,r,q,base,z){
 const cx=q*2.495
 b.box(dark,cx,base+.14,z,2.344,.286,1.93)
 b.box(stone,cx,base+.199,z,2.411,.175,1.99)
 b.box(ivory,cx,base+.314,z,2.413,.075,1.998)
 for(let j=0;j<=6;j++){
  const x=q*(1.361+j*.38)
  for(const s of [-1,1]){
   const side=z+s*.905
   b.box(lead,x,base+.849,side,.042,1.064,.046)
   b.box(brass,x,base+1.311,side,.089,.096,.088)
   if(j===6)continue
   const next=x+q*.38
   for(let v=0;v<2;v++){
    const u=base+.344+v*.481
    glass(p,tint(0x92ddc1,.68+r()*.43),[x,u,side],[next,u,side],[next,u+.483,side],[x,u+.483,side])
   }
   const middle=x+q*.19
   b.beam(green,x,base+1.072,side,middle,base+1.296,side,.021)
   b.beam(green,next,base+1.072,side,middle,base+1.296,side,.021)
   b.dot(brass,middle,base+1.13,side+.016,.041,.082,.032)
  }
  const roof=(a,k=0)=>[x+q*k*.38,base+1.31+.683*sin(a),z+.905*cos(a)]
  for(let i=0;i<10;i++){
   const a=i*PI/10,n=a+PI/10
   b.beam(j%3?green:lead,...roof(a),...roof(n),j%3?.025:.048)
   if(j<6){
    glass(p,tint(0x68b9bb,.67+r()*.57),roof(a),roof(n),roof(n,1),roof(a,1))
    if(i%2===0)b.beam(i===0?brass:lead,...roof(a),...roof(a,1),.017)
   }
   if(j===6){
    const hub=[x,base+1.31,z]
    glass(p,i%2?0x41c7c0:0xadc989,hub,roof(a),roof(n),hub)
    b.beam(brass,...roof(a),...hub,.019)
   }
  }
 }
 for(const s of [-1,1]){
  b.box(green,cx,base+.823,z+s*.903,2.346,.027,.036)
  b.box(brass,cx,base+1.318,z+s*.903,2.37,.046,.066)
 }
 b.box(lead,cx,base+2.005,z,2.4,.071,.096)
 for(let j=0;j<10;j++)b.dot(brass,q*(1.64+j*.218),base+2.068,z,.089,.109,.022)
 b.cyl(lead,q*3.649,base+.81,z,.052,1.395,.052)
 for(const d of [-1,1]){
  glass(p,0x7cbba7,[q*3.647,base+.33,z],[q*3.647,base+1.314,z],[q*3.647,base+1.314,z+d*.904],[q*3.647,base+.33,z+d*.904])
  b.beam(lead,q*3.647,base+1.31,z,q*3.647,base+1.31,z+d*.914,.035)
 }
 for(let j=0;j<5;j++){
  const x=q*(1.622+j*.387),y=base+.35
  b.pole(0xae6745,x,y+.095,z+.484,.168,.25,.168)
  const h=.62+r()*.58
  b.cyl(lead,x,y+.45*h,z+.484,.036,.9*h,.036)
  for(let k=0;k<8;k++){
   const a=k*2.399
   b.rock(tint(0x578647,.77+r()*.69),x+.115*sin(a),y+.89*h-k*.038,z+.484+.115*cos(a),.081,.208,.071,a,.97)
  }
  if(j%2===1)l.rock(0xffae53,x,y+h,z+.484,.096,.139,.096)
 }
}
export function conservatory(b,p,l,r,roofTone){
 const z=-2.68,y=.625,coord=(a,h,rad=1.478)=>point(rad,a,y+h,z)
 for(const q of [-1,1])wing(b,p,l,r,q,y,z)
 for(const [h,rad,d,c] of [[.088,1.618,.18,dark],[.195,1.592,.074,ivory],[.297,1.521,.143,stone],[.385,1.569,.056,ivory],[1.798,1.531,.076,lead],[1.879,1.591,.099,green],[1.951,1.593,.044,brass]]){
  b.shape(cyl,c,0,y+h,z,rad,d,rad)
 }
 const sides=16
 for(let j=0;j<sides;j++){
  const a=(j-.5)*TAU/sides,n=a+TAU/sides,m=(n+a)/2
  const pos=(v,h,rd=1.501)=>coord(a+(n-a)*v,h,rd)
  b.beam(lead,...coord(a,.35),...coord(a,1.889),.061)
  for(const [low,hi,rad,c] of [[.397,.45,.082,brass],[.454,.56,.071,green],[1.502,1.61,.083,brass],[1.61,1.69,.102,green]]){
   b.beam(c,...coord(a,low),...coord(a,hi),rad)
  }
  for(let k=0;k<2;k++){
   const u=k*.5,v=u+.5
   for(let i=0;i<3;i++){
    const h=.402+i*.456
    glass(p,tint(j===0?0xffbd6d:i===2?0x8bcad3:0x73afa7,.75+r()*.45),pos(u,h),pos(v,h),pos(v,h+.457),pos(u,h+.457))
   }
   b.beam(green,...pos(u,.395),...pos(u,1.807),.023)
   b.beam(brass,...pos(u,1.284),...pos(u+.25,1.456),.018)
   b.beam(brass,...pos(v,1.284),...pos(u+.25,1.456),.018)
  }
  for(const h of [.536,1.278,1.723])b.beam(lead,...pos(0,h),...pos(1,h),.025)
  const arc=t=>pos(t,1.3+.434*sin(PI*t),1.523)
  for(let i=0;i<8;i++)b.beam(brass,...arc(i/8),...arc((i+1)/8),.026)
  b.dot(j%2?gold:ivory,...pos(.5,1.554,1.527),.048,.086,.048,m)
  const dome=(a,t)=>coord(a,1.969+1.475*sin(t*1.429),1.546*cos(t*1.429))
  for(let k=0;k<8;k++){
   const u=k/8,v=(k+1)/8
   b.beam(j%2?green:lead,...dome(a,u),...dome(a,v),j%2?.034:.052)
   b.beam(k===6||!k?brass:lead,...dome(a,u),...dome(n,u),k===6?.034:.017)
   glass(p,tint(k===0||k===6?0x8cdac3:roofTone,.762+r()*.39),dome(a,u),dome(n,u),dome(n,v),dome(a,v))
   if(k<6)b.beam(green,...dome(m,u),...dome(m,v),.014)
  }
  b.cyl(brass,...coord(a,2.002,1.585),.02,.287,.02)
  b.dot(gold,...coord(a,2.16,1.585),.041,.073,.041)
  if(j%2===0)b.beam(brass,...coord(a,2.161,1.585),...coord(m,1.981,1.611),.018)
 }
 for(const [h,rd,d,c] of [[3.421,.323,.087,brass],[3.516,.221,.11,green],[3.717,.178,.32,lead],[3.909,.253,.082,brass],[3.986,.184,.084,green],[4.186,.032,.47,brass]]){
  b.cyl(c,0,y+h,z,rd,d,rd)
 }
 l.rock(0xffc980,0,y+3.73,z,.214,.215,.214)
 b.dot(brass,0,y+4.052,z,.244,.21,.244)
 b.rock(gold,0,y+4.394,z,.084)
 // Weathervane, cut from gilt sheet.
 b.beam(gold,-.316,y+4.586,z,.356,y+4.586,z,.023)
 b.dot(gold,.361,y+4.586,z,.159,.075,.027)
 b.dot(brass,-.271,y+4.586,z,.144,.137,.029)
 b.beam(gold,0,y+4.368,z,0,y+4.733,z,.018)
 b.dot(gold,0,y+4.763,z,.045,.071,.046)
 // A double door with a fanlight and a rain hood.
 const front=z+1.582
 for(const q of [-1,1]){
  b.box(lead,q*.169,y+.67,front,.327,1.339,.088)
  b.box(0x376353,q*.17,y+.256,front+.048,.264,.344,.027)
  l.box(0xffce85,q*.17,y+.878,front+.05,.21,.696,.026)
  for(let i=-1;i<=1;i++)b.box(green,q*.17,y+.888+i*.207,front+.074,.246,.018,.032)
  b.box(brass,q*.169,y+.878,front+.075,.016,.72,.021)
  b.rock(gold,q*.046,y+.627,front+.106,.032)
  b.cyl(0x284736,q*.382,y+.668,front,.056,1.341,.056)
  lantern(b,l,q*.552,y+.907,front-.046,1.19)
 }
 b.box(lead,0,y+1.298,front,.85,.067,.189)
 for(let i=0;i<12;i++){
  const a=i*PI/12,n=a+PI/12
  const pod=u=>[.417*cos(u),y+1.301+.417*sin(u),front+.033]
  b.beam(brass,...pod(a),...pod(n),.041)
  b.beam(green,...pod(a),0,y+1.307,front+.036,.023)
  glass(p,0x9be2c5,...[pod(a),pod(n),[0,y+1.303,front],[0,y+1.303,front]])
 }
 for(let k=0;k<3;k++)circle(b,k===1?brass:green,0,y+.328+.198*k,z,.396-k*.102,.04,20)
}
