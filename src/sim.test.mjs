import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, bless, calendar, createTown, ensureRegion, ensureEconomy, powerCost } from './sim.js'

test('the same seed, saved mid-day, produces the same history across frame rates', () => {
  const original = createTown('briar')
  const slow = createTown('briar')
  const different = createTown('another village')
  assert.notDeepEqual(original.people, different.people)
  assert.deepEqual(original, slow)
  advance(original, .425)
  const saved = JSON.parse(JSON.stringify(original))
  advance(original, 13.575)
  advance(saved, 13.575)
  for (let i = 0; i < 14 * 60; i++) advance(slow, 1 / 60)
  assert.deepEqual(original, saved)
  assert.ok(Math.abs(original.time - slow.time) < 1e-8)
  slow.time = original.time
  assert.deepEqual(original, slow)
})

test('calendar rolls over at midnight, through every season and into a new year', () => {
  const t = createTown()
  assert.deepEqual(calendar(t), { season: 'Spring', day: 1, year: 1, hour: 8, minute: 0 })
  assert.equal(calendar(t, 2 / 3).day, 2)
  assert.equal(calendar(t, 2 / 3).hour, 0)
  for (const [i, season] of ['Spring', 'Summer', 'Autumn', 'Winter'].entries()) {
    assert.equal(calendar(t, 12 * i).season, season)
  }
  assert.deepEqual(calendar(t, 48), { season: 'Spring', day: 1, year: 2, hour: 8, minute: 0 })
  assert.deepEqual(advance(t, 0), [])
  assert.deepEqual(advance(t, NaN), [])
  assert.equal(t.time, 0)
})

test('both powers cost favour, expire, recharge and affect the world', () => {
  const t = createTown()
  const natural = createTown()
  const { food, favor } = t
  assert.equal(bless(t, 'harvest'), true)
  assert.equal(t.food, food + 30)
  assert.equal(t.favor, favor - powerCost)
  assert.equal(bless(t, 'harvest'), false)
  assert.equal(bless(t, 'invalid'), false)
  advance(t, 1)
  advance(natural, 1)
  assert.ok(t.ledger.produced > natural.ledger.produced)
  while (!t.monster && t.time < 4) advance(t, 1 / 12)
  assert.ok(t.monster)
  const hp = t.monster.health
  assert.equal(bless(t, 'ward'), true)
  assert.ok(!t.monster || t.monster.health < hp)
  assert.equal(bless(t, 'ward'), false)
  assert.ok(t.favor < powerCost)
  advance(t, 10)
  assert.ok(t.favor >= powerCost)
  assert.equal(bless(t, 'harvest'), true)
})

test('citizens, places, trade and visiting parties stay consistent across seeds and seasons', () => {
  const kinds = new Set()
  const species = new Set()
  const reverse = { Child: 'Parent', Parent: 'Child' }
  for (let i = 0; i < 8; i++) {
    const t = createTown(i)
    assert.equal(t.population, 38)
    assert.equal(new Set(t.people.map(p => p.name)).size, 38)
    const initial = t.buildings.length
    const milestones = new Set()
    for (let day = 0; day < 144; day++) {
      const before = t.serial
      const events = advance(t, 1)
      assert.equal(events.length, t.serial - before)
      assert.equal(t.events[0].id, t.serial)
      assert.ok(t.events.length <= 160)
      for (const [i, e] of events.entries()) {
        assert.equal(e.id, before + i + 1)
        assert.ok(e.title && e.text)
        if (e.buildingId) assert.ok(t.buildings.some(b => b.id === e.buildingId))
        if (e.personId) assert.ok(t.people.some(p => p.id === e.personId))
        kinds.add(e.type)
        if (e.species) species.add(e.species)
        milestones.add(e.title)
      }
      assert.equal(t.population, t.people.length)
      assert.ok(t.population <= t.capacity)
      for (const stat of ['food', 'wood', 'gold', 'favor', 'happiness']) {
        assert.ok(Number.isInteger(t[stat]) && t[stat] >= 0, stat)
      }
      assert.ok(t.happiness <= 100 && t.favor <= 100)
      assert.ok(t.heroes.length <= 2)
      assert.ok(t.heroes.every(p => p.members.length === 3 && p.quest && p.description))
      if (t.monster) assert.ok(t.monster.health > 0 && t.monster.health <= t.monster.maxHealth)
      if (t.war) assert.ok(t.war.strength > 0 && t.war.strength <= t.war.maxStrength)
    }
    assert.ok(t.population > 38 && t.buildings.length > initial)
    assert.ok(t.expeditions && t.relics.length)
    assert.ok(milestones.has('Peace returns'))
    assert.ok(milestones.has('Wedding bells'))
    const people = new Map(t.people.map(p => [p.id, p]))
    assert.equal(new Set(t.people.map(p => p.name)).size, t.population)
    for (const p of t.people) {
      assert.ok(t.buildings.some(b => b.id === p.buildingId))
      assert.ok(t.buildings.some(b => b.id === p.homeId))
      assert.equal(new Set(p.relations.map(r => r.id)).size, p.relations.length)
      for (const r of p.relations) {
        const counterpart = people.get(r.id).relations.find(other => other.id === p.id)
        assert.equal(counterpart.type, reverse[r.type] || r.type)
        assert.notEqual(p.id, r.id)
      }
    }
  }
  assert.deepEqual([...species].sort(), ['dragon', 'golem', 'slime', 'spider', 'wolf', 'wraith'])
  assert.deepEqual([...kinds].sort(), ['growth', 'heroes', 'magic', 'monster', 'society', 'trade', 'war', 'weather'])
})

