import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance,ensureRegion} from './sim.js'
import {ensureLives,livesStep,ambitions} from './lives.js'

const resident=(t,id)=>t.people.find(p=>p.id===id)
const purse=t=>t.people.reduce((sum,p)=>sum+p.wallet.coins,0)
const hooks={
  post(t,category,title,more){t.postings.push({category,title,...more})},
  record(t,type,title,text,buildingId,personId,more){t.reports.push({type,title,text,buildingId,personId,...more})},
  connect(a,b,type){
    for(const [p,q] of [[a,b],[b,a]]) {
      const r=p.relations.find(r=>r.id===q.id)
      if(r)r.type=type
      else p.relations.push({id:q.id,type})
    }
  }
}
function fixture(kind){
  const t=createTown(1234)
  t.postings=[];t.reports=[]
  const s=t.lives.active.find(x=>x.kind===kind)
  assert.ok(s)
  for(const story of t.lives.active)story.next=30
  s.next=1;s.deadline=5
  return {t,s,a:resident(t,s.personId),b:resident(t,s.otherId)}
}
function dusk(t,d){
  t.time=d+10/24
  livesStep(t,18,hooks)
}

test('an old town gains four independent stories without spending gold or rolling the town RNG',()=>{
  const t=createTown('old hearth')
  const old=structuredClone(t.lives)
  delete t.lives
  const prior=JSON.stringify(t)
  assert.deepEqual(ensureLives(t),old)
  assert.deepEqual(ensureLives(t),old)
  assert.equal(t.lives.active.length,4)
  assert.equal(new Set(t.lives.active.flatMap(s=>[s.personId,s.otherId])).size,8)
  delete t.lives
  assert.equal(JSON.stringify(t),prior)
})

test('the afternoon meeting changes real walking destinations and ends before bedtime',()=>{
  const {t,a,b,s}=fixture('craft')
  livesStep(t,14,hooks)
  assert.equal(a.lifeStop,ambitions[s.kind].stop)
  assert.equal(a.lifeStop,b.lifeStop)
  assert.ok(a.activity.includes(b.name.split(' ')[0]))
  dusk(t,0)
  assert.equal(a.lifeStop,null)
  assert.equal(b.lifeStop,null)
})

test('a guild payment is conserved and the two trainees exchange real jobs and workplaces',()=>{
  const {t,a,b,s}=fixture('craft')
  const [gold,savings]=[t.gold,purse(t)]
  const jobs=[a.job,a.buildingId,b.job,b.buildingId]
  dusk(t,1)
  assert.equal(s.stage,1)
  dusk(t,2)
  assert.equal(s.stage,2)
  assert.equal(t.gold,gold+3)
  assert.equal(t.households.coins,purse(t))
  assert.equal(purse(t),savings-3)
  assert.equal(t.postings.length,1)
  dusk(t,2)
  assert.equal(t.postings.length,1)
  dusk(t,3)
  assert.deepEqual([b.job,b.buildingId,a.job,a.buildingId],jobs)
  assert.equal(t.reports[0].storyId,s.id)
  assert.equal(t.lives.history[0].status,'kept')
  assert.ok(t.lives.people[a.id].heirloom)
})

test('dear grain protects tomorrow’s breakfast, a broken promise strains a friendship, and no coins are invented',()=>{
  const {t,a,b,s}=fixture('craft')
  hooks.connect(a,b,'Friend')
  a.wallet.coins=b.wallet.coins=t.ledger.price=3
  t.households.coins=purse(t)
  const starting=t.gold+purse(t)
  for(let d=1;d<=s.deadline;d++)dusk(t,d)
  assert.equal(s.status,'broken')
  assert.match(s.blocked,/grain at 3 gold/)
  assert.equal(a.relations.find(r=>r.id===b.id).type,'Rival')
  assert.equal(b.relations.find(r=>r.id===a.id).type,'Rival')
  assert.equal(t.gold+purse(t),starting)
  assert.equal(t.postings.length,0)
  assert.ok(t.lives.active.every(q=>q.id!==s.id))
})

test('a safe crossing changes two opinions of a generated species and one visitor’s trust',()=>{
  const {t,a,b,s}=fixture('wild')
  const before=[a,b].map(p=>p.lore.bonds[s.beast]?.score||0)
  t.lore.creatures[s.creature]={trust:11}
  t.weather='Clear'
  for(let d=1;d<=4;d++)dusk(t,d)
  assert.equal(s.status,'kept')
  assert.equal(t.lore.creatures[s.creature].trust,23)
  for(const [i,p] of [a,b].entries())assert.ok(p.lore.bonds[s.beast].score>before[i])
})

test('a child takes up an unfinished promise and keeps a named, multi-generation heirloom',()=>{
  const {t,s,a}=fixture('wild')
  const adult=t.people.find(p=>!t.lives.active.some(x=>[x.personId,x.otherId].includes(p.id)))
  const x=t.lives.people[a.id]
  x.children=[adult.id]
  x.heirloom={token:'a gold ring',founder:'Una Reed',generation:2,storyId:105}
  t.people=t.people.filter(p=>p.id!==a.id)
  t.population=t.people.length
  s.stage=1
  ensureLives(t)
  const child=t.lives.people[adult.id]
  assert.equal(s.personId,adult.id)
  assert.equal(s.stage,1)
  assert.equal(child.heirloom.generation,3)
  assert.equal(child.heirloom.from,a.name)
  assert.equal(child.heirloom.founder,'Una Reed')
  assert.equal(child.heirloom.token,'a gold ring')
  assert.equal(t.lives.passed,1)
  assert.match(s.log.at(-1).text,/took over/)
  const l=structuredClone(t.lives)
  ensureLives(t)
  assert.deepEqual(t.lives,l)
})

test('long-running stories stay bounded, deterministic and balanced across reloads and retirements',()=>{
  const t=createTown('winter letters')
  const types=new Set()
  for(let i=0;i<22;i++){
    advance(t,44)
    const copy=JSON.parse(JSON.stringify(t))
    ensureRegion(copy)
    advance(copy,4)
    advance(t,4)
    assert.deepEqual(t.lives,copy.lives)
    assert.equal(purse(t),t.households.coins)
    assert.equal(Object.keys(t.lives.people).length,t.people.length)
    assert.ok(t.lives.history.length<=24)
    assert.equal(t.lives.active.length,4)
    assert.equal(new Set(t.lives.active.flatMap(s=>[s.personId,s.otherId])).size,8)
    for(const s of [...t.lives.history,...t.lives.active]){
      assert.ok(s.log.length<=8)
      types.add(s.kind)
    }
    for(const x of Object.values(t.lives.people))for(const k of ['food','security','company'])assert.ok(x[k]>=0&&x[k]<=100)
    const reports=t.events.filter(e=>e.storyId)
    assert.equal(new Set(reports.map(e=>Math.floor(e.time+1/3))).size,reports.length)
  }
  assert.equal(types.size,Object.keys(ambitions).length)
  assert.ok(t.lives.kept>100&&t.lives.broken>0&&t.lives.passed>0)
})
