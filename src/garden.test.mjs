import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createTown,advance,ensureRegion} from './sim.js'
import {gardenStep,ensureGarden} from './garden.js'
import {Garden} from './gardenWorld.js'
import {plan} from './valley.js'

test('Rose pedigrees, keepers and chapel cuttings survive a save and replay',()=>{
 const t=createTown('1234')
 const g=structuredClone(t.garden)
 delete t.garden
 assert.deepEqual(ensureGarden(t),g)
 assert.equal(new Set(t.garden.beds.map(b=>b.hue)).size,4)
 assert.equal(new Set(t.garden.beds.map(b=>b.keeper)).size,4)
 advance(t,11)
 const save=JSON.parse(JSON.stringify(t))
 ensureRegion(save)
 advance(t,48)
 advance(save,48)
 assert.deepEqual(t.garden,save.garden)
 assert.ok(t.garden.crosses>=2&&t.garden.cuttings>0)
 assert.ok(t.garden.beds.some(b=>b.generation>=2&&b.parents.length===2))
 assert.ok(t.garden.stories.length<=28&&t.garden.archive.length<=12)
 for(const b of t.garden.beds){
  assert.ok(t.people.some(p=>p.id===b.keeper))
  assert.ok(b.bloom>=0&&b.bloom<=100&&b.health>=0&&b.health<=100)
 }
})

function step(t,hour){
 t.tick++;t.time=t.tick/12
 gardenStep(t,hour)
}
test('A named visitor gives a rose enchanted pollen or damages a bed and leaves a memory',()=>{
 const t=createTown('pollen')
 t.monster={name:'Kestrel',id:144,species:'dragon',kind:'dragon-0',habitat:'river',temperament:'curious'}
 step(t,10)
 assert.equal(t.garden.visits,1)
 assert.ok(t.garden.dew>0)
 const bed=t.garden.beds.find(b=>b.gift==='Kestrel')
 assert.ok(bed)
 const p=t.people.find(p=>p.id===bed.keeper)
 assert.match(p.lore.memories[0].text,/Kestrel/)
 const before=t.garden.beds.map(b=>b.health)
 step(t,12)
 assert.equal(t.garden.visits,1)
 t.wardUntil=0
 t.monster={...t.monster,kind:'dragon-1',id:145,name:'Gale',temperament:'territorial'}
 step(t,14)
 assert.equal(t.garden.visits,2)
 assert.ok(t.garden.beds.some((b,i)=>b.health<before[i]))
 assert.match(t.garden.stories[0].text,/Gale/)
})
test('Stored seeds restore a planting after a storm, depleted stock is replaced',()=>{
 const t=createTown('storm')
 const [a,b]=t.garden.beds
 const names=[a.name,b.name]
 a.health=b.health=5
 a.seed=1;b.seed=0
 t.weather='Storm'
 step(t,6)
 assert.equal(t.garden.lost,2)
 assert.equal(a.name,names[0])
 assert.notEqual(b.name,names[1])
 assert.equal(a.seed,0)
 assert.equal(a.bloom+b.bloom,0)
 assert.ok(a.health>b.health)
})
test('The model sheds its petals and freezes its fountain in winter',()=>{
 const t=createTown('models')
 const scene=new T.Scene(),garden=new Garden(scene,plan(t.seed),t)
 assert.equal(garden.root.userData.key,'garden')
 for(const mesh of garden.root.children){
  const g=mesh.geometry
  g.computeBoundingSphere()
  assert.ok(Number.isFinite(g.boundingSphere.radius))
 }
 assert.ok(garden.flowers[0].geometry.drawRange.count>0)
 t.garden.beds[0].bloom=0;t.tick++
 garden.update(1,.1,t,.8,'Winter')
 assert.equal(garden.flowers[0].geometry.drawRange.count,0)
 assert.equal(garden.spray.visible,false)
 garden.dispose()
 assert.equal(scene.children.length,0)
})
