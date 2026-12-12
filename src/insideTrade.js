import {PI,TAU,tint,shaft,hoop,tip,disk,facet,brass,ink,bronze,gold,pale,warm,cyan,sin,cos,max,min,abs,floor,sqrt,walnut,oak,tea,ebony,honey,flax,ivory,iron,clay,teal,sky,leaf,red,wine,gems,ring,sphere,cup,jar,bottle,flowers,candle,food,book,shelf,table,chair,barrel,basket,tapestry} from './insideKit.js'
import {lodging} from './insideEra.js'
import {rng} from './geometry.js'
import {roomShell,carpet,fire,setTable} from './insideHouse.js'
const both=[-1,1]
function stair(m,x,z,w=.779,h=1.799,d=2.141){
  const {b}=m,n=11
  for(let j=0;j<n;j++){
    const t=(j+1)/n
    b.box(m.tone(oak),x,t*h-.04,z-t*d,w,.08,d/n+.028)
    b.box(honey,x,t*h-.029,z-t*d+d/n*.5,w,.051,.035)
    b.box(tea,x,t*h-h/n*.5,z-t*d+.044,w-.042,h/n,.054)
  }
  for(const q of both){
    const X=x+q*(w/2-.046)
    b.beam(walnut,X,-.035,z,X,h-.115,z-d,.077)
    for(let i=0;i<6;i++){
      const t=i/5
      b.box(tea,X,t*h+.257,z-t*d,.061,.646,.058)
      sphere(b,honey,X,t*h+.575,z-t*d,.053)
    }
    b.beam(honey,X,.579,z,X,h+.579,z-d,.044)
  }
}
function loft(m,x,w,z=-2.168,h=1.869){
  const {b}=m
  for(let i=0;i<7;i++)b.box(m.tone(oak),x,h-.061,z+(i-3)*.189,w,.124,.181)
  for(const q of both){
    const X=x+q*(w*.5-.156)
    b.box(walnut,X,h*.5,z+.434,.168,h,.16)
    b.beam(tea,X,h-.702,z+.442,X,h-.193,z-.173,.087)
  }
  b.box(tea,x,h-.142,z+.604,w,.227,.156)
  b.box(honey,x,h-.157,z+.685,w-.021,.031,.012)
}
function lantern(m,x,y,z,s=.97){
  const {b,g}=m
  b.beam(iron,x,y,z,x,y+.432*s,z,.012*s)
  b.cyl(iron,x,y-.059*s,z,.162*s,.064*s,.163*s)
  b.cyl(brass,x,y-.414*s,z,.137*s,.044*s,.136*s)
  g.cyl(0xffc964,x,y-.242*s,z,.115*s,.309*s,.115*s)
  for(let i=0;i<6;i++){
    const a=TAU*i/6
    b.box(iron,x+sin(a)*.119*s,y-.244*s,z+cos(a)*.119*s,.016*s,.342*s,.017*s)
  }
  m.light(x,y-.244*s,z,0xffad49,2.918*s,2.462,1.372*s)
}
function garland(m,x,z,y,length,c=red,dip=.487){
  const {b}=m
  let last=[x,y,z]
  const n=Math.round(length/.298)
  for(let j=0;j<n;j++){
    const t=(j+1)/n
    const next=[x+t*length,y-4*t*(1-t)*dip,z]
    shaft(b,ebony,last,next,.011)
    const a=(next[0]+last[0])*.5,Y=(last[1]+next[1])*.5,d=.19+m.r()*.145
    for(let k=0;k<7;k++)b.box(j%2?flax:c,a,Y-(k+.49)*d/7,z+.02,.221*(1-k*.13),d*.15,.031)
    last=next
  }
}
// Each visiting or recuperating company sets its shield and weapons on the
// barrels. A change of guests updates the heraldry without rebuilding the inn.
function adventurers(m){
  const {world:w}=m
  for(const [i,x] of [-1.887,-2.545].entries()){
    let painted,first,end
    const rack=m.mobile(x,i?.659:.751,i?-2.233:-1.992,b=>{
      for(const q of both){
        b.beam(0x8196ae,.314*q,.003,-.04,-.287*q,.79,-.03,.072)
        b.beam(honey,-.153*q,.765,-.03,-.364*q,.615,-.03,.055)
        b.beam(tea,-.27*q,.768,-.03,-.382*q,.917,-.03,.053)
        facet(b,gold,-.39*q,.929,-.03,.052)
      }
      b.cyl(brass,0,.319,.038,.321,.065,.321,0,PI/2)
      first=b.p.length/3
      b.cyl(wine,0,.319,.084,.291,.042,.291,0,PI/2)
      end=b.p.length/3
      for(let k=0;k<8;k++){
        const a=TAU*k/8
        b.box(k%2?gold:flax,.158*sin(a),.319+.158*cos(a),.119,.051,.121,.038,0,0,-a)
      }
      sphere(b,gold,0,.319,.146,.093)
    },o=>{
      const party=lodging(w.town)[i]
      o.visible=!!party
      if(painted===party?.name)return
      painted=party?.name
      const r=rng(w.seed+painted),dye=party?tint(gems[Math.floor(r()*gems.length)],1.12):tint(wine,1)
      const c=o.children[0].geometry.attributes.color
      for(let j=first;j<end;j++)c.setXYZ(j,dye.r,dye.g,dye.b)
      c.needsUpdate=true
    })
    rack.name='party gear '+i
    rack.rotation.y=.243
  }
}
function inn(m,town){
  const {b,r,world:w}=m
  const {stage}=w.era
  roomShell(m,{paint:0xd9a775,height:[3.09,3.62,3.74,3.89][stage],roof:stage>0})
  fire(m,.18,-2.557,stage?1.043:.952)
  if(stage)carpet(m,.208,.395,1.91+stage*.34,3.32+stage*.39,stage===3?teal:wine,stage===3?gold:flax)
  if(stage){
    // A cosy upper snug with a banister and the guests' reading table.
    loft(m,-2.558,2.608,-2.105,1.944)
    stair(m,-3.153,.527,.838,1.944,2.078)
    m.at(-2.431,1.943,-2.132,0,()=>{
      const top=.408
      table(m,1.783,.565,top)
      candle(m,-.529,top,0,1.093,true)
      bottle(m,-.184,top,-.103,1.267);book(m,.33,top,.028,.482,.253)
      flowers(m,.68,top,-.1,.84)
      for(let j=0;j<9;j++){
        const x=-.596+j*.214
        b.cyl(tea,x,.281,.671,.031,.562,.031)
        b.cyl(oak,x,.255,.671,.049,.118,.049)
      }
      b.box(honey,.259,.562,.671,1.87,.073,.074)
    })
  }else{
    m.at(-3.329,0,-1.619,PI/2,()=>shelf(m,1.69,1.411,'pot',3))
    barrel(m,-3.293,-.194,1.14)
    barrel(m,-2.621,-.451,.857)
  }
  barrel(m,-1.887,-1.992,.997)
  barrel(m,-2.545,-2.233,.872)
  adventurers(m)
  m.at(2.654,0,-2.235,-.112,()=>shelf(m,1.955,1.524,'ale',3))
  for(let i=0;i<3;i++)barrel(m,3.426,-1.164+i*.721,.912+i*.067)
  m.at(2.313,0,-.409,-1.388,()=>{
    b.box(ebony,0,.361,0,2.644,.711,.598)
    for(let j=0;j<15;j++)b.box(m.tone(oak),-.168*7+j*.168,.351,.325,.163,.674,.079)
    for(const q of both)b.box(tea,0,.36+q*.271,.349,2.619,.078,.093)
    b.box(oak,0,.748,0,2.815,.105,.813)
    b.box(brass,0,.733,.411,2.821,.044,.023)
    if(stage>=2)for(let i=-2;i<3;i++){
      b.box(wine,i*.479,.37,.381,.368,.444,.057)
      b.box(brass,i*.479,.37,.422,.166,.166,.032,0,0,PI/4)
      b.box(ebony,i*.479,.37,.439,.093,.093,.037,0,0,PI/4)
    }
    for(let j=0;j<6;j++){
      const x=(j-2.5)*.427
      if(j===4)candle(m,x,.806,.142,.985,true)
      else if(j===1)food(m,x,.809,0,.949)
      else if(j%2===0)bottle(m,x,.809,-.11,.989+r()*.279)
      else cup(b,flax,x,.807,.148,.095,.176)
    }
  })
  if(stage>=2){
    // The common table grows into a banquet with places for a party.
    setTable(m,-2.193,1.842,2.778,1.129,wine,false)
    for(let i=-1;i<=1;i++)chair(m,-2.193+i*.843,2.69,PI,tea,stage===3)
    chair(m,-.524,1.84,-PI*.5)
    for(const q of both){
      for(const x of [-.843,0,.843]){
        if(!x&&q<0)continue
        disk(b,ivory,-2.193+x,.617,1.842+q*.428,.116,.029)
        disk(b,brass,-2.193+x+.162,.658,1.842+q*.414,.047,.116)
      }
    }
  }else{
    setTable(m,-1.979,1.785,2.118,.98,wine,false)
    for(const q of both){
      chair(m,-2.031+q*.479,2.572,PI)
      chair(m,-1.968+q*1.338,1.8,-q*PI*.5)
    }
  }
  setTable(m,2.118,1.976,1.656,.784,stage===3?wine:0x334d49)
  chair(m,3.272,2.046,-PI*.536,tea,stage===3)
  chair(m,1.074,1.922,PI*.448,tea,stage===3)
  if(stage){
    garland(m,-3.691,-2.142,3.767,7.371,stage===3?teal:red,.629)
    for(const q of both)lantern(m,q*1.487,3.144,-2.256,1.32)
  }
  w.stop(-1.649,.887,'table',-.196);w.stop(-2.361,.865,'table',.41)
  w.stop(.158,-.955,'fire',3.111);w.stop(1.503,-.893,'work',1.64)
  w.stop(1.613,.181,'guest',1.69);w.stop(-1.419,-.862,'shelf',-2.94)
  w.stop(2.137,1.307,'table',-.207)
}
function wheel(b,R,n,axle=tea){
  for(let i=0;i<n;i++){
    const a=TAU*i/n,x=R*sin(a),y=R*cos(a)
    b.box(oak,x,y,0,TAU*R/n*1.039,R*.196,R*.179,0,0,-a)
    b.box(honey,x*1.129,y*1.129,0,TAU*R/n*.47,R*.194,R*.161,0,0,-a)
    b.box(iron,x*.999,y*.999,R*.106,R*.076,R*.078,R*.035,0,0,-a)
    if(i%(n/8)===0)b.box(tea,.469*x,.469*y,0,R*.133,R*.93,R*.116,0,0,-a)
  }
  ring(b,bronze,0,0,R*.106,R*.911)
  b.cyl(axle,0,0,0,R*.226,R*.541,R*.226,0,PI*.5)
  b.cyl(brass,0,0,R*.264,R*.166,R*.065,R*.166,0,PI*.5)
}
function grain(m,x,z,s=1,y=0){
  const {b}=m
  b.rock(m.tone(0xd2ab6a),x,y+s*.307,z,.278*s,.353*s,.256*s)
  b.rock(flax,x,y+s*.546,z,.202*s,.171*s,.191*s)
  disk(b,tea,x,y+.621*s,z,.144*s,.034*s)
  cup(b,flax,x,y+.642*s,z,.165*s,.117*s)
  for(let i=0;i<14;i++)facet(b,m.pick([0xb38641,flax,0xe1ac43]),x+(m.r()-.5)*.203*s,y+.762*s,z+(m.r()-.5)*.205*s,.037*s,.022*s,.033*s)
}
function mill(m,town){
  const {b,world:w,r}=m
  roomShell(m,{paint:0xdbbf93,height:3.426})
  // Two wood gears: matched pitch circles turn in opposite directions.
  for(const [i,[x,y,R,n]] of [[-1.063,2.219,.944,32],[.562,2.219,.481,16]].entries()){
    b.pole(tea,x,y,-2.354,.122,.802,.122,0,PI/2)
    m.mobile(x,y,-1.904,b=>wheel(b,R,n),(o,t)=>{o.rotation.z=w.shaftAngle*(i===0?.334:-.668)+(i===0?.073:.147)})
  }
  for(const q of both){
    b.box(tea,-1.06+q*1.109,1.37,-2.17,.166,2.742,.176)
    b.box(iron,-1.06+q*1.109,2.146,-2.157,.191,.125,.199)
  }
  b.box(tea,-1.059,2.657,-2.201,2.599,.194,.24)
  b.box(oak,-1.048,.557,-1.845,2.189,.164,1.329)
  b.box(walnut,-1.048,.236,-1.858,1.912,.481,1.238)
  for(let j=0;j<2;j++)disk(b,j?0xb3a797:0x857b70,-1.078,.719+j*.211,-1.633,.652,.205)
  m.mobile(-1.078,1.039,-1.633,b=>{
    for(let i=0;i<24;i++){
      const a=i*TAU/24
      b.box(0x776c60,.39*sin(a),0,.39*cos(a),.031,.014,.484,a+.181)
    }
    disk(b,iron,0,.03,0,.13,.063)
  },(o,t)=>{o.rotation.y=w.shaftAngle*.686})
  for(const q of both)for(const k of both)b.box(oak,-1.03+q*.92,.293,-1.864+k*.463,.142,.584,.136)
  loft(m,2.434,2.787,-2.031,1.938)
  for(let j=0;j<4;j++)grain(m,1.596+j*.56,-2.196,.897+r()*.171,1.941)
  stair(m,3.287,.755,.67,1.938,2.221)
  for(let j=0;j<5;j++)grain(m,1.49+(j%2)*.62,-2.156+floor(j/2)*.537,.763+r()*.267)
  barrel(m,-3.061,-1.843,1.171)
  for(let i=0;i<4;i++)grain(m,-3.291+(i%2)*.523,-.722+floor(i/2)*.621,.914+r()*.198)
  m.at(-2.278,0,1.742,.168,()=>{
    table(m,1.841,.843,.598)
    book(m,-.536,.602,.016,.47,.366,.085)
    b.box(flax,.229,.605,.009,1.116,.014,.638)
    candle(m,-.659,.689,.048,1.174,true)
  })
  for(let i=0;i<4;i++)basket(m,1.71+i%2*.777,0,1.557+floor(i/2)*.726,1.265)
  lantern(m,1.535,2.898,-2.209,1.214)
  w.stop(-1.041,-.632,'work',3.061);w.stop(.697,-1.697,'shelf',2.091)
  w.stop(-2.393,.876,'table',.418);w.stop(-1.724,.833,'table',-.437)
  w.stop(1.854,.968,'work',.141);w.stop(2.614,.165,'guest',1.236)
  w.stop(-2.246,-.417,'guest',-1.359)
}
function forge(m){
  const {b,g,r,world:w}=m
  roomShell(m,{stone:true,paint:0x807b75,height:3.426,roof:false})
  fire(m,-.188,-2.578,1.19,true)
  m.at(-2.614,0,-2.207,0,()=>{
    table(m,1.799,.696,.708)
    b.box(0x554c4a,0,.711,0,1.47,.016,.576)
    candle(m,.785,.72,0,.967)
  })
  for(let j=0;j<5;j++)barrel(m,2.103+(j%3)*.661,-2.177+floor(j/3)*.702,.923)
  barrel(m,-3.133,-.737,1.323)
  disk(b,0x37616a,-3.133,.997,-.737,.341,.035)
  ring(b,sky,-3.133,1.021,-.737,.241,0,PI/2)
  for(const q of both){
    const x=q<0?-2.394:2.356,z=q<0?1.641:1.477
    m.at(x,0,z,q*.194,()=>{
      if(q<0){
        disk(b,tea,0,.213,0,.357,.417)
        for(const y of [.107,.357])disk(b,iron,0,y,0,.363,.049)
        b.box(iron,0,.47,0,.57,.131,.34)
        b.box(0x484643,0,.596,0,.31,.264,.306)
        b.box(iron,0,.731,0,.734,.147,.339)
        b.box(0x928578,0,.808,0,.742,.025,.341)
        for(let j=0;j<4;j++)b.box(0x635953,.376+j*.057,.741,-.01,.065,.128-.022*j,.245-.048*j)
        g.box(0xff9e26,.12,.843,.061,.361,.029,.045)
        m.light(.151,.911,.054,0xff6622,.97,2.019,.481)
        barrel(m,-.91,.089,.847)
      }else{
        table(m,1.876,1.006,.649)
        for(let j=0;j<8;j++)ring(b,j%2?brass:iron,-.62+(j%4)*.354,.673,-.232+floor(j/4)*.411,.143,0,PI/2)
        for(let j=0;j<3;j++)b.box(bronze,.704,.691+j*.084,-.054,.216,.063,.552)
        candle(m,-.819,.651,.363,1.132,true)
      }
    })
  }
  for(let j=0;j<5;j++){
    const x=1.61+j*.343
    b.box(walnut,x,1.559,-2.479,.297,.641,.068)
    ring(b,iron,x,1.521,-2.371,.122)
  }
  for(const q of both){
    lantern(m,1.471*q,2.86,-2.233,1.34)
    for(let j=0;j<11;j++)ring(b,iron,1.482*q,3.369-j*.122,-1.991,.076,j%2*PI/2)
  }
  w.stop(-.252,-.867,'fire',PI);w.stop(-2.262,.918,'work',.272);w.stop(-1.711,1.676,'work',-1.42)
  w.stop(1.974,.566,'table',.311);w.stop(2.673,.579,'table',-.327)
  w.stop(1.563,-1.159,'shelf',2.116);w.stop(-2.319,-1.386,'work',-2.923)
}
function sheaf(m,x,z,s=1,y=0){
  const {b,r}=m
  for(let i=0;i<24;i++){
    const a=r()*TAU,h=(.694+r()*.274)*s,dx=sin(a)*.237*r()*s,dz=cos(a)*.237*r()*s
    shaft(b,m.tone(0xd4ae54),[x-dx*.78,y,z-dz*.78],[x+dx,y+h,z+dz],.016*s)
    b.rock(m.tone(0xdba53d),x+dx,y+h,z+dz,.041*s,.101*s,.04*s,a,.198)
  }
  for(let i=0;i<3;i++)ring(b,tea,x,y+(.254+i*.089)*s,z,.133*s,0,PI/2)
}
function farm(m){
  const {b,r,world:w}=m
  roomShell(m,{paint:0xb58a5a,height:3.28})
  loft(m,-2.341,3.094,-2.071,1.627)
  for(let j=0;j<5;j++)sheaf(m,-3.345+j*.571,-2.063,.745+r()*.479,1.634)
  for(let j=0;j<4;j++)barrel(m,-3.348+j*.585,-2.164,.91)
  stair(m,-3.199,.624,.78,1.637,2.18)
  m.at(.489,0,-2.268,-.067,()=>{
    shelf(m,1.937,2.079,'pot',4)
    flowers(m,0,2.132,0,1.156)
  })
  for(let j=0;j<4;j++)grain(m,2.021+(j%2)*.657,-2.148+floor(j/2)*.684,.89+r()*.383)
  for(let i=0;i<6;i++)sheaf(m,3.314-r()*.262,-1.967+i*.52,1.28+r()*.491)
  m.at(-1.996,0,1.735,.071,()=>{
    table(m,2.013,.932,.614)
    for(let j=0;j<3;j++)food(m,-.616+j*.549,.627,.096,.971,j!==1)
    flowers(m,.762,.621,-.211,.962)
    bottle(m,-.823,.628,-.279,1.22)
    candle(m,.104,.629,-.176,.832,true)
  })
  for(let j=0;j<3;j++){
    const x=1.384+j*.773
    basket(m,x,0,1.921,1.213)
    for(let k=0;k<21;k++){
      const a=TAU*r(),R=.228*r()**.5
      sphere(b,m.tone([0xc25d20,0x99ae31,0xc13c29][j]),x+R*sin(a),.396+r()*.136,1.921+R*cos(a),.083)
    }
  }
  flowers(m,-3.299,0,2.268,1.772);barrel(m,3.546,1.948,.928)
  for(let j=0;j<8;j++){
    const x=-.53+j*.226
    for(let i=0;i<3;i++)b.rock(m.tone(leaf),x+r()*.132,2.736+r()*.211,-2.601,.061,.242,.051,0,0,r()-.453)
    b.beam(tea,x,3.253,-2.576,x,2.792,-2.578,.013)
  }
  lantern(m,1.468,2.923,-2.226,1.261)
  w.stop(.447,-1.569,'shelf',PI);w.stop(-1.481,-1.319,'work',-2.91)
  w.stop(-2.313,.854,'table',.321);w.stop(-1.624,.881,'table',-.321)
  w.stop(1.468,1.264,'work',.127);w.stop(2.193,-.558,'work',1.778)
  w.stop(-2.337,.217,'guest',-.324)
}
function stall(m,x,z,a,c,wares){
  m.at(x,0,z,a,()=>{
    const {b,r}=m
    for(const q of both){
      b.box(walnut,q*1.184,1.226,-.421,.119,2.451,.113)
      b.box(tea,q*1.184,.987,.501,.093,1.974,.097)
      b.beam(honey,q*1.184,2.392,-.441,q*1.184,1.989,.536,.07)
    }
    table(m,2.532,1.021,.641)
    for(let i=0;i<13;i++){
      const x=(i-6)*.211,t=i%2?flax:c
      b.box(t,x,2.167,.122,.216,.055,1.592,0,.377)
      b.box(t,x,1.804,.851,.216,.191,.043)
      b.puff(t,x,1.707,.849,.104,.088,.028)
      b.box(t,x,.457,.531,.213,.386,.048)
    }
    if(wares==='fruit'){
      for(let j=0;j<4;j++){
        const x=-.858+j*.574
        for(const q of both){
          b.box(honey,x+q*.275,.727,0,.028,.201,.838)
          b.box(tea,x,.73,q*.404,.57,.197,.043)
        }
        for(let k=0;k<20;k++)facet(b,m.tone([0xb43f23,0xbd8f2d,0x87a23f,0x754473][j]),x+(k%4-1.5)*.126,.844+r()*.053,(floor(k/4)-2)*.153,.088)
      }
    }else if(wares==='pots')for(let i=0;i<7;i++)jar(m,(i-3)*.326,.654,(i%2)*.35-.133,.781+r()*.774,m.pick(gems))
    else for(let i=0;i<7;i++){
      const x=(i-3)*.303
      b.pole(m.pick(gems),x,.779,0,.144,.856,.144,0,PI/2)
      b.pole(flax,x,.779,.191,.15,.063,.15,0,PI/2)
    }
  })
}
function market(m){
  const {world:w}=m
  roomShell(m,{open:true,stone:true,height:3.19,roof:false})
  stall(m,-2.061,-1.892,.181,0xac3830,'fruit')
  stall(m,1.626,-1.986,-.12,teal,'pots')
  stall(m,-3.041,.829,PI*.486,0xb5832c,'cloth')
  garland(m,-3.664,-1.773,3.203,7.431,wine,.565)
  for(const q of both)lantern(m,1.481*q,2.762,-2.223,1.102)
  for(let i=0;i<4;i++)grain(m,3.266-(i%2)*.576,-.946+floor(i/2)*.672,.929)
  m.at(2.071,0,1.503,-.267,()=>{
    table(m,2.191,1.008,.582)
    for(let i=0;i<5;i++)flowers(m,(i-2)*.414,.593,(i%2)*.379-.168,.961+m.r()*.573)
    basket(m,-.952,0,.919)
    barrel(m,1.324,.089,.911)
  })
  for(let j=0;j<4;j++)sheaf(m,-1.861+j*.396,2.529,1.137)
  w.stop(-1.972,-.782,'work',PI);w.stop(1.666,-.897,'work',PI);w.stop(-1.907,.268,'shelf',-1.52)
  w.stop(-1.806,1.187,'guest',-1.867);w.stop(.89,-.092,'guest',-1.24)
  w.stop(1.729,.451,'table',.263);w.stop(2.372,.531,'table',-.321)
}
export const trades={inn,mill,smithy:forge,farm,market}
