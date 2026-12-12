// The underground is part of a town save. Routes, injuries, names, relic
// ownership and unfinished work survive a reload without a separate clock.
import {passJunctions} from './cavernGraph.js'
const routes = {
  gate:['font','garden','heart'], font:['gate','archive'], archive:['font','orrery'],
  orrery:['archive','vault','heart'], vault:['orrery','garden'], garden:['vault','gate'],
  heart:['gate','orrery'],
}
const rooms = {
  gate: {
    names:['The Pilgrim Stair','The Bell Stair','The Lantern Descent'], job:'Guard', danger:1,
    text:'Hundreds of footprints wear a groove through pale stone. A lantern burns in the alcove where explorers leave their names.',
    hazard:'Shifting steps', work:'reset a loose step and traced the old trail marks',
    relic:['The Wayfarer’s Lamp','A flame cradled in yellow glass. Its light bends towards firm ground.','Reduces injury from underground mishaps by 4.'],
  },
  font: {
    names:['The Turquoise Font','The Silver Spring','The Moonwell'], job:'Healer', danger:2,
    text:'A spring wells up through the mosaic. The tiles beneath the clear water are set out in the shape of a key.',
    hazard:'Rising water', work:'diverted the spring to expose a map beneath the pool',
    relic:['Dewglass Chalice','A single drop of clear water hangs forever above its rim.','Restores 1 favour at dawn.'],
  },
  archive: {
    names:['The Drowned Archive','The Sunken Stacks','The Flooded Library'], job:'Mage', danger:3,
    text:'A stream winds between shelves of stone. A hidden passage opens only for someone who knows the library seal.',
    hazard:'Collapsing shelves', work:'copied the library seal from a page of hammered tin',
    relic:['The Book of Weights','Its ink changes whenever a merchant makes an honest sale.','Earns 2 gold each dawn from fairer market weights.'],
  },
  orrery: {
    names:['The Star Engine','The Celestial Clock','The Court of Planets'], job:'Mage', danger:4,
    text:'Seven brass worlds turn overhead. The missing constellation is divided between the archive and the vault.',
    hazard:'Spinning brass rings', work:'set the brass planets in their proper courses',
    relic:['The North Star','A sliver of clear crystal that never loses sight of the sky.','Restores 2 favour at dawn.'],
  },
  vault: {
    names:['The Gilded Vault','The Mint of Kings','The Bronze Treasury'], job:'Guard', danger:3,
    text:'Coins are fused to the floor in the shape of a constellation. A brass lock bears the imprint of a leaf.',
    hazard:'Sliding stone doors', work:'found a small constellation pressed into the oldest coins',
    relic:['Copper Cicada','An intricate clockwork insect that sings above a vein of copper.','Reveals 1 ore at dawn every other day.'],
  },
  garden: {
    names:['The Glass Garden','The Crystal Orchard','The Garden of Echoes'], job:'Ranger', danger:2,
    text:'Pale leaves ring like little bells. The roots of the oldest tree wind around the door to the treasury.',
    hazard:'Brittle crystal branches', work:'untangled the living roots around a bronze door',
    relic:['The Orchard Knot','A twisted root with translucent leaves that smell of apples.','Adds 2 food to the stores at dawn.'],
  },
  heart: {
    names:['The Elder Heart','The First Hearth','The Heart of Stone'], job:'Bard', danger:5,
    text:'A low steady rhythm echoes beneath the whole valley. The central stone answers only when all seven brass worlds are aligned.',
    hazard:'A tremor deep below', work:'matched the beating of the central stone to a song from the surface',
    relic:['The First Ember','The light of a hearth older than the town, carried home in a little clay jar.','Raises happiness by 1 and earns 2 gold at dawn.'],
  },
}
const seals={archive:['font'],vault:['garden'],orrery:['archive','vault'],heart:['orrery']}
const familyNames='Duskwood Rill Starfall Saltwind Foxthorn Rook Flint Ashen Hollow Windward Bramble Cinder Wyll Dawnflow Brass Oakfall Moonwell Cairn Greywing Hartlock Birchwood Goldleaf Crag Frost Vale'.split(' ')
const traits=['Bold','Patient','Loyal','Curious','Gentle','Meticulous','Wry','Daring','Restless','Kind']
const classes=[['Guard','Ranger','Mage'],['Ranger','Healer','Bard'],['Guard','Mage','Healer'],['Bard','Ranger','Guard']]
const origins=[
  'Learned to read by tracing the names on old milestones.',
  'Once took a wrong turn in the hills and came home with a map of the stars.',
  'Keeps a pebble from every river crossed on foot.',
  'Was raised on stories of a valley hidden beneath the ground.',
  'Joined the guild after guiding three lost pilgrims home through a storm.',
  'Still carries a battered notebook from the first expedition.',
]
const purposes=['Wants to hear the oldest song in the valley.','Collects broken compasses.','Hopes to open a school for young explorers.','Dreams of mapping the hidden roads.','Sends letters home after every expedition.','Is searching for a lost family seal.']
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const first=p=>p.name.split(' ')[0]
const inText=name=>name.replace(/^The /,'the ')
const hash=s=>{
  let h=2166136261
  for(const c of String(s)) h=Math.imul(h^c.charCodeAt(0),16777619)
  h=Math.imul(h^h>>>16,0x7feb352d)
  h=Math.imul(h^h>>>15,0x846ca68b)
  return (h^h>>>16)>>>0
}
const draw=(t,key)=>hash(t.seed+':under:'+key)
const pick=(t,key,list)=>list[draw(t,key)%list.length]
const room=(t,id)=>t.depths.chambers.find(c=>c.id===id)
const crew=(t,p)=>p.memberIds.map(id=>t.depths.heroes.find(h=>h.id===id)).filter(Boolean)
const owns=(t,id)=>t.depths.relics.some(r=>r.chamberId===id)
const inhabitants=(t,p)=>p.memberIds.map(id=>t.people.find(h=>h.id===id)).filter(Boolean)

