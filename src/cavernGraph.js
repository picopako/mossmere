// The calendar counts surveys at seven relic sites. The route *between*
// surveys is a second, physical graph. Junctions, bridges, repairs and party
// tracks are reconstructed from the town seed without consuming a town roll.
const dimensions={gate:3.84,font:3.92,archive:3.87,orrery:4.29,vault:3.97,garden:3.922,heart:3.772}
export const objectives=[['gate','font'],['font','archive'],['archive','orrery'],['orrery','vault'],['vault','garden'],['garden','gate'],['orrery','heart'],['heart','gate']]
const names=['Lantern Rest','The Copper Hoist','The Watchers’ Crossing','Opal Mine','The Pilgrims’ Refuge','The Salt Chapel','Cinder Wharf','The Singing Cistern']
const style=['aqueduct','trestle','tunnel','viaduct','catwalk']
const passages={aqueduct:'Aqueduct',trestle:'Timber trestle',tunnel:'Rock tunnel',viaduct:'Stone viaduct',catwalk:'Chain walk'}
export const passageName=kind=>passages[kind]
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
function seeded(key){
 let h=2166136261
 for(const c of String(key))h=Math.imul(h^c.charCodeAt(0),16777619)
 return ()=>{h=Math.imul(h^h>>>15,0x2c1b3c6d)+0x6d2b79f5|0;return ((h^h>>>13)>>>0)/4294967296}
}
// Let junctions drift towards the free pockets on either side of a fault.
// Push adjacent halls apart and deflect the long spans around the coastline.
function settle(points,edges,r){
 const nodes=Object.values(points),anchors=nodes.map(p=>p.slice())
 const spans=edges.map(([a,b])=>[points[a],points[b]])
 for(const p of nodes){
  const drift=p[3]<2?2.32:.91
  p[0]+=(r()-.5)*2*drift
  p[2]+=(r()-.5)*2*drift
 }
 for(let step=0;step<18;step++)for(const [i,p] of nodes.entries()){
  const limit=p[3]<2?2.39:1.32
  for(const axis of [0,2])p[axis]=anchors[i][axis]+Math.max(-limit,Math.min(limit,p[axis]-anchors[i][axis]))
  for(let j=0;j<i;j++){
   const q=nodes[j],d=distance(p,q)
   const both=p[3]>2&&q[3]>2,small=p[3]<2&&q[3]<2
   const target=small?8:both?(p[3]+q[3])*1.24:p[3]+q[3]+1.46
   if(d<target)for(const axis of [0,2]){
    const move=(target-d)/d*(p[axis]-q[axis])*.5
    p[axis]+=move
    q[axis]-=move
   }
  }
  for(const [a,b] of spans){
   if(p===a||p===b)continue
   const dx=b[0]-a[0],dz=b[2]-a[2]
   const t=((p[0]-a[0])*dx+(p[2]-a[2])*dz)/(dx*dx+dz*dz)
   if(t<=0||t>=1)continue
   const x=p[0]-a[0]-dx*t,z=p[2]-a[2]-dz*t
   const d=Math.sqrt(x*x+z*z),target=p[3]+(p[3]>2?2.077:1.39)
   if(d<target)for(const axis of [0,2]){
    const move=(axis===0?x:z)*(target-d)/d
    p[axis]+=.42*move
    a[axis]-=(1-t)*move
    b[axis]-=t*move
   }
  }
 }
}
function generate(seed){
 const r=seeded(seed+'-fault-lines-4')
 const jitter=range=>(r()-.5)*range
 function shuffle(a){
  for(let i=a.length-1;i>0;i--){const k=Math.floor(r()*(i+1));[a[i],a[k]]=[a[k],a[i]]}
  return a
 }
 // The interstices of the large vaults can be cut through without ever
 // cutting across a chamber. Select a different combination of vaults on
 // each side of the divide. Two unoccupied pockets become deep chasms.
 const all=Array.from({length:15},(_,i)=>[i%5,Math.floor(i/5)])
 const gate=[1+Math.floor(r()*3),2],locations=[gate]
 for(const row of [0,1,2]){
  const count=row===2?1:2
  locations.push(...shuffle(all.filter(([x,z])=>z===row&&!(z===2&&x===gate[0]))).slice(0,count))
 }
 const remaining=shuffle(all.filter(p=>!locations.some(q=>q[0]===p[0]&&q[1]===p[1])))
 const edge=remaining.find(p=>!locations.some(q=>p[0]===q[0])&&(p[0]===0||p[0]===4))
 locations.push(edge||remaining[0])
 const hubs={},landings={},candidates=[],hubNames=shuffle(names.slice())
 const fault=r()*Math.PI*2
 for(let z=0;z<2;z++)for(let x=0;x<4;x++){
  const id='j'+(x+4*z)
  hubs[id]=[(x-1.5)*10.93+jitter(.9),.53+.91*Math.sin(x*1.08+z*1.8+fault)+jitter(.87),(z-.5)*11.94+jitter(.84),1.51+r()*.37]
  if(x)candidates.push([id,'j'+(x+4*z-1)])
  if(z)candidates.push([id,'j'+x])
 }
 const parent=Object.fromEntries(Object.keys(hubs).map(k=>[k,k]))
 function cluster(k){while(k!==parent[k])k=parent[k];return k}
 const edges=[]
 // Build a spanning tree, with occasional bypasses in the old workings.
 const spares=[]
 for(const [a,b] of shuffle(candidates)){
  if(cluster(a)===cluster(b)){spares.push([a,b]);continue}
  parent[cluster(a)]=cluster(b);edges.push([a,b])
 }
 for(const edge of spares)if(r()<.31)edges.push(edge)
 for(const [x,z] of locations){
  const options=[]
  for(let i=Math.max(0,x-1);i<=Math.min(3,x);i++)for(let j=Math.max(0,z-1);j<=Math.min(1,z);j++)options.push('j'+(i+4*j))
  const hub=shuffle(options)[0]
  const px=(x-2)*10.93+jitter(1.19),pz=(z-1)*11.94+jitter(1.19)
  const h=hubs[hub][1]+jitter(1.98)
  landings[x+'_'+z]={pt:[px,h,pz],hub,options}
 }
 const vacant=Object.values(landings),sites={},primary={}
 function place(k,from){
  const score=v=>distance(v.pt,sites[from])+Math.abs(v.pt[1]-sites[from][1])*.5
  if(from){
   const ranks=new Map(vacant.map(v=>[v,score(v)+jitter(7)]))
   vacant.sort((a,b)=>ranks.get(a)-ranks.get(b))
  }
  const v=vacant.shift()
  sites[k]=[...v.pt,dimensions[k]]
  primary[k]=v
 }
 place('gate')
 for(const id of shuffle(['font','garden']))place(id,'gate')
 for(const [k,near] of shuffle([['vault','garden'],['archive','font']]))place(k,near)
 place('orrery','archive');place('heart','gate')
 const adj=()=>Object.fromEntries(Object.keys(hubs).map(k=>[k,edges.filter(e=>e.includes(k)).map(e=>e.find(t=>t!==k))]))
 const graph=adj()
 // Prefer a nearby junction for successive stops. This gives a few
 // stretches of narrow stair and several forks, instead of a perimeter walk.
 const used=new Set()
 for(const [k,v] of Object.entries(primary)){
  const options=v.options.map(h=>[h,(used.has(h)?1.6:0)+distance(hubs[h],sites[k])+Math.abs(hubs[h][1]-v.pt[1])+r()])
  v.hub=options.sort((a,b)=>a[1]-b[1])[0][0]
  sites[k][1]=Math.min(hubs[v.hub][1]+1.22,Math.max(hubs[v.hub][1]-1.22,v.pt[1]))
  used.add(v.hub)
 }
 const routes={},physical=new Map()
 function add(a,b){
  const key=[a,b].sort().join('|')
  if(!physical.has(key))physical.set(key,[a,b])
 }
 function walk(a,b){
  const start=primary[a].hub,end=primary[b].hub
  const queue=[[start]],seen=new Set([start])
  while(queue.length){
   const path=queue.shift(),k=path.at(-1)
   if(k===end)return [a,...path,b]
   for(const n of graph[k])if(!seen.has(n)){
    seen.add(n);queue.push([...path,n])
   }
  }
 }
 function trace(a,b){
  const path=walk(a,b)
  routes[a+'-'+b]=path
  routes[b+'-'+a]=[...path].reverse()
 }
 // These two detours stop seeing regular traffic once the hearth opens.
 // Route them via stations also reachable by returning expeditions, so no
 // camp relies on a once-only journey to collect its four crossings.
 const detours=objectives.filter(([a,b])=>b==='orrery'||a==='orrery'&&b==='vault')
 for(const pair of objectives)if(!detours.includes(pair))trace(...pair)
 const active=new Set(Object.values(routes).flat())
 for(const id of Object.keys(graph))graph[id]=graph[id].filter(k=>active.has(k))
 for(const pair of detours)trace(...pair)
 for(const [a,b] of objectives){
  const path=routes[a+'-'+b]
  for(let i=1;i<path.length;i++)add(path[i-1],path[i])
 }
 const junctions={},stations={}
 for(const key of new Set([...physical.values()].flat()))if(hubs[key]){
  junctions[key]=hubs[key]
  const name=hubNames[+key.slice(1)]
  stations[key]={id:key,name,style:names.indexOf(name)}
 }
 const points={...sites,...junctions}
 settle(points,[...physical.values()],r)
 const links=[...physical.values()].map(([a,b],i)=>{
  const p=points[a],q=points[b],length=distance(p,q)
  const kind=style[(i+Math.floor(r()*3))%style.length]
  return {a,b,kind,length}
 })
 // Keep a cutaway tunnel along one of the long, inter-station runs.
 const long=links.filter(e=>junctions[e.a]&&junctions[e.b])
 for(const [i,kind] of ['tunnel','trestle','viaduct'].slice(0,long.length).entries()){
  const candidates=long.slice(i)
  const span=candidates.find(e=>e.kind===kind)||candidates[Math.floor(r()*candidates.length)]
  const j=long.indexOf(span)
  long[j]=long[i];long[i]=span
  span.kind=kind
 }
 for(const {a,b,length} of links){
  const id=sites[a]?a:sites[b]?b:null
  if(!id)continue
  const p=points[id],q=points[id===a?b:a]
  const rise=.409*(length-.844*(p[3]+q[3]))
  p[1]=q[1]+Math.max(-rise,Math.min(rise,p[1]-q[1]))
 }
 const exits=Object.fromEntries(Object.keys(points).map(k=>[k,[]]))
 for(const {a,b} of links){
  const [x,,z]=points[a],[X,,Z]=points[b]
  exits[a].push(Math.atan2(X-x,Z-z));exits[b].push(Math.atan2(x-X,z-Z))
 }
 return {sites,junctions,points,stations,links,exits,routes}
}
const plans=new Map()
export function cavernGraph(seed){
 const key=String(seed)
 if(!plans.has(key)){
  if(plans.size>=16)plans.delete(plans.keys().next().value)
  plans.set(key,generate(seed))
 }
 return plans.get(key)
}
// The surveyor's first crossing lights a camp. Later crossings fund a
// permanent worksite. Keep a compact, separate ledger for each junction.
export const crossingPace=1.368
export function passJunctions(t,party){
 if(!party.fromChamberId)return
 const plan=cavernGraph(t.seed),route=plan.routes[party.fromChamberId+'-'+party.chamberId]
 if(!route)return
 const ledger=t.depths.trails??={}
 const lengths=route.slice(1).map((k,i)=>distance(plan.points[k],plan.points[route[i]]))
 const total=lengths.reduce((a,b)=>a+b,0)
 let walked=0
 for(let i=1;i<route.length-1;i++){
  const id=route[i]
  walked+=lengths[i-1]
  // Mark a camp on the two-hour tick when the leader reaches its pier.
  // This also handles crossing several short spans within the same tick.
  const arrived=party.enteredAt+walked/total*(party.nextMove-party.enteredAt)/crossingPace
  if(arrived>t.time+1e-8||arrived<=t.time-1/12+1e-8)continue
  const visit=ledger[id]??={first:t.time,discoveredBy:party.name,visits:0}
  visit.visits++;visit.last=t.time;visit.lastBy=party.name
  if(visit.visits===4)visit.rebuiltAt=t.time
 }
}

// Upgrade an older on-device save with its real crossing dates. The live
// town remains authoritative. Never infer a surveyor or date from visit counts.
export function restoreCrossings(t,replay,memoryCode){
 const d=t.depths
 if(!d||d.trails)return d?.trails
 d.trails={}
 if(!d.visits||t.chronicle?.version!==4||!Array.isArray(t.chronicle.choices))return d.trails
 const code=memoryCode(t)
 if(!code)return d.trails
 const prior=replay(t.seed,t.name,code)
 if(prior?.depths?.trails&&prior.tick===t.tick&&prior.rng===t.rng&&prior.serial===t.serial&&
    prior.seed===t.seed&&Math.abs(prior.time-t.time)<1e-8&&prior.population===t.population&&
    prior.depths.visits===d.visits)d.trails=prior.depths.trails
 return d.trails
}
