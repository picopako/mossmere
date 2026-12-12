import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {Scene} from 'three'
import {volumes,otherFate,readSaga,sagaURL,localVolumes} from './sagaIndex.js'
import {seriesBooks} from './timeSeries.js'
import {replay} from './memories.js'
import {advance,bless} from './sim.js'
import {illustration,historyOf} from './momentIndex.js'
import {castFor} from './remember.js'
import {terrace} from './terrace.js'
import {skyAlmanac} from './horizonAlmanac.js'
import {specialViews,scenes} from './vistas.js'
const base='https://example.test/?scene=flight#moment=v4~5'
const nameFor=()=> 'Mossmere'

test('Every published chapter has a local plate and returns to the correct part of its story',()=>{
 const ids=new Set()
 for(const v of volumes){
  assert(!ids.has(v.id));ids.add(v.id)
  let t=-1
  for(const [i,m] of v.chapters.entries()){
   assert(m.time>t);t=m.time
   assert.equal(illustration(m),'/moments/'+m.art+'.webp')
   const img=fs.readFileSync(new URL('../public'+illustration(m),import.meta.url))
   assert.equal(img.toString('ascii',8,12),'WEBP')
   const link=sagaURL(v,base,i,false)
   assert(!link.includes('#moment='))
   const parsed=readSaga(link,nameFor)
   assert.equal(parsed.story,v);assert.equal(parsed.chapter,m)
   assert.equal(parsed.tour,false);assert.equal(parsed.index,i)
   if(m.view==='sea')assert.equal(v.id,'sunless')
   else if(m.view==='depths')assert.equal(v.place,'depths')
   else if(m.view&&!/^(flight|wagon|fruit|basket)-/.test(m.view))assert([...scenes,...specialViews].some(s=>s.id===m.view))
  }
 }
 for(const q of ['?saga=years&chapter=0','?saga=years&chapter=1.5','?saga=years&chapter=999','?saga=missing','?saga=saga-test&seed=x#chronicle=v4~2300'])assert.equal(readSaga(new URL(q,base),nameFor),null)
})
test('Every figure and material detail on the memory stage comes from a dated pair',()=>{
 const scene=new Scene()
 for(const s of volumes)for(const m of s.chapters.filter(c=>c.view==='recollection')){
   const t=replay(m.seed,m.town,m.code),before=JSON.stringify(t)
   const cast=castFor(t)
   assert.equal(cast.kind,m.art)
   const world={scene,town:t,visualTime:0},a=terrace(world)
   assert.deepEqual(a.figures.map(f=>f.name),cast.cast.map(p=>p.name))
   assert(cast.row.time<=m.time)
   a.update(2);a.root.updateMatrixWorld(true)
   a.root.traverse(o=>{
    assert(o.matrixWorld.elements.every(Number.isFinite))
    if(o.geometry)assert(o.geometry.getAttribute('position').array.every(Number.isFinite))
   })
   a.dispose();assert.equal(scene.children.length,0);assert.equal(JSON.stringify(t),before)
 }
})
test('The seasons shown side by side reflect the actual population, dwellings and treasury',()=>{
 for(const m of volumes.find(s=>s.compare).chapters){
   const t=replay(m.seed,m.town,m.code)
   assert.equal(m.people,t.population)
   assert.equal(m.houses,t.buildings.filter(b=>b.type==='cottage').length)
   assert.equal(m.coins,Math.floor(t.gold))
 }
 const t=replay('1234','Mossmere','v4~42.575')
 assert(skyAlmanac(t).aurora.strength>.9)
})
test('A generated saga link replays its whole sequence with the original actions and no future chapters',()=>{
 const t=replay('1234','Mossmere','v4~3')
 assert(bless(t,'ward'));advance(t,38)
 const old=JSON.stringify(t),local=localVolumes(t)
 assert(local.length>=3)
 for(const s of local.slice(0,3)){
  const u=sagaURL(s,base,1)
  const parsed=readSaga(u,nameFor)
  assert.deepEqual(parsed.story,s);assert.equal(parsed.index,1);assert(parsed.tour)
  assert(s.chapters.every(c=>c.time<=t.time))
  assert(!u.includes('Mossmere'))
 }
 assert.equal(JSON.stringify(t),old)
 const h=historyOf(t)
 for(const m of h.filter(c=>c.view==='recollection'))assert.equal(castFor(replay(m.seed,m.town,m.code)).kind,m.art)
})
test('A harvest scene only casts the people who shared this particular tree’s fruit',()=>{
 const s=volumes.find(s=>s.id==='pippin')
 for(const c of s.chapters.slice(1,5)){
  const t=replay(c.seed,c.town,c.code),b=t.orchard.trees.find(b=>b.id==='apple-902')
  assert(b)
  if(c.art==='blossom')assert.equal(b.stage,'blossom')
  if(c.art==='pippin'){assert.equal(b.fruit,5);assert(b.damage>0)}
  if(c.art==='basket'){
   const plan=castFor(t,b.id)
   assert.equal(plan.row.amount,1);assert.equal(b.picked,3)
   assert.deepEqual(plan.cast.map(p=>p.name),['Alma Flint','Rowan Peregrin'])
   assert.equal(castFor(t,'apple-missing'),null)
   const scene=new Scene(),set=terrace({scene,town:t,visualTime:1},b.id)
   assert.equal(set.kind,'basket');set.dispose()
   advance(t,.25);assert.equal(castFor(t,b.id),null)
   const books=localVolumes(t).filter(s=>s.id.startsWith('saga-fruit-'))
   assert(books.length)
   for(const v of books){
    const item=v.chapters.find(m=>m.view?.startsWith('basket-'))
    if(!item)continue
    const cast=castFor(replay(item.seed,item.town,item.code),item.view.slice(7))
    assert.equal(cast.row.text,item.text)
    assert.deepEqual(readSaga(sagaURL(v,base),nameFor).story,v)
   }
  }
 }
})

