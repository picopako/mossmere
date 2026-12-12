import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,createTown,calendar,ensureRegion} from './sim.js'
import {ensureWorkshops,recipes,rank,shortfall,workshopStep} from './workshops.js'

const copy=t=>JSON.parse(JSON.stringify(t))
const tags=Object.keys(recipes)
const add=(a,b)=>a+b
const totals=t=>t.people.map(p=>p.wallet.coins).reduce(add,0)
const silent={record(){},post(){},connect(){}}
const step=(t,tick,api=silent)=>{
  t.tick=tick;t.time=tick/12
  workshopStep(t,calendar(t).hour,api)
}
function check(w){
  for(const g of tags){
    assert.equal(w.stock[g],w.lots[g].map(l=>l.left).reduce(add,0))
    assert.equal(w.stock[g],w.made[g]-w.used[g]-w.sold[g]-w.lost[g])
    assert.ok(w.stock[g]>=0&&Number.isInteger(w.stock[g])&&w.price[g]>=1)
    assert.ok(w.lots[g].every(l=>l.left>0&&l.left<=l.quantity))
    assert.ok(w.prices[g].length<=24&&w.records[g].length<=4)
  }
  assert.equal(new Set(w.jobs.map(j=>j.personId)).size,w.jobs.length)
  assert.equal(new Set(w.jobs.map(j=>j.good)).size,w.jobs.length)
  assert.ok(w.orders.length<=16&&w.delivery.length<=24&&w.misses.length<=10)
}

test('the guild opens and upgrades without touching public stores, wallets or the town RNG',()=>{
  const t=createTown('mist mill')
  delete t.workshops
  const old=copy(t)
  const w=ensureWorkshops(t)
  assert.equal(ensureWorkshops(t),w)
  assert.ok(w.jobs.length>0&&w.orders.length>0)
  const {workshops,...rest}=t
  assert.deepEqual(copy(rest),old)
  const first=copy(t)
  workshopStep(t,8,silent)
  assert.deepEqual(copy(t),first)
  check(w)
})
test('each load leaves the shared store once and finished bread retains its growers and bakers',()=>{
  const t=createTown('briar')
  const w=t.workshops
  const calls=[]
  const api={...silent,post(t,category,title,extras){calls.push({category,title,extras})}}
  step(t,2,api)
  step(t,3,api)
  step(t,11,api)
  const {food,wood,ore}=t
  step(t,12,api)
  const goods=w.jobs.map(j=>j.good)
  assert.ok(goods.includes('barley')&&goods.includes('bread')&&goods.includes('tools'))
  assert.equal(t.food,food-3)
  assert.equal(t.wood,wood-2)
  assert.equal(t.ore,ore-1)
  assert.ok(calls.some(c=>c.title.startsWith('Barley')&&c.extras.buildingId==='farm'))
  const before=copy(t)
  step(t,12,api)
  assert.deepEqual(copy(t),before)
  t.weather='Storm'
  assert.match(shortfall(t,'flour'),/storm/)
  t.weather='Clear'
  t.food=2
  assert.match(shortfall(t,'barley'),/food/)
  t.wood=2
  assert.match(shortfall(t,'tools'),/timber/)
  const town=createTown('the old oven')
  advance(town,12)
  const batch=town.workshops.records.bread[0]
  assert.deepEqual(batch.path.map(x=>x.good),['barley','flour'])
  assert.ok(batch.path.every(x=>x.id<batch.id&&x.name&&x.personId))
  assert.ok(town.workshops.sold.bread>0)
  check(town.workshops)
})
test('a paid blanket transfers savings, pays its maker, warms a real house and survives reload',()=>{
  const t=createTown('blue warp'),w=t.workshops
  advance(t,6/12)
  const o=w.orders.find(o=>o.good==='cloth')
  assert.ok(o&&w.stock.cloth>0)
  const p=t.people.find(a=>a.id===o.personId)
  const buyerPrice=o.price
  p.wallet.coins=40
  t.households.coins=totals(t)
  o.kind='home'
  w.orders=[o]
  t.harbour.ships=[]
  const before=totals(t)+t.gold
  const wage=w.wages,held=w.stock.cloth
  step(t,14)
  assert.equal(w.delivery[0].price,buyerPrice)
  assert.equal(w.stock.cloth,held-1)
  assert.equal(w.wages,wage+w.delivery[0].wage)
  assert.equal(w.wages-wage>0,true)
  assert.equal(w.warm[p.homeId]>t.time,true)
  assert.equal(totals(t),t.households.coins)
  assert.equal(totals(t)+t.gold,before)
  assert.equal(copy(t).workshops.warm[p.homeId],w.warm[p.homeId])
  check(w)
})
test('empty bins and bad weather halt production and missed deadlines are recorded',()=>{
  const t=createTown('empty pantry'),w=t.workshops
  t.ore=0;t.wood=0;t.food=0;t.harbour.ships=[]
  t.weather='Storm'
  for(let i=1;i<=48;i++)step(t,i)
  assert.ok(w.misses.some(m=>m.good==='bread'))
  assert.ok(w.misses.some(m=>m.good==='tools'))
  assert.equal(w.made.bread,0)
  assert.equal(w.made.tools,0)
  assert.ok(w.price.bread>=recipes.bread.price)
  assert.equal(t.food,0)
  check(w)
})
test('seasons, training, stock expiry, ship orders and commissions stay deterministic for years',()=>{
  const t=createTown('glass garden')
  for(let d=0;d<155;d++){
    advance(t,1)
    check(t.workshops)
    assert.equal(totals(t),t.households.coins)
    if(d%29===0){
      const a=copy(t),b=structuredClone(t)
      ensureRegion(a)
      advance(a,2);advance(b,2)
      assert.deepEqual(a.workshops,b.workshops)
    }
  }
  const w=t.workshops
  assert.ok(w.closed>80&&w.receipts>0&&w.wages>0&&w.overdue>0)
  assert.ok(Object.values(w.lost).some(v=>v>0))
  assert.ok(Object.values(w.artisans).some(a=>Object.values(a.xp).some(v=>rank(v)>=3)))
  assert.ok(Object.keys(w.artisans).length<=t.population)
  assert.ok(w.shipCall)
  assert.ok(w.sold.elixir>0&&w.sold.tools>0&&w.sold.cloth>0&&w.sold.bread>0)
  assert.ok(JSON.stringify(w).length<50000)
})
