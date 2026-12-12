import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,bless,createTown} from './sim.js'
import {memoryCode,replay} from './memories.js'

test('A shared moment reconstructs the same world through interrupted play, blessings and reloads',()=>{
  let t=createTown('Blue River','Alder')
  advance(t,.07451635632)
  bless(t,'ward')
  bless(t,'harvest')
  advance(t,14.020283)
  t=JSON.parse(JSON.stringify(t))
  assert.ok(bless(t,'harvest'))
  advance(t,53.357389)
  const copy=replay(t.seed,t.name,memoryCode(t))
  assert.deepEqual(JSON.parse(JSON.stringify(copy)),JSON.parse(JSON.stringify(t)))
  const spring=replay(t.seed,t.name,memoryCode(t,48))
  assert.deepEqual(spring.chronicle.seasons.at(0),t.chronicle.seasons.find(s=>s.time===48))
  const founding=replay(t.seed,t.name,memoryCode(t,0))
  assert.equal(founding.favor,80)
  assert.equal(founding.chronicle.choices.length,0)
})
test('A replay cannot supply state, go backwards or request unbounded work',()=>{
  for(const invalid of ['v2~2000','v5~2','v4~2~m1','v4~2~n1~m1','v4~2~n1~n1','v3~2~m1~m2','v2~0~w7','v2~1~w0~w0','v2~2~h1~w0','v2~2~j1','v2~0~h<script>','v2~NaN','v2~-2','v2~Infinity']){
    assert.equal(replay('1234','Mossmere',invalid),null)
  }
})

test('Old moment links rebuild version two first and preserve the migration point in new links',()=>{
  const t=replay('1234','Mossmere','v2~68')
  assert.equal(t.population,76)
  assert.equal(t.chronicle.upgradedAt,68)
  assert.equal(t.depths.relics.length,7)
  advance(t,8.25)
  assert.deepEqual(replay(t.seed,t.name,memoryCode(t)),t)
})

test('Version three keeps its original residents and weather before joining the new world',()=>{
  const town=replay('1234','Mossmere','v3~41.09')
  assert.equal(town.population,63)
  assert.equal(town.climate.snow,20.4)
  assert.equal(town.chronicle.fourthAt,41.09)
  assert.equal(memoryCode(town,8.5),'v3~8.5')
  assert.equal(bless(town,'ward'),true)
  advance(town,6.8)
  assert.deepEqual(replay(town.seed,town.name,memoryCode(town)),town)
})
