import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {Box3,Group} from 'three'
import {SkyHarbor,CloudFerry} from './skyHarbor.js'

function survey(model){
  const hash=createHash('sha256')
  let drawings=0,triangles=0
  model.root.updateMatrixWorld(true)
  model.root.traverse(object=>{
    if(!object.geometry)return
    drawings++
    const {attributes,index}=object.geometry
    for(const {array} of Object.values(attributes)){
      assert.ok(array.every(Number.isFinite))
      hash.update(array)
    }
    if(index){
      assert.ok(index.array.every(i=>i<attributes.position.count))
      triangles+=index.count/3
    }
    assert.ok(object.matrixWorld.elements.every(Number.isFinite))
  })
  return {drawings,triangles,key:hash.digest('base64'),bounds:new Box3().setFromObject(model.root)}
}
function profile(model){
  const stats=survey(model)
  model.dispose()
  return stats
}
test('The four seeded shipyard stages grow around the same landing',()=>{
  const states=[1,2,3,4].map(level=>profile(new SkyHarbor('1234',level)))
  assert.equal(new Set(states.map(s=>s.key)).size,4)
  for(const [i,{triangles,drawings,bounds}] of states.entries()){
    if(i)assert.ok(triangles>states[i-1].triangles)
    assert.ok(drawings<=26&&triangles<65000)
    assert.ok(bounds.max.x>=2.88&&bounds.max.x<=2.96)
    assert.ok(bounds.min.y<=-2.8&&bounds.max.y>=2)
  }
  assert.equal(profile(new SkyHarbor('1234',4)).key,states[3].key)
  assert.notEqual(profile(new SkyHarbor('Dapple',4)).key,states[3].key)
})
test('The ferry has a seed-specific livery and both miniatures animate independently of their carrier',()=>{
  const ferry=profile(new CloudFerry('1234'))
  assert.ok(ferry.drawings<12&&ferry.triangles<26000)
  assert.ok(ferry.bounds.min.y>=-.435&&ferry.bounds.max.y<=2)
  assert.equal(ferry.key,profile(new CloudFerry('1234')).key)
  assert.notEqual(ferry.key,profile(new CloudFerry('Crosswinds')).key)
  for(const model of [new CloudFerry('Sails'),new SkyHarbor('Sails',4)]){
    const scene=new Group()
    scene.add(model.root)
    model.root.position.set(2,7,-12)
    model.root.updateMatrixWorld(true)
    const before=model.root.children.map(o=>o.matrix.clone())
    model.update(7.123,.65)
    const fixed=survey(model)
    assert.ok(model.root.children.some((o,i)=>!o.matrix.equals(before[i])))
    assert.deepEqual(model.root.position.toArray(),[2,7,-12])
    const released=new Set()
    for(const child of model.root.children)child.geometry.addEventListener('dispose',()=>released.add(child.geometry))
    model.dispose()
    assert.equal(released.size,fixed.drawings)
    assert.equal(scene.children.length,0)
  }
})
