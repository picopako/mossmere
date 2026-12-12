import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3} from 'three'
import {createTown,advance} from './sim.js'
import {architectureStage} from './architectureStage.js'
import {makeLandmark} from './landmarks.js'
import {makeVillage} from './village.js'
import {pack} from './geometry.js'

const stages=[0,1,2,3]

test('construction follows use, discoveries and public works without writing to a save',()=>{
  const t=createTown('1234','Mossmere')
  const stage=id=>architectureStage(t,t.buildings.find(b=>b.id===id))
  const saved=JSON.stringify(t)
  for(const b of t.buildings)assert.equal(stage(b.id),0)
  assert.equal(JSON.stringify(t),saved)
  const home=t.indoors.rooms.home0
  home.meals=9
  assert.equal(stage('home0'),1)
  home.guests=7
  assert.equal(stage('home0'),2)
  home.lessons=11
  assert.equal(stage('home0'),3)
  t.time=200
  assert.equal(stage('home1'),0)
  assert.equal(stage('castle'),3)
  assert.equal(stage('ruins'),0)
  t.depths.visits=124
  assert.equal(stage('ruins'),3)
  const restored=JSON.parse(JSON.stringify(t))
  assert.deepEqual(restored.buildings.map(b=>architectureStage(restored,b)),t.buildings.map(b=>stage(b.id)))
})

test('a seeded town passes through all four keep designs while later households start from scratch',()=>{
  const t=createTown('1234','Mossmere'),keep=t.buildings.find(b=>b.type==='castle')
  const roots=new Set()
  for(let day=0;day<=110;day++){
    roots.add(architectureStage(t,keep))
    if(day===5){
      const newBuild=t.buildings.find(b=>b.id==='cottage-1')
      assert.ok(newBuild)
      assert.equal(architectureStage(t,newBuild),0)
    }
    advance(t,1)
  }
  assert.deepEqual([...roots],stages)
})

test('a rebuild keeps the clock and orrery animated in the same place',()=>{
  for(const [type,name] of [['castle','The Two Wardens'],['wizard','The Starfall Orrery']]){
    let original,previousHeight=0
    for(const era of stages){
      const model=makeLandmark(type,'1234-'+type,1,era)
      const mechanism=model.getObjectByName(name)
      assert.equal(typeof mechanism.userData.tick,'function')
      mechanism.userData.tick(0,0,{time:era+.167})
      const height=new Box3().setFromObject(model).max.y
      if(type==='castle')assert.ok(height>previousHeight+1)
      previousHeight=height
      if(!original)original=mechanism.matrixWorld.toArray()
      assert.deepEqual(mechanism.matrixWorld.toArray(),original)
    }
  }
})

test('packed village models have distinct, finite, deterministic silhouettes',()=>{
  const shape=(type,id,era)=>{
    const model=pack(makeVillage(type,'1234-'+id,1,era))
    const box=new Box3().setFromObject(model)
    const bounds=[...box.min.toArray(),...box.max.toArray()]
    assert.ok(bounds.every(Number.isFinite))
    if(type==='mill')assert.ok(model.children.some(m=>m.userData.tick))
    return [...bounds,model.children.reduce((n,o)=>n+(o.geometry?.attributes.position.count||0),0)]
  }
  for(const type of ['inn','mill','farm','market','smithy','cottage']){
    const id=type==='cottage'?'cottages':type
    const versions=stages.map(era=>shape(type,id,era))
    assert.equal(new Set(versions.map(v=>v.join(','))).size,4)
    if(type==='cottage'){
      assert.ok(versions[3][4]>versions[0][4]+1.3)
      assert.deepEqual(shape(type,id,2),versions[2])
    }
  }
})
