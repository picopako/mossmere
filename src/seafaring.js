// The harbour has its own seed and clock. Opening an old save never rerolls a
// visitor, advances the town RNG, or charges for work done before the upgrade.
const sites=[
  ['fishery','The Silver Net','Salt dries white on the racks beside the slip. The fishers follow shoals out of the river mouth.',0,0,0,0,0],
  ['chandlery','Tallow & Twine','A low loft filled with coils of rope, sailcloth and beeswax. Visiting crews buy supplies here.',3,1,12,19,3],
  ['shipyard','Gullwright Yard','Oak ribs rise from a bed of shavings. Carpenters take repair work from visiting captains.',10,3,25,34,4],
  ['warehouse','The Tide Vaults','The stone floor stays cold through summer. Cargo can wait here until the market opens.',20,5,21,41,5],
  ['harbourmaster','The Customs House','Brass scales, a book of soundings and a window overlooking the entire channel.',34,8,25,52,6],
  ['lighthouse','The Star Lantern','A crystal lens turns above the headland. Even in a winter squall a ship can pick out the way home.',52,12,32,68,7],
]
const routes=[
  ['barque','#bc5c47','Redwake','Linnet','Amber Keys','Spring','The first mate taught me the sound of a reef before I could read a chart.','We found the bell from the wreck that took my first ship.','The bell hangs at the bow now. The children on the quay always ring it twice.'],
  ['sloop','#49847f','Greenglass','Nightjar','Pearl Strand','Summer','My grandmother left me a chart embroidered on linen. A tiny green thread marks this coast.','A weaver here recognised the stitch. We found another stretch of coast in the hem.','We send each other new soundings, one blue stitch for every fathom.'],
  ['cog','#7187b0','Winter Rose','Waxwing','Hearth Isles','Winter','A baker paid for my first crossing with a sack of rye. I have carried grain each winter since.','The baker’s granddaughter has opened a bakehouse on the islands.','Her loaves travel wrapped in the same red wool as that first sack of rye.'],
  ['barque','#b58b3f','Morning Star','Low Swallow','Brass Narrows','Autumn','The lights in those cliffs come from a city of miners. My brothers work beneath the sea.','My youngest brother has joined the ship. He keeps touching the sky reflected in the water.','On clear nights we count the lamps on the cliffs and name a family for each one.'],
  ['cog','#8e637d','Violet Tide','Orchard Moon','Cider Reach','Autumn','I carry an apple pip from every harbour. My orchard is waiting for me inland.','One of the island trees has bloomed pink and white on the same branch.','We press a little cider for the crew when the two-coloured tree bears fruit.'],
  ['sloop','#4494a1','Sea Wren','Thistle Finch','Frost Sound','Spring','We lost a rudder in the narrows once. A whale swam beside us for three days.','I saw the white scar on her flank again. A calf was swimming in her wake.','Each spring I leave one morning free to follow the whales out of the sound.'],
]
const names=['Orla','Fen','Ysra','Kit','Ansel','Dara','Merrin','Teo','Juna','Corin','Pella','Oren']
const families=['Tidewell','Rook','Dunlin','Flint','Anker','Venn','Shelling','Skerry','Quay','Morrow','Drift','Reed']
const dayAt=t=>Math.floor(t.time+1/3+1e-7)
const seasonAt=t=>['Spring','Summer','Autumn','Winter'][Math.floor(dayAt(t)/12)%4]
const hash=value=>{let n=2166136261;for(const c of String(value)) n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0}
const grade=(h,id)=>h.buildings.find(b=>b.id===id&&b.phase==='open')?.level||0
const sailor=(t,job,turn)=>{const list=t.people.filter(p=>p.job===job&&p.wallet);return list[turn%list.length]}
const goods={wood:'timber',ore:'iron ore',food:'food'}
const activeDanger=t=>t.monster?.awake&&t.wardUntil<=t.time
export function ensurePort(t){
  if(t.harbour?.ships?.length)return t.harbour
  const salt=hash(t.seed+':tide'), born=t.tick/12
  const buildings=sites.map(([id,name,description,day,calls,wood,gold,days],i)=>({
    id,name,description,day,calls,wood,gold,days,progress:i?0:1,level:1,phase:i?'planned':'open',
    work:0,opened:i?null:born,workerId:null,output:0
  }))
  const ships=routes.map(([kind,flag,a,b,home,season,...story],i)=>{
    const id='sail-'+(i+1), name=(salt>>i&1)?a:b
    const captain={id:'captain-'+i,name:names[(salt+i*5)%names.length]+' '+families[((salt>>>6)+i*7)%families.length],story}
    return {id,name,kind,flag,home,season,captain,phase:i?'away':'inbound',progress:i?0:.65,
      visits:0,delayHours:0,lastVisit:null,log:[],partnerId:null,waiting:'',cargo:null,settled:false}
  })
  const h=t.harbour={born,buildings,ships,visits:0,deliveries:0,imports:0,exports:0,
    catch:0,wages:0,earnings:0,cost:0,nextCall:born,nextUpgrade:born+69,workers:[],log:[],lastTick:t.tick}
  ships[0].cargo={good:'ore',quantity:4,direction:'import',price:2}
  return h
}