function log(t,title,text,chamberId,party,hero) {
  const d=t.depths
  const note={id:++d.serial,time:t.time,title,text,chamberId,partyId:party?.id ?? null,heroId:hero?.id ?? null}
  d.history.unshift(note)
  if(d.history.length>48)d.history.pop()
  if(hero) {
    hero.memory=text
    hero.history.unshift(note)
    if(hero.history.length>5)hero.history.pop()
  }
}

function openDoors(t,party=null) {
  const d=t.depths
  for(const c of d.chambers) {
    const missing=(seals[c.id]||[]).map(id=>room(t,id)).filter(ch=>!ch.explored)
    c.requirement=missing.length?'Explore '+missing.map(ch=>ch.name).join(' and ')+'.':'Open passage'
    if(!missing.length && !c.unlocked) {
      c.unlocked=true
      if(party)log(t,'A seal gives way',party.name+' opened the way to '+inText(c.name)+' by completing the survey of '+inText(room(t,party.chamberId).name)+'.',c.id,party)
    }
  }
}

export function ensureDepths(t) {
  if(t.depths?.chambers?.length===7) return t.depths
  const d=t.depths={chambers:[],heroes:[],relics:[],history:[],locals:[],trails:{},
    serial:0,lastHero:0,lastSurvey:0,nextSurvey:t.tick+12,visits:0,recoveries:0,failures:0}
  for(const [id,info] of Object.entries(rooms)) {
    const name=String(t.seed)==='1234'?info.names[0]:pick(t,id+'-name',info.names)
    const danger=clamp(info.danger+(draw(t,id+'-risk')%4===0?-1:0),1,5)
    d.chambers.push({id,name,description:info.text,links:[...routes[id]],unlocked:false,explored:false,
      visits:0,danger,treasure:info.relic[0],progress:0,occupants:[],hazard:info.hazard,
      specialist:info.job,activity:'Undisturbed',lastVisit:null,recovered:false})
  }
  openDoors(t)
  log(t,'A flame below the stair','A light still burns at '+inText(room(t,'gate').name)+'. A worn survey lists seven relics, with no safe route marked between them.','gate')
  // Older saves may have parties already inside the former single-room ruins.
  for(const party of t.heroes) {
    const exploring=party.status==='Exploring'
    enlist(t,party,true)
    if(exploring)startDelve(t,party)
  }
  return d
}

