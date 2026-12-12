import {catalogue,kindOf} from './species.js'
// Personal histories use stable draws from the world seed. Reading the book,
// restoring a save or framing the game at different rates never rolls a die.
export const speciesNames={dragon:'Dragons',slime:'Slimes',wolf:'Moon wolves',spider:'Silk spiders',golem:'Stone guardians',wraith:'Wraiths'}
const keyOf=m=>m.kind||m.species
export const speciesLabel=(t,id)=>kindOf(t,id)?.plural||speciesNames[id]||id
export const schools={
  'Hearthsong':['A familiar tune turns a frightened animal aside.',0xffba67],
  'Greenweaving':['Seeds sprout wherever the caster walks.',0x95f19b],
  'Starlore':['The caster reads the paths between stars and the old gates.',0xc9a5ff],
  'Tidecalling':['A ribbon of water carries a voice across the valley.',0x87e9ff]
}
const arts=Object.keys(schools)
export const loreOf={
  dragon:['At dusk they bask on the slate above the mill. One spark can cost a season of grain.','gave warmth to a cold hearth','left a family granary in ashes','an ember still warm in the snow'],
  slime:['They follow the scent of warm bread. A well-fed slime can live for a year in a single rain barrel.','found a lost ring in a well','swallowed a whole winter’s preserves','a green bead of glass in the grass'],
  wolf:['White tracks crossing the river at dawn often lead to a moon wolf. A wolf never forgets a voice.','led a lost child home','scattered the lambs on market night','a tuft of silver fur on the latch'],
  spider:['Their thread rings like a harp string in the rain. Weavers will walk miles to gather a single strand.','spun a net under a falling climber','sealed a cottage door in silk','a spool of silver silk'],
  golem:['They slept beside the gate long before there was a town. The sound of an axe in old timber wakes them.','held up a bridge in a flood','broke the orchard wall','a thumbprint pressed into granite'],
  wraith:['Their songs take the voice of someone long gone. At night people leave a candle on the windowsill.','sang a forgotten lullaby','called a loved one into the fog','a frost flower on the window']
}
export const bondLabel=n=>n>=65?'Loves':n>=27?'Trusts':n<=-65?'Hates':n<=-27?'Fears':'Curious about'
const hash=s=>{
  let a=2166136261
  for(const c of String(s))a=Math.imul(a^c.charCodeAt(0),16777619)
  a=Math.imul(a^a>>>16,0x7feb352d); a=Math.imul(a^a>>>15,0x846ca68b)
  return (a^a>>>16)>>>0
}
const draw=(t,s)=>hash(t.seed+'~'+s)/4294967296
const pick=(t,s,xs)=>xs[Math.floor(draw(t,s)*xs.length)]
const choose=(t,xs,tag)=>pick(t,t.tick+':'+tag,xs)
const clamp=(v,min=-100,max=100)=>Math.max(min,Math.min(max,v))
const first=p=>p.name.split(' ')[0]
const who=(t,id)=>t.people.find(p=>p.id===id)
const spellColor=p=>schools[p?.lore?.school]?.[1]||0xffda8c
const schoolFor={Mage:'Starlore',Healer:'Greenweaving',Priest:'Hearthsong',Scholar:'Starlore',Herbalist:'Greenweaving',Ranger:'Tidecalling'}
function origins(t,p){
  const id=p.name+p.id
  const school=schoolFor[p.job] || (p.age>=14&&draw(t,id+'talent')<.129?pick(t,id+'art',arts):null)
  const species=catalogue(t).map(k=>k.kind)
  const kind=species[(p.id+hash(t.seed+'beasts'))%species.length]
  const other=pick(t,id+'other',species.filter(v=>v!==kind))
  const bonds={}
  for(const [key,good] of [[kind,Math.floor((p.id-1)/species.length)%2===0],[other,Math.floor((p.id-1)/species.length)%2!==0]]){
    const score=(good?1:-1)*(29+Math.floor(draw(t,id+key)*61))
    bonds[key]={score,met:0,name:null,reason:'Grew up hearing how one '+loreOf[kindOf(t,key).species][good?1:2]+'.'}
  }
  return {school,magic:school?(p.job==='Mage'?79:25+hash(id+'gift')%39):0,teacherId:null,teacherName:null,bonds,memories:[],casts:0}
}
export function ensureLore(t){
  t.lore??={nextLesson:0,nextKindness:1,creatures:{},lessons:0}
  for(const p of t.people)if(!p.lore)p.lore=origins(t,p)
}
function remember(t,p,text,m,delta=0){
  if(!p)return
  if(m){
    const b=p.lore.bonds[keyOf(m)]??={score:0,met:0}
    b.score=clamp(b.score+delta)
    if(b.last!==m.id)b.met++
    b.name=m.name;b.reason=text;b.last=m.id
  }
  p.memory=text
  const memories=p.lore.memories
  memories.unshift({time:t.time,text,kind:m?.kind||m?.species||null})
  if(memories.length>5)memories.pop()
}
const feelings=(p,s)=>p.lore.bonds[s]?.score||0
const potential=(p,m)=>feelings(p,keyOf(m))+.22*p.lore.magic+(p.lore.bonds[keyOf(m)]?.name===m.name?15:0)
function champions(t,m){
  const adults=t.people.filter(p=>p.age>=16)
  const guardian=adults.reduce((a,b)=>potential(a,m)>potential(b,m)?a:b)
  const opponent=adults.filter(p=>p!==guardian).reduce((a,b)=>feelings(a,keyOf(m))<feelings(b,keyOf(m))?a:b)
  return {guardian,opponent}
}
function crossing(t,m){
  return t.lore.creatures[m.name]??={species:m.species,kind:keyOf(m),name:m.name,visits:0,peace:0,raids:0,lastSeen:t.time,trust:0,friendId:null,history:[]}
}
function log(t,c,text,p){
  c.history.unshift({time:t.time,text,id:p?.id??null})
  c.history.length=Math.min(6,c.history.length)
}
export function sighting(t,m,record){
  ensureLore(t)
  const c=crossing(t,m)
  c.visits++;c.lastSeen=t.time
  const {guardian,opponent}=champions(t,m)
  const known=who(t,c.friendId)
  m.guardian=known?.id||guardian.id;m.opponent=opponent.id===m.guardian?guardian.id:opponent.id
  const scout=known||guardian
  const text=known?m.name+' came back to the gate where '+first(known)+' once offered food. This time it called out first.':
    first(guardian)+' recognized '+m.name+' by '+loreOf[m.species][3]+'. '+first(opponent)+' went straight to warn the watch.'
  remember(t,scout,text,m,6)
  remember(t,opponent,'I warned the watch as soon as I heard about '+m.name+'.',m,-3)
  log(t,c,text,scout)
  record(t,'society',known?'An old friend returns':'Two sides to the tale',text,'ruins',scout.id,{otherId:opponent.id,species:m.species,kind:keyOf(m),creature:m.name,thread:spellColor(scout)})
}
function social(a,b,connect,good){
  if(!b||a===b)return ''
  const rel=a.relations.find(r=>r.id===b.id)
  if(rel&&!['Friend','Rival'].includes(rel.type))return ''
  if(good&&rel?.type!=='Friend'){
    connect(a,b,'Friend')
    return rel?' They made peace on the walk home.':' They went home as friends.'
  }
  if(!good&&rel?.type!=='Rival'){
    connect(a,b,'Rival')
    return rel?' It cost them their friendship.':' A rivalry began that night.'
  }
  return ''
}
export function intervene(t,m,ward,record,connect){
  if(ward)return false
  const c=crossing(t,m), {guardian,opponent}=champions(t,m)
  const a=who(t,c.friendId)||who(t,m.guardian)||guardian
  const b=[who(t,m.opponent),opponent,guardian].find(p=>p&&p!==a)
  const cost=2+hash(m.name)%4
  // Previous kindness is remembered by this individual, independently of
  // the way townsfolk feel about the rest of its species.
  const confidence=potential(a,m)+feelings(b,keyOf(m))*.38+c.trust*.56
  const disposition={sociable:.18,greedy:-.14,skittish:-.07,proud:-.11,territorial:-.08,curious:.06}[m.temperament]||0
  const chance=clamp((confidence-13)*.006+disposition,.055,.84)
  const offer=t.food>=cost+t.population && !m.offered && draw(t,m.id+'hearth')<chance
  const quiet=c.friendId===a.id&&c.trust>22&&draw(t,m.id+'return')<.84
  if(offer||quiet){
    const price=quiet?0:cost
    t.food-=price
    c.trust=clamp(c.trust+31);c.friendId=a.id;c.peace++;m.offered=true
    const learned=a.lore.school
    const act=learned?' sang a '+learned+' charm':' held out an open hand'
    const text=quiet?m.name+' remembered '+first(a)+' and left '+loreOf[m.species][3]+' at the door. The chapel gained '+Math.min(8,100-t.favor)+' favour.':
      first(a)+act+' and left '+price+' food at the gate. '+m.name+' followed the scent back into the hills. '+first(b)+' helped carry the bowl.'+social(a,b,connect,true)
    if(quiet)t.favor=Math.min(100,t.favor+8)
    if(learned){a.lore.magic=clamp(a.lore.magic+2,0,100);a.lore.casts++}
    t.happiness=clamp(t.happiness+4,0,100)
    remember(t,a,text,m,17);remember(t,b,text,m,23);log(t,c,text,a)
    record(t,'magic',quiet?'A gift from '+m.name:'A truce with '+m.name,text,'ruins',a.id,{otherId:b.id,species:m.species,kind:keyOf(m),creature:m.name,thread:spellColor(a),truce:true})
    t.monster=null;t.nextMonster=t.time+4+hash(m.name+m.id)%5
    return true
  }
  if(!m.offered && feelings(b,keyOf(m))<-55 && draw(t,m.id+'warning')<.48){
    m.offered=true
    const reason=b.lore.bonds[keyOf(m)]?.met>1?'remembered the last visit':'refused to wait'
    const effect=b.lore.school?'traced a '+b.lore.school+' seal in the dust':'sounded the warning bell'
    m.health=Math.max(1,m.health-1)
    const text=first(b)+' '+reason+' and '+effect+'. '+m.name+' backed away. '+first(a)+' had hoped to make peace.'+social(a,b,connect,false)
    if(b.lore.school)b.lore.casts++
    remember(t,a,text,m,4);remember(t,b,text,m,-8)
    log(t,c,text,b)
    record(t,'society','A divided watch',text,'castle',b.id,{otherId:a.id,thread:spellColor(b),species:m.species,kind:keyOf(m),creature:m.name})
    return true
  }
  return false
}
export function witnessRaid(t,m,record,connect){
  const c=crossing(t,m);c.raids++;c.trust=clamp(c.trust-13)
  const group={wood:['Woodcutter','Carpenter'],dreams:['Healer','Bard','Priest'],ore:['Smith','Mason'],gold:['Merchant','Weaver'],grain:['Miller','Farmer','Baker']}[m.diet]||['Beekeeper','Farmer','Baker']
  const p=choose(t,t.people.filter(v=>group.includes(v.job)),'witness')||t.people[0]
  const friend=choose(t,p.relations.filter(r=>['Spouse','Friend','Sweetheart','Parent','Child'].includes(r.type)),'confidant')
  const q=who(t,friend?.id)
  const text=m.name+({dreams:' kept the whole house awake.',wood:' crushed my stack of seasoned oak.',gold:' found the coins hidden in the till.',ore:' scattered ore across the forge.',grain:' carried off our flour.'}[m.diet]||' got into our stores. We had worked for days to fill them.')
  remember(t,p,text,m,-42)
  if(q)remember(t,q,first(p)+' told me what happened when '+m.name+' came. I left a lantern burning until dawn.',m,-17)
  log(t,c,first(p)+' watched the raid. '+text,p)
  // Attach witnesses to the original account, preserving its economic details.
  const ev=t.events[0]
  ev.personId=p.id; ev.creature=m.name
  if(q){ev.otherId=q.id;ev.text+=' '+first(q)+' stayed with '+first(p)+' until dawn.'}
}
export function departure(t,m,whoWon,record){
  const c=crossing(t,m), p=who(t,m.guardian)
  const text=whoWon+' drove '+m.name+' from the valley.'
  log(t,c,text,p);c.trust=clamp(c.trust-8)
  if(p)remember(t,p,text+' I still look for tracks at the gate.',m,5)
}
export function spellcaster(t){
  ensureLore(t)
  const pool=t.people.filter(p=>p.lore.school && p.age>=12)
  const p=choose(t,pool.filter(p=>p.lore.magic>=35),'master')||pool[0]||t.people[0]
  p.lore.casts++;p.lore.magic=clamp(p.lore.magic+3,0,100)
  return p
}
export function practise(t,hour,record,connect){
  ensureLore(t)
  const m=t.monster
  if(m){
    const advocate=who(t,m.guardian), rival=who(t,m.opponent)
    if(advocate)advocate.activity='Looking for '+m.name+' at the bridge'
    if(rival)rival.activity='Watching for '+m.name+' by the gate'
  }
  if(hour===14){
    // Lessons ripen into independent skills. Students can in turn mentor
    // another generation even after their own teacher has retired.
    for(const p of t.people)if(p.lore.teacherId && p.lore.magic<45)p.lore.magic+=1
  }
  if(hour!==14 || t.time<t.lore.nextLesson)return
  t.lore.nextLesson=t.time+3+hash(t.seed+t.tick+'lesson')%4
  const mentors=t.people.filter(p=>p.lore.magic>=40&&p.age>=18)
  const teacher=choose(t,mentors,'mentor')
  if(!teacher)return
  const close=teacher.relations.filter(r=>r.type!=='Rival').map(r=>who(t,r.id)).filter(p=>p&&p.age>=8&&!p.lore.school)
  const pupil=choose(t,close.length?close:t.people.filter(p=>p.age>=8 && !p.lore.school && p.homeId===teacher.homeId),'pupil')
  if(!pupil)return
  const art=teacher.lore.school
  Object.assign(pupil.lore,{school:art,magic:16+hash(pupil.name)%17,teacherId:teacher.id,teacherName:teacher.name})
  teacher.lore.magic=clamp(teacher.lore.magic+2,0,100)
  teacher.lore.casts++;t.lore.lessons++
  const result={Hearthsong:'a row of cold lamps lit one by one',Greenweaving:'white flowers opened between the flagstones',Starlore:'a tiny constellation turned in a bowl of water',Tidecalling:'a wave rose from a cup and curled around a finger'}[art]
  const text=choose(t,[
    first(teacher)+' taught '+first(pupil)+' the first spell of '+art+'. On the third try, '+result+'.',
    'The tower bells went quiet. With '+first(teacher)+' guiding '+first(pupil)+' through a '+art+' charm, '+result+'.',
    first(pupil)+' had almost given up on '+art+'. Then '+first(teacher)+' whispered a hint and '+result+'.'
  ],'lesson')+social(teacher,pupil,connect,true)
  const beloved=Object.keys(teacher.lore.bonds).sort((a,b)=>feelings(teacher,b)-feelings(teacher,a))[0]
  const view=pupil.lore.bonds[beloved]??={met:0,name:null,score:0}
  view.score=clamp(view.score+Math.round((feelings(teacher,beloved)-view.score)*.24))
  view.reason=first(teacher)+' shared a story about '+speciesLabel(t,beloved).toLowerCase()+' during a lesson.'
  remember(t,teacher,text);remember(t,pupil,text)
  teacher.activity='Teaching '+first(pupil)+' at the tower'
  pupil.activity='Studying '+art+' at the tower'
  record(t,'magic','A first spell',text,'wizard',pupil.id,{otherId:teacher.id,thread:spellColor(teacher),lesson:true})
}
