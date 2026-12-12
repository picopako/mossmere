// The workshop store is separate from the town granary. A miller must set
// grain aside before milling it. Only delivered bread goes back into t.food.
// Quantities are integers. Every item is either on a shelf, being worked,
// used by the next craft, delivered or spoiled.
export const recipes={
  barley:{name:'Barley',unit:'sack',site:'farm',jobs:['Farmer'],inputs:{food:3},output:3,hours:2,price:1,keep:14,target:6,activity:'Sorting malting barley',icon:'Wheat',color:'#dba85f',
    note:'The grower sets aside part of the grain harvest. The town keeps enough food for another full day before releasing sacks to the mill.'},
  flour:{name:'Stoneground flour',unit:'sack',site:'mill',jobs:['Miller'],inputs:{barley:3},output:3,hours:4,price:2,keep:8,target:6,activity:'Grinding barley between the millstones',icon:'Wind',color:'#e6d4a6',
    note:'An upgraded mill grinds more quickly. A storm halts the mill and a dry river makes grinding slower.'},
  bread:{name:'Honey bread',unit:'loaf',site:'mill',jobs:['Baker'],inputs:{flour:3,wood:1},output:4,hours:4,price:2,keep:3,target:5,activity:'Baking the day’s honey loaves',icon:'Wheat',color:'#eaae61',
    note:'The baker needs dry firewood and fresh flour for every rack. Loaves ordered by the inn go into the common pantry. Unclaimed bread stales after three days.'},
  flax:{name:'Blue flax',unit:'bundle',site:'farm',jobs:['Farmer','Beekeeper'],inputs:{plot:3},output:3,hours:4,price:1,keep:35,target:6,activity:'Pulling flax from the blue field',icon:'Sprout',color:'#9ac0c9',
    note:'A separate flax patch grows with the rain, rests in winter and suffers when floodwater covers the fields. A blessing speeds the new shoots.'},
  yarn:{name:'Linen yarn',unit:'skein',site:'market',jobs:['Weaver'],inputs:{flax:3},output:3,hours:4,price:2,keep:40,target:5,activity:'Spinning flax at the wheel',icon:'Sparkle',color:'#d8ccc1',
    note:'The weavers split their hours between the wheel and the loom. A new order for cloth can leave them waiting for fresh fibre.'},
  cloth:{name:'Woven blankets',unit:'blanket',site:'market',jobs:['Weaver'],inputs:{yarn:3},output:2,hours:6,price:5,keep:80,target:3,activity:'Setting the loom for a blanket',icon:'Flower2',color:'#cc9ebe',
    note:'The pattern carries the mark of the weaver. Warm blankets protect families during the cold season. The chapel commissions extra cloth for homes with little money.'},
  herbs:{name:'Moonleaf',unit:'sprig',site:'chapel',jobs:['Herbalist','Healer'],inputs:{garden:3},output:3,hours:4,price:2,keep:6,target:5,activity:'Gathering moonleaf in the cloister',icon:'Leaf',color:'#97c38a',
    note:'The cloister garden thrives in spring. Its roots drink from the river. Pollution and bare hills slow the return of the silver leaves.'},
  elixir:{name:'Starlight elixir',unit:'vial',site:'wizard',jobs:['Mage','Healer'],inputs:{herbs:3},output:2,hours:6,price:6,keep:12,target:3,activity:'Catching starlight in glass vials',icon:'Sparkles',color:'#92d7cd',
    note:'Chapel moonleaf holds a little of the tower’s light. The guild orders vials for wounded adventurers. Other vials restore favour at the shrine.'},
  tools:{name:'Iron tools',unit:'set',site:'smithy',jobs:['Smith'],inputs:{ore:1,wood:1},output:2,hours:6,price:5,keep:90,target:3,activity:'Fitting handles to new tools',icon:'Hammer',color:'#9fb7d4',
    note:'The smith draws iron from the same stores as the market. New tools help growers and builders waste less timber. Busy bellows leave soot in the river.'},
}
export const chains=[['barley','flour','bread'],['flax','yarn','cloth'],['herbs','elixir'],['tools']]
export const materials={food:'food',wood:'timber',ore:'ore',plot:'flax stems',garden:'moonleaf tips'}
const keys=Object.keys(recipes)
const day=t=>Math.floor((t.tick+4)/12)
const season=t=>Math.floor(day(t)/12)%4
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const level=(t,id)=>t.buildings.find(b=>b.id===id)?.level??1
const resident=(t,id)=>t.people.find(p=>p.id===id)
const numeric=()=>Object.fromEntries(keys.map(k=>[k,0]))
const first=p=>p.name.split(' ')[0]
function hash(t,s){
  let x=2166136261
  for(const c of t.seed+'-handmade-'+s)x=Math.imul(x^c.charCodeAt(0),16777619)
  x=Math.imul(x^x>>>16,0x7feb352d)
  return (x^x>>>16)>>>0
}
const add=(list,entry,n)=>{list.unshift(entry);if(list.length>n)list.length=n}
const byJob=(t,job)=>t.people.filter(p=>p.job===job)
const grade=value=>value>=88?'Masterwork':value>=75?'Fine':value>=55?'Sound':'Plain'
export const rank=experience=>1+Math.min(4,Math.floor(Math.sqrt(experience/5)))
const shades=['Russet','Indigo','Saffron','Moss','Heather','Amber','Cherry','Madder','Willow','Sea-green']
const motifs=['fern','wren','sunburst','rose','fox','dawn','reed','river','swallow','bee']
function signature(t,good,p){
  const i=hash(t,'mark'+good+p.id)
  if(good==='cloth')return shades[i%10]+' '+motifs[(i>>>8)%10]+' weave'
  if(good==='bread')return ['Clover braid','Hearth round','Beehive loaf','Wren knot','River plait'][i%5]
  if(good==='elixir')return ['Dew of dawn','Comet light','Silver dusk','Moonwake','Amber star'][i%5]
  if(good==='tools')return ['Ashwood grips','Elmwood grips','Hazel handles','Applewood grips'][i%4]
  return recipes[good].name
}

