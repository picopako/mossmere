import {PI,TAU,tint,shaft,hoop,tip,disk,facet,brass,ink,bronze,gold,pale,warm,cyan,sin,cos,max,min,abs,floor,sqrt,walnut,oak,tea,ebony,honey,flax,ivory,iron,clay,teal,sky,leaf,red,wine,gems,ring,sphere,cup,jar,bottle,flowers,candle,food,book,shelf,table,chair,barrel,basket,tapestry} from './insideKit.js'

// A stock display is a single variable-length draw. Handed-over goods leave
// the bench the instant the underlying lot is exhausted or spoils.
function rack(m,x,y,z,a,what,n,draw){
  const world=m.world,cuts=[0]
  const model=m.mobile(x,y,z,(b,g)=>{
    for(let i=0;i<n;i++){
      draw(b,i)
      cuts.push(b.i.length)
    }
  },o=>{
    const count=typeof what==='function'?what(world.town):world.town.workshops?.stock[what]??0
    o.visible=count>0
    o.children[0].geometry.setDrawRange(0,cuts[min(n,max(0,floor(count)))])
  })
  model.name='store:'+(typeof what==='string'?what:'household')
  model.rotation.y=a
}
function treasure(m){
  const relics=['gate','archive','garden','orrery','font','vault','heart']
  for(let j=0;j<7;j++){
    const sign=relics[j],x=2.82*(j<4?-1:1)+(j<4?j-1.5:j-5)*.364
    // Each artifact sits above one of the treasury bookcases.
    const z=-2.053+(j<4?-.162:.162)*(x-(j<4?-2.82:2.82))
    disk(m.b,ink,x,1.325,z,.155,.052)
    disk(m.b,brass,x,1.356,z,.134,.028)
    const relic=m.mobile(x,1.386,z,(b,g)=>{
      if(sign==='font'){
        disk(b,brass,0,.091,0,.032,.196)
        cup(b,gold,0,.172,0,.127,.112)
        sphere(g,cyan,0,.348,0,.052)
      }else if(sign==='gate'){
        disk(b,bronze,0,.049,0,.092,.076)
        disk(g,warm,0,.193,0,.083,.243)
        tip(b,gold,0,.349,0,.136,.154)
        for(let i=0;i<5;i++)b.pole(brass,sin(i*TAU/5)*.083,.198,cos(i*TAU/5)*.083,.009,.238,.009)
      }else if(sign==='archive'){
        b.box(0x613e6d,0,.176,0,.263,.316,.137)
        b.box(flax,0,.339,0,.221,.026,.109)
        b.box(gold,0,.187,.078,.127,.127,.025,0,0,.785)
      }else if(sign==='garden'){
        b.pole(tea,0,.156,0,.037,.321,.038)
        for(let i=0;i<6;i++)b.rock(i%2?leaf:teal,sin(i)*.079,.241+i*.023,cos(i)*.079,.057,.085,.052,0,0,sin(i))
      }else if(sign==='orrery'){
        for(let i=0;i<4;i++)g.box(0xffdc88,0,.203,0,.047,.344,.046,0,0,i*PI/4)
        sphere(g,cyan,0,.204,.011,.062)
      }else if(sign==='vault'){
        sphere(b,bronze,0,.211,0,.06,.139,.067)
        for(const q of [-1,1])b.rock(gold,q*.071,.23,0,.062,.124,.041,0,0,-q*.402)
      }else{
        cup(b,clay,0,0,0,.145,.144)
        tip(g,warm,0,.256,0,.089,.243)
        tip(g,gold,.043,.194,.054,.051,.19)
      }
    },o=>{o.visible=m.world.town.depths?.relics.some(r=>r.chamberId===sign)??false})
    relic.name='relic:'+sign
  }
}
export function stores(m){
  const {world:w,b}=m
  switch(w.id){
    case 'castle':treasure(m);break
    case 'wizard':
      rack(m,2.626,.679,-.394,-.149,'elixir',6,(b,i)=>bottle({b,r:m.r},-.562+i*.214,0,0,1.126,0x399e99))
      break
    case 'mill':
      rack(m,-2.062,.607,1.704,.168,'bread',6,(b,i)=>{
        const x=(i%3-1)*.359,z=floor(i/3)*.304-.137
        sphere(b,i%2?0xd98e36:0xb56929,x,.085,z,.169,.091,.134)
        for(let j=-1;j<2;j++)b.box(flax,x+j*.064,.168-abs(j)*.009,z,.012,.009,.102,.196)
      })
      rack(m,2.108,.329,1.564,0,'flour',4,(b,i)=>{
        const x=(i%2-.5)*.776,z=floor(i/2)*.721
        b.rock(flax,x,.007,z,.301,.145,.294)
        b.puff(ivory,x,.078,z,.237,.145,.221)
      })
      break
    case 'smithy':
      rack(m,-2.588,.713,-2.169,0,'tools',5,(b,i)=>{
        const x=(i-2)*.283
        b.box(oak,x,.057,0,.055,.061,.461)
        b.box(iron,x,.099,-.166,.238,.113,.108)
        b.box(brass,x,.067,.133,.063,.069,.052)
      })
      break
    case 'farm':
      rack(m,-2.208,1.664,-1.733,0,'barley',6,(b,i)=>{
        const x=(i-2.5)*.364
        b.rock(0xc49857,x,.189,0,.186,.216,.165)
        disk(b,walnut,x,.32,0,.115,.022)
        cup(b,flax,x,.328,0,.128,.089)
      })
      rack(m,-1.105,.014,2.544,.023,'flax',6,(b,i)=>{
        // Tied flowers drying near the threshold.
        const x=(i%3-1)*.176,z=floor(i/3)*.179
        b.pole(leaf,x,.166,z,.042,.362,.043)
        ring(b,flax,x,.166,z,.065,0,PI/2)
        for(let k=0;k<4;k++)b.puff(0x7fb1cb,x+sin(k)*.048,.365+k*.018,z+cos(k)*.051,.053,.051,.052)
      })
      break
    case 'chapel':
      rack(m,-2.782,.392,-2.125,.113,'herbs',6,(b,i)=>{
        const x=(i-2.5)*.139
        b.beam(0x426f49,x,0,0,x,.313,.018,.014)
        for(let k=0;k<4;k++)b.rock(k%2?0x92b46c:0x59734e,x+sin(k)*.045,.087+k*.058,0,.041,.089,.026,0,0,sin(k))
      })
      break
    case 'market':
      rack(m,-3.04,.847,.83,PI*.486,'cloth',6,(b,i)=>{
        const x=(i%3-1)*.497,y=.07+floor(i/3)*.133
        b.box(gems[i],x,y,0,.449,.13,.61)
        b.box(gold,x,y,-.172,.445,.142,.051)
      })
      rack(m,1.642,.679,-2.215,-.12,'yarn',6,(b,i)=>{
        const x=(i-2.5)*.314
        b.rock(i%2?flax:ivory,x,.119,0,.14,.112,.109)
        ring(b,tea,x,.119,0,.114,PI/2)
      })
      break
    case 'inn':break
    default:{
      rack(m,-1.088,.044,-1.617,0,t=>t.indoors?.rooms[w.id]?.hearth,2,(b,i)=>b.pole(tea,-.09+.181*i,.086,0,.09,.461,.091,0,PI*.5))
      b.box(oak,2.051,1.026,-2.586,.99,.065,.372)
      rack(m,2.033,1.055,-2.496,0,t=>t.indoors?.rooms[w.id]?.pantry,2,(b,i)=>{
        const x=(i-.5)*.362
        b.puff(0xbc7830,x,.122,0,.165,.091,.127)
        for(const j of [-1,0,1])b.box(0xeac17d,x+.074*j,.209-.007*abs(j),0,.011,.011,.085,.167)
      })
      // Family linen ordered from the market hangs over a carved quilt rail.
      rack(m,-2.66,.244,-.346,0,t=>Number(t.workshops?.warm?.[w.id]>t.time),1,(b)=>{
        b.box(w.trim,0,.149,0,.811,.291,.106)
        b.box(flax,0,.054,.059,.812,.042,.022)
        for(let j=-2;j<3;j++)b.box(gold,.136*j,.157,.064,.064,.064,.015,0,0,PI/4)
      })
    }
  }
}
