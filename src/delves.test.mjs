import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,createTown,ensureRegion} from './sim.js'
import {ensureDepths,advanceDepths} from './delves.js'

const room=(t,id)=>t.depths.chambers.find(c=>c.id===id)
const hero=(t,id)=>t.depths.heroes.find(h=>h.id===id)
const resident=(t,id)=>t.people.find(p=>p.id===id)
const reload=t=>JSON.parse(JSON.stringify(t))

test('the first descent visits real rooms, carries its finds home and survives a mid-journey save',()=>{
  const t=createTown()
  const d=t.depths, p=t.heroes[0]
  assert.equal(d.chambers.length,7)
  assert.deepEqual(d.chambers.filter(c=>c.unlocked).map(c=>c.id),['gate','font','garden'])
  for(const c of d.chambers)for(const id of c.links)assert.ok(room(t,id).links.includes(c.id))
  assert.equal(p.chamberId,'gate')
  assert.ok(p.memberIds.every(id=>hero(t,id).chamberId==='gate'))
  advance(t,.4)
  assert.equal(p.fromChamberId,'gate')
  assert.equal(p.chamberId,p.destinationId)
  assert.equal(p.haul[0].chamberId,'gate')
  assert.equal(d.relics.length,0)
  const saved=reload(t)
  advance(t,.6)
  advance(saved,.6)
  assert.deepEqual(t,saved)
  assert.equal(p.status,'Resting')
  assert.equal(p.chamberId,null)
  assert.equal(d.relics.length,2)
  assert.equal(t.expeditions,1)
  assert.ok(t.transactions.find(r=>r.title==='Treasure from the deep'&&r.gold>0))
  for(const id of p.memberIds) {
    const h=hero(t,id)
    assert.ok(h.xp>0&&h.missions===1&&h.chamberId===null)
    for(const tie of h.relations)assert.equal(resident(t,tie.id).heroRelations.find(r=>r.id===h.id).score,tie.score)
  }
})

test('only connected passages are used, surveyors return, and companies keep their original identities',()=>{
  const t=createTown(7), roster=new Map(), surveys=new Map()
  let repeat=false, sawMishap=false, cameHome=false
  for(let i=0;i<12*100;i++) {
    advance(t,1/12)
    const d=t.depths, parties=[...t.heroes,...d.locals]
    for(const p of parties) {
      if(p.id<0)surveys.set(p.id,p.memberIds)
      else {
        const cast=p.memberIds.map(id=>{
          const h=hero(t,id)
          assert.equal(h.partyId,p.id)
          assert.equal(h.chamberId,p.chamberId)
          return [h.id,h.name,h.sex,h.job,h.trait]
        })
        const prior=roster.get(p.name)
        if(prior) {
          assert.deepEqual(cast,prior.cast)
          if(prior.visit!==p.id)repeat=true
        } else roster.set(p.name,{visit:p.id,cast})
      }
      if(!p.chamberId)continue
      const c=room(t,p.chamberId)
      assert.ok(c.unlocked && c.occupants.includes(p.id))
      if(p.fromChamberId)assert.ok(c.links.includes(p.fromChamberId))
      if(p.id<0)for(const id of p.memberIds)assert.equal(resident(t,id).chamberId,p.chamberId)
      if(p.failed) {
        sawMishap=true
        assert.ok(hero(t,p.casualty).health<100)
      }
    }
    for(const [id,people] of surveys)if(!d.locals.some(q=>q.id===id)) {
      assert.ok(people.every(n=>!resident(t,n)?.chamberId))
      cameHome=true
      surveys.delete(id)
    }
    for(const c of d.chambers) {
      assert.ok(c.progress>=0&&c.progress<=1)
      assert.deepEqual([...c.occupants].sort(),parties.filter(p=>p.chamberId===c.id).map(p=>p.id).sort())
    }
    if(room(t,'heart').unlocked)assert.ok(room(t,'orrery').explored)
    if(room(t,'orrery').unlocked)assert.ok(room(t,'vault').explored&&room(t,'archive').explored)
  }
  assert.ok(cameHome&&repeat)
  assert.ok(sawMishap&&t.depths.heroes.some(h=>h.rescues>0))
  assert.ok(t.depths.heroes.some(h=>h.level>1&&h.visits>1))
  assert.ok(t.depths.history.length<=48)
  assert.ok(t.people.some(p=>p.surveys>0))
  assert.equal(new Set(t.depths.relics.map(r=>r.id)).size,7)
  assert.equal(t.depths.relics.length,7)
})

test('relic effects post earned merchandise and coin at dawn, with alternate-day ore',()=>{
  const t=createTown()
  advance(t,100)
  assert.equal(t.depths.relics.length,7)
  t.heroes=[]
  t.depths.locals=[]
  t.depths.nextSurvey=9999
  t.favor=t.happiness=30
  t.tick=1200+11
  t.time=t.tick/12
  const {food,gold,ore}=t
  const rows=[]
  const post=(_t,category,title)=>rows.push({category,title})
  advanceDepths(t,()=>{},post)
  assert.equal(t.ore,ore+1)
  assert.equal(t.food,food+2)
  assert.equal(t.gold,gold+4)
  assert.equal(t.favor,33)
  assert.equal(t.happiness,31)
  t.tick+=12
  t.time++
  advanceDepths(t,()=>{},post)
  assert.equal(t.ore,ore+1)
  assert.equal(t.gold,gold+8)
  assert.equal(rows.length,2)
  assert.equal(rows[0].category,'heroes')
})

test('legacy parties keep known names, relics and visit ids without duplicating heroes on reload',()=>{
  const t=reload(createTown('older town')),party=t.heroes[0]
  const known=party.members.slice()
  delete t.depths
  delete party.chamberId
  delete party.memberIds
  for(const p of t.people)delete p.heroRelations
  t.relics=['an heirloom']
  ensureRegion(t)
  assert.equal(ensureDepths(t),t.depths)
  assert.deepEqual(party.members,known)
  assert.equal(party.chamberId,'gate')
  assert.equal(t.depths.heroes.length,3)
  ensureRegion(t)
  assert.equal(t.depths.heroes.length,3)
  assert.deepEqual(t.relics,['an heirloom'])
  advance(t,3)
  assert.ok(t.relics.includes('an heirloom')&&t.relics.length>1)
})
