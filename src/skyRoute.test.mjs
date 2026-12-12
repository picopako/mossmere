import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance} from './sim.js'
import {skyStatus} from './skyLife.js'
import {flightPlan,positions} from './skyRoute.js'
import {caption} from './timeLapse.js'

test('The sky ferry starts at the mooring, meets each migrating family and returns to the port',()=>{
 for(const seed of ['1234','Blue gorse','Moon','53','Orison','South wind','Crown']){
   const town=createTown(seed),plan=flightPlan(seed)
   for(const day of [0,1,2,3]){
     for(let i=0;i<=64;i++){
       const time=day+(1+5*i/64)/12
       advance(town,time-town.time)
       const state=skyStatus(town),{ferry,port,whale,f}=positions(plan,state,town.time,0)
       assert(ferry.toArray().every(Number.isFinite))
       assert.ok(ferry.y>9.7)
       if(i===0||i===64){assert.equal(f,0);assert(ferry.distanceTo(port)<4)}
       if(i===32){assert.equal(f,1);assert(ferry.distanceTo(whale)<3.5)}
       assert.ok(caption(town,'sky').every(x=>x&&!x.includes('undefined')))
     }
   }
   advance(town,1)
   assert(!skyStatus(town).active)
   assert.ok(caption(town,'sanctum')[1].includes('song'))
   assert.equal(caption(town,'roof')[0],town.buildings.find(b=>b.id==='cottages').name)
 }
})