function befriend(t,h,p,change) {
  if (!p) return
  let tie=h.relations.find(r=>r.id===p.id)
  if (!tie) {
    tie={id:p.id,name:p.name,score:0,type:'Acquaintance'}
    h.relations.push(tie)
  }
  tie.score=clamp(tie.score+change,-100,100)
  tie.type=tie.score>=57?'Confidant':tie.score>=26?'Friend':tie.score<0?'Rival':'Acquaintance'
  p.heroRelations ??= []
  let back=p.heroRelations.find(r=>r.id===h.id)
  if(!back) {back={id:h.id,name:h.name};p.heroRelations.push(back)}
  Object.assign(back,{type:tie.type,score:tie.score})
}

function createHero(t,party,i,legacy) {
  const d=t.depths, key=party.name+':'+i
  const job=pick(t,party.name+'-class',classes)[i]
  let name=party.members[i]
  if(!legacy && !name.includes(' '))name+=' '+pick(t,key+'-surname',familyNames)
  if(d.heroes.some(h=>h.name===name))name+=' of '+party.name.replace(/^The /,'')
  const age=20+draw(t,key+'-age')%27
  const h={
    id:++d.lastHero, name, age, firstAge:age, joined:t.time, job, sex:draw(t,key+'-sex')%2?'f':'m',
    trait:pick(t,key+'-trait',traits), company:party.name, companyIndex:i,
    story:pick(t,key+'-origin',origins)+' '+pick(t,key+'-purpose',purposes),
    xp:0,level:1,health:100,status:'Visiting',missions:0,visits:0,finds:0,rescues:0,
    relations:[],companions:[],memory:'',history:[],partyId:party.id,chamberId:null,
  }
  d.heroes.push(h)
  return h
}

// The roster belongs to the company, not to a particular visit. Returning
// parties keep their names, portrait seeds, experience, injuries and friends.
export function enlist(t,party,legacy=false) {
  const d=ensureDepths(t)
  const members=party.members.map((_,i)=>d.heroes.find(h=>h.company===party.name && h.companyIndex===i) || createHero(t,party,i,legacy))
  party.memberIds=members.map(h=>h.id)
  party.members=members.map(h=>h.name)
  party.route=[]
  party.chamberId=party.fromChamberId=party.nextMove=null
  party.enteredAt=t.time
  party.power=Math.min(7,party.power+Math.floor(members.reduce((n,h)=>n+h.level,0)/9))
  for(const h of members) {
    h.partyId=party.id
    h.visits++
    h.status=party.status
    h.chamberId=null
    if(!h.relations.length) {
      const staff=t.people.filter(p=>p.job===h.job||['Innkeeper','Bard','Scholar','Healer'].includes(p.job))
      const host=pick(t,h.name+'-host',staff.length?staff:t.people)
      befriend(t,h,host,13+draw(t,h.name+'-welcome')%21)
      h.memory=first(host)+' welcomed me to '+t.name+' and showed me the old stair.'
    } else {
      const link=h.relations[0]
      befriend(t,h,t.people.find(p=>p.id===link.id),5)
    }
    for(const other of members) if(other!==h&&!h.companions.some(b=>b.id===other.id)) {
      h.companions.push({id:other.id,name:other.name,type:'Companion',score:22+draw(t,party.name+':'+(other.id+h.id))%18})
    }
  }
}

