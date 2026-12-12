import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group} from 'three'
import {createHash} from 'node:crypto'
import {SkyCity} from './skyCity.js'
import {advance,createTown} from './sim.js'

function blueprint(city){
  const hash=createHash('sha256')
  city.root.updateMatrixWorld(true)
  city.root.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry
    for(const a of Object.values(g.attributes)){
      assert.ok(a.array.every(Number.isFinite))
      hash.update(a.array)
    }
    if(g.index)assert(g.index.array.every(i=>i<g.attributes.position.count))
    if(o.instanceMatrix)hash.update(o.instanceMatrix.array)
    assert.ok(o.matrixWorld.elements.every(Number.isFinite))
    hash.update(JSON.stringify(o.matrixWorld.elements))
  })
  return hash.digest('hex')
}

test('The saddle fits four rising silhouettes and rewinds its moving parts deterministically',()=>{
  const host=new Group()
  let height=0,print
  for(const level of [1,2,3,4]){
    const c=new SkyCity('1234',level)
    host.add(c.root)
    const size=new Box3().setFromObject(c.root)
    assert.ok(size.max.y>height)
    assert.ok(size.max.y<3.85)
    assert.ok(size.max.x<2.05)
    height=size.max.y
    const before=blueprint(c)
    c.update(12,.93)
    assert.notEqual(blueprint(c),before)
    c.update(0,0)
    assert.equal(blueprint(c),before)
    print=before
    c.dispose()
    assert.equal(host.children.length,0)
  }
  for(const seed of ['1234','Elsewhere']){
    const c=new SkyCity(seed,4)
    assert.equal(blueprint(c)===print,seed==='1234')
    c.dispose()
  }
})

test('Each keeper’s fourth letter plants a physical garden and rewinding removes later gifts',()=>{
  const t=createTown('1234')
  const c=new SkyCity(t.seed,4)
  advance(t,64)
  c.dedications(t)
  assert(!c.shrine)
  const blank=blueprint(c)
  const early=structuredClone(t.sky)
  for(const day of [64.25,74.25,81.25,93.25]){
    advance(t,day-t.time)
    const saved=JSON.stringify(t)
    c.dedications(t)
    const garden=c.shrine
    const marker=garden.userData.dedications.at(-1)
    assert.equal(marker.dated,day)
    assert.equal(marker.name,t.sky.people[marker.who].replies[marker.keeper].garden)
    assert.notEqual(blueprint(c),blank)
    c.dedications(t)
    assert.equal(garden,c.shrine)
    assert.equal(JSON.stringify(t),saved)
  }
  c.dedications({sky:early})
  assert.equal(blueprint(c),blank)
  c.dispose()
})
