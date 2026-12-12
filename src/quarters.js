import {guildClock} from './guildLife.js'
import * as T from 'three'
import {Batch, PI, rng, TAU, tint} from './geometry.js'
import {Mason, disk, facet, hoop, shaft, tip} from './underStone.js'

const {cos,sin,hypot,max,min,ceil,abs}=Math
const ink=0x312f30, timber=0x603a2a, beam=0x46291d, oak=0xad7545, stone=0x94897a, ash=0xcbbaa1
const brass=0xd5a04c, gold=0xffd980, verdigris=0x387774, tile=0x913e2c, slate=0x384656
const survey=new WeakMap()
const glades=[[-26,-4],[26,-3],[29,2],[-29,1],[12,-21],[-6,-20]]
const districts=[
  {
    id:'ridge', road:'north', name:['Kestrel','Starling','Shrike','Wren','Merlin'], suffix:' Heights',
    trade:'Astronomy and bookbinding', landmark:'the observatory',
    roofs:[0x2c6261,0x446b69,0x2d4555,0x51636a,0x394554], plaster:[0xe1cfab,0xcbb898,0xe4d5be],
    // Starting with the surveyors' lodge, build along the cliff and then the upper close.
    sites:[[6.13,-14.7],[3.17,-14.8],[.19,-14.75],[-2.56,-14.74],[-5.26,-14.74],[6.38,-17.98],[3.6,-18.05],[.83,-18.12],[-1.96,-18.08]],
    dates:[3,12,22,36,56,80,108,146,202], lane:-13.16, back:-16.37
  },{
    id:'west',road:'west',name:['Saffron','Woad','Madder','Indigo','Scarlet'],suffix:' Row',
    trade:'Dyeing and weaving',landmark:'the guild belfry',
    roofs:[0x923d29,0xa85032,0x844231,0x622f23],plaster:[0xd59c66,0xce8053,0xe3c192,0xceb596],
    sites:[[-24.07,7.75],[-27.05,7.51],[-29.84,7.56],[-29.86,4.33],[-21.32,7.81],[-32.56,7.43],[-32.65,4.24]],
    dates:[9,25,41,69,97,138,197],lane:5.84
  },{
    id:'east',road:'east',name:['Crown','Amber','Silver','Penny','Laurel'],suffix:' Exchange',
    trade:'Caravans and customs',landmark:'the counting house',
    roofs:[0x3e4e60,0x516378,0x434859,0x7b3c2f],plaster:[0xbdaba0,0xd7bd8f,0xb4ae94,0xce9c6a],
    sites:[[23.95,-.72],[23.8,-6.54],[26.92,-6.46],[23.8,-9.73],[27.09,-9.4],[23.82,-12.55],[26.93,-12.36]],
    dates:[16,32,48,64,86,125,184],lane:25.39
  }
]
function closestRoad(route,x,z){
  const distance=([u,v])=>(u-x)**2+(v-z)**2
  return route.reduce((a,b)=>distance(a)<distance(b)?a:b)
}
function site(map,q,lots,i,random){
  const [X,Z]=q.sites[i], landmark=i===1, radius=landmark?1.4:1.19
  const east=q.id==='east', west=q.id==='west', lane=q.back&&i>=5?q.back:q.lane
  const a=(east?X<lane?PI/2:-PI/2:Z<lane?0:PI)+(random()-.5)*.13
  const phase=random()*TAU
  // Keep the street frontage even when a seeded cottage or bend in the caravan road moves.
  for(let j=0;j<60;j++){
    const x=X+cos(phase+j*2.4)*(east?.09+.007*j:.11+.021*j)
    const z=Z+sin(phase+j*2.4)*(east?.1+.021*j:.08+.007*j)
    const setback=abs(lane-(east?x:z))
    if(setback<radius+.19||map.distance(x,z)<radius+.4||map.track(x,z)<radius+.82)continue
    if(Object.values(map.slots).some(([u,v])=>hypot(x-u,z-v)<radius+2.13))continue
    if(lots.some(l=>hypot(x-l.x,z-l.z)<radius+l.radius+.15))continue
    if(glades.some(([u,v])=>hypot(x-u,z-v)<3.24))continue
    const w=landmark?2.15:1.59+random()*.37,d=landmark?1.88:1.41+random()*.32
    let y=-Infinity,base=Infinity
    for(const u of [-.55,0,.55])for(const v of [-.59,0,.59]){
      const h=map.height(x+u*w*cos(a)+v*d*sin(a),z-u*w*sin(a)+v*d*cos(a))
      y=max(y,h);base=min(base,h)
    }
    const door=east?[lane,z]:[x,lane]
    const access=west?[-24.7,lane]:east?[lane,.71]:[8.21,lane]
    // On the steepest cuts, enter beneath the terrace instead of using a vertical flight.
    const cellar=y-map.height(...door)>.86&&y-map.height(x+sin(a)*(d/2+.18),z+cos(a)*(d/2+.18))>.71
    return {i,x,y:y+.12,z,base:base-.12,a,radius,w,d,landmark,door,access,cellar,start:q.dates[i],seed:map.seed+':'+q.id+i}
  }
}

