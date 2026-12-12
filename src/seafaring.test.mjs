import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,createTown,calendar} from './sim.js'
import {ensurePort} from './seafaring.js'

test('the first ship rounds the pier before cargo is settled, including after a reload',()=>{
  const t=createTown(1234),h=t.harbour
  const ship=h.ships[0]
  assert.equal(ship.kind,'barque')
  assert.equal(ship.phase,'inbound')
  assert.equal(ship.progress,.65)
  assert.equal(h.buildings.filter(b=>b.phase==='open').length,1)
  advance(t,2/12)
  assert.equal(ship.phase,'docked')
  assert.equal(h.deliveries,0)
  const saved=JSON.parse(JSON.stringify(t))
  ensurePort(saved)
  const serial=t.book.serial
  advance(t,1);advance(saved,1)
  assert.deepEqual(saved,t)
  assert.equal(h.deliveries,1)
  assert.equal(ship.log.length,1)
  const delivery=t.transactions.find(q=>q.id>serial&&q.title.startsWith(ship.name))
  assert.equal(delivery.ore,4)
  assert.equal(delivery.gold,-8)
  assert.ok(t.events.some(e=>e.shipId===ship.id&&e.personId===ship.partnerId))
})

test('a storm holds a vessel in place and a lit beacon permits slow passage',()=>{
  const t=createTown('squall'),s=t.harbour.ships[0]
  t.weather='Storm'
  advance(t,2/12)
  assert.equal(s.progress,.65)
  assert.equal(s.delayHours,4)
  assert.equal(t.events.filter(e=>e.shipId===s.id&&e.type==='weather').length,1)
  Object.assign(t.harbour.buildings.at(-1),{phase:'open',progress:1})
  advance(t,1/12)
  assert.equal(s.progress,.75)
  assert.equal(s.waiting,'')
  t.weather='Clear'
  advance(t,2/12)
  assert.equal(s.phase,'docked')
})

test('a working quay pays residents, grows by stages and remembers seasonal captains',()=>{
  const t=createTown('lanterns'),h=t.harbour
  const inProgress=new Set(), crew=new Set(), finished=new Map()
  let portGold=0
  for(let i=0;i<12*150;i++){
    const last=t.book.serial
    advance(t,1/12)
    const entries=t.transactions.filter(e=>e.id>last)
    for(const e of entries){
      if(e.title.includes('Quayside shift')){
        assert.equal(e.gold,-1)
        const worker=t.people.find(p=>p.id===e.personId)
        assert.ok(worker.wallet.pay>0)
        assert.equal(worker.wallet.net,worker.wallet.pay-worker.wallet.rent-worker.wallet.food)
        crew.add(worker.job)
      }
      if(e.category==='trade'&&h.ships.some(s=>e.title.startsWith(s.name+' · ')))portGold+=e.gold
    }
    assert.equal(t.book.day.opening+t.book.day.net,t.gold)
    if(calendar(t).hour===0)assert.equal(t.history.at(-1).wages,t.households.pay)
    assert.ok(h.ships.filter(s=>s.phase!=='away').length<=1)
    for(const b of h.buildings){
      if(b.phase==='building'){
        assert.ok(b.progress>0&&b.progress<1)
        inProgress.add(b.id)
      }else if(b.phase==='open')finished.set(b.id,b.opened)
    }
  }
  assert.deepEqual([...crew].sort(),['Carpenter','Fisher'])
  assert.equal(finished.size,6)
  assert.ok(finished.get('lighthouse')>48)
  assert.equal(inProgress.size,5)
  assert.ok(h.buildings.some(b=>b.level>1))
  assert.equal(h.earnings,portGold)
  assert.ok(h.imports>0&&h.exports>0&&h.wages>0&&h.cost>0)
  assert.equal(new Set(h.ships.map(s=>s.captain.name)).size,h.ships.length)
  assert.ok(h.ships.every(s=>s.visits>2&&s.log.length>0&&s.log.length<=5))
  assert.ok(h.log.length<=18)
})

test('adding the waterfront to an older settlement never changes its balance or seed',()=>{
  const t=createTown('old pier')
  advance(t,20)
  delete t.harbour
  const before=structuredClone(t)
  const h=ensurePort(t)
  assert.equal(h.visits,0)
  assert.equal(h.born,20)
  assert.equal(ensurePort(t),h)
  const {harbour,...rest}=t
  assert.deepEqual(rest,before)
  advance(t,4)
  assert.ok(t.harbour.deliveries>0)
})
