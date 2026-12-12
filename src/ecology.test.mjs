import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance,ensureRegion} from './sim.js'
import {catalogue} from './species.js'

test('woodlands, dams, stored water and pollution respond and survive a reload',()=>{
  const t=createTown('1234')
  const phases=new Set(), events=new Set(), scars=new Set()
  let high=0,low=100,hiFlow=0,loFlow=100
  for(let day=0;day<96;day++){
    for(const e of advance(t,1))if(e.landscape)events.add(e.title)
    const eco=t.ecology
    phases.add(eco.stage)
    for(const scar of eco.scars)scars.add(scar.kind)
    for(const key of ['flow','storage','pollution','forest','fish']){
      assert.ok(eco[key]>=0&&eco[key]<=100,key)
    }
    assert.ok(eco.storage<=100*eco.dam+.01)
    high=Math.max(high,eco.pollution); low=Math.min(low,eco.pollution)
    hiFlow=Math.max(hiFlow,eco.flow);loFlow=Math.min(loFlow,eco.flow)
    if(day===6){
      const saved=JSON.parse(JSON.stringify(t)),reference=structuredClone(t)
      ensureRegion(saved)
      advance(saved,10);advance(reference,10)
      assert.deepEqual(saved,reference)
    }
  }
  for(const phase of ['Free flowing','Partial weir','Millpond','Breached'])assert.ok(phases.has(phase),phase)
  for(const e of ['A cleaner current','The weir breaks','The water recedes'])assert.ok(events.has(e),e)
  assert.ok(high-low>25 && hiFlow-loFlow>40)
  assert.ok(scars.has('logging') && scars.has('flood'))
  assert.equal(t.ecology.history.length,24)
})

test('creature families inherit traits while their members have distinct identities',()=>{
  const t=createTown('Cove')
  const a=catalogue(t)
  assert.deepEqual(a,catalogue(structuredClone(t)))
  assert.notDeepEqual(a,catalogue(createTown('Glen')))
  assert.equal(new Set(a.map(f=>f.speciesName)).size,12)
  const individuals=a.flatMap(f=>f.members)
  assert.equal(new Set(individuals.map(m=>m.name)).size,individuals.length)
  for(const f of a){
    assert.ok(f.members.length>=3)
    assert.ok(new Set(f.members.map(m=>m.temperament)).size>1)
    for(const m of f.members){
      assert.equal(m.genome.crest,f.genome.crest)
      assert.equal(m.diet,f.diet)
      assert.equal(m.activeHours,f.activeHours)
      assert.notEqual(m.genome.individual,.5)
    }
  }
})
test('teaching, creature trust, raids and conflicting views have lasting consequences',()=>{
  const town=createTown('1234')
  const events=new Set()
  for(let i=0;i<192;i++){
    for(const ev of advance(town,1)){
      if(ev.lesson)events.add('learning')
      if(ev.truce)events.add('truce')
      if(ev.title==='A divided watch')events.add('quarrel')
      if(ev.title==='Trouble at the edge of town')events.add('raid')
    }
  }
  assert.deepEqual([...events].sort(),['learning','quarrel','raid','truce'])
  const locals=town.people
  assert.ok(locals.some(p=>p.lore.teacherId && p.lore.casts>0))
  assert.ok(locals.some(p=>Object.values(p.lore.bonds).some(b=>b.met>0&&b.name)))
  assert.ok(Object.values(town.lore.creatures).some(c=>c.visits>1))
  assert.ok(Object.values(town.lore.creatures).some(c=>c.friendId&&c.peace))
  const clone=JSON.parse(JSON.stringify(town))
  advance(town,7);advance(clone,7)
  assert.deepEqual(clone,town)
})
