import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance,bless,calendar} from './sim.js'
import {replay,memoryCode} from './memories.js'
import {ensureRepairs,stepRepairs,restoreRepairs} from './reweave.js'
import {repairsPanel,repairLink} from './reweavePanel.js'
import {Repairs} from './reweaveWorld.js'
import {pack} from './geometry.js'
import {makeVillage} from './village.js'

test('Repeated raids interrupt a named work site and a ward can save the house',()=>{
  const t=createTown('1234')
  advance(t,9.125)
  const first=t.repairs.sites.cottages
  assert.equal(first.source,'Daeir')
  assert.equal(first.stage,0)
  assert.equal(first.hits,1)
  advance(t,.875)
  assert.equal(first.stage,1)
  assert.equal(t.repairs.sites['cottage-2'].kind,'siege')
  advance(t,.125)
  const subsequent=t.repairs.sites.cottages
  assert.equal(subsequent.hits,2)
  assert.equal(subsequent.stage,0)
  assert.equal(subsequent.notes[0].title,'A second blow at Willow House')
  advance(t,3.2)
  assert.equal(subsequent.stage,2)
  advance(t,3)
  assert.equal(subsequent.stage,3)
  assert.equal(subsequent.masterName,'Theo Briar')
  assert.equal(subsequent.patches[0].mark,'lantern')
  assert.equal(subsequent.finished,1)
  const safer=createTown('1234')
  advance(safer,8.5)
  assert(bless(safer,'ward'))
  advance(safer,1.125)
  assert(!safer.repairs.sites.cottages)
})
test('Replay, restoration and inspection of the roof work books preserve a town',()=>{
  for(const seed of ['1234','Windweaver','Silver']){
    const t=createTown(seed)
    advance(t,38)
    const state=JSON.stringify(t)
    const snapshot=JSON.parse(state)
    delete snapshot.repairs
    restoreRepairs(snapshot,replay,memoryCode)
    assert.deepEqual(snapshot.repairs,t.repairs)
    ensureRepairs(t)
    stepRepairs(t)
    const tools={calendar,date:c=>c.year+' '+c.day,item:(...args)=>args.join(' '),personLink:p=>p.name,
      stat:(...args)=>args.join(' '),titleLine:String,escape:String,locate:String}
    const {html}=repairsPanel(t,'',tools)
    for(const [id,row] of Object.entries(t.repairs.sites)){
      const b=t.buildings.find(b=>b.id===id)
      assert(html.includes(b.name))
      const panel=repairsPanel(t,id,tools)
      assert(!panel.html.includes('undefined'))
      assert(panel.html.includes(row.source))
      assert(panel.html.includes('roofMemory:'+id+':'+row.notes[0].id))
      assert(repairLink(t,b,tools).includes('repairs:'+id))
    }
    assert.equal(JSON.stringify(t),state)
  }
})
test('A damaged roof changes real packed tiles, then restores them byte-for-byte under the new works',()=>{
  const t=createTown('1234')
  advance(t,9.125)
  const b=pack(makeVillage('cottage','1234-cottages',1,1))
  b.userData.id='cottages'
  const model={buildings:new Map([['cottages',b]])}
  const works=new Repairs(model)
  const mesh=b.children.filter(o=>o.material?.vertexColors).sort((a,b)=>b.geometry.attributes.position.count-a.geometry.attributes.position.count)[0]
  const original=mesh.geometry.attributes.position.array.slice(),colour=mesh.geometry.attributes.color.array.slice()
  const originalCount=b.children.length
  assert(works.sync(t))
  assert(!works.sync(t))
  assert.notDeepEqual(mesh.geometry.attributes.position.array,original)
  assert.notDeepEqual(mesh.geometry.attributes.color.array,colour)
  for(const stage of [0,1,2,3]){
    t.repairs.sites.cottages.stage=stage
    works.sync(t)
    works.update(2.15,.01,t,.32)
    assert.equal(b.children.length,originalCount+1)
    const {root,roof}=works.entries.get('cottages')
    assert(roof>1)
    root.updateMatrixWorld(true)
    root.traverse(o=>{
      assert(o.matrixWorld.elements.every(Number.isFinite))
      if(o.geometry)assert(o.geometry.attributes.position.array.every(Number.isFinite))
    })
  }
  assert.deepEqual(mesh.geometry.attributes.position.array,original)
  assert.deepEqual(mesh.geometry.attributes.color.array,colour)
  works.dispose()
  assert.equal(b.children.length,originalCount)
})


test('Storms stop work and a shortage makes roofers salvage materials without a second town debit',()=>{
  const t=createTown('1234')
  advance(t,12.125)
  const compare=(weather,wood)=>{
    const u=structuredClone(t)
    u.tick=12*12+2
    u.time=u.tick/12
    u.weather=weather
    u.wood=wood
    const work=u.repairs.sites.farm.work
    stepRepairs(u)
    assert.equal(u.wood,wood)
    return u.repairs.sites.farm.work-work
  }
  assert.equal(compare('Storm',30),0)
  assert(compare('Clear',0)>0)
  assert(compare('Clear',30)>compare('Clear',0))
})

test('Every memorial is distinct and a rebuilt structure releases its old repair model',()=>{
  const t=createTown('1234')
  advance(t,16.5)
  const model={buildings:new Map()}
  const works=new Repairs(model)
  const profiles=new Set()
  const site=t.repairs.sites.cottages
  for(const mark of ['rooster','vane','lantern','arbor','shrine','bell']){
    const current=works.entries.get('cottages')
    const b=pack(makeVillage('cottage',mark,1,2))
    b.userData.id='cottages'
    site.mark=mark
    model.buildings.set('cottages',b)
    assert(works.sync(t))
    if(current)assert.equal(current.root.parent,null)
    works.update(1,.1,t,.17)
    let vertices=0
    works.entries.get('cottages').root.traverse(o=>{
      if(o.geometry){
        assert(o.geometry.attributes.position.array.every(Number.isFinite))
        vertices+=o.geometry.attributes.position.count
      }
    })
    profiles.add(vertices)
  }
  assert.equal(profiles.size,6)
  works.dispose()
})
