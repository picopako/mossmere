// Body plans are shared. A world's natural history is derived independently of
// its clock, so surveying a species never influences the next visitor.
const bones={
  dragon:[['drake','wyrm','wyvern'],['gold','ore','grain'],6],
  slime:[['ooze','jelly','blob'],['grain','ore','wood'],3],
  wolf:[['hound','wolf','prowler'],['grain','dreams','wood'],4],
  spider:[['spinner','weaver','widow'],['grain','gold','dreams'],4],
  golem:[['colossus','golem','sentinel'],['ore','wood','gold'],5],
  wraith:[['ghost','wraith','shade'],['dreams','gold','grain'],4]
}
const realms={
  orchard:['Honey','Amber','Quince','Briar','Pollen','Apple'],
  ruins:['Rune','Ash','Echo','Glass','Veil','Gloom'],
  river:['River','Reed','Foam','Mist','Rain','Brook'],
  forest:['Oak','Moss','Thorn','Bark','Yew','Fern'],
  quarry:['Iron','Copper','Slate','Flint','Stone','Coal'],
  streets:['Bell','Lantern','Chimney','Gutter','Cobble','Brass']
}
const crests={antlers:'horn',quills:'spine',crystals:'gem',frill:'ruff',crown:'crown',fins:'fin'}
const traits={
  skittish:'Bends away from footsteps and hides at the first alarm.',
  curious:'Follows movement and ventures close to villagers.',
  territorial:'Keeps returning to a favourite stretch of ground.',
  sociable:'Seeks familiar faces and sometimes offers gifts.',
  greedy:'Follows the scent of provisions into town.',
  proud:'Walks the high roads and is slow to give ground.'
}
export const behavior=traits
const times={night:'after nightfall',day:'by daylight',twilight:'at dawn and dusk'}
const places={orchard:'the old orchard',ruins:'the fallen arches',river:'the riverbanks',forest:'the deep woods',quarry:'the stone terraces',streets:'the lanes of the lower town'}
const quirks=['Counts bells by tapping the ground.','Only crosses a shadow backwards.','Collects buttons from travellers.','Leaves neat circles of pebbles behind.','Answers a whistle with three soft notes.','Follows the smell of warm cider.','Pauses whenever the wind turns east.','Waits for the mill to fall quiet.','Sleeps close to running water.','Brings little gifts of blue glass.','Hums along with the evening bells.','Runs in a circle before settling down.','Steals any ribbon the colour of dawn.','Leaves prints that shine in moonlight.']
const starts='Ael Fen Iri Kael Ori Neyr Cora Thu Mor Vey Saff Ell Dae Tor Yvi Rowan Ru Nix Bryn Oth Pere Atha Isla Oma Brin Cind Olo Esh Miri Eira Kel Sol Tove Vim'.split(' ')
const ends='rin dra as en el alis ir ith an ra or eck un nil a ian ell et oth ila iv ul ia reth ya elle ise'.split(' ')
const epithets=['the Quiet','the Last','the Bold','the Elder','the Younger','of the Ford','the Wanderer','the Copper-Eyed','the Lost','the Watchful','of the Vale','the Swift']
function random(seed){
  let h=2166136261
  for(const c of String(seed))h=Math.imul(h^c.charCodeAt(0),16777619)
  return ()=>{
    h=h+0x6D2B79F5|0
    let a=Math.imul(h^h>>>15,1|h)
    a^=a+Math.imul(a^a>>>7,61|a)
    return ((a^a>>>14)>>>0)/4294967296
  }
}
const cache=new WeakMap()
const plural=n=>n.endsWith('wolf')?n.slice(0,-1)+'ves':n.endsWith('jelly')?n.slice(0,-1)+'ies':n.endsWith('colossus')?n.slice(0,-2)+'i':n+'s'
const lim=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
export function catalogue(t){
  if(cache.has(t))return cache.get(t)
  const r=random(t.seed+' natural history'), pick=xs=>xs[Math.floor(r()*xs.length)]
  const result=[],names=new Set(),kinds=new Set()
  const habitats=Object.keys(realms), dispositions=Object.keys(traits)
  const scale0=r()
  // Two related populations per family have contrasting niches. Each inherits
  // pigment, silhouette, activity cycle, food and social instincts.
  for(let branch=0;branch<2;branch++)for(const [species,[roots,food,base]] of Object.entries(bones)){
    const parent=result.find(k=>k.species===species)
    const habitat=pick(habitats.filter(v=>v!==parent?.habitat))
    const diet=pick(food.filter(v=>v!==parent?.diet))
    const crest=pick(Object.keys(crests).filter(v=>v!==parent?.genome.crest))
    let speciesName
    do speciesName=pick(realms[habitat])+crests[crest]+' '+pick(roots)
    while(kinds.has(speciesName))
    kinds.add(speciesName)
    const kind=species+'-'+branch
    const activeHours=pick(Object.keys(times).filter(v=>v!==parent?.activeHours))
    const temperament=pick(dispositions.filter(v=>v!==parent?.temperament))
    const genome={hue:(scale0+result.length*.618033989+(r()-.5)*.09)%1,saturation:.42+r()*.47,crest,scale:.9+r()*.23,build:.86+r()*.33,glow:.25+r()*.72,pattern:pick(['mottled','banded','speckled','marbled']),individual:.5}
    const speed=.86+r()*.43
    const description=(/^[aeiou]/i.test(speciesName)?'An ':'A ')+speciesName.toLowerCase()+' roams '+places[habitat]+' '+times[activeHours]+'. It feeds on '+diet+'.'
    const group={kind,species,speciesName,plural:plural(speciesName),habitat,activeHours,diet,description,genome,temperament,speed}
    const members=[],size=3+Math.floor(r()*3)
    for(let i=0;i<size;i++){
      let name
      do {name=pick(starts)+pick(ends)+(r()>.68?' '+pick(epithets):'')}while(names.has(name))
      names.add(name)
      const individuality=r()
      const temper=i===0||i>1&&r()<.46?temperament:pick(dispositions.filter(v=>v!==temperament))
      const genes={...genome,hue:(genome.hue+1+(r()-.5)*.065)%1,individual:individuality,
        scale:lim(genome.scale+(individuality-.5)*.18,.85,1.2),
        build:lim(genome.build+(r()-.5)*.17,.8,1.25),glow:lim(genome.glow+(r()-.5)*.24,.18,1)}
      const quirk=pick(quirks.filter(s=>!members.some(m=>m.quirk===s)))
      members.push({...group,name,genome:genes,temperament:temper,quirk,
        hp:Math.max(3,base+Math.round((genes.scale-1)*6)+(temper==='proud'?1:0)),
        speed:lim(speed*(1+(r()-.5)*.32),.72,1.44)})
    }
    result.push({...group,members})
  }
  cache.set(t,result)
  return result
}
export function kindOf(t,id){
  return catalogue(t).find(k=>k.kind===id)||catalogue(t).find(k=>k.species===id)
}
export function encounter(t){
  const roll=random(t.seed+':tracks:'+t.tick+':'+t.serial)
  const records=t.lore?.creatures||{}
  const repertoire=catalogue(t).filter(k=>k.species!==t.lastSpecies)
  const visitors=repertoire.flatMap(k=>k.members)
  const familiar=visitors.filter(m=>records[m.name])
  const unknown=visitors.filter(m=>!records[m.name])
  const pool=familiar.length&&roll()<.3?familiar:unknown.length?unknown:visitors
  // Curiosity makes a second visit more likely. A familiar human and a past
  // truce both draw individuals back to the same valley.
  const weights=pool.map(m=>{
    const past=records[m.name]
    const weather=(t.weather==='Rain'&&m.habitat==='river')||(t.weather==='Mist'&&m.habitat==='ruins')
    return (weather?2:1)*(past?.friendId?1.42:1)*(m.temperament==='curious'?1.22:1)
  })
  let n=roll()*weights.reduce((a,b)=>a+b,0),i=0
  while(i<weights.length-1 && n>=weights[i])n-=weights[i++]
  const v=pool[i]
  return {...v,genome:{...v.genome}}
}
