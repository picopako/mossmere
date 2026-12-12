import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {cavernGraph} from './cavernGraph.js'
import {Mason} from './underStone.js'
import {footprint} from './chamberGround.js'
import {anchor,approach,chamberFloor,monuments} from './underRooms.js'

const fixtures={
 gate:'Canvas over the explorers’ table',
 font:'Falling spring water 1',
 archive:'Recovered catalogue',
 orrery:'Restored north star',
 vault:'The bronze vault door',
 garden:'Fruit of the glass orchard',
 heart:'Breath of the First Hearth'
}

const restorations={
 gate:'Guild standard 1',
 font:'Waterwheel',
 archive:'Rose of the drowned stacks',
 orrery:'Enamelled half dome',
 garden:'Fruit of the glass orchard'
}
test('Foundations keep their seeded profiles and a full-width bridge landing',()=>{
 const radius=3.77
 for(const id of Object.keys(fixtures)){
  const exits=[.27,2.572,4.72]
  const profile=footprint('Peat',id,radius,exits)
  assert.deepEqual(profile,footprint('Peat',id,radius,exits))
  assert.notDeepEqual(profile,footprint('Lark',id,radius,exits))
  assert.ok(profile.length>12)
  for(const {a,r,open} of profile){
   assert.ok(r>=.794*radius&&r<=1.202*radius)
   if(exits.some(e=>Math.cos(a-e)>.94)){
    assert.ok(open)
    assert.ok(r>=.978*radius)
   }
  }
 }
})

test('Live exploration changes each chamber, including when the ledger is replaced',()=>{
 for(const [id,name] of Object.entries(fixtures)){
  const state=chamber=>({depths:{chambers:[{id,...chamber}]}})
  const root=new T.Group()
  root.userData.id=id
  const plan=cavernGraph('Peat')
  const [x,y,z]=plan.sites[id]
  root.position.set(x,y,z)
  const world={seed:'Peat',town:state({}),sites:plan.sites,exits:plan.exits,
   rock:new T.MeshLambertMaterial({vertexColors:true}),luminous:new T.MeshBasicMaterial({vertexColors:true}),
   glows:[],ticks:[]}
  const m=new Mason(world,root,id)
  chamberFloor(m,id)
  monuments[id](m)
  m.finish()
  const fixture=root.getObjectByName(name)
  assert.ok(fixture,name)
  const active=()=>id==='vault'?fixture.position.y>2:fixture.visible
  assert.equal(active(),false,name)
  const restored=restorations[id]&&root.getObjectByName(restorations[id])
  if(restorations[id]){
   assert.ok(restored,restorations[id])
   world.town=state({explored:true,progress:1,visits:2})
   for(const tick of world.ticks)tick(.5,world.town)
   assert.equal(restored.visible,false,restored.name)
  }
  world.town=state({explored:true,recovered:true,visits:7,occupants:[5]})
  for(const tick of world.ticks)tick(1,world.town)
  if(id==='vault'){
   for(const tick of world.ticks)tick(1.483,world.town)
   assert.ok(fixture.rotation.z<0,'the tumbler first rotates')
   assert.equal(active(),false,'the door stays down while the tumbler rotates')
   for(const tick of world.ticks)tick(3,world.town)
  }
  assert.equal(active(),true,name)
  if(restored)assert.equal(restored.visible,true,restored.name)
  root.updateMatrixWorld()
  // Raycast at walking height to catch a bookshelf, column or sluice
  // crossing the party's line from the bridge to their inspection point.
  const ray=new T.Raycaster()
  const radius=plan.sites[id][3]*.844,a=plan.exits[id][0]
  const door=new T.Vector3(x+radius*Math.sin(a),y+.069,z+radius*Math.cos(a))
  const route=[anchor(id,plan),...approach(id,plan),door]
  for(let i=1;i<route.length;i++){
   const start=route[i-1].clone()
   start.y+=.446
   const delta=route[i].clone().sub(route[i-1])
   ray.far=delta.length()
   ray.set(start,delta.normalize())
   assert.equal(ray.intersectObject(root).length,0,id+' leg '+i)
  }
  root.traverse(o=>{
   assert.ok(o.matrixWorld.elements.every(Number.isFinite),id)
   if(!o.geometry)return
   for(const a of Object.values(o.geometry.attributes))assert.ok(a.array.every(Number.isFinite),id)
   o.geometry.dispose()
  })
  world.town=state({})
  for(const tick of world.ticks)tick(4,world.town)
  assert.equal(active(),false,name)
  if(restored)assert.equal(restored.visible,false,restored.name)
  world.rock.dispose()
  world.luminous.dispose()
 }
})