test('Construction and discovery comparisons use actual values from the four recorded dates',()=>{
 for(const v of seriesBooks){
  assert(volumes.includes(v))
  for(const m of v.chapters){
   const t=replay(m.seed,m.town,m.code)
   assert.equal(m.room||m.view,v.place)
   const r=t.indoors.rooms.home1,d=t.depths
   const expected={
    home1:[r.meals||0,r.guests||0],
    inn:[t.workshops.sold.bread||0,t.buildings.find(b=>b.id==='inn').level],
    depths:[d.relics.length,Object.values(d.trails).filter(c=>c.rebuiltAt!=null).length]
   }
   assert.deepEqual(m.counts,expected[v.place],m.title)
  }
 }
})

test('A ward is the sole divergence in both histories of Willow House',()=>{
 const original=volumes.find(s=>s.id==='rebuild'),ward=otherFate(original)
 assert.equal(original.chapters.length,6)
 assert.deepEqual(original.metrics.map(([,label])=>label),['people','gold'])
 assert.equal(otherFate(ward),original)
 for(let i=0;i<original.chapters.length;i++){
  const m=original.chapters[i],a=replay(m.seed,m.town,m.code)
  const link=sagaURL(ward,'https://example.org/',i,false)
  const branch=readSaga(link),n=branch.chapter,b=replay(n.seed,n.town,n.code)
  assert.equal(branch.story.warded,true)
  assert.deepEqual(m.counts,[a.population,Math.floor(a.gold)])
  assert.deepEqual(n.counts,[b.population,Math.floor(b.gold)])
  assert.equal(illustration(n),'/moments/'+n.art+'.webp')
  assert.equal(m.time,n.time)
  assert.equal(m.focus,n.focus)
  assert.equal(m.view,n.view)
  assert.deepEqual(b.chronicle.choices,[[8.5,'ward']])
  assert.equal(a.chronicle.choices.length,0)
  assert.ok(fs.existsSync('public'+illustration(n)))
  if(i>0&&i<5){
    assert.equal(a.repairs.sites.cottages.stage,i-1)
    assert.equal(b.repairs.sites.cottages,undefined)
  }
  if(i===5){
   assert(b.repairs.hits<a.repairs.hits)
   assert.notEqual(a.population,b.population)
   assert.notEqual(Math.floor(a.gold),Math.floor(b.gold))
  }
 }
})
