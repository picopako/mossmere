// The rooms use the same two-hour clock as trade and the street routines.
// Seats and invitations are chosen from the seed and date, never camera state.
const clamp = n => Math.min(100, Math.max(0, n))
const first = p => p.name.split(' ')[0]
const today = t => Math.floor((t.tick + 4) / 12)
const school = ['mill','smithy','market','inn','chapel','farm','wizard','castle']
const needs = (t,p) => t.lives?.people[p.id]
const tie = (a,b) => a.relations.find(r => r.id === b.id)?.type
const indoorJob = {
  Farmer: 'Sorting seed barley', Beekeeper: 'Straining wildflower honey', Weaver: 'Matching the colours in a commission',
  Merchant: 'Weighing out grain', Brewer: 'Testing the morning mash', Baker: 'Turning the honey loaves',
  Miller: 'Grading the flour', Bard: 'Picking out a new refrain', Innkeeper: 'Laying places for the next coach',
  Priest: 'Lighting votive candles', Healer: 'Binding fresh dressings', Herbalist: 'Hanging bundles of feverfew',
  Mage: 'Taking a reading from the orrery', Guard: 'Comparing reports from the road',
  Mason: 'Drawing plans for the next stone course', Smith: 'Fitting hinges to a cottage door',
}
const lessons = {
  Farmer: 'which kernels to set aside for seed', Beekeeper: 'how to recognise the smell of ripe honey',
  Merchant: 'how to tell a false weight by its ring', Weaver: 'how to set the edge of a tapestry',
  Brewer: 'how to malt barley', Baker: 'how to score a loaf with the miller’s mark',
  Miller: 'how to hear a fault in a turning millstone', Bard: 'the tune that calls the ferry home',
  Innkeeper: 'how to carry six cups in one hand', Priest: 'the dawn hymn in the old tongue',
  Healer: 'how to roll a clean bandage', Herbalist: 'how to tell wild mint from balm by touch',
  Mage: 'how to chart a star that only appears in a mirror', Guard: 'the names of all the passes through the hills',
  Mason: 'how to draw an arch with a length of cord', Smith: 'how to shape a perfect copper spiral',
}
const games = ['nine stones','three crows','the penny game','fox and geese']
const recipes = ['rye dumplings','leek soup','a rosemary loaf','a barley pie','salted oatcakes','stewed pears']
function draw(t,key) {
  let h = 2166136261
  for (const c of String(t.seed)+'|hearth|'+key) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  h = Math.imul(h ^ h>>>16, 0x7feb352d)
  return (h ^ h>>>15) >>> 0
}
const pick = (t,key,list) => list[draw(t,key)%list.length]
const actor = (t,id) => t.people.find(p => p.id === id)
const home = b => b.type === 'cottage' || b.id === 'cottages'
const season = t => Math.floor(today(t)/12)%4
function roomFor(d,b){
  return d.rooms[b.id] ??= {meals:0, guests:0, stories:0, lessons:0, disputes:0, friendships:0,
    lastTitle:'',lastTime:null,hostId:null,pantry:0,hearth:0,litUntil:0,spent:0,
    speciality: b.id==='inn'?'hot spiced cider':recipes[draw(d,b.id)%recipes.length]}
}

// Public reports are reserved for turning points. Ordinary moments belong to
// the room, so the town chronicle still has space for events down the road.
function note(t,h,bid,p,q,title,text,kind,announce=false) {
  const d=t.indoors, room=d.rooms[bid]
  const entry={id:++d.serial,buildingId:bid,time:t.time,title,text,kind,personId:p.id,
    otherId:q?.id??null,personName:p.name,otherName:q?.name??null}
  room.lastTitle=title
  room.lastTime=t.time
  d.history.unshift(entry)
  if(d.history.length>72)d.history.pop()
  if(announce && d.published!==today(t)){
    d.published=today(t)
    p.memory=text
    if(q)q.memory=text
    h.record(t,'society',title,text,bid,p.id,{otherId:q?.id??null,indoorId:entry.id})
  }
  return entry
}
function addNeed(t,p,key,amount){
  const x=needs(t,p)
  if(x)x[key]=clamp(x[key]+amount)
}
function canAttend(t,p,hour){
  if(p.chamberId||p.gatherStop||p.lifeStop||/at the tower$|at the bridge$|by the gate$|Standing watch|night watch/.test(p.activity))return false
  if(hour>=10&&hour<20&&t.harbour?.workers?.some(w=>w.personId===p.id))return false
  if((hour===6||hour===8)&&['Carpenter','Fisher'].includes(p.job))return false
  return true
}

