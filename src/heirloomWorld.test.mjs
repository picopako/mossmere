import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Scene} from 'three'
import {HeirloomWorld} from './heirloomWorld.js'
import {plan} from './valley.js'

function setup(seed='1234'){
 const map=plan(seed),buildings=new Map(),scene=new Scene()
 for(const [id,[x,z,yaw]] of Object.entries(map.slots)){
  const root=new Group();root.position.set(x,map.height(x,z),z);root.rotation.y=yaw
  buildings.set(id,root)
 }
 const trees=[0,1,2].map(slot=>({id:'apple-'+(902+slot),name:'Saffron Pippin',species:slot===1?'pear':'apple',homeId:'home1',slot,age:0,stage:'sapling',fruit:0}))
 const town={seed,orchard:{trees}}
 const world={map,buildings,scene,town,renderer:{shadowMap:{}}}
 return {map,town,trees,garden:new HeirloomWorld(world),scene}
}

test('three trees at one cottage have their own stable, dry plots and individual shapes',()=>{
 for(const seed of ['1234','hawthorn','Bess']){
  const {map,town,trees,garden,scene}=setup(seed)
  const coords=trees.map(t=>garden.entries.get(t.id).position.clone())
  const [x,z]=map.slots.home1
  for(const [i,p] of coords.entries()){
   assert.ok(Math.hypot(x-p.x,z-p.z)>2.4)
   assert.ok(map.height(p.x,p.z)>-.35)
   assert.ok(coords.every((q,j)=>i===j||p.distanceTo(q)>1.55))
  }
  const growth=trees.map(t=>garden.entries.get(t.id).treeForm.wood.geometry.attributes.position.array)
  assert.notDeepEqual(growth[0],growth[2])
  trees.splice(1,1)
  garden.update(2,town)
  assert.equal(garden.entries.size,2)
  assert.deepEqual(garden.entries.get(trees[1].id).position,coords[2])
  garden.dispose()
  assert.equal(scene.children.length,0)
 }
})

test('a flowering tree matures, bears exactly its harvest and keeps the same selectable roots',()=>{
 const {town,trees,garden}=setup()
 const tree=trees[0],root=garden.entries.get(tree.id),start=root.scale.y
 assert.equal(root.userData.key,'fruit:apple-902')
 const reference=root.treeForm.wood
 for(const [age,stage,fruit] of [[7,'blossom',0],[12,'green',7],[25,'fruit',8],[26,'fruit',3],[29,'bare',0],[41,'lost',0]]){
  Object.assign(tree,{age,stage,fruit})
  const snapshot=JSON.stringify(town)
  garden.update(age,town)
  assert.equal(snapshot,JSON.stringify(town))
  assert.equal(root,garden.entries.get(tree.id))
  assert.ok(root.scale.y>start)
  assert.ok(root.children.length<=2)
  assert.equal(root.treeForm.wood,reference)
  if(fruit){
   const crown=root.treeForm.crown
   assert.equal(crown.geometry.drawRange.count,crown.userData.crops[fruit])
   assert.ok(crown.userData.crops[fruit]>crown.userData.crops[fruit-1])
  }
  root.traverse(m=>{
   if(!m.isMesh)return
   const g=m.geometry
   assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
   for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite))
  })
  const box=new Box3().setFromObject(root)
  assert.ok([...box.min,...box.max].every(Number.isFinite))
 }
 assert.equal(root.children.length,1)
 assert.ok(reference.geometry.drawRange.count<reference.geometry.index.count)
 garden.dispose()
})
