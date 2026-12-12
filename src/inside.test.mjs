import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance} from './sim.js'
import {Interior} from './inside.js'

test('Every finished cutaway has finite geometry, walkable anchors and a complete release path',()=>{
  const t=createTown('1234')
  advance(t,90)
  // Include every potential building even in histories with long sieges.
  for(let i=1;i<=9;i++)if(!t.buildings.some(b=>b.id==='cottage-'+i))t.buildings.push({id:'cottage-'+i,type:'cottage',level:1})
  const homes=new Set()
  for(const b of t.buildings.filter(b=>b.id!=='ruins')){
    const room=new Interior(t,b.id)
    assert.equal(room.level,b.level)
    assert.equal(room.stops.filter(s=>s.role==='door').length,1)
    assert.ok(room.stops.length>=7)
    for(const seat of room.stops){
      assert.ok(Math.abs(seat.x)<3.85&&Math.abs(seat.z)<2.93&&seat.y===0,b.id+' '+seat.role)
      assert.ok(Number.isFinite(seat.angle))
    }
    if(b.type==='cottage'||b.id==='cottages'){
      const beds=room.stops.filter(s=>s.bed)
      assert.equal(beds.length,2)
      assert.ok(Math.abs(beds[0].bed.x-beds[1].bed.x)>.5)
      homes.add(b.id)
    }
    room.update(11,.1,t)
    const resources=new Set()
    let triangles=0
    room.scene.traverse(o=>{
      if(o.geometry){
        const geometry=o.geometry
        resources.add(geometry)
        geometry.computeBoundingSphere()
        assert.ok(Number.isFinite(geometry.boundingSphere.radius))
        if(geometry.index){
          triangles+=geometry.index.count/3
          const n=geometry.attributes.position.count
          assert.ok(geometry.index.array.every(i=>i<n))
        }
      }
      if(o.material)resources.add(o.material)
    })
    assert.ok(triangles>30000&&triangles<180000,b.id+' triangle count')
    const missing=new Set(resources)
    for(const resource of resources)resource.addEventListener('dispose',()=>missing.delete(resource))
    room.dispose()
    assert.equal(room.scene.children.length,0)
    assert.equal(missing.size,0,b.id+' must not retain GPU resources')
  }
  assert.equal(homes.size,15)
})
test('Room displays respond to stored goods, working conditions and guild discoveries without mutating the save',()=>{
  const t=createTown('1234')
  const mill=new Interior(t,'mill')
  const stock=mill.scene.getObjectByName('store:bread')
  t.workshops.stock.bread=2
  mill.update(2,.1,t)
  const count=stock.children[0].geometry.drawRange.count
  assert.ok(count>0&&stock.visible)
  t.workshops.stock.bread=4
  mill.update(3,.1,t)
  assert.equal(stock.children[0].geometry.drawRange.count,count*2)
  const angle=mill.shaftAngle
  t.weather='Storm'
  t.workshops.stock.bread=0
  mill.update(5,1,t)
  assert.equal(angle,mill.shaftAngle)
  assert.ok(!stock.visible)
  mill.dispose()
  const castle=new Interior(t,'castle')
  const lamp=castle.scene.getObjectByName('relic:gate')
  assert.ok(!lamp.visible)
  t.depths.relics.push({chamberId:'gate'})
  const snap=JSON.stringify(t)
  castle.update(23,.1,t)
  assert.ok(lamp.visible)
  castle.dispose()
  assert.equal(JSON.stringify(t),snap)
})

test('A cottage has a separate loft with ten distinct sleeping places and no workshop displays',()=>{
  const t=createTown('the moonlit attic')
  const room=new Interior(t,'cottages',true)
  assert.equal(room.loft,true)
  const beds=room.stops.filter(s=>s.role==='bed').map(s=>s.bed)
  assert.equal(beds.length,10)
  assert.equal(new Set(beds.map(s=>s.x+','+s.z)).size,10)
  for(const bed of beds){
    assert.ok(bed.x*Math.sin(bed.angle)<0)
    assert.ok(bed.y>0&&bed.y<.6)
  }
  assert.equal(room.stops.filter(s=>s.role==='door').length,1)
  room.update(3,.1,t)
  room.scene.traverse(o=>assert.ok(!o.name.startsWith('store:')))
  room.dispose()
  assert.equal(room.scene.children.length,0)
})
