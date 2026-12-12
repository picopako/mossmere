// The outer workshops, banquet seats and garden bays are connected to the
// original door paths by aisles. A point is [x,z,optional floor elevation].
// Furniture is part of the scene. A stair really carries the visitor upstairs.
import * as T from 'three'
import {vec} from './geometry.js'
const {PI}=Math
const stairs=Array.from({length:11},(_,i)=>[-3.149,.527-(i+1)*2.078/11,(i+1)*1.944/11])
const routes={
  inn:[[.791,1.234],[2.961,1.296],[3.977,1.113]],
  home:[[1.709,.638],[3.91,.594],[4.082,-.331]],
  wizard:[[1.411,.96],[3.964,.992]],
  chapel:[[.711,-.886],[3.954,-.896]],
  castle:[[1.047,.851],[3.952,.863]],
  smithy:[[1.26,-.459],[3.971,-.47]],
  market:[[.94,.369],[3.93,.422]],
  mill:[[1.136,.483],[2.968,.952],[3.98,1.129]],
  farm:[[.833,1.237],[3.268,1.304],[3.979,1.225]]
}
const trade={
  farm:['sort','Selecting barley seed',[-.895,4.941],['sort','Sorting the seed trays',.809]],
  smithy:['polish','Polishing the sword hilts',[-1.28,4.839],['polish','Buffing the plate armour',.534]],
  market:['weave','Passing the shuttle',[-.587,4.714],['judge','Checking the new silks',.962]],
  mill:['bake','Turning a loaf by the oven',[-.671,4.805],['knead','Shaping dough at the bench',1.354]],
  chapel:['bell','Ringing the chapel bell',[-1.192,4.986],['light','Lighting a votive candle',.536]],
  wizard:['study','Reading the crystal',[-.717,4.897],['read','Consulting the grimoire',.974]],
  castle:['write','Recording the guild banners',[-1.164,4.92],['judge','Taking inventory of the treasury',.703]]
}
const at=(gesture,activity,x,z,angle,via=[],sit=0)=>({gesture,activity,x,z,angle,via,sit})
function host(p){return p.job==='Innkeeper'||p.job==='Brewer'}

