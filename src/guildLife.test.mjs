import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance,bless} from './sim.js'
import {replay,memoryCode} from './memories.js'
import {guildIds,guildStep,ensureGuilds,guildRoster,guildOf,guildMember,restoreGuilds} from './guildLife.js'
import {districtGrowth,districtPlan} from './quarters.js'
import {plan} from './valley.js'

test('Charters coincide with completed three-dimensional hall roofs and shifts use free citizens',()=>{
  const t=createTown('1234','Mossmere'),sites=districtPlan(plan(t.seed))
  const seen=new Set()
  for(let tick=0;tick<12*58;tick++){
    advance(t,1/12)
    const current=new Set(),hour=(8+t.tick*2)%24
    for(const q of sites){
      const g=t.guilds[q.id]
      assert.equal(g.open,districtGrowth(q,t).stages[1]>=3)
      const seated=guildRoster(t,'guild-'+q.id)
      assert.deepEqual(seated,guildRoster(t,q.id))
      assert(seated.length<=5)
      if(!g.open||hour<8||hour>=g.close)assert.equal(seated.length,0)
      for(const r of seated){
        const p=t.people.find(p=>p.id===r.id)
        assert(p&&p.age>=18&&!p.insideId&&!p.chamberId&&!p.flightId&&!p.lifeStop&&!p.gatherStop)
        if(hour>=10&&hour<20)assert(!t.harbour.workers.some(a=>a.personId===r.id))
        assert(!current.has(r.id))
        current.add(r.id)
        seen.add(q.id)
        assert.equal(guildOf(t,r.id),q.id)
        assert.equal(guildMember(t,r.id).member.role,r.role)
      }
    }
  }
  assert.equal(seen.size,3)
})
test('A hall can teach, trade and sponsor an independent studio while its books stay balanced',()=>{
  const t=replay('1234','Mossmere','v4~144.125')
  const assigned=new Set()
  for(const id of guildIds){
    const g=t.guilds[id],a=g.account
    assert.equal(g.rank,3)
    assert(g.completed>18&&g.graduated>=4&&g.lessons>15)
    assert(g.patrons.length&&a.grants>0)
    assert.equal(a.balance,a.capital+a.received-a.supplies-a.stipends-a.grants-a.fittings)
    assert(a.balance>=0&&a.stipends>0)
    assert.equal(g.exhibits.length,6)
    assert(g.exhibits.every(e=>e.title&&e.creator&&e.delivered<=t.time&&e.price>0&&e.color))
    assert.equal(g.members.filter(m=>m.role==='Master').length,1)
    assert(g.members.some(m=>m.mark&&m.trust>=6))
    assert(g.members.every(m=>m.skill<=99&&m.skill>0))
    assert(g.history.length<=18)
    for(const m of [...g.members,...g.patrons]){
      assert(!assigned.has(m.id));assigned.add(m.id)
    }
  }
})
test('Replay, save/load and verified migration agree including the last held cargo',()=>{
  const t=createTown('57','Alderwick')
  advance(t,12)
  assert(bless(t,'ward'))
  advance(t,43.25)
  const saved=JSON.parse(JSON.stringify(t))
  advance(t,16.125)
  advance(saved,8);advance(saved,8.125)
  assert.deepEqual(t.guilds,saved.guilds)
  const past=replay(t.seed,t.name,memoryCode(t))
  assert.deepEqual(t.guilds,past.guilds)
  delete saved.guilds
  const old=JSON.stringify(saved)
  assert.deepEqual(restoreGuilds(saved,replay,memoryCode),t.guilds)
  const never=()=>{throw Error('Duplicated migration')}
  restoreGuilds(saved,never,memoryCode)
  delete saved.guilds
  assert.equal(JSON.stringify(saved),old)
  saved.rng++
  restoreGuilds(saved,replay,memoryCode)
  assert.equal(saved.guilds.ridge.completed,0)
})
test('A buyer at war delays a completed shipment and a returning crew releases it',()=>{
  const t=replay('1234','Mossmere','v4~96.125')
  const g=t.guilds.ridge
  assert(g.work&&g.present.length)
  const count=g.completed
  g.work.progress=g.work.goal
  t.war={neighborId:g.work.patron.id}
  t.tick++
  guildStep(t,12)
  assert.equal(g.completed,count)
  assert(g.work.held.length)
  const once=JSON.stringify(t.guilds)
  guildStep(t,12)
  assert.equal(JSON.stringify(t.guilds),once)
  t.war=null
  t.tick++
  guildStep(t,14)
  assert.equal(g.completed,count+1)
  assert.equal(g.work,null)
})
test('A retiring master hands over the keys while the common purse and simulation stay unchanged',()=>{
  const t=replay('1234','Mossmere','v4~90')
  const g=t.guilds.east,leader=g.members.find(m=>m.role==='Master')
  t.people=t.people.filter(p=>p.id!==leader.id)
  t.tick++
  const withoutGuilds=()=>JSON.stringify({...t,guilds:null})
  const before=withoutGuilds()
  guildStep(t,8)
  assert.equal(withoutGuilds(),before)
  assert(!g.members.some(m=>m.id===leader.id))
  assert(g.members.some(m=>m.role==='Master'))
  assert.equal(g.retired,1)
  const copy=JSON.stringify(g)
  ensureGuilds(t)
  assert.equal(JSON.stringify(g),copy)
})
