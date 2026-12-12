import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,bless,createTown} from './sim.js'
import {memoryCode,replay} from './memories.js'
import {scenes,specialViews} from './vistas.js'
import {lessonCast} from './lessonTheatre.js'
import {highlights} from './highlights.js'

const categories=['Wilds','Magic','Townsfolk','Adventures','Seasons']
const art=['whalesong','smallshadow','ivorybell','miststair','cloudwake','breach','derrick','tealroof','beacon','hours','loom','tradehall','petals','spine','crossing','soundings','tidevault','dawn','flight','theatre','aurora','garden','winter','bridge','inn','clock','ruins','harbour','festival','monster','wizard','summer','war','greenweaving','starlore','tidecalling','hearthsong']
function check(t,rows){
 assert.equal(new Set(rows.map(e=>e.id)).size,rows.length)
 assert.equal(new Set(rows.map(e=>e.title)).size,rows.length)
 assert.equal(new Set(rows.map(e=>e.text)).size,rows.length)
 let previous=t.time
 for(const e of rows){
  assert.ok(e.title.length<=54&&e.text.length<=156)
  assert.ok(categories.includes(e.category)&&art.includes(e.art))
  assert.equal([e.focus,e.view,e.room].filter(Boolean).length,1)
  assert.ok(e.time<=previous&&e.time>=0&&memoryCode(t,e.time))
  previous=e.time
  if(e.view)assert.ok([...scenes,...specialViews].some(v=>v.id===e.view))
 }
}
test('A fresh valley has true opening scenes, without future performances or pre-dawn entries',()=>{
 const t=createTown('1234')
 const rows=highlights(t)
 assert.ok(rows.length>=4)
 check(t,rows)
 assert.ok(rows.every(e=>e.time===0&&e.art!=='theatre'))
 assert.ok(rows.some(e=>e.title===t.events[0].title))
 assert.ok(rows.some(e=>e.title===t.aerie.history[0].title))
 assert.deepEqual(highlights(t,0),[])
 assert.deepEqual(highlights(t,-1),[])
})
test('Memorable days are diverse, deterministic, read-only and bounded after saving',()=>{
 const t=createTown('1234')
 advance(t,42)
 const original=JSON.stringify(t)
 const rows=highlights(t)
 assert.equal(rows.length,24)
 check(t,rows)
 assert.deepEqual(new Set(rows.map(e=>e.category)),new Set(categories))
 assert.ok(new Set(rows.map(e=>e.art)).size>=10)
 assert.ok(rows.some(e=>e.room))
 assert.ok(rows.some(e=>e.title==='Wedding bells'))
 assert.deepEqual(highlights(JSON.parse(original)),rows)
 assert.equal(JSON.stringify(t),original)
 const short=highlights(t,6)
 assert.equal(short.length,6)
 assert.ok(short.every(e=>rows.some(r=>e.id===r.id)))
})
test('The indicated scene exists at the actual replay tick, including the stage and the wild visitor',()=>{
 const t=createTown('1234')
 advance(t,3)
 const rows=highlights(t)
 assert.ok(rows.some(e=>e.art==='theatre'))
 assert.ok(rows.some(e=>e.focus==='monster'))
 for(const e of rows){
  const q=replay(t.seed,t.name,memoryCode(t,e.time))
  assert.ok(q)
  if(e.art==='theatre')assert.ok(q.troupe.performing&&q.troupe.play.title===e.title)
  if(e.room)assert.ok(q.indoors.present[e.room]?.length)
  if(e.id.startsWith('feast-'))assert.ok(q.festivals.active?.resolved)
  if(!e.focus)continue
  const [kind,id]=e.focus.split(':')
  if(kind==='monster')assert.ok(q.monster&&e.title.includes(q.monster.name))
  else if(kind==='aerie')assert.ok(q.aerie.drakes.some(d=>d.id===id&&d.age>=0))
  else if(kind==='herd')assert.ok(q.wilds.families.some(f=>f.id===id))
  else if(kind==='building')assert.ok(q.buildings.some(b=>b.id===id))
  else if(kind==='isle')assert.ok(q.soundings.sites[id])
  else if(kind==='chamber')assert.ok(q.depths.chambers.some(c=>c.id===id))
  else assert.equal(kind,'environment')
 }
})
test('Old versions retain their actual journals and links, with no unsupported or future moments',()=>{
 for(const version of ['v2','v3']){
  const t=replay('quince','Quince',version+'~6')
  const rows=highlights(t)
  check(t,rows)
  assert.ok(rows.some(e=>e.time<6&&memoryCode(t,e.time).startsWith(version)))
  assert.ok(rows.every(e=>e.time>=6||!['theatre','garden','flight'].includes(e.art)))
 }
 const t=createTown('input')
 bless(t,'ward')
 assert.ok(highlights(t).some(e=>e.title.startsWith('A ward over')))
 const old={time:4,events:t.events}
 assert.deepEqual(highlights(old),[])
 const past={...t,time:1300,chronicle:{...t.chronicle,seasons:[]},events:[{...t.events[0],id:989,time:1210}]}
 assert.ok(highlights(past).every(e=>e.time<=1200))
})

test('A first spell recalls the exact teacher and pupil in the right school',()=>{
 for(const [day,school] of [[6.25,'Tidecalling'],[10.25,'Hearthsong'],[27.25,'Greenweaving'],[44.25,'Starlore']]){
  const t=createTown('1234')
  advance(t,day+.25)
  const rows=highlights(t)
  check(t,rows)
  const entry=rows.find(e=>e.view==='lesson'&&e.time===day)
  assert.equal(entry?.art,school.toLowerCase())
  const cast=lessonCast(replay(t.seed,t.name,memoryCode(t,entry.time)))
  assert.equal(cast.school,school)
  assert.equal(entry.id,'event-'+cast.row.id)
  assert.equal(cast.pupil.lore.teacherId,cast.teacher.id)
 }
})


test('The gallery can return to a guild at work, an island and a delivered treasure in a custom seed',()=>{
 const t=createTown('Cold Harbor')
 advance(t,57.5)
 const saved=JSON.stringify(t),rows=highlights(t,90)
 check(t,rows)
 for(const prefix of ['guild-','island-','delivery-']){
  const e=rows.find(row=>row.id.startsWith(prefix))
  assert.ok(e,prefix)
  const replayed=replay(t.seed,t.name,memoryCode(t,e.time))
  if(e.room)assert(replayed.guilds[e.room.slice(6)].open)
  else{
   const [kind,id]=e.focus.split(':')
   const site=replayed.soundings.sites[id]
   assert(site)
   if(kind==='treasure')assert.equal(site.treasure.deliveredAt,e.time)
   else assert.ok(replayed.soundings.history.some(row=>row.title.startsWith(e.title.replace(/…$/,''))&&row.time===e.time))
  }
 }
 assert.equal(JSON.stringify(t),saved)
})
