// The three guilds are private cooperatives. They bid for commissions in
// guild marks. Their books never debit the city ledger or a citizen's purse.
// Read-only town inputs and a separate seeded draw preserve v4 replays.
const houses={
  ridge:{
    names:['The Gilt Meridian','The Lantern Atlas','The Book of Hours','The House of Polaris','The Moon Dial'],
    starts:26,close:22,material:'silver leaf',
    jobs:['Scholar','Mage','Priest','Bard','Ranger','Healer','Smith','Mason','Carpenter'],
    objects:['star atlas','tide almanac','orrery','lunar dial','wind chart','illuminated book'],
    motions:['Grinding a lens','Binding the new folios','Setting the brass sight','Painting a constellation','Tracing the meridian'],
    motif:['frost flower','moonrise','solstice','seven stars','cloud sea','comet'],
    tones:[0x598cba,0xe4b956,0x754d91,0x227f82,0x26427b,0xa84835]
  },
  west:{
    names:['The Golden Shuttle','The Dyers’ Crown','The Indigo Loom','The Marigold Thread','The Copper Bobbin'],
    starts:39,close:20,material:'dyes',
    jobs:['Weaver','Herbalist','Beekeeper','Brewer','Healer','Farmer','Bard','Miller'],
    objects:['guild banner','silk mantle','festival canopy','tapestry','damask sail','brocade quilt'],
    motions:['Threading the loom','Testing a dye bath','Winding bobbins','Pinning the pattern','Finishing a selvedge'],
    motif:['honeycomb','foxglove','reed beds','winter roses','willow bough','spring water'],
    tones:[0xb83642,0x5264b8,0x287165,0xc19132,0xb74871,0x573e88]
  },
  east:{
    names:['The Brass Scales','The Customs House','The House of Keys','The Wayfarers’ Exchange','The Red Seal'],
    starts:46,close:20,material:'cargo fittings',
    jobs:['Merchant','Carpenter','Fisher','Smith','Woodcutter','Mason','Miller','Innkeeper'],
    objects:['cedar strongbox','balance scales','spice cabinet','caravan seal','ivory compass','travelling chest'],
    motions:['Weighing a shipment','Sealing the manifest','Recording the tally','Checking the rigging','Loading a crate'],
    motif:['eastern road','river bend','open sea','three hills','harvest moon','ancient gate'],
    tones:[0xa64d2e,0x248476,0xb59043,0x6f3781,0x775538,0x5283a1]
  }
}
export const guildIds=Object.keys(houses)
const district=id=>String(id).replace(/^guild-/,'')
const resident=(t,id)=>t.people.find(p=>p.id===id)
const first=m=>m.name.split(' ')[0]
const relation=(p,id)=>p?.relations?.find(r=>r.id===id)?.type
function number(key){
  let n=2166136261
  for(const c of key)n=Math.imul(n^c.charCodeAt(0),16777619)
  n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15
  return n>>>0
}
const draw=(g,key)=>number(g.key+'|'+key)
const pick=(g,key,array)=>array.length?array[draw(g,key)%array.length]:undefined
export function guildClock(town,id){
  const t=town.time
  const work=id==='west'?(town.workshops?.made?.cloth??0)*1.48:
    id==='east'?(town.region?.deliveries??0)*.5+(town.harbour?.deliveries??0):
    (town.workshops?.receipts??0)*.18+(town.harbour?.visits??0)
  return .73*t+Math.min(.31*t,.22*work)+Math.min(.19*t,.23*Math.max(0,(town.capacity??40)-40))
}
function charter(t,id){
  const h=houses[id],key=t.seed+'|guild|'+id
  return {id,key,name:pick({key},'title',h.names),opens:h.starts,close:h.close,material:h.material,
    open:false,since:null,rank:0,members:[],present:[],history:[],exhibits:[],work:null,
    account:{capital:24,received:0,supplies:0,stipends:0,fittings:0,grants:0,balance:24},
    clients:{},patrons:[],lastGrant:0,completed:0,late:0,graduated:0,serial:0,lessons:0,heir:null,retired:0}
}
function log(t,g,title,text,...people){
  const row={time:t.time,id:++g.serial,title,text,people:people.filter(Boolean).map(p=>p.id)}
  g.history.unshift(row)
  if(g.history.length>18)g.history.pop()
  for(const person of people)if(person){
    person.memory=row.id
    person.last=text
  }
}
export function ensureGuilds(t){
  if(!t.guilds)t.guilds={lastTick:t.tick,version:1}
  for(const id of guildIds){
    if(t.guilds[id])continue
    const g=t.guilds[id]=charter(t,id)
    if(guildClock(t,id)>=g.opens)open(t,g,(8+t.tick*2)%24)
  }
  return t.guilds
}
export function restoreGuilds(t,replay,memoryCode){
  if(t.guilds)return t.guilds
  if(t.chronicle?.version===4&&t.time>=20&&Array.isArray(t.chronicle.choices)){
    const code=memoryCode(t)
    const restored=code&&replay(t.seed,t.name,code)
    if(restored?.guilds&&restored.tick===t.tick&&restored.rng===t.rng&&restored.serial===t.serial&&
      restored.population===t.population&&restored.people.every((p,i)=>p.id===t.people[i]?.id&&p.name===t.people[i].name)){
      t.guilds=restored.guilds
    }
  }
  return ensureGuilds(t)
}
export function guildRoster(t,id){
  return t.guilds?.[district(id)]?.present||[]
}
export function guildOf(t,personId){
  if(!t.guilds)return null
  for(const id of guildIds)if(t.guilds[id]?.present.some(row=>row.id===personId))return id
  return null
}
export function guildMember(t,id){
  if(!t.guilds)return null
  for(const key of guildIds){
    const guild=t.guilds[key],member=guild?.members.find(m=>m.id===id)
    if(member)return {guild,member}
  }
  return null
}
const available=(t,p,hour)=>{
  if(!p||p.age<18||p.chamberId||p.flightId||p.insideId||p.gatherStop||p.lifeStop)return false
  if(/Asleep at home|at the tower$|at the bridge$|by the gate$|Standing watch|night watch/.test(p.activity))return false
  if(hour>=10&&hour<20&&t.harbour?.workers?.some(w=>w.personId===p.id))return false
  return !t.depths?.locals?.some(group=>group.chamberId&&group.memberIds.includes(p.id))
}
function admit(t,g,hour){
  const pref=houses[g.id].jobs
  const candidates=t.people.filter(p=>p.age>=18&&!guildMember(t,p.id)&&
    !guildIds.some(id=>t.guilds[id]?.patrons?.some(m=>m.id===p.id)))
  const ranked=candidates.map(p=>{
    const preference=pref.indexOf(p.job)
    const prior=t.workshops?.artisans?.[p.id]?.batches||0
    const goodAt=preference<0?0:28-preference*2
    const gifted=g.id==='ridge'&&p.lore?.school==='Starlore'?7:0
    const trained=Math.min(5,Math.floor(Math.sqrt(prior)))
    const score=goodAt+gifted+trained+(available(t,p,hour)?9:0)+draw(g,'choice'+p.id)%12
    return {p,score}
  }).sort((a,b)=>b.score-a.score||a.p.id-b.p.id)
  while(g.members.length<7&&ranked.length){
    const {p}=ranked.shift()
    const role=!g.members.some(m=>m.role==='Master')?'Master':
      g.members.filter(m=>m.role==='Journeyman').length<2?'Journeyman':'Apprentice'
    const skill=(role==='Master'?66:role==='Journeyman'?37:3)+draw(g,'skill'+p.id)%13
    const member={id:p.id,name:p.name,job:p.job,role,skill,since:t.time,xp:0,visits:0,pieces:0,stipend:0,lessons:0,pupils:0,
      tutorId:null,tutor:null,trust:0,clashes:0,last:null,mark:null}
    g.members.push(member)
    if(t.time!==g.since)log(t,g,'A place at the bench',p.name+' joined '+g.name+' as '+(role==='Apprentice'?'an apprentice':'a '+role.toLowerCase())+'.',member)
  }
}
function succession(t,g,hour){
  const away=g.members.filter(m=>!resident(t,m.id))
  if(!away.length&&g.members.length>=7)return
  g.members=g.members.filter(m=>resident(t,m.id))
  for(const m of away){
    if(m.role==='Master'){
      const successor=[...g.members].sort((a,b)=>b.skill-a.skill||b.pieces-a.pieces)[0]
      if(successor){
        successor.role='Master'
        g.heir={name:m.name,id:m.id,successor:successor.id,time:t.time}
        log(t,g,'The tools change hands',m.name+' left the keys to '+successor.name+'. Their first joint commission will carry both marks.',successor,m)
      }
    }else log(t,g,'A farewell at the hall',m.name+' left after working '+m.visits+' shifts and helping to finish '+m.pieces+' pieces.',m)
    g.retired++
  }
  admit(t,g,hour)
}
function attend(t,g,hour){
  g.present=[]
  if(hour<8||hour>=g.close)return
  const cfg=houses[g.id]
  const busy=g.members.filter(m=>available(t,resident(t,m.id),hour))
  // Offer apprentices a turn, even when all the senior members are free.
  const order=m=>(m.role==='Master'?30:m.role==='Apprentice'?5:7)+draw(g,'rota'+Math.floor(t.tick/12)+'-'+m.id)%10
  busy.sort((a,b)=>order(b)-order(a))
  for(const m of busy.slice(0,5)){
    const i=g.present.length
    const activity=g.id==='ridge'&&hour>=18&&i===0?'Sight reading at the telescope':cfg.motions[i]
    g.present.push({id:m.id,activity,role:m.role,skill:m.skill})
  }
}
function open(t,g,hour){
  g.open=true;g.since=t.time
  admit(t,g,hour)
  attend(t,g,hour)
  const leader=g.members[0]
  log(t,g,'A new charter',(leader?.name||'The founders')+' opened '+g.name+' with a purse of 24 guild marks.',leader)
}
export function guildStep(t,hour=(8+t.tick*2)%24){
  const all=t.guilds||ensureGuilds(t)
  if(all.lastTick===t.tick)return
  all.lastTick=t.tick
  for(const id of guildIds){
    const g=all[id]
    if(!g.open){
      if(guildClock(t,id)<g.opens)continue
      open(t,g,hour)
    }else{
      if(hour===8)sponsor(t,g)
      succession(t,g,hour)
      attend(t,g,hour)
    }
    if(g.present.length)shift(t,g,hour)
  }
}
function shift(t,g,hour){
  const crew=g.present.map(row=>g.members.find(m=>m.id===row.id))
  for(const m of crew)m.visits++
  if(!g.work)commission(t,g)
  const w=g.work
  if(w.progress>=w.goal&&impeded(t,g,w))return
  const clash=hour===10||hour===16?train(t,g,crew,w):false
  const cloudy=g.id==='ridge'&&hour>=18&&/rain|storm|fog|snow/i.test(t.weather)
  const trained=crew.some(m=>m.trust>=6&&crew.some(c=>c.id===m.tutorId))
  const rivals=crew.some(m=>m.trust<0&&crew.some(c=>c.id===m.tutorId))
  const weather=cloudy?2:g.id==='west'&&t.ecology?.pollution>56?1:0
  let progress=0
  for(const [i,m] of crew.entries()){
    const value=2+Math.floor(m.skill/25)+g.rank
    if(!clash){
      w.crew[m.id]=(w.crew[m.id]||0)+value
      progress+=value
    }
    m.xp++
    if(m.xp%11===0&&m.skill<99)m.skill++
    g.present[i].skill=m.skill
  }
  if(!clash){
    const bonus=trained?3:rivals?-2:0
    w.progress=Math.min(w.goal,w.progress+Math.max(1,progress+bonus-weather))
    if(trained||crew.some(m=>m.mark))w.good++
  }
  if(w.progress>=w.goal&&!impeded(t,g,w))deliver(t,g,w)
}
function impeded(t,g,w){
  const block=t.war?.neighborId===w.patron.id?'A border closure':
    /storm/i.test(t.weather)&&g.id==='east'?'A storm at the quay':''
  if(!block)return false
  if(!w.held){
    w.held=block
    log(t,g,'A shipment held back',block+' has delayed the '+w.title+' for '+w.patron.name+'.')
  }
  w.delay++
  for(const row of g.present)row.activity='Guarding the consignment'
  return true
}

