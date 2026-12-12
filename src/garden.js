// Pollination, hereditary colour, winter seed storage and animal encounters.
// None of these draws advances the simulation's common random stream.
const clip=(v,a=0,b=100)=>Math.min(b,Math.max(a,v))
const day=t=>Math.floor((t.tick+4)/12)
const hash=s=>{
 let n=2166136261
 for(const c of s)n=Math.imul(n^c.charCodeAt(),16777619)
 n=Math.imul(n^n>>>16,0x7feb352d)
 return (n^n>>>15)>>>0
}
const draw=(t,key)=>hash(t.seed+'|glass-isle|'+key)
const pick=(t,k,a)=>a[draw(t,k)%a.length]
const who=(t,id)=>t.people.find(p=>p.id===id)
const first=p=>p.name.split(' ')[0]
const seasons=['Spring','Summer','Autumn','Winter']
const roots=['Peach','Crimson','Moon','Porcelain','Snow','Copper','Amber','Mulberry','Honey','Iris','Saffron','Pearl','Sun','Peony','Rose','Briar','Chalk','Butter','Cloud','Silver']
const petals=['Veil','Bell','Queen','Dancer','Chalice','Wing','Crown','Waltz','Fire','Kiss','Silk','Flame','Braid','Promise','Chime','Wish','Lace','Lark','Song','Coronet']
const colours=['#fc809d','#ffeab4','#ca4666','#ecaeff','#f6594f','#ebade0','#fff9eb','#ae95ff','#ffba53','#ff81bf','#91e5e2','#fe9569']
const sites=['The coral walk','The dawn walk','The water stair','The vesper stair']
const moods=['Cold hardy','Salt tolerant','Sweet scented','Long flowering']
const traits=['The roots survive a long frost.','The leaves shed brackish river spray.','Bees visit twice in the same morning.','The last flowers stay open into autumn.']
export const roseTraits=moods
export const roseNotes=traits
function variety(t,g,parents=[],gift=''){
 const i=++g.serial,origin=parents[0],donor=parents[1]
 const choose=(k,arr)=>pick(t,i+k,arr)
 const key=choose('t',roots)
 let name=key+' '+choose('p',petals)
 const names=new Set([...g.beds,...g.archive].map(b=>b.name))
 for(let j=0;names.has(name);j++)name=key+' '+petals[(i+j)%petals.length]+(j>=petals.length?' '+(j+1):'')
 const trait=parents.length?choose('trait',[origin.trait,donor.trait,(origin.trait+1)%4]):draw(t,i+'trait')%4
 const hue=gift?choose('glow',['#fcf3a0','#97f7fa','#e89dff']):parents.length?choose('hue',[donor.hue,origin.hue,choose('mutation',colours)]):colours[(i*3+draw(t,'hue'))%12]
 return {serial:i,name,trait,hue,edge:origin?.hue||choose('edge',['#fff4ca','#ffb3c1','#ffcca0']),gift,
  parents:parents.map(p=>p.name),born:t.time,bloom:parents.length?7:79+draw(t,i+'buds')%21,
  health:parents.length?84:96,seed:draw(t,i+'seed')%4+1,nectar:0,cuts:0,generation:origin?Math.max(origin.generation,donor.generation)+1:1}
}
function tenders(t,g){
 const adults=t.people.filter(p=>p.age>=18)
 const roster=adults.map(p=>({p,score:(['Herbalist','Beekeeper','Healer','Farmer'].includes(p.job)?100:0)+(p.lore?.school==='Greenweaving'?50:0)+draw(t,p.id+'trade')%40})).sort((a,b)=>b.score-a.score).map(x=>x.p)
 const taken=new Set(g.beds.map(b=>b.keeper))
 for(const b of g.beds)if(!who(t,b.keeper)){
  const person=roster.find(p=>!taken.has(p.id))||roster[0]
  if(person){b.keeper=person.id;taken.add(person.id)}
 }
}
export function ensureGarden(t){
 if(t.garden)return t.garden
 const g=t.garden={name:pick(t,'island',['The Roseglass Isle','The Pearl Gardens','The Glass Bower','Summerglass Isle','The Rosewater Court']),
  serial:0,beds:[],archive:[],stories:[],water:71,visits:0,lastNews:-12,crosses:0,lastChange:day(t)-4,cuttings:0,lost:0,nectar:0,encounter:null,dew:0,lastTick:t.tick}
 for(let j=0;j<4;j++)g.beds.push({...variety(t,g),id:'rose'+j,site:sites[j],keeper:null})
 tenders(t,g)
 return g
}
function journal(t,g,b,title,text,api,other=null,extra={}){
 const e={title,text,time:t.time,bed:b.id,personId:b.keeper,otherId:other?.id??null,...extra}
 g.stories.unshift(e);g.stories.length=Math.min(28,g.stories.length)
 if(t.time-g.lastNews>=4&&api?.record){
  g.lastNews=t.time
  api.record(t,extra.kind?'magic':'society',title,text,null,b.keeper,{gardenId:b.id,otherId:e.otherId,...extra})
 }
}
function archive(g,b){
 g.archive.unshift({name:b.name,hue:b.hue,generation:b.generation,seed:b.seed,gift:b.gift,parents:b.parents})
 if(g.archive.length>12)g.archive.pop()
}
function cross(t,g,left,right,api,gift=''){
 const a=who(t,left.keeper),b=who(t,right.keeper)
 if(!a||!b||left.seed<1||right.seed<1||left===right)return
 const old=left.name
 left.seed--;right.seed--
 archive(g,left)
 const rose=variety(t,g,[left,right],gift)
 Object.assign(left,rose,{seed:0})
 g.crosses++;g.lastChange=day(t)
 const rel=a.relations.find(r=>r.id===b.id)
 let reason=''
 if(api?.connect&&a!==b&&(!rel||rel.type==='Rival')){
  reason=rel?' They ended their quarrel over the new seedling.':' They became friends over the nursery trays.'
  api.connect(a,b,'Friend')
 }
 journal(t,g,left,'A rose called '+rose.name,first(a)+' crossed '+old+' with '+first(b)+'’s '+right.name+'. '+(gift?'Pollen carried by '+gift+' made the petals glow. ':'' )+traits[rose.trait]+reason,api,b)
}
function animal(t,g,m,api){
 const b=pick(t,m.name+'bed',g.beds),p=who(t,b.keeper)
 if(!p?.lore)return
 const id=m.kind||m.species
 const affinity=p.lore.bonds[id]??={score:0,met:0,name:null,reason:''}
 const gentle=t.wardUntil>t.time||affinity.score>=20||m.temperament==='curious'||m.temperament==='sociable'||(m.temperament!=='territorial'&&affinity.score>-24&&draw(t,m.name+'visit')%2===0)
 const flower=b.name
 let text
 if(gentle){
   const donor=g.beds.find(other=>other!==b&&other.seed>0)
   text=first(p)+' found gold dust on '+flower+' after '+m.name+' slipped through the gates. The pollen was saved in a blue vial.'
   b.seed=Math.min(12,b.seed+2)
   g.dew=Math.min(100,g.dew+24)
   if(donor&&day(t)-g.lastChange>=3)cross(t,g,b,donor,api,m.name)
   else b.pollen=m.name
 }else{
   const damage=t.weather==='Storm'?45:27
   b.health=clip(b.health-damage)
   b.bloom=clip(b.bloom-damage*2)
   text=m.name+' broke the trellis at '+b.site.toLowerCase()+'. '+first(p)+' gathered the fallen '+flower+' petals and bound the split wood.'
 }
 affinity.score=clip(affinity.score+(gentle?10:-12),-100,100)
 if(affinity.last!==m.id)affinity.met++
 affinity.last=m.id;affinity.name=m.name;affinity.reason=text
 p.lore.memories.unshift({time:t.time,text,kind:id});p.lore.memories.length=Math.min(5,p.lore.memories.length)
 g.visits++
 journal(t,g,b,gentle?'Gold on the petals':'A shattered trellis',text,api,null,{kind:id,species:m.species,creature:m.name})
}
export function gardenStep(t,hour,api={}){
 const g=ensureGarden(t)
 if(g.lastTick===t.tick)return
 g.lastTick=t.tick
 const d=day(t),s=seasons[Math.floor(d/12)%4],c=t.climate,e=t.ecology
 if(hour===6||hour===12||g.beds.some(b=>!who(t,b.keeper)))tenders(t,g)
 const m=t.monster
 if(!m)g.encounter=null
 if(m&&g.encounter!==m.id){
   g.encounter=m.id
   if(m.habitat==='river'||m.habitat==='forest'||draw(t,m.name+':'+d)%3===0)animal(t,g,m,api)
 }
 if(hour===6){
  const rain=t.weather==='Rain'||t.weather==='Storm'
  g.water=clip(Math.round(g.water+(rain?24:1)+(e.storage>25?6:1)+Math.min(9,c.thaw)-(s==='Summer'?10:6)))
  g.dew=Math.max(0,g.dew-3)
  for(const b of g.beds){
   const p=who(t,b.keeper)
   const magic=p?.lore?.school==='Greenweaving'
   const winter=s==='Winter',heat=t.harvestUntil>t.time
   const stress=(g.water<17?9:0)+(c.moisture<24?6:0)+(e.pollution>45&&b.trait!==1?6:0)+(t.weather==='Storm'?13:0)+(winter&&c.today.low<-3&&b.trait!==0?5:0)+(t.war?4:0)
   const gain=(p?5:1)+(magic?3:0)+(heat?7:0)
   b.health=clip(b.health+gain-stress)
   const target=(winter?b.trait===0?28:4:s==='Autumn'&&b.trait!==3?57:100)*b.health/100
   b.bloom=clip(Math.round(b.bloom+clip(target-b.bloom,-19,7+gain)))
   if(b.health<13){
    g.lost++;archive(g,b)
    const saved=b.seed>0
    b.seed=Math.max(0,b.seed-1);b.health=saved?61:36;b.bloom=0
    if(!saved)Object.assign(b,variety(t,g),{health:36,bloom:0,seed:0})
    journal(t,g,b,saved?'Back from seed':'The last stem',saved?'A seed kept under glass will restore '+b.name+' after the outdoor plants failed.':'The gardeners replaced the lost stock with '+b.name+' from the mainland.',api)
   }
  }
 }
 if(hour===12&&s!=='Winter'){
  for(const b of g.beds){
   if(b.bloom<42||t.weather==='Storm')continue
   const bees=(b.trait===2?2:1)+(t.weather==='Clear'?1:0)
   b.nectar+=bees;g.nectar+=bees
   if(b.nectar>=6){b.seed=Math.min(12,b.seed+1);b.nectar-=6}
  }
  if(d-g.lastChange>=6){
   const ready=g.beds.filter(b=>b.bloom>54&&b.seed>=2)
   if(ready.length>1){
    const a=ready.find(b=>b.pollen)||pick(t,d+'mother',ready)
    const b=pick(t,d+'donor',ready.filter(o=>o!==a))
    const gift=a.pollen||'';delete a.pollen
    cross(t,g,a,b,api,gift)
   }
  }
 }
 if(hour===16&&d%3===1){
  const b=g.beds.slice().sort((a,b)=>b.bloom-a.bloom)[0]
  if(b.bloom>73&&t.workshops?.patch&&t.workshops.patch.garden<12){
   const n=Math.min(12-t.workshops.patch.garden,1+Number(b.trait===2))
   t.workshops.patch.garden+=n;g.cuttings+=n;b.cuts+=n;b.bloom-=11
   const healer=t.people.find(p=>p.job==='Healer'&&p.id!==b.keeper)
   journal(t,g,b,'A parcel for the chapel',b.name+' cuttings went to the cloister. '+(healer?first(healer)+' planted them beside the moonleaf.':'The herbalists will use the new growth for elixirs.'),null,healer)
  }
 }
}
