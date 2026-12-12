// All choices here are stable draws. Looking in on a family never advances the
// town's random stream, and a half-finished promise survives a save verbatim.
import {kindOf} from './species.js'

const day = t => Math.floor(t.time + 1/3 + 1e-7)
const clamp = (x, min=0, max=100) => Math.min(max, Math.max(min,x))
const first = p => p.name.split(' ')[0]
const price = t => t.ledger?.price || 1
const relation = (a,b) => a.relations.find(r=>r.id===b.id)?.type
const byId = (t,id) => t.people.find(p=>p.id===id)
const occupied = (s,id) => s.personId===id || s.otherId===id
const deepWinter = t => day(t)%48>=36
function hash(t,key) {
  let h=2166136261
  for(const c of t.seed+'|hearth|'+key) h=Math.imul(h^c.charCodeAt(0),16777619)
  h=Math.imul(h^h>>>16,0x7feb352d)
  return (h^h>>>15)>>>0
}

export const ambitions = {
  table: {wish:'Keep a place at supper for anyone short of coin.', icon:'Wheat',name:'A place at supper',
    site:'inn',stop:'inn',work:'Laying a long table',token:'a blue supper bowl', steps:['Count the empty places','Buy grain for the table','Share a hot supper']},
  craft: {wish:'Learn a second trade and earn a new place in town.',icon:'Hammer',name:'Two sets of keys',
    site:'market',stop:'market',work:'Trying out a new trade',token:'a brass guild key',steps:['Exchange a lesson','Pay the guild fee','Change trades']},
  orchard: {wish:'Plant a pear tree for the next generation.',icon:'Sprout',name:'The last winter pear',
    site:'farm',stop:'orchard',work:'Tending the pear saplings',token:'a packet of pear seeds',steps:['Take a cutting','Fence the sapling','Gather the first pears']},
  roof: {wish:'Make sure everyone under this roof sleeps dry.',icon:'House',name:'Rain in the rafters',
    site:'cottages',stop:'wood',work:'Shaping new roof shingles',token:'a carved oak house sign',steps:['Find the leak','Buy timber together','Fit the new shingles']},
  duet: {wish:'Bring two old rivals back to the same table.',icon:'Heart',name:'The missing verse',
    site:'inn',stop:'ale',work:'Rehearsing a duet',token:'a folded song sheet',steps:['Agree to meet','Piece the song together','Sing it in public']},
  wild: {wish:'Give a misunderstood creature safe passage home.',icon:'PawPrint',name:'Tracks by the ford',
    site:'ruins',stop:'bridgeEast',work:'Laying a quiet trail',token:'a painted trail stone',steps:['Trace the footprints','Mark a safe crossing','Teach a neighbour the signs']},
  ferry: {wish:'Restore the little ferry that used to carry letters.',icon:'ScrollText',name:'Letters from home',
    site:'market',stop:'dock',work:'Mending the mail boat',token:'a bundle of river letters',steps:['Collect family letters','Patch the little boat','Find a boatman for the crossing']},
}
const keys=Object.keys(ambitions)
const songs=['The missing verse','A song for the road','Two voices at dusk','The song of the mill']
const suppers=['A place at supper','One more bowl','Soup for the lane','The long table']
const pears=['The last winter pear','A tree for tomorrow','The crooked pear tree','An orchard of their own']
const mementos=['a scrap of blue ribbon','a pressed primrose','an old brass button','a tiny wooden bird','a copper thimble','a sprig of rosemary']
const decide=(t,s,choices)=>choices[hash(t,s.id+'-words')%choices.length]
const crafts=new Set(['Baker','Miller','Weaver','Carpenter','Woodcutter','Merchant','Brewer','Smith','Mason','Fisher','Beekeeper','Herbalist','Innkeeper'])
const affinity={Baker:'table',Miller:'table',Innkeeper:'table',Farmer:'orchard',Beekeeper:'orchard',Herbalist:'orchard',Carpenter:'roof',Mason:'roof',Woodcutter:'roof',Healer:'table',Bard:'duet',Priest:'duet',Scholar:'wild',Ranger:'wild',Mage:'wild',Merchant:'ferry',Fisher:'ferry',Child:'orchard'}
function profile(t,p) {
  const h=hash(t,p.id+'-profile')
  const goal=p.origin?'ferry':h%3===0?keys[(h>>>8)%keys.length]:(affinity[p.job]||'craft')
  return {name:p.name,job:p.job,homeId:p.homeId,goal,children:[],kept:0,broken:0,last:-12,
    company:45+h%42,food:60+(h>>>5)%31,security:clamp((p.wallet?.coins||0)*6),heirloom:null}
}

