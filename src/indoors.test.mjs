import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance,calendar} from './sim.js'
import {ensureIndoors,indoorStep} from './indoors.js'
import {RoomPeople} from './roomPeople.js'
import {Interior} from './inside.js'

const purse=t=>t.people.reduce((n,p)=>n+p.wallet.coins,0)
function hooks(){
  return {
    posted:[],public:[],
    post(t,category,title,details){this.posted.push({category,title,...details})},
    record(t,category,title,text,bid,pid,extra){this.public.push({category,title,text,bid,pid,...extra})},
    connect(a,b,type){
      for(const [p,q] of [[a,b],[b,a]]){
        const r=p.relations.find(x=>x.id===q.id)
        if(r)r.type=type
        else p.relations.push({id:q.id,type})
      }
    },
  }
}
function at(t,day,hour,h){
  t.tick=day*12+(hour-8)/2
  t.time=t.tick/12
  indoorStep(t,hour,h)
}
function clearDay(t){
  for(const p of t.people){
    p.activity='Working'
    p.lifeStop=p.gatherStop=p.chamberId=null
  }
  t.harbour.workers=[]
  t.workshops.jobs=[]
  t.war=t.monster=null
  t.weather='Clear'
}

test('the same person is never both indoors and out on a shift, survey or celebration',()=>{
  const t=createTown('hearth watch')
  const seen=new Set()
  for(let k=0;k<12*63;k++){
    const {hour}=calendar(t)
    const ids=new Set()
    for(const [site,seats] of Object.entries(t.indoors.present)){
      assert.ok(t.buildings.some(b=>b.id===site))
      if(seats.length)seen.add(site)
      assert.ok(seats.filter(s=>!s.upstairs).length<=6)
      for(const s of seats){
        assert.ok(!ids.has(s.id));ids.add(s.id)
        const p=t.people.find(q=>q.id===s.id)
        assert.equal(p.insideId,site)
        assert.equal(p.indoorActivity,s.activity)
        assert.ok(!p.chamberId&&!p.lifeStop&&!p.gatherStop)
        if(hour>=10&&hour<20)assert.ok(!t.harbour.workers.some(w=>w.personId===p.id))
        if(s.upstairs){assert.equal(p.homeId,site);assert.equal(s.role,'bed')}
      }
    }
    assert.equal(ids.size,t.people.filter(p=>p.insideId).length)
    advance(t,1/12)
  }
  assert.equal(t.indoors.history.length,72)
  assert.ok(t.indoors.encounters.length<=64)
  assert.ok(t.indoors.shared>0)
  for(const id of ['inn','castle','market','farm','smithy','wizard','chapel','mill','home2'])assert.ok(seen.has(id),id)
})

test('a meal transfers money and goods once, guests are fed from the pantry, then the hearth burns down',()=>{
  const t=createTown('wood smoke'), h=hooks()
  clearDay(t)
  t.weather='Snow'
  t.ledger.price=2
  for(const p of t.people)p.wallet.coins=10
  t.households.coins=purse(t)
  const cost=t.gold+purse(t),food=t.food,wood=t.wood
  at(t,3,16,h)
  const i=t.indoors.invitation,room=t.indoors.rooms[i.buildingId]
  assert.equal(t.gold+purse(t),cost)
  assert.equal(t.households.coins,purse(t))
  assert.equal(food,t.food+room.pantry)
  assert.equal(wood,t.wood+room.hearth)
  assert.equal(room.pantry,2);assert.equal(room.hearth,1)
  assert.equal(room.spent,5)
  at(t,3,16,h)
  assert.equal(h.posted.length,1)
  const n=t.lives.people[i.guestId]
  n.food=20
  at(t,3,18,h)
  assert.equal(n.food,43)
  assert.equal(room.pantry,0)
  assert.equal(room.guests,1)
  at(t,3,20,h)
  assert.ok(room.litUntil>t.time)
  assert.equal(room.hearth,0)
  assert.equal(room.stories,1)
  assert.equal(t.gold+purse(t),cost)
})

