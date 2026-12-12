import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Scene} from 'three'
import {plan} from './valley.js'
import {advance,createTown} from './sim.js'
import {districtGrowth,districtPlan,Quarters,reservedDistrict} from './quarters.js'

function districtSet(seed){
  return new Quarters({map:plan(seed),scene:new Scene()})
}
function triangles(root){
  return root.children.reduce((n,c)=>n+c.geometry.index.count/3,0)
}

test('settlements respect future cottage pads, caravan routes, the river and each other',()=>{
  for(let i=0;i<48;i++){
    const map=plan('survey-'+i)
    const planA=districtPlan(map)
    assert.equal(districtPlan(map),planA)
    assert.equal(planA.length,3)
    for(const q of planA){
      assert.ok(q.lots.length>=4)
      assert.ok(q.lots.some(l=>l.landmark))
      for(const street of q.streets){
        assert.ok(map.routes[q.road].includes(street.entrance))
        for(const lot of street.lots){
          const {x,z,radius}=lot
          assert.ok(reservedDistrict(map,x,z))
          assert.ok(map.track(x,z)>radius+.8)
          assert.ok(map.distance(x,z)>radius+.39)
          for(const [u,v] of Object.values(map.slots))assert.ok(Math.hypot(x-u,z-v)>radius+2.12)
          for(const l of q.lots)if(l!==lot)assert.ok(Math.hypot(x-l.x,z-l.z)>radius+l.radius+.14)
        }
      }
    }
  }
})

test('the first works break ground in week one and land continues to fill after the housing cap',()=>{
  const seed='1234',t=createTown(seed,'Mossmere'),quarters=districtSet(seed)
  const root=quarters.entries.get('ridge'),first=quarters.plans[0].lots[0]
  quarters.sync(t)
  assert.ok([...quarters.entries.values()].every(o=>!o.visible))
  assert.equal(quarters.cleared(first.x,first.z),false)
  advance(t,4)
  assert.equal(quarters.sync(t),true)
  assert.equal(quarters.cleared(first.x,first.z),true)
  assert.equal(quarters.cleared(first.x,first.z-1.75),false)
  assert.equal(quarters.cleared(first.x,first.z-1.75,.7),true)
  assert.equal(root.userData.district.works,1)
  const foundation=triangles(root)
  let disposed=false
  root.children[0].geometry.addEventListener('dispose',()=>{disposed=true})
  advance(t,4)
  quarters.sync(t)
  assert.ok(disposed)
  assert.ok(triangles(root)>foundation)
  assert.ok(root.visible)
  assert.equal(quarters.entries.get('ridge'),root)
  assert.equal(quarters.sync(t),false)
  advance(t,88)
  const save=JSON.stringify(t)
  quarters.sync(t)
  assert.equal(JSON.stringify(t),save)
  const groups=[...quarters.entries.values()]
  const count=()=>groups.reduce((n,o)=>n+o.userData.district.structures,0)
  const buildings=count()
  assert.ok(buildings>=12)
  assert.ok(new Box3().setFromObject(root).max.y>9.25)
  assert.equal(t.capacity,76)
  advance(t,84)
  quarters.sync(t)
  assert.equal(t.capacity,76)
  assert.ok(count()>buildings)
  for(const o of groups){
    const d=o.userData.district
    assert.ok(d.structures>3)
    assert.ok(d.progress<1)
    assert.equal(o.userData.key,'quarter:'+d.id)
    assert.ok(o.children.length<=4)
  }
  const restored=districtSet(seed)
  restored.sync(JSON.parse(JSON.stringify(t)))
  for(const o of groups){
    const other=restored.entries.get(o.userData.id)
    assert.deepEqual(other.userData,o.userData)
    assert.deepEqual(other.children[0].geometry.attributes.position.array,o.children[0].geometry.attributes.position.array)
  }
})

test('guilds respond to trade and construction without changing the layout',()=>{
  const map=plan('Bramble'),q=districtPlan(map)
  const quiet={time:37,capacity:40}
  const thriving={time:37,capacity:64,workshops:{made:{cloth:34},receipts:159},harbour:{deliveries:14,visits:13},region:{deliveries:67}}
  for(const district of q){
    const a=districtGrowth(district,quiet),b=districtGrowth(district,thriving)
    assert.ok(a.stages.some((stage,i)=>stage<b.stages[i]))
  }
  assert.deepEqual(districtPlan(plan('Bramble')).map(d=>d.lots),q.map(d=>d.lots))
  assert.notDeepEqual(districtPlan(plan('Heather')).map(d=>d.lots),q.map(d=>d.lots))
})

test('each chartered guild animates separately and relights without rebuilding',()=>{
  const quarters=districtSet('1234'),town={time:900}
  quarters.sync(town)
  quarters.update(0,town,0)
  const motion=new Map()
  for(const [id,root] of quarters.entries){
    assert.equal(root.userData.district.progress,1)
    assert.ok(root.children.length>=3)
    const bounds=new Box3().setFromObject(root)
    assert.ok(isFinite(bounds.max.y)&&isFinite(bounds.min.x))
    assert.ok(root.children.every(c=>c.geometry.attributes.normal.array.every(Number.isFinite)))
    motion.set(id,root.children.map(c=>c.matrix.clone()))
  }
  quarters.update(1,town,1)
  assert.equal(quarters.sync(town),false)
  for(const [id,root] of quarters.entries){
    root.updateMatrixWorld(true)
    assert.ok(root.children.some((c,i)=>!motion.get(id)[i].equals(c.matrix)))
    assert.ok(root.children.some(c=>c.material.emissiveIntensity>1))
  }
  quarters.sync({time:0})
  assert.ok([...quarters.entries.values()].every(o=>!o.visible&&!o.children.length))
})
