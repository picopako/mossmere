import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {advance,createTown,ensureRegion} from './sim.js'
import {calendarStep,ensureCalendar,festivalDate} from './calendarLife.js'
import {Pageantry} from './pageantry.js'
import {plan} from './valley.js'

test('The opening fair draws actual inhabitants without assigning them two destinations',()=>{
 const t=createTown('1234')
 const f=t.festivals
 assert.equal(f.active.name,'The first garlands')
 assert.deepEqual(festivalDate(48),{season:'Spring',day:1,year:2})
 assert.equal(f.active.guests.length,t.people.filter(p=>p.gatherStop).length)
 assert.ok(f.active.guests.length>0)
 for(const p of t.people)if(p.gatherStop)assert.ok(!p.insideId&&!p.lifeStop&&!p.chamberId)
 assert.ok(f.upcoming.some(e=>e.name==='The blossom fair'))
 for(let i=1;i<=6;i++){
  advance(t,1/12)
  for(const j of t.workshops.jobs)assert.ok(!f.active.guests.includes(j.personId))
 }
 assert.ok(f.active.resolved)
 assert.ok(f.active.witnesses.length)
 const e=t.events.find(e=>e.festivalId===1)
 assert.equal(e.title,f.active.name)
 assert.equal(f.total,1)
 advance(t,1/6)
 assert.equal(f.past[0].status,'Remembered')
 assert.ok(t.people.every(p=>!p.gatherStop))
})

test('A wedding, a birth and a truce each reserve a different day and survive a reload',()=>{
 const t=createTown('test-bells')
 const ids=t.people.filter(p=>p.age>18).slice(0,2).map(p=>p.id)
 for(const title of ['Wedding bells','A new arrival','Peace returns']){
  t.events.unshift({id:++t.serial,title,time:t.time,personId:ids[0],otherId:ids[1],neighborId:title==='Peace returns'?'east':'',type:'society',text:'The neighbours heard the news.'})
 }
 advance(t,.25)
 const scheduled=t.festivals.special
 assert.deepEqual(scheduled.map(s=>s.kind),['wedding','birth','peace'])
 assert.equal(new Set(scheduled.map(s=>s.day)).size,3)
 const clone=JSON.parse(JSON.stringify(t))
 ensureRegion(clone)
 advance(t,6)
 advance(clone,6)
 assert.deepEqual(clone.festivals,t.festivals)
 for(const kind of ['wedding','birth','peace'])assert.ok(t.festivals.past.some(a=>a.kind===kind))
})

test('Seasonal feasts charge their cost once, and the calendar keeps a bounded history',()=>{
 const t=createTown('town bells')
 let feasts=0,subdued=0,visitors=0,moments=0
 for(let i=0;i<100;i++){
  advance(t,.5)
  const f=t.festivals,a=f.active
  if(a){
   moments++
   assert.ok(a.attendance>=0&&a.resolved)
   assert.ok(a.guests.every(id=>t.people.some(p=>p.id===id)))
   if(a.day%12===7){
    feasts++
    const e=t.events.filter(e=>e.festivalId===a.id&&e.title===a.name)
    assert.equal(e.length,1)
    assert.equal(a.cost,a.funded?25:0)
    assert.equal(a.servings,a.funded?14:0)
    assert.equal(t.transactions.filter(row=>row.title===a.name&&row.time===e[0].time).length,Number(a.funded))
   }
   if(a.quiet){
    subdued++
    assert.equal(a.show,false)
    assert.ok(a.guests.length<=4)
   }
   visitors+=Number(!!a.gift)
  }
  assert.ok(f.past.length<=16)
  assert.equal(f.upcoming.length,8)
  assert.ok(f.upcoming.every((e,i)=>e.day>f.today&&(!i||e.day>f.upcoming[i-1].day)))
  advance(t,.5)
 }
 assert.ok(feasts>=8&&moments>=32&&subdued>0&&visitors>0)
 assert.equal(t.festivals.total,moments)
})

test('A friendly creature can soften fear at the fair, and a storm shelters its guests',()=>{
 const t=createTown('moonlark'),a=t.festivals.active
 const [keeper,witness]=a.guests.map(id=>t.people.find(p=>p.id===id))
 a.invited=[keeper.id,witness.id,...a.invited.filter(id=>id!==keeper.id&&id!==witness.id)]
 const beast=t.monster={name:'Albion',kind:'wolf-0',temperament:'sociable',guardian:keeper.id}
 for(const p of t.people)delete p.lore.bonds[beast.kind]
 keeper.lore.bonds[beast.kind]={score:70}
 witness.lore.bonds[beast.kind]={score:-31}
 t.weather='Storm'
 const before=t.gold
 calendarStep(t,18,{record:()=>{},connect:()=>{},post:()=>{}})
 assert.equal(a.quiet,true)
 assert.equal(a.show,false)
 assert.equal(witness.lore.bonds[beast.kind].score,-19)
 assert.equal(t.gold,before)
 const save=JSON.stringify(t)
 ensureCalendar(t)
 assert.equal(JSON.stringify(t),save)
})

test('The guild awards a ribbon to a real maker for their best recent delivery',()=>{
 const t=createTown('1234')
 advance(t,7.5)
 const a=t.festivals.active
 const best=t.workshops.delivery.filter(d=>d.time>7+5/12-2&&d.time<=7+5/12).sort((x,y)=>y.quality-x.quality)[0]
 assert.equal(a.prize?.lot,best.lot)
 assert.equal(a.prize.makerId,best.makerId)
 assert.ok(a.notes.some(n=>n.includes(best.title)&&n.includes(best.customer)))
})

test('Pageantry rebuilds and releases geometry between celebrations, with finite light coordinates',()=>{
 const t=createTown('Lanterns'),scene=new T.Scene(),dress=new Pageantry(scene,plan(t.seed),t)
 for(const season of ['Spring','Summer','Autumn','Winter']){
  t.festivals.active.season=season
  t.festivals.active.splendour=4
  t.festivals.active.show=true
  t.festivals.active.id++
  t.time=.54
  dress.update(3.2,.1,t,.9,season)
  assert.ok(dress.root.children.length>3&&dress.root.children.length<=8)
  for(const obj of dress.root.children){
   for(const a of Object.values(obj.geometry.attributes))assert.ok(a.array.every(Number.isFinite))
   if(obj.isInstancedMesh)assert.ok(obj.instanceMatrix.array.every(Number.isFinite))
  }
 }
 t.festivals.active=null
 dress.update(4.4,.1,t,.95,'Summer')
 assert.equal(dress.root.children.length,0)
 dress.dispose()
 assert.equal(scene.children.length,0)
})