export function preferredCompany(t,pool,randomPick) {
  const roster=ensureDepths(t).heroes
  if(!roster.length || draw(t,'return:'+t.lastParty)%10>5)return randomPick
  const returning=roster.filter(h=>h.companyIndex===0 && pool.includes(h.company) && !h.partyId)
  // Rotate through familiar companies, prioritizing those seen least recently.
  returning.sort((a,b)=>a.lastVisit-b.lastVisit)
  return returning[0]?.company || randomPick
}

function setStatus(t,p,status) {
  p.status=status
  for(const h of crew(t,p)) {
    h.status=status==='Resting' && h.health<68?'Recovering':status
    h.chamberId=p.chamberId
    h.partyId=p.id
  }
}
export function duty(t,p,status) { setStatus(t,p,status) }
export function leaveTown(t,p) {
  for(const h of crew(t,p)) {
    h.status='On the road'
    h.partyId=null
    h.chamberId=null
    h.lastVisit=t.time
  }
}

function improve(h,amount) {
  h.xp+=amount
  h.level=1+Math.floor(Math.sqrt(h.xp/15))
}
export function standDown(t,p,task,success=true) {
  const members=crew(t,p)
  let recovery=false
  for(const h of members) {
    h.missions++
    if(task==='Hunting'||task==='Defending') {
      const injury=4+draw(t,h.id+':duty:'+p.id)%19
      h.health=Math.max(14,h.health-injury)
      improve(h,success?11:5)
      h.memory=(task==='Defending'?'Kept watch at Highkeep.':'Followed the tracks beyond the ford.')+' Resting at the Gilded Hare.'
    }
    if(h.health<68)recovery=true
    for(const b of h.companions) {
      b.score=clamp(b.score+(success?4:-2),1,100)
      b.type=b.score>=65?'Sworn friend':b.score>=35?'Friend':'Companion'
    }
    const tie=h.relations[0],host=t.people.find(q=>q.id===tie?.id)
    const friend=host || pick(t,h.name+'-'+p.id,t.people.filter(q=>q.age>=18))
    befriend(t,h,friend,success?5:2)
    if(friend)friend.memory=first(h)+(success?' came back safely. We shared supper at the inn.':' needed a place to recover. I found a bed by the fire.')
  }
  p.chamberId=p.fromChamberId=p.nextMove=null
  setStatus(t,p,'Resting')
  p.returnAt=t.time+(recovery?1.5:1)
  p.description=recovery?'The healers are tending the company at the inn. They will rest an extra half day.':'The company is sharing stories at the inn before setting out again.'
}

// Doors are bidirectional. A locked shortcut must never be used as a passage
// to an open room beyond it.
function pathTo(t,target) {
  const queue=[['gate']], seen=new Set(['gate'])
  while(queue.length) {
    const path=queue.shift(),last=path.at(-1)
    if(last===target)return path
    for(const id of room(t,last).links) if(!seen.has(id)&&room(t,id).unlocked) {
      queue.push([...path,id])
      seen.add(id)
    }
  }
  return ['gate']
}

function destination(t,p) {
  const active=t.heroes.filter(q=>q!==p&&q.chamberId)
  const options=t.depths.chambers.filter(c=>c.unlocked&&c.id!=='gate')
  const rank=c=>(active.some(q=>q.destinationId===c.id)?120:0)+(c.explored?60:0)+
      (c.recovered?50:0)+Math.min(12,c.visits)*2+draw(t,c.id+':target:'+p.id)%10
  return options.sort((a,b)=>rank(a)-rank(b))[0]
}