test('a new generation takes over trades and retains the names of retirees', () => {
  const t = createTown('the long watch')
  const careers = new Set(t.people.map(p => p.job))
  const elder = t.people.find(p => p.job === 'Mage')
  elder.age = 81
  advance(t, 4)
  assert.equal(t.retired[0].name, elder.name)
  assert.ok(t.events.some(e => e.retiredName === elder.name && e.text.includes(elder.name)))
  assert.ok(!t.people.some(p => p.id === elder.id || p.relations.some(r => r.id === elder.id)))
  assert.ok(t.people.some(p => p.job === 'Mage'))
  for (let i = 0; i < 80; i++) {
    advance(t, 48)
    assert.ok(t.population >= 37 && t.population <= t.capacity)
    for (const job of careers) assert.ok(t.people.some(p => p.job === job), 'lost ' + job)
    assert.ok(Number.isFinite(t.gold) && Number.isFinite(t.food))
    assert.ok(t.people.every(p => p.age < 84))
    assert.ok(t.events.every(e => !e.personId || t.people.some(p => p.id === e.personId)))
  }
  assert.ok(t.retired.length <= 60)
  assert.ok(t.lastPerson > 100)
})

test('the regional seed is independent and older saves keep local history and active wars', () => {
  const t = createTown(1234)
  const other = createTown(8754)
  assert.notDeepEqual(t.region.neighbors, other.region.neighbors)
  assert.deepEqual(t.region.neighbors.map(n => n.id), ['west','east','north'])
  assert.deepEqual(t.region.neighbors.map(n => n.good), ['wood','food','ore'])
  const region = structuredClone(t.region)
  delete t.region
  delete t.ore
  const identity = JSON.stringify([t.rng,t.people,t.gold,t.events])
  assert.deepEqual(ensureRegion(t),region)
  assert.equal(JSON.stringify([t.rng,t.people,t.gold,t.events]),identity)
  for (let day = 0; day < 22 && !t.war; day++) advance(t,1)
  assert.ok(t.war)
  const antagonist = t.war.enemy
  delete t.region
  delete t.war.neighborId
  const strength = t.war.strength
  ensureRegion(t)
  assert.equal(t.war.strength,strength)
  assert.equal(t.region.neighbors.find(n => n.id === t.war.neighborId).name,antagonist)
  assert.ok(t.region.travelers.every(v => v.from !== t.war.neighborId && v.to !== t.war.neighborId))
  advance(t,12)
  assert.ok(t.events.some(e => e.title === 'Peace returns' && e.neighborId))
})

test('caravan settlements transfer goods and payment on arrival, including after reload', () => {
  const t = createTown(333)
  const west = t.region.neighbors[0]
  const trip = t.region.travelers.find(v => v.from === 'west')
  const before = [t.gold,t.wood,west.gold,west.wood]
  advance(t,trip.arrives - 1/12)
  assert.equal(west.tradeCount,0)
  assert.equal(t.wood,before[1])
  const saved = JSON.parse(JSON.stringify(t))
  const gold = t.gold
  advance(t,1/12)
  advance(saved,1/12)
  assert.deepEqual(t,saved)
  assert.equal(west.tradeCount,1)
  assert.equal(west.gold,before[2]+trip.price*trip.quantity)
  assert.equal(west.wood,before[3]-trip.quantity)
  assert.equal(t.wood,before[1]+trip.quantity)
  // A simultaneous spell can pay the guild. Its income is accounted separately.
  const guild = t.events.some(e => e.time === trip.arrives && e.spell === 'comet') ? 23 : 0
  assert.equal(t.gold,gold+guild-trip.price*trip.quantity)
  assert.ok(t.events.some(e => e.neighborId === 'west' && e.type === 'trade'))
})