function entry(t,api,category,title,text,site,ship=null,p=null){
  const h=t.harbour,extra={harbourId:site}
  if(ship)extra.shipId=ship.id
  api.record(t,category,title,text,null,p?.id||null,extra)
  h.log.unshift({time:t.time,title,text,eventId:t.serial,...extra})
  if(h.log.length>18)h.log.pop()
}

// Each new contract is negotiated against present stores. The quantity is
// checked again at delivery in case of a siege, an empty treasury or a raid.
function contract(t,s){
  const h=t.harbour, capBonus=2*grade(h,'warehouse'), winter=seasonAt(t)==='Winter'
  const discount=+(s.visits>=3)
  if(t.food<t.population*(winter?3.4:2.4)||t.war)
    return {good:'food',quantity:14+capBonus,direction:'import',price:1}
  if(t.wood<34)return {good:'wood',quantity:10+capBonus,direction:'import',price:1}
  if(t.ore<3&&(h.visits%3===0||s.home==='Brass Narrows'))
    return {good:'ore',quantity:4+Math.floor(capBonus/2),direction:'import',price:3-discount}
  if(t.food>t.population*4.1)
    return {good:'food',quantity:12+capBonus,direction:'export',price:1}
  if(t.wood>=55)return {good:'wood',quantity:8+capBonus,direction:'export',price:1}
  return {good:'ore',quantity:3,direction:'import',price:3-discount}
}
function commission(t){
  const h=t.harbour, season=seasonAt(t)
  const score=s=>(s.lastVisit==null?18:t.time-s.lastVisit)+(s.season===season?6:0)+hash(t.seed+s.id)%13/10
  const ship=h.ships.slice().sort((a,b)=>score(b)-score(a))[0]
  Object.assign(ship,{phase:'inbound',progress:0,cargo:contract(t,ship),settled:false,waiting:'',delayHours:0})
  return ship
}
function deliver(t,s,api){
  const h=t.harbour,c=s.cargo, incoming=c.direction==='import'
  const reserve={food:t.population*3,wood:32,ore:2}[c.good]
  const limit=incoming?Math.floor(Math.max(0,t.gold-(c.good==='food'?0:45))/c.price):Math.max(0,t[c.good]-reserve)
  const qty=Math.min(limit,c.quantity),gold=qty?qty*c.price*(incoming?-1:1):0
  const who=t.people.find(p=>p.id===s.partnerId)||sailor(t,'Merchant',h.visits)
  s.partnerId=who?.id||null
  t.gold+=gold
  t[c.good]+=incoming?qty:-qty
  h.earnings+=gold
  if(qty){
    h.deliveries++
    h[incoming?'imports':'exports']+=qty
    api.post(t,'trade',s.name+' · '+(incoming?'Bought ':'Sold ')+qty+' '+goods[c.good],{personId:s.partnerId})
  }
  const fees=grade(h,'chandlery')*2+grade(h,'harbourmaster')
  let repair=0
  if(grade(h,'shipyard')&&t.wood>32){
    t.wood-=2; repair=4+grade(h,'shipyard')
    h.buildings[2].output+=repair
  }
  if(repair+fees){
    t.gold+=fees+repair; h.earnings+=fees+repair
    h.buildings[1].output+=grade(h,'chandlery')*2
    h.buildings[4].output+=grade(h,'harbourmaster')
    api.post(t,'trade',s.name+' · '+(repair?'Repairs and quay services':'Quay services'),{personId:s.partnerId})
  }
  const note=qty?(incoming?'Bought ':'Sold ')+qty+' '+goods[c.good]+' for '+Math.abs(gold)+' gold.':
    incoming?'The purse was too light to buy the cargo.':'The town kept its reserves. No cargo changed hands.'
  const detail=note+(fees+repair?' The crew spent '+(fees+repair)+' gold on shore.':'')
  s.settled=true
  const memory=s.delayHours?'We waited '+s.delayHours+' hours for a safe crossing. I could hear the harbour bell through the mist.':
    t.war?'The roads were under guard. We came by sea with what the market needed.':
    t.weather==='Storm'&&grade(h,'lighthouse')?'The Star Lantern cut a golden path through the waves. We followed it all the way in.':
    s.visits<=3?s.captain.story[s.visits-1]:
    who&&s.visits%2===0?who.name+' was waiting on the steps. There was a letter for me from '+s.home+'.':''
  s.log.unshift({time:t.time,detail,delayHours:s.delayHours,qty,gold,fees:fees+repair,memory})
  if(s.log.length>5)s.log.pop()
  entry(t,api,'trade',s.name+' at the quay','Captain '+s.captain.name+' sailed in from '+s.home+'. '+detail,'fishery',s,who)
}

