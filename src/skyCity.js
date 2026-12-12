// A pilgrim settlement fitted to the crown of a living whale. Dimensions are
// relative to the top of the saddle. The loom, woodwork and goldsmiths each
// use their own batches, including all the small arches in the drum lanterns.
import * as T from 'three'
import {Batch,rng,TAU,PI,clamp,tint} from './geometry.js'
import {shaft,tip,hoop} from './underStone.js'
import {orchard,spill,dedications} from './skyCityGarden.js'
import {surfaces} from './surfaces.js'
import {Cascade,travelers,pennon} from './skyCityWater.js'

const {sin,cos,pow,sqrt,abs,floor}=Math
const brass=0xd59a43,gilt=0xffda83,bronze=0x8e4e20,ink=0x162d46,lapis=0x1c4066,
      alabaster=0xf5e4bf,ash=0xab977b,white=0xfff4dd,sun=0xffb54a,sky=0xa7ffee,
      copper=0x156674,sea=0x33988d,pine=0x174539,trunk=0x643939
const sides=[1,-1]
const drapery=[0xc33648,0x117e91,0x435da6,0x994974]
const cone=new T.CylinderGeometry(.68,1,1,10)
const jewel=new T.IcosahedronGeometry(1)
const cylinder=new T.CylinderGeometry(1,1,1,24)
const tube=(b,c,x,y,z,r,h,k=r)=>b.shape(cylinder,c,x,y,z,r,h,k)
const pt=(x,y,z,r,a)=>[x+r*sin(a),y,z+r*cos(a)]
const fac=(b,c,x,y,z,w,h=w,d=w)=>b.shape(jewel,c,x,y,z,w,h,d)

// Custom lathed domes with a folded metal seam down each petal. Pale and
// weathered facets alternate, following the vertical seams all the way up.
function dome(m,x,y,z,r,h,c,n=10) {
 const {b,f,g}=m
 const curve=t=>.051+sqrt(1-t)*(.806+.326*sin(t*PI*1.77))
 const pos=(a,t)=>pt(x,y+h*t,z,r*curve(t),a)
 const bld=c===brass?f:b
 const v=new T.Vector3()
 for(let j=0;j<n;j++){
   const col=tint(c,.87+.18*cos(j*3)+.15*cos(j*1.17))
   for(let i=0;i<=10;i++){
     const t=i/10,a=TAU*j/n

     const dr=curve(clamp(t+.01,0,.998))-curve(clamp(t-.01,0,.998))
     for(let band=0;band<=3;band++){
       const az=a+TAU/n*band/3,index=bld.p.length/3
       v.set(sin(az),-dr*r/h*50,cos(az)).normalize()
       bld.p.push(...pos(az,t));bld.n.push(v.x,v.y,v.z)
       bld.c.push(col.r,col.g,col.b)
       if(i>0&&band>0)bld.i.push(index-5,index-4,index,index-5,index,index-1)
     }
   }
   const a=TAU*j/n
   for(let i=0;i<10;i++)shaft(f,gilt,pos(a,i/10),pos(a,(i+1)/10),r*.023)
 }
 tube(f,brass,x,y,z,r*.94,.082*r)
 tube(f,gilt,x,y+.038*r,z,r*.98,.039*r)
 const high=y+h
 tip(f,gilt,x,high+.181*r,z,.096*r,.76*r)
 fac(f,brass,x,high+.111*r,z,.117*r,.118*r)
 g.dot(sun,x,high+.316*r,z,r*.055,r*.099,r*.055)
}

