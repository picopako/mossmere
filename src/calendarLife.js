// Civic dates use the town's integer clock. All names and invitations are drawn
// from an independent keyed stream so that reading the calendar is harmless.
const seasons=['Spring','Summer','Autumn','Winter']
const traditions={
 spring:['The first garlands','Beekeeper','market','Orchard keepers bring the first branches into town. Each family ties a ribbon for someone they hope will come home.'],
 summer:['The river regatta','Fisher','market','Paper boats carrying painted wishes are launched together at the old bridge. Whoever finds a boat must answer its wish.'],
 autumn:['The cider press','Farmer','mill','Farmers bring the first windfalls to the mill. The first jug of cider belongs to the workers who turn the press.'],
 winter:['The frost market','Weaver','market','Woollen mittens are hung from cords above the stalls. Anyone who needs a pair may take one before the lamps are lit.'],
 blossom:['The blossom fair','Beekeeper','farm','Each household sends a handful of petals. The beekeepers gather them into a wreath for the oldest oak.'],
 lights:['Midsummer lights','Bard','market','The procession begins at the fountain. A travelling song accompanies the little lights all the way to the river.'],
 harvest:['Harvest supper','Baker','mill','The last bundle of wheat becomes a great loaf. The first slice is always saved for a newcomer.'],
 longest:['The longest night','Priest','chapel','Candles travel from the sanctuary to unlit windows. Each flame is borrowed from a neighbour.'],
 exchange:['The ribbon exchange','Merchant','market','Visitors swap lengths of ribbon with local makers. The colours of two settlements fly together over the market.'],
 voices:['The ballad contest','Bard','inn','Each singer takes the last line of the previous verse as the first of their own. By dusk the whole town has written a song.'],
 masks:['The wild masquerade','Ranger','wizard','The rangers make masks from fallen leaves. They tell the stories of the animals living just beyond the bridge.'],
 stars:['The night of wishes','Mage','wizard','Apprentices catch starlight in bowls of water. At night a spell carries their wishes over the rooftops.'],
 wedding:['A wedding dance','Priest','chapel','The newlyweds open the dance beneath two knotted ribbons. Every neighbour joins for the last turn.'],
 birth:['The cradle garland','Healer','market','The neighbours weave a garland for a new child. Every flower stands for a different wish.'],
 peace:['Bells of peace','Guard','castle','At the end of a war the town puts up the colours of both sides. The watch returns the gate keys to the market keeper.'],
}
const office={
 Beekeeper:'Weaving flower crowns',Bard:'Leading the dance',Weaver:'Draping the stalls',Baker:'Passing out honey cakes',
 Farmer:'Bringing fresh fruit',Priest:'Blessing the gathering',Guard:'Greeting the guests',Merchant:'Welcoming visitors',Mage:'Lighting the enchanted lamps',
 Ranger:'Telling tales of the wild',Healer:'Braiding the garland',Fisher:'Unfolding paper boats',Child:'Following the ribbons',Brewer:'Filling the cups',
}
const seasonal=['spring','summer','autumn','winter'], great=['blossom','lights','harvest','longest']
const minor=['voices','masks','stars','exchange']
const meetingPlaces={
 market:['market','ribbons','poolWest','poolEast','eastStalls','westStalls','fruit','hall','eastCross','highCross','stallCorner'],
 chapel:['chapel','chapelGate','courtyard','innBack','hedge','court'],
 castle:['court','courtyard','highCross','hall','ridge','steps'],
 inn:['inn','ale','eastCross','orchard','innBack','eastStalls','hall','ribbons'],
 mill:['mill','millGate','fork','grain','farm','orchard','barn','hives'],
 farm:['farm','barn','hops','fork','barley','hives','millGate','mill','grain'],
 wizard:['wizard','tower','bridgeWest','bank','bridgeEast','forgeCross','forest'],
}
const day=t=>Math.floor((t.tick+4)/12)
const first=p=>p.name.split(' ')[0]
const person=(t,id)=>t.people.find(p=>p.id===id)
const key=(t,a)=>{
 let n=2166136261
 for(const c of t.seed+'|festival|'+a)n=Math.imul(n^c.charCodeAt(0),16777619)
 n=Math.imul(n^n>>>16,0x7feb352d)
 return (n^n>>>15)>>>0
}
const fairDay=d=>[0,3,7,10].includes(d%12)
const brightWeather=t=>!['Storm','Rain','Snow'].includes(t.weather)
export function festivalDate(d){
 return {season:seasons[Math.floor(d/12)%4],day:d%12+1,year:1+Math.floor(d/48)}
}
function plan(t,d,special){
 if(!special&&!fairDay(d))return null
 const season=Math.floor(d/12)%4, quarter=Math.floor(d/12)
 const kind=special?.kind||(d%12===0?seasonal[season]:d%12===7?great[season]:minor[(quarter+(d%12===3?0:2)+key(t,'minor'))%4])
 const [name,job,venue,text]=traditions[kind]
 return {id:d+1,day:d,kind,name:special?.name||name,text:special?.text||text,job,venue,season:seasons[season],hosts:special?.hosts||[],status:'Upcoming',origin:special?.origin||0,visit:special?.visit||''}
}
function upcoming(t,f){
 const entries=[]
 for(let d=day(t)+1;entries.length<8;d++){
  const e=plan(t,d,f.special.find(s=>s.day===d))
  if(e)entries.push(e)
 }
 f.upcoming=entries
}
function selectHost(t,fair,people){
 const pool=people.filter(p=>p.job===fair.job),arr=pool.length?pool:people
 if(arr.length)return arr[key(t,'host'+fair.id)%arr.length]
}
const blocked=(t,p)=>p.lifeStop||p.chamberId||p.job==='Guard'&&(t.war||t.monster)||
 t.harbour?.workers?.some(w=>w.personId===p.id)||t.workshops?.jobs?.some(w=>w.personId===p.id)
