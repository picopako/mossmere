import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Matrix4,Vector3} from 'three'
import {waterGarden} from './pondLife.js'
import {plan} from './valley.js'
import {createTown,advance} from './sim.js'
import {waterways} from './water.js'
import {rng} from './geometry.js'

test('the millpond garden occupies the protected shelves and uses finite batched meshes',()=>{
 for(const seed of ['1234','hawthorn','field-notes']){
  const parent=new Group(),map=plan(seed),clock={value:0}
  const g=waterGarden(map,parent,clock)
  g.update({time:13.16})
  assert.ok(g.pads.length>=34)
  for(const f of [...g.flowers,...g.pads]){
   assert.ok(f.z< -3.6&&f.z> -8.7)
   assert.ok(Math.abs(f.x-map.riverX(f.z))>.59)
   assert.ok(map.height(f.x,f.z)<-.68)
  }
  let draws=0,faces=0
  parent.traverse(m=>{
   if(!m.isMesh)return
   draws++
   faces+=m.geometry.index.count/3*(m.isInstancedMesh?m.count:1)
   for(const attr of Object.values(m.geometry.attributes)){
    assert.equal(attr.count,m.geometry.attributes.position.count)
    assert.ok(attr.array.every(Number.isFinite))
   }
   if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite))
  })
  assert.equal(draws,8)
  assert.ok(faces<184000)
 }
})

test('blooms open, insects visit and fireflies replace them after dusk',()=>{
 const map=plan('1234'),t=createTown(1234),clock={value:0}
 advance(t,13.16)
 const g=waterGarden(map,new Group(),clock),before=JSON.stringify(t)
 g.update(t)
 assert.ok(g.flies.count>1&&g.flies.count===g.wings.count)
 assert.equal(g.sparks.count,0)
 const first=g.flies.instanceMatrix.array.slice(),growth=g.growth.value,tint=g.taint.value
 assert.ok(g.opening.value>.85)
 clock.value=2.9;g.update(t)
 assert.notDeepEqual(g.flies.instanceMatrix.array,first)
 assert.deepEqual(g.flies.instanceMatrix.array,g.wings.instanceMatrix.array)
 clock.value=0;g.update(t)
 assert.deepEqual(g.flies.instanceMatrix.array,first)
 assert.equal(JSON.stringify(t),before)
 t.ecology.pollution=99;g.update(t)
 assert.ok(g.taint.value>tint&&g.growth.value<growth)
 t.ecology.pollution=0;t.time=13.61;g.update(t)
 assert.equal(g.flies.count,0)
 assert.ok(g.sparks.count>40&&g.opening.value<.15)
 const m=new Matrix4(),p=new Vector3()
 g.sparks.getMatrixAt(0,m);p.setFromMatrixPosition(m)
 assert.ok(p.y>0)
 t.weather='Storm';g.update(t)
 assert.equal(g.sparks.count,0)
 assert.equal(g.rings.count,30)
 t.time=39;t.climate.ice=.89;g.update(t)
 assert.equal(g.petals.visible,false)
})

test('the floating colonies rise with the reservoir while the reed roots stay in the bank',()=>{
 const map=plan(1234),parent=new Group(),run=waterways(map,rng('lily test'),parent)
 const flower=parent.getObjectByName('The water lilies'),reeds=parent.getObjectByName('Reed beds')
 const bank=reeds.position.clone()
 for(const dam of [0,.76,1,.31]){
  run(1,{time:13.16,ecology:{dam,flow:72,storage:58}})
  assert.equal(flower.position.y,map.waterLevel(-13.4,-5.6))
  assert.deepEqual(reeds.position,bank)
 }
})