function pay(g,account,amount){
  g.account[account]+=amount
  g.account.balance-=amount
}
// Established companies fund private studios. Their former apprentices
// return as buyers, leaving a place at the bench for the next generation.
function sponsor(t,g){
  if(g.rank!==3||t.time-g.lastGrant<24||t.time-g.since<75||g.account.balance<72)return
  const active=g.members.filter(m=>m.mark&&m.role==='Journeyman'&&m.pieces>=10&&resident(t,m.id))
  const candidate=active.sort((a,b)=>b.skill-a.skill||b.pieces-a.pieces)[0]
  if(!candidate)return
  const person=resident(t,candidate.id)
  const home=t.buildings.find(b=>b.id===person.homeId)?.name||t.name
  pay(g,'grants',56)
  g.lastGrant=t.time
  g.members=g.members.filter(m=>m.id!==candidate.id)
  g.patrons.unshift({id:candidate.id,name:candidate.name,mark:candidate.mark,time:t.time,site:home})
  if(g.patrons.length>5)g.patrons.pop()
  log(t,g,'A bench of their own',candidate.name+' took a grant of 56 marks to accept orders at '+home+'. The guild can take another apprentice.',candidate)
}
function commission(t,g){
  const cfg=houses[g.id],n=g.completed
  const buyers=(t.region?.neighbors||[]).filter(b=>b.id!==t.war?.neighborId)
  const captain=pick(g,'ship'+n,t.harbour?.ships?.filter(s=>s.visits)||[])
  const foreign=buyers.length&&pick(g,'buyer'+n,buyers)
  const local=n%5===4&&g.patrons?.find(p=>resident(t,p.id))
  const patron=local?{name:local.name,site:local.site,id:'alum-'+local.id}:g.id==='east'&&captain&&n%2===0?
    {name:'Captain '+captain.captain.name,site:captain.name,id:captain.id}:foreign?
    {name:foreign.name,site:foreign.landmark,id:foreign.id}:{name:'Travelling merchants',site:'the coast road',id:'road'}
  const maker=g.members.find(m=>m.id===g.present[0].id)
  const craft=pick(g,'shape'+n,cfg.objects)
  const chance=draw(g,'pattern'+n)
  const sign=Object.values(t.lore?.creatures||{}).filter(b=>b.visits)
  const beast=t.monster||pick(g,'wild'+n,sign)
  const ties=beast&&resident(t,maker.id)?.lore?.bonds?.[beast.kind]
  const heirloom=t.lives?.people?.[maker.id]?.heirloom
  const source=g.id==='west'?'ridge':g.id==='east'?'west':'east'
  const gift=t.guilds[source]?.exhibits[0]
  let motif=pick(g,'design'+n,cfg.motif),inspiration=''
  let color=pick(g,'tone'+n,cfg.tones)
  if(local){
    inspiration=first(local)+' returned to the guild with an order for the new studio. The old mark, '+local.mark+', is part of the design.'
  }else if(gift&&n%4===3){
    color=gift.color
    inspiration=first(maker)+' kept the colours of '+gift.creator+'’s '+gift.title+' in the new pattern.'
  }else if(beast&&(t.monster||chance%3===0)){
    motif=beast.name
    inspiration=first(maker)+(ties?.score<0?' carved a ward against ':' chose the likeness of ')+beast.name+' for the seal.'
  }else if(heirloom&&chance%4===1){
    inspiration=first(maker)+' copied a detail from '+heirloom.token+', the keepsake first owned by '+heirloom.founder+'.'
  }
  const title=motif[0].toUpperCase()+motif.slice(1)+' '+craft
  const repeat=g.clients[patron.id]||0
  const cost=5+g.rank+chance%4
  const premium=Math.min(6,repeat)+(foreign?.id===patron.id?Math.max(0,Math.floor(foreign.relation/33)):0)
  const goal=270+(chance%5)*23+g.rank*52
  const price=cost+13+g.rank*3+premium
  // Patron supplies materials directly if the guild has spent its reserve.
  const expense=Math.min(cost,g.account.balance)
  pay(g,'supplies',expense)
  const deadline=t.time+4.5+g.rank*.5
  g.work={number:n+1,title,color,patron,price:price-cost+expense,cost:expense,goal,progress:0,deadline,
    since:t.time,creator:maker.name,creatorId:maker.id,inspiration,crew:{},good:0,delay:0,held:'',repeat,
    lineage:g.heir?.successor===maker.id?g.heir.name:null}
  if(g.work.lineage)g.heir=null
  log(t,g,repeat?'A returning patron':'The next commission',
    patron.name+' commissioned “'+title+'” from '+maker.name+' for '+patron.site+'.'+(inspiration?' '+inspiration:''),maker)
}
function train(t,g,crew,work){
  const pupils=crew.filter(m=>m.role==='Apprentice')
  if(!pupils.length)return
  const pupil=pupils.sort((a,b)=>a.lessons-b.lessons)[0]
  const mentor=crew.find(m=>m.id===pupil.tutorId)||crew.filter(m=>m.skill>pupil.skill&&m.role!=='Apprentice').sort((a,b)=>b.skill-a.skill)[0]
  if(!mentor)return
  const patient=resident(t,mentor.id),tie=relation(patient,pupil.id)
  const known=pupil.tutorId===mentor.id
  // The last teacher is remembered even if a substitute covers a shift.
  if(!pupil.tutorId||!g.members.some(m=>m.id===pupil.tutorId)){
    pupil.tutorId=mentor.id;pupil.tutor=mentor.name
    pupil.trust=tie==='Rival'?-4:tie?3:0
    log(t,g,'A first lesson',mentor.name+' took '+pupil.name+' on as an apprentice. '+(tie==='Rival'?'Their old quarrel followed them to the bench.':tie?'Their family and friends already knew the pair.':'It was their first chance to work together.'),mentor,pupil)
  }
  const pair=draw(g,'lesson'+pupil.id+'-'+pupil.lessons)
  const friction=pupil.trust<0?4:tie==='Rival'?7:patient?.trait==='Proud'?13:22
  const row=g.present.find(r=>r.id===pupil.id)
  row.otherId=mentor.id
  g.present.find(r=>r.id===mentor.id).otherId=pupil.id
  pupil.lessons++;mentor.pupils++;g.lessons++
  if(pair%friction===0){
    pupil.clashes++;pupil.trust=Math.max(-6,pupil.trust-2)
    work.delay++
    log(t,g,'A spoiled pattern',first(pupil)+' disagreed with '+mentor.name+' over the finish on the '+work.title+'. Starting the piece again cost them a shift.',pupil,mentor)
    return true
  }
  const before=pupil.trust
  pupil.trust=Math.min(12,before+(known?2:1))
  pupil.skill+=2+(known?1:0)
  if(before<6&&pupil.trust>=6){
    log(t,g,tie==='Rival'?'A truce at the workbench':'Working in step',
      mentor.name+' passed the finishing tools to '+first(pupil)+'. The pair now work faster when they share a shift.',mentor,pupil)
  }
  if(pupil.skill>=41){
    pupil.role='Journeyman';row.role=pupil.role
    g.graduated++
    pupil.mark=pick(g,'mark'+pupil.id,['a split sun','twin leaves','a spiral shell','three stars','a winged key','a little fox'])
    log(t,g,'A maker’s mark',pupil.name+' earned the right to sign pieces with '+pupil.mark+'. '+mentor.name+' witnessed the first impression.',pupil,mentor)
  }
  return false
}
function deliver(t,g,w){
  const makers=Object.keys(w.crew).map(id=>g.members.find(m=>m.id===+id)).filter(Boolean).sort((a,b)=>w.crew[b.id]-w.crew[a.id])
  const lead=makers[0]||g.members[0]
  const late=t.time>w.deadline
  const average=makers.reduce((sum,m)=>sum+m.skill,0)/Math.max(1,makers.length)
  const score=average+Math.min(24,w.good)+(draw(g,'finish'+g.completed)%17)-Math.min(30,w.delay*3)
  const grade=score>=86?3:score>=51?2:1
  const price=w.price+(grade-1)*4-(late?7:0)
  const buyer=w.patron
  g.account.received+=price
  g.account.balance+=price
  g.clients[buyer.id]=(g.clients[buyer.id]||0)+1
  const pool=Math.floor((price-w.cost)*.5)
  const share=makers.length?Math.floor(pool/makers.length):0
  let used=0
  for(const [i,m] of makers.entries()){
    const paid=share+(i<pool%makers.length?1:0)
    m.stipend+=paid;m.pieces++;used+=paid
  }
  pay(g,'stipends',used)
  g.completed++
  if(late)g.late++
  const mark=lead.mark?' The maker stamped '+lead.mark+' underneath.':''
  const item={title:w.title,grade,price,color:w.color,creator:lead.name,creatorId:lead.id,
    patron:buyer.name,delivered:t.time,late,source:w.inspiration,lineage:w.lineage}
  g.exhibits.unshift(item)
  if(g.exhibits.length>6)g.exhibits.pop()
  const story=w.lineage?' It carries the former master’s second mark, in honour of '+w.lineage+'.':mark
  log(t,g,late?'A delayed delivery':grade===3?'A masterpiece travels':'A commission fulfilled',
    lead.name+' finished the '+w.title+' for '+buyer.name+'. The guild received '+price+' marks'+(late?' after a 7 mark penalty.':'.')+story,...makers)
  // Training and paid improvements are the only ways to accelerate later work.
  const fee=[12,33,66][g.rank]
  if(fee&&g.completed>=[2,6,13][g.rank]&&g.account.balance>=fee+8){
    pay(g,'fittings',fee)
    g.rank++
    log(t,g,['','The first fittings','New instruments','A charter renewed'][g.rank],
      'The guild spent '+fee+' marks on '+['','a set of fitted benches','specialist tools for the workshop','the finest equipment for the hall'][g.rank]+'. Each shift can now produce more.',lead)
  }
  g.work=null
}
