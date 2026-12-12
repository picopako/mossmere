import {canRevisit,memoryCode} from './memories.js'

// Keep explicit links from the ledgers. Shared jobs, species, locations and
// first names alone are never evidence that two records belong together.
const view=view=>({view})
const focus=focus=>({focus})
const room=room=>({room})
const first=name=>name.split(' ')[0]
const pair=(a,b)=>a<b?a+'-'+b:b+'-'+a
const at=(e,camera,priority=0,art,title=e.title)=>({time:e.time,title,text:e.text,camera,priority,art})
const clock=(a,b)=>a.time-b.time||b.priority-a.priority
const distinct=(items,key)=>{
 const used=new Set()
 return items.filter(x=>{
  const value=key(x)
  if(used.has(value))return false
  used.add(value)
  return true
 })
}
const summary=text=>{
 if(text.length<=146)return text
 const head=text.slice(0,145)
 const i=Math.max(head.lastIndexOf('. '),head.lastIndexOf('? '),head.lastIndexOf('! '))
 return i>=33?head.slice(0,i+1):head.replace(/\s+\S*$/,'')+'…'
}
function selectBeats(events,valid){
 // Multiple journals can describe the same tick. Keep the most informative
 // witness, then preserve the beginning, the ending and the turning points.
 const rows=distinct(events.filter(e=>e.text&&e.title&&valid(e.time)).sort(clock),e=>e.time)
 const unique=distinct(rows,e=>e.text)
 if(unique.length<=6)return unique
 const middle=unique.slice(1,-1).sort((a,b)=>b.priority-a.priority||a.time-b.time)
 return [unique[0],...middle.slice(0,4).sort(clock),unique.at(-1)]
}
function drakes(t,add){
 const lives=new Map()
 for(const e of (t.aerie?.history||[]).slice().reverse()){
  if(!e.drakeName)continue
  const key=e.aerieId+'-'+e.drakeName
  // The fledgling's slot is reused. Split even a coincidental repeat name.
  if(!lives.has(key)||e.title==='A crack in the shell')lives.set(key,[])
  const arc=lives.get(key)
  arc.push(e)
  if(e.title==='A nest beyond the pass'){finish(arc);lives.delete(key)}
 }
 for(const arc of lives.values())finish(arc)
 function finish(arc){
  const d=arc[0],hatch=d.title==='A crack in the shell',leaves=arc.at(-1).title==='A nest beyond the pass'
  const title=hatch?'The wings of '+d.drakeName:d.drakeName+' on the watch'
  const rows=distinct(arc,e=>e.title).map(e=>{
   const away=e.title==='A nest beyond the pass',young=e.title==='The first crossing'
   const flying=young||/morning watch|ford|familiar shape|pass|rope in the rain/.test(e.title)
   const art=e.title==='A familiar shape below'?'escort':e.title==='A shadow on the pass'?'war':e.title==='Wide wings at the ford'?'firelight':'flight'
   const camera=away?view('aerie'):flying?view('flight-'+e.aerieId):focus('aerie:'+e.aerieId)
   return at(e,camera,young?10:flying?6:1,art)
  })
  add('drake',d.id,title,'flight','Wilds',rows,hatch?(leaves?126:98):73)
 }
}
function creatures(t,add){
 const visitors=Object.values(t.lore?.creatures||{})
 for(const c of visitors){
  const publicRows=(t.events||[]).filter(e=>e.creature===c.name&&(!e.kind||e.kind===c.kind))
  const rows=[]
  for(const e of c.history||[]){
   const arrival=/ recognized | came back to the gate/.test(e.text)
   const end=/ drove .+ from the valley/.test(e.text)
   const oath=/followed the scent| remembered .+ and left/.test(e.text)
   const raid=e.text.includes('watched the raid')
   const title=arrival?(e.text.includes('came back')?'An old friend returns':'A sighting of '+c.name):end?'Driven from the valley':
    oath?'An offering':raid?'A witness to the raid':'A divided watch'
   const camera=arrival?focus('monster'):raid?view('square'):end?view('highkeep'):view('gates')
   rows.push(at(e,camera,arrival?7:end||oath?9:raid?5:2,oath?'wizard':'monster',title))
  }
  for(const e of publicRows){
   if(e.gardenId||e.herdId)continue
   if(e.den){
    if(c.visits>1&&e.time===c.lastSeen)rows.push(at(e,focus('monster'),10,'monster',c.name+' returns'))
    continue
   }
   const site=e.truce?view('gates'):e.type==='heroes'?view('gates'):e.buildingId?focus('building:'+e.buildingId):view('shore')
   const opening=/old friend returns|two sides to the tale/i.test(e.title)
   rows.push(at(e,opening?focus('monster'):site,e.truce?12:e.title==='The valley is safe'?11:opening?8:4,e.truce?'wizard':'monster'))
  }
  for(const e of t.garden?.stories||[])if(e.creature===c.name&&e.kind===c.kind)rows.push(at(e,view('glass'),8,'garden'))
  for(const p of [t.troupe?.play,...(t.troupe?.history||[])]){
   if(p?.settled&&!p.cancelled&&p.kind===c.kind&&p.beast===c.name)rows.push(at({...p,time:p.day+.5},view('square'),3,'theatre'))
  }
  if(!rows.length)continue
  const title=c.visits>1?'The return of '+c.name:c.name+' in '+t.name
  add('creature',c.kind+'-'+c.name,title,'monster','Wilds',rows,72+(c.visits>1?20:0)+(c.peace&&c.raids?24:0))
 }
}
function expeditions(t,add){
 const journal=t.depths?.history||[]
 const parties=new Map()
 for(const e of journal.slice().reverse()){
  if(e.partyId==null||!e.chamberId)continue
  if(!parties.has(e.partyId))parties.set(e.partyId,[])
  parties.get(e.partyId).push(e)
 }
 for(const [id,log] of parties){
  const start=log.find(e=>e.title==='Down the stair')
  if(!start)continue
  const party=start.text.split(' set out for ')[0]
  const rescue=log.find(e=>e.title==='A rescue underground')
  const news=(t.events||[]).filter(e=>e.partyId===id)
  const goodbye=news.find(e=>e.title==='On the road again')
  const rows=log.map(e=>{
   if(rescue&&e.title==='A narrow escape'&&e.text.startsWith(rescue.text)){
    const remainder=e.text.slice(rescue.text.length).trim()
    if(remainder)return at({...e,text:remainder},view('inn'),7,'inn')
   }
   const chamber=t.depths.chambers?.find(c=>c.id===e.chamberId)
   const returned=/settles up|in daylight/.test(e.title)
   const discovery=/mapped|rescue|escape|brought home/.test(e.title)
   const title=chamber&&/mapped|familiar path/.test(e.title)?chamber.name:e.title
   const camera=returned?view('gates'):e===start?focus('expedition:'+id):focus('chamber:'+e.chamberId)
   return at(e,camera,returned||e===start?9:discovery?7:1,'ruins',title)
  })
  for(const e of news)if(e.title.endsWith(' arrive')||e===goodbye)rows.push(at(e,view('inn'),3,'inn'))
  if(rescue?.heroId){
   // Link a healing order only within this expedition. A returning
   // adventurer keeps their id between unrelated journeys.
   const until=goodbye?.time??log.at(-1).time+1
   for(const e of t.events||[]){
    if(e.heroId===rescue.heroId&&e.goodId==='elixir'&&e.time>=rescue.time&&e.time<=until)
     rows.push(at(e,focus('building:chapel'),9,'wizard'))
   }
  }
  add('expedition',id,party+' below the ruins','ruins','Adventures',rows,
   66+(log.some(e=>/rescue|escape|brought home/.test(e.title))?27:0),['party-'+party])
 }
}
function rituals(t,add){
 const fairs=[t.festivals?.active,...(t.festivals?.past||[])].filter(f=>f?.resolved&&f.origin)
 const feast=e=>{
  const f=fairs.find(f=>f.origin===e.id)
  if(!f)return []
  const place=f.quiet?room('inn'):f.show?view('spire'):f.venue==='market'?view('square'):focus('building:'+f.venue)
  return [at({time:(12*f.day+5)/12,title:f.name,text:f.outcome||f.text},place,6,'festival')]
 }
 const events=(t.events||[]).slice().reverse()
 let war
 const families=new Map()
 for(const e of events){
  if(e.type==='war'&&e.title!=='Peace returns'&&e.title!=='The watch holds firm'){
   war={id:e.id,title:e.title,neighbor:e.neighborId,rows:[at(e,view('highkeep'),7)]}
  }else if(war&&e.neighborId===war.neighbor&&['The watch holds firm','A wall of light','Peace returns'].includes(e.title)){
   if(!war.rows.some(b=>b.title===e.title))war.rows.push(at(e,e.title==='Peace returns'?view('highkeep'):focus('building:castle'),5))
   if(e.title==='Peace returns'){
    add('war',war.id,war.title,'war','Adventures',[...war.rows,...feast(e)],100)
    war=null
   }
  }else if(war&&e.type==='heroes'&&['Reinforcements','The line holds'].includes(e.title)&&!war.rows.some(b=>b.title===e.title)){
   war.rows.push(at(e,view('highkeep'),6))
  }
  if(!e.personId||!e.otherId||!['Wedding bells','A new arrival','A budding romance','A love that lasts','Old rivals make peace','A quiet feud','A quarrel in the square','Frayed tempers','A new friendship','Kindred spirits','Fast friends'].includes(e.title))continue
  const id=pair(e.personId,e.otherId)
  if(!families.has(id))families.set(id,[])
  families.get(id).push(e)
 }
 if(war)add('war',war.id,war.title,'war','Adventures',war.rows,78)
 const name=id=>t.lives?.people?.[id]?.name||t.people?.find(p=>p.id===id)?.name
 for(const [id,events] of families){
  const e=events[0],a=name(e.personId),b=name(e.otherId)
  if(!a||!b)continue
  const rows=events.flatMap(e=>[at(e,e.buildingId?focus('building:'+e.buildingId):view('square'),8),...feast(e)])
  const prior=t.lives?.history?.find(s=>pair(s.personId,s.otherId)===id&&s.log.at(-1)?.time<e.time)
  if(prior){
   rows.push(at(prior.log[0],focus('person:'+prior.personId),7,'inn',prior.names.map(first).join(' & ')))
   rows.push(at(prior.log.at(-1),focus('person:'+prior.otherId),8,'inn',prior.title))
  }
  for(const h of t.indoors?.history||[]){
   if(h.otherId&&pair(h.personId,h.otherId)===id&&h.time<e.time&&h.time>=e.time-10)rows.push(at(h,room(h.buildingId),2,'inn'))
  }
  add('family',id,first(a)+' & '+first(b),'festival','Townsfolk',rows,90,['pair-'+id])
 }
}
// A promise can be a sequel to an earlier one. Both the stored predecessor
// and the two resident ids must agree before linking their diaries.
const threads={
 duet:['inn','The rehearsal','A verse on paper','The chorus'],
 orchard:['summer','The cutting','A fence for the tree','The first pears'],
 craft:['clock','Trading places','The guild trial','A new trade'],
 roof:['inn','The broken shingle','Two lengths of timber','A dry roof'],
 table:['inn','Counting the bowls','A pot on the fire','The last bowl'],
 ferry:['harbour','The mail boat','Pitch and timber','The reply'],
 wild:['bridge','Following the tracks','A trail of markers','The new path']
}
function promises(t,add){
 const stories=[...(t.lives?.active||[]),...(t.lives?.history||[])]
 const performances=[t.troupe?.play,...(t.troupe?.history||[])].filter(p=>p?.settled&&!p.cancelled)
 for(const s of stories){
  if(!s.log?.length||!s.names||!threads[s.kind])continue
  const key=pair(s.personId,s.otherId)
  const earlier=s.previous&&stories.find(a=>a.id===s.previous&&pair(a.personId,a.otherId)===key)
  const [art,one,two,end]=threads[s.kind]
  const publicEnd=(t.events||[]).find(v=>v.storyId===s.id&&v.time===s.log.at(-1).time)
  const camera=({duet:view('inn'),orchard:view('mill'),craft:view('square'),roof:focus('building:'+s.buildingId),table:view('inn'),ferry:view('quay'),wild:view('crossing')})[s.kind]
  const rows=[]
  if(earlier){
   rows.push(at(earlier.log[0],focus('person:'+earlier.personId),7,threads[earlier.kind]?.[0],earlier.title))
   rows.push(at(earlier.log.at(-1),focus('person:'+earlier.otherId),9,threads[earlier.kind]?.[0],earlier.status==='kept'?'A promise kept':'A broken promise'))
  }
  let stage=0
  for(const [i,e] of s.log.entries()){
   const closed=i===s.log.length-1&&s.status!=='open'
   const obstacle=/refuses|must come first|storm washed|missed a wage|so much worry|cannot spare|keeping its last|can spare only|nobody has|frost has|too dry|slippery|neither can|road to .+ closed|watch has/i.test(e.text)
   const title=!i?(publicEnd?.title===s.title?'The promise of '+s.names.map(first).join(' and '):s.title):
    closed?(publicEnd?.title||(s.status==='kept'?end:'A broken promise')):obstacle?'A setback':[one,two][stage++]
   const where=!i||closed?camera:focus('person:'+(i%2?s.otherId:s.personId))
   rows.push(at(e,where,closed||!i?9:obstacle?1:4,art,title||s.title))
  }
  // A play actually based on this promise quotes its entire last entry.
  const play=performances.find(p=>p.day+.5>s.log.at(-1).time&&p.text?.startsWith(s.names.join(' and ')+' have become')&&p.text.endsWith(s.log.at(-1).text))
  if(play)rows.push(at({...play,time:play.day+.5,text:play.text.split('. ').slice(0,2).join('. ')+'.'},view('square'),8,'theatre'))
  const title=earlier?s.names.map(first).join(' & '):s.title
  const rich=earlier&&earlier.status==='broken'&&s.status==='kept'
  const bonus=rich?42:earlier?21:play?18:0
  add('promise',s.id,title,play?'theatre':art,s.kind==='wild'?'Wilds':'Townsfolk',rows,
   59+bonus+(s.kind==='duet'?13:0)+(s.status==='open'?-16:0),['pair-'+key,'promise-'+s.kind])
 }
}
function fledglings(t,add){
 const log=(t.wilds?.history||[]).slice().reverse()
 for(const egg of log){
  if(egg.title!=='Nest building')continue
  const family=log.filter(e=>e.herdId===egg.herdId&&e.time>egg.time)
  const hatch=family.find(e=>/^(New feathers|Nest building|An empty nest|A flight to)/.test(e.title))
  const names=hatch?.text.match(/ found (.+) tucked into the lining/)?.[1]
  if(!names)continue
  const birds=names.split(/, | and /)
  const flight=family.find(e=>e.time>hatch.time&&e.title==='First flight'&&birds.includes(first(e.text)))
  if(!flight)continue
  const leaving=family.find(e=>e.time>flight.time&&e.title==='A new territory'&&first(e.text)===first(flight.text))
  const move=family.find(e=>e.time>hatch.time&&e.time<flight.time&&e.title.startsWith('A flight to'))
  const rows=[egg,hatch,move,flight,leaving].filter(Boolean).map(e=>at(e,focus('herd:'+egg.herdId),5))
  add('flock',egg.id,first(flight.text)+' takes wing','bridge','Wilds',rows,leaving?95:77)
 }
}
function gardens(t,add){
 for(const b of t.garden?.beds||[]){
  const pages=t.garden.stories.filter(e=>e.bed===b.id).slice().reverse()
  const rows=pages.map(e=>at(e,e.title==='A parcel for the chapel'?focus('building:chapel'):e.creature?focus('garden'):view('glass'),e.creature?9:4,'garden'))
  if(!pages.some(e=>e.creature||e.title.startsWith('A rose called')))continue
  add('garden',b.id,b.site,'garden','Seasons',rows,pages.some(e=>e.creature)?85:62)
 }
}
function orchards(t,add){
 for(const tree of t.orchard?.trees||[]){
  const rows=tree.history.slice().reverse()
  if(!rows.some(e=>e.kind==='plant'))rows.unshift({
   time:tree.planted,kind:'plant',title:tree.name+' takes root',
   text:tree.names.join(' and ')+' planted '+tree.name+' beside their cottage.'
  })
  const rank={plant:6,blossom:4,damage:8,harvest:3,gift:9,inherit:12,lost:13}
  const art={plant:'sapling',blossom:'blossom',damage:'pippin',harvest:'pippin',gift:'basket',inherit:'legacy',lost:'frost'}
  const beats=rows.map(e=>at(e,e.kind==='lost'?focus('building:'+tree.homeId):view((e.kind==='gift'?'basket-':'fruit-')+tree.id),rank[e.kind],art[e.kind]))
  const weight=(rows.some(e=>e.kind==='inherit')?98:tree.gifts?88:61)+(rows.some(e=>e.kind==='damage')?14:0)
  add('fruit',tree.id,tree.name,'pippin','Seasons',beats,weight)
 }
}
export function townSagas(t,limit=8){
 if(!t||!Array.isArray(t.chronicle?.choices)||!canRevisit(t,0)||!Number.isFinite(limit)||limit<1)return []
 const candidates=[],allFit=!!memoryCode(t)
 const valid=time=>Number.isFinite(time)&&canRevisit(t,time)&&(allFit||!!memoryCode(t,time))
 function add(kind,key,title,art,category,events,base,tags=[]){
  const beats=selectBeats(events,valid)
  if(beats.length<2)return
  const id='saga-'+kind+'-'+String(key).replace(/[^a-z0-9_-]+/gi,'-')
  const age=t.time-beats.at(-1).time
  const score=base+Math.min(5,beats.length)*4+20/(1+age/7)-Math.min(age*.4,30)
  const keys=['title-'+title,...tags,...beats.flatMap(b=>['quote-'+b.text,'frame-'+b.time+JSON.stringify(b.camera)])]
  candidates.push({kind,id,title,art,category,beats,score,keys})
 }
 drakes(t,add)
 creatures(t,add)
 expeditions(t,add)
 rituals(t,add)
 promises(t,add)
 fledglings(t,add)
 gardens(t,add)
 orchards(t,add)
 const selected=[],taken=new Set(),counts=new Map()
 while(selected.length<Math.floor(limit)){
  let best,value=-Infinity
  for(const c of candidates){
   if(c.keys.some(k=>taken.has(k)))continue
   const score=c.score-37*(counts.get(c.kind)||0)-8*(counts.get(c.category)||0)
   if(score>value){best=c;value=score}
  }
  if(!best)break
  for(const k of best.keys)taken.add(k)
  for(const k of [best.kind,best.category])counts.set(k,(counts.get(k)||0)+1)
  const {id,title,art,category,beats}=best
  const chapters=beats.map(b=>({
   id:id+'-'+b.time,title:b.title,text:b.text,time:b.time,seed:t.seed,town:t.name,
   category,art:b.art||art,code:memoryCode(t,b.time),pace:.24,seconds:14,...b.camera
  }))
  selected.push({id,title,text:summary(beats[0].text),art,category,chapters})
 }
 return selected
}