// An illuminated colonnade. Slender twin piers frame each lancet. Its outer
// outline is cut in relief, leaving the recessed light visible at oblique angles.
function gallery(m,x,y,z,r,h,n,open=false){
 const {b,f,g}=m
 const w=r*sin(PI/n),d=r*cos(PI/n)
 if(!open)tube(b,ink,x,y+h*.5,z,r*.87,h)
 const v=.159*h,pier=w*.164
 for(let j=0;j<n;j++){
   const a=j*TAU/n
   const at=(u,t,size=d)=>[x+size*sin(a)+u*cos(a),y+t,z+size*cos(a)-u*sin(a)]
   const [cx,,cz]=at(-w,0)
   b.cyl(alabaster,cx,y+h*.45,cz,pier,.9*h,pier)
   for(const t of [.062,.723,.889])f.cyl(t===.723?brass:gilt,cx,y+h*t,cz,pier*1.36,v*.4,pier*1.36)
   if(!open){
     g.box(j%4===0?sky:sun,...at(0,.432*h,d*.909),w*1.12,h*.555,.047*r,a)
     g.box(sun,...at(0,.685*h,d*.905),.781*w,.781*w,.038*r,a,0,.785)
     f.box(bronze,...at(0,.501*h,d*.939),w*.072,.72*h,.023*r,a)
     f.box(ink,...at(0,.383*h,d*.939),w*1.3,h*.037,.045*r,a)
   }else{
     shaft(f,brass,at(0,h*.92),at(0,h*.68),h*.009)
     g.dot(sky,...at(0,h*.64),.157*w,.296*w,.157*w)
   }
   const arch=i=>at(w*.877*i,.924*h-.258*h*(.4*abs(i)+.6*i*i))
   for(let k=-3;k<3;k++)shaft(b,white,arch(k/3),arch((k+1)/3),pier*.76)
   f.dot(brass,...at(0,h*.91,d*1.028),w*.135,v*.68,w*.135,a)
 }
 tube(f,brass,x,y,z,r*1.075,h*.08)
 tube(b,white,x,y+h*.975,z,r*1.09,h*.126)
 tube(f,gilt,x,y+h*1.016,z,r*1.131,h*.038)
}

function plinth(m,x,z,r,y,h){
 const {b,f}=m
 tube(b,ash,x,y+h*.031,z,1.13*r,.145*h)
 tube(b,alabaster,x,y+.523*h,z,r,h*.957)
 tube(f,brass,x,y+.742*h,z,r*1.061,.136*h)
 tube(b,white,x,y+.944*h,z,r*1.095,.17*h)
 for(let j=0;j<12;j++){
   const a=TAU*j/12
   b.box(j%2?ash:ink,...pt(x,y+.39*h,z,r*.997,a),r*.207,h*.394,r*.051,a)
   if(j%2===0)f.dot(gilt,...pt(x,y+.39*h,z,r*1.04,a),r*.057,h*.147,r*.065,a)
 }
}