// Reserve enough to buy tomorrow's bread. Personal purchases are separate from
// payroll, whose pay, food, rent and net describe the last morning settlement.
const spare=(t,p)=>Math.max(0,(p.wallet?.coins||0)-price(t))
function buy(t,s,a,b,amount,commodity,count,post) {
  if(t[commodity]<count || spare(t,a)+spare(t,b)<amount)return false
  const share=Math.min(spare(t,a),Math.max(amount-spare(t,b),Math.ceil(amount/2)))
  a.wallet.coins-=share
  b.wallet.coins-=amount-share
  t.gold+=amount
  if(t.households)t.households.coins-=amount
  t[commodity]-=count
  s.paid=amount
  post(t,'society',s.title+' · '+first(a)+' and '+first(b),{personId:a.id,buildingId:s.buildingId})
  return true
}

function care(t) {
  const l=t.lives, n=t.people.length
  for(const [i,p] of t.people.entries()){
    const x=l.people[p.id],w=p.wallet||{}
    // Matches the rotation in payHouseholds, including sponsored/free meals.
    const served=(i-day(t)*7%n+n)%n<(t.ledger?.eaten||0)
    const hunger=served?11:t.food<n?-31:-13
    x.food=clamp(x.food+hunger)
    const friends=p.relations.filter(r=>r.type!=='Rival').length
    const strain=p.relations.length-friends
    x.company=clamp(x.company+Math.min(4,friends)-3-Math.min(3,strain)+(p.trait==='Shy'?1:0))
    const balance=p.job==='Child'?t.people.find(q=>q.id===w.supportedBy)?.wallet || w:w
    x.security=clamp(Math.round(x.security*.35+Math.min(65,((balance.coins||0)/price(t))*7)+(balance.net||0)*3))
    if(!x.inherited) {
      if(x.food<45 || x.security<25)x.goal='table'
      else if(x.company<25 && strain)x.goal='duet'
    }
    x.job=p.job
    x.homeId=p.homeId
    x.children=p.relations.filter(r=>r.type==='Child').map(r=>r.id)
  }
}

function note(t,s,text) {
  s.log.push({time:t.time,text})
  if(s.log.length>8)s.log.splice(1,1)
}
function choosePair(t,pool,key,weight) {
  let best=null,rank=-Infinity
  for(const p of pool){
    const n=weight(p)
    if(n==null)continue
    const score=n+hash(t,p.id+':'+key)%100/100
    if(score>rank){best=p;rank=score}
  }
  return best
}
function beloved(p) {
  return Object.entries(p.lore?.bonds||{}).reduce((best,[kind,b])=>b.score>(best?.score||0)?{...b,kind}:best,null)
}

