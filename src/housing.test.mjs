import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance} from './sim.js'
import {lodging,rehouse} from './housing.js'

test('A newcomer favours a friend when there is space, but avoids a crowded house',()=>{
  const t=createTown('1234','Mossmere')
  const friend=t.people.find(p=>p.homeId==='home1')
  const spare=t.people.filter(p=>p.homeId==='home1').slice(-2)
  for(const p of spare)p.homeId='home0'
  assert.equal(lodging(t,friend).id,'home1')
  assert.notEqual(lodging(t,t.people.find(p=>p.homeId==='home0')).id,'home0')
})
test('A crowded household moves partners and dependent children together',()=>{
  const t=createTown('1234','Mossmere')
  const a=t.people[35],b=t.people[36],c=t.people[37]
  a.relations=[{id:b.id,type:'Spouse'},{id:c.id,type:'Child'}]
  b.relations=[{id:a.id,type:'Spouse'}]
  c.relations=[{id:a.id,type:'Parent'}]
  c.age=4
  for(const p of t.people)p.homeId='home0'
  let move
  rehouse(t,(_,kind,title,text,id)=>{move={kind,id}})
  assert.equal(move.kind,'society')
  assert.notEqual(move.id,'home0')
  assert.ok([a,b,c].every(p=>p.homeId===move.id))
})
test('The founding row no longer absorbs all incoming settlers over twenty years',()=>{
  const t=createTown('1234','Mossmere')
  let peak=0
  const destinations=new Set()
  for(let i=0;i<960;i++){
    advance(t,1)
    const occupancy={}
    for(const p of t.people){
      occupancy[p.homeId]=(occupancy[p.homeId]||0)+1
      if(p.origin)destinations.add(p.homeId)
    }
    peak=Math.max(peak,...Object.values(occupancy))
    assert.equal(Object.values(occupancy).reduce((a,b)=>a+b,0),t.population)
  }
  assert.ok(peak<=11,'Peak household size was '+peak)
  assert.ok(destinations.size>=6)
  console.log('Twenty years, maximum household size',peak,'settler destinations',destinations.size)
})
