// The watershed runs on the settlement clock. No graphics, frame timing or
// camera decisions affect how much water, grain, timber or money is available.
const clip=(n,a=0,b=100)=>Math.min(b,Math.max(a,n))
const round=n=>Math.round(n*100)/100
export const habitats={orchard:[8.33,.14],ruins:[-16.78,-4.25],river:[-14,9.18],forest:[-14.82,7.36],quarry:[15.58,-6.86],streets:[.18,8.17]}
export function ensureEcology(t){
  return t.ecology??={dam:0,flow:100,forest:94,pollution:5,flooded:false,storage:0,fish:96,scars:[],history:[],treeLosses:{},stage:'Free flowing',rebuildAt:0,lastClean:-10,logging:0,damAge:0,changes:0,filters:0,cleared:0}
}
function mark(t,kind,point,radius){
  const e=t.ecology
  e.scars.push({kind,time:t.time,x:point[0],z:point[1],radius})
  if(e.scars.length>32)e.scars.shift()
}
export function moveIn(t,m){
  const e=ensureEcology(t), habitat=habitats[m.habitat]||habitats.ruins
  mark(t,m.species,habitat,2.65*m.genome.scale)
  const pollution={dragon:8,slime:13,golem:6,spider:2,wraith:4,wolf:1}[m.species]
  e.pollution=clip(e.pollution+pollution*(m.habitat==='river'?1.7:.9))
  e.forest=clip(e.forest-({dragon:5,slime:2,golem:3}[m.species]||1))
  e.den={time:t.time,who:m.name,where:m.habitat,kind:m.kind}
}
export function raidImpact(t,m){
  const e=ensureEcology(t)
  e.pollution=clip(e.pollution+(m.species==='slime'?12:m.diet==='ore'?7:3))
  e.forest=clip(e.forest-(m.diet==='wood'?6:1.25))
  mark(t,m.species,habitats[m.habitat]||habitats.ruins,3.3)
  if(m.habitat==='river'||m.species==='golem')e.damage=(e.damage||0)+.21
}
export function riverDay(t,season,record){
  const e=ensureEcology(t)
  const storm=t.weather==='Storm', rain=t.weather==='Rain'
  const day=Math.floor(t.time+1/3), first=p=>p.name.split(' ')[0]
  const actor=(job)=>t.people.find(p=>p.job===job)||t.people[0]
  const issue=(type,title,detail,place,person)=>{
    e.changes++
    record(t,type,title,detail,place,person?.id,{landscape:true})
  }
  const woodsman=actor('Woodcutter'),carpenter=actor('Carpenter')
  const forge=t.buildings.find(b=>b.id==='smithy').level
  const expansion=t.buildings.filter(b=>b.id.startsWith('cottage-')).length
  const treeCost=Math.max(0,expansion-e.cleared)
  e.cleared=expansion
  e.scars=e.scars.filter(s=>t.time-s.time<36)
  const felling=Math.max(0,t.ledger.lumber||0)
  e.logging+=felling
  const blessed=t.harvestUntil>t.time
  const growth={Spring:2.4,Summer:1.7,Autumn:1.25,Winter:.37}[season]
  e.forest=round(clip(e.forest+growth+.52*rain+.91*blessed-.132*felling-treeCost*2.4-(t.war?.64:0)-.014*e.pollution,17,100))
  if(e.logging>=48 && day>=4){
    const sites=[[-18.5,8],[19,-6],[-21.7,-5],[18.5,8],[-8.6,-13],[6.9,-13.8]]
    const loc=sites[(day+e.changes+expansion)%sites.length]
    mark(t,'logging',loc,2.95)
    e.logging-=48
    if(e.forest<72)issue('growth','The coppice rests',first(woodsman)+' fenced the cut stumps and left the youngest trees to grow. The timber crews will bring home less until the woods recover.','cottages',woodsman)
  }
  if(t.war&&day%3===0){
    mark(t,'war',[18.7,-6.3],3.7)
    e.pollution=clip(e.pollution+5)
  }
  const melt=t.climate?Math.round((t.climate.thaw*.82+t.climate.runoff*.62)*2.7-14*t.climate.ice):0
  const inlet=melt+({Spring:92,Summer:69,Autumn:82,Winter:61}[season])+(storm?58:rain?27:0)+(day%4-1)*3
  const wasFlooded=e.flooded
  const damage=e.damage||0
  e.damage=0
  e.flooded=false
  const need=t.population>=40||expansion>0||t.food<2*t.population
  if(e.dam>0)e.damAge++
  if(e.dam>.45&&((storm&&e.storage>53)||damage>.32||e.damAge>34)){

    e.dam=round(Math.max(0,e.dam-(storm?.79:damage||.48)))
    e.flooded=storm||damage>.32
    e.rebuildAt=t.time+(e.flooded?3:1)
    e.damAge=0
    const grain=e.flooded?Math.min(9,t.food):0
    t.food-=grain
    if(e.flooded)mark(t,'flood',[-13.55,6.2],3.62)
    issue('weather',e.flooded?'The weir breaks':'The old gates come down',e.flooded?
      (storm?'Storm water burst through the spillway. ':'A creature broke the retaining beams. ')+'The river covered the towpath and swept away '+grain+' food.':
      first(carpenter)+' opened the weir for repairs. Silt and tangled reeds are washing down to the lake.','mill',carpenter)
  }else if(damage>0&&e.dam>0){
    e.dam=round(Math.max(0,e.dam-damage));e.rebuildAt=t.time+1
    issue('weather','A gate hangs loose','The night watch found claw marks on the river gate. The current has widened a gap between the beams.','mill',carpenter)
  }else if(!storm&&!t.war&&need&&t.time>=e.rebuildAt&&t.time>2.5&&e.dam<1&&t.wood>=19&&t.gold>=15){
    const start=e.dam===0
    const fraction=Math.min(.34,1-e.dam)
    t.wood-=6;t.gold-=4
    e.dam=round(e.dam+fraction)
    if(start)e.damAge=0
    issue('growth',start?'A weir above the bridge':e.dam===1?'The millpond fills':'A new sluice gate',
      first(carpenter)+(start?' sank oak piles into the channel. The millers want water for the dry months.':e.dam===1?' set the last crossbeam. Stored water will keep the crops growing through dry weather.':' fitted a gate between the beams. Water has begun to pool upstream.')+' The work cost 6 timber and 4 gold.','mill',carpenter)
  }
  const previous=e.storage
  e.storage=round(clip(Math.min(100*e.dam,e.storage+inlet*.28*e.dam-(season==='Summer'?13:6)-22*(1-e.dam))))
  e.flow=Math.round(clip(inlet-(e.storage-previous)*.69-20*e.dam+(e.flooded?48:0),20,100))
  e.stage=e.flooded?'Breached':!e.dam?'Free flowing':e.dam<1?'Partial weir':'Millpond'
  if(wasFlooded&&!e.flooded)issue('weather','The water recedes','The river is back between its banks. Fresh silt lies on the path to the woods.','mill',actor('Fisher'))
  const oldPollution=e.pollution
  const inputs=t.population*.063+forge*.94+Number(t.ore>0)*1.4+Number(!!t.war)*2.8+e.dam*2.1
  const cleansing=e.flow*.027+e.forest*.017+(rain?3.7:storm?6.8:0)+e.filters*1.4+(blessed?2.4:0)
  e.pollution=round(clip(e.pollution+inputs-cleansing,0,100))
  if(e.pollution>46&&t.time-e.lastClean>4&&t.gold>=15){
    const caster=t.people.find(p=>p.lore?.school==='Tidecalling')
    const worker=caster||actor('Fisher')
    const removed=caster?24:15
    e.pollution=clip(e.pollution-removed)
    e.lastClean=t.time;e.filters=Math.min(4,e.filters+1);t.gold-=8
    const text=first(worker)+(caster?' called a clean current through the reeds. ':' cleared the muck from the riverbank. ')+'The town paid 8 gold to plant a new reed bed. Pollution fell by '+removed+' points.'
    if(caster){caster.lore.casts++;caster.lore.magic=Math.min(100,caster.lore.magic+2)}
    record(t,caster?'magic':'society','A cleaner current',text,'mill',worker.id,{landscape:true,thread:caster?0x87e9ff:null})
  }else if(oldPollution<32&&e.pollution>=32){
    issue('weather','The river clouds over','The fishers found soot in their nets. Runoff from the town is building up faster than the river can carry it away.','smithy',actor('Fisher'))
  }
  const target=clip(100-e.pollution*.95-Math.max(0,59-e.flow)*.46-(e.flooded?23:0),12,100)
  e.fish=round(clip(e.fish+(target-e.fish)*.31,10,100))
  e.irrigation=round(clip((1+e.storage*.00165-(e.flooded?.22:0)-Math.max(0,e.pollution-35)*.0028)*(t.climate?.yield||1),.54,1.2))
  if(e.pollution>45)t.happiness=Math.max(0,t.happiness-2)
  e.history.push({day,flow:e.flow,forest:e.forest,pollution:e.pollution,fish:e.fish,storage:e.storage})
  if(e.history.length>24)e.history.shift()
}

