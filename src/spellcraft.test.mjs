import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {replay} from './memories.js'
import {Enchantment} from './threads.js'
import {magicSchool} from './magicSchool.js'
import {makeCraft} from './spellcraft.js'
import {lessonTheatre} from './lessonTheatre.js'

const lessons=[
 [6.25,'Tidecalling','Flying koi'],
 [10.25,'Hearthsong','The coalbird'],
 [27.25,'Greenweaving','Porcelain anemone'],
 [44.25,'Starlore','The silver hart']
]
function world(town){
 const named={wizard:{x:1,z:3},river:{x:4,z:2},rune:{x:4,z:6}}
 return {town,scene:new T.Scene(),visualTime:5,map:{walkY:()=>1},residents:{streets:{named}},get:()=>null}
}
function pose(root){
 const state=[]
 root.updateMatrixWorld()
 root.traverse(o=>{
  if(!o.isMesh)return
  state.push(...o.matrixWorld.elements)
  if(o.isInstancedMesh)state.push(...o.instanceMatrix.array)
 })
 assert.ok(state.every(Number.isFinite))
 return state
}

for(const [day,school,form] of lessons)test(school+' stages a recorded lesson without changing the timeline',()=>{
 const town=replay('1234','Mossmere','v4~'+day)
 const before=JSON.stringify(town)
 const w=world(town),stage=lessonTheatre(w)
 assert.equal(stage.school,school)
 assert.equal(stage.row.time,day)
 assert.deepEqual(stage.figures.map(a=>a.userData.id),[stage.row.otherId,stage.row.personId])
 const form3D=stage.fx.root.getObjectByName(form)
 assert.ok(form3D)
 const start=pose(stage.root)
 stage.update(8.5)
 const held=pose(stage.root),extent=new T.Box3().setFromObject(form3D).getSize(new T.Vector3())
 assert.notDeepEqual(held,start)
 assert.ok(Math.min(...extent.toArray())>.02,'model has depth')
 stage.update(14)
 assert.notDeepEqual(pose(stage.root),held)
 stage.update(8.5)
 assert.deepEqual(pose(stage.root),held)
 stage.update(18)
 assert.notDeepEqual(pose(stage.root),start)
 const spell=new Enchantment(w.scene)
 w.vistas={id:'lesson'}
 assert.equal(spell.event(stage.row,w),null)
 stage.dispose()
 assert.equal(w.scene.children.length,0)
 w.vistas.id=null
 const street=spell.event(stage.row,w)
 assert.equal(street.school,school)
 assert.deepEqual(street.root.position.toArray(),[1,1.03,3])
 spell.update(3)
 const awake=pose(street.root)
 spell.update(0)
 assert.deepEqual(pose(street.root),awake)
 spell.update(12)
 assert.ok(street.root.visible)
 assert.notDeepEqual(pose(street.root),awake)
 spell.update(14)
 assert.equal(spell.live.length,0)
 assert.equal(w.scene.children.length,0)
 assert.equal(JSON.stringify(town),before)
})

test('old encounter colours do not cast spells on bystanders',()=>{
 const w=world({events:[]}),spell=new Enchantment(w.scene)
 assert.equal(lessonTheatre(w),null)
 assert.equal(spell.event({thread:0xffba67,title:'An old friend returns'},w),null)
 assert.equal(spell.event({thread:0x95f19b,title:'Two sides to the tale'},w),null)
 assert.equal(spell.event({thread:0xffda8c,title:'A divided watch'},w),null)
 assert.equal(spell.event({spell:'ward'},w),null)
 assert.equal(spell.live.length,0)
 assert.equal(magicSchool({thread:0xffba67,title:'A divided watch'}),'Hearthsong')
 assert.equal(magicSchool({thread:0x95f19b,truce:true}),'Greenweaving')
 assert.equal(spell.event({thread:0x87e9ff,landscape:true},w).root.position.x,4)
 spell.dispose()
 assert.equal(w.scene.children.length,0)
})

test('seeded spell motion is independent of frame rate',()=>{
 const frames=(seed,ages)=>{
  const fx=makeCraft('Tidecalling',seed)
  for(const time of ages)fx.update(time)
  const state=pose(fx.root)
  const {position,normal}=fx.root.getObjectByName('Curling wave').geometry.attributes
  assert.ok(position.array.every(Number.isFinite)&&normal.array.every(Number.isFinite))
  state.push(...position.array)
  fx.dispose()
  return state
 }
 const full=frames('123',[.1,.2,1,2,2.5,3,3.75])
 assert.deepEqual(frames('123',[3.75]),full)
 assert.notDeepEqual(frames('124',[3.75]),full)
})

test('spells stay on the ground after a creature walks away and overlap is bounded',()=>{
 const w=world({seed:'1234'}),spell=new Enchantment(w.scene),monster=new T.Group()
 const e={species:'dragon',thread:0xc9a5ff,truce:true}
 w.get=()=>monster
 monster.position.set(4,8,3)
 const first=spell.event(e,w)
 monster.position.set(8,4,5)
 spell.update(.75)
 assert.deepEqual(first.root.position.toArray(),[4,1.03,3])
 monster.position.set(4.2,2,3.3)
 spell.event(e,w)
 assert.equal(first.root.parent,null)
 assert.equal(spell.live.length,1)
 for(let i=0;i<6;i++){
  monster.position.x+=3
  spell.event(e,w)
 }
 assert.equal(spell.live.length,5)
 assert.equal(w.scene.children.length,5)
 spell.dispose()
 assert.equal(w.scene.children.length,0)
})