function open(t,kind,pool) {
  const l=t.lives,key=kind+':'+(l.serial+1), d=day(t)
  const a=choosePair(t,pool,key,p=>{
    const x=l.people[p.id]
    if(kind==='craft'&&!crafts.has(p.job) || kind==='wild'&&!beloved(p))return null
    if(kind==='duet'&&!p.relations.some(r=>r.type==='Rival'&&pool.some(q=>q.id===r.id)))return null
    const pressure=kind==='table'?(200-x.food-x.security)/25:kind==='ferry'&&p.origin?4:0
    return (x.goal===kind?4:0)+(x.inherited && x.goal===kind?8:0)+pressure+Math.min(12,d-x.last)*.45
  })
  if(!a)return
  const b=choosePair(t,pool,key+'-partner',p=>{
    if(a===p)return null
    const r=relation(a,p)
    if(kind==='duet' && r!=='Rival')return null
    if(kind==='craft' && (!crafts.has(p.job)||p.job===a.job))return null
    const unfinished=l.history.find(s=>s.kind===kind&&s.status==='broken'&&occupied(s,a.id)&&occupied(s,p.id))
    const skills=kind==='roof'&&['Carpenter','Mason'].includes(p.job)||kind==='orchard'&&['Farmer','Beekeeper'].includes(p.job)||kind==='ferry'&&p.job==='Fisher'
    const dissent=kind==='wild'&&(p.lore?.bonds[beloved(a).kind]?.score||0)<0
    return (unfinished?10:0)+(skills||dissent?6:0)+(a.homeId===p.homeId?3:0)+(r&&r!=='Rival'?2:0)+
      (kind==='table'?Math.min(4,spare(t,p)/4):0)+Math.min(12,d-l.people[p.id].last)*.25
  })
  if(!b)return
  const arc=ambitions[kind], home=t.buildings.find(v=>v.id===a.homeId)
  const A=first(a),B=first(b), lead=l.people[a.id]
  const s={id:++l.serial,kind,title:arc.name,personId:a.id,otherId:b.id,names:[a.name,b.name],
    buildingId:kind==='roof'?a.homeId:arc.site, started:t.time,stage:0,log:[],status:'open',
    next:d+1+hash(t,key+'wait')%3,blocked:'',paid:0}
  s.deadline=s.next+3+hash(t,key+'due')%3
  if(kind==='table')s.title=decide(t,s,suppers)
  if(kind==='duet')s.title=decide(t,s,songs)
  if(kind==='orchard')s.title=decide(t,s,pears)
  if(kind==='wild'){
    const bond=beloved(a), group=kindOf(t,bond.kind)
    s.beast=bond.kind
    s.creature=bond.name||group?.members[hash(t,key)%group.members.length].name||'the visitor'
    s.title='A path for '+s.creature
  }
  if(kind==='ferry'){
    const neighbours=t.region?.neighbors||[]
    const n=neighbours.find(q=>q.id===a.origin)||neighbours[hash(t,key)%neighbours.length]
    s.neighbor=n?.id||null
    s.port=n?.name||'the far bank'
    s.title='Letters to '+s.port
  }
  if(kind==='craft'){s.trade=[a.job,b.job];s.title='The '+b.job.toLowerCase()+'’s keys'}
  if(kind==='roof')s.title='Rain at '+(home?.name||'Willow Row')
  const detail=mementos[hash(t,a.name+b.name)%mementos.length]
  const line={
    table:lead.security<35 ? A+' counted the coins left after rent. '+B+' offered to pool what they had and cook one pot for the whole house.':
      decide(t,s,[
      A+' saw a neighbour turn back at the price of grain. “Leave the end of the bench free,” '+A+' told '+B+'.',
      B+' has been thinning the soup with water. '+A+' counted the coins left after rent and offered to help.',
      A+' has a recipe for barley soup, written on the back of a letter. '+B+' has a pot big enough for the whole house.'
    ]),
    orchard:decide(t,s,[
      A+' found a green shoot on the old pear stump. '+B+' promised to help save a cutting before the next frost.',
      'When the old orchard was divided, '+A+' kept one branch. '+B+' thinks it might still take root by the farm.',
      'Every pear in the valley tastes of honey except one. '+A+' and '+B+' want to save the last sour variety for baking.'
    ]),
    craft:A+' keeps wandering over to watch '+B+' work. They agreed to trade lessons, then exchange their jobs if both can pass a guild trial.',
    roof:'A slow drip at '+(home?.name||'Willow Row')+' has reached the bedclothes. '+A+' put out a pan. '+B+' came by with a ladder.',
    duet:decide(t,s,[
      'The inn still sings the first half of a tune that '+A+' and '+B+' wrote together. Neither rival will admit to remembering the rest.',
      A+' found a song sheet marked with '+detail+'. '+B+' wrote the melody long before they quarrelled.',
      'The innkeeper wants one more performance. '+A+' knows the words and '+B+' knows the tune, but they have barely spoken for weeks.'
    ]),
    wild:A+' knows the tracks of '+s.creature+'. '+B+' wants to see where they lead before agreeing to leave a way through the valley.',
    ferry:A+' has a letter for '+s.port+' and no one to carry it. '+B+' knows where the old mail boat lies under the reeds.'
  }[kind]
  if(lead.inherited&&lead.goal===kind){
    s.legacy={...lead.heirloom}
    lead.inherited=false
  }
  const previous=l.history.find(old=>occupied(old,a.id)&&occupied(old,b.id))
  if(previous){
    s.previous=previous.id
    s.prequel=previous.title
    const link=previous.status==='kept'?'After keeping their last promise together, '+A+' knew whom to ask.':
      previous.kind===kind?B+' has agreed to give their old plan a second chance.':
      'They still remember the promise they broke. This time '+A+' asked '+B+' to start afresh.'
    note(t,s,link+' '+line)
  }else note(t,s,line)
  l.active.push(s)
  return s
}

