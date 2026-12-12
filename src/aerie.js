// Stormwings live in pairs on the eastern escarpment. Their mounting,
// health and flight orders depend on town time, never on renderer state.
const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n))
const first=p=>p?.name.split(' ')[0]||'The keeper'
const resident=(t,id)=>t.people.find(p=>p.id===id)
function draw(t,key){
  let h=2166136261
  for(const c of t.seed+'|aerie|'+key)h=Math.imul(h^c.charCodeAt(0),16777619)
  h=Math.imul(h^(h>>>16),0x7feb352d)
  return (h^(h>>>15))>>>0
}
const pick=(t,key,arr)=>arr[draw(t,key)%arr.length]
const names=['Aer','Vyr','Arca','Calli','Eri','Saph','Asha','Niv','Thyr','Or','Fara','Thala','Ish','Dra','Kyr','Ail','Auri','Eles','Eli','Sil','Saer','Vale','Zar','Cyr','Reva','Aran','Ves']
const suffix=['ael','anth','iel','yn','ion','ex','ryn','alis','ira','ith','ara','is','eus','ys','or','ea','reth','ian','ynne','old']
const temperaments={
  'Gallant':'Flies straight into a squall to meet a ship. The cost is a long recovery.',
  'Watchful':'Circles a trail twice before coming down. Rarely caught off guard.',
  'Mercurial':'Won a race against a falling feather, then refused to fly for a week.',
  'Gentle':'Carries injured birds home in the folds of a wing.',
  'Proud':'Will accept a saddle only from someone who can match the call of the wind.'
}
const palettes=[
  ['Ember',0x65312a,0xce5632,0xffae51,0xffe3ab,0x391d29],
  ['Lagoon',0x184558,0x298997,0x67e4d1,0xffdfac,0x112938],
  ['Iris',0x492d5c,0x9964a8,0xe9addf,0xffdeac,0x251a37],
  ['Lapis',0x19345a,0x3663a5,0x8cd8ff,0xf5dda3,0x171b36],
  ['Jade',0x204742,0x41946a,0xb4df7d,0xffdf9d,0x11272a],
  ['Garnet',0x562231,0xb33447,0xff8455,0xffedbc,0x2e192f]
]
export const dutyLabel={
  watch:'Keeping watch above the valley',eggs:'Turning the egg on the hot stones',rest:'Resting on the eyrie',brood:'Keeping the little one warm',
  hunt:'Fishing above the estuary',escort:'Escorting a ship into harbour',school:'Learning to ride the updraught',
  shelter:'Waiting for the storm to break',guard:'Flying the watch along the border',rescue:'Reading the water for survivors',
  threat:'Shadowing a visitor to the valley',lesson:'Practising the saddle call',egg:'Warming in its shell',chick:'Testing the new feathers',young:'Learning to fly beside a parent'
}
function free(t,p){
  return !!p&&!p.chamberId&&!p.insideId&&!p.gatherStop&&!p.lifeStop&&!t.harbour?.workers?.some(w=>w.personId===p.id)&&!p.flightId
}
function log(t,d,title,text,record=null,otherId=null){
  const a=t.aerie
  const page={time:t.time,id:++a.serial,title,text,aerieId:d.id,drakeName:d.name,personId:d.riderId,otherId}
  a.history.unshift(page);a.history.length=Math.min(48,a.history.length)
  if(record&&t.time-a.lastNews>1.3){
    record(t,'magic',title,text,'castle',d.riderId,{aerieId:d.id,otherId})
    a.lastNews=t.time
  }
}
function companion(t,d){
  const eligible=t.people.filter(p=>p.age>=18&&!t.aerie.drakes.some(x=>x!==d&&x.riderId===p.id))
  const rank=p=>Number(free(t,p))*22+({Ranger:65,Guard:49,Mage:41,Bard:18,Healer:22}[p.job]||0)
    +(p.trait==='Bold'||p.trait==='Daring'?9:0)+draw(t,p.id+':'+d.name)%8
  const next=eligible.sort((a,b)=>rank(b)-rank(a))[0]
  if(!next)return null
  d.riderId=next.id
  d.riderName=next.name
  d.bond=d.age<15?21:48+draw(t,next.id+d.name)%23
  return next
}
function makeDrake(t,id,age,heritage=[]){
  const a=t.aerie
  const seed=id+'#'+a.generation
  let name=pick(t,seed+'first',names)+pick(t,seed+'second',suffix)
  if(a.drakes.some(d=>d.name===name))name+='el'
  const hue=pick(t,seed+'palette',palettes.filter(p=>!a.drakes.some(d=>d.palette[0]===p[0])))
  const palette=(id==='sun'?pick(t,seed+'red',[palettes[0],palettes[5]]):id==='moon'?pick(t,seed+'cool',[palettes[1],palettes[3]]):hue).slice()
  if(heritage.length){
    palette[1]=pick(t,seed+'scales',heritage).palette[1]
    palette[3]=pick(t,seed+'edge',heritage).palette[3]
  }
  const temperament=pick(t,seed+'heart',Object.keys(temperaments))
  return {id,name,age,born:t.time-age,parents:heritage.map(p=>p.name),palette,temperament,trait:temperaments[temperament],
    span:(644+draw(t,seed+'wings')%91)/100,crests:4+draw(t,seed+'mane')%5,mark:draw(t,seed+'mark')%3,
    energy:88,bond:0,skill:age>20?48+draw(t,seed+'skill')%26:0,flights:0,defences:0,patrols:0,
    airborne:false,mounted:false,duty:'rest',activity:dutyLabel.rest,riderId:null,riderName:'',raised:0}
}
function order(t,d,duty){
  d.duty=duty
  d.activity=dutyLabel[duty]
  const was=d.airborne
  d.airborne=['watch','hunt','escort','school','guard','rescue','threat','young'].includes(duty)
  if(!was&&d.airborne)d.flights++
  const p=resident(t,d.riderId)
  d.mounted=d.airborne&&d.age>=22&&d.bond>=38&&free(t,p)
  if(d.mounted)p.flightId=d.id
}
export function ensureAerie(t){
  if(t.aerie)return t.aerie
  for(const p of t.people)if(p.flightId)p.flightId=null
  const name=pick(t,'spire',['Sunfall','Stormglass','Rosewind','Skylark','Goldwing','Starling','Frostglass','Windlass'])+' Spire'
  const a=t.aerie={name,drakes:[],serial:0,lastTick:t.tick,history:[],lastNews:-10,started:t.time,generation:0,
    fledged:0,patrols:0,rescues:0,defences:0,hatches:0,partings:[],incident:null,lastDefence:-10,lastVisit:-10,
    family:pick(t,'family',['Crownfin','Firecrest','Longspur','Giltwing','Redcrest','Glassfin','Dawncrest'])+' stormwing'}
  const one=makeDrake(t,'sun',57)
  a.drakes.push(one)
  const two=makeDrake(t,'moon',49)
  a.drakes.push(two)
  const egg=makeDrake(t,'star',-3,[one,two])
  a.drakes.push(egg)
  for(const d of [one,two])companion(t,d)
  const hour=(8+t.tick*2)%24,daylight=hour>=6&&hour<20
  const flyFirst=(Math.floor(t.time+1/3)%2===0)===(hour<14)
  const openingDuty=scheduled=>t.weather==='Storm'?'shelter':scheduled&&daylight?'watch':'eggs'
  order(t,one,openingDuty(flyFirst));order(t,two,openingDuty(!flyFirst));order(t,egg,'egg')
  log(t,one,'The morning watch',one.riderName+' learned to call '+one.name+' by tapping a buckle against the saddle. At the third note the great wings open.')
  return a
}
function grow(t,a,d,record){
  d.age=Math.floor((t.time-d.born)+1e-6)
  if(d.id!=='star')return
  if(d.age>=0&&!d.hatched){
    d.hatched=true;a.hatches++
    const p=companion(t,d)
    log(t,d,'A crack in the shell',first(p)+' kept the broken shell. '+d.name+' answered the echo of a spoon inside it.',record)
  }
  if(d.age>=9&&!d.fledged){
    d.fledged=true;a.fledged++
    log(t,d,'The first crossing',d.name+' followed '+a.drakes[0].name+' over the glass river, then landed on the wrong chimney.',record)
  }
  if(d.age>=35&&d.skill>=42){
    a.partings.unshift({name:d.name,age:d.age,time:t.time,riderName:d.riderName});a.partings.length=Math.min(a.partings.length,8)
    log(t,d,'A nest beyond the pass',d.riderName+' watched '+d.name+' carry a first bundle of twigs across the ridge. A new roost has begun.',record)
    a.generation++
    const young=makeDrake(t,'star',-5,a.drakes.slice(0,2))
    a.drakes[2]=young
    order(t,young,'egg')
  }
}
function incident(t,d,hour,record,activityWindows){
  const a=t.aerie,p=resident(t,d.riderId)
  if(!p||!d.mounted||d.energy<24||t.time-a.lastDefence<1.55)return
  const hazard=t.war||t.monster
  const score=d.skill+d.bond+(d.temperament==='Watchful'?15:0)+Number(t.wardUntil>t.time)*26
  const incidentId=hazard&&(hazard.id??hazard.started)+':'+hazard.name
  if(hazard&&score>104&&a.incident!==incidentId&&hour>=8&&hour<=18){
    a.incident=incidentId;a.lastDefence=t.time
    const war=hazard===t.war
    const affection=p.lore?.bonds?.[hazard.kind]
    if(!war&&(hazard.temperament==='sociable'||affection?.score>=45)){
      a.escorts=(a.escorts||0)+1
      const text=first(p)+' recognised '+hazard.name+' at the crossing. '+d.name+' banked away from the watchfires and led the visitor safely to the river road.'
      if(affection){
        affection.score=clamp(affection.score+4,-100,100)
        affection.reason=text
      }
      d.bond=clamp(d.bond+(d.temperament==='Gentle'?5:2))
      log(t,d,'A familiar shape below',text,record)
      return
    }
    a.defences++;d.defences++
    const loss=war?Math.min(2,hazard.strength-1):0
    if(war)hazard.strength-=loss
    else if(hazard.nextAction<t.time+.25-1e-8){
      // A night hunter that misses dawn waits until nightfall. Keep both
      // the minimum six-hour warning and the visitor's own waking cycle.
      const hours=activityWindows?.[hazard.activeHours]
      let tick=t.tick+3
      if(hours?.length){
        while(!hours.includes((8+tick*2)%24))tick++
        hazard.nextAction=tick/12
      }else hazard.nextAction+=1
    }
    d.energy=clamp(d.energy-17);d.bond=clamp(d.bond+2)
    const text=war?first(p)+' saw a column of spears through the trees. '+d.name+' wheeled low and scattered the scouts.'+(loss?' The attackers lost '+loss+' strength.':''):
      d.name+' held '+hazard.name+' at the far bank while '+first(p)+' cleared the crossing. The watch has at least six hours to prepare.'
    log(t,d,war?'A shadow on the pass':'Wide wings at the ford',text,record)
    return
  }
  const ship=t.harbour?.ships?.find(x=>['inbound','outbound'].includes(x.phase))
  if(t.weather==='Rain'&&hour===14&&score>=116&&ship&&draw(t,t.tick+'rescue')%3===0){
    a.rescues++;a.lastDefence=t.time;d.energy=clamp(d.energy-11)
    log(t,d,'A rope in the rain',first(p)+' threw a coil of rope to a sailor from the '+ship.name+'. '+d.name+' beat upstream until the line was taut.',record)
  }
}
export function aerieStep(t,hour,{record,activityWindows}={}){
  const a=ensureAerie(t)
  if(a.lastTick===t.tick)return
  a.lastTick=t.tick
  for(const p of t.people)if(p.flightId)p.flightId=null
  for(const d of a.drakes){
    grow(t,a,d,record)
    if(a.drakes[2]!==d&&d.id==='star')continue
    if(d.age<0){order(t,d,'egg');continue}
    if(!resident(t,d.riderId)){
      const p=companion(t,d)
      if(p)log(t,d,'A new voice at the spire',p.name+' left a scarf on the saddle. By morning '+d.name+' had tucked it into the nest.')
    }
    const day=Math.floor(t.time+1/3),junior=d.id==='star',sun=d.id==='sun'
    const daylight=hour>=6&&hour<20
    const firstWatch=(day%2===0)===sun
    const danger=t.war||t.monster
    const bad=t.weather==='Storm'
    const turn=daylight&&((hour<14)===firstWatch||danger&&hour===14)
    const active=junior?d.age>=9&&daylight&&[8,10,16].includes(hour):turn||!!danger&&hour===20&&sun
    const out=active&&!bad&&d.energy>=18&&!(d.temperament==='Mercurial'&&!danger&&draw(t,d.name+day+'mood')%9===0)
    const role=junior&&d.age<9?'chick':bad?'shelter':!out?
      (!junior&&a.drakes[2].age<0?'eggs':!junior&&a.drakes[2].age<6?'brood':'rest'):
      junior?(d.age<22?'young':'school'):t.war?'guard':t.monster?'threat':hour===10?'hunt':hour===16&&t.harbour?.ships?.some(s=>s.phase==='inbound')?'escort':'watch'
    order(t,d,role)
    if(d.airborne){
      d.energy=clamp(d.energy-(d.mounted?9:6)-(t.weather==='Rain'?2:0)-(d.temperament==='Gallant'?1:0))
      d.patrols++;a.patrols++
      d.skill=clamp(d.skill+(draw(t,t.tick+d.name)%4===0?1:0))
      if(d.mounted&&draw(t,d.name+t.tick+'b')%6===0)d.bond=clamp(d.bond+1)
      incident(t,d,hour,record,activityWindows)
    }else{
      d.energy=clamp(d.energy+Math.max(1,Math.round((t.ecology?.fish??85)/13)))
      const p=resident(t,d.riderId)
      if(p&&hour===12&&free(t,p)){
        const gain=d.temperament==='Proud'?1:2
        d.bond=clamp(d.bond+gain);d.skill=clamp(d.skill+1)
        if(t.time-a.lastVisit>2&&draw(t,t.tick+'visit'+d.id)%3===0){
          const witness=pick(t,d.name+t.tick,t.people.filter(q=>q.id!==p.id&&free(t,q)))
          if(witness){
            a.lastVisit=t.time
            const kind=t.monster?.kind
            const bond=kind&&witness.lore?.bonds[kind]
            if(bond&&bond.score<0)bond.score=clamp(bond.score+3,-100,100)
            const who=first(witness),guide=first(p)
            const [title,text]=pick(t,'lesson'+t.tick+d.id,[
              ['A lesson in trust',guide+' showed '+who+' how to rub oil into a cracked flight scale. '+d.name+' held still until the last of the oil was gone.'],
              ['The evening signal',who+' cut three holes in a reed and blew the call '+guide+' had taught at the spire. '+d.name+' answered from the nest.'],
              ['The shape of a wing',who+' traced the veins of '+d.name+'’s wing on a piece of linen. '+guide+' pinned the pattern above the saddle rack.'],
              ['Two knots for the wind',guide+' laid a bridle across the steps. By the time '+d.name+' woke up, '+who+' could undo every knot with one hand.'],
              ['A gift of river silver',d.name+' swallowed the first fish whole. '+who+' tried holding out a second, and '+guide+' watched the long snout come to rest against an open palm.']
            ])
            for(const q of [witness,p]){
              if(!q.lore?.memories)continue
              q.lore.memories.unshift({time:t.time,text,kind:kind||null})
              q.lore.memories.length=Math.min(5,q.lore.memories.length)
            }
            log(t,d,title,text,null,witness.id)
          }
        }
      }
    }
  }
}