function enterRoom(t,p) {
  const d=t.depths
  const c=room(t,p.route[p.routeIndex])
  p.fromChamberId=p.chamberId
  if(p.chamberId) {
    const prev=room(t,p.chamberId)
    prev.occupants=prev.occupants.filter(n=>n!==p.id)
    if(!prev.occupants.length)prev.activity=prev.explored?'Mapped':prev.progress>0?'Survey in progress':'Undisturbed'
  }
  p.chamberId=c.id
  p.enteredAt=t.time
  p.nextMove=t.time+(p.routeIndex===0?3:4)/12
  c.visits++
  c.lastVisit=t.time
  if(!c.occupants.includes(p.id))c.occupants.push(p.id)
  d.visits++
  c.activity=p.routeIndex>p.turn?'Returning to the stair':p.routeIndex===p.turn?'Searching for clues':'Following the trail'
  if(p.id<0) {
    for(const person of inhabitants(t,p))person.chamberId=c.id
  } else setStatus(t,p,'Exploring')
}

export function startDelve(t,p) {
  const c=destination(t,p), path=pathTo(t,c.id)
  p.destinationId=c.id
  p.route=[...path,...path.slice(0,-1).reverse()]
  p.turn=path.length-1
  p.routeIndex=0
  p.chamberId=null
  p.haul=[]
  p.failed=false
  p.quest=(p.id<0?'Survey ':c.recovered?'Revisit ':'Explore ')+inText(c.name)
  p.description=p.id<0?'Mark a safe passage around the hazard and leave a map for the next company.':
    c.recovered?'Inspect the old passages and bring fresh samples back to the guild.':
    'Follow the seals into '+inText(c.name)+' and bring '+inText(c.treasure)+' home to '+t.name+'.'
  p.relic=c.treasure
  p.returnAt=t.time+(3+(p.route.length-1)*4)/12
  enterRoom(t,p)
  const travellers=p.id<0?p.members.map(n=>n.split(' ')[0]).join(' and '):p.name
  log(t,'Down the stair',travellers+' set out for '+inText(c.name)+'. '+p.description,'gate',p)
}

function survey(t,p,c) {
  const members=inhabitants(t,p)
  if(!members.length)return
  const scout=members.find(m=>m.job===c.specialist) || members[0]
  const names=members.map(first).join(' and ')
  c.mapmakerId=scout.id
  if(c.explored || c.progress>=.8) {
    c.guides=Math.min(3,(c.guides||0)+1)
    log(t,'A safer crossing',names+' marked a route through '+inText(c.name)+'. The next expedition can follow their lantern marks.',c.id,p)
  } else {
    c.progress=Math.min(.8,c.progress+(scout.job===c.specialist ? .34 : .22))
    log(t,'A pencil map',names+' located a way past the danger in '+inText(c.name)+'. Their sketch now covers '+Math.round(c.progress*100)+'% of the room.',c.id,p)
  }
  for(const m of members) {
    m.surveys=(m.surveys||0)+1
    m.memory='I charted the route through '+inText(c.name)+' with '+(members.find(q=>q!==m)?.name||'the surveyors')+'.'
  }
}