export function districtPlan(map){
  if(survey.has(map))return survey.get(map)
  const layout=districts.map(q=>{
    const random=rng(map.seed+':quarter:'+q.id)
    const name=q.name[Math.floor(random()*q.name.length)]+q.suffix, lots=[]
    for(let i=0;i<q.sites.length;i++){
      const lot=site(map,q,lots,i,random)
      if(lot)lots.push(lot)
    }
    const streets=[]
    for(const lot of lots){
      let lane=streets.find(s=>s.access[0]===lot.access[0]&&s.access[1]===lot.access[1])
      if(!lane){
        const access=lot.access
        lane={access,entrance:closestRoad(map.routes[q.road],...access),lots:[]}
        streets.push(lane)
      }
      lane.lots.push(lot)
    }
    return {...q,name,lots,streets}
  })
  survey.set(map,layout)
  return layout
}

function walk(street,stages,visit){
  if(!stages[street.lots[0].i])return
  const [x,z]=street.access
  visit(...street.entrance,x,z)
  let left=x,right=x,top=z,bottom=z
  for(const lot of street.lots){
    if(!stages[lot.i])continue
    const [u,v]=lot.door
    left=min(left,u);right=max(right,u);top=min(top,v);bottom=max(bottom,v)
    visit(u,v,lot.x,lot.z,lot)
  }
  if(left!==right||top!==bottom)visit(left,top,right,bottom)
}
function clearings(q,stages){
  const zones=[]
  for(const lot of q.lots)if(stages[lot.i]){
    const {x,z,radius:r}=lot
    zones.push([x-r,z-r,x+r,z+r])
  }
  for(const street of q.streets)walk(street,stages,(x,z,u,v)=>{
    zones.push([min(x,u)-.39,min(z,v)-.39,max(x,u)+.39,max(z,v)+.39])
  })
  return zones
}
function inside(zones,x,z,margin){
  return zones.some(([x0,z0,x1,z1])=>x>=x0-margin&&x<=x1+margin&&z>=z0-margin&&z<=z1+margin)
}
export function reservedDistrict(map,x,z,margin=0){
  return districtPlan(map).some(q=>inside(q.reserved??=clearings(q,q.dates),x,z,margin))
}

// Only cumulative records advance the building programme. A bad harvest won't
// erase a house. Reading an older save reconstructs the correct works in progress.
export function districtGrowth(q,town){
  const clock=guildClock(town,q.id)
  const stages=[]
  let structures=0,works=0,improvements=0
  for(const lot of q.lots){
    const age=clock-lot.start
    const finish=lot.landmark?14:8
    const stage=age<0?0:age<finish*.34?1:age<finish?2:
      age<60+lot.i*4?3:age<152+lot.i*16?4:5
    stages[lot.i]=stage
    if(stage>=3)structures++
    else if(stage)works++
    improvements+=max(0,stage-3)
  }
  const level=structures+works+improvements
  const stage=!level?'Unsettled':!structures?stages[0]===2?'Framing the first workshop':'Breaking ground':
    structures===q.lots.length?improvements===structures*2?'Chartered quarter':'Upper stories':
    structures>3?'Guild quarter':stages[1]===2?'Raising '+q.landmark:'First workshops'
  const site=q.id==='ridge'?'the high stair above the keep':q.id==='west'?'the west road':'the east road'
  const landmark=q.id==='ridge'?'A brass sphere turns above the copper dome.':q.id==='west'?'The guild bell swings above the drying cloth.':'A hoist lifts crates to the counting house loft.'
  const summary=!level?'When trade grows, the first workshops will open along '+site+'.':
    !structures?stages[0]===2?'The first timber frame stands on the terrace.':'Surveyors mark out the first terrace along '+site+'.':
    (stages[1]>=3?landmark:'The first workshops have opened along '+site+'.')+
      (works?works===1?' Another site is under construction.':' Crews are building on '+works+' sites.':improvements?' The earliest workshops now rise above the lane.':'')
  const progress=stages.reduce((sum,s)=>sum+s,0)/(q.lots.length*5)
  const district={id:q.id,name:q.name,stage,summary,trade:q.trade,structures,works,level,progress}
  return {stages,district}
}