test('the roads carry people and goods, diplomacy and wars affect named neighbors', () => {
  const t = createTown(1234)
  const kinds = new Set()
  const events = new Set()
  const ids = ['town','west','east','north']
  const relations = t.region.neighbors.map(n => n.relation)
  let migrant
  for(let tick = 0; tick < 12*160; tick++) {
    const es = advance(t,1/12)
    const r = t.region
    for (const e of es) if(e.neighborId) {
      assert.ok(ids.includes(e.neighborId))
      events.add(e.type)
    }
    assert.ok(r.travelers.length > 0 && r.travelers.length <= 8)
    for (const v of r.travelers) {
      kinds.add(v.kind)
      assert.ok(v.name && v.cargo && v.from !== v.to)
      assert.ok(ids.includes(v.from) && ids.includes(v.to))
      assert.ok(v.started <= t.time+1e-8 && v.arrives > t.time-1e-8)
      if (v.kind !== 'migrants' && t.war) {
        assert.ok(v.from !== t.war.neighborId && v.to !== t.war.neighborId)
      }
    }
    if (t.war) assert.equal(r.neighbors.find(n => n.id === t.war.neighborId).name,t.war.enemy)
    for (const n of r.neighbors) {
      assert.ok(n.specialty && n.description && n.landmark && n.weather)
      assert.ok(n.population > 0 && n.population <= n.capacity)
      assert.ok(n.prosperity >= 0 && n.prosperity <= 100)
      assert.ok(n.relation >= -100 && n.relation <= 100)
      for (const f of ['gold','wood','food','ore']) assert.ok(Number.isInteger(n[f]) && n[f] >= 0)
    }
    migrant ??= t.people.find(p => p.origin)
  }
  assert.ok(migrant && ids.includes(migrant.origin))
  assert.deepEqual([...kinds].sort(),['caravan','envoy','migrants'])
  assert.deepEqual([...events].sort(),['growth','society','trade','war'])
  assert.ok(t.region.offers && t.region.deliveries && t.region.neighbors.every(n => n.tradeCount > 0))
  assert.notDeepEqual(relations,t.region.neighbors.map(n => n.relation))
})

test('a real dawn payroll settles both sides of every household budget', () => {
  const t = createTown('oatcakes')
  assert.equal(t.history.length,0)
  assert.ok(t.households.pay>0 && t.households.food>0 && t.households.rent>0)
  const before = t.people.map(p=>p.wallet.coins)
  advance(t,1)
  for (let i=0;i<before.length;i++) {
    const w=t.people[i].wallet
    assert.equal(w.net,w.pay-w.food-w.rent)
    assert.equal(before[i]+w.net,w.coins)
    assert.ok(w.coins>=0)
  }
  for (const k of ['coins','pay','food','rent','net','support']) {
    assert.equal(t.households[k],t.people.reduce((a,p)=>a+p.wallet[k],0))
  }
  const postings=t.transactions.filter(e=>e.time>.8)
  const wages=postings.filter(e=>e.category==='wages')
  const receipts=postings.filter(e=>e.category==='housing')
  assert.equal(-wages[0].gold,t.households.pay)
  assert.equal(receipts.reduce((sum,e)=>sum+e.gold,0),t.households.food+t.households.rent)
  assert.equal(-receipts.reduce((sum,e)=>sum+e.food,0),t.ledger.eaten)
  assert.equal(wages[0].gold+receipts.reduce((sum,e)=>sum+e.gold,0),-t.households.net)
})

test('every resource reconciles with the journal and daily balances close at midnight', () => {
  const t = createTown(3928)
  const fields = ['gold','food','wood','ore']
  const categories = new Set()
  let days=0, shipments=0, assistance=0
  for(let k=0;k<12*144;k++){
    const opening=Object.fromEntries(fields.map(f=>[f,t[f]]))
    const serial=t.book.serial
    if(k%151===0) bless(t,'harvest')
    advance(t,1/12)
    const entries=t.transactions.filter(e=>e.id>serial)
    assert.equal(entries.length,t.book.serial-serial)
    for(const e of entries) {
      assert.ok(e.title && e.category && fields.some(f=>e[f]!==0))
      categories.add(e.category)
      if(e.shipmentId) {
        shipments++
        assert.ok(e.neighborId && e.gold!==0)
        assert.ok(['food','wood','ore'].some(f=>Math.sign(e[f])===-Math.sign(e.gold)))
      }
    }
    for(const f of fields) assert.equal(t[f]-opening[f],entries.reduce((sum,e)=>sum+e[f],0),f)
    assert.equal(t.book.day.net,t.book.day.income-t.book.day.expenses)
    assert.equal(t.book.day.opening+t.book.day.net,t.gold)
    assert.ok(t.transactions.length<=144)
    assert.ok(t.history.length<=24)
    if(calendar(t).hour===0) {
      days++
      const row=t.history.at(-1)
      const prior=t.history.at(-2)
      assert.equal(calendar(t,row.time).hour,23)
      assert.equal(calendar(t,row.time).minute,59)
      assert.equal(row.gold,row.opening+row.net)
      assert.equal(row.net,row.income-row.expenses)
      if(prior)assert.equal(row.opening,prior.gold)
      assert.equal(row.wages,t.households.pay)
      assert.equal(row.foodCost,t.households.food)
      assert.equal(row.rent,t.households.rent)
      assistance+=t.households.support
    }
  }
  assert.equal(days,144)
  assert.equal(t.history.length,24)
  assert.equal(shipments,t.region.deliveries)
  assert.ok(assistance>0)
  for(const key of ['wages','housing','harvest','upkeep','growth','trade','war','magic','heroes','monster'])assert.ok(categories.has(key),key)
})