function fill(t) {
  const l=t.lives
  const free=t.people.filter(p=>p.age>=18&&!l.active.some(s=>occupied(s,p.id)))
  // Open with contrasting stakes. Later the needs of the people left free,
  // their unfinished ambitions and changing conditions choose the next story.
  while(l.active.length<4&&free.length>=2){
    const d=day(t)
    const choices=keys.filter(k=>!l.active.some(s=>s.kind===k)).map(k=>{
      let score=hash(t,k+':'+l.serial)%100/26
      for(const p of free){
        const x=l.people[p.id]
        if(x.goal===k)score+=x.inherited?7:.18
      }
      if(k==='table'&&(price(t)>1||t.food<t.population))score+=3
      if(k==='roof'&&['Storm','Snow','Rain'].includes(t.weather))score+=3
      if(k==='wild'&&t.monster)score+=2
      if(k==='ferry'&&t.war)score+=2
      if(l.serial<4 && ['craft','wild','duet'].includes(k))score+=9
      const previous=l.history.find(s=>s.kind===k)
      if(previous)score-=Math.max(0,6-(d-previous.closedDay))
      return {k,score}
    }).sort((a,b)=>b.score-a.score)
    let started
    for(const {k} of choices)if((started=open(t,k,free)))break
    if(!started)break
    for(let i=free.length-1;i>=0;i--)if(occupied(started,free[i].id))free.splice(i,1)
  }
}

// Profiles outlive the actor for one reconciliation. This lets a retiring
// resident hand on a physical keepsake and an unfinished promise even after
// the town has removed the original relationship edges.
function succession(t) {
  const l=t.lives, live=new Set(t.people.map(p=>p.id))
  for(const p of t.people)if(!l.people[p.id]){
    const x=l.people[p.id]=profile(t,p)
    x.children=p.relations.filter(r=>r.type==='Child').map(r=>r.id)
    for(const r of p.relations)if(r.type==='Parent'){
      const ids=l.people[r.id]?.children
      if(ids&&!ids.includes(p.id))ids.push(p.id)
    }
    p.lifeStop=null
  }
  for(const [key,x] of Object.entries(l.people)){
    const id=+key
    if(live.has(id))continue
    const active=l.active.find(s=>occupied(s,id))
    const children=x.children.map(cid=>byId(t,cid)).filter(Boolean)
    const pupil=t.people.find(p=>p.story?.startsWith('Learned the trade from '+x.name+'.'))
    const heir=children.find(p=>p.age>=18)||children[0]||pupil||t.people.find(p=>p.job===x.job&&p.homeId===x.homeId)
    if(heir){
      const y=l.people[heir.id],m=x.heirloom
      y.heirloom={token:m?.token||mementos[hash(t,x.name)%mementos.length],from:x.name,founder:m?.founder||x.name,
        generation:(m?.generation||1)+1,storyId:m?.storyId||null}
      y.goal=active?.kind||x.goal
      y.inherited=true
      l.passed++
    }
    if(active){
      const a=active.personId===id
      const eligible=p=>p && p.age>=18 && !l.active.some(s=>occupied(s,p.id)) &&
        (active.kind!=='craft'||p.job===active.trade[a?0:1])
      const next=[heir,pupil,...t.people.filter(p=>p.job===x.job)].find(eligible)
      if(next){
        active[a?'personId':'otherId']=next.id
        active.names[a?0:1]=next.name
        active.legacy={...l.people[heir?.id]?.heirloom,from:x.name}
        active.deadline+=2
        if(next===heir)l.people[next.id].inherited=false
        note(t,active,x.name+' left town. '+next.name+' took over the unfinished promise and asked for two more days.')
      }else{
        active.status='broken'
        active.closedDay=day(t)
        note(t,active,x.name+' left the valley. The unfinished work was put away'+(heir?' for '+first(heir)+' to take up one day.':'.'))
        archive(l,active)
      }
    }
    delete l.people[id]
  }
  l.population=t.people.length
  l.newest=t.lastPerson
}

