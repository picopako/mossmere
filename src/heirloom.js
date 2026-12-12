// An independent ledger. The fruit belongs to households, never the town
// granary. Drawing a cultivar or choosing a recipient cannot alter a replay.
const day=t=>Math.floor((t.tick+4)/12)
const clamp=x=>Math.max(0,Math.min(100,x))
const first=p=>p.name.split(' ')[0]
const now=t=>t.tick/12
const colours=['Honey','Silver','Copper','Amber','Crimson','Ivory','Velvet','Rose','Saffron','Pearl','Ruby','Blush','Winter','Golden','Lemon','Dawn']
const apples=['Pippin','Russet','Bramley','Bough','Cider','Reinette','Pomme','Blossom']
const pears=['Duchess','Bell','Bosc','Sweeting','Drop','Comice','Gage','Butter']
function draw(t,k){
 let h=2166136261
 for(const c of t.seed+'|orchard|'+k)h=Math.imul(h^c.charCodeAt(0),16777619)
 h=Math.imul(h^h>>>16,0x7feb352d)
 return (h^h>>>15)>>>0
}
export function ensureOrchard(t){
 return t.orchard??={trees:[],households:{},history:[],serial:0,picked:0,gifts:0,inheritances:0,lost:0,lastTick:-1}
}
// Call only when loading an existing save, before ensureRegion initializes
// optional ledgers. Replay itself never calls this helper. Keep the saved
// town authoritative if an old branch cannot be reproduced exactly.
export function restoreOrchard(t,replay,memoryCode){
 if(t.orchard)return t.orchard
 if(t.chronicle?.version!==4||!Array.isArray(t.chronicle.choices))return null
 const code=memoryCode(t)
 if(!code)return null
 const rebuilt=replay(t.seed,t.name,code)
 if(!rebuilt?.orchard||rebuilt.tick!==t.tick||rebuilt.rng!==t.rng||rebuilt.serial!==t.serial||
    rebuilt.seed!==t.seed||Math.abs(rebuilt.time-t.time)>1e-8||rebuilt.population!==t.population)return null
 t.orchard=rebuilt.orchard
 return t.orchard
}
const family=(o,homeId)=>o.households[homeId]??={homeId,received:0,given:0,kept:0}
function note(t,b,kind,title,text,otherId=null,amount=0){
 const o=t.orchard
 const row={id:++o.serial,time:now(t),title,text,kind,treeId:b.id,homeId:b.homeId,personId:b.keeperId,otherId,amount}
 for(const [list,max] of [[o.history,48],[b.history,12]]){
  list.unshift(row)
  if(list.length>max)list.pop()
 }
}
function plant(t,source,apple){
 const o=t.orchard,kind=apple?'apple':'pear',id=kind+'-'+source.id
 if(o.trees.some(tree=>tree.id===id))return
 const a=t.people.find(p=>p.id===source.personId),b=t.people.find(p=>p.id===source.otherId)
 if(!a?.homeId||!b)return
 // The social event is filed under the inn. Plant beside the actual cottage.
 const homeId=a.homeId
 const same=o.trees.filter(x=>x.homeId===homeId&&x.stage!=='lost')
 const slot=[0,1,2].find(i=>!same.some(x=>x.slot===i))
 if(slot==null)return
 let expired=o.trees.findIndex(x=>x.stage==='lost'&&x.homeId===homeId&&x.slot===slot)
 if(expired<0&&o.trees.length>=48)expired=o.trees.findIndex(x=>x.stage==='lost')
 if(expired>=0)o.trees.splice(expired,1)
 if(o.trees.length>=48)return
 const root=draw(t,id),suffix=apple?apples:pears
 let name
 for(let i=0;i<=o.trees.length;i++){
  const ix=root+i
  name=colours[ix%colours.length]+' '+suffix[Math.floor(ix/colours.length)%suffix.length]
  if(!o.trees.some(x=>x.name===name))break
 }
 const keeper=apple&&b.age>a.age?b:a
 const tree={id,slot,homeId,names:[a.name,b.name],ids:[a.id,b.id],planted:now(t),name,age:0,
  species:kind,eventId:apple?source.id:null,storyId:apple?null:source.id,stage:'sapling',health:95,
  keeperId:keeper.id,keeperName:keeper.name,heirs:[],recipientId:null,recipientName:null,
  fruit:0,picked:0,gifts:0,inheritances:0,history:[],lastBloom:-1,lastHarvest:-1,damage:0}
 o.trees.push(tree)
 family(o,homeId)
 note(t,tree,'plant',name+' takes root',first(a)+' and '+first(b)+(apple?' planted an apple tree outside their cottage.':' kept a cutting from their pear tree and planted it by the house.'),keeper===a?b.id:a.id)
}
function passOn(t,b,people){
 let keeper=people.get(b.keeperId)
 if(!keeper){
  const previous=b.keeperName
  keeper=[...b.ids,...b.heirs].map(id=>people.get(id)).find(Boolean)
   ??t.people.find(p=>p.homeId===b.homeId&&p.age>=18)??t.people.find(p=>p.homeId===b.homeId)
   ??people.get(b.recipientId)
  if(!keeper)return
  const former=b.keeperId
  b.keeperId=keeper.id;b.keeperName=keeper.name
  b.inheritances++;t.orchard.inheritances++
  note(t,b,'inherit','A new keeper for '+b.name,keeper.name+' took over the care of '+b.name+' from '+previous+'.',former)
 }
 // Kinship is pruned when a citizen retires. Remember potential heirs while
 // the founder is still present, including children born after the planting.
 for(const id of [b.keeperId,...b.ids]){
  for(const tie of people.get(id)?.relations||[]){
   if(tie.type==='Child'&&!b.heirs.includes(tie.id))b.heirs.push(tie.id)
  }
 }
 b.heirs=b.heirs.filter(id=>people.has(id)).slice(-12)
 return keeper
}
function neighbour(t,b,p,people){
 const suitable=q=>q?.homeId&&q.homeId!==b.homeId&&q.id!==p.id
 const friend=people.get(b.recipientId)
 if(suitable(friend))return friend
 let best,top=-Infinity
 const relations=new Map(p.relations?.map(r=>[r.id,r.type]))
 for(const q of t.people){
  if(!suitable(q))continue
  const tie=relations.get(q.id)
  const need=Math.max(0,60-(t.lives?.people?.[q.id]?.food??60))
  const share=t.indoors?.rooms?.[q.homeId]?.pantry===0?10:0
  const score=({Child:48,Parent:42,Friend:26,Spouse:46,Rival:-20}[tie]||0)+need+share+draw(t,b.id+'to'+q.id)%15
  if(score>top){top=score;best=q}
 }
 return best
}
function harvest(t,b,p,people,year){
 b.lastHarvest=year
 const count=b.fruit
 b.fruit=0
 if(!count||!p)return
 const o=t.orchard,h=family(o,b.homeId),unit=b.species
 const recipient=neighbour(t,b,p,people)
 const send=recipient&&count>1?Math.max(1,Math.floor(count/3)):0
 b.picked+=count;o.picked+=count;h.kept+=count-send
 note(t,b,'harvest',b.name+' comes in',p.name+' picked '+count+' '+unit+(count===1?'':'s')+' from '+b.name+'.',null,count)
 if(!send)return
 const repeat=recipient.id===b.recipientId
 b.recipientId=recipient.id;b.recipientName=recipient.name
 o.gifts+=send;b.gifts+=send;h.given+=send
 family(o,recipient.homeId).received+=send
 note(t,b,'gift',repeat?'The basket returns':'A basket at the door',first(p)+' sent '+send+' '+unit+(send===1?'':'s')+' from '+b.name+' to '+recipient.name+(repeat?' again this autumn.':'.'),recipient.id,send)
}
function damage(t,b,n){
 b.health=clamp(b.health-n)
 b.fruit=Math.max(0,b.fruit-Math.ceil(n/8))
 if(b.health>0)return
 b.stage='lost';b.fruit=0;t.orchard.lost++
 note(t,b,'lost','The last branch of '+b.name,b.name+' did not recover. The household has kept its planting record.')
}
function dawn(t,b,people,d){
 const p=passOn(t,b,people),c=t.climate||{},land=t.ecology||{},year=Math.floor(d/48),season=d%48
 const watered=land.irrigation>=1||t.weather==='Rain'
 const stress=(c.moisture<24&&!watered?6:0)+(land.pollution>58?4:0)+(land.flooded?6:0)+(t.weather==='Storm'?7:0)
 const care=p?(p.lore?.school==='Greenweaving'||p.job==='Farmer'?6:4):1
 b.health=clamp(b.health+care)
 if(stress)damage(t,b,stress)
 if(b.stage==='lost'||b.age<5)return
 if(season<12&&b.lastBloom!==year){
  b.lastBloom=year
  const flowers=5+draw(t,b.id+'bloom'+year)%5+Number(b.age>=20)*4
  b.buds=Math.round(flowers*b.health/100)
  note(t,b,'blossom','Blossom on '+b.name,b.name+' opened its first flowers of the spring.')
 }
 if(season<12&&c.today?.low<-1)b.buds=Math.max(0,(b.buds||0)-1)
 if(season===12&&b.lastBloom===year){
  b.fruit=Math.max(0,Math.round(b.buds*b.health/100)+(t.harvestUntil>t.time?3:0)+(watered?1:0))
  b.buds=0
 }
 if(season===31&&b.lastHarvest!==year)harvest(t,b,p,people,year)
 b.stage=season<12?'blossom':season>=31?'bare':season>=24&&b.fruit?'fruit':'green'
}
export function orchardStep(t,hour){
 const o=ensureOrchard(t)
 if(o.lastTick===t.tick)return o
 o.lastTick=t.tick
 const d=day(t),time=now(t)
 if(hour===12||hour===18){
  for(const e of t.events||[]){
   if(e.time<time)break
   if(e.time===time&&e.title==='A love that lasts'&&e.text.includes('planted an apple tree'))plant(t,e,true)
  }
 }
 if(hour===18)for(const s of t.lives?.history||[]){
  if(s.log.at(-1)?.time<time)break
  if(s.kind==='orchard'&&s.status==='kept'&&s.log.at(-1)?.time===time)plant(t,s,false)
 }
 if(!o.trees.length)return o
 const people=hour===6?new Map(t.people.map(p=>[p.id,p])):null
 for(const b of o.trees)if(b.stage!=='lost'){
  b.age=Math.floor((t.tick-Math.round(b.planted*12))/12)
  if(people)dawn(t,b,people,d)
 }
 for(const e of t.events||[]){
  if(e.time<time)break
  if(e.time!==time||e.type!=='monster'||e.title!=='Trouble at the edge of town')continue
  const impacted=o.trees.filter(b=>b.stage!=='lost'&&(e.buildingId===b.homeId||e.buildingId==='cottages'||e.buildingId==='farm'))
  if(!impacted.length)continue
  const b=impacted[draw(t,'damage'+e.id)%impacted.length]
  b.damage++
  note(t,b,'damage','Broken branches',(e.creature||'A raider')+' broke branches on '+b.name+'.')
  damage(t,b,17+draw(t,'loss'+e.id)%16)
 }
 return o
}