test('when purse and granary run short an invitation survives without creating a free supper',()=>{
  const t=createTown('stone soup'),h=hooks()
  clearDay(t)
  t.food=2;t.wood=4
  for(const p of t.people)p.wallet.coins=0
  t.households.coins=0
  at(t,4,16,h)
  const i=t.indoors.invitation,room=t.indoors.rooms[i.buildingId]
  assert.equal(room.pantry,0)
  assert.equal(h.posted.length,0)
  at(t,4,18,h)
  assert.equal(room.guests,1)
  assert.equal(room.meals,0)
  assert.equal(t.food,2);assert.equal(t.wood,4)
})

test('an insulated house saves its timber and supper can soften a named monster grudge',()=>{
  const t=createTown('moth in the snow'),h=hooks()
  clearDay(t)
  t.weather='Snow'
  t.wood=60
  for(const p of t.people){
    t.workshops.warm[p.homeId]=10
    p.wallet.coins=12
  }
  t.households.coins=purse(t)
  at(t,2,16,h)
  const i=t.indoors.invitation,room=t.indoors.rooms[i.buildingId]
  assert.equal(t.wood,60)
  assert.equal(room.hearth,0)
  assert.equal(room.pantry,2)
  const host=t.people.find(p=>p.id===i.hostId),guest=t.people.find(p=>p.id===i.guestId)
  host.trait='Gentle'
  t.monster={kind:'frost-moth',name:'Brindlewing'}
  host.lore.bonds[t.monster.kind]={score:30}
  guest.lore.bonds[t.monster.kind]={score:-30}
  at(t,2,18,h)
  assert.equal(guest.lore.bonds[t.monster.kind].score,-25)
  assert.match(guest.memory,/Brindlewing/)
  assert.equal(h.public[0].indoorId,t.indoors.history[0].id)
  assert.equal(h.public[0].otherId,guest.id)
})

test('a resident visits an injured friend at the inn and the same bell cannot heal twice',()=>{
  const t=createTown('visiting hours'),h=hooks()
  clearDay(t)
  const patient=t.depths.heroes[0], visitor=t.people.find(p=>p.id===patient.relations[0].id)
  Object.assign(patient,{status:'Recovering',health:66,chamberId:null})
  visitor.job='Healer'
  at(t,3,14,h)
  assert.equal(visitor.insideId,'inn')
  assert.equal(patient.health,71)
  assert.equal(patient.status,'Resting')
  assert.ok(patient.memory.includes(visitor.name))
  assert.equal(t.indoors.history[0].heroId,patient.id)
  at(t,3,14,h)
  assert.equal(patient.health,71)
})

test('a child trained by the same artisan picks up the trade at adulthood',()=>{
  const t=createTown('first trade'),h=hooks()
  clearDay(t)
  const pupil=t.people.find(p=>p.job==='Farmer')
  pupil.age=17;pupil.job='Child';pupil.buildingId='cottages'
  for(let d=1;d<=30;d++)at(t,d,10,h)
  const l=t.indoors.learners[pupil.id]
  assert.ok(l.lessons>=4)
  assert.equal(l.graduated,false)
  pupil.age=18;pupil.job='Farmer'
  at(t,48,0,h)
  assert.equal(l.graduated,true)
  assert.equal(pupil.job,l.trade)
  assert.equal(pupil.buildingId,l.buildingId)
  assert.equal(t.indoors.completed,1)
  at(t,49,0,h)
  assert.equal(t.indoors.completed,1)
})

test('room history survives reload and adding it to an old town never spends old savings',()=>{
  const t=createTown('the long lane')
  advance(t,13.45)
  const old=structuredClone(t)
  delete old.indoors
  const before=[purse(old),old.food,old.wood,old.gold,old.rng,old.serial]
  ensureIndoors(old)
  const state=structuredClone(old.indoors)
  ensureIndoors(old)
  assert.deepEqual(old.indoors,state)
  assert.deepEqual([purse(old),old.food,old.wood,old.gold,old.rng,old.serial],before)
  const copy=JSON.parse(JSON.stringify(t))
  advance(t,20);advance(copy,20)
  assert.deepEqual(copy.indoors,t.indoors)
})

