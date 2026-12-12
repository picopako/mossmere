import {PI,TAU,tint,shaft,hoop,tip,disk,facet,brass,ink,bronze,gold,pale,warm,cyan,sin,cos,max,min,abs,floor,sqrt,walnut,oak,tea,ebony,honey,flax,ivory,iron,clay,teal,sky,leaf,red,wine,gems,ring,sphere,cup,jar,bottle,flowers,candle,food,book,shelf,table,chair,barrel,basket,tapestry} from './insideKit.js'
import {roomShell,arch,carpet} from './insideHouse.js'
const both=[-1,1]
const marble=0xd6be98,porphyry=0x773f33,slate=0x53606b
function brassCandelabrum(m,x,z,n=3,h=.895){
  const {b}=m
  disk(b,bronze,x,.048,z,.192,.095)
  disk(b,brass,x,.107,z,.154,.061)
  disk(b,bronze,x,h*.5,z,.048,h*.893)
  for(let j=0;j<3;j++)sphere(b,brass,x,(.255+j*.256)*h,z,.073,.053,.073)
  candle(m,x,h-.105,z,1.164)
  for(let j=0;j<n;j++){
    const a=TAU*j/n,X=x+.233*sin(a),Z=z+.233*cos(a)
    shaft(b,brass,[x,h-.29,z],[X,h-.226,Z],.024)
    shaft(b,brass,[X,h-.226,Z],[X,h-.112,Z],.024)
    candle(m,X,h-.125,Z,.709)
  }
}
function column(m,x,z,h,grand=false){
  const {b}=m
  b.box(slate,x,.089,z,.599,.184,.577)
  b.box(marble,x,.188,z,.519,.091,.514)
  for(let j=0;j<7;j++)disk(b,m.tone(grand?0xaca08f:slate,.832,.282),x,.349+(j+.5)*(h-.679)/7,z,.193,(h-.673)/7-.006)
  for(let i=0;i<10;i++){
    const a=TAU*i/10
    b.cyl(grand?marble:slate,x+sin(a)*.177,h*.5,z+cos(a)*.177,.029,h-.643,.029)
  }
  for(const q of both){
    const y=q<0?.277:h-.277
    disk(b,brass,x,y,z,.264,.052)
    disk(b,marble,x,y-q*.074,z,.236,.087)
    disk(b,gold,x,y-q*.13,z,.221,.025)
  }
  b.box(slate,x,h-.177,z,.557,.156,.557)
  b.box(marble,x,h-.085,z,.624,.072,.624)
  b.box(gold,x,h-.032,z,.652,.031,.652)
}
function rose(m,x,y,z,R,colors){
  const {b,g}=m
  ring(b,marble,x,y,z,R)
  ring(b,bronze,x,y,z+.067,R*.921)
  ring(b,brass,x,y,z+.084,R*.431)
  ring(b,bronze,x,y,z+.11,R*.251)
  for(let i=0;i<16;i++){
    const a=TAU*i/16
    b.box(bronze,x+sin(a)*R*.651,y+cos(a)*R*.651,z+.063,.03,R*.556,.062,0,0,-a)
    const C=colors[i%colors.length]
    for(let k=0;k<3;k++){
      const t=(i+(k+.5)/3)*TAU/16
      g.box(C,x+sin(t)*R*.667,y+cos(t)*R*.667,z+.037,R*.104,R*.534,.027,0,0,-t)
    }
    g.box(colors[(i+2)%colors.length],x+sin(a)*R*.319,y+cos(a)*R*.319,z+.053,R*.143,R*.186,.062,0,0,-a)
    b.box(brass,x+sin(a)*.741*R,y+cos(a)*.741*R,z+.074,.061,.063,.062,0,0,-a)
  }
  b.box(tea,x,y,z-.074,R*1.99,R*1.99,.085,0,0,PI/4)
  sphere(g,0xffdd85,x,y,z+.064,R*.216,R*.216,.085)
  b.box(gold,x,y,z+.147,R*.201,R*.202,.035,0,0,.786)
  m.light(x,y,z+.22,colors[0],2.116,1.675,.738)
}
function pennants(m,c,grand=false){
  for(const q of both){
    column(m,q*1.512,-2.584,3.684,grand)
    tapestry(m,q*1.498,2.341,-2.282,.716,1.424,c,grand?0:1)
    for(let j=0;j<4;j++){
      const a=(j-1.5)*.392
      m.b.box(brass,q*1.511+.296*sin(a),3.132+.332*cos(a),-2.273,.042,.242,.056,0,0,-a)
    }
  }
}
function chapel(m){
  const {b,g,r,world:w}=m,c=w.trim
  roomShell(m,{stone:true,paint:0xa9a18f,height:3.74,basilica:true})
  carpet(m,.012,.644,1.733,4.062,teal)
  pennants(m,c,true)
  rose(m,0,2.618,-2.646,.82,[0x4fc4d1,0xeaab57,0x597ac3,0xcb5a65])
  for(const q of both){
    m.at(2.752*q,0,-2.187,-q*.113,()=>{
      b.box(0x937d6a,0,.149,0,1.553,.303,.66)
      b.box(marble,0,.334,0,1.677,.09,.793)
      flowers(m,.427,.394,.068,1.429,0xf4c6bb,teal)
      flowers(m,-.448,.393,-.066,1.056,0xffefb5,clay)
      for(let j=0;j<3;j++)candle(m,j*.154-.201,.392,.271,.689+r()*.327)
    })
    brassCandelabrum(m,q*1.318,-1.715,4,1.293)
  }
  b.box(slate,0,.059,-2.067,2.735,.12,1.555)
  b.box(marble,0,.178,-2.173,2.446,.121,1.38)
  b.box(0x9c8162,0,.474,-2.117,1.725,.493,.759)
  b.box(flax,0,.769,-2.093,1.91,.13,.877)
  b.box(whiteCloth,0,.853,-2.076,1.937,.058,.909)
  for(const q of both){
    b.box(0x14605f,q*.637,.557,-1.599,.223,.679,.039)
    b.box(brass,q*.638,.287,-1.569,.202,.033,.019)
    candle(m,q*.812,.895,-2.267,1.131,true)
    flowers(m,q*.521,.899,-2.129,.784,0xffdda7,marble)
    b.box(tint(flax,1.24),q*.176,.963,-1.97,.357,.053,.437,0,0,q*.137)
    for(let j=0;j<8;j++)b.box(tea,q*.172,.998,-2.124+j*.039,.229,.01,.012,0,0,q*.139)
  }
  for(const q of both){
    for(let j=0;j<3;j++){
      const X=q*2.178,Z=-.079+j*.927
      b.box(tea,X,.333,Z,1.781,.089,.39)
      b.box(oak,X,.54,Z+.203,1.796,.311,.074,-.001,.106)
      b.box(honey,X,.708,Z+.23,1.883,.078,.117)
      for(const k of both){
        const x=X+k*.837
        b.box(walnut,x,.294,Z,.084,.588,.428)
        sphere(b,honey,x,.646,Z+.088,.071)
        b.box(gold,x,.432,Z-.222,.063,.074,.019,0,0,.785)
      }
      if(j===2)book(m,X+.359,.384,Z,.285,.212,.049,red)
    }
  }
  // Shallow, luminous water in a carved octagonal basin.
  const x=3.366,z=2.227
  for(const [i,R] of [.371,.311,.202,.189,.254,.331,.39].entries())b.cyl(i%3===1?0xad977a:marble,x,.065+i*.084,z,R,.092,R,PI/8)
  disk(g,0x73dae0,x,.622,z,.333,.019)
  ring(b,brass,x,.639,z,.354,0,PI/2)
  m.light(x,.75,z,0x78dbe1,1.528,2.636,.933)
  flowers(m,-3.199,0,2.366,1.41,0xefcbbe)
  w.stop(-.305,-.959,'work',PI);w.stop(.359,-.931,'guest',-3.13)
  for(const q of both){
    w.stop(1.621*q,-.807,'table',3.083)
    w.stop(.925*q,.263,'guest',q*2.643)
    w.stop(.949*q,1.673,'shelf',q*2.738,{via:[q*.745,1]})
  }
}
const whiteCloth=0xf3ddaa
function treasury(m,x,z){
  const {b,r}=m
  m.at(x,0,z,-.29,()=>{
    b.box(walnut,0,.285,0,1.233,.509,.623)
    b.box(ebony,0,.54,0,1.074,.08,.524)
    b.box(oak,0,.799,-.449,1.186,.631,.091,0,-.446)
    for(const q of both){
      b.box(brass,q*.453,.295,0,.064,.592,.638)
      b.box(gold,0,.448,.334,1.193,.059,.039)
      b.box(iron,0,.344,.344,.181,.164,.056)
    }
    for(let i=0;i<69;i++){
      const X=r()-.5,Z=(r()-.5)*.427
      b.cyl(m.tone(0xe3ad41),X,.598+r()*.066,Z,.055,.026,.055)
    }
    for(let j=0;j<9;j++)facet(b,m.pick([0x38857c,red,0x56649a,gold]),r()-.5,.667,(r()-.5)*.392,.06)
  })
}
function castle(m,town){
  const {b,g,r,world:w}=m
  roomShell(m,{stone:true,height:3.588,paint:0x928e83,basilica:true,roof:false})
  for(let j=0;j<14;j++){
    const x=(j-6.5)*.579
    b.box(m.tone(marble),x,3.867,-2.912,.331,.334,.424)
    b.box(0x857c70,x,4.048,-2.912,.363,.066,.459)
  }
  for(const q of both){
    const X=3.882*q
    for(let i=0;i<6;i++)b.cyl(i%2===0?slate:0xb0906b,X,3.566+i*.084,-2.898,.443,.088,.443)
    tip(b,0x36506a,X,4.384,-2.9,.47,.837)
    sphere(b,gold,X,4.786,-2.896,.123)
  }
  pennants(m,w.trim)
  carpet(m,0,.782,2.125,3.847,wine)
  for(let j=0;j<3;j++){
    b.box(j%2?0xbfa382:0x99846c,0,.062+j*.118,-1.89-j*.168,2.771-.232*j,.13,1.809-.287*j)
    b.box(brass,0,.127+j*.118,-.984-j*.312,2.771-.232*j,.027,.059)
  }
  tapestry(m,0,2.497,-2.719,1.739,2.086,w.trim)
  m.at(0,.359,-2.141,0,()=>{
    b.box(ebony,0,.226,0,1.032,.453,.786)
    b.box(red,0,.481,.038,.934,.111,.739)
    b.box(bronze,0,1.114,-.353,1.068,1.579,.172)
    b.box(wine,0,1.169,-.253,.914,1.311,.088)
    for(let k=0;k<7;k++){
      const x=(k-3)*.167,Y=1.986-.113*abs(k-3)
      b.box(honey,x,Y-.079,-.351,.172,.511,.157)
      tip(b,gold,x,Y+.215,-.351,.081,.191)
    }
    for(const q of both){
      b.box(tea,q*.471,.669,0,.111,.505,.787)
      b.box(gold,q*.471,.926,0,.142,.074,.821)
      b.box(brass,q*.491,1.187,-.276,.101,1.592,.154)
      sphere(b,gold,q*.473,.895,.336,.117)
    }
  })
  for(const q of both){
    brassCandelabrum(m,q*1.545,-1.43,4,1.393)
    m.at(q*2.82,0,-2.203,-.167*q,()=>shelf(m,1.631,1.249,'book',3))
  }
  // The chart table is a relief map of the valley, with a river and brass towers.
  m.at(-2.362,0,1.214,.259,()=>{
    table(m,2.107,1.275,.661)
    b.box(flax,0,.668,0,1.78,.028,1.047)
    for(let i=0;i<111;i++){
      const x=(r()-.5)*1.613,z=(r()-.5)*.948
      if(x<-.451||z<-.256||x>.63)facet(b,m.pick([0x807944,leaf,0xb79763]),x,.693,z,.066,r()*.101,.053)
    }
    for(let i=0;i<22;i++){
      const z=(i-10)*.043
      b.box(teal,-.21+.068*sin(z*7),.701,z,.067,.009,.057)
    }
    for(const [x,z] of [[.071,-.148],[.326,.226],[.556,-.081],[-.483,.154]]){
      b.box(marble,x,.736,z,.097,.107,.085)
      tip(b,red,x,.821,z,.089,.103)
    }
    candle(m,-.913,.684,-.492,1.168,true)
    candle(m,.886,.684,.432,.991)
  })
  treasury(m,2.546,1.897)
  m.at(2.611,0,-.147,-.189,()=>{
    table(m,1.511,.738,.635)
    for(let i=0;i<5;i++){
      book(m,-.541+r()*.087,.645+i*.061,.014,.352,.296,.057)
      disk(b,gold,.124+r()*.502,.671+r()*.042,r()*.46-.223,.083,.021)
    }
    candle(m,.578,.641,-.097,1.172,true)
    b.box(ivory,-.014,.656,.058,.439,.016,.369)
    for(let j=0;j<6;j++)b.box(tea,-.022,.671,-.071+j*.043,.261,.008,.008)
  })
  w.stop(0,-.706,'work',PI);w.stop(.983,-.659,'guest',-2.91)
  w.stop(-1.978,.196,'table',-.462);w.stop(-2.632,.266,'table',.629)
  w.stop(1.588,.276,'work',1.862);w.stop(1.959,1.262,'shelf',.724)
  w.stop(-1.167,1.693,'guest',-2.093,{via:[-.876,1.322]})
}
function tower(m,town){
  const {b,g,r,world:w}=m
  roomShell(m,{stone:true,height:3.617,paint:0x747081,roof:true})
  carpet(m,-.186,.486,2.941,4.123,0x433357,gold)
  for(const q of both){
    m.at(q*2.785,0,-2.151,-q*.163,()=>shelf(m,1.892,1.787,q<0?'pot':'book',4))
    column(m,q*1.426,-2.641,3.557)
    tapestry(m,q*1.43,2.211,-2.203,.724,1.499,w.trim)
    brassCandelabrum(m,q*1.639,-1.635,3,1.089)
  }
  rose(m,0,2.652,-2.731,.769,[0x4361b7,0x62c2d8,0x9474b1,0xb35cbf])
  // Turned brass orrery over the observatory's celestial dial.
  const x=.019,z=-1.839
  for(let i=0;i<5;i++){
    const radius=.944-.083*i
    disk(b,i%2?bronze:ink,x,.072+i*.103,z,radius,.133)
    ring(b,brass,x,.14+i*.102,z,radius*.975,0,PI/2)
  }
  m.dial(x,.539,z,.632,cyan,true)
  for(let j=0;j<7;j++){
    const a=j*TAU/7
    b.box(gold,x+sin(a)*.714,.364,z+cos(a)*.714,.117,.261,.114,a)
    facet(g,cyan,x+sin(a)*.718,.573,z+cos(a)*.718,.077,.159,.077)
  }
  for(let j=0;j<4;j++){
    const R=.497+j*.117
    m.mobile(x,1.521,z,(b,g)=>{
      hoop(b,j%2?gold:brass,0,0,0,R,.019,44,true)
      for(let k=0;k<21;k++){
        const a=TAU*k/21
        b.box(gold,R*sin(a),0,R*cos(a),.013,.063,.031,a)
      }
      sphere(b,[0xcc7f4e,0x5962b5,0x568d80,0x9172a8][j],R,0,0,.114)
      hoop(b,brass,R,0,0,.155,.016,26,true)
    },(o,t)=>{
      o.rotation.order='ZXY';o.rotation.z=(j-1.5)*.647;o.rotation.x=j*.607+.27;o.rotation.y=t*(.627-j*.079)+j*1.875
    })
  }
  sphere(g,0x91f8ff,x,1.533,z,.218)
  m.light(x,1.51,z,0x67d7ff,3.18,4.11,2.553)
  m.at(-2.413,0,1.667,.16,()=>{
    table(m,2.236,1.169,.637)
    for(let j=0;j<4;j++)book(m,-.799,.64+j*.062,-.241,.416,.35,.061)
    for(const q of both){
      b.box(tea,q*.217,.696,.121,.418,.078,.518,0,0,q*.124)
      b.box(flax,q*.219,.752,.121,.421,.045,.517,0,0,q*.123)
      for(let j=0;j<9;j++)b.box(ink,q*.208,.783,-.074+j*.044,.289,.007,.012,0,0,q*.124)
      candle(m,q*.814,.641,.226,.967,true)
    }
    bottle(m,.588,.642,-.314,1.117)
    bottle(m,.881,.642,-.171,.994)
  })
  m.at(2.661,0,-.192,-.149,()=>{
    table(m,1.654,.882,.673)
    for(let j=0;j<4;j++)jar(m,-.621+j*.417,.689,.129,m.r()*.52+.765,m.pick(gems))
    b.box(tea,0,.681,-.207,1.371,.018,.23)
    candle(m,-.713,.692,-.344,1.21,true)
  })
  m.at(2.069,0,1.892,.02,()=>{
    for(let i=0;i<4;i++){
      const a=i*PI/2
      b.beam(bronze,.39*sin(a),0,.39*cos(a),0,.434,0,.048)
    }
    cup(b,iron,0,.259,0,.493,.54)
    disk(g,0x9cfeda,0,.791,0,.423,.02)
    ring(b,brass,0,.811,0,.477,0,PI/2)
    for(let i=0;i<11;i++)sphere(g,0x6eeed9,(r()-.5)*.571,.826+r()*.11,(r()-.5)*.576,.026+r()*.053)
    m.light(0,.931,0,0x56f5bd,2.673,3.624,1.726)
  })
  for(let j=0;j<4;j++){
    const y=j*.081
    book(m,3.381,y,1.714,.65,.421,.081)
    book(m,3.008,y,2.258,.597,.336,.081)
  }
  flowers(m,-3.264,0,-.657,1.456,0xbb89d2,teal)
  w.stop(.175,-.581,'work',PI);w.stop(-.991,-.857,'guest',2.908)
  w.stop(-2.799,.611,'table',.413);w.stop(-2.071,.669,'table',-.111)
  w.stop(1.463,-.493,'shelf',1.498);w.stop(1.722,1.017,'fire',.46)
  w.stop(2.492,.749,'work',3.126)
}
export const halls={castle,chapel,wizard:tower}