export function landscapePanel(t,stats,h){
  const {icon,item,titleLine,stat,locate,date,calendar,escape}=h
  const e=t.ecology
  const pct=x=>Math.round(x)+'%'
  function measure(name,n,color){
    return '<div class="water-metric"><span>'+name+'</span><meter min="0" max="100" value="'+n+'" style="--bar:'+color+'"></meter><b>'+pct(n)+'</b></div>'
  }
  const aquatic=measure('River flow',e.flow,'#81c7dd')+measure('Reservoir',e.storage,'#79b9bd')+measure('Pollution',e.pollution,e.pollution>35?'#ec9777':'#d4bb72')+measure('Fish stocks',e.fish,'#a0d4b0')
  const note=e.flooded?'A breach has flooded the banks. Farmers are counting the losses.':
    !e.dam?'The Glass River runs freely. As the settlement grows, the millers can spend timber and gold on a weir.':
    e.dam<1?'The weir is partly built. The carpenters need 6 timber and 4 gold for each new section.':
    'The weir holds water for the fields. Less water reaches the lower banks, where soot and runoff collect.'
  const bonus=Math.round(((e.irrigation??1)-1)*100)
  let html='<div class="water-status">'+icon('CloudSun',17)+' '+date(calendar(t))+' · '+t.weather+'</div>'
  html+=titleLine('The Glass River')+stat('Mill weir',e.stage)+aquatic+'<p>'+note+'</p>'+locate('environment','View the river')
  html+=stat('Effect on field yields',(bonus>0?'+':'')+bonus+'%')+stat('Reed beds filtering runoff',e.filters)
  if(e.pollution>=35)html+='<p>Runoff is harming the fishery. The fishers and tidecallers can restore the banks with gold from the treasury.</p>'
  html+=titleLine('Growing woodland')+measure('Forest health',e.forest,'#a6c87c')
  if(stats){
    html+=stat('Living trees in new stands',stats.trees)+stat('Saplings · young · mature',[stats.saplings,stats.young,stats.mature].join(' · '))+stat('Average age',stats.averageAge+' days')+stat('Cleared or burned',stats.cleared+stats.charred)+stat('Regrowing',stats.recovering)
  }
  html+='<p>New stands take about 9 to 15 days to mature. Fire, felling and high water leave stumps, then saplings return.</p>'
  if(t.monster)html+=item('monster','PawPrint',escape(t.monster.name),'Settled in the '+t.monster.habitat)
  const incidents=t.events.filter(e=>e.landscape||e.den).slice(0,6)
  if(incidents.length)html+=titleLine('Changes in the valley')+incidents.map(e=>item('event:'+e.id,e.den?'PawPrint':'Leaf',escape(e.title),date(calendar(t,e.time)))).join('')
  return html+item('economy','Coins','View the economy','Harvests, timber and upkeep')
}