test('visible sleepers occupy different pillows and wake up without leaving duplicate figures or shadows',()=>{
  const t=createTown(1234)
  advance(t,7/12)
  const id=Object.keys(t.indoors.present).find(id=>t.indoors.present[id].filter(s=>s.role==='bed').length>2)
  assert.ok(id)
  const model=new Interior(t,id)
  const count=model.scene.children.length
  const cast=new RoomPeople(model,t)
  assert.equal(cast.entries.size,2)
  const pair=[...cast.entries.values()]
  assert.ok(pair[0].position.distanceTo(pair[1].position)>.45)
  for(const root of pair){
    assert.ok(root.getObjectByName('Eyes').scale.y<.1)
    assert.equal(root.userData.key,'person:'+root.userData.id)
    assert.equal(root.userData.person.insideId,id)
  }
  for(let k=0;k<12;k++){
    advance(t,1/12)
    cast.update(k,.8,t)
    assert.equal(cast.entries.size,t.indoors.present[id].filter(s=>!s.upstairs).length)
    for(const root of cast.entries.values()){
      assert.ok(Number.isFinite(root.position.length()))
      assert.ok(Number.isFinite(root.rotation.y))
    }
  }
  cast.dispose()
  assert.equal(model.scene.children.length,count)
  model.dispose()
})

test('the loft is a separate floor with one visible sleeping resident per pallet and nobody on the hatch',()=>{
  const t=createTown(1234)
  advance(t,7/12)
  const id=Object.keys(t.indoors.present).find(k=>t.indoors.present[k].some(s=>s.upstairs))
  const guests=t.indoors.present[id]
  const downstairs=new Interior(t,id),loft=new Interior(t,id,true)
  const lower=new RoomPeople(downstairs,t),upper=new RoomPeople(loft,t)
  const beds=loft.stops.filter(s=>s.role==='bed'&&s.bed)
  assert.ok(beds.length>=10)
  const check=()=>{
    const sleepers=t.indoors.present[id].filter(s=>s.upstairs)
    const start=(loft.loftIndex??0)*beds.length
    assert.deepEqual(new Set(upper.entries.keys()),new Set(sleepers.slice(start,start+beds.length).map(s=>s.id)))
    const spots=new Set()
    for(const [pid,root] of upper.entries){
      assert.equal(lower.entries.has(pid),false)
      assert.equal(root.visible,true)
      assert.ok(root.getObjectByName('Eyes').scale.y<.1)
      const pallet=beds.find(s=>s.bed.x===root.position.x&&s.bed.y===root.position.y&&s.bed.z===root.position.z)
      assert.ok(pallet)
      assert.equal(root.rotation.y,pallet.bed.angle)
      assert.equal(spots.has(pallet),false)
      spots.add(pallet)
    }
  }
  check()
  // Simulate a crowded save with more people than this floor can hold.
  const extras=t.people.filter(p=>!guests.some(s=>s.id===p.id)).slice(0,beds.length)
  guests.push(...extras.map(p=>({id:p.id,role:'bed',upstairs:true,activity:'Asleep in the loft'})))
  t.tick++
  upper.update(1,.25,t)
  check()
  assert.equal(upper.entries.size,beds.length)
  const firstPage=new Set(upper.entries.keys())
  loft.loftIndex=1
  upper.update(1,0,t)
  check()
  assert.ok(upper.entries.size>0)
  for(const id of upper.entries.keys())assert.ok(!firstPage.has(id))
  loft.loftIndex=0
  upper.update(1,0,t)
  assert.deepEqual(new Set(upper.entries.keys()),firstPage)
  t.indoors.present[id]=[]
  t.tick++
  upper.update(2,.25,t)
  assert.equal(upper.entries.size,0)
  upper.dispose()
  lower.dispose()
  loft.dispose()
  downstairs.dispose()
})