function palace(m){
 const {b,f,g,level:L,root,trim}=m
 const x=0,z=-.55
 plinth(m,x,z,.575,0,.243)
 for(let i=0;i<6;i++)b.box(i%2?alabaster:white,x,.237-.04*i,z+.668+i*.05,.427,.057,.124)
 const base=.239,lower=L>1?.489:.336
 gallery(m,x,base,z,.435,lower,12)
 if(L>1){
   for(let j=0;j<8;j++){
     const a=TAU*(j+.5)/8
     const start=pt(x,.63,z,.462,a),end=pt(x,.26,z,.609,a)
     shaft(b,alabaster,start,end,.027)
     b.cyl(white,...pt(x,.377,z,.574,a),.044,.274,.044)
     tip(f,gilt,...pt(x,.552,z,.574,a),.048,.172)
   }
 }
 let eaves=base+lower+.038
 if(L>=2){
   tube(b,ink,x,eaves,z,.494,.087)
   dome(m,x,eaves,z,.518,.225,trim)
   eaves+=.11
   const h=L>2?.365:.178
   if(L<3)tube(b,white,x,eaves+.082,z,.32,.186)
   else gallery(m,x,eaves,z,.362,h,12)
   eaves+=h+.013
 }
 const r=L===1?.42:L===2?.37:.474
 dome(m,x,eaves,z,r,L>2?.495:.392,L>2?brass:trim,m.folds)
 for(let j=0;j<8;j++){
   const a=TAU*(j+.5)/8
   const p=pt(x,0,z,.49,a)
   if(L>2){
     const y=base+lower+.046
     b.cyl(white,p[0],y+.085,p[2],.062,.213,.062)
     g.cyl(sun,p[0],y+.133,p[2],.067,.056,.067)
     tip(f,brass,p[0],y+.267,p[2],.086,.223)
   }
 }
 if(L===4){
   const orbit=new T.Group()
   root.add(orbit)
   orbit.position.set(x,2.102,z)
   const skywork=new Batch()
   for(let i=0;i<3;i++){
     const path=t=>[.286*sin(t),.286*cos(t)*sin(.327+i*1.1),.286*cos(t)*cos(.327+i*1.1)]
     for(let j=0;j<36;j++)shaft(skywork,i%2?brass:gilt,path(TAU*j/36),path(TAU*(j+1)/36),.008)
     for(let j=0;j<4;j++)fac(skywork,i===0?gilt:copper,...path(j*PI*.5+i*.9),.027)
   }
   skywork.box(gilt,0,0,0,.022,.709,.022)
   orbit.add(skywork.mesh(m.metal,false))
   g.rock(sky,x,2.102,z,.079,.152,.079)
   f.dot(gilt,x,2.46,z,.037,.089,.037)
   m.moves.push(t=>{orbit.rotation.y=t*.355;orbit.rotation.z=.194*cos(t*.78)})
 }
}

function steeple(m,x,z,w,h,roof,flag){
 const {b,f,g}=m
 const base=.15,top=h-.266
 plinth(m,x,z,w*1.083,0,.137)
 b.shape(cone,alabaster,x,(top+base)*.5,z,w,top-base,w)
 for(let k=0;k<8;k++){
   const a=k*TAU/8
   b.box(k%2?lapis:ash,...pt(x,(base+top)/2,z,w*.817,a),.263*w,(top-base)*.76,.091*w,a)
 }
 for(const y of [.172,top-.052]){
   tube(f,brass,x,y,z,w*1.022,.026)
   if(y===top-.052)tube(b,white,x,y+.028,z,w*1.041,.024)
 }
 gallery(m,x,top,z,w*.929,.248,8,true)
 dome(m,x,h,z,1.206*w,.274,roof,8)
 if(flag){
   const mast=h+.614
   f.cyl(brass,x,h+.45,z,.009,.378,.009)
   g.dot(sun,x,mast+.037,z,.025,.033,.025)
   pennon(m,x,mast,z,.412,.159,flag)
 }
}

function bridge(m,x,z,h,l,n,alongX=false){
 // Each span leaves an opening beneath the flume for a footpath. Key stones
 // are set individually, perpendicular to the radial thrust of the arch.
 const {b,f}=m,step=l/n,a=alongX?0:PI/2
 const at=(k,y,inset=0)=>alongX?[x+k,y,z+inset]:[x+inset,y,z+k]
 for(let i=0;i<n;i++){
    const arch=t=>at(step*(i+.5-.47*cos(t)),.175+(h-.238)*sin(t))
    for(let j=0;j<12;j++){
      const p=arch(PI*j/12),q=arch(PI*(j+1)/12)
      const len=Math.hypot(...q.map((v,k)=>v-p[k]))+.016
      const angle=Math.atan2(q[1]-p[1],alongX?q[0]-p[0]:p[2]-q[2])
      b.box(j%2?alabaster:white,...p.map((v,k)=>(v+q[k])*.5),len,.06,.084,a,0,angle)
    }
 }
 for(let j=0;j<=n;j++){
   b.box(ash,...at(step*j,.073),.157,.146,.174,a)
   b.box(alabaster,...at(step*j,h*.505),.094,h*.99,.154,a)
   for(const y of [.147,h-.047])f.box(brass,...at(step*j,y),.139,.046,.171,a)
 }
 b.box(white,...at(l*.5,h),l+.107,.043,.174,a)
 for(const s of sides)f.box(brass,...at(l*.5,h+.03,s*.079),l+.107,.029,.016,a)
 b.box(0x38bcbb,...at(l*.5,h+.026),l+.107,.018,.134,a)
}