export function ensureIndoors(t) {
  if(t.indoors)return t.indoors
  const d=t.indoors={seed:t.seed,serial:0,published:-1,rooms:{},present:{},history:[],learners:{},encounters:[],
    invitation:null,completed:0,shared:0,lastTick:t.tick}
  assign(t,(8+t.tick*2)%24,null)
  return d
}
function graduate(t,h){
  const d=t.indoors
  for(const key in d.learners){
    const p=actor(t,+key), l=d.learners[key]
    if(!p){delete d.learners[key];continue}
    if(p.age<18||l.graduated)continue
    if(l.lessons<4){delete d.learners[key];continue}
    // The general age-up chooses a fallback profession. A fulfilled
    // apprenticeship gives that new adult a specific craft instead.
    p.job=l.trade
    p.buildingId=l.buildingId
    l.graduated=true
    d.completed++
    const x=needs(t,p)
    if(x)x.job=p.job
    const mentor=actor(t,l.mentorId)
    const text=p.name+' marked the last page of a lesson book begun with '+l.mentorName+'. After '+l.lessons+' lessons, '+first(p)+' has a place at the bench as a '+p.job.toLowerCase()+'.'
    p.story+=' '+text
    note(t,h,l.buildingId,p,mentor,'The apprentice takes a place',text,'graduation',true)
  }
}
function lesson(t,h,bid,tutor,pupil){
  const d=t.indoors, old=d.learners[pupil.id]
  const l=old?.trade===tutor.job?old:{lessons:0,trade:tutor.job,graduated:false}
  Object.assign(l,{mentorId:tutor.id,mentorName:tutor.name,buildingId:bid,lessons:l.lessons+1})
  d.learners[pupil.id]=l
  d.rooms[bid].lessons++
  addNeed(t,pupil,'company',5)
  addNeed(t,pupil,'security',2)
  const joined=l.lessons===4 && !tie(tutor,pupil)
  if(joined)h.connect(tutor,pupil,'Friend')
  const title=l.lessons===4?'The first independent lesson':l.lessons===1?'A place by the bench':'The open lesson book'
  const skill=lessons[l.trade]||'the first steps of the craft'
  const text=l.lessons===1?tutor.name+' made room for '+pupil.name+' and showed '+first(pupil)+' '+skill+'.':
    l.lessons===4?pupil.name+' remembered '+skill+' without a single hint. '+first(tutor)+' has promised a place in the trade when '+first(pupil)+' comes of age.':
    first(pupil)+' worked through page '+l.lessons+' of the '+l.trade.toLowerCase()+'’s lesson book with '+tutor.name+'.'
  if(l.lessons===1||l.lessons===4||l.lessons%10===0)note(t,h,bid,pupil,tutor,title,text,'lesson',l.lessons===4)
}

