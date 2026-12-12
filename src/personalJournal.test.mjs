import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance} from './sim.js'
import {memoryCode,replay} from './memories.js'
import {entriesFor} from './personalJournal.js'

test('A personal journal reunites work, home and celebrations without altering the world',()=>{
  const t=createTown('1234','Mossmere')
  advance(t,8.6)
  const before=JSON.stringify(t)
  const rows=t.people.flatMap(p=>{
    const list=entriesFor(t,p.id)
    assert.ok(list.length<=24)
    assert.equal(new Set(list.map(e=>e.text)).size,list.length)
    assert.ok(list.every((e,i)=>e.time<=t.time&&(!i||list[i-1].time>=e.time)))
    return list
  })
  for(const section of ['room','good','festivals','lives','event'])assert.ok(rows.some(e=>e.route.startsWith(section+':')),section)
  assert.equal(JSON.stringify(t),before)
  const e=rows.find(e=>e.room)
  const old=replay(t.seed,t.name,memoryCode(t,e.time))
  assert.ok(old.indoors.history.find(r=>r.text===e.text&&r.buildingId===e.room))
})

test('Patrols, gardening and performances leave dated personal memories',()=>{
  const t=createTown('1234','Mossmere')
  const keeper=t.aerie.drakes[0].riderId
  assert.ok(entriesFor(t,keeper).some(e=>e.route==='aerie:sun'))
  advance(t,.5)
  const guest=t.troupe.play.guests[0]
  assert.ok(entriesFor(t,guest).some(e=>e.route==='troupe'&&e.time===.5))
  advance(t,7)
  const flower=t.garden.stories.find(e=>e.personId)
  assert.ok(entriesFor(t,flower.personId).some(e=>e.route==='garden:'+flower.bed))
})