function artisan(w,p){
  return w.artisans[p.id]??={id:p.id,name:p.name,xp:{},batches:0,best:0,earned:0}
}
function store(t,good,p,quantity,quality,path,opening=false){
  const w=t.workshops, r=recipes[good]
  const batch={id:++w.lotNo,good,quantity,left:quantity,personId:p.id,name:p.name,quality,grade:grade(quality),
    title:signature(t,good,p),site:r.site,time:t.time,expires:t.time+r.keep,opening,path}
  w.lots[good].push(batch)
  w.stock[good]+=quantity
  w.made[good]+=quantity
  if(!opening)w.today[good]+=quantity
  add(w.records[good],{...batch},4)
  return batch
}
function draw(w,key,quantity,kind){
  const shelf=w.lots[key], parts=[]
  while(quantity>0){
    const front=shelf[0],n=Math.min(front.left,quantity)
    parts.push({lot:front,n})
    front.left-=n
    if(!front.left)shelf.shift()
    w.stock[key]-=n
    w[kind][key]+=n
    quantity-=n
  }
  return parts
}
function fresh(t){
  const w=t.workshops
  for(const g of keys){
    const shelf=w.lots[g]
    while(shelf[0]?.expires<=t.time)draw(w,g,shelf[0].left,'lost')
  }
}
export function craftNeed(t,g){
  const w=t.workshops
  return w.orders.filter(o=>o.good===g).reduce((s,o)=>s+o.quantity,0)
}
function quote(t,sample=false){
  const w=t.workshops
  for(const g of keys){
    const r=recipes[g],want=craftNeed(t,g)
    const lack=(want+r.target*.48-w.stock[g])/r.target
    const issue=(g==='bread'||g==='barley'||g==='flour')?(t.ledger.price-1)*.2:g==='cloth'&&season(t)===3?.35:g==='tools'&&t.ore===0?.36:0
    const premium=(t.war?.14:0)+(w.lots[g][0]?.quality>=85?.15:0)
    w.price[g]=Math.max(1,Math.round(r.price*clamp(1+lack*.46+issue+premium,.55,2.5)))
    if(sample){
      w.prices[g].push(w.price[g])
      if(w.prices[g].length>24)w.prices[g].shift()
    }
  }
}