export class Quarters{
  constructor(world){
    this.world=world
    this.entries=new Map()
    this.plans=districtPlan(world.map)
    this.active=new Map()
    for(const q of this.plans){
      const root=new T.Group()
      root.name=q.name
      root.visible=false
      root.userData={kind:'quarter',id:q.id,key:'quarter:'+q.id}
      const lot=q.lots.find(l=>l.landmark)??q.lots[0]
      root.position.set(lot.x,lot.y,lot.z)
      this.entries.set(q.id,root)
      world.scene.add(root)
    }
  }
  sync(town){
    let changed=false
    for(const q of this.plans){
      const {district,stages}=districtGrowth(q,town),key=stages.join(',')
      const root=this.entries.get(q.id), last=this.active.get(q.id)
      root.userData.district=district
      if(last?.key===key)continue
      changed=changed||root.visible||!!district.level
      for(const child of root.children){
        child.geometry.dispose()
        child.material.dispose()
      }
      root.clear()
      root.visible=!!district.level
      const state={key,zones:clearings(q,stages),motions:[]}
      this.active.set(q.id,state)
      if(root.visible){
        const anchor=q.lots.find(l=>l.landmark&&stages[l.i])??q.lots[0]
        root.position.set(anchor.x,anchor.y,anchor.z)
        build(this.world,root,q,stages,state)
      }
    }
    return changed
  }
  cleared(x,z,margin=0){
    for(const state of this.active.values())if(inside(state.zones,x,z,margin))return true
    return false
  }
  update(time,town,night=0){
    for(const state of this.active.values()){
      if(state.lit)state.lit.emissiveIntensity=.07+night*.94
      for(const move of state.motions)move(time,town)
    }
  }
}