function bowl(m,x,y,z,r){
 const {b,f,g}=m
 tube(b,ink,x,y,z,r,.08)
 tube(f,gilt,x,y+.042,z,r*1.044,.031)
 tube(b,sea,x,y+.057,z,r*.965,.033)
 tube(b,0x4ccac4,x,y+.07,z,r*.835,.013)
 for(let i=0;i<16;i++){
    const a=i*2.3926
    g.box(sky,...pt(x,y+.079,z,r*(.23+.46*abs(cos(a*4))),a),r*.049,.004,.011,a)
 }
}

function wells(m){
 const {b,f,g,level:L,trim}=m
 for(const side of sides){
   const h=.452,x=side*1.091
   bridge(m,x,-.717,h,2.032,3)
   bowl(m,x,h-.04,1.315,.198)
   // Basins face out over the whale's flank, past both the prow and the fins.
   m.falls.add(x+.172*side,h+.018,1.315,side,.133,1.94,.459)
   if(L>=3){
     const z=-.923,x=1.027*side
     steeple(m,x,z,.174,side<0?1.086:1.251,trim,m.fabric)
     m.falls.add(x+side*.171,.939,z,side,.089,1.85,.521)
   }else{
     bowl(m,x,h-.031,-.708,.174)
     b.cyl(alabaster,x,.591,-.707,.049,.243,.049)
     tip(f,brass,x,.795,-.707,.143,.284)
   }
   if(L>=4){
     const w=x+side*.049
     for(const s of sides){
       f.box(brass,w,.66,.303+.182*s,.018,.396,.019)
       tip(f,gilt,w,.943,.303+.182*s,.044,.237)
       b.cyl(white,w,.564,.303+.182*s,.038,.156,.038)
     }
     g.rock(sky,w,.767,.303,.072,.104,.059)
     for(let i=0;i<20;i++){
       const point=j=>[w,.767+.164*cos(j*PI*.1),.303+.182*sin(j*PI*.1)]
       shaft(f,gilt,point(i),point(i+1),.012)
     }
     shaft(f,brass,[w,.604,.303],[w,.931,.303],.009)
     shaft(f,brass,[w,.604,.303],[w,.472,.303],.024)
   }
 }
}

