import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance,bless} from './sim.js'
import {townSagas} from './sagas.js'
import {memoryCode,replay} from './memories.js'
import {categories,portraits,unique,momentURL,fromURL} from './momentIndex.js'

function inspect(t,rows){
 const cameras=new Set(),text=new Set(),ids=new Set()
 for(const s of rows){
  assert.ok(s.title&&s.text&&s.id&&!ids.has(s.id))
  ids.add(s.id)
  assert.ok(categories.includes(s.category)&&portraits.has(s.art))
  assert.ok(s.chapters.length>=2&&s.chapters.length<=6)
  let last=-1
  for(const m of s.chapters){
   assert.ok(m.id&&m.text&&m.title&&m.time>last&&m.time<=t.time)
   last=m.time
   assert.equal(m.code,memoryCode(t,m.time))
   assert.equal(m.seed,t.seed)
   assert.equal(m.town,t.name)
   assert.ok(m.code&&m.pace>0&&m.seconds>0&&portraits.has(m.art)&&categories.includes(m.category))
   assert.equal([m.room,m.view,m.focus].filter(Boolean).length,1)
   assert.ok(!cameras.has(unique(m))&&!text.has(m.text))
   assert.equal(unique(fromURL(momentURL(m,'https://example.test/'))),unique(m))
   text.add(m.text);cameras.add(unique(m))
  }
 }
}
test('Stories grow out of dated memories, with no invented prologue or premature ending',()=>{
 const t=createTown('1234')
 assert.deepEqual(townSagas(t),[])
 advance(t,.25)
 const beginning=townSagas(t).find(s=>s.title.includes('Silver Foxes'))
 assert.equal(beginning.chapters.length,2)
 advance(t,1)
 const complete=townSagas(t).find(s=>s.id===beginning.id)
 assert.ok(complete.chapters.length>beginning.chapters.length)
 assert.deepEqual(complete.chapters.slice(0,2),beginning.chapters)
 assert.match(complete.chapters.at(-1).text,/Dewglass Chalice/)
 assert.equal(townSagas(t,0).length,0)
})
test('A season of stories links a hatchling, a returning golem, a duet, a rescue and a wedding to their own sources',()=>{
 const t=createTown('1234')
 advance(t,41)
 const original=JSON.stringify(t),rows=townSagas(t)
 assert.equal(rows.length,8)
 inspect(t,rows)
 assert.deepEqual(rows, townSagas(JSON.parse(original)))
 assert.equal(JSON.stringify(t),original)
 assert.deepEqual(townSagas(t,3),rows.slice(0,3))
 const chapters=part=>rows.find(s=>s.title.includes(part)).chapters
 const bird=chapters('Zarea')
 assert.equal(bird[0].time,3)
 assert.equal(bird.at(-1).time,38)
 assert.ok(bird.every(m=>t.aerie.history.some(a=>a.time===m.time&&a.drakeName==='Zarea'&&m.text===a.text)))
 assert.equal(bird.at(-1).view,'aerie')
 const golem=chapters('Saffith')
 assert.ok(golem.some(m=>m.text.includes('raid')))
 assert.ok(golem.some(m=>m.time===36.5&&m.focus==='monster'))
 assert.match(golem.at(-1).text,/Tidecalling/)
 const duet=chapters('Milo & Ren')
 assert.match(duet[0].text,/Willow House/)
 assert.match(duet.at(-1).text,/rivals made peace/)
 const rescue=chapters('Seven Bells')
 assert.ok(rescue.some(e=>e.title==='A rescue underground'))
 assert.ok(rescue.some(e=>e.title==='Light for the wounded'&&e.text.includes('Eira')))
 const family=chapters('Ada & Alma')
 assert.ok(family.some(e=>e.title==='Wedding bells'))
 assert.match(family.at(-1).title,/Wedding dance/)
})
test('An old archive and a blessed town both keep replay-compatible links without consuming choices',()=>{
 assert.deepEqual(townSagas({time:10}),[])
 const old=replay('1234','Mossmere','v2~5')
 inspect(old,townSagas(old))
 const t=createTown('Rue and hollows','Rue')
 advance(t,1)
 assert.ok(bless(t,'harvest'))
 advance(t,6)
 const rows=townSagas(t)
 inspect(t,rows)
 const chapters=rows.flatMap(s=>s.chapters)
 for(const m of [chapters.find(m=>m.time<1),chapters.find(m=>m.time>=1)]){
  const q=replay(m.seed,m.town,m.code)
  assert.equal(q.time,m.time)
  assert.deepEqual(q.chronicle.choices,t.chronicle.choices.filter(([time])=>time<=m.time))
 }
})