function build(world,root,q,stages,state){
  const {map}=world
  const m=new Mason({seed:map.seed,glows:[]},root,q.id)
  const origin=root.position
  for(const street of q.streets)walk(street,stages,(x,z,u,v,lot)=>{
    if(lot){
      // Finish each short stair at the door, not under the floor.
      const k=(lot.d*.5+.13)/hypot(x-u,z-v)
      u+=(x-u)*k;v+=(z-v)*k
    }
    stair(m,map,x,z,u,v,lot&&lot.y-(lot.cellar?.86:0))
  })
  for(const lot of q.lots){
    const stage=stages[lot.i]
    if(!stage)continue
    // The style of existing workshops stays fixed as neighbouring plots fill in.
    m.r=rng(lot.seed)
    const style={roof:m.pick(q.roofs),wall:m.pick(q.plaster),cloth:m.pick([0x983b2b,0x286067,0xb07c2c,0x475885,0x7e3445])}
    m.at(lot.x,lot.y,lot.z,lot.a,()=>{
      podium(m,lot)
      if(stage<3)works(m,lot,stage,style)
      else if(lot.landmark)guild(m,lot,stage,q,style,state)
      else workshop(m,lot,stage,q,style)
    })
  }
  const solids=m.b.mesh()
  world.materials?.apply(solids.material)
  solids.position.copy(origin).negate()
  root.add(solids)
  if(m.g.p.length){
    state.lit=new T.MeshLambertMaterial({vertexColors:true,emissive:0xff963a,emissiveIntensity:.07})
    const lights=m.g.mesh(state.lit,false)
    lights.position.copy(origin).negate()
    root.add(lights)
  }
}
function stair(m,map,x,z,u,v,end){
  const {b}=m,a=Math.atan2(u-x,v-z),length=hypot(u-x,v-z),first=map.height(x,z)+.065
  const n=max(1,ceil(length/.205),end===undefined?0:ceil(abs(end-first)/.137)),w=end===undefined?.73:.53
  let last=first
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,X=x+(u-x)*t,Z=z+(v-z)*t
    const y=map.height(X,Z)+.066
    const top=end===undefined?y:max(y,first+(end-first)*(i+1)/n)
    const h=.15+max(0,top-min(last,y))
    b.box(m.tone(stone),X,top-h/2,Z,w,h,length/n+.009,a)
    if(end===undefined){
      const s=i%2?1:-1
      b.box(m.tone(ash,.66),X+cos(a)*s*.332,top+.018,Z-sin(a)*s*.332,.081,.047,length/n,a)
    }
    last=top
  }
}
function podium(m,lot){
  const {w,d,y,base}=lot,{b}=m,h=y-base
  b.box(0x817868,0,-h/2,0,w+.18,h-.08,d+.18)
  b.box(ash,0,-.085,0,w+.29,.14,d+.29)
  b.box(0x665542,0,-.182,0,w+.24,.064,d+.24)
  for(const s of [-1,1])for(const j of [-1,1]){
    b.box(stone,s*(w/2+.064),-h/2,j*(d/2+.064),.215,h,.2)
  }
  for(let i=0;i<h/.21;i++){
    if(i%2===0)b.box(m.tone(stone),0,-.24-.21*i,0,w+.202,.064,d+.202)
  }
  if(lot.cellar){
    opening(m,0,-.86,d*.5+.127,.18,.466,true)
    for(const s of [-1,1]){
      b.box(ash,s*.225,-.627,d*.5+.13,.089,.466,.113)
      b.box(stone,s*.373,-.128,d*.5+.197,.091,.21,.339)
    }
    for(let i=0;i<9;i++){
      const a=PI*i/8
      b.box(m.tone(ash),.227*cos(a),-.395+.227*sin(a),d*.5+.127,.093,.087,.094,0,0,a)
    }
    balcony(m,0,.012,d*.5+.093,.889)
  }
}
function balcony(m,x,y,z,w){
  const {b}=m
  b.box(timber,x,y,z+.131,w,.075,.314)
  b.box(oak,x,y+.221,z+.27,w,.039,.044)
  for(let i=0;i<7;i++)b.box(beam,x+w*(i-3)/6,y+.115,z+.264,.029,.221,.034)
  for(const s of [-1,1])b.box(beam,x+s*w*.5,y+.215,z+.139,.038,.042,.26)
}
function works(m,lot,stage){
  const {b}=m,{w,d,landmark}=lot
  const height=stage===1?.46:landmark?2.74:1.59
  for(const x of [-w*.44,w*.44])for(const z of [-d*.44,d*.44]){
    b.box(m.tone(oak),x,height*.5,z,.082,height,.082)
    if(stage===1){
      b.box(0x9c402b,x,.39,z,.094,.12,.094)
      b.box(0xf1d39b,x,.29,z,.096,.04,.096)
    }else{
      b.box(oak,x,.94,z*.5,.1,.094,d*.55)
      b.box(oak,x,height-.06,z*.5,.098,.11,d*.55)
      b.box(beam,x*.5,height-.042,z,w*.57,.077,.07)
      shaft(b,timber,[x,.16,z],[x,.91,-z],.045)
    }
  }
  for(const s of [-1,1]){
    b.box(0xada08a,0,.094,s*d*.44,w,.188,.188)
    b.box(0x94816c,s*w*.44,.094,0,.188,.188,d)
    if(stage===2){
      shaft(b,oak,[s*w*.44,height,-d*.44],[0,height+.65,-d*.44],.058)
      shaft(b,timber,[s*w*.44,.29,-d*.47],[0,height,-d*.47],.045)
      b.box(oak,0,1,s*d*.44,w+.2,.093,.078)
      for(let i=0;i<3;i++)b.box(m.tone(oak),0,1.048,s*(d*.44-i*.126),w+.22,.038,.119)
    }
  }
  if(stage===2){
    for(const x of [-.34,-.12])b.box(beam,x,.61,d*.51,.038,1.34,.038,0,-.21)
    for(let i=0;i<7;i++)b.box(oak,-.23,.115+i*.16,d*.51+.104-.034*i,.26,.03,.03)
  }else{
    for(let i=0;i<8;i++)b.box(m.tone(stone),.36,.08+Math.floor(i/2)*.148,-.16+(i%2)*.218,.47,.14,.21)
  }
  for(let i=0;i<6;i++)b.box(m.tone(oak),-.35,.05+.094*Math.floor(i/2),-.25+.18*(i%2),.71,.083,.17)
}
const arch=new T.CircleGeometry(1,10,0,PI)
function opening(m,x,y,z,r,h,door=false){
  const {b,g}=m
  b.box(ink,x,y+h*.5,z,2*r+.04,h,.064)
  b.shape(arch,ink,x,y+h,z+.033,r+.02,r+.02,1)
  const shuttered=!door&&m.r()<.18
  const pane=door||shuttered?b:g,c=door?0x75412a:shuttered?0x544039:0xe0b871
  pane.box(c,x,y+h*.5,z+.036,2*r-.04,h-.02,.024)
  pane.shape(arch,c,x,y+h-.01,z+.049,r-.02,r-.02,1)
  b.box(beam,x,y+h*.56,z+.059,.022,h*1.19,.018)
  b.box(door?ink:beam,x,y+h*.64,z+.057,r*2,.026,.018)
  b.box(ash,x,y-.016,z,r*2+.127,.053,.122)
  if(door)b.dot(brass,x+.063,y+h*.39,z+.083,.021)
}
function stripes(m,x,y,z,w,c){
  const {b}=m
  for(let j=0;j<7;j++){
    const X=x+w*(j-3)/7,col=j%2?0xe8cf97:c
    b.box(col,X,y-.073,z+.233,w/7,.046,.51,0,.31)
    b.box(col,X,y-.194,z+.469,w/7,.095,.029)
    b.dot(col,X,y-.236,z+.47,w*.07,.064,.022)
  }
  for(const s of [-1,1])shaft(b,oak,[x+s*w*.45,y-.48,z],[x+s*w*.45,y-.14,z+.47],.018)
}
function facade(m,w,d,h,floors,style,front,screen){
  const {b}=m,z=d/2
  for(const x of [-1,1]){
    b.box(beam,x*(w/2-.022),h/2,z,.09,h,.101)
    if(front)opening(m,x*w*.324,.21,z+.02,.13,.28)
  }
  if(front)opening(m,0,.012,z+.017,.189,.487,true)
  else for(const s of [-1,1])opening(m,s*w*.229,.216,z+.015,.143,.29)
  for(let k=1;k<floors;k++){
    const Y=k*.826
    b.box(beam,0,Y,z,w,.075,.102)
    b.box(oak,0,Y+.055,z,w,.046,.11)
    const count=w>1.71&&screen?3:2
    for(let i=0;i<count;i++){
      const x=w*(i-(count-1)/2)/(count+.35)
      if(i)b.box(timber,x-w/(count+.35)/2,Y+.415,z,.066,.78,.054)
      opening(m,x,Y+.199,z+.015,.128,.288)
      if(screen){
        for(const s of [-1,1])b.box(style.cloth,x+s*.171,Y+.352,z+.053,.064,.33,.032)
      }
    }
    for(const s of [-1,1])shaft(b,timber,[s*(w*.5-.06),Y+.075,z+.026],[s*(w*.5-.265),Y+.69,z+.026],.031)
  }
  if(front&&screen)stripes(m,0,.82,z,.93,style.cloth)
}
const triangle=new T.BufferGeometry()
triangle.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,0,1,0],3))
triangle.computeVertexNormals()
// Tiny overlapping courses on a dark roof deck. Open quads keep the thickness
// at the eaves without paying for the concealed underside of every slate.
function shingles(m,s,run,d,h,rise,c){
  const {b}=m,L=hypot(run,rise),X=s*rise/L,Y=run/L
  const width=d+.369,rows=ceil(L/.163),cols=ceil(width/.169)
  for(let i=0;i<rows;i++){
    const top=i/rows,end=(i+1)/rows,offset=(i%2)*.5
    for(let j=0;j<cols+offset;j++){
      const a=width*(max(0,j-offset)/cols-.5),z=width*(min(cols,j+1-offset)/cols-.5)-.007
      const drift=m.r()*.017,shade=m.tone(c,.72,.55)
      const start=b.p.length/3
      function corner(t,u,dy){
        b.p.push(s*run*t+X*dy,h+rise*(1-t)+Y*dy,u)
        b.n.push(X,Y,0)
        b.c.push(shade.r,shade.g,shade.b)
      }
      corner(top,a,.058);corner(top,z,.058)
      corner(end+drift,z,.081);corner(end+drift,a,.081)
      if(s>0)b.i.push(start,start+1,start+2,start,start+2,start+3)
      else b.i.push(start,start+2,start+1,start,start+3,start+2)
    }
  }
}
function gable(m,w,d,h,rise,c,wall,loft){
  const {b}=m,run=w*.5+.17,slope=Math.atan2(rise,run),L=hypot(run,rise)
  for(const s of [-1,1]){
    b.shape(triangle,wall,0,h,s*d*.5,w*.49,rise,1,s>0?0:PI)
    b.box(beam,0,h,s*d*.5,w+.11,.088,.103)
    shaft(b,timber,[0,h,s*(d*.5+.025)],[0,h+rise,s*(d*.5+.025)],.043)
    b.box(tint(c,.41),s*run*.5,h+rise*.5,0,L,.113,d+.32,0,0,-s*slope)
    shingles(m,s,run,d,h,rise,c)
    b.box(beam,s*run,h-.05,0,.098,.094,d+.33)
    if(loft)m.at(0,h,s*(d*.5+.058),s>0?0:PI,()=>{
      opening(m,0,.126,0,.113,.17)
      for(const edge of [-1,1])shaft(b,timber,[edge*w*.375,.022,0],[edge*.044,rise*.704,0],.026)
    })
  }
  b.box(tint(c,1.48),0,h+rise+.05,0,.148,.143,d+.391)
}
function chimney(m,x,y,z){
  const {b}=m
  b.box(0x8e6551,x,y-.39,z,.23,.84,.227)
  b.box(ash,x,y-.012,z,.281,.1,.267)
  for(const s of [-1,1])b.cyl(tile,x+s*.068,y+.1,z,.057,.14,.053)
}
function workshop(m,lot,stage,q,style){
  const {b}=m,{w,d}=lot
  const variant=(lot.i+(q.id==='east'?1:q.id==='west'?2:0))%5
  const floors=(lot.i%3===2?1:2)+(stage>=4?1:0)
  const h=floors*.826,rise=.7+m.r()*.47
  b.box(style.wall,0,h/2,0,w,h,d)
  b.box(stone,0,.065,0,w+.043,.13,d+.052)
  for(let i=0;i<4;i++)m.at(0,0,0,i*PI/2,()=>facade(m,i%2?d:w,i%2?w:d,h,floors,style,i===0,i===0||i===2))
  const cross=variant===1||variant===4
  const W=cross?d:w,D=cross?w:d
  m.at(0,0,0,cross?PI/2:0,()=>{
    gable(m,W,D,h,rise,style.roof,style.wall,true)
    chimney(m,-W*.227,h+rise+.225,-D*.268)
    if(cross||stage===5){
      for(const s of [-1,1])m.at(s*W*.29,h+rise*.463,.214,s*PI/2,()=>{
        b.box(style.wall,0,.057,0,.491,.498,.427)
        gable(m,.49,.427,.296,.319,style.roof,style.wall,false)
        opening(m,0,.078,.216,.104,.155)
      })
    }
  })
  if(variant===2||variant===3){
    // An oriel stair turret projects from the corner and breaks up the roof line.
    const x=w*.429,z=-d*.454,R=.274,H=h+rise*(variant===2?.54:.136)
    b.pole(stone,x,.364,z,R*1.093,.659,R*1.093)
    b.cyl(style.wall,x,(H+.561)*.5,z,R,H-.561,R)
    for(let i=0;i<8;i++)m.at(x,0,z,(i+.5)*TAU/8,()=>{
      if(i%2)opening(m,0,H-.386,R*.902,.064,.19)
      else b.box(timber,0,(H+.561)*.5,R*.924,.045,H-.561,.046)
    })
    b.cyl(beam,x,H,z,R+.062,.119,R+.062)
    tip(b,style.roof,x,H+.445,z,R+.153,.917)
    tip(b,tint(style.roof,1.18),x,H+.083,z,R+.185,.173)
    facet(b,brass,x,H+.929,z,.067,.121)
  }
  if(floors>1&&(variant===0||variant===4)){
    balcony(m,0,.881,d*.5+.071,w*.79)
    m.at(0,.878,-d*.5-.069,PI,()=>balcony(m,0,0,0,w*.761))
  }
  if(q.id==='west')m.at(0,0,-d*.5-.051,PI,()=>{
    for(const s of [-1,1]){
      b.box(beam,s*w*.391,h-.079,.089,.064,.059,.317)
      b.box(style.cloth,s*w*.391,h-.342,.219,.175,.576,.028)
      b.box(0xe1c799,s*w*.391,h-.543,.219,.184,.049,.034)
    }
  })
  if(q.id==='east'&&lot.i%2&&floors>1){
    m.at(w*.5,0,0,PI/2,()=>stripes(m,0,.935,0,d*.78,style.cloth))
  }
}