function order(t,good,kind,personId,buildingId,quantity,customer,forDays=2,heroId=null){
  const w=t.workshops, r=recipes[good], who=resident(t,personId)
  if(w.orders.length>=16||w.orders.some(o=>o.good===good&&o.kind===kind&&o.buildingId===buildingId))return
  w.orders.push({id:++w.orderNo,good,kind,quantity,personId:personId??null,buildingId,heroId,
    customer:customer||who?.name||t.name,time:t.time,deadline:t.time+forDays,price:quantity*(w.price[good]||r.price),waiting:''})
}
function orders(t){
  const w=t.workshops,d=day(t),b=byJob(t,'Innkeeper')[0]
  order(t,'bread','pantry',b?.id,'inn',t.population>58||t.war?5:4,'The common pantry')
  const target=[...t.people].filter(p=>p.age>=18&&p.wallet&&(w.warm[p.homeId]||0)<=t.time)
  const adult=target[hash(t,'blankets'+d)%target.length]
  if(adult&&(w.born===t.time||season(t)===3||d%2===1)){
    const charity=adult.wallet.coins<w.price.cloth+t.ledger.price
    order(t,'cloth',charity?'gift':'home',adult.id,adult.homeId,1,adult.name,3)
  }
  const patient=t.depths.heroes.filter(h=>h.health<90&&h.partyId).sort((a,b)=>a.health-b.health)[0]
  if(patient||w.born===t.time||d%3===1||t.monster){
    const member=byJob(t,'Healer')[0]
    order(t,'elixir','shrine',member?.id,'chapel',1,patient?.name||'Chapel of Dawn',3,patient?.id)
  }
  if(t.war||d%2===0||w.equippedUntil<=t.time){
    const site=t.war?'castle':d%4?'farm':'cottages'
    const client=byJob(t,site==='farm'?'Farmer':'Carpenter')[0]
    order(t,'tools','repair',client?.id,site,1,t.war?'The watch shelter':site==='farm'?'The orchard':'The carpenters',3)
  }
}
export function ensureWorkshops(t){
  if(t.workshops)return t.workshops
  const w=t.workshops={born:t.time,lastTick:t.tick,lotNo:0,orderNo:0,stock:numeric(),made:numeric(),used:numeric(),sold:numeric(),lost:numeric(),price:numeric(),today:numeric(),
    lots:{},records:{},prices:{},artisans:{},warm:{},patch:{plot:10,garden:8},jobs:[],orders:[],delivery:[],misses:[],
    equippedUntil:0,closed:0,overdue:0,receipts:0,wages:0,lastReport:t.time,shipCall:null}
  for(const g of keys){
    w.lots[g]=[];w.records[g]=[];w.prices[g]=[]
    const r=recipes[g]
    const founders=byJob(t,r.jobs[0])
    for(const p of founders)artisan(w,p)
    // Existing stock is the founding guild's property. It never creates town
    // money or takes ingredients retroactively when migrating an older world.
    const n=({barley:3,flour:3,flax:3,yarn:3,herbs:3})[g]
    if(n&&founders.length)store(t,g,founders[hash(t,g)%founders.length],n,62+hash(t,'quality'+g)%17,[],true)
  }
  quote(t)
  orders(t)
  quote(t,true)
  const hour=(8+2*t.tick)%24
  if(hour===8)for(const g of ['flour','yarn','elixir'])start(t,g,hour,{post(){}})
  return w
}
function regrow(t){
  const w=t.workshops,s=season(t),e=t.ecology,soil=w.patch
  const farm=(t.harvestUntil>t.time?2:1)*(level(t,'farm')*.15+.85)
  const moisture=t.weather==='Rain'?1.33:t.weather==='Storm'?.58:1
  const water=clamp((e.flow+36)/100,.38,1.12)*(t.climate?.dry?.6:1)
  soil.plot=clamp(soil.plot+Math.round([1.5,2.5,1.8,0][s]*moisture*water*farm*(e.flooded?.38:1)),0,16)
  const leaf=[2,1.2,1,.35][s]*moisture*(1-e.pollution/128)*clamp(e.forest/68,.46,1)
  soil.garden=clamp(soil.garden+Math.floor(leaf)+(hash(t,'leaf'+day(t))%100<(leaf%1)*100?1:0),0,12)
  for(const id of Object.keys(w.warm))if(w.warm[id]<=t.time)delete w.warm[id]
  if(s===3||t.climate?.temperature<4){
    for(const p of t.people){
      const life=t.lives.people[p.id]
      if(life&&w.warm[p.homeId]>t.time)life.security=Math.min(100,life.security+3)
    }
  }
  for(const id of Object.keys(w.artisans))if(!resident(t,+id))delete w.artisans[id]
  w.today=numeric()
}
const free=(p,w,t)=>!p.chamberId&&!p.lifeStop&&!w.jobs.some(j=>j.personId===p.id)&&!t.harbour.workers.some(j=>j.personId===p.id)
function available(t,g){
  const w=t.workshops,r=recipes[g]
  for(const job of r.jobs){
    const workers=t.people.filter(p=>p.job===job&&free(p,w,t))
    if(workers.length)return workers[hash(t,g+' shift '+day(t))%workers.length]
  }
}
const extra=(t,k)=>k==='food'?Math.ceil(t.population*1.25):k==='wood'?20:0
export function shortfall(t,g){
  const w=t.workshops,r=recipes[g]
  if(g==='flour'&&t.weather==='Storm')return 'Mill closed for the storm'
  for(const [key,n] of Object.entries(r.inputs)){
    const has=w.stock[key]??w.patch[key]??Math.max(0,t[key]-extra(t,key))
    if(has<n)return 'Needs '+(n-has)+' more '+(recipes[key]?.name.toLowerCase()||materials[key])
  }
  if(!available(t,g))return 'Waiting for a free '+r.jobs[0].toLowerCase()
  return ''
}
function start(t,g,hour,api){
  const w=t.workshops,r=recipes[g]
  if(w.jobs.some(j=>j.good===g)||w.today[g]||w.stock[g]>=r.target+craftNeed(t,g))return
  const speed=level(t,r.site)>=3&&r.hours>=4?2:0
  const hours=Math.max(2,r.hours-speed)+(g==='flour'&&t.ecology.flow<52?2:0)
  if(hour+hours>20||shortfall(t,g))return
  const p=available(t,g),a=artisan(w,p),skill=rank(a.xp[g]||0)
  const trace=[]
  let material=0,n=0
  for(const [key,count] of Object.entries(r.inputs)){
    if(key in w.stock){
      for(const {lot,n:num} of draw(w,key,count,'used')){
        material+=lot.quality*num;n+=num
        for(const prev of lot.path)if(!trace.some(x=>x.id===prev.id))trace.push({...prev})
        trace.push({id:lot.id,personId:lot.personId,name:lot.name,good:key,quality:lot.quality})
      }
    }else if(key in w.patch)w.patch[key]-=count
    else t[key]-=count
  }
  api.post(t,'upkeep',r.name+' · Workshop materials',{personId:p.id,buildingId:r.site})
  const upgraded=level(t,r.site)-1
  const base=n?Math.round((material/n-64)*.4):0
  const care=p.trait==='Meticulous'||p.trait==='Patient'?5:0
  const quality=clamp(42+skill*6+care+base+upgraded*3+hash(t,'craft'+g+t.tick+p.id)%25+(w.equippedUntil>t.time?4:0)-(t.war?5:0),22,100)
  const quantity=r.output+(g==='bread'&&quality>=77?1:0)
  const job={good:g,site:r.site,personId:p.id,name:p.name,activity:r.activity,quantity,quality,started:t.time,due:(t.tick+hours/2)/12,path:trace}
  w.jobs.push(job)
}
function finish(t,job,api){
  const w=t.workshops,g=job.good,p=resident(t,job.personId)
  if(!p)return
  const a=artisan(w,p)
  a.xp[g]=(a.xp[g]||0)+1;a.batches++
  const batch=store(t,g,p,job.quantity,job.quality,job.path)
  const firstMaster=a.best<88&&job.quality>=88
  a.best=Math.max(a.best,job.quality)
  if(g==='tools')t.ecology.pollution=clamp(t.ecology.pollution+.43,0,100)
  if(firstMaster&&t.time-w.lastReport>2){
    api.record(t,'trade','A maker’s mark',p.name+' signed a first masterwork at '+t.buildings.find(b=>b.id===job.site).name+'. The guild recorded “'+batch.title+'” in its book of patterns.',job.site,p.id,{goodId:g})
    w.lastReport=t.time
  }
}
function pay(t,p,n,api,site){
  if(!p||n<1||t.gold<n)return 0
  t.gold-=n;t.book.day.wages+=n;t.workshops.wages+=n
  for(const key of ['coins','pay','net']){
    p.wallet[key]+=n
    t.households[key]+=n
  }
  artisan(t.workshops,p).earned+=n
  api.post(t,'wages','A maker’s commission · '+p.name,{buildingId:site,personId:p.id})
  return n
}
function settle(t,o,api){
  const w=t.workshops,key=o.good,qty=o.quantity
  const p=resident(t,o.personId)
  const ship=o.kind==='ship'&&t.harbour.ships.find(s=>s.id===o.shipId)
  if(ship&&ship.phase!=='docked')return false
  if(w.stock[key]<qty){o.waiting='Waiting for stock';return false}
  // A household pays the agreed price from savings after reserving breakfast.
  // The guild then pays the maker from the same treasury in a separate posting.
  if(o.kind==='home'&&p&&p.wallet.coins<o.price+t.ledger.price){
    if(season(t)!==3){o.waiting='Saving for breakfast';return false}
    o.kind='gift'
  }
  const receipt=o.kind==='ship'||(o.kind==='home'&&p)?o.price:0
  if(o.kind==='home'&&p){
    p.wallet.coins-=receipt
    t.households.coins-=receipt
  }
  if(receipt){
    w.receipts+=receipt;t.gold+=receipt
    api.post(t,'trade',recipes[key].name+' · '+o.customer,{buildingId:o.buildingId,personId:p?.id})
  }
  const parts=draw(w,key,qty,'sold'),batch=parts[0].lot
  const quality=Math.round(parts.reduce((v,q)=>v+q.n*q.lot.quality,0)/qty)
  const maker=resident(t,batch.personId),fine=quality>=75
  const fee=pay(t,maker,Math.min(2,receipt?1+Number(fine):Number(t.gold>24&&fine)),api,batch.site)
  let detail=''
  if(o.kind==='ship')detail='Sold to '+o.customer+' for '+receipt+' gold.'
  else if(key==='bread'){
    t.food+=qty
    api.post(t,'harvest','Fresh loaves for the common pantry',{buildingId:'inn',personId:maker?.id})
    detail=qty+' loaves went to the pantry.'
  }else if(key==='tools'){
    w.equippedUntil=t.time+(fine?3:2)
    const wood=Math.min(200-t.wood,(fine?2:1))
    if(wood>0){
      t.wood+=wood
      api.post(t,'harvest','Boards saved by the joiners',{buildingId:o.buildingId,personId:maker?.id})
    }
    detail='Better tools for '+(fine?3:2)+' days.'+(wood>0?' Saved '+wood+' timber.':'')
    if(t.war&&o.buildingId==='castle'){
      t.happiness=Math.min(100,t.happiness+1)
      detail+=' Repairs to the shelter raised morale.'
    }
  }else if(key==='elixir'){
    const hero=t.depths.heroes.find(h=>h.id===o.heroId&&h.health<100&&h.partyId)
    if(hero){
      const amount=Math.min(100-hero.health,fine?16:9)
      hero.health+=amount
      hero.memory=batch.name+' sent me a vial of '+batch.title+' at the inn.'
      detail=hero.name+' recovered '+amount+' health.'
    }else{
      const gain=Math.min(100-t.favor,fine?3:1)
      t.favor+=gain
      detail=gain?'The shrine restored '+gain+' favour.':'The chapel lamps burned all night.'
    }
  }else if(key==='cloth'){
    w.warm[o.buildingId]=t.time+(fine?18:12)
    const needy=t.people.filter(a=>a.homeId===o.buildingId)
    for(const a of needy){
      const life=t.lives.people[a.id]
      if(life)life.security=Math.min(100,life.security+6)
    }
    if(season(t)===3)t.happiness=Math.min(100,t.happiness+1)
    detail=(o.kind==='gift'?'The chapel gave a blanket to ':'A new blanket went to ')+t.buildings.find(b=>b.id===o.buildingId).name+'.'
  }
  const handover={id:o.id,good:key,buildingId:o.buildingId,personId:p?.id??null,customer:o.customer,time:t.time,quantity:qty,
    price:receipt,wage:fee,makerId:batch.personId,makerName:batch.name,title:batch.title,quality,grade:grade(quality),lot:batch.id,detail}
  add(w.delivery,handover,24)
  w.closed++
  if(p&&maker&&p!==maker&&fine&&o.kind!=='ship'&&t.time-w.lastReport>2&&!p.relations.some(r=>r.id===maker.id)&&hash(t,'tie'+o.id)%5===0){
    api.connect(p,maker,'Friend')
    const text=maker.name+' brought '+first(p)+' a sample of '+recipes[key].name.toLowerCase()+'. Neither noticed the market packing up around them.'
    api.record(t,'society','Friends across the counter',text,o.buildingId,maker.id,{otherId:p.id,goodId:key})
    w.lastReport=t.time
  }else if((o.heroId||o.kind==='gift'||o.kind==='ship')&&t.time-w.lastReport>2&&maker){
    const title=o.kind==='gift'?'A blanket at the door':o.kind==='ship'?'A commission from the quay':'Light for the wounded'
    api.record(t,'trade',title,maker.name+' finished a batch of '+recipes[key].name.toLowerCase()+'. '+detail,o.buildingId,maker.id,{goodId:key,...(o.heroId?{heroId:o.heroId}:{}),...(ship?{shipId:ship.id}:{})})
    w.lastReport=t.time
  }
  return true
}
function closeOrders(t,hour,api){
  const w=t.workshops
  for(const o of w.orders.slice()){
    const ship=o.kind==='ship'&&t.harbour.ships.find(s=>s.id===o.shipId)
    const left=ship&&ship.phase!=='docked'
    let close=false
    if(!left&&(hour===12||hour===18||ship))close=settle(t,o,api)
    if(!close&&(left||t.time>=o.deadline)){
      add(w.misses,{...o,time:t.time,waiting:left?'The ship sailed':o.waiting||'Deadline passed'},10)
      w.overdue++
      if(o.kind==='pantry'||(o.good==='cloth'&&season(t)===3&&!ship))t.happiness=Math.max(0,t.happiness-1)
      close=true
    }
    if(close)w.orders.splice(w.orders.indexOf(o),1)
  }
}
function shipOrder(t){
  const w=t.workshops,ship=t.harbour.ships.find(s=>s.phase==='docked')
  if(!ship||ship.visits<1)return
  const key=ship.id+'/'+ship.visits
  if(w.shipCall===key)return
  w.shipCall=key
  const good=['cloth','bread','tools','elixir'][hash(t,key)%4]
  const id=w.orderNo
  order(t,good,'ship',ship.partnerId,'market',good==='bread'?2:1,'Capt. '+ship.captain.name,1)
  if(id!==w.orderNo){
    const o=w.orders.at(-1)
    o.shipId=ship.id
    o.deadline=Math.max(ship.departAt||t.time+.5,t.time)
  }
}

export function workshopStep(t,hour,api){
  const w=ensureWorkshops(t)
  if(w.lastTick===t.tick)return
  w.lastTick=t.tick
  fresh(t)
  if(hour===6){
    regrow(t)
    orders(t)
  }
  for(const j of w.jobs.slice())if(t.time>=j.due){
    finish(t,j,api)
    w.jobs.splice(w.jobs.indexOf(j),1)
  }
  const open=t.time-w.born>=2/3-1e-6
  if(open&&hour>=10&&hour<=20){
    shipOrder(t)
    closeOrders(t,hour,api)
  }
  if(hour>=8&&hour<=16){
    // The opening guild starts with material already in private hands.
    // Public deliveries and shared-store withdrawals start the following day.
    const priority=['bread','cloth','elixir','tools','flour','yarn','herbs','flax','barley']
    const backlog=new Set(priority.filter(g=>craftNeed(t,g)>w.stock[g]))
    priority.sort((a,b)=>Number(backlog.has(b))-Number(backlog.has(a)))
    for(const g of priority){
      if(!open&&['bread','barley','tools'].includes(g))continue
      start(t,g,hour,api)
    }
  }
  quote(t,hour===20)
}