export function ensureLives(t) {
  const l=t.lives??={serial:0,active:[],history:[],people:{},passed:0,kept:0,broken:0,evening:-1}
  succession(t)
  fill(t)
  return l
}

function archive(l,s) {
  l.active.splice(l.active.indexOf(s),1)
  l[s.status]++
  l.history.unshift(s)
  if(l.history.length>24)l.history.pop()
}

function finish(t,s,a,b,ok,{connect,record,post}) {
  const l=t.lives,A=first(a),B=first(b)
  const x=l.people[a.id],y=l.people[b.id],k=s.kind
  s.status=ok?'kept':'broken'
  s.closedDay=day(t)
  let ending
  if(ok){
    s.stage=3
    s.blocked=''
    if(k==='craft'){
      ;[a.job,b.job]=[b.job,a.job]
      ;[a.buildingId,b.buildingId]=[b.buildingId,a.buildingId]
      x.job=a.job;y.job=b.job
      ending=A+' took the '+a.job.toLowerCase()+'’s keys. '+B+' starts work as '+(/^[AEIOU]/.test(b.job)?'an ':'a ')+b.job.toLowerCase()+' tomorrow. Both passed the guild trial.'
    }else if(k==='table'){
      const household=t.people.filter(p=>p.homeId===a.homeId)
      for(const p of household)l.people[p.id].food=clamp(l.people[p.id].food+32)
      ending=B+' ladled out the last bowl. All '+household.length+' people at '+(t.buildings.find(v=>v.id===a.homeId)?.name||'the house')+' ate together.'
    }else if(k==='roof'){
      for(const p of t.people)if(p.homeId===a.homeId)l.people[p.id].security=clamp(l.people[p.id].security+28)
      ending='The first bucket of water ran clean off the new shingles. '+A+' carried the pan back to the kitchen. The household feels safer.'
    }else if(k==='orchard'){
      const yieldCount=2+(t.harvestUntil>t.time?3:0)+(t.ecology?.irrigation>=1?1:0)
      t.food+=yieldCount
      post(t,'harvest',s.title+' · '+first(a)+'’s pears',{personId:a.id,buildingId:'farm'})
      ending=A+' twisted the first ripe pears off the branch. '+B+' carried '+yieldCount+' food to the granary and kept the pips.'
    }else if(k==='wild'){
      for(const p of [a,b])if(p.lore){
        const bond=p.lore.bonds[s.beast]??={met:0,name:null,score:0}
        bond.score=clamp(bond.score+(p===a?8:23),-100,100)
        bond.reason=A+' and '+B+' marked a crossing for '+s.creature+' at the ford.'
      }
      const c=t.lore?.creatures?.[s.creature]
      if(c)c.trust=clamp(c.trust+12,-100,100)
      ending=B+' moved the last marker away from the cottages. Both neighbours now trust the creatures that follow '+s.creature+'’s trail a little more.'
    }else if(k==='ferry'){
      const n=t.region?.neighbors.find(q=>q.id===s.neighbor)
      if(n)n.relation=clamp(n.relation+3,-100,100)
      ending='A reply came back from '+s.port+' with a pressed flower inside. '+A+' gave it to '+B+'. The letters brought the two towns closer.'
    }else ending='When '+A+' ran out of words, '+B+' picked up the missing verse. The whole inn joined in on the chorus.'
    const token=ambitions[k].token
    if(!x.heirloom||x.heirloom.generation===1)x.heirloom={token,founder:a.name,generation:1,storyId:s.id,from:null}
    const future=keys.filter(v=>v!==k&&(v!=='craft'||crafts.has(a.job))&&(v!=='duet'||a.relations.some(r=>r.type==='Rival')))
    if(!x.inherited)x.goal=future[hash(t,s.id+'-next')%future.length]
  }else{
    const last=s.blocked.split('. ')[0].replace(/\.$/,'')
    const situation=k==='orchard'&&deepWinter(t)?'The winter frost took the last of the buds':last
    ending=situation+'. '+decide(t,s,[A+' had to break the news to '+B+'.',A+' and '+B+' put the work aside.',B+' called it off. '+A+' asked for another chance next season.'])+(s.paid?' They lost the '+s.paid+' gold already spent.':'')
    if(!x.inherited)x.goal=k
  }
  const link=relation(a,b)
  if(!link||link==='Friend'||link==='Rival'){
    if(ok&&link!=='Friend'){
      connect(a,b,'Friend')
      ending+=link==='Rival'?' The two rivals made peace.':' They became friends.'
    }else if(!ok&&link!=='Rival' && (s.paid||k==='craft'||a.trait==='Stubborn'||b.trait==='Sly')){
      connect(a,b,'Rival')
      ending+=link?' The quarrel cost them their friendship.':' A rivalry took root.'
    }
  }
  for(const state of [x,y]){
    state[s.status]++
    state.last=day(t)
    state.company=clamp(state.company+(ok?20:-13))
  }
  a.memory=b.memory=ending
  note(t,s,ending)
  t.happiness=clamp(t.happiness+(ok?1:-1))
  archive(l,s)
  // Each chapter stays in the family's book. Only one ending per day enters
  // the public chronicle, even when several deadlines fall on the same date.
  if(l.reported!==day(t)){
    l.reported=day(t)
    record(t,'society',ok?s.title:A+'’s broken promise',ending,s.buildingId,a.id,{storyId:s.id,otherId:b.id})
  }
}