function explore(t,p,c) {
  const d=t.depths, members=crew(t,p)
  const key=p.id+':'+c.id
  const lead=members.find(h=>h.job===c.specialist)||pick(t,key+':leader',members)
  if(!lead)return
  const guide=c.guides>0
  if(guide)c.guides--
  const specialist=lead.job===c.specialist
  const careful=['Patient','Meticulous','Curious'].includes(lead.trait)
  const risk=clamp(8+c.danger*8-(specialist?11:0)-(careful?6:0)-lead.level*2-
    (guide?13:0)-(c.explored?9:Math.round(c.progress*30)),3,53)
  // The founding expedition has the scholar's map. Later companies must
  // rely on the surveys already made and the skills of their own members.
  const failed=t.expeditions>0 && c.id!=='gate' && draw(t,key+':peril')%100<risk
  if(failed) {
    const rescuer=members.find(h=>h!==lead&&h.job==='Healer')||members.find(h=>h!==lead)
    const damage=14+c.danger*4+draw(t,key+':injury')%12-(owns(t,'gate')?4:0)-(rescuer?.job==='Healer'?5:0)
    const injured=Math.min(lead.health-1,damage)
    lead.health-=injured
    improve(lead,4)
    if(rescuer) {
      rescuer.rescues++
      improve(rescuer,7)
      for(const [a,b] of [[lead,rescuer],[rescuer,lead]]) {
        const tie=a.companions.find(o=>o.id===b.id)
        if(tie)tie.score=Math.min(100,tie.score+12)
      }
      rescuer.memory='I helped '+first(lead)+' back to the stair after trouble in '+inText(c.name)+'.'
    }
    if(!c.explored)c.progress=Math.min(.95,c.progress+.38)
    p.failed=true
    p.casualty=lead.id
    p.mishap=c.hazard+' caught '+lead.name+' in '+inText(c.name)+'. '+(rescuer?first(rescuer)+' led the retreat. ':'')+first(lead)+' lost '+injured+' health.'
    d.failures++
    log(t,'A rescue underground',p.mishap,c.id,p,lead)
    return
  }
  const mapped=c.explored
  c.explored=true
  c.progress=1
  const working=rooms[c.id].work
  const guidePerson=t.people.find(p=>p.id===c.mapmakerId)
  if(guidePerson) {
    befriend(t,lead,guidePerson,28)
    guidePerson.memory=first(lead)+' traced my pencil marks all the way through '+inText(c.name)+'.'
    c.mapmakerId=null
  }
  const note=mapped?lead.name+' checked the old route through '+inText(c.name)+' and took samples for the guild.':
    lead.name+' '+working+' in '+inText(c.name)+'.'
  const free=!owns(t,c.id)&&!t.heroes.some(q=>q.haul?.some(g=>g.chamberId===c.id))
  if(free)p.haul.push({chamberId:c.id,heroId:lead.id})
  const text=(guidePerson?guidePerson.name+'’s map showed a way past the danger. ':'')+note+(free?' '+first(lead)+' packed '+inText(c.treasure)+' for the journey home.':'')
  log(t,mapped?'A familiar path':'A chamber mapped',text,c.id,p,lead)
  for(const h of members) {
    improve(h,(h===lead?7:3)+c.danger)
    if(h!==lead)h.memory='I kept watch while '+first(lead)+' searched '+inText(c.name)+'.'
  }
  openDoors(t,p)
}

function returnToTown(t,p,record) {
  const d=t.depths, c=room(t,p.destinationId)
  const gate=room(t,'gate')
  gate.occupants=gate.occupants.filter(n=>n!==p.id)
  if(!gate.occupants.length)gate.activity=gate.explored?'Mapped':'Undisturbed'
  if(p.id<0) {
    const residents=inhabitants(t,p)
    for(const resident of residents)resident.chamberId=null
    log(t,'Back in daylight',residents.map(first).join(' and ')+' returned from '+inText(c.name)+' with fresh notes for the guild.','gate',p)
    d.locals=d.locals.filter(q=>q!==p)
    d.nextSurvey=t.tick+3+draw(t,'pause:'+p.id)%7
    return
  }
  t.expeditions++
  const details={partyId:p.id,chamberId:c.id}
  if(p.failed) {
    const loss=Math.min(t.gold,2+c.danger)
    t.gold-=loss
    const text=p.mishap+' The town spent '+loss+' gold on care at the inn.'
    record(t,'heroes','A narrow escape',text,'ruins',null,{...details,heroId:p.casualty})
    log(t,'A narrow escape',text,c.id,p)
  } else {
    const found=[]
    for(const item of p.haul) {
      if(owns(t,item.chamberId))continue
      const ch=room(t,item.chamberId), [name,description,effect]=rooms[ch.id].relic
      const artifact={...item,id:'relic-'+ch.id,name,description,effect,recoveredAt:t.time,partyId:p.id}
      const hero=d.heroes.find(h=>h.id===item.heroId)
      hero.finds++
      ch.recovered=true
      d.relics.unshift(artifact)
      d.recoveries++
      found.push(name)
      t.relics.unshift(name)
      log(t,name+' brought home',hero.name+' entrusted '+inText(name)+' to '+t.name+'. '+effect,ch.id,p,hero)
      details.heroId=hero.id
      details.relicId=artifact.id
    }
    if(t.relics.length>16)t.relics.length=16
    const gold=(found.length?24:10)+c.danger*2+draw(t,p.id+':reward')%12
    t.gold+=gold
    t.favor=Math.min(100,t.favor+(found.length?4:1))
    t.happiness=Math.min(100,t.happiness+(found.length?3:1))
    const cargo=found.length?found.map(inText).join(' and '):'fresh samples from '+c.name
    const text=p.name+' returned with '+cargo+'. The guild paid the town '+gold+' gold.'
    record(t,'heroes',found.length?'Treasure from the deep':'A guild commission',text,'ruins',null,details)
    log(t,'The guild settles up',text,c.id,p)
  }
  p.haul=[]
  standDown(t,p,'Exploring',!p.failed)
}

