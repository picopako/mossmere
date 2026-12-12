// Every pilgrimage is recoverable from the dive book. Its lanterns and gifts
// last seven days, while the repaired site beneath them persists indefinitely.
import * as T from 'three'
import {PI,TAU} from './geometry.js'
import {Mason,brass,gold,bronze,shaft,hoop,sin,cos,tip} from './underStone.js'
const colors={Spring:0xff94ab,Summer:0xffba32,Autumn:0xff7e33,Winter:0x94efff}
const robes=[0xbe7650,0x6d5d8c,0x1b957f,0xb3353c,0x394768,0x4b7383]
const skirt=new T.CylinderGeometry(.59,1,1,8)
function pilgrim(m,p){
 const {b,g,r}=m,c=colors[p.season],coat=m.tone(m.pick(robes)),skin=m.pick([0x784f36,0xf3b484,0xe5ac7d,0xaf764e])
 b.shape(skirt,coat,0,.211,0,.154,.442,.139)
 b.puff(gold,0,.431,0,.163,.083,.121)
 b.puff(skin,0,.531,.031,.113,.127,.105)
 b.puff(coat,0,.562,-.026,.138,.151,.096)
 for(const s of [-1,1]){
   shaft(b,coat,[.132*s,.367,0],[.105*s,.303,.176],.053)
   b.dot(skin,.105*s,.328,.179,.046,.05,.046)
 }
 shaft(b,brass,[.084,.32,.181],[.082,.782,.173],.018)
 switch(p.season){
   case 'Winter':
     for(let i=0;i<4;i++)g.dot(c,.081,.854,.17,.032,.187,.031,0,0,i*PI/4)
     break
   case 'Spring':
     for(let j=0;j<7;j++)g.dot(m.tone(c),.081+.113*sin(j*2),.693+r()*.29,.172+.048*cos(j),.064,.083,.065)
     break
   case 'Autumn':
     hoop(b,bronze,.082,.851,.173,.162,.028,14)
     for(let j=0;j<9;j++)g.dot(c,.082+.16*sin(j*TAU/9),.85+.16*cos(j*TAU/9),.17,.071,.039,.034,0,0,-j*TAU/9)
     break
   default:
     g.cyl(c,.082,.803,.173,.11,.223,.11)
     tip(b,brass,.082,.962,.173,.151,.099)
 }
}
export function procession(world,record){
 const host=world.sites.get(record.id)
 const site=world.plan.sites.find(s=>s.id===record.id)
 const root=new T.Group()
 root.position.copy(host.position)
 host.add(root)
 const layer={seed:world.seed,rock:world.rock,luminous:world.luminous,ticks:[],glows:[]}
 const m=new Mason(layer,root,'procession'+record.cycle)
 const c=colors[record.season]
 const n=record.visitors
 // Pilgrims leave space for the arriving ferry. Some stand on the landing
 // while others carry their votives along the outer ledge in paired groups.
 for(let i=0;i<n;i++){
   const a=site.angle+.301+(TAU-.602)*(i+.5)/n
   const x=site.r*.766*sin(a),z=site.r*.766*cos(a)
   m.b.cyl(0x5d544e,x,-.14,z,.279,.331,.281)
   m.at(x,.029,z,a+PI,()=>pilgrim(m,record))
   if(!(i%3))m.light(x,.831,z,c,1.96,3.05,1.04)
 }
 const radius=site.r
 // Four interleaved sets ride separate wave phases. The 56 votives cost
 // eight draw calls, even on a slow software renderer.
 for(let k=0;k<4;k++){
   m.mobile(0,.103-host.position.y,0,(b,g)=>{
     for(let i=0;i<14;i++){
       const a=site.angle+.29+(TAU-.58)*m.r()
       const d=radius+.81+.971*m.r()
       const x=d*sin(a),z=d*cos(a)
       b.cyl(bronze,x,0,z,.162,.108,.153)
       for(let j=0;j<5;j++)g.dot(m.tone(c),x+.11*sin(j*1.26),.141,z+.11*cos(j*1.26),.091,.137,.091)
       tip(g,0xfff9cd,x,.313,z,.066,.167)
       if(!(i%3))m.light(x,.248-host.position.y,z,c,1.68,2,.823)
     }
   },(o,t)=>{
     o.position.x=.123*cos(t*.618+k)
     o.position.y=.103-host.position.y+.031*sin(t*1.321+k*3.42)
     o.rotation.y=.018*sin(t+2*k)
   })
 }
 m.finish()
 root.position.set(0,0,0)
 return {layer,root}
}