// Select people from the actual roster only. Keeping these reservations separate
// from the building's fixed stops leaves old replays, meals and duties intact.
export function roomDuties(room,seats,town){
  const {era,id}=room, out=new Map()
  // Guild actions are written in rota order, even if the master is away
  // or two journeymen fill the apprentice benches on a short shift.
  if(room.guildId){
    const tasks=room.stops.filter(s=>s.role!=='door')
    for(const [i,seat] of seats.entries()){
      const task=tasks[i]
      if(task)out.set(seat,{...task,activity:seat.activity||task.activity,key:room.guildId+'/'+i})
    }
    return out
  }
  if(room.loft||!era?.stage)return out
  const grand=era.stage>=3,day=Math.floor((town.tick+4)/12),bell=town.tick%12
  const person=s=>town.people.find(p=>p.id===s.id)
  const awake=seats.filter(s=>s.role!=='bed'&&person(s))
  function give(s,position){
    if(!s||out.has(s))return
    const way=position.via
    const key=position.gesture+'/'+position.x+'/'+position.z
    out.set(s,{...position,key,role:s.role,via:null,way})
  }
  if(id==='inn'){
    const nurse=awake.find(s=>s.role==='guest'&&/broth|dressings/.test(s.activity))
    if(nurse)give(nurse,{...at('care',nurse.activity,-3.162,-1.644,1.933,[[-1.25,.288],[-3.149,.637],...stairs]),y:1.944})
    if(era.stage<2)return out
    const candidates=awake.filter(s=>s!==nurse&&s.otherId==null&&person(s).age>=15)
    const music=candidates.find(s=>person(s).job==='Bard')||
      candidates.find(s=>s.role!=='work'&&candidates.length>=2)
    const wing=routes.inn
    give(music,at('organ','Playing the pipe organ',5.004,-1.383,PI,[...wing,[3.971,-.572],[5.004,-.734]],.137))
    if(grand){
      // Leave connected guests together even when somebody else has been
      // admitted ahead of their companion. Sit inside the chair back rail.
      const guests=awake.filter(s=>!out.has(s)&&s.role==='table')
      const pair=guests.find(s=>guests.some(g=>g.id===s.otherId))
      const first=pair||guests[0]
      const companion=guests.find(s=>s.id===first?.otherId)||guests.find(s=>s!==first)
      for(const [i,s] of [first,companion].entries())if(s){
        const name=s.otherId!=null&&town.people.find(p=>p.id===s.otherId)?.name
        const task=name?'Sharing a toast with '+name.split(' ')[0]:'Dining beside the organ'
        give(s,at('toast',task,4.351,.843+i*.779,1.57,[...wing,[3.976,1.236],[4.36,1.236]],-.062))
      }
      const server=awake.find(s=>s.role==='work'&&host(person(s))&&s!==music)
      give(server,at('serve','Laying the banquet table',3.974,.133,1.65,[...wing,[3.963,.41]]))
    }
  }else if(era.family){
    if(era.stage<2)return out
    const willing=awake.filter(s=>s.role!=='table'||/^(Telling a story|Listening to )/.test(s.activity)||(!s.otherId&&awake.length>2))
    const reader=willing.find(s=>/Telling a story/.test(s.activity))
    const gardener=willing.find(s=>s!==reader&&person(s).age>=12&&!s.otherId)
    const way=routes.home
    if(grand&&gardener){
      const cultivar=era.trees?.[0]?.name
      give(gardener,at('water',cultivar?'Watering '+cultivar:'Tending the winter garden',4.896,1.932,2.249,
        [...way,[4.881,-.394],[4.889,.012]]))
    }
    const lead=reader||willing.find(s=>!out.has(s))
    if(lead){
      give(lead,at('read',reader?reader.activity:'Reading beneath the family portrait',4.675,-.954,.35,[...way,[4.502,-.503]],-.015))
      const child=willing.find(s=>s.id===lead.otherId)
      give(child,at('listen',child?.activity,4.214,-.388,2.58,way))
    }
  }else if(trade[id]&&era.stage>=2){
    const [gesture,task,[z,x],extra]=trade[id],way=routes[id]
    const workers=awake.filter(s=>s.role==='work')
    const work=workers.find(s=>id==='market'?person(s).job==='Weaver':id==='mill'?person(s).job==='Baker':true)||workers[0]
    if(!work)return out
    const apprentice=awake.find(s=>s.otherId===work.id&&s!==work)
    // In a wide wing the same craft has multiple steps. Use the date and the
    // current shift to alternate benches, without drawing a simulation roll.
    const outer=grand&&(day+Math.floor(bell/2))%2===0
    if(outer)give(work,at(extra[0],extra[1],4.052,extra[2],1.57,way))
    else{
      const lane=id==='mill'?-.72:id==='castle'?-.638:id==='market'?-.581:-.693
      give(work,at(gesture,task,x,z,PI,[...way,[3.98,lane],[x,lane]]))
    }
    if(apprentice)give(apprentice,at('listen',apprentice.activity,3.96,outer?extra[2]-.5:-.337,outer?.279:2.32,way))
  }
  return out
}

export const position=s=>vec(s.x,s.y||0,s.z)
const steps=s=>s?.way||(s?.via?[s.via]:[])
export function roomRoute(origin,dest,old){
  const a=steps(old),b=steps(dest)
  // A person moving from one chair to its neighbour doesn't backtrack all
  // the way to the hearth. Skip the shared part of the two approaches.
  let shared=0
  while(shared<a.length&&shared<b.length&&a[shared]===b[shared])shared++
  const path=shared?[...a.slice(shared-1).reverse(),...b.slice(shared)]:[...a.slice().reverse(),[0,0],...b]
  const points=[origin.clone(),...path.map(([x,z,y=0])=>vec(x,y,z)),position(dest)]
  const curve=new T.CurvePath()
  for(let i=1;i<points.length;i++)if(points[i-1].distanceToSquared(points[i])>.0001)
    curve.add(new T.LineCurve3(points[i-1],points[i]))
  return curve.curves.length?curve:null
}