// Superelliptic waterline fitted over the whale's broad shoulders.
const power=v=>Math.sign(v)*pow(abs(v),.65)
function rim(a,inset=0){
 const x=(1.346-inset)*power(sin(a)),z=(2.225-inset)*power(cos(a))
 return [x,z]
}
function planking(m){
 const {b,f,g}=m
 const rings=[
   [-.401,.306,ink],[-.324,.161,brass],[-.297,.107,bronze],[-.257,.116,copper],
   [-.144,.053,ink],[-.122,.01,gilt],[-.082,0,brass],[-.048,.038,ink],[0,.039,ash]
 ]
 const N=56
 for(let i=0;i<N;i++){
   const edge=(j,k)=>{
     const [y,d]=rings[j],[x,z]=rim(k*TAU/N,d)
     return [x,y,z]
   }
   for(let j=1;j<rings.length;j++){
     const a=edge(j-1,i),p=edge(j-1,i+1),q=edge(j,i+1),c=edge(j,i)
     const color=tint(rings[j][2],.923+.17*cos(i*2.834+j*.31))
     const out=[5,6,2].includes(j)?f:b
     const v=new T.Triangle(...[a,p,c].map(row=>new T.Vector3(...row))).getNormal(new T.Vector3())
     const k=out.p.length/3
     for(const point of [a,p,q,c]){
       out.p.push(...point);out.n.push(v.x,v.y,v.z);out.c.push(color.r,color.g,color.b)
     }
     out.i.push(k,k+1,k+2,k,k+2,k+3)
     if(j===rings.length-1){
       const u=b.p.length/3
       b.p.push(...c,...q,0,0,0)
       for(let t=0;t<3;t++){b.n.push(0,1,0);b.c.push(.262,.258,.205)}
       b.i.push(u,u+1,u+2)
     }
   }
 }
 for(let i=0;i<N;i++){
   const [x,z]=rim(i*TAU/N,.089),[u,v]=rim((i+1)*TAU/N,.089)
   if(x>1.15&&Math.abs(z-.4)<.53&&Math.abs(v-.4)<.53)continue
   const full=i%2===0,h=full?.148:.106
   b.cyl(alabaster,x,h*.5,z,.028,h,.028)
   shaft(f,brass,[x,.105,z],[u,.105,v],.014)
   shaft(b,alabaster,[x,.039,z],[u,.039,v],.012)
   if(full){
     f.cyl(gilt,x,.14,z,.042,.028,.042)
     g.dot(sun,x,.182,z,.019,.042,.019)
   }
 }
 // Mosaic plaza and its radial processional lanes.
 for(const s of sides){
   for(let i=0;i<10;i++){
     const x=.105+i*.098
     b.box(i%2?alabaster:ash,x*s,.003,.41,.097,.014,.246)
     b.box(ink,x*s,.017,.411,.049,.015,.049,.785)
   }
   for(let i=0;i<10;i++){
     const y=.27+i*.0295
     b.box(i%2?brass:bronze,.587*s,.008,y,.024,.013,.029)
   }
 }
 // Gilded cabochons and pearl swags on the saddle skirt.
 for(let i=0;i<24;i++){
   const from=i*TAU/24,to=(i+1)*TAU/24
   const [x,z]=rim(from,-.004)
   f.dot(gilt,x,-.145,z,.047,.079,.047)
   b.dot(m.fabric,x*1.02,-.16,z*1.02,.032,.052,.032)
   const swag=t=>{
     const [x,z]=rim(from+t*(to-from),-.018)
     return [x,-.121-.119*sin(t*PI),z]
   }
   for(let k=0;k<6;k++)shaft(f,brass,swag(k/6),swag((k+1)/6),.01)
   const [u,y,v]=swag(.5)
   shaft(f,bronze,[u,y,v],[u,y-.071,v],.007)
   g.dot(i%2?sun:sky,u,y-.089,v,.031,.072,.031)
   m.lights.push([u,y-.083,v,.157,i%2===0])
   f.cyl(brass,u,y-.053,v,.039,.021,.039)
 }
}

function fringe(m,x,z,x1,z1,h){
 const {f,g,b}=m
 const arc=t=>[x+(x1-x)*t,h-.169*sin(t*PI),z+(z1-z)*t]
 for(let i=0;i<12;i++){
   shaft(f,brass,arc(i/12),arc((i+1)/12),.007)
   if(i%2===0)continue
   const [a,y,c]=arc(i/12)
   b.dot(i%3===0?m.fabric:m.trim,a,y-.079,c,.047,.078,.047)
   g.dot(sun,a,y-.046,c,.049,.035,.049)
 }
}

