// Roofs have their own work books. A work unit measures the crew's labour,
// not an extra payment from the town. Shortages slow the crew down instead.
const hash=s=>{
  let n=2166136261
  for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619)
  return n>>>0
}
const choose=(a,key)=>a.length?a[hash(key)%a.length]:null
const ornamentNames={bell:'the watch bell',lantern:'a beacon of coloured glass',arbor:'a hanging garden',rooster:'a gold weathercock',vane:'a wind harp',shrine:'a gilded cupola'}
export const ornamentTitle=id=>ornamentNames[id]
export const repairStages=['Broken roof','Shoring the rafters','Laying new tiles','Restored']
const house=b=>b.type==='cottage'||b.id==='cottages'
function attacker(t,e){
  if(e.type==='monster'&&e.creature&&e.title==='Trouble at the edge of town'){
    return {id:e.buildingId,source:e.creature,kind:e.species}
  }
  if(e.type==='war'&&e.title==='The watch holds firm'){
    // The watch kept the gate, but stray missiles landed among the homes
    // and workshops below it. Prefer a roof that's still standing.
    const sites=t.buildings.filter(b=>house(b)||['inn','smithy','farm'].includes(b.id))
    const fresh=sites.filter(b=>!t.repairs.sites[b.id])
    const intact=sites.filter(b=>t.repairs.sites[b.id]?.stage===3)
    const target=choose(fresh.length?fresh:intact.length?intact:sites,t.seed+'-salvo-'+e.id)
    if(target)return {id:target.id,source:t.war?.enemy||'the besieging army',kind:'siege'}
  }
}
function note(d,r,time,title,text){
  const event={title,text,time,id:++d.serial,buildingId:r.id,stage:r.stage}
  d.history.unshift(event)
  if(d.history.length>42)d.history.pop()
  r.notes.unshift(event)
  if(r.notes.length>8)r.notes.pop()
}
function breach(t,e,impact){
  const {id,source,kind}=impact
  const d=t.repairs,b=t.buildings.find(s=>s.id===id)
  if(!b)return
  const prev=d.sites[id],key=t.seed+'-roof-'+id+'-'+e.id
  const crew=t.people.filter(p=>p.job==='Mason'||p.job==='Carpenter'||p.job==='Smith')
  const owners=t.people.filter(p=>(house(b)?p.homeId:p.buildingId)===id&&p.job!=='Child')
  const owner=choose(owners,key+'-tenant')
  const preferred=crew.filter(p=>p!==owner&&!Object.values(d.sites).some(r=>r.stage<3&&r.id!==id&&r.master===p.id))
  const master=choose(preferred.length?preferred:crew.length?crew:t.people,key+'-crew')
  const repeated=prev&&prev.stage<3
  const friend=owner?.lore?.bonds?.[e.kind]?.score>0
  const mark=kind==='siege'?choose(['bell','rooster','shrine'],key):friend?'arbor':
    ({dragon:'lantern',wolf:'rooster',golem:'shrine',wraith:'lantern',slime:'arbor',spider:'vane'})[kind]||'bell'
  const survivor=repeated?Math.min(Math.floor(prev.work*.55),7):0
  const r=d.sites[id]={id,key,kind,source,mark,stage:0,struck:e.time,lastEvent:e.id,lastRestored:prev?.lastRestored??null,
    hits:(prev?.hits||0)+1,finished:prev?.finished||0,work:survivor,goal:28+hash(key+'snags')%8,
    master:master?.id,masterName:master?.name||'The carpenters',owner:owner?.id,ownerName:owner?.name,friend,
    notes:prev?.notes||[],hold:'Clearing the wreckage',patches:prev?.patches||[]}
  d.hits++
  const cause=kind==='siege'?'A shot from the army of '+source+' flew over the watch and struck '+b.name+'.':
    'During the raid by '+source+', part of the roof of '+b.name+' gave way.'
  note(d,r,e.time,repeated?'A second blow at '+b.name:'A breach at '+b.name,cause+(repeated?' The builders salvaged what they could from their earlier work.':'')+
    (owner?' '+owner.name+' asked '+r.masterName+' to lead the repairs.':' '+r.masterName+' took charge of the repairs.'))
}
function build(t,d,r){
  const hour=(8+2*t.tick)%24
  if(r.stage===3||t.time-r.struck<.56)return
  const b=t.buildings.find(b=>b.id===r.id)
  if(!b)return
  if(hour<6||hour>=20){r.hold='Work resumes at dawn';return}
  if(t.weather==='Storm'){r.hold='Sheltering from the storm';return}
  // Old timbers are salvaged even in a shortage, at a much slower pace.
  const early=r.stage<2
  const stocked=early?t.wood>=12:t.ore>=3
  const help=r.owner&&t.people.some(p=>p.id===r.owner&&p.age>=16)
  const wet=t.weather==='Rain'||t.weather==='Snow'
  r.hold=!stocked?early?'Salvaging timber':'Straightening old nails':wet?'Working around the weather':t.war?'A short crew during the siege':'Working on the roof'
  r.work=Math.min(r.goal,r.work+(stocked?1:.46)*(t.war?.68:1)*(wet?.75:1)*(help?1.23:1))
  const stage=r.work>=r.goal?3:r.work>=r.goal*.53?2:1
  if(stage===r.stage)return
  r.stage=stage
  if(stage===1)note(d,r,t.time,'The hoist goes up',r.masterName+' raised a timber derrick over '+b.name+' to lift a new set of roof trusses.')
  if(stage===2)note(d,r,t.time,'The rafters hold','The new timbers are bearing weight. '+(r.friend?r.ownerName+' asked for a garden as a peace offering.':'The builders will add '+ornamentTitle(r.mark)+' in memory of the attack.'))
  if(stage===3){
    d.finished++;r.finished++;r.lastRestored=t.time;r.hold=''
    r.patches.push({time:t.time,mark:r.mark,source:r.source,masterName:r.masterName})
    if(r.patches.length>6)r.patches.shift()
    note(d,r,t.time,'A new skyline at '+b.name,r.masterName+' finished '+ornamentTitle(r.mark)+' atop '+b.name+'. The roof bears '+(r.finished===1?'its first brass repair stud.':r.finished>12?'a ring of brass repair studs.':r.finished+' brass repair studs.'))
  }
}
export function ensureRepairs(t){
  if(!t.repairs)t.repairs={version:1,serial:0,cursor:t.serial,lastTick:t.tick,hits:0,finished:0,sites:{},history:[]}
  return t.repairs
}
export function restoreRepairs(t,replay,memoryCode){
  if(t.repairs)return t.repairs
  if(t.chronicle?.version===4&&t.time>=1&&Array.isArray(t.chronicle.choices)){
    const code=memoryCode(t)
    const old=code&&replay(t.seed,t.name,code)
    if(old?.repairs&&old.tick===t.tick&&old.serial===t.serial&&old.rng===t.rng&&
      t.buildings.every((b,i)=>old.buildings[i]?.id===b.id)){
      t.repairs=old.repairs
    }
  }
  return ensureRepairs(t)
}
export function stepRepairs(t){
  const d=ensureRepairs(t)
  if(d.lastTick>=t.tick)return
  d.lastTick=t.tick
  let incoming=0
  while(t.events[incoming]?.id>d.cursor)incoming++
  for(let j=incoming-1;j>=0;j--){
    const e=t.events[j]
    const hit=attacker(t,e)
    if(hit)breach(t,e,hit)
  }
  d.cursor=t.serial
  for(const r of Object.values(d.sites))build(t,d,r)
}
