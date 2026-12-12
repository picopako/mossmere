import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {pack} from './geometry.js'
import {alignment,starfallOrrery} from './starfall.js'

const ritualTime=12+14/24
const build=seed=>{
  const shaft=new T.Group()
  shaft.position.z=-.112
  starfallOrrery(shaft,seed)
  return pack(shaft).getObjectByName('The Starfall Orrery')
}

test('the three moons seat at the tenth bell and the night sky clears after the ritual',()=>{
  for(const day of [0,1,12,47,336]){
    const read=hour=>alignment(day+(hour-8)/24)
    assert.equal(read(8).gathering,0)
    assert.equal(read(21).wings,0)
    assert.ok(read(22).flash>.999999)
    assert.equal(read(22.25).wings,1)
    assert.equal(read(23.5).gathering,0)
  }
})
test('the packed ritual uses seven batches and its seeded geometry and paused pose are deterministic',()=>{
  const lens=build('1234-wizard'), other=build('north-wizard')
  const pose=(obj,time)=>{
    obj.userData.tick(1000,1,{time})
    obj.updateMatrixWorld(true)
    assert.equal(obj.children.length,7)
    const result=[]
    obj.traverseVisible(o=>{
      if(!o.geometry)return
      for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
      assert.ok(o.matrixWorld.elements.every(Number.isFinite))
      result.push(o.matrixWorld.elements.slice())
      if(o.geometry.isInstancedBufferGeometry){
        assert.ok(o.geometry.instanceCount<=o.geometry.attributes.source.count)
        result.push(o.geometry.attributes.source.array.slice(0,o.geometry.instanceCount*3))
      }
    })
    return result
  }
  assert.equal(lens.position.z,-.112)
  const day=pose(lens,12.2), sky=pose(lens,ritualTime)
  assert.equal(sky.length,day.length+1)
  assert.notDeepEqual(pose(other,ritualTime),sky)
  assert.deepEqual(pose(build('1234-wizard'),ritualTime),sky)
  pose(lens,12.63)
  assert.deepEqual(pose(lens,ritualTime),sky)
})
test('counterweights passing behind the armillary keep moving without an angular jump',()=>{
  const sky=build('1234-wizard')
  const moons=sky.children.filter(o=>o.name.endsWith('moon'))
  assert.equal(moons.length,3)
  const prev=moons.map(()=>new T.Quaternion())
  for(const day of [0,1,4,8,12,13]){
    for(let step=0;step<280;step++){
      sky.userData.tick(0,0,{time:day+(12.6+step*.01)/24})
      for(let i=0;i<3;i++){
        const angle=moons[i].quaternion.angleTo(prev[i])
        if(step)assert.ok(angle<.13,'Gear jumped by '+angle+' radians')
        prev[i].copy(moons[i].quaternion)
      }
    }
  }
})