// Pivots for moving assemblies are in workshop coordinates,
// while all of the surrounding masonry remains in the district's shared mesh.
function mechanism(m,lot,state,x,y,z,emit,animate){
  const parts=new Batch()
  emit(parts)
  const model=parts.mesh(),a=lot.a
  model.castShadow=false
  model.rotation.order='YXZ'
  model.rotation.y=a
  model.position.set(lot.x+cos(a)*x+sin(a)*z,lot.y+y,lot.z-sin(a)*x+cos(a)*z).sub(m.root.position)
  m.root.add(model)
  state.motions.push((time,town)=>animate(model,time,town))
}
function guild(m,lot,stage,q,style,state){
  const {w,d}=lot,{b}=m
  const h=1.16
  b.box(0xb2a594,0,h*.5,0,w,h,d)
  b.box(ash,0,h,0,w+.157,.161,d+.157)
  b.box(stone,0,h-.126,0,w+.082,.084,d+.088)
  for(let side=0;side<4;side++)m.at(0,0,0,side*PI/2,()=>{
    const z=(side%2?w:d)*.5
    opening(m,0,.012,z,.237,.732,side===0)
    for(const s of [-1,1]){
      opening(m,.577*s,.243,z,.13,.457)
      for(const x of [.325,.824]){
        b.cyl(ash,x*s,.535,z+.039,.061,.887,.061)
        b.box(stone,x*s,.114,z+.04,.15,.228,.167)
        b.box(0xe1d0b0,x*s,.952,z+.04,.178,.086,.158)
      }
    }
  })
  if(q.id==='ridge')observatory(m,lot,stage,state)
  else if(q.id==='west')belfry(m,lot,stage,style,state)
  else countingHouse(m,lot,stage,style,state)
}
const shell=new T.SphereGeometry(1,24,10,0,TAU,0,PI/2)
function observatory(m,lot,stage,state){
  const {b}=m
  const h=stage>=4?3.327:2.489
  disk(b,stone,0,1.3,0,1.08,.181)
  disk(b,0xd6c7ad,0,(h+1.34)/2,0,.956,h-1.34)
  if(stage>=4)disk(b,ash,0,2.326,0,1.01,.112)
  for(let i=0;i<16;i++)m.at(0,0,0,i*TAU/16,()=>{
    opening(m,0,h-.87,.94,.104,.499)
    if(stage>=4)opening(m,0,1.583,.94,.104,.405)
    m.at(0,0,0,PI/16,()=>{
      b.cyl(0xe5d5ae,0,(h+1.34)/2,.967,.046,h-1.34,.046)
      b.box(brass,0,h-.161,.976,.142,.082,.134)
    })
  })
  disk(b,ash,0,h-.044,0,1.07,.159)
  disk(b,brass,0,h+.042,0,1.103,.056)
  const r=1.086,rise=stage===5?1.332:1.121
  b.shape(shell,verdigris,0,h+.06,0,r,rise,r)
  for(let i=0;i<12;i++)m.at(0,0,0,i*TAU/12,()=>{
    const point=n=>[0,h+.069+rise*sin(n*PI/16),(r+.015)*cos(n*PI/16)]
    for(let j=0;j<8;j++)shaft(b,brass,point(j),point(j+1),.018)
    if(stage>=4){
      b.box(0x275054,0,h+.161,r+.022,.181,.188,.103)
      opening(m,0,h+.112,r+.091,.06,.104)
      tip(b,brass,0,h+.32,r+.037,.157,.138)
    }
  })
  if(stage===5)for(const x of [-.926,.926])for(const z of [-.856,.856]){
    disk(b,ash,x,1.944,z,.166,1.46)
    disk(b,brass,x,2.598,z,.207,.074)
    tip(b,verdigris,x,3.061,z,.242,.851)
    facet(b,gold,x,3.52,z,.076)
  }
  const axis=h+rise+.646
  disk(b,brass,0,axis-.59,0,.228,.132)
  disk(b,brass,0,axis,0,.024,1.112)
  facet(b,gold,0,axis+.572,0,.069,.149)
  mechanism(m,lot,state,0,axis,0,p=>{
    hoop(p,brass,0,0,0,.453,.03,24)
    hoop(p,gold,0,0,0,.386,.024,24,true)
    const point=j=>[.244*sin(j*TAU/24),.198*sin(j*TAU/24),.326*cos(j*TAU/24)]
    for(let i=0;i<24;i++)shaft(p,gold,point(i),point(i+1),.023)
    p.rock(gold,0,0,0,.14)
    facet(p,0x91dad4,.4,0,0,.081)
  },(o,t)=>{o.rotation.y=t*.35})
}
const bell=new T.LatheGeometry([[0,.033],[.097,.021],[.149,-.051],[.188,-.274],[.24,-.381],[.286,-.42],[.28,-.452],[.232,-.452],[.13,-.283],[0,-.228]].map(([x,y])=>new T.Vector2(x,y)),16)
function belfry(m,lot,stage,style,state){
  const {b}=m,h=stage>=4?3.624:2.797
  b.box(style.wall,0,1.737,0,1.932,1.081,1.62)
  // A shallow cross roof, with the timber bell stage piercing the ridge.
  m.at(0,0,0,PI/2,()=>gable(m,1.76,2.01,2.031,.739,tile,style.wall,false))
  b.box(0xe0c193,0,(h+1.54)*.5,0,1.134,h-1.54,1.117)
  for(let side=0;side<4;side++)m.at(0,0,0,side*PI/2,()=>{
    for(const s of [-1,1]){
      b.box(beam,.525*s,(h+1.59)*.5+.418,.541,.104,h-.627,.097)
      b.box(oak,.525*s,h+.116,.542,.158,.133,.153)
      shaft(b,timber,[.53*s,h+.433,.55],[.193*s,h+.793,.55],.056)
      if(stage>=4)opening(m,.181*s,h-.699,.563,.097,.377)
      if(!(side%2))opening(m,.696*s,1.44,.812,.12,.309)
    }
    if(side===0||side===2){
      stripes(m,0,1.154,.955,1.302,style.cloth)
      for(let i=0;i<4;i++){
        const l=.45+m.r()*.377,x=(i-1.5)*.333,c=[0x9a3428,0xb38336,0x4b6d72,0x783c53][i]
        b.box(c,x,2.077-l/2,.924,.277,l,.023)
        b.box(0xf7d096,x,2.14-l,.924,.28,.033,.032)
        b.box(oak,x,2.096,.924,.334,.044,.055)
      }
    }
  })
  b.box(timber,0,h,0,1.374,.143,1.374)
  b.box(oak,0,h+.808,0,1.403,.167,1.402)
  b.box(beam,0,h+.745,0,.114,.14,1.279)
  mechanism(m,lot,state,0,h+.695,0,p=>{
    p.shape(bell,0xbf8c49,0,0,0,1)
    p.cyl(beam,0,-.369,0,.022,.361,.022)
    p.rock(ink,0,-.532,0,.063)
  },(o,t)=>{o.rotation.z=.608*sin(t*2.38)*(.51+.49*cos(t*.33))})
  const top=h+(stage===5?2.804:2.301)
  tip(b,tile,0,(top+h+.84)*.5,0,.961,top-h-.84)
  tip(b,0x723b2a,0,h+.973,0,1.063,.391)
  for(let i=0;i<7;i++)shaft(b,0xbc764d,[.96*sin(i*TAU/7),h+.84,.96*cos(i*TAU/7)],[0,top,0],.019)
  b.cyl(brass,0,top,0,.027,.798,.027)
  b.box(style.cloth,.182,top+.192,0,.34,.201,.036)
  facet(b,gold,0,top+.403,0,.06)
}
function countingHouse(m,lot,stage,style,state){
  const {b}=m,{w,d}=lot
  const floors=stage>=4?3:2,h=1.19+floors*.826
  b.box(style.wall,0,(h+1.19)/2,0,w,h-1.19,d)
  for(let i=0;i<4;i++)m.at(0,0,0,i*PI/2,()=>{
    const z=(i%2?w:d)*.5
    for(const s of [-1,1]){
      b.box(beam,s*.872,(h+1.19)/2,z,.116,h-1.17,.116)
      for(let n=0;n<floors;n++){
        const y=1.23+n*.826
        opening(m,s*.569,y+.179,z,.135,.294)
        b.box(beam,s*.354,y+.417,z,.07,.825,.12)
        if(s===1){
          b.box(timber,0,y,z,i%2?d+.2:w+.2,.089,.16)
          b.box(i===0?timber:oak,0,y+.343,z,.479,.601,.123)
          shaft(b,ink,[-.218,y+.072,z+.061],[.218,y+.587,z+.061],.035)
        }
      }
    }
  })
  gable(m,w,d,h,stage===5?1.31:1.098,slate,style.wall,true)
  chimney(m,-.568,h+1,-.412)
  if(stage===5)for(const s of [-1,1])m.at(s*.607,h+.508,0,s*PI/2,()=>{
    b.box(style.wall,0,.103,0,.66,.422,.472)
    gable(m,.66,.471,.314,.48,slate,style.wall,false)
    opening(m,0,.094,.241,.143,.229)
  })
  const pivot=h+.378
  b.box(timber,0,pivot,1.397,.15,.148,1.174)
  for(const s of [-1,1]){
    shaft(b,beam,[s*.32,h-.197,.974],[s*.06,pivot,1.744],.053)
    shaft(b,ink,[0,h+.822,.948],[s*.057,pivot+.078,1.952],.021)
  }
  b.shape(sheave,brass,0,pivot,1.893,.147,.196,.147,0,0,PI/2)
  // Wind a rope down the face of the warehouse, stopping short of the road.
  mechanism(m,lot,state,0,pivot,1.894,p=>{
    p.box(ink,0,-.5,0,.024,1,.024)
  },(o,t)=>{o.scale.y=.866+(pivot-1.44)*(.5+.49*sin(t*.417))})
  mechanism(m,lot,state,0,pivot,1.894,p=>{
    for(const x of [-.18,.18])for(const z of [-.16,.16])shaft(p,ink,[0,0,0],[x,-.282,z],.013)
    p.box(oak,0,-.478,0,.402,.381,.369)
    for(const y of [-.302,-.639])p.box(beam,0,y,0,.438,.047,.406)
    for(const x of [-.132,.132])p.box(ink,x,-.479,0,.021,.38,.395)
  },(o,t)=>{
    o.position.y=pivot-.866-(pivot-1.44)*(.5+.49*sin(t*.417))
    o.rotation.y=lot.a+.23*sin(t*1.173)
  })
}
const sheave=new T.CylinderGeometry(1,1,1,12)
