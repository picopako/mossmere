// The flock keeps its own clock and trades in river pearls. Never debit a
// second copy of a town order or draw from the valley's random stream.
const days=12
const {max,min,floor}=Math
const get=(t,id)=>t.people.find(p=>p.id===id)
const first=p=>p.name.split(' ')[0]
function hash(t,key){
 let n=2166136261
 for(const c of t.seed+'|clouds|'+key)n=Math.imul(n^c.charCodeAt(0),16777619)
 n^=n>>>16;n=Math.imul(n,0x7feb352d);n^=n>>>15
 return n>>>0
}
const pick=(t,key,items)=>items[hash(t,key)%items.length]
const fullName=(t,id,a,b)=>pick(t,id+'-a',a.split(' '))+pick(t,id+'-b',b.split(' '))
const schools=['Tidecalling','Hearthsong','Greenweaving','Starlore']
const tasks=[
 ['chorister','Chorister','learned the long calls from a pod of whales wintering in the clouds. One short note means the coast is clear.'],
 ['harper','Tide harper','strings the tide harp with lengths of silverweed. The sound of a string breaking once warned the crew of a lightning strike.'],
 ['gardener','Moon gardener','plants a cutting from every harbour in the hanging gardens. On still nights the orchard smells of a dozen valleys.'],
 ['scribe','Sky scribe','keeps a ledger of promises in waterproof ink. Each folded letter is addressed to someone on the ground.']
]
const keeperNames='Iona Maeve Rian Elio Tova Kestrel Iris Miren Runa Arwen Orro Otis Fen Kira Oisin Kora'
const airs=['Deepwater','Pine mist','Oyster moon','Silver rain','Sunset bells','Green dawn','West wind','Night ferry']
const animals=['the flight of swifts','a ribbon of blue rain','the last glimmer of frost','a whirl of amber leaves','the waking river','a flock of paper kites']
const goods=[
 ['cloth',['Weaver','Merchant'],'a bolt of cloud silk','the new windbreaks'],
 ['elixir',['Healer','Herbalist','Mage'],'a flask of healing balm','the flight infirmary'],
 ['tools',['Smith','Mason','Carpenter'],'a case of brass fittings','the mooring winch'],
 ['herbs',['Herbalist','Beekeeper','Farmer'],'a basket of scented herbs','the moon garden'],
 ['bread',['Baker','Miller','Innkeeper'],'a hamper of honey bread','the galley'],
 ['yarn',['Weaver','Farmer','Fisher'],'a hank of waxed thread','the frayed sailcloth']
]
export const buildingCosts=[0,28,62,118]
export const cityNames=['','Garden terraces','Choir galleries','High cloisters','Crown of gardens']
export const portNames=['','Landing stage','Freight quay','Lantern station','Grand harbour']
export const calfNames=['Hidden beyond the clouds','Sheltering under a fin','Following a call','Learning to turn','Leading the song']
function create(t){
 const names=keeperNames.split(' ')
 const keepers=tasks.map(([id,role,bio],i)=>{
  const name=names.splice(hash(t,id)%names.length,1)[0]+' '+fullName(t,id,'High Cloud Wind Lark Mist Moon','mere reed bell sail wing stone')
  return {id,name,role,age:22+hash(t,'age'+id)%48,bio:first({name})+' '+bio,gifts:0,letters:0}
 })
 const family=fullName(t,'family','Ae Mo Iri Lu Va La Oru Ni Eri Tha','la ra sel no ri mae')
 return {
  name:family+pick(t,'suffix',[' of the Far Rain',' of the Silver Wake',' of the Dawn Choir',' of the Quiet North',' of the Long Tide']),
  childName:fullName(t,'child','Pet Pi Al Ti Lo Ro Ki Fi Nim Sol Odi Li','a io in n i u en'),
  cityName:fullName(t,'city','Mallow Aster Wind Petal Lotus Sun Opal Ivory','court cloister haven reach bell crown'),
  portName:fullName(t,'port','Rose Mist Swan Thistle Lark Cloud Amber','water loft watch perch stair'),
  ship:'The '+pick(t,'hull',['Copper','Indigo','White','Silver','Pearl','Morning','Scarlet'])+' '+pick(t,'sail',['Finch','Wren','Osprey','Skylark','Kestrel','Heron','Swift']),
  keepers,port:1,city:1,visits:0,active:false,next:0,arrived:0,departure:0,trust:7,calf:false,calfStage:0,songs:[],bonded:null,
  history:[],serial:0,tracks:[],people:{},arrivals:[],manifest:null,contract:null,
  ledger:{earned:0,paid:0,port:0,city:0,built:0,aid:0,trips:0,squalls:0,escorts:0},lastTick:t.tick
 }
}
const count=(s,p)=>{
 if(!s.people[p.id])s.people[p.id]={id:p.id,name:p.name,calls:0,score:0,orders:0,pearls:0,letters:0,help:0,replies:{}}
 return s.people[p.id]
}
function log(t,type,title,text,people=[],view='whale'){
 const s=t.sky
 const row={time:t.time,id:++s.serial,type,title,text,view,people:[...new Set(people.filter(Boolean).map(p=>p.id))],visit:s.visits}
 s.history.unshift(row)
 if(s.history.length>36)s.history.pop()
 for(const p of people.filter(Boolean))count(s,p).memory=row.id
 if(['arrival','calf','upgrade','succession'].includes(type)){
  s.tracks.unshift(row)
  if(s.tracks.length>16){
   // Keep the first call, the calf’s whole song and all construction dates.
   const index=s.tracks.findLastIndex(e=>e.type==='succession'||e.type==='arrival'&&e.visit>1)
   s.tracks.splice(index<0?s.tracks.length-1:index,1)
  }
 }
 return row
}
function choose(t,key,list,score){
 let best=null,value=-Infinity
 for(const p of list){
  const n=score(p)+(hash(t,key+p.id)%10000)/10000
  if(n>value){value=n;best=p}
 }
 return best
}
const people=t=>t.people.filter(p=>p.age>=18)
const tolerance=p=>Object.values(p.lore?.bonds||{}).reduce((sum,b)=>sum+b.score/35,0)
function keeper(t){
 const s=t.sky,old=s.people[s.bonded]
 let p=get(t,s.bonded)
 if(p)return p
 p=choose(t,'listener'+s.visits,people(t),p=>
   (['Bard','Fisher','Mage','Ranger','Healer','Scholar'].includes(p.job)?2:0)
    +(p.lore?.magic||0)*.019+tolerance(p)+min(4,(s.people[p.id]?.score||0)*.18)
    +(p.relations.some(r=>r.id===s.bonded)?3:0))
 if(!p)return
 s.bonded=p.id
 const a=count(s,p)
 a.score+=3
 if(old)log(t,'succession','The little shell changes hands',old.name+' left the listening shell in the care of '+p.name+'. '+first(s)+' recognised the new call on the second try.',[p])
 return p
}
function call(t){
 const s=t.sky
 s.active=true
 s.arrived=t.time
 s.departure=t.time+3.5
 s.visits++
 s.next=t.time+8+hash(t,'return'+s.visits)%3
 const p=keeper(t)
 const a=first(s),n=p?first(p):'The ferrymaster'
 if(p){const entry=count(s,p);entry.calls++;entry.score+=2}
 s.arrivals.unshift({time:t.time,visit:s.visits,bonded:s.bonded})
 if(s.arrivals.length>12)s.arrivals.pop()
 const opening=s.visits===1
 let text
 if(opening){
  text=n+' held a shell to the sky. A low note shook the windows. Then '+a+' turned, and a whole garden city came over the ridge.'
 }else if(t.war)text=n+' lowered the warning flags. '+a+' slipped past the banners of '+t.war.enemy+' to shelter the quay.'
 else if(t.monster)text='Hearing '+t.monster.name+' in the valley, '+a+' kept high until '+n+' sang the three safe notes.'
 else if(s.contract)text=n+' heard a deep call through '+pick(t,'march'+s.visits,animals)+'. '+a+' had come back for '+s.contract.cargo+'.'
 else text=n+' heard '+a+' through '+pick(t,'march'+s.visits,animals)+'. The bells of '+s.cityName+' answered from above.'
 log(t,'arrival',opening?'A city on the wind':a+' returns',text,[p])
 if(!s.calf&&s.visits>=2&&s.trust>=18){
  s.calf=true;s.calfStage=1;s.firstCalf=t.time
  log(t,'calf','A smaller shadow',a+' trusts the valley with a secret. A calf slipped out from under her fin. '+n+' named the little one '+s.childName+'.',[p],'calf')
 }
}
function request(t){
 const s=t.sky
 const good=t.war?'tools':t.weather==='Storm'?'cloth':t.monster?'elixir':pick(t,'want'+s.visits,goods)[0]
 const [,jobs,cargo]=goods.find(g=>g[0]===good)
 const p=choose(t,'artisan'+s.visits,people(t).filter(p=>jobs.includes(p.job)),p=>min(1,(s.people[p.id]?.orders||0)*.14))
 s.contract={good,cargo,id:p?.id??null,time:t.time}
 log(t,'order','A promise for the next crossing',first(s.keepers[s.visits%4])+' asked '+(p?.name||'the guilds')+' to prepare '+cargo+' before the next migration.',[p],'skyport')
}
function launch(t){
 const s=t.sky,day=floor(t.time-s.arrived)
 const order=s.contract
 const candidates=goods.filter(g=>(t.workshops?.stock?.[g[0]]||0)>0)
 const preferred=t.war?'tools':t.monster?'elixir':t.weather==='Storm'?'cloth':null
 const choices=candidates.length?candidates:goods
 const trade=goods.find(g=>g[0]===order?.good)||choices.find(g=>g[0]===preferred)||pick(t,'trade'+t.tick,choices)
 const [good,jobs,cargo,use]=trade
 const all=people(t)
 const maker=get(t,order?.id)||choose(t,'work'+t.tick,all,p=>Number(jobs.includes(p.job))*2+min(1,(s.people[p.id]?.orders||0)*.09))
 const bond=get(t,s.bonded)
 // Once the calf can lead, the letter writers take turns teaching
 // neighbours. The choir chooses a pupil through an existing household tie.
 const mentor=s.calfStage===4&&day%2===1?choose(t,'mentor'+t.tick,all,
  p=>(s.people[p.id]?.letters||0)):null
 const learner=choose(t,'parcel'+t.tick,all.filter(p=>p!==maker&&p!==bond),p=>
   (mentor?Number(p.relations.some(r=>r.id===mentor.id))*4-min(6,s.people[p.id]?.letters||0):0)+
   Number(p.lore?.teacherId===bond?.id)*3+Number(p.relations.some(r=>r.id===maker?.id||r.id===bond?.id))*2
     +Number(!!p.lore?.school)+min(2,(s.people[p.id]?.score||0)*.08))
 const keeper=(s.visits+day)%4
 for(const person of [maker,learner])if(person)count(s,person)
 const stock=t.workshops?.stock?.[good]??0
 const value=t.workshops?.price?.[good]??3
 const bonus=order&&stock>0?6:0
 s.manifest={start:t.time,end:t.time+5/12,good,cargo,use,stock,value,bonus,keeper,maker:maker?.id??null,learner:learner?.id??null,
   passengers:[maker?.id,learner?.id].filter(Boolean),tender:s.keepers[keeper].name,mentor:mentor?.id??null,
   freight:cargo,promised:!!order,condition:'Outbound',day}
 s.contract=null
}
function relief(t,run,contact){
 const s=t.sky
 const guard=t.wardUntil>t.time,hero=t.heroes.find(p=>!p.chamberId)
 const ally=Object.values(t.lore?.creatures||{}).find(c=>c.friendId===contact?.id&&c.peace)
 const magic=contact?.lore?.school
 const threat=t.monster||t.war
 const danger=t.weather==='Storm'||threat
 if(!danger)return 0
 const event=t.monster?.name||t.war?.enemy||'the storm'
 const protection=guard?'the chapel ward':hero?hero.name:ally?ally.name:magic?contact.name+'’s '+magic:null
 if(protection){
  s.ledger.escorts++
  log(t,'rescue','A passage through danger','With '+event+' below, '+protection+' helped '+run.tender+' find a way through with every crate intact.',[contact],'airship')
  if(contact)count(s,contact).help++
  return 3
 }
 s.ledger.squalls++
 log(t,'danger','A line cut loose','Avoiding '+event+', '+run.tender+' cut away the outer panniers. The co-operative paid for the lost cargo.',[contact],'airship')
 return -6
}
function meet(t,r){
 const s=t.sky
 const p=get(t,r.maker),q=get(t,r.learner),guide=keeper(t),k=s.keepers[r.keeper]
 const elder=first(s),young=s.childName
 const weather=relief(t,r,q)
 r.payment=max(6,11+r.value+min(4,r.stock)+weather+r.bonus)
 r.condition='At the garden pier'
 s.trust=min(100,max(0,s.trust+(weather<0?-1:4)+(r.bonus?3:0)))
 k.gifts++
 const main=q??p??guide
 const speaker=main?first(main):first(k)
 const courtesy=main&&Object.values(t.lore?.creatures||{}).find(c=>c.friendId===main.id&&c.peace)
 const magic=main?.lore?.school
 const partner=main?.relations.find(v=>v.id===p?.id)?.type
 let gift=pick(t,'mail'+t.tick,['a hand-painted chart','a carved wind whistle','a cup of rain pearls','a silver feather','a cutting of night jasmine'])
 let text
 if(courtesy){
  text=speaker+' sent the story of making peace with '+courtesy.name+'. '+elder+' answered with a gentle rumble that travelled down the ferry rope.'
  s.trust=min(100,s.trust+3)
 }else if(magic){
  const things=['a ripple inside a sealed bottle','a coal that will not die in the rain','a branch flowering at both ends','a map drawn in the dark']
  gift=things[schools.indexOf(magic)]||gift
  text=speaker+' copied a lesson in '+magic+(main.lore.teacherName?' from '+main.lore.teacherName:'')+' for '+first(k)+'. A letter came back describing '+gift+'.'
 }else if(partner==='Rival'){
  text=speaker+' and '+first(p)+' signed the same packing slip. '+first(k)+' stitched it into a banner as proof that rivals can share a sky.'
  s.trust=min(100,s.trust+2)
 }else if(partner){
  text=speaker+' tucked a note for '+first(p)+' into the cargo. It made the round trip to '+s.cityName+' before '+first(k)+' finally delivered it.'
 }else{
  text=first(k)+' accepted '+r.cargo+' for '+r.use+'. In return, '+speaker+' will receive '+gift+'.'
 }
 r.freight=gift
 let song=magic||pick(t,'melody'+t.tick,airs)
 // If everyone in the valley studies the same school, the choir can
 // contribute an old air of its own to the calf’s repertoire.
 if(s.calf&&s.songs.includes(song)&&s.songs.length<=s.calfStage){
  song=pick(t,'answer'+t.tick,airs.filter(a=>!s.songs.includes(a)))
  text+=' '+first(k)+' sent back the score of '+song+'.'
 }
 if(!s.songs.includes(song))s.songs.push(song)
 let title=first(k)+'’s reply'
 if(main){
  const friend=count(s,main)
  friend.score+=weather<0?1:3
  friend.letters++
  k.letters++
  const mentor=get(t,r.mentor)
  friend.replies??={}
  const pen=friend.replies[k.id]??={letters:0,first:t.time}
  pen.letters++
  if(mentor&&mentor!==main&&pen.letters===1&&main.relations.some(rel=>rel.id===mentor.id)){
   title='The next hand to write'
   text=first(mentor)+' spread the choir letters across the table. '+speaker+' tried the old signs and posted a first letter to '+first(k)+'.'
   pen.mentorId=mentor.id
   pen.mentorName=mentor.name
  }else if(pen.letters===2){
   title='A familiar hand'
   text=first(k)+' knew '+speaker+'’s handwriting on the first fold. Their second exchange crossed the valley tied to '+r.cargo+'.'
  }else if(pen.letters===4){
   const project=pick(t,'project'+main.id+k.id,['a trellis of star jasmine','an orchard of moon pears','a little terrace of rain lilies','a grove of paper birch'])
   title='Two names in the garden'
   text=first(k)+' and '+speaker+' have exchanged four letters. The keepers dedicated '+project+' in '+s.cityName+' to the pair.'
   pen.garden=project
   pen.dedication=t.time
  }else if(pen.garden){
   title='The garden writes home'
   text=first(k)+' enclosed a pressed leaf in letter number '+pen.letters+' for '+speaker+'. The dedication still bears both their names.'
  }
  pen.latest=text
 }
 log(t,'letter',title,text,[main,p],'skycity').keeper=r.keeper
 if(s.calf&&s.calfStage<4&&s.visits>=(s.calfStage===1?3:s.calfStage===2?5:8)&&s.trust>=s.calfStage*21&&s.songs.length>=s.calfStage+1){
  const lines=[
   ['An echo from the clouds',speaker+' picked out the tune of '+song+'. '+young+' sang back the last two notes, then the whole phrase.'],
   ['A turn without help',young+' dipped a fin below the ferry, swept round the mooring mast and found the way back to '+elder+' alone.'],
   ['The little voice leads',elder+' fell silent. '+young+' took the high part of '+song+', and the whole of '+s.cityName+' sang in reply.']
  ]
  const [title,words]=lines[s.calfStage-1]
  s.calfStage++
  log(t,'calf',title,words,[main],'calf')
 }
}
function build(t,where){
 const s=t.sky,b=s.ledger,n=s[where],cost=buildingCosts[n]
 if(n===4||b[where]<cost||where==='city'&&s.trust<n*14)return
 b.built+=cost;b[where]-=cost;s[where]++
 const city=where==='city',site=city?s.cityName:s.portName
 const title=(city?cityNames:portNames)[n+1]
 log(t,'upgrade',title+(city&&n<3?' open':' opens'),'The crews spent '+cost+' pearls on '+site+'. '+(city?'The sound of the choir carries farther now.':'The ferry has a new berth above the valley.'),[],city?'skycity':'skyport')
}
function dock(t){
 const s=t.sky,r=s.manifest,b=s.ledger,p=get(t,r.maker)
 const wages=p?floor(r.payment/3):0
 const port=floor((r.payment-wages)/2)
 b.trips++;b.earned+=r.payment;b.paid+=wages;b.port+=port;b.city+=r.payment-wages-port
 if(p){
  const maker=count(s,p);maker.pearls+=wages;maker.orders++;maker.score+=2
 }
 if(r.promised)log(t,'delivery',r.bonus?'A promise kept':'The spare stores',r.bonus?(p?.name||'The makers')+' had '+r.cargo+' ready. A grateful crew paid six extra pearls.':'The workshop ran short. The crew drew on its reserves to keep the old promise without a premium.',[p],'skyport')
 s.last={...r,time:t.time,condition:'Delivered'}
 s.manifest=null
 for(const where of ['city','port']){
  build(t,where)
  if(s[where]===4&&b[where]>=60){
   b[where]-=30;b.aid+=30
   const project=where==='city'?'a nursery for wandering calves':'a winter berth for lost ships'
   log(t,'aid','Gifts of the trade route','The crews sent thirty pearls to fund '+project+'.',[],where==='city'?'skycity':'skyport')
  }
 }
}
export function ensureSky(t){
 if(t.sky)return t.sky
 const s=t.sky=create(t)
 if(t.tick===0)call(t)
 else s.next=floor(t.time)+1
 return s
}
export function restoreSky(t,replay,memoryCode){
 if(t.sky)return t.sky
 if(t.chronicle?.version===4&&Array.isArray(t.chronicle.choices)){
  const code=memoryCode(t)
  const old=code&&replay(t.seed,t.name,code)
  if(old?.sky&&old.tick===t.tick&&old.rng===t.rng&&old.serial===t.serial&&old.population===t.population&&
   old.people.every((p,i)=>p.id===t.people[i]?.id&&p.name===t.people[i].name))return t.sky=old.sky
 }
 return ensureSky(t)
}
export function stepSky(t){
 const s=ensureSky(t)
 if(s.lastTick>=t.tick)return
 s.lastTick=t.tick
 if(!s.active&&t.tick>=s.next*days)call(t)
 if(!s.active)return
 if(!get(t,s.bonded))keeper(t)
 const tick=t.tick%days
 if(tick===1)launch(t)
 if(tick===3&&s.manifest)meet(t,s.manifest)
 if(tick===5&&s.manifest)s.manifest.condition='Homeward'
 if(tick===6&&s.manifest)dock(t)
 if(t.tick>=s.departure*days){
  request(t)
  s.active=false
 }
}
export function skyStatus(t){
 const s=t.sky??ensureSky(t),m=s.manifest
 const progress=s.active?max(0,min(1,(t.time-s.arrived)/3.5)):0
 const crossing=m?min(1,max(0,(t.time-m.start)*12/5)):0
 const phase=m?(crossing<.4-1e-8?'Bound for '+s.cityName:crossing<.6-1e-8?'At the garden pier':'Returning to '+s.portName):s.active?'Moored at '+s.portName:'Waiting for the next migration'
 return {active:s.active,progress,city:s.city,port:s.port,calf:s.active&&s.calf,calfStage:s.calfStage,bonded:s.bonded,passengers:m?.passengers??[],arrived:s.arrived,departure:s.departure,next:s.next,trust:s.trust,phase,freight:m?.freight??'',crossing,sailing:!!m}
}
