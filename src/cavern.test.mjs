import test from 'node:test'
import assert from 'node:assert/strict'
import {cavernGraph,objectives,restoreCrossings} from './cavernGraph.js'
import {replay,memoryCode} from './memories.js'
import {Underworld} from './underworld.js'
import {createTown,advance} from './sim.js'

const cross=([x,,z],[X,,Z],[u,,v])=>(X-x)*(v-z)-(Z-z)*(u-x)
test('Reconstruct a branching cave with grade, clearance and routes from the town seed',()=>{
  const first=cavernGraph('1234'),counts=new Set(),layouts=new Set()
  for(let i=0;i<500;i++){
    const g=cavernGraph(i),{sites,points,links,exits,routes,junctions}=g
    assert.equal(Object.keys(sites).length,7)
    assert.ok(Object.keys(junctions).length>=4)
    assert.ok(Object.values(exits).some(arr=>arr.length>=3))
    assert.ok(links.some(l=>l.kind==='tunnel'&&junctions[l.a]&&junctions[l.b]))
    counts.add(links.length)
    layouts.add(links.map(l=>[l.a,l.b].sort().join()).sort().join())
    const repeatable=new Set(['gate-font','font-archive','gate-garden','garden-vault','gate-heart','heart-orrery'].flatMap(k=>routes[k]))
    for(const id of Object.keys(junctions))assert.ok(repeatable.has(id))
    const spans=new Set()
    for(const {a,b,length} of links){
      const [x,y,z,r]=points[a],[X,Y,Z,R]=points[b]
      const run=length-.844*(r+R)
      const note=a+' to '+b+' for '+i
      assert.ok(run>2&&Math.abs(y-Y)<run*.48,note)
      spans.add(a+'-'+b);spans.add(b+'-'+a)
      // No route slices a foreign chamber or crosses an unrelated span.
      for(const [id,[u,,v,r]] of Object.entries(points)){
        if(id===a||id===b)continue
        const t=Math.max(0,Math.min(1,((u-x)*(X-x)+(v-z)*(Z-z))/length**2))
        assert.ok(Math.hypot(u-x-t*(X-x),v-z-t*(Z-z))-r>1.24,note+' near '+id)
      }
      for(const {a:c,b:d} of links){
        if(a===c||a===d||b===c||b===d)continue
        const A=points[a],B=points[b],C=points[c],D=points[d]
        assert.ok(cross(A,B,C)*cross(A,B,D)>=0||cross(C,D,A)*cross(C,D,B)>=0,note)
      }
    }
    for(const [a,b] of objectives){
      const path=routes[a+'-'+b]
      assert.equal(path[0],a)
      assert.equal(path.at(-1),b)
      assert.deepEqual(path.slice().reverse(),routes[b+'-'+a])
      for(let j=1;j<path.length;j++)assert.ok(spans.has(path[j-1]+'-'+path[j]))
    }
  }
  assert.ok(counts.size>=5)
  assert.ok(layouts.size>475)
  // The first plan has now been evicted, so this checks reconstruction.
  assert.deepEqual(cavernGraph('1234'),first)
})
test('Each pair of doors has reversible walking paths and finite geometry',()=>{
  for(const seed of ['1234','Marl','38987']){
    const t=createTown(seed),cave=new Underworld(t)
    assert.equal(cave.rooms.size,7)
    assert.equal(cave.doors.size,4)
    assert.equal(cave.parties.size,1)
    assert.equal(cave.junctions.size,Object.keys(cave.plan.stations).length)
    assert.equal(cave.spans.size,cave.plan.links.length*2)
    for(const [a,b] of objectives){
      const out=cave.paths.get(a+'-'+b),back=cave.paths.get(b+'-'+a)
      for(let i=0;i<=50;i++){
        const u=i/50
        assert.ok(out(u).distanceTo(back(1-u))<1e-6)
      }
    }
    cave.scene.traverse(o=>{
      if(!o.geometry)return
      o.geometry.computeBoundingSphere()
      assert.ok(Number.isFinite(o.geometry.boundingSphere.radius))
    })
    cave.dispose()
  }
})
test('Crossings light camps, rebuild junctions and open gates, including after a reload',()=>{
  let t=createTown('1234')
  delete t.depths.trails
  const cave=new Underworld(t)
  const stages=()=>cave.junctions.get('j4').children.slice(-2).map(g=>g.visible)
  const sluices=()=>['font','archive'].map(id=>cave.scene.getObjectByName('spillway:'+id).visible)
  assert.deepEqual(sluices(),[false,false])
  assert.deepEqual(stages(),[false,false])
  assert.ok([...cave.doors.values()].every(o=>o.visible))
  advance(t,4/12)
  assert.equal(t.depths.trails.j4.visits,1)
  assert.equal(t.depths.trails.j5,undefined)
  t=structuredClone(t)
  advance(t,1-t.time)
  assert.equal(t.depths.trails.j4.visits,2)
  assert.equal(t.depths.trails.j5.visits,2)
  cave.update(1,1,t)
  assert.deepEqual(stages(),[true,false])
  assert.deepEqual(sluices(),[true,false])
  const first=t.depths.trails.j4.first
  t=JSON.parse(JSON.stringify(t))
  advance(t,3)
  cave.update(4,3,t)
  assert.ok(t.depths.trails.j4.rebuiltAt>first)
  assert.deepEqual(stages(),[true,true])
  advance(t,100)
  cave.update(5,1,t)
  cave.update(7,2,t)
  assert.ok([...cave.doors.values()].every(o=>!o.visible))
  assert.deepEqual(sluices(),[true,true])
  assert.ok([...cave.junctions.keys()].every(k=>t.depths.trails[k].rebuiltAt>0))
  cave.dispose()
})
test('A pre-upgrade v4 save recovers the original crossing dates without changing town state',()=>{
  const t=replay('1234','Mossmere','v4~48.05')
  const original=structuredClone(t)
  delete t.depths.trails
  restoreCrossings(t,replay,memoryCode)
  assert.deepEqual(t,original)
  restoreCrossings(t,()=>assert.fail('A restored town must not be rebuilt twice'),memoryCode)
  delete t.depths.trails
  t.depths.visits++
  restoreCrossings(t,replay,memoryCode)
  assert.deepEqual(t.depths.trails,{})
})