test('adding accounts to a legacy save never changes its balances or invents a daily close', () => {
  const t=createTown('old save')
  advance(t,3.4)
  const resources=[t.gold,t.food,t.wood,t.ore,t.rng,t.serial]
  for(const field of ['transactions','book','households','history'])delete t[field]
  for(const p of t.people)delete p.wallet
  ensureEconomy(t)
  assert.deepEqual([t.gold,t.food,t.wood,t.ore,t.rng,t.serial],resources)
  assert.deepEqual(t.history,[])
  assert.deepEqual(t.transactions,[])
  assert.ok(t.people.every(p=>p.wallet.coins>=0 && p.wallet.net===0))
  advance(t,.3)
  assert.equal(t.history.length,0)
  advance(t,1)
  assert.equal(t.history.length,1)
  const restored=JSON.parse(JSON.stringify(t))
  ensureEconomy(restored)
  assert.deepEqual(restored,t)
})

test('generated visitors keep their individual traits, activity windows and rewards across a save', () => {
  const windows={night:[20,22,0,2,4],day:[8,10,12,14,16],twilight:[6,18]}
  const actions=new Set(), periods=new Set(), diets=new Set(), personalities=new Set(), kinds=new Set()
  for (const seed of [1234,43,708,977]) {
    const t=createTown(seed)
    const seen=new Map()
    let reloaded=false
    for(let i=0;i<12*165;i++) {
      const previous=t.monster
      const events=advance(t,1/12)
      const m=t.monster
      for (const e of events) if(e.type==='monster') {
        assert.ok(e.creature && e.species && e.speciesName && e.kind)
        if(e.title==='Trouble at the edge of town'){
          assert.ok(windows[e.activeHours].includes(calendar(t,e.time).hour))
          diets.add(e.diet)
        }
      }
      if(previous && previous.lastAt!=null && Math.abs(previous.lastAt-t.time)<1e-6) {
        actions.add(previous.lastAction)
        assert.ok(windows[previous.activeHours].includes(calendar(t).hour))
      }
      if(!m)continue
      const traits=[m.kind,m.speciesName,m.temperament,m.habitat,m.activeHours,m.diet,m.name,m.hp,m.quirk,m.speed,m.genome]
      if(seen.has(m.name))assert.deepEqual(traits,seen.get(m.name))
      seen.set(m.name,traits)
      assert.ok(m.activity && m.nextAction >= t.time-1e-8)
      assert.equal(m.awake,windows[m.activeHours].includes(calendar(t).hour))
      assert.ok(windows[m.activeHours].includes(calendar(t,m.nextAction).hour))
      assert.ok(m.genome.crest && m.genome.scale && m.name && m.quirk && m.speciesName)
      kinds.add(m.kind);personalities.add(m.temperament);periods.add(m.activeHours)
      if(!reloaded){
        const saved=JSON.parse(JSON.stringify(t)), equivalent=structuredClone(t)
        ensureRegion(saved)
        advance(saved,8)
        advance(equivalent,8)
        assert.deepEqual(saved,equivalent)
        reloaded=true
      }
    }
    assert.ok(seen.size>4)
  }
  assert.equal(kinds.size,12)
  assert.equal(personalities.size,6)
  assert.deepEqual([...periods].sort(),['day','night','twilight'])
  assert.deepEqual([...diets].sort(),['dreams','gold','grain','ore','wood'])
  for(const action of ['raid','trade','retreat','truce'])assert.ok(actions.has(action),action)
})

test('an older visitor keeps its name and strength while adopting a compatible schedule', () => {
  const t=createTown('old den')
  t.monster={id:78,name:'Old Flint',species:'golem',description:'An old guardian.',health:3,maxHealth:5,arrival:0}
  ensureRegion(t)
  assert.equal(t.monster.name,'Old Flint')
  assert.equal(t.monster.health,3)
  assert.equal(t.monster.diet,'wood')
  assert.equal(t.monster.activeHours,'night')
  assert.ok(t.monster.nextAction>t.time)
  advance(t,6)
  assert.ok(t.events.some(e=>e.creature==='Old Flint'))
})
