// The river descending from the chamber sluices ends in a great inland sea.
// Each crossing has an integer departure, landing and return tick. In particular
// the ferry never takes a draw from the town's generator or changes its books.
const {sin,cos,hypot,atan2,PI,min,max,floor}=Math
const hash=s=>{
  let h=2166136261
  for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619)
  h=Math.imul(h^h>>>16,0x7feb352d)
  h=Math.imul(h^h>>>15,0x846ca68b)
  return (h^h>>>16)>>>0
}
const draw=(seed,key)=>hash('salt:'+seed+':'+key)
const pick=(seed,key,rows)=>rows[draw(seed,key)%rows.length]
const mapCache=new Map()
const names={
  palace:['House of the Ninth Tide','Hall of the Pearl Regent','Palace of the Final Summer','Court of the Silent Oars'],
  bell:['The Widow’s Towers','Twin Bells of Oriel','The Bronze Vigil','The Mourning Spires'],
  bloom:['Isle of Falling Blossom','The Sunless Orchard','Garden of Lost Names','The Hanging Bower'],
  gaze:['The Unblinking Eye','Prism of the Deep','The Midnight Oracle','Watch of the Veiled Star'],
  whale:['The Leviathan’s Rest','The Bone Cathedral','The Whale King’s Tomb','The Titan’s Cradle'],
  choir:['The Choir of Ice','The Quartz Organ','The Siren’s Choir','The Singing Glass']
}
export function seaPlan(seed){
  const k=String(seed)
  if(mapCache.has(k))return mapCache.get(k)
  const n=draw(k,'size')%3===1?5:6
  const offset=(key,width=1)=>(draw(k,key)/4294967296*2-1)*width
  const side=offset('shore')<0?-1:1
  const order=['bell','bloom','gaze','whale']
  for(let i=order.length-1;i>0;i--){
    const j=draw(k,'lot'+i)%(i+1)
    ;[order[i],order[j]]=[order[j],order[i]]
  }
  const slots=[
    ['palace',0,-9.6,5.03],
    [order[0],-15.53,-8.36,4.55],
    [order[1],15.53,-8.36,4.55],
    [order[2],-((n===6&&side<0)?9.34:12.43),8.62,4.37],
    [order[3],((n===6&&side>0)?9.34:12.43),8.62,4.37]
  ]
  if(n===6)slots.push(['choir',side*20.36,6.99,3.62])
  const sites=slots.map(([kind,u,v,radius])=>{
    const x=u+offset(kind+'x',kind==='palace'?2.61:.79)
    const z=v+offset(kind+'z',kind==='palace'?.52:.79)
    const r=radius+offset(kind+'r',.19)
    const angle=atan2(-x*.128,-z)
    return {id:kind,kind,name:pick(k,kind+'name',names[kind]),x,z,r,angle}
  })
  const dock={x:0,z:14.4,angle:PI}
  const plan={sites,dock}
  if(mapCache.size>=64)mapCache.delete(mapCache.keys().next().value)
  mapCache.set(k,plan)
  return plan
}

