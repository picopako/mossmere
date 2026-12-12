import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Scene} from 'three'
import {createTown,advance} from './sim.js'
import {plan} from './valley.js'
import {catalogue} from './species.js'
import {ensureTroupe,troupeStep} from './troupe.js'
import {TroupeWorld} from './troupeWorld.js'

test('opening drama draws on a named local hero and a real dragon, then records the crowd',()=>{
  const t=createTown(),s=ensureTroupe(t),a=s.play
  assert.equal(new Set(s.company.map(p=>p.name)).size,4)
  assert.ok(t.heroes.some(p=>p.members.some(name=>a.text.includes(name))))
  assert.ok(catalogue(t).some(k=>k.species==='dragon'&&k.members.some(m=>m.name===a.beast)))
  assert.equal(t.people.find(p=>p.id===a.patronId).name,a.patronName)
  advance(t,.5)
  assert.equal(s.shows,1)
  assert.equal(a.receipts,0)
  assert.ok(a.audience>0)
  assert.equal(new Set(a.guests).size,a.guests.length)
  assert.equal(s.company.reduce((n,p)=>n+p.applause,0),a.guests.length)
  assert.ok(s.company.every(p=>p.memories[0].patronName===a.patronName))
  advance(t,.25)
  assert.equal(s.present,false)
  assert.ok(s.next>=3&&s.next<=5)
  assert.equal(s.history[0].title,a.title)
})

test('save and restore preserve returning fans, new scripts, earnings and bounded playbills',()=>{
  const t=createTown('lion')
  advance(t,.375)
  const saved=JSON.parse(JSON.stringify(t))
  advance(t,55)
  advance(saved,55)
  assert.deepEqual(t.troupe,saved.troupe)
  const s=t.troupe
  assert.ok(s.earnings>0)
  assert.ok(s.shows>=8)
  assert.equal(s.history.length,12)
  assert.ok(new Set(s.history.map(p=>p.title)).size>=4)
  assert.ok(s.company.every(p=>p.memories.length===7&&p.fans.length<=9&&p.applause>0))
})

test('a paid performance reconciles rivals, transfers coins exactly once and can be rained out',()=>{
  function fixture(weather){
    const t=createTown(),s=t.troupe
    t.time=2.5;t.tick=30;t.weather=weather;s.next=s.play.day=2
    const patron=t.people.find(p=>p.id===s.play.patronId)
    const calls=[]
    const hooks={record(){},connect(a,b,relation){calls.push([a.id,b.id,relation])}}
    for(const q of t.people){
      if(q===patron)continue
      patron.relations.unshift({id:q.id,type:'Rival'})
      q.wallet.coins=10
    }
    const money=()=>t.people.reduce((n,p)=>n+p.wallet.coins,0)
    const before=money()
    troupeStep(t,20,hooks)
    troupeStep(t,20,hooks)
    assert.equal(s.earnings,before-money())
    return {s,calls}
  }
  const {s,calls}=fixture('Clear')
  assert.equal(s.shows,1)
  assert.ok(s.earnings>0)
  assert.equal(calls.length,1)
  assert.equal(calls[0][2],'Friend')
  const cancelled=fixture('Storm')
  assert.equal(cancelled.s.shows,0)
  assert.equal(cancelled.s.earnings,0)
  assert.equal(cancelled.s.play.cancelled,true)
  assert.deepEqual(cancelled.calls,[])
})

test('the 3D procession crosses the bridge, plays by the fountain and leaves no mesh behind',()=>{
  const t=createTown(),scene=new Scene(),map=plan(t.seed),before=JSON.stringify(t.troupe)
  const w=new TroupeWorld(scene,map,t)
  assert.ok(map.onBridge(w.root.position.x,w.root.position.z))
  const start=w.root.position.clone(),hoof=w.legs[0].rotation.z
  w.update(.16,.16,t,0)
  assert.notEqual(w.legs[0].rotation.z,hoof)
  assert.equal(JSON.stringify(t.troupe),before)
  advance(t,.5);w.update(1,.1,t,1)
  assert.ok(w.root.position.distanceTo(start)>6)
  assert.ok(w.root.position.distanceTo({x:map.slots.market[0],y:0,z:map.slots.market[1]})<4)
  const hero=w.hero.position.clone()
  w.update(1.2,.2,t,1)
  assert.ok(hero.distanceTo(w.hero.position)>.01)
  const box=new Box3().setFromObject(w.root)
  assert.ok([...box.min,...box.max].every(Number.isFinite))
  advance(t,.25);w.update(2,.1,t,1)
  assert.equal(w.root.visible,false)
  w.dispose()
  assert.equal(scene.children.length,0)
})

test('market aisles seat real villagers in two rows without rerouting ordinary traffic',async()=>{
  const {Residents}=await import('./motion.js')
  const t=createTown(),map=plan(t.seed),actors=new Residents(new Scene(),map,t)
  advance(t,.5)
  actors.sync(t)
  for(let i=0;i<60;i++)actors.update(i,1,t)
  const audience=t.troupe.play.guests.map(id=>actors.actors.get('person:'+id))
  assert.equal(new Set(audience.map(a=>a.node)).size,8)
  for(const a of audience){
    const seat=a.node
    assert.equal(a.dest,seat)
    assert.equal(seat.edges.length,1)
    assert.notEqual(actors.streets.nearest(seat.x,seat.z),seat)
    const [x,z]=seat.stage
    assert.ok(Math.cos(a.facing-Math.atan2(x-a.obj.position.x,z-a.obj.position.z))>.99)
  }
  // The crowd also restores at the correct seats when reopening a save.
  const restored=new Residents(new Scene(),map,JSON.parse(JSON.stringify(t)))
  for(const guest of audience)assert.equal(restored.actors.get(guest.key).node.name,guest.node.name)
  advance(t,.1);actors.sync(t)
  assert.ok(audience.every(a=>!a.dest?.stage))
  actors.dispose()
  restored.dispose()
})
