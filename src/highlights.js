import {canRevisit,memoryCode} from './memories.js'
import {calendar} from './sim.js'
import {seaPlan} from './soundings.js'
import {magicSchool} from './magicSchool.js'

// Histories contain the words spoken at the time. In particular, the keeper,
// rider, title of a performance and occupants of a house can all change.
const vista=view=>({view})
const track=focus=>({focus})
const inside=room=>({room})
const views={ruins:'gates',market:'square',castle:'highkeep',farm:'mill',mill:'mill',inn:'inn'}
const artFor={inn:'inn',wizard:'wizard',ruins:'ruins',market:'festival',castle:'clock',mill:'summer',farm:'summer',chapel:'dawn'}
const seasons={Spring:'dawn',Summer:'summer',Autumn:'garden',Winter:'winter'}
const viewsBySeason={Spring:'crossing',Summer:'quay',Autumn:'mill',Winter:'shore'}
const only=(s,n)=>{
 const words=s.replace(/\s+/g,' ').trim()
 if(words.length<=n)return words
 const prefix=words.slice(0,n-1)
 const end=Math.max(prefix.lastIndexOf('. '),prefix.lastIndexOf('! '),prefix.lastIndexOf('? '))
 return end>38?prefix.slice(0,end+1):prefix.replace(/\s+\S*$/,'').slice(0,n-1)+'…'
}
const weight=(e,words)=>words.test(e.title+' '+e.text)
const byDate=(a,b)=>b.time-a.time||b.score-a.score||(a.id<b.id?-1:a.id>b.id?1:0)
const bump=(counts,key)=>counts.set(key,(counts.get(key)||0)+1)
const penalty=(counts,key,n)=>(counts.get(key)||0)*n

// Select across the journals before ordering by date. A run of war reports
// or daily supper visits should leave room for quieter, one-off stories.
function rank(rows,n){
 const selected=[],counts=new Map(),seen=new Set(),frames=new Set()
 const remaining=rows.sort(byDate)
 while(remaining.length&&selected.length<n){
  let index=-1,high=-Infinity
  for(let i=0;i<remaining.length;i++){
   const e=remaining[i]
   if(seen.has(e.title)||seen.has(e.text)||seen.has(e.id)||frames.has(e.frame))continue
   const value=e.score-penalty(counts,e.category,7)-penalty(counts,e.art,13)
     -penalty(counts,e.camera,12)-penalty(counts,e.time,21)-penalty(counts,e.theme,17)
   if(value>high){high=value;index=i}
  }
  if(index<0)break
  const {camera,theme,score,frame,...e}=remaining.splice(index,1)[0]
  for(const key of [e.id,e.title,e.text])seen.add(key)
  frames.add(frame)
  for(const key of [e.category,e.art,camera,e.time,theme])bump(counts,key)
  selected.push({...e,score})
 }
 return selected.sort(byDate).map(({score,...e})=>e)
}

