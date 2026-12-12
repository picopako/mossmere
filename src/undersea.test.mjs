import test from 'node:test'
import assert from 'node:assert/strict'
import {Undersea} from './undersea.js'
import {replay} from './memories.js'
import {advance} from './sim.js'
import {ferryPosition,ensureSoundings,seaPlan} from './soundings.js'

function stamp(root){
  let triangles=0,signature=0
  root.updateMatrixWorld(true)
  root.traverse(o=>{
    assert(o.matrixWorld.elements.every(Number.isFinite))
    if(o.geometry){
      const a=o.geometry.attributes.position
      assert(a.array.every(Number.isFinite))
      if(o.isMesh)triangles+=(o.geometry.index?.count??a.count)/3
      for(let i=0;i<a.array.length;i+=229)signature+=Math.sin(a.array[i]*7.93+i*.37)
    }
  })
  return [triangles,signature]
}
test('The sea assembles each restored landmark on its original site and preserves camera targets',()=>{
  const t=replay('1234','Mossmere','v4~0.125')
  ensureSoundings(t)
  const before=JSON.stringify(t)
  const world=new Undersea(t)
  const fresh=new Map([...world.sites].map(([id,root])=>[id,[root,stamp(root)]]))
  assert.equal(JSON.stringify(t),before)
  assert.equal(world.update(1,.033,t),false)
  advance(t,144);ensureSoundings(t)
  const mature=JSON.stringify(t)
  assert(world.update(2,.033,t))
  assert.equal(world.update(3,.033,t),false)
  const copy=new Undersea(t)
  copy.update(3,.033,t)
  assert.equal(JSON.stringify(t),mature)
  for(const [id,[root,initial]] of fresh){
    assert.equal(world.sites.get(id),root)
    assert.equal(root.userData.key,'isle:'+id)
    assert.notDeepEqual(stamp(root),initial)
    assert.deepEqual(stamp(root),stamp(copy.sites.get(id)))
  }
  assert(stamp(world.scene)[0]<500000)
  world.dispose();copy.dispose()
  assert.equal(world.scene.children.length,0)
})
test('Ferry position, crew and mooring are driven by the expedition ledger',()=>{
  const t=replay('1234','Mossmere','v4~1.5')
  ensureSoundings(t)
  const world=new Undersea(t)
  for(let i=0;i<44;i++){
    advance(t,1/12);ensureSoundings(t)
    const pos=ferryPosition(t)
    world.update(i*.1,.1,t)
    const {x,z}=world.boat.position
    assert.equal(x,pos.x);assert.equal(z,pos.z)
    assert.equal(world.boat.rotation.y,pos.angle)
    assert.equal(world.crew.filter(o=>o.visible).length,t.soundings.voyage?3:1)
    if(pos.at&&pos.at!=='quay'){
      const site=seaPlan(t.seed).sites.find(s=>s.id===pos.at)
      assert(Math.abs(Math.hypot(x-site.x,z-site.z)-site.r*1.12-1.55)<.001)
    }
  }
  world.dispose()
})
test('Seven-day pilgrimages light one island and leave no visitors when the tide changes',()=>{
  const t=replay('1234','Mossmere','v4~144.125')
  ensureSoundings(t)
  const world=new Undersea(t)
  const {festival}=t.soundings
  assert(festival.visitors>0)
  const lanterns=world.festival.root
  assert.equal(lanterns.parent,world.sites.get(festival.id))
  let count=0
  world.scene.traverse(o=>{if(o.isMesh)count++})
  assert(count<120)
  advance(t,festival.end-t.time+.1);ensureSoundings(t)
  world.update(9,.2,t)
  assert.equal(lanterns.parent,null)
  assert(!world.festival)
  world.dispose()
})
