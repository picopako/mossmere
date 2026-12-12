import {catalogue} from './species.js'

// Casting is derived from this season's bill. There is no shared random
// number generator, so inspecting old shows never changes the next visit.
function draw(t,key){
  let x=2166136261
  for(const c of t.seed+'|players|'+key)x=Math.imul(x^c.charCodeAt(0),16777619)
  x=Math.imul(x^x>>>16,0x7feb352d)
  return (x^x>>>15)>>>0
}
const pick=(t,k,a)=>a[draw(t,k)%a.length]
const day=t=>Math.floor((t.tick+4)/12)
const byId=(t,id)=>t.people.find(p=>p.id===id)
const first=p=>p.name.split(' ')[0]
const roles=['Puppet master','Horn player','Organ grinder','Keeper of lights']
const repertoire=['Tells a joke in the first three notes.','Hides a little copper fox in every set.','Collects lullabies from the river villages.','Always makes a place for the children in front.','Can play a pair of horns in harmony.','Sews one silver star into each costume.','Learnt the trade in the winter court.','Leaves a candle burning in every empty theatre.']
const names='Tulla Linnet Bram Senna Oren Elian Rill Clover Nell Tovin Aster Orla Iven Pella Rune Auden'.split(' ')
const families='Silkspar Wren Mask Amberfall Chime Lark Pettigrove Copperbell'.split(' ')
const roads=['west road','high pass','orchard road','coast road']
function commission(t,s){
  const recent=t.events.find(e=>e.time>=t.time-5&&['magic','monster','heroes','war'].includes(e.type)&&e.time>=0)
  const enemies=t.monster||null
  const dragon=pick(t,s.visits+'wing',catalogue(t).filter(k=>k.species==='dragon').flatMap(k=>k.members))
  const beasts=enemies||dragon
  const patrons=t.people.filter(p=>p.age>=16&&!p.chamberId)
  const keen=patrons.filter(p=>p.lore?.bonds?.[beasts.kind]||p.job==='Bard'||p.job==='Scholar')
  const patron=pick(t,'patron'+s.visits,keen.length?keen:patrons.length?patrons:t.people)
  const arch=patron?.lore?.bonds?.[beasts.kind]?.score??0
  const party=t.heroes.find(p=>p.id===recent?.partyId)||t.heroes[0]
  const face=party?.members?.[0]||s.company[0].name
  const friend=first(patron)
  const beast=beasts.name
  const singing=pick(t,'song'+s.visits,['borrowed a bell','hid the morning star','stole the moon','taught the river to sing'])
  const story=t.lives?.history?.find(e=>e.status==='kept')
  let title,text,portrayed=true
  if(t.war){
    portrayed=false
    title='A truce at the footlights'
    text='Two sentries meet in a snowstorm. Each is guarding the same bridge for a different king. '+friend+' asked the company to let them share the last loaf.'
  }else if(!enemies&&story&&s.visits%3===0){
    portrayed=false
    title='The promise of '+story.names[0].split(' ')[0]
    text=story.names.join(' and ')+' have become the heroes of a shadow play. '+friend+' asked for the ending just as it happened. '+story.log.at(-1).text
  }else if(arch<0){
    title='The watch against '+beast
    text=friend+' asked for a warning tale. A masked '+beast+' sneaks in with a caravan. '+face+' must ring the tower bell before the town wakes.'
  }else{
    title=beast+' and the '+pick(t,s.visits+'prop',['glass bell','gilded oar','paper moon','silver apple','rose of winter'])
    text='The winged puppet plays '+beast+', who '+singing+'. '+friend+' wants the villain pardoned. In the last scene '+face+' puts down a sword and reaches for a fiddle.'
  }
  return {title,text,patronId:patron.id,patronName:patron.name,source:recent?.title||party?.name||'Tales from the road',eventId:recent?.id??null,partyId:party?.id??null,
    beast,kind:portrayed?beasts.kind:null,stance:arch<0?-1:1,performance:s.visits,day:s.next,settled:false}
}
function arrival(t,s,d){
  s.visits++
  s.next=d;s.present=true;s.performing=false;s.status='Crossing the bridge'
  s.play=commission(t,s)
  s.play.guests=[];s.play.notes=[];s.play.receipts=0;s.play.audience=0
  s.play.cancelled=false
}
export function ensureTroupe(t){
  if(t.troupe)return t.troupe
  const order=names.slice().sort((a,b)=>draw(t,'actor'+a)-draw(t,'actor'+b))
  const habits=repertoire.slice().sort((a,b)=>draw(t,'h'+a)-draw(t,'h'+b))
  const company=roles.map((role,id)=>({id,name:order[id]+' '+pick(t,'surname'+id,families),role,habit:habits[id],applause:0,skill:26+draw(t,'s'+id)%36,memories:[],fans:[]}))
  const s=t.troupe={name:'The '+pick(t,'hue',['Gilded','Velvet','Sapphire','Copper','Scarlet','Silver'])+' '+pick(t,'mask',['Nightingales','Kestrels','Masks','Starlings','Crickets','Lanterns']),
    horse:pick(t,'carriage',['Saffron','Juniper','Dapple','Clove','Nutmeg','Thistle']),visits:0,company,play:null,history:[],next:day(t),last:t.tick,present:false,performing:false,status:'On the road',earnings:0,shows:0}
  if(day(t)===0)arrival(t,s,0)
  else s.next++
  return s
}
// The cast, reserved street stops and simulation share the same stage mark.
export const theatreMark=[1.604,5.698]
export const theatreSeats=Array.from({length:8},(_,i)=>{
  const row=i>>2, side=i%4-1.5
  const x=theatreMark[0]+side*.64+(row?-.14:.05)
  const z=theatreMark[1]+1.43+row*.64-Math.abs(side)*.084
  return {name:'playhouse'+i,x,z,aisle:side<0?'well':'lane'}
})
function spectators(t,s,hour){
  const play=s.play
  const candidates=t.people.filter(p=>!(p.gatherStop||p.lifeStop||p.chamberId||p.flightId||p.job==='Guard'||t.workshops?.jobs?.some(j=>j.personId===p.id)||t.harbour?.workers?.some(w=>w.personId===p.id)))
  const memory=s.company.flatMap(a=>a.fans)
  const best=p=>(p.id===play.patronId?400:0)+(memory.includes(p.id)?88:0)+(p.job==='Child'?60:0)+draw(t,'admit'+p.id+'-'+s.visits)%90
  candidates.sort((a,b)=>best(b)-best(a))
  const audience=candidates.slice(0,t.weather==='Rain'||t.war?4:8)
  play.guests=audience.map(p=>p.id)
  play.audience=Math.max(play.audience,audience.length)
  for(const [i,p] of audience.entries()){
    p.gatherStop=theatreSeats[i].name
    p.activity=p.gatherActivity=hour===16?'Finding a seat at the puppet theatre':'Watching “'+play.title+'”'
  }
}
function settle(t,s,{record,connect}){
  const play=s.play,p=byId(t,play.patronId),crowd=play.guests.map(id=>byId(t,id)).filter(Boolean)
  play.settled=true
  if(play.cancelled||!crowd.length){
    play.notes.push('The curtain stayed closed. The players packed their instruments in oilcloth and waited out the weather.')
    return
  }
  s.shows++
  const audience=crowd.filter(q=>q.id!==play.patronId)
  const rival=audience.find(q=>p?.relations.some(r=>r.id===q.id&&r.type==='Rival'))
  const partner=rival||audience.find(q=>p&&!p.relations.some(r=>r.id===q.id))||audience[0]
  const applause=[0,0,0,0]
  for(const q of crowd){
    const vote=draw(t,'vote'+q.id)%4,player=s.company[vote]
    applause[vote]++
    player.applause++
    if(!player.fans.includes(q.id)){player.fans.unshift(q.id);player.fans.length=Math.min(9,player.fans.length)}
    if(play.day>0&&q.wallet?.coins>4&&q.age>=16){q.wallet.coins--;t.households.coins--;play.receipts++}
    if(q.lore&&play.kind&&q.lore.bonds[play.kind]){
      const bond=q.lore.bonds[play.kind]
      bond.score=Math.max(-100,Math.min(100,bond.score+play.stance*3))
      bond.reason='I saw '+play.beast+' played by the travelling theatre.'
    }
  }
  const star=s.company[applause.indexOf(Math.max(...applause))]
  star.skill=Math.min(100,star.skill+1);play.star=star.id
  s.earnings+=play.receipts
  const last=star.memories.find(m=>m.patronId===play.patronId)
  const encore=last?' '+first(star)+' played the refrain from “'+last.title+'” for a returning patron.':''
  play.notes.push(star.name+' took the last bow. '+crowd.length+' people watched'+(play.day===0?' the free opening performance.':' and left '+play.receipts+' gold in the hat.')+encore)
  for(const a of s.company){
    a.memories.unshift({title:play.title,time:t.time,patronId:play.patronId,patronName:play.patronName,votes:applause[a.id]})
    if(a.memories.length>7)a.memories.pop()
  }
  if(p&&partner){
    const old=p.relations.find(r=>r.id===partner.id)?.type
    let text
    if(rival){
      text=first(p)+' and '+first(rival)+' laughed at the same joke. On the way home, the old rivals agreed to start over.'
      connect(p,rival,'Friend')
    }else if(!old){
      const opposed=partner.lore?.bonds?.[play.kind]?.score*play.stance<-25
      text=opposed?first(partner)+' challenged '+first(p)+' over the ending. Their argument followed them all the way home.':first(p)+' taught '+first(partner)+' the refrain. They sang it all the way back to the square and became friends.'
      connect(p,partner,opposed?'Rival':'Friend')
    }else text=first(p)+' and '+first(partner)+' left humming the final chorus in harmony.'
    partner.memory=p.memory=text
    play.notes.push(text)
  }
  if(play.day>0||rival)record(t,'society','The players take a bow',play.notes.join(' '),'market',p?.id??null,{troupeId:s.visits,otherId:partner?.id??null})
}
export function troupeStep(t,hour,hooks){
  const s=ensureTroupe(t)
  if(s.last===t.tick)return
  s.last=t.tick
  const d=day(t)
  if(s.present&&s.next<d){
    s.history.unshift(s.play)
    if(s.history.length>12)s.history.pop()
    s.next=s.play.day+3+draw(t,'visit'+s.visits)%3
    s.status='On the '+pick(t,'road'+s.visits,roads)
    s.present=false;s.performing=false
  }
  if(!s.present&&d>=s.next&&hour>=6)arrival(t,s,d)
  if(!s.present)return
  const a=s.play
  if(t.weather==='Storm'&&hour>=16&&!a.settled)a.cancelled=true
  s.performing=!a.cancelled&&hour>=16&&hour<=20
  s.status=hour>=22?'Leaving by lantern light':a.cancelled?'Sheltering from the storm':hour<12?'Crossing the bridge':hour<16?'Setting the stage':hour===16?'The overture':hour===18?'On stage':'Curtain call'
  if(s.performing)spectators(t,s,hour)
  if(hour===20&&!a.settled)settle(t,s,hooks)
}