export function highlights(t,limit=24){
 if(!t||!Number.isFinite(limit)||limit<1||!Array.isArray(t.chronicle?.choices)||!canRevisit(t,0))return []
 const rows=[],buildings=new Set(t.buildings?.map(b=>b.id))
 // If all the choices fit in the current link, every earlier prefix fits
 // too. Only a town beyond the replay window needs per-timestamp checks.
 const complete=!!memoryCode(t)
 const site=bid=>views[bid]?vista(views[bid]):buildings.has(bid)?track('building:'+bid):vista('shore')
 function put(e,source,category,art,place,value,theme=source){
  if(!e?.text||!e.title||!Number.isFinite(e.time)||!canRevisit(t,e.time))return
  if(!complete&&!memoryCode(t,e.time))return
  const age=t.time-e.time
  // Saturating recency bonus lets a remarkable rescue survive mundane news.
  const score=value+36/(1+age/5)-Math.min(60,age*.8)
  const id=source+'-'+(e.id??e.time)
  const camera=place.view?'v:'+place.view:place.focus?'f:'+place.focus:'r:'+place.room
  rows.push({id,title:only(e.title,54),text:only(e.text,156),category,time:e.time,...place,art,camera,frame:camera+'@'+e.time,theme,score})
 }
 for(const mark of t.chronicle.seasons||[]){
  const {season,year}=calendar(t,mark.time)
  const opening=mark.time===0
  const title=opening?'The first morning':season+' of year '+year
  const text=opening?mark.people+' neighbours gathered in '+t.name+' as the first bells of spring rang out.':
   t.name+' opened the season with '+mark.people+' residents, '+mark.gold+' gold and '+mark.forest+'% woodland.'
  put({time:mark.time,title,text},'season','Seasons',seasons[season],vista(opening?'shore':viewsBySeason[season]),opening?70:39)
 }
 for(const e of t.indoors?.history||[]){
  if(!buildings.has(e.buildingId))continue
  const score={story:62,lesson:42,care:79,graduation:87,visit:57}[e.kind]||45
  const place=e.kind==='graduation'?site(e.buildingId):inside(e.buildingId)
  put(e,'room','Townsfolk',artFor[e.buildingId]||'inn',place,score,'room-'+e.kind)
 }
 for(const s of t.lives?.history||[]){
  const last=s.log?.at(-1)
  if(!last)continue
  const category=s.beast?'Wilds':'Townsfolk'
  const art=s.beast?'monster':artFor[s.buildingId]||'inn'
  put({...last,id:s.id,title:s.title},'life',category,art,site(s.buildingId),s.status==='kept'?74:65,'life-'+s.kind)
 }
 // Only use historical entries with a stable destination. No present-day
 // work order or rank is projected onto the picture of an earlier day.
 if(t.chronicle.version===4){
  const lenses={whale:['whalesong','whalesong'],calf:['firstflight','smallshadow'],skycity:['skygarden','ivorybell'],skyport:['mooring','miststair'],airship:['cloudwake','cloudwake']}
  for(const e of t.sky?.tracks||[]){
   const [view,art]=lenses[e.view]||lenses.whale
   put(e,'sky',e.type==='calf'?'Wilds':'Adventures',art,vista(view),e.type==='calf'?91:e.type==='arrival'?48:68,'high-road')
  }
  const tiles=['breach','derrick','tealroof','beacon']
  for(const e of t.repairs?.history||[]){
   if(buildings.has(e.buildingId))put(e,'roof','Townsfolk',tiles[e.stage],track('building:'+e.buildingId),[71,52,51,77][e.stage],'builders')
  }
  const guildArt={ridge:'hours',west:'loom',east:'tradehall'}
  for(const [id,art] of Object.entries(guildArt)){
   const guild=t.guilds?.[id]
   for(const e of guild?.history||[]){
    const landmark=weight(e,/studio|master|succession|inherit|grant|first |keys|promotion|charter/i)
    put(e,'guild-'+id,'Townsfolk',art,inside('guild-'+id),landmark?87:58,'guild-life')
   }
  }
  const seaArt={bloom:'petals',whale:'spine',bell:'crossing'}
  for(const e of t.soundings?.history||[]){
   const art=seaArt[e.site]||'soundings'
   const major=weight(e,/awaken|pilgrim|restore|rescue|treasure/i)
   put(e,'island-'+e.site,'Adventures',art,track('isle:'+e.site),major?89:59,'islands')
  }
  if(t.soundings)for(const q of seaPlan(t.seed).sites){
   const find=t.soundings.sites[q.id].treasure
   if(find?.deliveredAt==null)continue
   const who=t.soundings.crew[find.who]
   put({time:find.deliveredAt,id:q.id,title:'Home from '+q.name,
     text:who.name+' brought '+find.name+' back to Highkeep. The keeper set it on a plinth in the Tide Vault.'},
     'delivery','Adventures','tidevault',track('treasure:'+q.id),83)
  }
 }
 for(const e of t.depths?.history||[]){
  if(!e.chamberId)continue
  const special=/rescue|brought home|seal gives way|narrow escape|chamber mapped/i.test(e.title)
  put(e,'depths','Adventures','ruins',track('chamber:'+e.chamberId),special?90:39,special?'find':'survey')
 }
 for(const e of t.wilds?.history||[]){
  if(!e.herdId)continue
  const special=weight(e,/first flight|new feathers|shelter for|alarm in|empty nest|clutch was left/i)
  put(e,'birds','Wilds','bridge',track('herd:'+e.herdId),special?82:43)
 }
 for(const e of t.garden?.stories||[]){
  if(e.title==='A parcel for the chapel')continue
  const magic=!!e.creature||/glow/.test(e.text)
  put({...e,id:e.bed+'-'+e.time},'garden',magic?'Magic':'Wilds','garden',vista('glass'),magic?87:72)
 }
 for(const e of t.aerie?.history||[]){
  const rare=/rope in the rain|first crossing|crack in the shell|nest beyond/i.test(e.title)
  // On leaving the valley a grown drake's slot is immediately reused by
  // an egg, so look at the eyrie instead of tracking the replacement.
  const perch=!e.aerieId||/nest beyond|crack in the shell/i.test(e.title)
  put(e,'drake','Wilds','flight',perch?vista('aerie'):track('aerie:'+e.aerieId),rare?95:79)
 }
 for(const p of [t.troupe?.play,...(t.troupe?.history||[])]){
  if(!p?.settled||p.cancelled)continue
  // The curtain call is at 20:00, while the theatre is still on stage.
  const e={time:p.day+.5,id:p.performance,title:p.title,text:p.notes?.at(-1)||p.text}
  put(e,'play','Townsfolk','theatre',vista('square'),78)
 }
 const feasts=[t.festivals?.active,...(t.festivals?.past||[])].filter(f=>f?.resolved)
 for(const f of feasts){
  // Settlements happen at 18:00, ten hours after the game's 08:00 epoch.
  const e={id:f.id,time:(12*f.day+5)/12,title:f.name,text:f.outcome||f.notes?.at(-1)||f.text}
  const place=f.quiet?inside('inn'):f.show?vista('spire'):site(f.venue)
  put(e,'feast',f.show?'Magic':'Seasons','festival',place,f.show||f.friends||f.creature?91:64)
 }
 for(const e of t.events||[]){
  if(e.time<0||e.indoorId||e.troupeId||e.aerieId||e.herdId||e.gardenId)continue
  const bid=e.buildingId,title=e.title,where=site(bid)
  const event=(category,art,place,score,theme)=>put(e,'event',category,art,place,score,theme)
  if(e.type==='war'){
   event('Adventures','war',vista('highkeep'),title==='The watch holds firm'?48:94,'war')
  }else if(e.type==='magic'){
   const school=e.lesson&&e.personId&&e.otherId&&magicSchool(e)
   if(school){
    // Every lesson has the same journal title. Name the school here so
    // distinct first spells can both survive the duplicate-title filter.
    put({...e,title:e.title+' in '+school},'event','Magic',school.toLowerCase(),vista('lesson'),93,'lesson-'+school)
    continue
   }
   const sky=['aurora','comet','lightning'].includes(e.spell)
   const art=sky?'aurora':e.truce?'monster':artFor[bid]||'wizard'
   event('Magic',art,sky?vista('spire'):where,e.truce?99:e.lesson?79:e.spell?83:70,'spell-'+(e.spell||e.lesson||'craft'))
  }else if(e.type==='monster'||e.species){
   // Only the arrival guarantees a living target. After a truce or
   // victory the creature may already have left the reconstructed town.
   event('Wilds','monster',e.den?track('monster'):where,e.den?83:76,e.den?'arrival':'encounter')
  }else if(e.type==='heroes'){
   const danger=/escape|reinforcements|line holds/i.test(title)
   const point=e.chamberId?track('chamber:'+e.chamberId):where
   event('Adventures',bid==='castle'?'war':bid==='inn'?'inn':'ruins',point,e.relicId?89:danger?83:51,'party')
  }else if(e.landscape){
   event('Seasons','bridge',track('environment'),/weir|dam|flood|frozen|breach/i.test(title)?84:58,'river')
  }else if(e.type==='weather'){
   const {season}=calendar(t,e.time)
   const snow=/snow|winter/i.test(title)
   const view=snow?'shore':/mist/i.test(title)?'falls':'mill'
   event('Seasons',snow?'winter':seasons[season],vista(view),snow||/thunder|arrives/i.test(title)?77:44,'weather')
  }else if(e.harbourId||e.shipId){
   event('Adventures','harbour',vista('quay'),e.type==='growth'?70:48,'seafaring')
  }else if(e.type==='society'||e.type==='growth'){
   if(e.festivalId&&feasts.some(f=>f.id===e.festivalId&&f.name===title))continue
   if(e.storyId&&t.lives?.history?.some(s=>s.id===e.storyId))continue
   const wedding=/wedding bells|new arrival|fond farewell/i.test(title)
   const bond=/romance|friend|rivals|feud|love that lasts|kindred spirits/i.test(title)
   const art=wedding?'festival':artFor[bid]||'dawn'
   event('Townsfolk',art,where,wedding?99:bond?84:e.otherId?61:43,wedding?'family':bond?'bond':'town')
  }else if(e.goodId&&e.heroId){
   event('Adventures','inn',inside('inn'),76,'aid')
  }
 }
 return rank(rows,Math.floor(limit))
}
