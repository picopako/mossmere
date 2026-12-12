import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance,bless} from './sim.js'
import {replay,memoryCode} from './memories.js'
import {seaPlan,ensureSoundings,ferryPath,ferryPosition,stepSoundings,patron,pilgrimage} from './soundings.js'

test('Sea routes, landings and map targets fit 500 distinct archipelagos',()=>{
 const counts=new Set(),marks=new Set()
 for(let seed=0;seed<500;seed++){
   const {sites}=seaPlan(seed)
   counts.add(sites.length)
   marks.add(sites.map(q=>q.x.toFixed(2)+','+q.z.toFixed(2)).join('/'))
   assert.equal(new Set(sites.map(s=>s.id)).size,sites.length)
   for(const q of sites){
     for(const other of sites)if(q!==other){
       assert(Math.hypot(q.x-other.x,q.z-other.z)>q.r+other.r+1.2)
       // 30px interactive stops on the narrowest panel chart.
       assert(Math.hypot((q.x-other.x)*1.855*2.18,(q.z-other.z)*3.18*1.66)>30)
     }
     const voyage={id:q.id,start:0,land:1,sail:2,end:3}
     const t={seed,soundings:{voyage}}
     const path=ferryPath(q)
     assert(path.length>2)
     for(let n=0;n<=48;n++){
       t.time=n/576
       const p=ferryPosition(t)
       assert(Number.isFinite(p.x+p.z+p.angle))
       for(const island of sites)assert(Math.hypot(p.x-island.x,p.z-island.z)>island.r+1.85)
       t.time=.25-n/576
       const back=ferryPosition(t)
       assert(Math.hypot(back.x-p.x,back.z-p.z)<1e-8)
     }
     const {x,z}=path.at(-1)
     assert(Math.abs(Math.hypot(x-q.x,z-q.z)-q.r*1.12-1.55)<1e-7)
     t.time=1.5/12
     assert.equal(ferryPosition(t).at,q.id)
   }
 }
 assert.deepEqual([...counts].sort(),[5,6])
 assert.equal(marks.size,500)
})

test('Crew, cargo in transit, guild patrons and restorations survive resume, backfill and replay',()=>{
 const t=createTown('1234')
 assert.equal(ferryPosition(t).at,'quay')
 advance(t,1.5)
 assert.equal(t.soundings.voyage.id,'choir')
 assert.equal(ferryPosition(t).docked,false)
 assert(bless(t,'ward'))
 const copy=JSON.parse(JSON.stringify(t))
 const target=144.125
 for(const time of [2.125,14.125,15.125,32,68,127,target]){
   advance(t,time-t.time)
   const d=t.soundings
   const ledger=Object.values(d.sites)
   for(const record of ledger){
     assert.equal(record.stage,record.dates.length)
     assert(record.dates.every((at,i,list)=>at<=t.time&&(!i||list[i-1]<at)))
     if(record.stage>=2)assert.equal(record.dates[1],record.treasure.time)
     if(record.treasure?.deliveredAt)assert(record.treasure.deliveredAt>record.treasure.time)
     assert(record.log.length<=4)
   }
   assert.equal(d.sailings,d.returned+Number(!!d.voyage))
   assert.equal(d.restored,ledger.filter(q=>q.stage>=3).length)
   assert.equal(d.awakened,ledger.filter(q=>q.stage===4).length)
   assert.equal(d.finds,ledger.reduce((n,q)=>n+q.cargo.length+Number(!!q.treasure),0))
   const before=JSON.stringify(t)
   delete t.soundings
   ensureSoundings(t)
   assert.deepEqual(t,JSON.parse(before))
 }
 advance(copy,target-copy.time)
 assert.deepEqual(copy.soundings,t.soundings)
 assert.deepEqual(replay(t.seed,t.name,memoryCode(t)).soundings,t.soundings)
 assert.equal(t.soundings.awakened,6)
 for(const site of Object.values(t.soundings.sites)){
   assert(site.treasure.deliveredAt<t.time)
   assert(t.depths.heroes.some(h=>h.id===site.patron))
 }
 assert(t.soundings.history.length<=24)
 assert.equal(t.soundings.crew.length,5)
 assert(t.soundings.rescues>0)
 for(const c of t.soundings.crew)for(const [id,n] of Object.entries(c.bonds))assert.equal(t.soundings.crew[id].bonds[c.id],n)
})
test('The sea keeps its own clock, requires relic charts and does not alter town balances or serials',()=>{
 const t={seed:'A tide',time:0,tick:0,rng:1,serial:7,gold:10,depths:{heroes:[{id:11,name:'Aster'}],relics:[]}}
 t.tick=120;t.time=10;stepSoundings(t)
 assert.equal(t.soundings.sailings,0)
 t.depths.relics.push({chamberId:patron('bell'),heroId:11,recoveredAt:10.125})
 t.time=260;t.tick=3120;stepSoundings(t)
 assert.equal(t.soundings.sites.bell.stage,4)
 assert.equal(t.soundings.awakened,1)
 assert.equal(t.soundings.sites.palace.stage,3)
 t.depths.relics.push({chamberId:patron('palace'),heroId:11,recoveredAt:262})
 t.time=339;t.tick=4068;stepSoundings(t)
 assert.equal(t.soundings.sites.palace.stage,4)
 assert.equal(t.soundings.awakened,2)
 assert.equal(t.rng,1)
 assert.equal(t.serial,7)
 assert.equal(t.gold,10)
})

test('After the last awakening, a new shore hosts a seven-day vigil each season',()=>{
 const t=createTown('1234')
 advance(t,96)
 assert.equal(pilgrimage(t),null)
 let first=null
 for(const [time,host] of [[104,'bloom'],[113,'bell'],[123,'whale'],[135,'choir'],[144.125,'bell']]){
   advance(t,time-t.time)
   const p=pilgrimage(t)
   assert.equal(p.id,host)
   assert.equal(p.intensity,1)
   assert.equal(p.end-p.start,7)
   assert.equal(t.soundings.awakened,6)
   if(first)assert(p.start>=first.end)
   first=p
 }
 assert.equal(t.soundings.processions,5)
 for(const c of t.soundings.crew){
   assert(c.honoured.time>=t.soundings.sites[c.specialty].dates[3])
   assert.notEqual(c.id,c.honoured.other)
   assert(c.journal.length>0&&c.journal.length<=4)
 }
 const old=JSON.stringify(t.soundings)
 delete t.soundings
 assert.equal(JSON.stringify(ensureSoundings(t)),old)
})
