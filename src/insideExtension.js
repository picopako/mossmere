// A second bay grows outside the old right-hand sill. All coordinates below
// are local to the bay except for moving parts, which Mason attaches to root.
import {rng} from './geometry.js'
import {PI,TAU,shaft,hoop,tip,disk,facet,brass,ink,bronze,gold,warm,cyan,sin,cos,min,abs,walnut,oak,tea,ebony,honey,flax,ivory,iron,clay,teal,leaf,red,wine,gems,sphere,jar,flowers,candle,food,book,table,chair,tapestry} from './insideKit.js'
const sides=[-1,1],center=5.004

function gallery(m,grand){
  const {b,g,world:w}=m
  const home=!!w.era.family,stone=['wizard','chapel','castle','smithy'].includes(w.id)
  const end=grand?2.317:.014,depth=3.162+end,mid=end-depth*.5
  const h=home?2.634:grand?3.632:3.197
  const frame=stone?0x988574:tea,edge=stone?0xcdb697:oak
  // Continue the base mouldings and planks around the new footprint.
  for(const [y,d,t,c] of [[-.68,.19,.129,ebony],[-.607,.142,.044,brass],[-.519,.11,.132,tea],[-.434,.141,.033,gold],[-.25,.09,.329,walnut],[-.071,.08,.054,honey]]){
    b.box(c,0,y,mid,1.815+d,t,depth+d)
  }
  for(const z of [end-.23,-2.819]){
    disk(b,ebony,.676,-.815,z,.157,.211)
    b.box(bronze,.872,-.241,z,.22,.318,.244)
    b.box(gold,.877,-.247,z,.237,.079,.262)
  }
  for(let i=0;i<9;i++){
    b.box(m.tone(stone?0x998274:oak),(i-4)*.203,-.023,mid,.199,.063,depth)
    b.box(i%2?gold:brass,(i-4)*.186,-.261,end+.056,.092,.092,.027,0,0,.785)
  }
  b.box(frame,0,h/2,-2.974,1.939,h,.246)
  for(let i=0;i<15;i++)b.box(m.tone(w.trim),.122*(i-7),h/2,-2.833,.118,h,.048)
  for(const q of sides){
    const x=q*.867
    b.box(frame,x,h/2,-2.764,.164,h,.228)
    for(const y of [.261,h-.147])b.box(edge,x,y,-2.762,.222,.203,.284)
    b.box(ink,x,-.003,mid,.064,.059,depth)
    b.box(gold,x,.034,mid,.021,.016,depth)
  }
  b.box(edge,0,h,-2.782,1.987,.183,.314)
  b.box(brass,0,h,-2.608,1.996,.034,.044)
  for(let i=-9;i<=9;i++){
    const y=(10-abs(i))*.086
    b.box(frame,.096*i,h+y/2,-2.861,.096,y,.127)
  }
  for(const q of sides){
    for(let j=0;j<12;j++){
      const x=(j+.5)*.091
      b.box(m.tone(stone?ink:w.trim),q*x,h+.983-.854*x,-2.593,.132,.106,.942,0,0,-q*.711)
      b.box(brass,q*x,h+.983-.854*x,-2.106,.132,.083,.033,0,0,-q*.711)
    }
    b.beam(edge,q*.904,h,-2.306,0,h+.823,-2.306,.096)
  }
  b.box(edge,0,h+.841,-2.591,.123,.251,1.013)
  tip(b,gold,0,h+1.197,-2.304,.102,.446)
  if(grand&&home){
    // A freestanding corner column. The side glass stops at
    // the sill, preserving a view into the garden from a low camera angle.
    const ez=end-.171
    b.box(frame,.889,.654,ez,.134,1.282,.136)
    b.box(brass,.889,1.197,ez,.166,.039,.166)
    sphere(b,gold,.889,1.342,ez,.074)
    for(let i=0;i<13;i++){
      const z=ez-.189-i*.375
      b.box(tea,.894,.369,z,.066,.731,.041)
      g.box(0x477269,.89,.349,z-.184,.024,.645,.326)
      b.box(brass,.89,.736,z,.091,.066,.382)
      if(i%3===0)b.box(tea,.89,.538,z,.041,1.076,.048)
    }
  }
}