function inlay(m){
 const {b,f,level:L,trim}=m
 const scatter=rng('star tiles '+m.seed)
 // Use the negative spaces left by the palace and lotus well. No tile
 // reaches beyond the rim of the city or covers the central walkway.
 const width=.145
 const rows=floor(2.173/width)
 for(let i=0;i<rows;i++){
   const z=-1.827+i*.277
   for(const side of sides){
     const x=side*(.778+.027*cos(i))
     b.box(tint(ash,.94+scatter()*.273),x,.004,z,.15,.015,.264)
   }
 }
 const color=L>1?trim:ash
 for(let x=-7;x<=7;x++){
   for(let z=-12;z<=12;z++){
     const u=x*width,v=z*width
     if(pow(abs(u)/1.159,3.07)+pow(abs(v)/2.046,3.07)>=.98)continue
     if(Math.hypot(u,v+.55)<.696||Math.hypot(u,v-1.232)<.68)continue
     if(abs(v-.415)<.21||abs(u)<.265)continue
     const c=(x+z)%3===0?tint(color,1.24):tint(ash,.766+scatter()*.271)
     b.box(c,u,.003,v,.14,.009,.14)
     if((x+z)%3===0)f.box(gilt,u,.011,v,.04,.008,.04,PI/4)
   }
 }
 for(const y of [-1.571,-1.396,-1.222,-1.051]){
   for(let x=-1;x<=1;x++)b.box(x?ink:alabaster,x*.13,.006,y,.122,.016,.159)
 }
 for(const side of sides){
   // A line of five polished lamp stands leads up to the great doors.
   for(let i=0;i<5;i++){
     const x=side*.214,y=.232-.04*i,z=.118+.05*i
     b.box(alabaster,x,y+.041,z,.037,.135,.05)
     f.cyl(gilt,x,y+.119,z,.026,.03,.026)
     if(i%2===0)m.g.dot(sun,x,y+.154,z,.016,.035,.016)
   }
   if(L<2){
     const x=side*1.003,z=.008
     plinth(m,x,z,.133,.01,.08)
     b.cyl(alabaster,x,.192,z,.093,.208,.093)
     f.cyl(gilt,x,.298,z,.129,.033,.129)
     m.g.rock(sky,x,.401,z,.078,.104,.078)
     shaft(f,brass,[x-.123,.374,z],[x-.123,.122,z],.009)
     for(let k=0;k<3;k++)ivy(m,side*(.96+.06*k),-.179-k*.151,.666)
   }
 }
}

function dock(m){
 const {b,f,g,trim}=m
 for(const s of sides){
   const z=.4+s*.168
   shaft(f,bronze,[1.162,-.277,z],[1.83,.092,z],.035)
   b.box(ink,1.561,.073,z,.832,.075,.071)
   for(const x of [1.337,1.887]){
     b.cyl(alabaster,x,.194,z,.031,.34,.031)
     f.cyl(brass,x,.329,z,.049,.053,.049)
     g.rock(sun,x,.394,z,.039,.066,.039)
     tip(f,brass,x,.477,z,.054,.078)
   }
   f.box(brass,1.622,.229,z,.586,.019,.019)
 }
 b.box(ash,1.195,.019,.4,.107,.075,.382)
 b.box(bronze,1.274,.055,.4,.092,.073,.381)
 for(let i=0;i<10;i++)b.box(i%2?0xa26641:0x805436,1.354+i*.064,.119,.4,.06,.042,.396)
 f.box(brass,1.958,.111,.398,.032,.067,.434)
 b.box(trim,1.951,.074,.398,.057,.04,.365)
}

function tree(m,x,z,s,flowering){
 const {b,r}=m
 const h=.304*s
 b.pole(trunk,x,h*.5,z,.049*s,h,.05*s)
 const k=flowering?8:6
 for(let i=0;i<k;i++){
   const a=i*TAU/k+r()*.45,l=s*(.067+.145*r())
   const p=x+l*sin(a),y=h*(1.02+r()*.816),q=z+l*cos(a)
   shaft(b,trunk,[x,h*.42,z],[p,y,q],.018*s)
   const w=(.126+.075*r())*s
   const c=flowering?m.petals[i%3]:[0x6e9142,0x487e48,0x96ad56][i%3]
   fac(b,tint(c,.62),p,y,q,w*.745,.075*s,w*.675)
   m.leaves.leaf(p,y+.036*s,q,w*1.118,c,true)
   for(let j=0;j<6;j++){
     const t=j*TAU/6,v=w*r()
     fac(b,tint(c,.83+.55*r()),p+v*sin(t),y+(.032+.068*r())*s,q+v*cos(t),w*.226,.052*s,w*.287)
   }
 }
}