// Vessel centre follows a stem in front of the quay, then a curved channel
// along z=0, turning bow-first toward the landing. The same track is charted
// in the ledger, including the short approaches to both moorings.
const mooring={x:0,z:12.6,angle:PI}
export function seaTrack(site){
  const {x,z,r,angle}=site,dx=sin(angle),dz=cos(angle)
  const gap=1.12*r+1.55
  const end={x:x+dx*gap,z:z+dz*gap}
  const points=[mooring,{x:0,z:4.1}]
  if(site.kind==='palace'){
    points.push({x:end.x+dx*1.14,z:end.z+dz*1.14},end)
  }else{
    const turn=max(.84,min(2.11,Math.abs(end.z)+.71))
    points.push({x:0,z:0},{x:end.x+dx*turn,z:0},end)
  }
  return points
}
const first='Alda Beren Corin Dalia Enid Fenn Galen Hester Ivo Juniper Keir Leith Mira Nell Otis Pearl Quill Rowan Silas Tali Una Vale Wynn Yarrow Zora'.split(' ')
const last='Brine Pearl Deepwell Dory Windlass Wake Fathom Shell Crane Tides Salt Dusk Plover Hawser Copper Gull Glass Brook Tidepool Reed'.split(' ')
const roles=['Coxswain','Diver','Diver','Rigger','Restorer']
const ships=['The Sunken Moon','Mercy of the Deep','Three Lanterns','The Grey Petrel','The Paper Nautilus','The Silver Herring','The Patient Star','The Last Albatross']
const patrons={palace:'heart',bell:'gate',bloom:'garden',gaze:'orrery',whale:'archive',choir:'font'}
export const islands={
 palace:{
  shore:'Water slides through a row of marble doorways. The regent’s table still bears a single plate.',
  task:'read the flooded mosaics',find:'the regent’s signet',repair:'the old audience hall',
  wonder:'The Silent Court',omen:'every empty doorway opens onto the same midsummer evening',
  hazard:'a fall of heavy marble',wares:['a portrait cut into a ruby','a banquet token','a silver place card','a coral chessman']
 },
 bell:{
  shore:'Two towers lean out of the same pool. Their shadows meet only when the water lies still.',
  task:'measure the submerged belfry',find:'a bronze bell tongue',repair:'the tower hoists',
  wonder:'The Tide Bell',omen:'a full peal sounds from the bells beneath the water',
  hazard:'a swinging counterweight',wares:['a bell founder’s stamp','a coil of copper braid','a choir token','a bronze dove']
 },
 bloom:{
  shore:'Roots clutch the shattered walls. Each fruit holds a tooth of glass instead of a seed.',
  task:'map the buried rootstock',find:'a sprig of living silver',repair:'the ancient nursery',
  wonder:'The Ghost Harvest',omen:'the trees cast a hundred petals into the windless air',
  hazard:'a tangle of pale roots',wares:['a seed in amber','a blossom of blown glass','a blue orchid bulb','a gilded grafting knife']
 },
 gaze:{
  shore:'The iris remembers the last star it saw. A fishing line lowered here rises luminous.',
  task:'align the sighting marks',find:'a smoked lens',repair:'the mirror mount',
  wonder:'The Open Eye',omen:'the eye shows the crew stars yet to rise above the valley',
  hazard:'a blinding glint',wares:['a glass eyelid','a sailor’s astrolabe','a vial of star dust','an etched compass dial']
 },
 whale:{
  shore:'A great rib cage rises out of the shallows. Pilgrims have tied their wishes to the bones.',
  task:'trace the leviathan’s spine',find:'a tooth carved with a sea chart',repair:'the whalebone shrine',
  wonder:'The Long Breath',omen:'a current passes through the ribs like one enormous breath',
  hazard:'a thrashing eel',wares:['a shell flute','a prayer knot','a bone whistle','a pearl the size of a plum']
 },
 choir:{
  shore:'Hollow crystals grow through the island. When waves break at their feet the whole shore sings.',
  task:'sound the hollow crystals',find:'a tuning key of lapis',repair:'the crystal wind chest',
  wonder:'The Lost Chord',omen:'a forgotten harmony shakes the salt from the vault',
  hazard:'a splinter of singing crystal',wares:['a piece of the first hymn','a crystal reed','a silver tuning fork','a deep blue geode']
 }
}
export const stageNames=['Uncharted','Landing marked','Treasure raised','Restored','Awakened']
export const targets=[1,6,15,30]
export const patron=id=>patrons[id]
// Each hand carries a private reason to take the ferry. A promise comes due
// when the crew brings news of the specialist’s awakened island back to port.
export const promises={
  palace:['Keeps a tattered scrap of embroidery and wants to identify its crest.','The embroidered crest belongs to the last regent. The old scrap is now sewn into the ship’s pennant.'],
  bell:['Wants to hear the evening bells once described in a letter from a grandparent.','The bells rang the same four notes written in the letter. Every watch now closes with that call.'],
  bloom:['Has been trying to grow an orchard in a lightless cellar.','A petal wrapped in wet sailcloth put out a pale shoot below deck. The cellar has its first sapling.'],
  gaze:['Lost a teacher at sea and still searches the charts for the star that guided them.','A star appeared in the margin of the old chart. The crew put the teacher’s name beside it.'],
  whale:['A family story tells of a prayer tied beneath the ribs before the water rose.','Under the last rib, a knot in the family colours came free. It now hangs above the cabin door.'],
  choir:['Remembers only the opening line of a lullaby from the drowned shore.','The missing refrain rose out of the pipes. The words are now written on the flyleaf of the log.']
}
const actual=(t,time)=>t.depths?.relics?.filter(r=>r.recoveredAt<=time+1e-8)??[]
function sailors(seed,sites){
 const given=first.slice(),skills=sites.slice()
 return roles.map((job,id)=>{
   const name=given.splice(draw(seed,'diver'+id)%given.length,1)[0]+' '+pick(seed,'family'+id,last)
   const specialty=skills.splice(draw(seed,'skill'+id)%skills.length,1)[0].id
   return {id,job,name,specialty,dives:0,rescues:0,finds:0,bonds:{},memory:'',journal:[]}
 })
}
function create(t){
 const {sites}=seaPlan(t.seed)
 return {
   ship:pick(t.seed,'ship',ships),crew:sailors(t.seed,sites),
   sites:Object.fromEntries(sites.map(s=>[s.id,{visits:0,stage:0,work:0,dates:[],cargo:[],log:[]} ])),
   history:[],pilgrims:0,processions:0,festival:null,voyage:null,sailings:0,restored:0,awakened:0,returned:0,rescues:0,finds:0,
   next:12
 }
}
function log(d,time,site,title,text,who){
 const note={time,site:site.id,title,text,who:who.id}
 d.history.unshift(note)
 if(d.history.length>24)d.history.pop()
 const save=d.sites[site.id].log
 save.unshift(note)
 if(save.length>4)save.pop()
 who.memory=text
 for(const sailor of [...new Set([who.id,...crewOn(d.voyage)])]){
    const journal=d.crew[sailor].journal
    journal.unshift(note)
    if(journal.length>4)journal.pop()
 }
}
const crewOn=v=>v?[0,v.leader,v.mate]:[]
function homecoming(t,d,v,time){
 const hand=d.crew.find(c=>c.specialty===v.id)
 if(!hand||hand.honoured||d.sites[v.id].stage<4)return
 const site=seaPlan(t.seed).sites.find(s=>s.id===v.id)
 const other=d.crew[hand.id===v.leader?v.mate:v.leader]
 const work=crewOn(v).includes(hand.id)?'came back with':'heard the news from'
 const story=hand.name+' '+work+' '+other.name+'. '+promises[v.id][1]
 hand.honoured={time,other:other.id,story}
 log(d,time,site,'A promise kept',story,hand)
}
function assign(t,d,tick){
 const chart=seaPlan(t.seed),n=d.sailings+1
 const fav=actual(t,tick/12)
 if(!fav.length){d.next=tick+3;return}
 const scores=chart.sites.map(site=>{
   const s=d.sites[site.id]
   const known=fav.find(k=>k.chamberId===patrons[site.id])
   // Unvisited shores take priority. A previous artifact can guide its
   // finder's apprentices to the island where it came from.
   const score=draw(t.seed,'day'+n+site.id)%27+(!s.visits?100:0)+(known?9:0)-(s.stage===4?34:0)-s.visits*3-(site.id===d.last?25:0)
   return {site,score,known}
 })
 const {site,known}=scores.sort((a,b)=>b.score-a.score)[0]
 const leader=pick(t.seed,'leader'+n,[1,2])
 const specialist=d.crew.find(c=>c.specialty===site.id)
 const mate=specialist&&specialist.id!==leader&&specialist.id!==0&&draw(t.seed,'duty'+n)%3?specialist.id:3+draw(t.seed,'mate'+n)%2
 const leg=site.kind==='choir'?10:site.kind==='palace'?6:8
 const land=tick+leg,sail=land+5+draw(t.seed,'watch'+n)%4,end=sail+leg
 d.sailings=n;d.next=land
 d.voyage={id:site.id,n,leader,mate,start:tick,land,sail,end,mentor:known?.heroId??null}
}
const processionNames={
  palace:'The Regent’s Supper',bell:'Night of the Bronze Choir',bloom:'The Petal Crossing',
  gaze:'The Unseen Stars',whale:'The Procession of Wishes',choir:'The Long Hymn'
}
const seasons=['Spring','Summer','Autumn','Winter']
const customs=['flowering branches','lanterns of amber glass','wreaths of copper leaves','little stars of ice']
function host(t,d,q,time){
  const cycle=floor((time+1/3)/12)
  if(d.awakened<seaPlan(t.seed).sites.length||d.festival?.cycle===cycle||d.festival?.end>time||d.festival?.id===q.id)return
  const season=seasons[cycle%4],visitors=9+draw(t.seed,'pilgrims'+cycle)%16+min(12,d.rescues)
  d.pilgrims+=visitors;d.processions++
  d.festival={id:q.id,cycle,season,visitors,start:time,end:time+7,title:processionNames[q.id]}
  const note=d.crew[0].name+' led '+visitors+' pilgrims ashore with '+customs[cycle%4]+'. For seven days the island will light the sea.'
  log(d,time,q,d.festival.title,note,d.crew[0])
}
// One seven-day pilgrimage begins at the first new landfall in each season.
// The rise and fall of the candlelight are functions of saved simulation time.
export function pilgrimage(t){
  const p=t.soundings?.festival
  if(!p||t.time<p.start||t.time>=p.end)return null
  return {...p,intensity:smooth(min(1,(t.time-p.start)*4,(p.end-t.time)*4))}
}
function land(t,d,tick){
 const v=d.voyage,q=seaPlan(t.seed).sites.find(s=>s.id===v.id),record=d.sites[v.id]
 const a=d.crew[v.leader],b=d.crew[v.mate],s=islands[v.id],time=tick/12
 const aName=a.name.split(' ')[0],bName=b.name.split(' ')[0]
 const lucky=key=>draw(t.seed,'dive'+v.n+key)
 const skill=Number([a,b,d.crew[0]].some(c=>c.specialty===v.id))
 const rapport=a.bonds[b.id]||0
 const relics=actual(t,time)
 const chart=relics.find(r=>r.chamberId===patrons[v.id])
 const mentor=t.depths.heroes?.find(h=>h.id===chart?.heroId)
 const rough=lucky('tide')%100<(record.stage>=3?9:21)
 const rescued=rough&&(skill||rapport>=3||lucky('save')%2)
 const trouble=rough&&!rescued
 const work=trouble?1:2+skill+Number(!!chart)+Number(rapport>=5)+Number(lucky('dredge')%6===0)
 const bond=min(10,rapport+(rescued?3:trouble?-1:1))
 a.bonds[b.id]=b.bonds[a.id]=max(-4,bond)
 for(const c of [a,b,d.crew[0]])c.dives++
 if(rescued){d.rescues++;b.rescues++}
 record.visits++;record.work+=work
 const next=record.work>=targets[record.stage]&&record.stage<4&&
    (record.stage<3||(chart&&d.restored>=3))
 let title,text
 const aid=rescued?bName+' pulled '+aName+' clear of '+s.hazard+'. ':trouble?aName+' lost a basket to '+s.hazard+'. ':''
 if(next){
   const stage=++record.stage
   record.dates.push(time)
   if(stage===1){
     title='Landfall at '+q.name.replace(/^The /,'the ')
     text=a.name+' and '+b.name+' set the first mooring and went ashore to '+s.task+'.'
   }else if(stage===2){
     title='From the depths'
     text=a.name+' found '+s.find+' buried beneath the landing. '+bName+' drew its outline in the log before the salt could dry.'
     record.treasure={who:a.id,time,name:s.find}
     v.cargo=s.find
   }else if(stage===3){
     d.restored++
     title='The work is finished'
     text=b.name+' reset the last stone. After '+record.visits+' landings, the crew had restored '+s.repair+'.'
   }else{
     d.awakened++
     record.patron=mentor?.id??null
     title=s.wonder
     text='Following '+(mentor?mentor.name+'’s instructions':'the guild chart')+', '+aName+' held '+s.find+' up to the light. Now '+s.omen+'.'
   }
 }else{
   const choice=pick(t.seed,'haul'+v.n,s.wares)
   if(!trouble&&!record.cargo.includes(choice)){
     title='A diver’s find'
     text=a.name+' brought up '+choice+'. '+bName+' made a space for it in the ship’s cabinet.'
     v.cargo=choice;record.cargo.push(choice)
   }else if(rescued||trouble){
     title=rescued?'A line thrown in time':'A torn net'
     text=rescued?'The two sailors have sworn to take the next watch together.':'The two sailors quarrelled over the failed haul.'
   }else if(record.stage===4){
     title='Ebb tide at '+q.name.replace(/^The /,'the ')
     text=a.name+' and '+b.name+' went ashore to tend the lamps. At low tide '+s.omen+'.'
   }else{
     title='Another line on the chart'
     text=a.name+' and '+b.name+' worked by lamplight to '+s.task+'.'+(chart?' The guild loaned them the chart for '+chart.name+'.':'')
   }
 }
 if(v.cargo){a.finds++;d.finds++}
 if(rapport<5&&bond>=5)text+=' The two now trust each other in the deepest water.'
 log(d,time,q,title,aid+text,a)
 b.memory=aid+text
 host(t,d,q,time)
 d.next=v.end
}
function process(t,d){
 // Exact event times are reconstructed from the dated guild relics on older
 // saves. This also lets an imported town recover its own salvage ledger.
 while(d.next<=t.tick){
  const tick=d.next,v=d.voyage
  if(!v)assign(t,d,tick)
  else if(tick===v.land)land(t,d,tick)
  else{
    d.returned++;d.last=v.id
    if(v.cargo)d.lastCargo=v.cargo
    const treasure=d.sites[v.id].treasure
    if(treasure&&treasure.deliveredAt==null)treasure.deliveredAt=tick/12
    homecoming(t,d,v,tick/12)
    d.voyage=null
    d.next=tick+3+draw(t.seed,'rest'+v.n)%5
  }
 }
 return d
}
export function ensureSoundings(t){
 if(!t.soundings)t.soundings=create(t)
 return process(t,t.soundings)
}
export function stepSoundings(t){
 if(!t.soundings||t.soundings.next<=t.tick)ensureSoundings(t)
}
const seaRoutes=new WeakMap()
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const lerp=(a,b,u)=>({x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u})
const smooth=u=>u*u*(3-2*u)
export function ferryPath(site){
 if(seaRoutes.has(site))return seaRoutes.get(site)
 const points=seaTrack(site),p=[{...points[0],length:0}]
 function push(pt){
   const prev=p.at(-1)
   if(dist(prev,pt)>.0001)p.push({...pt,length:prev.length+dist(prev,pt)})
 }
 for(let i=1;i<points.length-1;i++){
   const a=points[i-1],b=points[i],c=points[i+1]
   const radius=min(3,dist(a,b)*.45,dist(b,c)*.45)
   const m=lerp(b,a,radius/dist(a,b)),n=lerp(b,c,radius/dist(b,c))
   for(let w=0;w<=12;w++){
     const u=w/12
     push(lerp(lerp(m,b,u),lerp(b,n,u),u))
   }
 }
 push(points.at(-1))
 seaRoutes.set(site,p)
 return p
}
function position(path,u){
 const d=min(1,max(0,u))*path.at(-1).length
 let j=1
 while(j<path.length-1&&path[j].length<d)j++
 const a=path[j-1],b=path[j]
 return lerp(a,b,(d-a.length)/(b.length-a.length))
}
export function ferryPosition(t){
 const v=t.soundings?.voyage,now=t.time*12
 if(!v)return {...mooring,at:'quay',docked:true}
 const site=seaPlan(t.seed).sites.find(s=>s.id===v.id)
 const path=ferryPath(site)
 const landed=now>=v.land&&now<v.sail
 const home=now>=v.sail
 const fraction=landed?1:home?(v.end-now)/(v.end-v.sail):(now-v.start)/(v.land-v.start)
 // Slow down near each quay and let the crew turn the craft while moored.
 const u=landed?1:smooth(min(1,max(0,fraction)))
 const {x,z}=position(path,u),a=position(path,u-.018),b=position(path,u+.018)
 const heading=atan2(b.x-a.x,b.z-a.z)
 const turn=landed?smooth((now-v.land)/(v.sail-v.land)):home?1:0
 const rotate=home?smooth(max(0,1-8*fraction)):0
 return {x,z,angle:heading+PI*(turn+rotate),at:landed?v.id:null,docked:landed}
}
