import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createTown,advance,ensureRegion} from './sim.js'
import {aerieStep,ensureAerie} from './aerie.js'
import {AerieWorld} from './aerieWorld.js'
import {plan} from './valley.js'

test('Stormwing lineages, flight duty and patrol logs survive a reload without drawing from the town RNG',()=>{
  const t=createTown('Sunfall'),q=createTown('Sunfall')
  assert.deepEqual(t.aerie,q.aerie)
  assert.notDeepEqual(t.aerie.drakes,createTown('Tidefall').aerie.drakes)
  const {rng}=t
  for(const p of t.people)delete p.flightId
  delete t.aerie
  assert.deepEqual(ensureAerie(t),q.aerie)
  assert.equal(t.rng,rng)
  assert.equal(new Set(t.aerie.drakes.map(d=>d.name)).size,3)
  const rider=t.people.find(p=>p.flightId)
  assert.equal(rider.id,t.aerie.drakes[0].riderId)
  advance(t,6.437)
  const saved=JSON.parse(JSON.stringify(t))
  ensureRegion(saved)
  advance(saved,21);advance(t,21)
  assert.deepEqual(t.aerie,saved.aerie)
  assert.deepEqual(t.people.map(p=>p.flightId),saved.people.map(p=>p.flightId))
})

test('The hatchling inherits its parents’ scale colours, trains, fledges and begins a new roost',()=>{
  const t=createTown('hill'),a=t.aerie
  const [sun,moon,young]=a.drakes
  assert.deepEqual(young.parents,[sun.name,moon.name])
  assert.ok([sun,moon].some(parent=>parent.palette[1]===young.palette[1]))
  assert.equal(young.riderId,null)
  advance(t,3)
  assert.equal(a.hatches,1)
  assert.equal(young.age,0)
  const start=young.bond
  assert.equal(new Set(a.drakes.map(d=>d.riderId)).size,3)
  advance(t,15)
  assert.ok(young.fledged&&young.flights>0)
  assert.ok(young.bond>start&&young.skill>0)
  advance(t,50)
  assert.ok(a.partings.some(p=>p.name===young.name))
  assert.notEqual(a.drakes[2],young)
  assert.equal(a.drakes.length,3)
  assert.ok(a.history.length<=48&&a.hatches>=2)
  for(const d of a.drakes){
    for(const stat of [d.energy,d.bond,d.skill])assert.ok(stat>=0&&stat<=100)
    assert.ok(t.people.find(p=>p.id===d.riderId))
  }
})

test('An interception gives six hours of warning, respects waking hours and cannot hit the same force twice',()=>{
  const t=createTown(1234),a=t.aerie
  const activityWindows={day:[8,10,12,14,16],twilight:[6,18],night:[20,22,0,2,4]}
  const watch=(tick)=>{
    t.tick=tick;t.time=tick/12
    for(const d of a.drakes){d.skill=88;d.energy=90;d.bond=91}
    aerieStep(t,(8+2*tick)%24,{activityWindows})
  }
  t.monster={id:89,name:'Flint',activeHours:'twilight',nextAction:5/12}
  watch(4)
  assert.equal(a.defences,1)
  assert.equal(t.monster.nextAction,11/12)
  assert.ok(t.monster.nextAction>=t.time+.25)
  t.war={name:'Summer levies',strength:8,started:2}
  watch(25)
  assert.equal(t.war.strength,6)
  watch(49)
  assert.equal(t.war.strength,6)
  t.war.started=6
  watch(73)
  assert.equal(t.war.strength,4)
  t.weather='Storm'
  watch(74)
  assert.ok(a.drakes.every(d=>!d.airborne))
  assert.ok(t.people.every(p=>!p.flightId))
})

test('The watch spire and wyverns occupy selectable 3D space and replace the egg with a living hatchling',()=>{
  const t=createTown(1234),scene=new T.Scene(),world=new AerieWorld(scene,plan(t.seed),t)
  const sun=world.entries.get('sun'),spire=world.entries.get('spire')
  const egg=world.entries.get('star')
  assert.equal(world.entries.size,4)
  assert.ok(sun.position.distanceTo(spire.position)>8)
  assert.ok(egg.position.distanceTo(spire.position)<5)
  assert.ok(world.flock.get('star').egg)
  const old=sun.position.clone()
  advance(t,.032)
  world.update(1,.032,t,0,'Spring')
  assert.ok(old.distanceTo(sun.position)>.1)
  advance(t,3)
  world.update(2,0,t,0,'Spring')
  assert.equal(world.flock.get('star').egg,false)
  assert.equal(world.entries.get('star'),egg)
  for(const [key,object] of world.entries){
    assert.equal(object.userData.key,'aerie:'+key)
    assert.ok(object.position.toArray().every(Number.isFinite))
    assert.ok(!new T.Box3().setFromObject(object).isEmpty())
  }
  world.dispose()
  assert.equal(scene.children.length,0)
})

test('A rider who loves a species offers safe passage instead of delaying the visit',()=>{
  const t=createTown(1234),d=t.aerie.drakes[0]
  const p=t.people.find(p=>p.id===d.riderId)
  const kind=Object.keys(p.lore.bonds)[0]
  p.lore.bonds[kind].score=65
  d.skill=95
  t.monster={id:89,name:'Holly',kind,activeHours:'day',nextAction:2/12}
  t.tick=1;t.time=1/12
  aerieStep(t,10,{activityWindows:{day:[8,10,12,14,16]}})
  assert.equal(t.aerie.defences,0)
  assert.equal(t.aerie.escorts,1)
  assert.equal(t.monster.nextAction,2/12)
  assert.equal(p.lore.bonds[kind].score,69)
})
