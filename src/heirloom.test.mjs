import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance,bless} from './sim.js'
import {memoryCode,replay} from './memories.js'
import {ensureOrchard,orchardStep,restoreOrchard} from './heirloom.js'

const at=(t,time)=>advance(t,time-t.time)
const apple=t=>t.orchard.trees.find(b=>b.id==='apple-902')
test('Ada and Alma plant outside their real home, then share fruit with a returning neighbour',()=>{
 const t=createTown('1234')
 at(t,98)
 assert.equal(apple(t),undefined)
 at(t,98+2/12)
 const b=apple(t)
 assert.deepEqual(b.ids,[16,15])
 assert.deepEqual(b.names,['Ada Reed','Alma Flint'])
 assert.equal(b.homeId,'home1')
 assert.equal(b.name,'Saffron Pippin')
 assert.equal(b.stage,'sapling')
 assert.ok(t.orchard.trees.some(b=>b.species==='pear'&&b.storyId))
 at(t,105);assert.equal(b.stage,'blossom')
 at(t,115);assert.equal(b.stage,'green')
 const fruit=b.fruit
 at(t,123);assert.ok(b.damage>0&&b.fruit<fruit&&b.fruit>0)
 assert.equal(b.stage,'fruit')
 at(t,129);assert.equal(b.stage,'bare')
 const receiver=b.recipientId,picked=b.picked,gifts=b.gifts
 assert.ok(receiver&&picked>gifts&&gifts>0)
 at(t,177)
 assert.equal(b.recipientId,receiver)
 assert.ok(b.gifts>gifts&&b.picked>picked)
 const houses=Object.values(t.orchard.households)
 const sum=k=>houses.reduce((total,h)=>total+h[k],0)
 assert.equal(sum('given'),sum('received'))
 assert.equal(sum('received'),t.orchard.gifts)
 assert.equal(sum('kept')+sum('given'),t.orchard.picked)
 assert.ok(t.orchard.trees.length<=48&&t.orchard.history.length<=48)
 assert.ok(t.orchard.trees.every(b=>b.history.length<=12&&b.slot<3))
})
function household(){
 const a={id:1,name:'Ada Reed',homeId:'home1',age:42,relations:[{id:3,type:'Child'}]}
 const b={id:2,name:'Alma Flint',homeId:'home1',age:47,relations:[]}
 const child={id:3,name:'Reed Flint',homeId:'home2',age:19,relations:[]}
 return {seed:'roots',tick:2,time:2/12,people:[a,b,child],events:[{id:902,time:2/12,title:'A love that lasts',text:'Ada and Alma planted an apple tree outside their cottage.',personId:1,otherId:2}],rng:10}
}
test('Care passes through the household to remembered children after both founders leave',()=>{
 const t=household(),before=JSON.stringify(t)
 orchardStep(t,12);orchardStep(t,12)
 assert.equal(t.orchard.trees.length,1)
 const {orchard,...rest}=t
 assert.equal(JSON.stringify(rest),before)
 const b=orchard.trees[0]
 assert.equal(b.keeperId,2)
 for(const tick of [11,23,35]){
  t.tick=tick;t.time=tick/12;orchardStep(t,6)
  if(tick===11)t.people.splice(1,1)
  if(tick===23){assert.equal(b.keeperId,1);t.people.shift()}
 }
 assert.equal(b.keeperId,3)
 assert.equal(b.inheritances,2)
 assert.equal(orchard.inheritances,2)
 assert.deepEqual(b.names,['Ada Reed','Alma Flint'])
})
test('Unrelated vows produce no phantom tree. Severe damage can lose a planting only once',()=>{
 const t=household()
 t.events[0].text='Ada and Alma renewed their vows by the water.'
 orchardStep(t,12)
 assert.deepEqual(t.orchard.trees,[])
 const q=household();orchardStep(q,12)
 const b=apple(q)
 b.health=2
 q.tick=11;q.time=11/12;q.weather='Storm';q.ecology={pollution:98,flooded:true};q.climate={moisture:3}
 orchardStep(q,6)
 assert.equal(b.stage,'lost')
 q.tick+=12;orchardStep(q,6)
 assert.equal(q.orchard.lost,1)
 assert.equal(b.fruit,0)
})
test('Loading an older v4 save replays once and transplants just the orchard, including earlier blessings',()=>{
 const t=createTown('salt')
 at(t,2);bless(t,'ward');at(t,23.149)
 const before=JSON.stringify(t),expected=t.orchard
 delete t.orchard
 let calls=0
 const rebuild=(...args)=>{calls++;return replay(...args)}
 assert.deepEqual(restoreOrchard(t,rebuild,memoryCode),expected)
 assert.deepEqual(restoreOrchard(t,rebuild,memoryCode),expected)
 assert.equal(calls,1)
 assert.deepEqual(JSON.parse(JSON.stringify(t)),JSON.parse(before))
 delete t.orchard;t.rng++
 assert.equal(restoreOrchard(t,rebuild,memoryCode),null)
 assert.equal(t.orchard,undefined)
 t.time=1201
 assert.equal(restoreOrchard(t,rebuild,memoryCode),null)
 assert.equal(calls,2)
 assert.equal(ensureOrchard(t).trees.length,0)
})