function sendSurvey(t) {
  const d=t.depths
  const available=t.people.filter(h=>h.age>=18&&h.age<65&&!h.chamberId&&!t.lives?.active.some(s=>s.personId===h.id||s.otherId===h.id)&&['Ranger','Scholar','Healer','Guard','Mage','Carpenter','Smith','Bard'].includes(h.job))
  if(available.length<2)return
  const id=-(++d.lastSurvey)
  const a=pick(t,'scout:'+id,available)
  const b=pick(t,'scout2:'+id,available.filter(q=>q!==a))
  const party={id,name:t.name+' Surveyors',members:[a.name,b.name],memberIds:[a.id,b.id],status:'Exploring'}
  d.locals.push(party)
  startDelve(t,party)
}

function relicDawn(t,post) {
  if(owns(t,'font'))t.favor=Math.min(100,t.favor+1)
  if(owns(t,'orrery'))t.favor=Math.min(100,t.favor+2)
  if(owns(t,'archive'))t.gold+=2
  if(owns(t,'garden'))t.food+=2
  if(owns(t,'vault')&&Math.floor(t.time)%2===0)t.ore++
  if(owns(t,'heart')) {
    t.happiness=Math.min(100,t.happiness+1)
    t.gold+=2
  }
  post(t,'heroes','Relics of the Elder Ruins',{buildingId:'ruins'})
}

export function advanceDepths(t,record,post) {
  const d=ensureDepths(t)
  const dawn=(8+2*t.tick)%24===6
  if(dawn)relicDawn(t,post)
  for(const h of d.heroes) {
    if(dawn) {
      h.age=h.firstAge+Math.floor((t.time-h.joined)/48)
      h.relations=h.relations.filter(r=>t.people.some(p=>p.id===r.id))
    }
    if(h.health<100 && ['On the road','Resting','Recovering'].includes(h.status)) {
      h.health=Math.min(100,h.health+(h.status==='On the road'?1:2))
      if(h.health>=68&&h.status==='Recovering')h.status='Resting'
    }
  }
  for(const p of [...t.heroes,...d.locals]) {
    if(!p.chamberId)continue
    passJunctions(t,p)
    if(p.nextMove>t.time+1e-7)continue
    const c=room(t,p.chamberId)
    if(p.routeIndex===p.turn) {
      if(p.id<0)survey(t,p,c)
      else explore(t,p,c)
    } else if(p.id>0 && c.id==='gate' && p.routeIndex===0 && !c.recovered)explore(t,p,c)
    if(p.routeIndex===p.route.length-1)returnToTown(t,p,record)
    else {p.routeIndex++;enterRoom(t,p)}
  }
  if(!d.locals.length&&t.tick>=d.nextSurvey&&!t.heroes.some(p=>p.chamberId))sendSurvey(t)
}