function organ(m){
  const {b}=m
  b.box(ebony,0,.451,-2.263,1.557,.896,.719)
  for(const q of sides){
    b.box(tea,q*.696,1.614,-2.404,.173,3.212,.438)
    b.box(brass,q*.696,3.131,-2.404,.222,.211,.494)
    tip(b,gold,q*.696,3.396,-2.404,.138,.356)
    b.box(oak,0,.931,-2.155,1.519,.099,.965)
    b.box(brass,0,.907,-1.652,1.545,.063,.029)
  }
  for(let i=-5;i<=5;i++){
    const x=i*.109,h=1.354+abs(i)*.173
    disk(b,i%2?brass:0xe5c480,x,.942+h/2,-2.392,.052,h)
    disk(b,ebony,x,.945+h,-2.392,.043,.015)
    disk(b,gold,x,.916+h,-2.392,.056,.062)
    b.box(ebony,x,1.279,-2.339,.067,.126,.014)
    b.box(gold,x,1.211,-2.331,.083,.031,.022)
  }
  for(let j=-12;j<=12;j++){
    b.box(ivory,j*.054,.995,-1.906,.049,.023,.367)
    if((j+12)%7!==2&&(j+12)%7!==6)b.box(ink,j*.054+.028,1.027,-1.98,.031,.057,.223)
  }
  // Open score, with gilded clips on the reed stop rail.
  for(const q of sides){
    b.box(flax,q*.159,1.143,-2.083,.311,.304,.039,0,-.169)
    for(let j=-2;j<=2;j++)b.box(tea,q*.159,1.149+.044*j,-2.063-.008*j,.259,.011,.012)
  }
  for(const q of sides){
    b.box(walnut,.334*q,.231,-1.277,.103,.442,.356)
    candle(m,.606*q,.981,-2.056,.619,true)
  }
  b.box(wine,0,.484,-1.277,.916,.133,.401)
}
function chandelier(m){
  const {b,g}=m,x=2.651,y=2.498,z=-.214
  b.box(tea,x,3.895,-1.438,.168,.163,2.818)
  b.beam(oak,x,3.071,-2.68,x,3.865,-1.611,.134)
  for(let j=0;j<7;j++)hoop(b,brass,x,3.824-.088*j,z,.067,.015,10,j%2)
  for(const [h,r] of [[y,.651],[y+.391,.386]]){
    hoop(b,brass,x,h,z,r,.039,38,true)
    hoop(b,gold,x,h+.068,z,r,.018,38,true)
    for(let i=0;i<10;i++){
      const a=TAU*i/10,X=x+sin(a)*r,Z=z+cos(a)*r
      if(i%2===0)shaft(b,bronze,[X,h,Z],[x,y+.862,z],.016)
      disk(b,brass,X,h+.095,Z,.087,.057)
      disk(b,ivory,X,h+.215,Z,.046,.199)
      tip(g,0xffce82,X,h+.373,Z,.048,.178)
      facet(b,gold,X,h-.088,Z,.044,.118,.044)
    }
  }
  disk(b,brass,x,y+.421,z,.063,1.167)
  sphere(b,gold,x,y-.153,z,.115)
  m.light(x,y+.22,z,warm,3.471,2.834,1.153)
}
function feast(m){
  const {b}=m
  m.at(0,0,.843,PI/2,()=>{
    table(m,2.407,.894,.625)
    b.box(wine,0,.633,0,2.422,.021,.393)
    for(const q of sides){
      b.box(gold,0,.651,.167*q,2.414,.022,.022)
      for(const x of [-.779,0,.779]){
        chair(m,x,.66*q,q<0?0:PI,walnut)
        disk(b,ivory,x,.651,.303*q,.123,.03)
        disk(b,gold,x+.169,.723,.31*q,.058,.139)
      }
    }
    for(const q of sides)food(m,q*.648,.656,0,.981,q===1)
    candle(m,0,.663,0,.888,true)
  })
}
function cutting(m,x,y,z,s){
  const {b,r}=m,type=m.world.era.trees[0]?.species
  jar(m,x,y,z,s,teal)
  const fruit=type==='apple'?0xd53e26:type==='pear'?0xf0b53f:0x944678
  for(let i=0;i<8;i++){
    const dx=sin(i*2.372)*s*.196,dz=cos(i*2.372)*s*.171,h=s*(.521+i*.066)
    b.beam(tea,x,y+s*.307,z,x+dx,y+h,z+dz,s*.022)
    for(let j=0;j<6;j++){
      const a=j*1.047
      b.rock(m.pick([0x71953a,leaf,0x417142]),x+dx+cos(a)*s*.081,y+h+.062*s*r(),z+dz+sin(a)*s*.081,.065*s,.099*s,.057*s,a,.65)
    }
    if(type)facet(b,fruit,x+dx,y+h-.057*s,z+dz+.077*s,.052*s,.061*s,.051*s)
  }
}
// Skin and hair follow the first two paint choices on the resident's actual
// miniature. Children sit lower in the frame and older residents go grey.
export function portrait(m,x,y,z,width){
  const {b,world:w}=m,people=w.era.family
  const rows=Math.max(1,Math.ceil(people.length/6)),cols=Math.ceil(people.length/rows),h=width*.633
  b.box(tea,x,y,z,width+.095,h+.095,.097)
  b.box(gold,x,y,z+.046,width+.039,h+.041,.042)
  b.box(ink,x,y,z+.072,width,h,.024)
  const dy=h/rows
  for(const [i,p] of people.entries()){
    const r=rng(w.town.seed+'/'+p.id+'/'+p.name)
    if(!p.sex)r()
    const pick=a=>a[Math.floor(r()*a.length)]
    const skin=pick([0xf9c18e,0xf1aa76,0xc78055,0xf5bc8e,0xffc9a0,0x985237,0xc88660,0x8a503a,0xe4a677])
    const hair=p.age>=60?pick([0xcabeb5,0xe5ddd4,0xbdaea0,0x989199]):pick([0x4c2c24,0x271c27,0x8b442b,0xd16a35,0xe4a64b,0x6a3526,0x462637,0x3b2937,0xb1532d])
    const row=Math.floor(i/cols),n=min(cols,people.length-row*cols),unit=min(width/n,dy*.682),a=unit*(p.age<15?.71:1)
    const X=x+(i%cols-(n-1)/2)*unit,Y=y+h/2-dy*(row+.89)+a*.733,Z=z+.117+row*.008
    b.puff(gems[p.id%gems.length],X,Y-.331*a,Z,.486*a,.416*a,.032)
    b.puff(skin,X,Y+.12*a,Z+.009,.274*a,.316*a,.033)
    b.puff(hair,X,Y+.334*a,Z+.021,.319*a,.171*a,.032)
    for(const q of sides){
      b.rock(ink,X+.112*q*a,Y+.122*a,Z+.043,.023*a,.034*a,.011)
      if(p.sex==='f')facet(b,hair,X+.287*q*a,Y+.131*a,Z+.038,.07*a,.221*a,.018)
    }
    b.box(gold,X,Y-.31*a,Z+.041,.106*a,.106*a,.018,0,0,.785)
  }
}
function parlour(m){
  const {b,world:w}=m
  portrait(m,0,1.879,-2.764,1.397)
  m.at(0,0,-2.229,0,()=>{
    table(m,1.564,.773,.706)
    if(w.era.trees.length)cutting(m,-.573,.715,.046,.939)
    else flowers(m,-.552,.714,-.097,1.043)
    for(let i=0;i<w.era.jars;i++)jar(m,-.23+.286*(i%3),.712,.176*(i>=3?1:-1),.776,i%2?clay:wine)
    candle(m,.595,.721,.048,.921,true)
  })
  chair(m,-.349,-1.007,.35,walnut,true)
  m.at(.382,0,-1.049,.31,()=>{
    table(m,.604,.557,.417)
    book(m,0,.419,.066)
    book(m,.062,.502,-.053,.317,.218,.069,teal)
  })
}
function garden(m){
  const {b}=m
  // An espalier against the garden rail and a bed of flowering herbs.
  for(let j=0;j<3;j++)b.box(oak,.712,1.272,.879*j,.049,2.433,.045)
  for(let j=0;j<7;j++)b.box(tea,.707,.709+.237*j,.883,.053,.048,2.141)
  b.box(tea,.477,.211,.825,.604,.411,2.148)
  for(let i=0;i<16;i++)b.box(m.tone(oak),.174,.221,-.164+i*.134,.067,.403,.127)
  for(const y of [.104,.401])b.box(honey,.155,y,.849,.079,.051,2.182)
  cutting(m,.461,.414,.724,1.838)
  for(const z of [.074,1.597])flowers(m,.39,.434,z,1.296)
  for(let j=0;j<4;j++)flowers(m,-.519,0,.05+j*.529,.741+m.r()*.364,j%2?0xe8ae4b:0xda7977)
}