function attempt(t,s,a,b,hooks) {
  const k=s.kind,A=first(a),B=first(b),l=t.lives
  const step=s.stage,cost=price(t),link=relation(a,b)
  let reason='',text=''
  if(step===0){
    if(link==='Rival' && hash(t,s.id+'-meet-'+day(t))%10<(b.trait==='Stubborn'?7:4))reason=B+' still refuses to sit down with '+A+'.'
    else if(k!=='table'&&Math.min(l.people[a.id].food,l.people[b.id].food)<20)reason='Finding enough for supper must come first.'
    else if((k==='wild'||k==='orchard')&&t.weather==='Storm')reason='The storm washed away the tracks on the path.'
    else text={
      table:B+' counted the bowls. Grain costs '+cost+' gold today, so they need '+(cost*2)+' gold for two measures.',
      roof:A+' found a split shingle above the bed. '+B+' can cut replacements from two lengths of timber.',
      craft:B+' tried a shift as '+(/^[AEIOU]/.test(a.job)?'an ':'a ')+a.job.toLowerCase()+'. “It looks easier from your side of the counter.”',
      orchard:B+' slid a cutting under damp moss. A fence will keep the goats away.',
      duet:B+' arrived late and stayed by the door. '+A+' hummed the tune under one breath.',
      wild:A+' traced a line of prints along the ford. The trail runs too close to the road.',
      ferry:B+' found the old mail bag full of reeds. The boat needs a plank and a fresh coat of pitch.'
    }[k]
  }else if(step===1){
    const supplies={table:[cost*2,'food',2],roof:[2,'wood',2],craft:[3,'wood',0],orchard:[1,'wood',1],wild:[1,'wood',1],ferry:[2,'wood',1]}
    if(k!=='table' && (a.wallet.pay===0||b.wallet.pay===0) && t.gold<t.population)reason='The treasury missed a wage payment. They are holding on to their savings.'
    else if(k==='duet'){
      if(t.happiness<55||l.people[b.id].food<28)reason='With so much worry at home, '+B+' cannot face a rehearsal.'
      else text=A+' sang the new lines. '+B+' crossed out a word, smiled, and put it back.'
    }else{
      const [fee,key,count]=supplies[k]
      if(t[key]<count||(key==='food'&&t.food<=Math.ceil(t.population*.5)))reason=key==='food'?'The mill is keeping its last grain for the morning ration.':'The timber yard cannot spare another plank.'
      else if(!buy(t,s,a,b,fee,key,count,hooks.post))reason='With grain at '+cost+' gold, they can spare only '+(spare(t,a)+spare(t,b))+' of the '+fee+' gold needed after setting aside breakfast.'
      else text={
        table:A+' and '+B+' paid '+fee+' gold for two measures of grain. The pot is on the fire.',
        roof:B+' bought two lengths of timber for 2 gold. The shingles are ready to fit.',
        craft:'They paid 3 gold between them to sit the guild trial. Both names are in the book now.',
        orchard:'One gold bought the timber. By dark the young tree stood inside a neat little fence.',
        wild:A+' and '+B+' bought a plank for 1 gold and cut it into trail markers.',
        ferry:'A plank and pitch cost 2 gold. The boat floats again and the letters are safely wrapped.'
      }[k]
    }
  }else if(k==='craft' && (l.people[a.id].company<28||l.people[b.id].company<28) && !link)
    reason='The guild needs a neighbour to vouch for the pair. Nobody has come forward yet.'
  else if(k==='orchard'&&(deepWinter(t)||t.ecology?.irrigation<.78)&&t.harvestUntil<=t.time)reason=deepWinter(t)?'Frost has sealed the buds. A harvest blessing could still save them.':'The soil is too dry for fruit to set.'
  else if(k==='roof'&&['Storm','Snow','Rain'].includes(t.weather))reason='The roof is still too slippery to climb.'
  else if(k==='craft'&&(l.people[a.id].food<34||l.people[b.id].food<34))reason='Neither can spare a day away from the search for food.'
  else if(k==='ferry'&&(t.war?.neighborId===s.neighbor||t.weather==='Storm'))reason='The road to '+s.port+' is still closed to the mail boat.'
  else if(k==='duet'&&t.war)reason='The watch has called everyone indoors. The inn must stay quiet.'
  else if(k==='wild'&&(t.monster?.kind===s.beast&&t.monster.lastAction==='raid'||t.weather==='Storm'))reason='The watch has closed the ford until it is safe to cross.'
  else return finish(t,s,a,b,true,hooks)
  if(reason){
    if(s.blocked!==reason&&day(t)<s.deadline)note(t,s,reason)
    s.blocked=reason
  }else{
    s.blocked=''
    s.stage++
    note(t,s,text)
  }
  s.next=day(t)+1
  if(day(t)>=s.deadline){
    s.blocked ||= 'There was no time left to finish the work.'
    finish(t,s,a,b,false,hooks)
  }
}

export function livesStep(t,hour,hooks) {
  const l=t.lives||ensureLives(t)
  if(l.population!==t.people.length||l.newest!==t.lastPerson||hour===6){
    succession(t)
    if(l.active.length<4)fill(t)
  }
  if(hour===6)care(t)
  if(hour===18&&day(t)!==l.evening){
    l.evening=day(t)
    for(const s of [...l.active]){
      if(day(t)<s.next)continue
      const a=byId(t,s.personId),b=byId(t,s.otherId)
      if(a&&b)attempt(t,s,a,b,hooks)
    }
    fill(t)
  }
  for(const p of t.people)if(p.lifeStop)p.lifeStop=null
  if(hour!==14&&hour!==16)return
  for(const s of l.active){
    const arc=ambitions[s.kind]
    for(const id of [s.personId,s.otherId]){
      const p=byId(t,id)
      if(!p||p.activity==='Standing watch at the gates'||/at the tower|at the bridge|by the gate/.test(p.activity))continue
      p.lifeStop=arc.stop
      p.activity=arc.work+' with '+s.names[id===s.personId?1:0].split(' ')[0]
    }
  }
}