function ivy(m,x,z,s,flowers=true){
 const {b,r}=m
 for(let i=0;i<7;i++){
   const az=i*TAU/7,radius=(.052+r()*.117)*s
   const u=x+radius*sin(az),v=z+radius*cos(az),y=(.062+r()*.097)*s
   fac(b,tint(i%3===0?0x4d8945:pine,1.12+r()*.814),u,y*.7,v,.089*s,y,.09*s)
   m.leaves.leaf(u,y,v,.126*s,0x549651)
   if(flowers){
     const color=i%3?m.petals[i%3]:sun
     fac(b,color,u,y*1.692,v,.032*s,.033*s,.028*s)
     m.leaves.leaf(u,y*1.667,v,.057*s,color)
   }
 }
}

function gardens(m){
 const {r,b,g,f,level:L}=m
 for(const s of sides){
   for(const z of [-1.476,-.27,.066,.806,1.606]){
     const x=(z>1.55?.782:z<-1?.864:1.149)*s
     ivy(m,x,z,.77+r()*.426)
   }
   if(s<0||L>1)tree(m,s*.804,1.673,s>0?.784:1.177,s>0?L>2:true)
   tree(m,s*.805,-1.524,.84+r()*.451,L>1)
   if(L>=3){
     for(let i=0;i<7;i++){
       const z=-1.334+i*.422
       if(abs(z-.4)<.29&&s>0)continue
       const x=1.316*s
       for(let k=0;k<5;k++){
         const y=.113-k*.087
         fac(b,tint(k%2?0x488b50:0x66a355,1.13-k*.118),x,y,z+k*.011,.081,.122,.09)
         m.leaves.leaf(x+s*.036,y,z+.057,.127,0x558a43)
         m.leaves.leaf(x+s*.081,y+.052,z+.038,.082,m.petals[k%3])
       }
     }
   }
 }
 // Lotus basin. The petals enfold a floating shard of whale-song.
 const z=1.232
 tube(b,ash,0,.028,z,.443,.057)
 bowl(m,0,.089,z,.369)
 for(let i=0;i<12;i++){
   const a=i*TAU/12
   b.dot(i%2?m.petals[0]:alabaster,...pt(0,.231,z,.094,a),.049,.134,.037,a,.71)
   f.dot(gilt,...pt(0,.254,z,.119,a),.019,.096,.03,a,.935)
 }
 const bud=new Batch()
 bud.dot(sky,0,0,0,.061,.148,.061)
 const crystal=bud.mesh(m.light,false)
 crystal.position.set(0,.413,z)
 m.root.add(crystal)
 m.moves.push(t=>{crystal.position.y=.41+.03*sin(1.43*t);crystal.rotation.y=.719*t})
 for(let i=0;i<23;i++){
   const a=i*TAU/23
   b.box(i%2?alabaster:ash,...pt(0,.002,z,.526,a),.134,.027,.13,a)
 }
 for(let i=0;i<14;i++){
   const a=TAU*i/14
   f.dot(brass,...pt(0,.036,z,.651,a),.021,.035,.041,a)
 }
 for(let i=-2;i<=2;i++)ivy(m,i*.212,1.982,.713+r()*.33,true)
 if(L===4){
   // A violet canopy of flowers, wilder each year.
   tree(m,-.728,-.181,.913,true)
   for(const s of sides){
     const x=s*.553
     b.cyl(white,x,.318,1.828,.016,.636,.016)
     tip(f,gilt,x,.678,1.828,.036,.179)
     g.dot(sky,x,.661,1.828,.043,.055,.043)
     pennon(m,x,.71,1.828,.348,.129,m.fabric)
   }
   fringe(m,-.553,1.828,.553,1.828,.623)
 }
}

