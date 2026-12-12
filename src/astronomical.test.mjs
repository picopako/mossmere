import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {pack} from './geometry.js'
import {astronomicalClock,highkeepPhase} from './astronomical.js'

const day=(hour,sunset=17.57)=>({time:(hour-8)/24,climate:{today:{sunset}}})

test('the clock performs at noon and local dusk, then retracts its stages',()=>{
  for(const sunset of [16.81,17.57,20.71])for(const hour of [12,sunset]){
    const read=offset=>highkeepPhase(day(hour+offset,sunset))
    assert.equal(read(-.76).open,0)
    assert.ok(read(-.42).open>.6)
    assert.equal(read(-.42).step,0)
    for(const offset of [0,.5,1])assert.ok(read(offset).strike>.999)
    for(const offset of [.25,.75])assert.ok(read(offset).salute>.999)
    assert.equal(read(1.14).step,0)
    assert.ok(read(1.14).open>0)
    assert.equal(read(1.34).open,0)
  }
})

test('packed brass and enamel geometry stays finite and a paused replay restores the exact pose',()=>{
  const holder=new Group()
  holder.scale.setScalar(1.05)
  astronomicalClock(holder)
  const clock=pack(holder).getObjectByName('The Two Wardens')
  let meshes=0
  clock.traverse(o=>{
    if(!o.isMesh)return
    meshes++
    for(const attr of Object.values(o.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
    o.geometry.computeBoundingSphere()
    assert.ok(Number.isFinite(o.geometry.boundingSphere.radius))
  })
  assert.ok(meshes>10&&meshes<32)
  function pose(hour){
    clock.userData.tick(0,0,day(hour))
    clock.updateMatrixWorld(true)
    const result=[]
    clock.traverseVisible(o=>{
      if(!o.isMesh)return
      assert.ok(o.matrixWorld.elements.every(Number.isFinite))
      result.push(o.matrixWorld.toArray())
    })
    return result
  }
  const noon=pose(12)
  assert.ok(pose(8).length<noon.length)
  assert.notDeepEqual(pose(12.25),noon)
  assert.deepEqual(pose(12),noon)
})