// A household can host a visitor with its own savings, even if that visitor
// has missed a wage. Pay only for goods actually taken, after reserving the
// morning meal. One invitation per day keeps the effect small in a poor town.
function prepare(t,h,homes){
  const d=t.indoors, day=today(t)
  d.invitation=null
  const houses=homes.filter(b=>t.people.some(p=>p.homeId===b.id&&p.age>=18))
  if(!houses.length)return
  const b=houses[(draw(t,'host-home')+day)%houses.length],room=d.rooms[b.id]
  const household=t.people.filter(p=>p.homeId===b.id&&p.age>=18&&!p.chamberId)
  const available=household.filter(p=>!p.gatherStop&&!p.lifeStop)
  const host=pick(t,day+'host',available.length?available:household)
  if(!host)return
  const pool=t.people.filter(q=>q.homeId!==b.id&&q.age>=18&&canAttend(t,q,18)&&!q.gatherStop)
  if(!pool.length)return
  let best=-Infinity,guest=null
  const reunion=day%4===1
  const opinion=t.monster&&host.lore?.bonds?.[t.monster.kind]?.score
  const returnCall=d.encounters.find(e=>e.guest===host.id&&t.time-e.time>2&&t.time-e.time<28)
  for(const q of pool){
    const r=tie(host,q), x=needs(t,q)
    const score=(r==='Rival'?(reunion?28:-8):r?8:2)+(x?(200-x.company-x.food)*.045:0)
      +(returnCall?.host===q.id?11:0)
      +(opinion*q.lore?.bonds?.[t.monster?.kind]?.score<0?12:0)
      +draw(t,day+':guest:'+q.id)%14
    if(score>best){best=score;guest=q}
  }
  d.invitation={hostId:host.id,guestId:guest.id,day,buildingId:b.id}
  room.hostId=host.id
  if(day===0)return
  const price=Math.max(1,t.ledger?.price||1)
  const payer=household.reduce((a,b)=>a.wallet.coins>=b.wallet.coins?a:b)
  let cash=Math.max(0,payer.wallet.coins-price-1)
  const cold=season(t)===3||['Storm','Snow','Rain'].includes(t.weather)
  const insulated=t.workshops?.warm?.[b.id]>t.time
  const log=Number(cold&&!insulated&&room.hearth===0&&t.wood>30&&cash>0)
  cash-=log
  const portions=Math.max(0,Math.min(2-room.pantry,Math.floor(cash/price),t.food-Math.ceil(t.population*1.5)))
  const cost=price*portions+log
  if(!cost)return
  payer.wallet.coins-=cost
  t.households.coins-=cost
  t.gold+=cost
  t.food-=portions
  t.wood-=log
  room.hearth+=log
  room.pantry+=portions
  room.spent+=cost
  h.post(t,'society','A supper at '+b.name,{personId:payer.id,buildingId:b.id})
}
function encounter(t,h,bid,a,b,shared){
  const d=t.indoors,room=d.rooms[bid]
  const names=first(a)+' and '+first(b),day=today(t)
  const pair=[a.id,b.id].sort((x,y)=>x-y).join('-')
  const prev=d.encounters.find(e=>e.pair===pair)
  d.encounters=d.encounters.filter(e=>e!==prev).slice(0,63)
  const relation=tie(a,b)
  const friends=relation==='Friend',rivals=relation==='Rival'
  const hungry=[a,b].some(p=>(needs(t,p)?.food??70)<40)
  const m=t.monster, opinions=[a,b].map(p=>p.lore?.bonds?.[m?.kind])
  const divided=m && opinions[0]?.score*opinions[1]?.score<0
  const chance=draw(t,'supper-'+day+'-'+pair)%100
  const dispute=shared&&[a,b].some(p=>p.trait==='Sly'||p.trait==='Stubborn')&&chance<8
  const tense=divided||dispute||(!shared&&hungry)||t.war&&[a,b].some(p=>p.trait==='Stubborn')
  const strain=(prev?.strain||0)+(tense?2:-1)
  const visits=(prev?.visits||0)+1
  d.encounters.unshift({pair,host:a.id,guest:b.id,visits,strain:Math.max(-3,Math.min(3,strain)),time:t.time})
  room.guests++
  for(const p of [a,b])addNeed(t,p,'company',tense?-5:6)
  let title,text,announce=false
  const game=pick(t,day+'game',games)
  if(divided){
    const soft=opinions[0].score>0?a:b,other=soft===a?b:a
    const bond=other.lore.bonds[m.kind]
    const kind=soft.trait==='Kind'||soft.trait==='Patient'||soft.trait==='Gentle'
    const bridge=shared&&(kind||friends||visits>1)
    bond.score=Math.min(100,Math.max(-100,bond.score+(bridge?5:-2)))
    bond.reason=first(soft)+' described '+m.name+' over supper at '+t.buildings.find(v=>v.id===bid).name+'.'
    title=bridge?'Another side of '+m.name:'Divided over the visitor'
    text=first(soft)+' had seen '+m.name+' from the bank. '+first(other)+(bridge?' agreed to watch from a distance before calling for the guard.':' pushed the bowl away and went to check the shutters.')
    announce=true
    if(!bridge)room.disputes++
  }else if(tense&&!rivals&&(friends||!relation)&&(strain>2||chance<28)){
    h.connect(a,b,'Rival')
    room.disputes++
    title=dispute?'One stone too many':'An empty place at supper'
    text=dispute?first(b)+' spotted a stone tucked in '+first(a)+'’s sleeve. Even the children stopped playing. The two have refused a rematch.':
      names+' fell out over '+(hungry?'who had skipped the most meals.':'whose turn it was to join the watch.')+' They left the board set for an unfinished game of '+game+'.'
    announce=true
  }else if(rivals&&!tense&&shared&&(visits>=2||chance<28)){
    h.connect(a,b,'Friend')
    room.friendships++
    title='Back at the same table'
    text=first(a)+' set the best bowl before '+first(b)+'. The two old rivals were still playing '+game+' when the candles burned down.'
    announce=true
  }else if(!relation&&!tense&&(visits>=2||shared&&chance<36)){
    h.connect(a,b,'Friend')
    room.friendships++
    title='A regular place at supper'
    text=first(b)+' arrived with an extra spoon. '+first(a)+' hung it up beside the family spoons and asked a new friend to come again.'
    announce=visits>1
  }else if(rivals){
    title='A cautious invitation'
    text=first(a)+' offered '+first(b)+' a game of '+game+'. Neither mentioned the old quarrel. They agreed to try again another day.'
  }else if(shared&&prev?.guest===a.id){
    title='An invitation returned'
    text=first(a)+' returned the favour with '+room.speciality+'. They spent the evening comparing recipes and made plans for another visit.'
  }else if(shared){
    title='Room for one more'
    text=first(a)+' set aside a share of '+room.speciality+' for '+b.name+'. '+(hungry?'It was the first proper meal in days.':'After supper the two settled in for a game of '+game+'.')
  }else{
    title='A neighbour calls'
    text=names+' traded news from the lane over a game of '+game+'. '+(tense?'Neither was in the mood for a rematch.':'The winner will bring the board next time.')
  }
  note(t,h,bid,a,b,title,text,'visit',announce)
}
function share(t,h,bid,p,q){
  const d=t.indoors,room=d.rooms[bid]
  const fed=room.pantry>0
  if(fed){
    room.pantry--
    room.meals++
    d.shared++
    addNeed(t,q,'food',23)
    addNeed(t,p,'company',4)
    if(room.pantry){room.pantry--;room.meals++;d.shared++;addNeed(t,p,'food',14)}
  }
  encounter(t,h,bid,p,q,fed)
}