function sail(t,api){
  const h=t.harbour
  let s=h.ships.find(q=>q.phase!=='away')
  if(!s&&t.time>=h.nextCall)s=commission(t)
  if(!s)return
  const light=grade(h,'lighthouse')
  const exposed=t.weather==='Storm'&&!light
  const unsafe=activeDanger(t)&&['dragon','wraith'].includes(t.monster.species)&&!grade(h,'harbourmaster')
  const wait=exposed?'Riding out a storm':unsafe?'Waiting for the watch':''
  if(wait){
    if(!s.waiting&&s.delayHours===0)entry(t,api,exposed?'weather':'trade',s.name+' waits for safe water',
      exposed?'The crew doubled the mooring lines and put the cargo under oilcloth.':'Word of '+t.monster.name+' has reached the harbour. The pilots will wait for a clear channel.','fishery',s)
    s.waiting=wait
    s.delayHours+=2
    if(!s.progress&&s.phase==='inbound')s.phase='delayed'
    return
  }
  s.waiting=''
  if(s.phase==='delayed')s.phase='inbound'
  if(s.phase==='docked'){
    if(!s.settled&&t.time>h.born+1&&t.time>=s.unloadAt)deliver(t,s,api)
    if(!s.settled||t.time<s.departAt)return
    s.phase='outbound';s.progress=0
    return
  }
  const slow=t.weather==='Storm'||(!light&&(t.weather==='Mist'||t.weather==='Snow'))||t.war
  s.progress=Math.min(1,Math.round((s.progress+(slow?.1:.2))*100)/100)
  if(s.progress<1)return
  if(s.phase==='outbound'){
    s.phase='away';s.progress=0
    h.nextCall=t.time+(seasonAt(t)==='Winter'?2:1.15)+(t.war?.5:0)-.12*grade(h,'harbourmaster')
  }else{
    s.phase='docked';s.visits++;h.visits++
    s.lastVisit=t.time
    s.unloadAt=t.time+(grade(h,'warehouse')?2:6)/24
    s.departAt=Math.max(t.time+14/24,h.born+1.25)
  }
}

// The town pays real residents for shifts. Adjust all three accounts together
// so a worker's purse, the household view and the midnight treasury agree.
function hire(t,b,p,api){
  if(!p||t.gold<1||!t.households||!t.book)return false
  const h=t.harbour
  t.gold--; h.wages++; t.book.day.wages++
  for(const k of ['pay','coins','net']){p.wallet[k]++; t.households[k]++}
  b.workerId=p.id
  h.workers.push({personId:p.id,harbourId:b.id})
  api.post(t,'wages',b.name+' · Quayside shift',{personId:p.id})
  return true
}
function fish(t,api){
  const h=t.harbour,b=h.buildings[0], day=dayAt(t)
  h.catch=0
  if(t.weather==='Storm'||(t.war&&t.wardUntil<=t.time)||t.gold<12)return
  const p=sailor(t,'Fisher',day)
  const stock=t.ecology?.fish??100
  const amount=Math.round((2+b.level+(seasonAt(t)==='Winter'?-1:0))*(stock/100)*(activeDanger(t)?.5:1))
  if(amount<1||!hire(t,b,p,api))return
  t.food+=amount; h.catch=amount; b.output+=amount
  api.post(t,'harvest','The Silver Net · Morning catch',{personId:p.id})
}
function build(t,api){
  const h=t.harbour, day=dayAt(t)
  if(t.war||t.weather==='Storm'||t.gold<12)return
  const pending=h.buildings.find(b=>b.phase!=='open')
  if(!pending){
    if(t.time<h.nextUpgrade)return
    const b=h.buildings.slice().sort((a,b)=>a.level-b.level)[0]
    if(b.level>=3||t.wood<32||t.gold<80)return
    t.wood-=10; t.gold-=22; h.cost+=22;b.level++
    h.nextUpgrade=t.time+16
    entry(t,api,'growth','A refit for '+b.name,'The guild spent 10 timber and 22 gold improving the waterfront. '+b.name+' is now level '+b.level+'.',b.id)
    return
  }
  const b=pending
  if(t.time<h.born+b.day||h.deliveries<b.calls)return
  const carpenter=sailor(t,'Carpenter',day)
  if(!carpenter)return
  if(b.phase==='planned'){
    if(t.gold<b.gold+50||t.wood<b.wood+16)return
    t.gold-=b.gold;t.wood-=b.wood;h.cost+=b.gold;b.phase='building'
    entry(t,api,'growth','Work begins on '+b.name,carpenter.name+' laid out the foundations on the shore. The builders set aside '+b.wood+' timber and '+b.gold+' gold.',b.id,null,carpenter)
  }
  if(!hire(t,b,carpenter,api))return
  b.progress=++b.work/b.days
  if(b.progress>=1){
    b.phase='open'; b.opened=t.time
    entry(t,api,'growth',b.name+' opens',carpenter.name+' carried the last tools back up the quay. '+b.description,b.id,null,carpenter)
  }
}

export function portStep(t,hour,api){
  const h=ensurePort(t)
  if(h.lastTick===t.tick)return
  h.lastTick=t.tick
  if(hour===6)h.workers=[]
  if(hour===10&&t.time>h.born+1){fish(t,api);build(t,api)}
  sail(t,api)
}
