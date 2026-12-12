// A family is the whole local breeding population, not a decorative sample.
// Flight, nest, individual plumage and keeper bonds are part of the saved town.
const seasons=['Spring','Summer','Autumn','Winter']
const day=t=>Math.floor(t.time+1/3+1e-7)
const season=t=>seasons[Math.floor(day(t)/12)%4]
const clamp=(x,a=0,b=100)=>Math.max(a,Math.min(b,x))
const round=x=>Math.round(x*100)/100
const first=p=>p.name.split(' ')[0]
function hash(str){
  let n=2166136261
  for(const c of str)n=Math.imul(n^c.charCodeAt(0),16777619)
  n=Math.imul(n^n>>>16,0x7feb352d)
  return (n^n>>>15)>>>0
}
const draw=(t,key)=>hash(t.seed+'|wetlands|'+key)
const pick=(t,key,items)=>items[draw(t,key)%items.length]
const birds=['Sela','Wren','Pearl','Linn','Alder','Sorrel','Yarrow','Brim','Cinder','Ash','Quill','Gorse','Honey','Petal','Zephyr','Sylph','Penny','Anise','Teal','Rue','Rueful','Tawny','Fern','Echo','Sable','Opal','Yew','Russet','Rowan','Birch','Cove','Ember','Amber','Minnow','Bramble','Aster','Finch','Glint','Lantern','Clover']
const habits=[
  'Cracks snail shells against a favourite stone.',
  'Makes three low calls before taking wing.',
  'Returns to the same patch of sedge each night.',
  'Steals blue thread to line the nest.',
  'Dances in the shallows when rain arrives.',
  'Leads passing ducklings to the reed beds.',
  'Hides bright buttons under the lily pads.',
  'Holds a feather over the water to lure minnows.',
  'Grabs the longest rushes for the nest.',
  'Steps in the footprints of the bird ahead.'
]
export const wetlands={
  pool:{name:'The silver pool',area:'river',place:'ruins',coast:false},
  narrows:{name:'Lantern bend',area:'ruins',place:'wizard',coast:false},
  rushes:{name:'The low rushes',area:'forest',place:'wizard',coast:false},
  mouth:{name:'Glasswater mouth',area:'river',place:'cottages',coast:false},
  haven:{name:'Juniper inlet',area:'forest',place:'cottages',coast:true},
  quay:{name:'The tidal garden',area:'orchard',place:'farm',coast:true}
}
const routes={reeds:['rushes','pool','narrows','haven'],tide:['quay','mouth','haven','pool']}
const hues={reeds:['#ed8971','#d97748','#efb161','#c96478'],tide:['#6cdbc7','#67c9e7','#72afd7','#b7a4e5']}
const clampSize=x=>clamp(x,.81,1.15)
function addBird(t,f,age,parents=[]){
  const n=++f.serial,id=f.id+'-'+n
  const name=pick(t,id+'-name',birds.filter(s=>!t.wilds.families.some(g=>g.members.some(m=>m.name===s))))
  const inheritance=pick(t,id+'-parents',parents)
  const pigment=inheritance?.pigment||pick(t,id+'-color',hues[f.id])
  const member={id,name,age,parents:parents.map(p=>p.name),
    parentIds:parents.map(p=>p.id),kin:parents.flatMap(p=>[p.id,...(p.parentIds||[])]),
    born:t.time-age,pigment,
    scale:clampSize((inheritance?.scale||1)+(draw(t,id+'-size')%23-11)*.008),
    markings:draw(t,id+'-spots')%5,trust:20+draw(t,id+'-bond')%27,
    habit:pick(t,id+'-habit',habits.filter(a=>!f.members.some(p=>p.habit===a))),
    lifespan:112+draw(t,id+'-lifespan')%78,
    source:parents.length?'Hatched here':'Flew in from the estuary'}
  f.members.push(member)
  f.leadId??=id
  return member
}
// Unpaired birds can settle from outside. Retain two generations of ring
// numbers even after relatives disperse, so siblings never form a pair.
function breedingPair(f){
  const adults=f.members.filter(m=>m.age>=9)
  for(const a of adults)for(const b of adults){
    if(a===b||a.kin.includes(b.id)||b.kin.includes(a.id)||a.kin.some(id=>b.kin.includes(id)))continue
    return [a,b]
  }
  return []
}
function findKeeper(t,f){
  const job=f.id==='reeds'?'Ranger':'Fisher'
  const adults=t.people.filter(p=>p.age>=18&&p.age<72)
  const pool=adults.filter(p=>p.job===job)
  return pick(t,f.id+'-keeper',pool.length?pool:adults.length?adults:t.people)
}
export function ensureWilds(t){
  if(t.wilds?.families?.length===2){
    if(!t.wilds.version){
      for(const f of t.wilds.families)for(const b of f.members){
        b.parentIds=b.parents.map(name=>f.members.find(m=>m.name===name)?.id||'old-'+name)
        b.kin=[...b.parentIds]
      }
      t.wilds.version=1
    }
    return t.wilds
  }
  const w=t.wilds={version:1,families:[],history:[],serial:0,tick:t.tick,lastNews:-99}
  for(const id of ['reeds','tide']){
    const crane=id==='reeds',site=routes[id][Math.floor(day(t)/12)%4]
    const species=crane?pick(t,'crest',['Dawncrested','Ambercrown','Sunveil','Fireplume'])+' crane':
      pick(t,'veil',['Moontrail','Starling','Tideglass','Silkwing'])+' heron'
    const f={id,name:'',species,site,from:site,departed:t.time-2,arrives:t.time-1,journeys:0,
      keeperId:null,activity:'',members:[],serial:0,leadId:null,eggs:0,due:0,
      lastNest:-12,lastThreat:null,refugeUntil:0,sightings:0,lost:0,fledged:0,hatched:0,
      condition:84,food:87,shore:83,fear:0,trust:0,meals:0,cleaned:0,parents:[],
      trace:[],lastCare:-2,log:[],protections:0,reason:'The reeds are quiet.'}
    w.families.push(f)
    const keeper=findKeeper(t,f)
    f.keeperId=keeper.id
    const lead=addBird(t,f,28+draw(t,id+'-age')%31)
    addBird(t,f,21+draw(t,id+'-mate')%24)
    f.name=lead.name+'’s '+(crane?'cranes':'herons')
    if(crane&&season(t)==='Spring'){f.eggs=2;f.due=t.time+2.25;f.parents=f.members.map(m=>m.id);f.lastNest=t.time}
    else if(!crane)addBird(t,f,6,f.members.slice())
    f.trust=meanTrust(f)
    f.activity=f.eggs?'Keeping the eggs warm':'Fishing at the water’s edge'
    note(t,f,'A familiar call',first(keeper)+' named '+lead.name+' after hearing the same call every morning at '+wetlands[site].name+'.')
  }
  return w
}
function note(t,f,title,text,api=null,type='society',extra={}){
  const w=t.wilds
  const entry={id:++w.serial,time:t.time,title,text,herdId:f.id,site:f.site,...extra}
  f.log.unshift(entry);w.history.unshift(entry)
  f.log.length=Math.min(14,f.log.length)
  w.history.length=Math.min(24,w.history.length)
  if(api?.record&&t.time-w.lastNews>1.65){
    const p=t.people.find(a=>a.id===f.keeperId)
    api.record(t,type,title,text,wetlands[f.site].place,p?.id,{landscape:true,herdId:f.id,...extra})
    w.lastNews=t.time
    entry.eventId=t.serial
  }
}
const meanTrust=f=>Math.round(f.members.reduce((n,m)=>n+m.trust,0)/f.members.length)
function affinity(t,f,id,withoutThreat=false){
  const e=t.ecology,loc=wetlands[id],s=season(t)
  const ships=t.harbour?.ships.filter(b=>b.phase==='docked'||b.phase==='inbound').length||0
  const isPool=id==='pool',coast=loc.coast
  const danger=localThreat(t,id)
  const winter=s==='Winter',creek=!coast
  const fish=coast?e.fish*.52+39:e.fish
  // Cranes forage for seeds and invertebrates. Herons compete with fishers
  // for shoals. Upstream pools retain water, while a dam dries lower reeds.
  const cover=coast?64+e.forest*.19:e.forest
  const dam=isPool?e.storage*.22:id==='narrows'?-e.dam*15:0
  const recent=e.scars.filter(sc=>t.time-sc.time<4&&(
    sc.kind==='logging'&&loc.area==='forest'||sc.kind==='flood'&&creek||
    sc.kind==='war'&&loc.area==='orchard')).length
  const noise=id==='quay'?ships*13+(t.harbour?.catch||0)*.38:0
  const shore=clamp(18+cover*.73+dam-e.pollution*(coast?.12:.34)-noise-
    Math.min(recent*9,24)-(creek?Math.max(0,50-e.flow)*.45:0)-(e.flooded&&creek?34:0))
  const food=clamp(f.id==='tide'?fish*.88+shore*.14-(t.harbour?.catch||0)*.48:
    cover*.56+shore*.27+fish*.16-(winter&&creek?18:0))
  const preferred=routes[f.id][Math.floor(day(t)/12)%4]===id
  const preference=preferred?24:0
  const score=food*.48+shore*.52+preference-(danger&&!withoutThreat?81:0)
  return {score,food:Math.round(food),shore:Math.round(shore)}
}
function localThreat(t,id){
  const m=t.monster,loc=wetlands[id]
  if(!m||!m.awake||m.temperament==='sociable'||m.temperament==='curious')return null
  return m.habitat===loc.area||m.habitat==='river'&&!loc.coast?m:null
}
function relocate(t,f,api,reason){
  if(f.arrives>t.time)return false
  const available=Object.keys(wetlands).filter(id=>!t.wilds.families.some(g=>g.site===id&&g!==f))
  const rank=id=>affinity(t,f,id).score
  const target=available.sort((a,b)=>rank(b)-rank(a))[0]
  if(target===f.site||!reason&&rank(target)<rank(f.site)+9)return false
  if(!reason&&(f.eggs||f.members.some(m=>m.age<9)))return false
  const from=f.site
  f.from=from;f.site=target;f.departed=t.time;f.arrives=t.time+3/12;f.journeys++
  f.reason=reason||'The new season brought better feeding grounds.'
  f.refugeUntil=t.time+2
  const nest=f.eggs>0
  if(nest){f.eggs=0;f.due=0;f.parents=[];f.lastNest=t.time}
  const lead=f.members.find(m=>m.id===f.leadId)
  note(t,f,'A flight to '+wetlands[target].name,first(lead)+' led '+f.members.length+' birds from '+wetlands[from].name+'. '+f.reason+(nest?' The clutch was left behind.':''),api,'weather')
  return true
}
function removeBird(t,f,member,title,text,api){
  if(f.members.length<2)return false
  f.members.splice(f.members.indexOf(member),1)
  if(f.leadId===member.id){
    const oldest=f.members.reduce((a,b)=>a.age>b.age?a:b)
    f.leadId=oldest.id
    f.name=oldest.name+'’s '+(f.id==='reeds'?'cranes':'herons')
    text+=' '+oldest.name+' now leads the family.'
  }
  note(t,f,title,text,api)
  return true
}
function caretaker(t,f,keeper,api){
  if(keeper.chamberId||keeper.lifeStop||t.time-f.lastCare<1.5||t.war)return
  const hungry=f.condition<61||f.food<56||season(t)==='Winter'&&f.members.some(m=>m.age<10)
  const canFeed=hungry&&t.food>t.population*2&&t.time>1
  const green=f.shore<54&&t.wood>=23&&t.time>2
  const visits=canFeed||green||f.eggs>0||draw(t,f.id+':visit:'+day(t))%3===0
  if(!visits)return
  f.sightings++;f.lastCare=t.time
  const who=first(keeper)
  for(const m of f.members)m.trust=clamp(m.trust+(canFeed?9:green?6:3))
  if(canFeed){
    t.food--;f.condition=clamp(f.condition+7)
    f.meals++
    api.post?.(t,'upkeep','A meal for '+f.name,{personId:keeper.id})
    note(t,f,'Food on a flat stone',who+' left one measure of food above the waterline. The youngest birds came out first.')
  }else if(green){
    t.wood--
    t.ecology.pollution=round(clamp(t.ecology.pollution-1.4))
    f.shore=clamp(f.shore+6)
    f.cleaned=round(f.cleaned+1.4)
    api.post?.(t,'upkeep','Reed screens for '+f.name,{personId:keeper.id,buildingId:'mill'})
    note(t,f,'A screen of reeds',who+' wove one timber into a shelter. New reeds caught soot before it reached the nest.')
  }else if(f.trust>=65&&f.food>71&&f.id==='tide'&&t.food<4*t.population){
    f.meals++;t.food+=2
    t.ecology.fish=round(clamp(t.ecology.fish-1,10))
    api.post?.(t,'harvest','Shoals marked by '+f.name,{personId:keeper.id})
    note(t,f,'A flash of silver',who+' followed the herons to a passing shoal. The fishers brought two extra meals home.')
  }
}
function disturb(t,f,keeper,api,m){
  f.lastThreat=m.id
  const ward=t.wardUntil>t.time
  const guard=ward||(!t.war&&!keeper.chamberId&&draw(t,f.id+':rescue:'+m.id)%100<f.trust*.71)
  const lead=f.members.find(b=>b.id===f.leadId)
  const monster={wildMonster:m.kind,wildName:m.name}
  if(guard){
    f.protections++
    f.fear=clamp(f.fear+7)
    for(const b of f.members)b.trust=clamp(b.trust+4)
    note(t,f,'A shelter for '+lead.name,(ward?'The town’s ward shone over the reeds. ':first(keeper)+' kept watch in the shallows. ')+m.name+' turned aside and the flock stayed.',api,ward?'magic':'society',monster)
    return
  }
  f.condition=clamp(f.condition-9)
  f.fear=clamp(f.fear+47)
  let loss=''
  const youngest=f.members.reduce((a,b)=>a.age<b.age?a:b)
  if(f.members.length>2&&['dragon','wolf','spider'].includes(m.species)&&
    (youngest.age<10||draw(t,f.id+':hunt:'+m.id)%100<37)){
    f.lost++;f.members.splice(f.members.indexOf(youngest),1)
    if(youngest.id===f.leadId)f.leadId=f.members[0].id
    loss=' '+youngest.name+' was lost in the rushes.'
  }
  note(t,f,'Alarm in the reeds',m.name+' swept through '+wetlands[f.site].name+'. '+lead.name+' sounded a warning.'+loss,api,'society',monster)
  relocate(t,f,api,'The family fled from '+m.name+'.')
}
function dawn(t,f,keeper,api){
  const e=t.ecology
  const ecology=affinity(t,f,f.site)
  f.shore=ecology.shore;f.food=ecology.food
  const n=f.members.length
  const target=f.food*.53+f.shore*.47-f.fear*.21-
    Math.max(0,n-3)*4+(t.harvestUntil>t.time?9:0)-(t.weather==='Storm'?9:0)
  f.condition=clamp(Math.round(f.condition*.66+target*.34))
  f.fear=clamp(f.fear-12)
  // Nesting birds clean reed beds but take fish. The catch and water quality
  // then feed into the harbour and the next morning's carrying capacity.
  const filtered=Math.min(e.pollution,(f.condition>52?.065:.027)*n)
  f.cleaned=round(f.cleaned+filtered);e.pollution=round(clamp(e.pollution-filtered))
  if(f.id==='tide')e.fish=round(clamp(e.fish-.093*n,10))
  else if(f.condition>=60&&season(t)!=='Winter')e.forest=round(clamp(e.forest+.036*n,17))
  for(const m of f.members){
    m.age=Math.max(0,Math.floor(t.time-m.born+1e-7))
    if(f.fear>20)m.trust=clamp(m.trust-2)
    if(m.age===9){f.fledged++;note(t,f,'First flight',m.name+' circled the inlet with the adults for the first time.',api)}
  }
  const departing=f.members.find(m=>m.age>=m.lifespan)
  if(departing)removeBird(t,f,departing,'One last crossing',departing.name+' did not return from the long flight over the estuary.',api)
  else if(f.condition<42&&n>2||n>=4&&f.members.some(m=>m.age>=18&&m.parents.length)){
    const leaving=f.members.find(m=>m.age>=18&&m.parents.length)||f.members.at(-1)
    if(leaving.age>=9)removeBird(t,f,leaving,'A new territory',leaving.name+' flew beyond the harbour in search of a reed bed of their own.',api)
  }
  if(!breedingPair(f).length&&f.members.length<5){
    const arriving=addBird(t,f,17+draw(t,'flyer'+f.serial)%28)
    note(t,f,'An unfamiliar call',arriving.name+' followed the dawn chorus in from the estuary and stayed with '+f.name+'.',api)
  }
  caretaker(t,f,keeper,api)
  if(f.eggs&&t.time>=f.due){
    const parents=f.members.filter(m=>f.parents.includes(m.id))
    const chicks=[]
    for(let i=0;i<f.eggs&&f.members.length<5;i++){
      if(f.condition<38||i>0&&f.condition<58)break
      chicks.push(addBird(t,f,0,parents))
    }
    if(chicks.length){
      f.hatched+=chicks.length
      const names=chicks.map(c=>c.name).join(' and ')
      note(t,f,'New feathers at '+wetlands[f.site].name,first(keeper)+' found '+names+' tucked into the lining of the nest. '+(chicks.length>1?'Their calls are':'The call is')+' barely louder than the grass.',api)
    }else note(t,f,'An empty nest','Cold water and scarce food spoiled the clutch. '+first(keeper)+' found the eggs still quiet at dawn.',api)
    f.eggs=0;f.parents=[];f.due=0
  }
  const adults=breedingPair(f)
  if(!f.eggs&&season(t)!=='Winter'&&f.condition>=52&&f.members.length<4&&adults.length>=2&&
    t.time-f.lastNest>=13&&f.fear<35&&!e.flooded&&t.time>=f.arrives){
    f.lastNest=t.time; f.due=t.time+(f.id==='reeds'?3:4)
    f.parents=adults.slice(0,2).map(p=>p.id)
    f.eggs=1+Number(f.condition>72&&f.members.length<4)
    note(t,f,'Nest building',adults[0].name+' and '+adults[1].name+' have lined a nest with soft rushes. '+f.eggs+(f.eggs===1?' egg rests':' eggs rest')+' inside.')
  }
  f.trace.push({time:t.time,n:f.members.length,food:f.food,shore:f.shore,condition:f.condition,site:f.site})
  if(f.trace.length>24)f.trace.shift()
}
export function wildStep(t,hour,api={}){
  const w=ensureWilds(t)
  if(w.tick===t.tick)return
  w.tick=t.tick
  for(const f of w.families){
    let keeper=t.people.find(p=>p.id===f.keeperId)
    if(!keeper){
      keeper=findKeeper(t,f)
      f.keeperId=keeper.id
      for(const m of f.members)m.trust=Math.floor(m.trust*.53)
      note(t,f,'A new keeper',keeper.name+' took over the old walking route. The flock still keeps its distance.',api)
    }
    const m=localThreat(t,f.site)
    if(m&&f.lastThreat!==m.id&&f.arrives<=t.time)disturb(t,f,keeper,api,m)
    if(hour===6)dawn(t,f,keeper,api)
    if(f.refugeUntil<=t.time&&f.arrives<=t.time){
      const flooded=t.ecology.flooded&&!wetlands[f.site].coast
      if(flooded)relocate(t,f,api,'The flood covered their old reed bed.')
      else if(hour===8&&f.shore<41)relocate(t,f,api,'The old bank could no longer shelter the flock.')
      else if(hour===8&&day(t)%12<3)relocate(t,f,api)
    }
    f.trust=meanTrust(f)
    f.activity=t.time<f.arrives?'Flying to '+wetlands[f.site].name:
      t.weather==='Storm'?'Sheltering among the reeds':hour>=20||hour<6?'Roosting in the shallows':
      f.fear>30?'Watching for danger':f.eggs?'Keeping the eggs warm':
      f.members.some(m=>m.age<6)?'Feeding the chicks':f.id==='reeds'?'Gleaning seeds and water snails':'Watching for minnows'
  }
}