// A company can be upstairs recovering while the inn is open. Its actual
// injuries decide who gets a visit, and a familiar face takes precedence.
function visitInn(t,h,available,place){
  const patient=t.depths?.heroes.filter(a=>a.partyId&&!a.chamberId&&a.health<96&&
    (a.status==='Resting'||a.status==='Recovering')).sort((a,b)=>a.health-b.health)[0]
  if(!patient)return
  const free=available.filter(p=>!p.insideId&&p.age>=18)
  const friend=patient.relations.map(r=>free.find(p=>p.id===r.id)).find(Boolean)
  const visitor=friend||free.find(p=>p.job==='Healer'||p.job==='Herbalist')||free.find(p=>p.job==='Innkeeper')
  if(!visitor)return
  const healer=visitor.job==='Healer'||visitor.job==='Herbalist'
  const task=healer?'Preparing fresh dressings for ':'Taking a bowl of broth upstairs to '
  if(!place(visitor,'inn','guest',task+first(patient))||!h)return
  const amount=healer?5:3
  patient.health=Math.min(100,patient.health+amount)
  if(patient.status==='Recovering'&&patient.health>=68)patient.status='Resting'
  const text=visitor.name+(healer?' changed the dressings on ':' carried the first bowl of broth to ')+patient.name+
    (friend?'. The two sat together until the afternoon bell.':'. A marked trail on a folded map was left as thanks.')
  patient.memory=text
  addNeed(t,visitor,'company',3)
  const event=note(t,h,'inn',visitor,null,'A visitor upstairs',text,'care')
  event.heroId=patient.id
  event.healing=amount
}

function tale(t,h,bid,p,q){
  const d=t.indoors,room=d.rooms[bid]
  const day=today(t)
  const latest=t.depths?.relics?.[0], keepsake=needs(t,p)?.heirloom
  const chamber=t.depths?.chambers.find(c=>c.mapmakerId===p.id)
  const creature=t.monster&&day%2===0
  const story=creature?'the first time the valley saw '+t.monster.name:
    chamber&&day%3===2?'how the lanterns showed a safe path through '+chamber.name.replace(/^The /,'the '):
    keepsake&&day%3===1?'the day '+(keepsake.founder||p.name)+' first held '+keepsake.token:
    latest&&day%3===0?'how the guild brought home '+latest.name:
    pick(t,'tale'+day,['the river that ran uphill for a day','the silver fox who stole the sunrise','a shepherd who bought a bell from the moon','the first hearth beneath the castle','a dragon that slept in the mill','the music that comes from the well at night'])
  const lit=room.hearth>0
  if(lit){room.hearth--;room.litUntil=t.time+.38}
  room.stories++
  for(const listener of d.present[bid]){
    const guest=actor(t,listener.id)
    addNeed(t,guest,'company',5)
    if(lit)addNeed(t,guest,'security',6)
  }
  const text=first(p)+' told '+first(q)+' about '+story+'. '+(lit?'A fresh log kept the room warm through the last chapter.':first(q)+' asked to hear the ending twice.')
  if(q.age<18&&creature&&q.lore&&p.lore?.bonds?.[t.monster.kind]){
    const m=t.monster
    const bond=q.lore.bonds[m.kind]??={score:0,name:m.name,met:0}
    bond.score=Math.max(-100,Math.min(100,bond.score+Math.sign(p.lore.bonds[m.kind].score)*3))
    bond.reason='I grew up hearing '+first(p)+'’s stories about '+m.name+'.'
    q.memory=text
  }
  note(t,h,bid,p,q,lit?'The last log on the fire':'One more chapter',text,'story')
}