function open(t,fair){
 const pool=t.people.filter(p=>!p.chamberId&&p.age>=16)
 fair.hosts=fair.hosts.filter(id=>person(t,id))
 if(!fair.hosts.length){
  const p=selectHost(t,fair,pool)
  if(p)fair.hosts=[p.id]
 }
 const good=t.food>=t.population*2&&t.gold>=25
 const big=great.includes(fair.kind)
 const guests=t.region?.neighbors?.filter(n=>n.relation>=20&&!t.war).sort((a,b)=>b.relation-a.relation)||[]
 if(!fair.visit&&guests.length&&['exchange','summer','voices','lights'].includes(fair.kind))fair.visit=guests[key(t,'guest'+fair.id)%guests.length].id
 const neighbour=t.region?.neighbors?.find(n=>n.id===fair.visit)
 fair.guest=neighbour?.name||''
 fair.wealth=good?2:1
 const ids=t.people.filter(p=>p.age>=6&&!blocked(t,p)&&!fair.hosts.includes(p.id)).map(p=>p.id)
 ids.sort((a,b)=>key(t,fair.id+'attend'+a)-key(t,fair.id+'attend'+b))
 // Close friends and relatives join a wedding or naming day first.
 if(fair.origin){
  const kin=new Set(fair.hosts.flatMap(id=>person(t,id)?.relations.filter(r=>r.type!=='Rival').map(r=>r.id)||[]))
  ids.sort((a,b)=>Number(kin.has(b))-Number(kin.has(a)))
 }
 fair.invited=[...fair.hosts,...ids].slice(0,(big?13:9)+(good?3:0))
 fair.guests=[]
 fair.names=fair.hosts.map(id=>person(t,id).name)
 fair.notes=[]
 fair.status='Setting up'
 fair.funded=false
 fair.resolved=false
 fair.gift=0
 fair.cost=0
 fair.servings=0
 fair.show=false
 fair.outcome=''
 fair.colour=key(t,'streamers'+fair.id)%4
 fair.quiet=!!(t.war||t.weather==='Storm')
 fair.splendour=fair.quiet?1:Math.min(4,fair.wealth+Number(big||fair.day===0)+Number(!!fair.guest))
}
function prepare(t,f){
 const now=day(t),today=plan(t,now,f.special.find(s=>s.day===now))
 if(today){open(t,today);f.active=today}
 f.special=f.special.filter(s=>s.day>now)
 f.today=now
 upcoming(t,f)
}
export function ensureCalendar(t){
 if(t.festivals)return t.festivals
 const f=t.festivals={active:null,past:[],upcoming:[],special:[],today:day(t),last:t.serial,total:0,renewed:0,visits:0}
 prepare(t,f)
 const hour=(t.tick*2+8)%24
 if(f.active){
  if(hour>=18){f.active.resolved=true;f.active.status='Evening lights';f.active.outcome='The neighbours have gathered around the lamps.'}
  attend(t,f.active,hour)
 }
 return f
}
function news(t,f){
 const events=t.events.filter(e=>e.id>f.last&&['A new arrival','Wedding bells','Peace returns'].includes(e.title)).reverse()
 for(const e of events){
  let d=day(t)+1
  while(fairDay(d)||f.special.some(s=>s.day===d))d++
  if(d>day(t)+12)continue
  const hosts=[e.personId,e.otherId].filter(id=>person(t,id))
  let kind,name,text
  if(e.title==='Peace returns'){
   kind='peace';name='Bells of peace'
   const guest=t.region.neighbors.find(n=>n.id===e.neighborId)
   text='The watch will ring the bells for the peace with '+(guest?.name||'the neighbouring realm')+'. An old road song from each side will be taught at the gate.'
  }else{
   if(hosts.length!==2)continue
   const names=hosts.map(id=>first(person(t,id))).join(' & ')
   if(e.title==='Wedding bells'){kind='wedding';name=names+' · Wedding dance'}
   else{
    kind='birth'
    const parent=person(t,hosts[0])
    const child=parent.relations.filter(r=>r.type==='Child').map(r=>person(t,r.id)).filter(Boolean).sort((a,b)=>b.id-a.id)[0]
    name=child?'A garland for '+first(child):'A cradle for '+names
   }
   text=traditions[kind][3]+' '+e.text
  }
  e.festivalId=d+1
  f.special.push({day:d,kind,name,text,origin:e.id,hosts,visit:e.neighborId||''})
 }
 if(events.length)upcoming(t,f)
 f.last=t.serial
}
function attend(t,a,hour){
 const isFeast=hour>=16
 const severe=!!t.war||t.weather==='Storm'
 a.quiet=severe
 if(!a.resolved)a.status=hour<10?'Setting up':isFeast?'The gathering':'Open today'
 const limit=severe?4:isFeast?a.invited.length:Math.ceil(a.invited.length*.57)
 const places=severe?meetingPlaces.inn:meetingPlaces[a.venue]
 const crew=[]
 if(hour>=8&&hour<=20)for(const id of a.invited){
  const p=person(t,id)
  if(!p||blocked(t,p)||hour>=20&&p.age<12||/at the tower$|at the bridge$|by the gate$/.test(p.activity))continue
  p.gatherStop=places[crew.length%places.length]
  const role=a.hosts.includes(p.id)&&a.kind==='wedding'?'Opening the wedding dance':office[p.job]
  p.gatherActivity=p.activity=role||(isFeast?'Dancing with neighbours':'Hanging the ribbons')
  crew.push(id)
  if(crew.length>=limit)break
 }
 a.guests=crew
 a.attendance=Math.max(a.attendance||0,crew.length)
}
// A large batch can reach several customers on different days. Only judge
// deliveries whose lot hasn't been honoured at another recent fair.
function judge(t,a){
 if(a.quiet||![3,7].includes(a.day%12)||!t.workshops)return
 const guild=t.workshops
 const winners=new Set(t.festivals.past.map(fair=>fair.prize?.lot))
 const winner=guild.delivery.filter(d=>d.time>t.time-2&&d.quality>=75&&!winners.has(d.lot)&&guild.artisans[d.makerId]&&person(t,d.makerId))
  .sort((x,y)=>y.quality-x.quality||y.time-x.time||x.id-y.id)[0]
 if(!winner)return
 const {makerId,makerName,good,title,customer,grade,quality,lot}=winner
 a.prize={makerId,makerName,good,title,customer,grade,quality,lot}
 const maker=person(t,makerId)
 const award=makerName+' won the guild ribbon for “'+title+'”, made for '+customer+'.'
 maker.memory=award
 a.notes.push(award)
}
function settle(t,f,a,{record,connect,post}){
 const people=a.guests.map(id=>person(t,id)).filter(Boolean), lead=people[0]
 const big=great.includes(a.kind)
 const feast=big&&t.events.find(e=>e.time===t.time&&e.title===a.name)
 const comfort=t.food>=t.population*2&&t.gold>=30&&!a.quiet
 a.resolved=true
 a.names=a.hosts.map(id=>person(t,id)?.name).filter(Boolean)
 if(feast){
  feast.festivalId=a.id
  a.funded=feast.buildingId!=='inn'
  a.cost=a.funded?25:0
  a.servings=a.funded?14:0
  a.notes.push(feast.text)
 }else if(a.day>0&&comfort&&people.length>=4){
  a.funded=true
  a.cost=2+Math.floor(people.length/3)
  a.servings=Math.ceil(people.length/3)
  t.food-=a.servings;t.gold-=a.cost
  post(t,'society',a.name+' · Shared supper',{buildingId:a.venue})
  a.notes.push('The hosts served '+a.servings+' trays from town stores. The musicians earned '+a.cost+' gold.')
 }else if(a.day===0){
  a.funded=true
  a.notes.push('The market guild donated silk and honey cakes to open the year.')
 }else a.notes.push(a.quiet?'Crowds moved under the eaves. The inn kept a lantern burning for the watch.':'The hosts set out stools instead of tables. Everyone brought a song.')
 if(a.visit&&!t.war){
  const guest=t.region.neighbors.find(n=>n.id===a.visit)
  if(guest){
   const delta=Math.min(100-guest.relation,a.funded?4:2)
   guest.relation+=delta; f.visits++
   a.gift=delta
   a.notes.push('An envoy from '+guest.name+' brought a ribbon in the colours of home. Relations improved by '+delta+'.')
  }
 }
 judge(t,a)
 const beast=t.monster
 if(beast){
  const keepers=people.map(p=>({p,b:p.lore?.bonds[beast.kind]})).filter(k=>k.b&&k.b.score>20).sort((x,y)=>y.b.score-x.b.score)
  const witness=people.find(p=>p.lore?.bonds[beast.kind]?.score<0)
  const keeper=keepers[0]?.p
  if(keeper&&witness){
   const tie=witness.lore.bonds[beast.kind]
   const shift=beast.temperament==='sociable'||beast.guardian===keeper.id?12:4
   tie.score=Math.min(100,tie.score+shift)
   tie.reason=first(keeper)+' taught me the call of '+beast.name+' at '+a.name+'.'
   witness.memory=tie.reason
   a.creature=beast.name;a.species=beast.kind
   a.notes.push(first(keeper)+' taught '+first(witness)+' to recognise the call of '+beast.name+'. Fear eased by '+shift+' points.')
  }
 }
 // A shared table can bring former opponents back into one another's lives.
 let pair
 for(const p of people){
  const r=p.relations.find(r=>r.type==='Rival'&&a.guests.includes(r.id))
  if(r&&key(t,'reconcile'+a.id+p.id)%3===0){pair=[p,person(t,r.id)];break}
 }
 if(pair){
  const [p,q]=pair
  connect(p,q,'Friend')
  const text=first(p)+' and '+first(q)+' put their quarrel behind them while untangling the same knot of ribbon.'
  p.memory=q.memory=text
  a.notes.push(text);f.renewed++;a.friends=[p.id,q.id]
 }
 const artist=people.filter(p=>p.lore?.school).sort((a,b)=>b.lore.magic-a.lore.magic)[0]
 if(artist&&a.funded&&!a.quiet&&brightWeather(t)){
  a.mage=artist.id
  a.show=true
  a.notes.push(first(artist)+' used '+artist.lore.school+' to send a crown of stars above Highkeep.')
  artist.lore.magic=Math.min(100,artist.lore.magic+1)
  artist.lore.casts++
 }
 a.splendour=Math.min(4,a.quiet?1:1+Number(a.funded)+Number(a.attendance>=8)+Number(!!a.guest||!!a.mage))
 a.outcome=a.notes.find(n=>n.includes('quarrel')||n.includes('Fear eased'))||a.notes[a.notes.length-1]
 a.status=a.show?'A sky of stars':a.quiet?'Supper indoors':'Evening lights'
 a.witnesses=people.map(p=>p.id)
 if(!big){
  t.happiness=Math.min(100,t.happiness+(a.funded?2:1))
  const detail={festivalId:a.id}
  if(people[1])detail.otherId=people[1].id
  record(t,'society',a.name,a.outcome,a.quiet?'inn':a.venue,lead?.id,detail)
 }
 f.total++
}
export function calendarStep(t,hour,hooks){
 const f=ensureCalendar(t)
 for(const p of t.people)if(p.gatherStop){p.gatherStop=null;p.gatherActivity=null}
 news(t,f)
 if(f.today!==day(t)){
  if(f.active){f.active.status='Remembered';f.past.unshift(f.active);f.past.length=Math.min(16,f.past.length)}
  f.active=null
  prepare(t,f)
 }
 const a=f.active
 if(!a)return
 attend(t,a,hour)
 if(hour===18&&!a.resolved)settle(t,f,a,hooks)
}
