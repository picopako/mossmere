import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createTown,advance,ensureRegion} from './sim.js'
import {ensureWilds,wildStep,wetlands} from './wilds.js'
import {plan} from './valley.js'
import {WildlifeWorld} from './wildlifeWorld.js'

test('Wetland history survives an old save and replay without touching the town random stream',()=>{
  const t=createTown('weathered')
  const initial=structuredClone(t.wilds)
  delete t.wilds
  const old=JSON.stringify(t)
  assert.deepEqual(ensureWilds(t),initial)
  assert.deepEqual(ensureWilds(t),initial)
  delete t.wilds
  assert.equal(JSON.stringify(t),old)
  ensureRegion(t)
  advance(t,17.025)
  const q=JSON.parse(JSON.stringify(t))
  ensureRegion(q)
  advance(q,52.5);advance(t,52.5)
  assert.deepEqual(t.wilds,q.wilds)
  assert.deepEqual(t.ecology,q.ecology)
})

test('Family rings, healthy nest sizes and living keepers persist through four years',()=>{
  const t=createTown('roost')
  const original=t.wilds.families.map(f=>f.leadId)
  const places=new Set()
  for(let i=0;i<192;i++){
    advance(t,1)
    const names=new Set()
    assert.equal(new Set(t.wilds.families.map(f=>f.site)).size,2)
    for(const f of t.wilds.families){
      places.add(f.site)
      assert.ok(t.people.some(p=>p.id===f.keeperId))
      assert.ok(f.members.length>0&&f.members.length<=5)
      assert.ok(f.members.some(b=>b.id===f.leadId))
      assert.ok(f.trace.length<=24&&f.log.length<=14)
      assert.ok(f.trust>=0&&f.trust<=100&&f.condition>=0&&f.condition<=100)
      for(const b of f.members){assert.ok(!names.has(b.name));names.add(b.name)}
      const pair=f.parents.map(id=>f.members.find(m=>m.id===id))
      if(pair.length===2&&pair.every(Boolean)){
        const [a,b]=pair
        assert.ok(!a.kin.includes(b.id)&&!b.kin.includes(a.id)&&a.kin.every(id=>!b.kin.includes(id)))
      }
    }
  }
  assert.ok(places.size>=4)
  for(const [i,f] of t.wilds.families.entries()){
    assert.notEqual(f.leadId,original[i])
    assert.ok(f.hatched>2&&f.fledged>2&&f.journeys>0)
  }
})
function visit(ward){
  const t=createTown('reed beds')
  const f=t.wilds.families[1]
  t.wardUntil=ward?2:0
  t.monster={name:'Orris',id:92,species:'wolf',kind:'wolf-1',habitat:wetlands[f.site].area,temperament:'territorial',awake:true}
  f.trust=0
  const site=f.site,young=f.members.at(-1)
  t.tick++;t.time=t.tick/12
  wildStep(t,10)
  return {t,f,site,young}
}
test('An unguarded predator scatters a brood, while a ward keeps the same family together',()=>{
  const guarded=visit(true),free=visit(false)
  assert.equal(guarded.f.protections,1)
  assert.equal(guarded.site,guarded.f.site)
  assert.ok(guarded.f.members.includes(guarded.young))
  assert.equal(free.f.lost,1)
  assert.ok(!free.f.members.includes(free.young))
  assert.ok(free.f.log.some(e=>e.wildName==='Orris'&&e.text.includes(free.young.name)))
  assert.notEqual(free.site,free.f.site)
  const old=JSON.stringify(free.f)
  wildStep(free.t,10)
  assert.equal(JSON.stringify(free.f),old)
})

test('A depleted watershed changes foraging and draws on the food ledger',()=>{
  const q=createTown('rice')
  const poor=structuredClone(q)
  Object.assign(poor.ecology,{fish:11,forest:19,pollution:83,flow:23})
  const past=[]
  for(const t of [q,poor]){
    t.tick=23;t.time=t.tick/12
    t.people.forEach(p=>{p.chamberId=null;p.lifeStop=null})
    wildStep(t,6,{post:(u,kind,reason)=>past.push({kind,reason})})
  }
  for(let i=0;i<2;i++){
    const clear=q.wilds.families[i],sick=poor.wilds.families[i]
    assert.ok(clear.food>sick.food&&clear.condition>sick.condition)
  }
  assert.ok(past.some(e=>e.kind==='upkeep'))
  assert.ok(q.food>poor.food)
  assert.ok(poor.ecology.pollution<83)
  assert.ok(q.ecology.fish<96)
})

test('The 3D population matches living rings in flight and on both banks',()=>{
  const {t,f}=visit(false)
  const map=plan(t.seed),scene=new T.Scene(),world=new WildlifeWorld(scene,map,t)
  for(const spot of Object.values(world.spots))assert.ok(map.height(spot.x,spot.z)<-.68)
  const root=world.entries.get(f.id)
  const origin=root.position.clone()
  t.time=(f.arrives+f.departed)/2
  world.update(1.2,.05,t,.7,'Spring')
  assert.ok(root.position.y>4)
  scene.updateMatrixWorld()
  scene.traverse(m=>{
    if(!m.geometry)return
    m.geometry.computeBoundingSphere()
    assert.ok(Number.isFinite(m.geometry.boundingSphere.radius))
    assert.ok(m.matrixWorld.elements.every(Number.isFinite))
  })
  t.time=f.arrives
  world.update(1.6,.05,t,0,'Summer')
  assert.ok(root.position.distanceTo(origin)>2)
  assert.equal(world.birds.get(f.id).size,f.members.length)
  world.dispose()
  assert.equal(scene.children.length,0)
})
