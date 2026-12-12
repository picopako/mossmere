import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Interior} from './inside.js'
import {GuildHall} from './guildHall.js'
import {createTown,advance} from './sim.js'
import {RoomPeople} from './roomPeople.js'
import {position,roomDuties,roomRoute} from './roomRoutes.js'

function walkable(room,spot){
  const route=roomRoute(position(room.stops[0]),spot,null)
  const meshes=[]
  room.root.updateMatrixWorld(true)
  room.root.traverseVisible(m=>{if(m.isMesh){m.material.side=T.DoubleSide;meshes.push(m)}})
  const ray=new T.Raycaster()
  for(const {v1,v2} of route.curves){
    const delta=v2.clone().sub(v1)
    ray.far=delta.length()
    // Sweep a walker down the path at torso height, above stair treads and
    // below the lintels. A chair back should never be crossed to take a seat.
    for(const h of [.4,.77]){
      ray.set(v1.clone().add(new T.Vector3(0,h,0)),delta.normalize())
      const hit=ray.intersectObjects(meshes,false)[0]
      assert(!hit,room.id+' '+spot.gesture+' intersects '+hit?.point.toArray().join())
    }
  }
}

test('The real supper roster fills the annex and animates independent hands, keys and cups',()=>{
  const town=createTown('1234','Mossmere')
  advance(town,130.425)
  const save=JSON.stringify(town),room=new Interior(town,'inn')
  const cast=new RoomPeople(room,town)
  const music=[...cast.poses.values()].find(s=>s.spot.gesture==='organ')
  const feast=[...cast.poses.values()].filter(s=>s.spot.gesture==='toast')
  assert.ok(music)
  assert.equal(feast.length,2)
  assert.deepEqual([...cast.entries.keys()].sort(),town.indoors.present.inn.map(s=>s.id).sort())
  for(const spot of [music.spot,...feast.map(s=>s.spot)])walkable(room,spot)
  const record=()=>[music.doll.userData.arms.map(a=>a.elbow.rotation.x),music.keys.map(k=>k.position.y),feast[0].prop.position.y]
  const before=record()
  cast.update(.417,.417,town)
  const after=record()
  for(let i=0;i<3;i++)assert.notDeepEqual(before[i],after[i])
  assert.match(cast.activity(music.seat.id),/organ/)
  assert.equal(JSON.stringify(town),save)
  cast.dispose();room.dispose()
})

test('One diner can arrive alone, climb the stairs to deliver broth, and return to a meal',()=>{
  const t=createTown('1234')
  t.buildings.find(b=>b.id==='inn').level=4
  const room=new Interior(t,'inn')
  const guest={id:t.people.find(p=>p.age>20).id,role:'table',activity:'Sharing supper'}
  t.indoors.present.inn=[guest]
  const cast=new RoomPeople(room,t)
  const root=cast.entries.get(guest.id)
  assert.match(cast.activity(guest.id),/Dining/)
  t.tick++
  Object.assign(guest,{role:'guest',activity:'Taking a bowl of broth upstairs'})
  const heights=[]
  for(let n=0;n<90;n++){
    cast.update(n*.07,.07,t)
    heights.push(root.position.y)
  }
  assert.equal(cast.entries.get(guest.id),root)
  assert(heights.some(h=>h>.58&&h<1.1))
  assert.equal(heights.at(-1),1.944)
  walkable(room,cast.poses.get(guest.id).spot)
  t.tick++
  guest.role='table'
  t.time++
  cast.update(7,0,t)
  assert.equal(root.position.y,0)
  assert.equal(root.userData.station,'toast')
  cast.dispose();room.dispose()
})

test('A mature family room receives real visitors and holds a seed-specific orchard cutting',()=>{
  const town=createTown('1234')
  advance(town,130.05)
  const room=new Interior(town,'home1'),cast=new RoomPeople(room,town)
  const gardener=[...cast.poses.values()].find(s=>s.spot.gesture==='water')
  assert(gardener)
  assert.ok(cast.activity(gardener.seat.id).includes(room.era.trees[0].name))
  assert.equal(gardener.drops.length,8)
  walkable(room,gardener.spot)
  cast.dispose();room.dispose()
})

test('Storytime brings both the actual teller and their listener to the portrait room',()=>{
  const t=createTown('1234')
  advance(t,130.51)
  const [id,roster]=Object.entries(t.indoors.present).find(([,rows])=>rows.some(s=>s.activity.startsWith('Telling a story')))
  const room=new Interior(t,id),cast=new RoomPeople(room,t)
  const reader=cast.poses.get(roster.find(s=>s.activity.startsWith('Telling a story')).id)
  const listener=cast.poses.get(reader.seat.otherId)
  assert.equal(reader.spot.gesture,'read')
  assert.equal(listener.spot.gesture,'listen')
  assert.equal(listener.seat.otherId,reader.seat.id)
  assert.ok(listener.root.position.distanceTo(reader.root.position)<1)
  for(const person of [reader,listener]){
    assert.equal(cast.activity(person.seat.id),person.seat.activity)
    walkable(room,person.spot)
  }
  cast.dispose();room.dispose()
})

test('Trades can reach both work areas and the selected tutor keeps an apprentice nearby',()=>{
  const t=createTown('1234')
  const [a,b]=t.people
  const seats=[{id:a.id,role:'work'},{id:b.id,role:'table',otherId:a.id,activity:'Learning'}]
  for(const id of ['mill','market','wizard','castle','chapel','farm','smithy']){
    t.buildings.find(b=>b.id===id).level=4
    const room=new Interior(t,id)
    const positions=new Set()
    for(const tick of [0,12]){
      t.tick=tick
      const duties=roomDuties(room,seats,t)
      const worker=duties.get(seats[0]),pupil=duties.get(seats[1])
      assert.ok(worker.x>3.9&&pupil.x>3.9)
      assert.equal(pupil.gesture,'listen')
      positions.add(worker.x)
      walkable(room,worker)
    }
    assert.equal(positions.size,2)
    room.dispose()
  }
})
test('All three guild interiors use the real roster and leave their doorway open',()=>{
  const t=createTown('1234')
  advance(t,108.125)
  for(const id of ['ridge','west','east']){
    const guild=t.guilds[id],room=new GuildHall(t,'guild-'+id)
    const cast=new RoomPeople(room,t)
    assert.equal(cast.entries.size,guild.present.length)
    for(const row of guild.present){
      const record=cast.poses.get(row.id)
      assert.notEqual(record.spot.role,'door')
      assert.equal(record.doll.userData.arms.length,2)
      assert.equal(cast.activity(row.id),row.activity)
      cast.update(2,.25,t)
      record.root.updateMatrixWorld()
      record.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
    }
    cast.dispose();room.dispose()
  }
})