function assign(t,hour,h){
  const d=t.indoors,day=today(t)
  const houses=[],studios=[],present=d.present={}
  for(const b of t.buildings){
    if(b.id==='ruins')continue
    roomFor(d,b)
    present[b.id]=[]
    if(home(b))houses.push(b)
    else if(school.includes(b.id))studios.push(b.id)
  }
  const available=[]
  for(const p of t.people){
    p.insideId=null
    p.indoorActivity=null
    if(canAttend(t,p,hour))available.push(p)
  }
  function place(p,bid,role,activity,other=null,upstairs=false){
    const room=present[bid]
    if(!p||!room||p.insideId||(!upstairs&&room.length>=6))return
    const seat={id:p.id,activity,role}
    if(other)seat.otherId=other.id
    if(upstairs)seat.upstairs=true
    room.push(seat)
    p.insideId=bid
    p.indoorActivity=activity
    return seat
  }
  if(hour===22||hour<6){
    for(const p of available){
      if(p.job==='Mage'&&hour===22)place(p,'wizard','work','Reading the stars')
    }
    // A busy household has a sleeping loft. Only established partners share
    // the downstairs bed, even when a visiting family also lives here.
    for(const b of houses){
      const members=available.filter(p=>!p.insideId&&p.homeId===b.id)
      const partner=p=>members.find(q=>q.age>=18&&['Spouse','Sweetheart'].includes(tie(p,q)))
      const lead=members.find(p=>p.age>=18&&partner(p))||members[0]
      if(!lead)continue
      place(lead,b.id,'bed','Asleep at home')
      if(lead.age>=18)place(partner(lead),b.id,'bed','Asleep at home')
      for(const p of members)if(!p.insideId)place(p,b.id,'bed','Asleep in the loft',null,true)
    }
    return
  }
  if(hour===6){
    const mill=available.find(p=>p.job==='Baker')
    place(mill,'mill','work','Kneading the first batch')
    for(const b of houses){
      const row=available.filter(p=>p.homeId===b.id&&!p.insideId)
      for(const p of row.slice(0,2))place(p,b.id,'table',p.job==='Child'?'Eating breakfast':'Sharing the breakfast loaf')
      const room=d.rooms[b.id]
      if(h&&row.length&&room.pantry){
        const hungry=row.slice(0,2).sort((a,b)=>(needs(t,a)?.food||0)-(needs(t,b)?.food||0))[0]
        room.pantry--;room.meals++;d.shared++
        addNeed(t,hungry,'food',17)
      }
    }
    return
  }
  if(hour===16&&h)prepare(t,h,houses)
  for(const job of t.workshops?.jobs||[]){
    const p=available.find(p=>p.id===job.personId)
    if(p)place(p,job.site,'work',job.activity)
  }
  if(hour>=8&&hour<=16){
    if(hour===14)visitInn(t,h,available,place)
    const occupants=[]
    for(const bid of studios){
      const pool=available.filter(p=>p.buildingId===bid&&indoorJob[p.job]&&!p.insideId)
      if(!present[bid].length&&pool.length){
        const head=pool[(day+draw(t,bid))%pool.length]
        place(head,bid,'work',indoorJob[head.job])
      }
      const tutor=actor(t,present[bid][0]?.id)
      if(tutor&&lessons[tutor.job]&&tutor.buildingId===bid)occupants.push(tutor)
    }
    const children=available.filter(p=>p.job==='Child')
    for(const p of children){
      if(p.age<5)place(p,p.homeId,'fire','Playing beside the hearth')
      else if(p.age<9&&hour!==12&&hour!==16)place(p,p.homeId,'table','Learning a counting rhyme')
    }
    if((hour===8||hour===10)&&occupants.length){
      const pupils=children.filter(p=>p.age>=9)
      const row=pupils.length?pupils[(day)%pupils.length]:null
      if(row){
        const trained=d.learners[row.id]
        const mentor=trained?occupants.find(p=>p.id===trained.mentorId)||occupants.find(p=>p.job===trained.trade):
          pick(t,row.name+'teacher',occupants)
        if(mentor&&place(row,mentor.buildingId,'table','Learning from '+first(mentor),mentor)&&h&&hour===10)lesson(t,h,mentor.buildingId,mentor,row)
      }
    }
    if(hour===12){
      const pool=available.filter(p=>!p.insideId&&p.age>14)
      const a=pick(t,day+'midday',pool)
      if(a){
        const friends=pool.filter(p=>p!==a&&tie(p,a)&&tie(p,a)!=='Rival')
        const b=pick(t,day+'midday-friend',friends.length?friends:pool.filter(p=>p!==a))
        place(a,'inn','table','Pausing for a bowl of soup',b)
        place(b,'inn','table','Taking a midday break',a)
        if(h&&b)for(const p of [a,b])addNeed(t,p,'company',2)
      }
    }else{
      for(const [i,b] of houses.entries()){
        if((i+day+(hour>=14?1:0))%3===2)continue
        const pool=available.filter(p=>p.homeId===b.id&&!p.insideId&&p.age>=18)
        const p=pick(t,day+b.id,pool)
        if(p)place(p,b.id,'fire',hour>12?'Putting the room in order':season(t)===3?'Mending winter clothes':'Shaking out the linen')
      }
    }
    return
  }
  // Supper guests stay for the next bell. Another commitment can interrupt
  // the visit, leaving a real portion of food for the household at dawn.
  const invite=d.invitation?.day===day?d.invitation:null
  const host=invite&&available.find(p=>p.id===invite.hostId)
  const guest=invite&&available.find(p=>p.id===invite.guestId)
  if(host&&guest&&!host.insideId&&!guest.insideId){
    const id=invite.buildingId
    place(host,id,'table',hour===18?'Hosting '+first(guest)+' for supper':'Playing a game with '+first(guest),guest)
    place(guest,id,'table',hour===18?'Visiting '+first(host)+' for supper':'Playing a game with '+first(host),host)
    if(h&&hour===18)share(t,h,id,host,guest)
  }
  for(const p of available){
    if(p.insideId)continue
    if(p.buildingId==='inn'&&indoorJob[p.job])place(p,'inn','work',indoorJob[p.job])
    else if(p.job==='Child')place(p,p.homeId,'fire',hour===20?'Listening to a story':'Asking for a second helping')
    else if(p.activity==='Talking at the inn')place(p,'inn','table','Trading news over supper')
    else if(p.activity==='Sharing supper at home'||t.war||t.monster?.lastAction==='raid'||['Storm','Snow'].includes(t.weather)){
      place(p,p.homeId,'table',p.activity==='Sharing supper at home'?'Sharing supper at home':'Sheltering at home')
    }
  }
  let best=null
  for(const b of houses){
    const list=present[b.id]
    const child=list.find(v=>actor(t,v.id).job==='Child')
    let adult=list.find(v=>actor(t,v.id).age>=18)
    if(!adult&&child){
      const guardian=available.find(p=>p.homeId===b.id&&p.age>=18&&!p.insideId)
      if(guardian)adult=place(guardian,b.id,'fire','Keeping the children company')
    }
    if(!adult||list.length<2)continue
    const q=actor(t,(child||list.find(v=>v!==adult)).id)
    const p=actor(t,adult.id)
    const priority=(d.rooms[b.id].hearth>0?6:0)+(child?3:0)+(draw(t,b.id+day+'story')%100)/100
    if(!best||priority>best.priority)best={bid:b.id,p,q,priority}
  }
  if(h&&hour===20&&best){
    const {bid,p,q}=best
    const speaker=present[bid].find(s=>s.id===p.id)
    speaker.activity=p.indoorActivity='Telling a story to '+first(q)
    speaker.otherId=q.id
    const listener=present[bid].find(s=>s.id===q.id)
    listener.activity=q.indoorActivity='Listening to '+first(p)
    listener.otherId=p.id
    tale(t,h,bid,p,q)
  }
}

export function indoorStep(t,hour,hooks){
  const d=t.indoors
  if(!d){ensureIndoors(t);return}
  if(t.tick===d.lastTick)return
  if(hour===0)graduate(t,hooks)
  assign(t,hour,hooks)
  d.lastTick=t.tick
}