function copse(m){
 const {level:L,trim,b,f}=m
 const x=-.079,z=-1.674
 if(L===1){
   tree(m,x,z,1.24,false)
   return
 }
 if(L>2){
   const y=(L===3?.93:1.44)*m.span
   for(const s of sides){
     const a=s*.466
     steeple(m,a,z,.148,y+(s>0?.12:0),s>0?lapis:trim,s>0?0:m.fabric)
   }
   bridge(m,-.466,z,.424,.932,2,true)
   fringe(m,-.466,z,.466,z,y-.071)
   if(L===4){
     const arch=new Batch()
     hoop(arch,gilt,0,0,0,.321,.025)
     hoop(arch,brass,0,0,0,.281,.012)
     for(let j=0;j<16;j++)arch.dot(j%4?brass:gilt,.321*sin(TAU*j/16),.321*cos(TAU*j/16),0,.028,.043,.025)
     const wheel=arch.mesh(m.metal,false)
     wheel.position.set(0,1.033,z)
     m.root.add(wheel)
     m.moves.push(t=>{wheel.rotation.z=.206*t})
     for(const u of [-.38,.38])shaft(f,brass,[u,.698,z],[0,1.033,z],.023)
     b.rock(m.trim,0,1.033,z,.107,.107,.107)
   }
 }else steeple(m,x,z,.207,.739,trim,m.fabric)
}

export class SkyCity{
 constructor(seed,level=1){
   const root=this.root=new T.Group()
   root.name='The city of hanging gardens'
   root.position.y=1.22
   const r=rng(seed+':skycity')
   const choice=a=>a[floor(r()*a.length)]
   const L=clamp(floor(level),1,4)
   const trim=choice([copper,0x248d89,0x3b6896,0x247880,0x4b5489])
   const petals=choice([[0xf16798,0xffb4c2,0xdf5589],[0xd470ed,0xf1b6fc,0xa27add],[0xffa277,0xffd7c5,0xfc6753]])
   const metal=new T.MeshPhongMaterial({vertexColors:true,shininess:56,specular:0xffc45e})
   const wall=new T.MeshLambertMaterial({vertexColors:true})
   const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
   this.metal=metal;this.wall=wall;this.light=light
   const b=new Batch(),g=new Batch(),f=new Batch(),moves=this.moves=[]
   const falls=new Cascade()
   const leaves=orchard(seed)
   this.fresco=surfaces(seed+':plaster')
   this.fresco.apply(wall,'walls')
   const m={root,r,seed,level:L,trim,petals,leaves,lights:[],fabric:choice(drapery),b,g,f,moves,metal,light,falls,
     folds:choice([10,12,14,16]),span:.856+.187*r()}
   planking(m)
   dock(m)
   inlay(m)
   palace(m)
   if(L>=2)wells(m)
   gardens(m)
   copse(m)
   if(L===1){
     steeple(m,-.992,-.705,.121,.593,brass,m.fabric)
     pennon(m,.709,.769,1.699,.38,.152,m.fabric)
     b.cyl(bronze,.709,.382,1.699,.016,.784,.016)
   }
   const buildings=b.mesh(wall)
   buildings.name='The moving gardens'
   root.add(buildings,f.mesh(metal,false),g.mesh(light,false))
   root.add(leaves.mesh())
   spill(m)
   travelers(m)
   if(L>=2)falls.finish(m)
   moves.push((t,darkness)=>{
     const k=.766+darkness*.892+.045*sin(t*3.13)
     light.color.setRGB(k,k,k)
   })
   this.update(0,0)
 }
 dedications(town){dedications(this,town)}
 update(time,night=0){for(const move of this.moves)move(time,night)}
 dispose(){
   const materials=new Set(),geometry=new Set()
   this.root.traverse(o=>{
     if(o.isInstancedMesh)o.dispose()
     if(o.geometry)geometry.add(o.geometry)
     if(o.material)materials.add(o.material)
   })
   for(const g of geometry)g.dispose()
   for(const m of materials){
     m.map?.dispose()
     m.dispose()
   }
   this.fresco.dispose()
   this.root.removeFromParent()
   this.root.clear()
   this.moves=[]
 }
}