export function extension(m){
  const {id,era}=m.world,grand=era.stage>=3
  m.at(center,0,0,0,()=>{
    gallery(m,grand)
    if(id==='inn'){
      organ(m)
      if(grand)feast(m)
    }else if(era.family){
      parlour(m)
      if(grand)garden(m)
    }else{
      const construct={farm:hayloft,mill:oven,smithy:armoury,market:loom,wizard:crystal,castle:standards,chapel:bell}[id]
      construct(m,grand)
    }
  })
  if(grand&&id==='inn')chandelier(m)
  if(id==='wizard'){
    m.mobile(center,1.93,-1.678,(b,g)=>{
      for(let i=0;i<3;i++)hoop(b,brass,0,0,0,.64+i*.036,.021,34,i===1)
      facet(g,cyan,0,0,0,.271,.627,.271)
      for(let j=0;j<6;j++)facet(b,teal,.196*sin(j*PI/3),0,.196*cos(j*PI/3),.071,.539,.071)
    },(o,t)=>{o.rotation.y=t*.836;o.rotation.z=.273;o.position.y=1.976+.106*sin(t*1.981)})
  }
}

function hayloft(m,grand){
  const {b}=m
  for(const x of [-.703,.71])b.box(walnut,x,.674,-1.749,.136,1.347,.142)
  for(const y of [0,1.355]){
    b.box(tea,0,y,-2.048,1.655,.163,1.321)
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.379
      for(let j=0;j<18;j++){
        const dx=m.r()-.5,z=-1.832+m.r()*.216
        const col=m.pick([0xffdb71,0xcb8f39,0xeab943])
        b.beam(col,x+.284*dx,y+.065,z,x+.37*dx,y+.991,z,.024)
        facet(b,col,x+.37*dx,y+.964+.164*m.r(),z,.046,.164,.05)
      }
      for(let j=0;j<3;j++)hoop(b,tea,x,y+.429+j*.026,-1.73,.167,.017,11,true)
    }
  }
  if(grand){
    m.at(0,0,.879,PI/2,()=>table(m,2.181,1.349,.581))
    for(const q of sides)for(let i=0;i<3;i++){
      const x=q*.312,z=.19+i*.677
      b.box(tea,x,.629,z,.564,.097,.609)
      for(let j=0;j<24;j++)facet(b,m.pick([honey,flax,leaf]),x+.389*(m.r()-.5),.693+m.r()*.051,z+.394*(m.r()-.5),.041)
      if(q>0)flowers(m,x,.682,z,.991,0xedd772)
    }
  }
}
function oven(m,grand){
  const {b,g}=m
  b.box(walnut,0,.391,-1.892,1.624,.777,1.45)
  b.box(0x86786f,0,.799,-1.815,1.69,.167,1.536)
  disk(b,tea,0,2.449,-2.059,.288,1.713)
  sphere(b,clay,0,.854,-2.037,.828,1.043,.816)
  sphere(b,ebony,0,.822,-1.349,.609,.689,.192)
  for(let i=-8;i<=8;i++){
    const a=i*PI/16
    b.box(m.tone(clay),.658*sin(a),.857+.661*cos(a),-1.277,.127,.236,.319,0,0,-a)
  }
  for(let i=-4;i<=4;i++){
    tip(g,i%2?0xff9225:0xffbc50,i*.094,1.016,-1.13,.083,.219+.182*m.r())
    facet(g,0xff6e00,i*.104,.908,-1.106,.141,.059,.102)
  }
  m.light(0,1.097,-1.087,0xff8f41,2.674,4.159,1.388)
  if(grand)for(const q of sides){
    const z=.629+q*.675
    m.at(0,0,z,0,()=>{
      table(m,1.583,.961,.706)
      if(q<0)for(let i=0;i<3;i++)food(m,(i-1)*.481,.715,.114,1.093)
      else{
        b.pole(oak,0,.796,0,.096,.989,.096,0,0,PI/2)
        b.pole(tea,0,.796,0,.041,1.273,.041,0,0,PI/2)
        for(let j=0;j<3;j++)sphere(b,flax,(j-1)*.325,.773,.26,.142,.068,.118)
      }
    })
  }
}
function armoury(m,grand){
  const {b}=m
  for(const x of [-.705,.705])b.box(tea,x,.887,-1.893,.147,1.779,.174)
  for(const y of [.128,1.235])b.box(oak,0,y,-1.905,1.631,.176,.288)
  for(let j=-2;j<=2;j++){
    const x=j*.297,z=-1.701,h=1.824-.083*abs(j)
    b.box(0x94a2b0,x,h/2,z,.124,h,.033)
    b.box(0xe5e5df,x-.048,h/2,z+.022,.02,h,.011)
    b.box(ink,x,h/2,z+.022,.014,h,.01)
    b.box(brass,x,h,z,.261,.066,.078)
    b.box(tea,x,h+.158,z,.063,.293,.061)
    facet(b,gold,x,h+.335,z,.066)
  }
  if(grand){
    disk(b,ink,0,.091,.617,.659,.184)
    for(const q of sides){
      const metal=0x79899d
      b.rock(iron,q*.174,.261,.687,.16,.132,.241)
      b.cyl(metal,q*.163,.646,.616,.129,.886,.131)
      b.rock(metal,q*.164,.684,.721,.129,.137,.104)
      b.rock(metal,q*.352,1.522,.616,.234,.162,.21)
      b.beam(iron,q*.43,1.414,.621,q*.512,1.052,.832,.169)
      sphere(b,metal,q*.512,1.038,.832,.123)
      b.box(gold,0,1.298,.843,.034,.424,.022,0,0,q*.659)
    }
    sphere(b,0x9ba6b2,0,1.291,.612,.379,.421,.244)
    disk(b,bronze,0,1.084,.612,.347,.093)
    sphere(b,0x9ba6b2,0,1.891,.612,.239,.301,.249)
    disk(b,ink,0,1.936,.621,.244,.053)
    b.box(gold,0,1.909,.871,.03,.271,.029)
    sphere(b,wine,0,2.236,.465,.074,.172,.283)
  }
}
function loom(m,grand){
  const {b}=m
  for(const q of sides){
    b.box(walnut,q*.699,1.182,-1.729,.132,2.362,.121)
    b.box(tea,q*.699,.053,-1.439,.164,.104,1.394)
    b.beam(oak,q*.699,.842,-1.728,q*.699,.088,-.79,.079)
  }
  for(const y of [.411,1.092,2.247])b.cyl(honey,0,y,-1.721,.101,1.663,.101,0,0,PI/2)
  for(let j=-17;j<=17;j++){
    const x=j*.034,c=gems[Math.floor((17+j)/5)]
    shaft(b,flax,[x,1.091,-1.685],[x,2.249,-1.685],.009)
    b.box(c,x,.726,-1.619,.034,.741,.045)
    b.box(c,x,.383,-1.229,.034,.043,.811)
    for(let i=0;i<3;i++)b.box(gold,x,.418+.124*i+.121*cos(j*.552),-1.592,.038,.052,.017)
  }
  if(grand){
    m.at(0,0,.749,PI/2,()=>table(m,2.239,1.367,.617))
    for(let i=0;i<6;i++)for(let j=0;j<3+i%3;j++){
      const x=(i%2-.5)*.59,z=.089+.662*Math.floor(i/2)
      b.box(gems[(i+j)%7],x,.693+.139*j,z,.557,.131,.581)
      b.box(flax,x,.693+.139*j,z+.186,.567,.144,.066)
    }
  }
}
function crystal(m,grand){
  const {b,g}=m
  for(let i=0;i<6;i++)disk(b,i%2?brass:ink,0,.098+i*.172,-1.678,.714-.042*i,.164)
  for(let i=0;i<9;i++){
    const a=TAU*i/9
    tip(g,cyan,.504*sin(a),1.121,-1.678+.504*cos(a),.072,.372)
  }
  m.light(0,1.683,-1.678,cyan,2.972,3.872,1.694)
  if(grand){
    m.at(0,0,.863,PI/2,()=>table(m,2.375,1.143,.61))
    for(let j=0;j<3;j++){
      for(let i=0;i<4+j;i++)book(m,-.246,.619+i*.082,.152+j*.647,.471,.41,.082)
      candle(m,.389,.616,.047+j*.723,.984,j===1)
    }
    book(m,.176,.637,1.714,.348,.533,.085)
  }
}
function standards(m,grand){
  const {b}=m
  tapestry(m,0,1.65,-2.499,.974,2.03,wine)
  for(const q of sides){
    for(let i=0;i<3;i++){
      b.pole(tea,.667*q,1.211,-1.996+i*.349,.035,2.446,.034)
      tip(b,0xc2ccd1,.667*q,2.674,-1.996+i*.349,.087,.427)
    }
    b.box(tea,.667*q,.114,-1.634,.219,.23,1.123)
    b.box(brass,.667*q,1.291,-1.634,.112,.067,1.154)
  }
  if(grand){
    b.box(walnut,0,.372,.75,1.332,.739,1.314)
    for(const q of sides){
      b.box(brass,q*.481,.381,.752,.089,.742,1.336)
      b.box(brass,0,.367,.751+q*.629,1.373,.623,.079)
      b.box(tea,0,.367,.751+q*.629,1.241,.558,.096)
    }
    for(let i=0;i<51;i++)disk(b,m.tone(gold),1.137*(m.r()-.5),.746+.057*m.r(),.739+1.125*(m.r()-.5),.083,.059)
    disk(b,brass,0,.926,.719,.384,.212)
    sphere(b,wine,0,1.064,.719,.337,.306,.337)
    for(let j=0;j<8;j++){
      const x=.352*sin(j*PI/4),z=.72+.352*cos(j*PI/4)
      tip(b,gold,x,1.173,z,.083,.477)
      facet(b,j%2?teal:red,x,1.413,z,.063)
    }
  }
}
function bell(m,grand){
  const {b}=m
  for(const q of sides)b.box(tea,q*.731,1.455,-1.728,.169,2.913,.211)
  b.box(oak,0,2.868,-1.728,1.729,.207,.279)
  b.box(iron,0,2.671,-1.728,.207,.396,.207)
  for(const [i,r] of [.661,.695,.588,.511,.47,.441,.427,.419,.395,.362,.297,.193].entries()){
    disk(b,i===1||i===3||i===8?gold:brass,0,1.267+i*.111,-1.728,r,.115)
  }
  sphere(b,bronze,0,1.099,-1.728,.169)
  if(grand){
    for(let i=0;i<3;i++){
      const z=-.06+.589*i,y=.783-.199*i
      b.box(0xad9487,0,y*.5,z,1.534,y,.603)
      for(let j=-3;j<=3;j++){
        const x=j*.199,h=.103+m.r()*.263
        disk(b,ivory,x,y+h*.5,z,.06,h)
        tip(m.g,warm,x,y+h+.071,z,.039,.156)
      }
    }
    m.light(0,1.071,.633,warm,2.711,2.889,1.272)
    for(const q of sides)flowers(m,.489*q,0,1.791,1.282)
  }
}
