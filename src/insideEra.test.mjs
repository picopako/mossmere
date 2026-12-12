import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createTown,advance} from './sim.js'
import {memoryCode,replay} from './memories.js'
import {Interior} from './inside.js'
import {roomEvolution} from './insideEra.js'

function description(room){
  const hash=createHash('sha256')
  let extent=0,triangles=0
  room.root.traverse(o=>{
    const g=o.geometry
    if(!g?.index)return
    triangles+=g.index.count/3
    g.computeBoundingBox()
    assert.ok(Number.isFinite(g.boundingBox.max.x+g.boundingBox.max.y+g.boundingBox.max.z))
    extent=Math.max(extent,g.boundingBox.max.x)
    for(const k of ['position','color']){
      const data=g.attributes[k].array
      assert.ok(data.every(Number.isFinite))
      hash.update(data)
    }
  })
  assert.ok(triangles>30000&&triangles<180000,room.id+' triangles '+triangles)
  return {hash:hash.digest('hex'),extent}
}

test('An open room grows in place and replay reproduces its paint and geometry',()=>{
  const t=createTown('1234')
  const rooms=[new Interior(t,'inn'),new Interior(t,'home1'),new Interior(t,'home1',true)]
  const signatures=rooms.map(()=>new Set())
  for(const [stage,day] of [0,18,52,130].entries()){
    advance(t,day-t.time)
    const then=replay(t.seed,t.name,memoryCode(t)),snap=JSON.stringify(t)
    for(const [n,room] of rooms.entries()){
      const anchors=room.stops.slice()
      const old=room.root
      let disposed=false
      old.children.find(o=>o.isPoints).material.addEventListener('dispose',()=>disposed=true)
      assert.equal(room.update(day,1,t),day>0)
      assert.equal(disposed,day>0)
      assert.equal(room.update(day+.1,.1,t),false)
      assert.equal(room.era.stage,stage)
      for(const [i,stop] of anchors.entries())assert.equal(room.stops[i],stop)
      const d=description(room)
      if(!room.loft)assert.equal(d.extent>5.75,stage>=2)
      signatures[n].add(d.hash)
      const opened=new Interior(then,room.id,room.loft)
      assert.deepEqual(description(opened),d)
      assert.deepEqual(opened.stops,room.stops)
      opened.dispose()
    }
    assert.equal(JSON.stringify(t),snap)
  }
  for(const [n,room] of rooms.entries()){
    assert.equal(signatures[n].size,4)
    room.dispose()
  }
})

test('Output, upgrades, shared meals and changing residents leave visible traces',()=>{
  const t=createTown('1234')
  const inn=t.buildings.find(b=>b.id==='inn')
  assert.equal(roomEvolution(t,'inn').stage,0)
  inn.level=2
  assert.equal(roomEvolution(t,'inn').stage,1)
  t.workshops.sold.bread=160
  assert.equal(roomEvolution(t,'inn').stage,2)
  assert.equal(roomEvolution(t,'home1').stage,0)
  t.indoors.rooms.home1.meals=13
  const room=new Interior(t,'home1')
  assert.equal(room.era.stage,2)
  const before=description(room)
  room.era.family[0].homeId='home0'
  t.tick++
  assert.ok(room.update(8,1,t))
  assert.notEqual(description(room).hash,before.hash)
  room.dispose()
})

test('Each trade, hall and home reaches a furnished wing with distinct, finite geometry',()=>{
  const t=createTown('1234')
  advance(t,130)
  const seen=new Set()
  for(const b of t.buildings.filter(b=>b.id!=='ruins')){
    if(t.indoors.rooms[b.id])t.indoors.rooms[b.id].meals=25
    b.level=4
    const room=new Interior(t,b.id)
    const {extent,hash}=description(room)
    assert.ok(extent>5.75,b.id)
    assert.equal(seen.has(hash),false,b.id)
    seen.add(hash)
    room.dispose()
  }
})

test('A change of season or adventuring company repaints an open inn without a rebuild',()=>{
  const t=createTown('1234')
  t.buildings.find(b=>b.id==='inn').level=2
  const room=new Interior(t,'inn')
  const gear=room.scene.getObjectByName('party gear 0')
  const garland=room.scene.getObjectByName('seasonal garlands')
  const spring=garland.children[0].geometry.attributes.color.array.slice()
  assert.ok(!gear.visible)
  t.heroes[0].status='Resting'
  t.time+=12
  t.tick+=144
  assert.equal(room.update(10,1,t),false)
  assert.ok(gear.visible)
  assert.ok(room.era.detail.includes(t.heroes[0].name))
  assert.notDeepEqual(garland.children[0].geometry.attributes.color.array,spring)
  t.heroes.length=0
  room.update(11,1,t)
  assert.ok(!gear.visible)
  room.dispose()
})
