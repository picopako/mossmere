import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Horizon} from './horizon.js'
import {skyAlmanac,solarEclipse} from './horizonAlmanac.js'
import {rangeGeometry} from './horizonTerrain.js'
import {calendar} from './sim.js'
import {updateEclipseWatch} from './horizonWatch.js'
import {auroraState,auroraReadout} from './horizonAurora.js'
import {Curtains} from './horizonCurtains.js'

const town=(seed='1234',time=0,weather='Clear')=>({seed,time,weather,climate:{today:{sunrise:6,sunset:18,wind:12},snow:0}})

test('The high passes are seeded closed rings with finite positions and valid indices',()=>{
  const a=rangeGeometry('1234',0),b=rangeGeometry('1234',0),c=rangeGeometry('West',0)
  assert.deepEqual(a.attributes.position.array,b.attributes.position.array)
  assert.notDeepEqual(a.attributes.position.array,c.attributes.position.array)
  for(const g of [a,b,c,rangeGeometry('Silver Spire',1),rangeGeometry('Sky',2)]){
    const count=g.attributes.position.count
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
    assert.ok(g.index.array.every(i=>i<count))
    g.computeBoundingBox()
    assert.ok(g.boundingBox.min.y<0&&g.boundingBox.max.y>10)
    assert.ok(g.boundingBox.min.x< -60&&g.boundingBox.max.x>60)
    g.dispose()
  }
})

test('Only a perspective view allocates the high country. A change of weather darkens the mountains and closing it releases every mesh',()=>{
  const scene=new T.Scene(),t=town(),h=new Horizon(scene,t)
  const ortho=new T.OrthographicCamera(),lens=new T.PerspectiveCamera(35,1.2,.056,650)
  h.update(1,t,ortho,0)
  assert.equal(h.root.visible,false)
  assert.equal(h.root.children.length,0)
  h.update(2,t,lens,0)
  assert.equal(h.root.children.length,5)
  const initial=h.uniforms.solar.value.clone()
  const clear=h.uniforms.zenith.value.clone()
  let fieldReleased=false
  h.uniforms.folds.value.addEventListener('dispose',()=>fieldReleased=true)
  const count=h.root.children.length
  let disposed=0
  for(const o of h.root.children)o.geometry.addEventListener('dispose',()=>disposed++)
  t.time=.52;t.weather='Storm';t.climate.snow=28
  h.update(12,t,lens,1)
  assert.notDeepEqual(h.uniforms.solar.value,initial)
  assert.notDeepEqual(h.uniforms.zenith.value,clear)
  assert.equal(h.uniforms.night.value,1)
  assert.equal(h.uniforms.weather.value,1)
  assert.equal(h.uniforms.shower.value,0)
  h.update(13,t,ortho,1)
  assert.equal(h.root.visible,false)
  h.dispose();assert.equal(disposed,count)
  assert.ok(fieldReleased)
  assert.equal(scene.children.length,0)
})

test('The almanac follows the moon and keeps meteor showers visible through midnight',()=>{
  const start=skyAlmanac(town())
  const half=skyAlmanac(town('1234',6)),full=skyAlmanac(town('1234',12))
  assert.equal(start.light,full.light)
  assert.equal(start.light+half.light,100)
  const a=skyAlmanac(town('1234',start.when+.55)),b=skyAlmanac(town('1234',start.when+.82))
  assert.ok(a.active&&b.active)
  assert.equal(a.when,b.when)
  assert.equal(a.name,b.name)
  for(const seed of ['1234','Moth','Frost']){
    for(let i=0;i<96;i++){
      const t=town(seed,i)
      const s=skyAlmanac(t)
      assert.ok(s.light>=0&&s.light<=100)
      assert.ok(s.when>=i&&s.when<i+12)
      assert.equal(s.active,false)
      assert.equal(skyAlmanac(town(seed,s.when+.54)).name,s.name)
    }
  }
})

test('Each year has one seeded, reversible eclipse at the new moon and the sky leaves the town untouched',()=>{
  const alignments=new Set()
  for(const seed of ['1234','Boar','The three rivers','Coldwell']){
    for(let year=0;year<5;year++){
      const t=Object.freeze(town(seed,year*48))
      const {peak,duration}=solarEclipse(t)
      assert.ok(peak>t.time&&peak<t.time+48)
      alignments.add(peak)
      const at=dt=>solarEclipse(town(seed,peak+dt))
      const {eclipse,light,phase}=skyAlmanac(town(seed,peak))
      assert.equal(eclipse.active,true)
      assert.equal(eclipse.total,true)
      assert.equal(eclipse.darkness,1)
      assert.equal(light,0)
      assert.equal(phase,'New moon')
      assert.ok(at(-duration).coverage===0&&at(duration).coverage===0)
      assert.equal(at(duration).peak,solarEclipse(town(seed,(year+1)*48)).peak)
      let prev=1
      for(let i=0;i<=20;i++){
        const early=at(-duration*i/40),late=at(duration*i/40)
        assert.ok(early.coverage>=0&&early.coverage<=prev)
        assert.ok(Math.abs(early.coverage-late.coverage)<1e-10)
        assert.ok(early.darkness>=0&&early.darkness<=1)
        prev=early.coverage
      }
    }
  }
  assert.ok(alignments.size>12)
  assert.equal(solarEclipse(town('1234')).peak,7.09375)
})

test('The almanac reports contact, totality and the next year without rebuilding the panel',()=>{
  const t=town(),peak=solarEclipse(t).peak
  const labels={b:{},small:{}}
  const watch={querySelector:key=>labels[key],getAttribute:key=>watch[key],setAttribute:(k,v)=>watch[k]=v}
  const panel={querySelector:key=>key==='.eclipse-watch'?watch:null}
  const update=time=>{t.time=time;updateEclipseWatch(t,calendar,panel)}
  update(0)
  assert.equal(labels.small.textContent,'Spring 8 · 10:15')
  assert.equal(labels.b.textContent,'Total solar eclipse')
  update(peak-.024)
  assert.match(labels.b.textContent,/^\d+% obscured$/)
  update(peak)
  assert.equal(labels.b.textContent,'Totality')
  assert.match(watch['aria-label'],/Totality · Spring 8/)
  update(peak+.024)
  assert.match(labels.b.textContent,/^\d+% obscured$/)
  update(peak+.1)
  assert.equal(labels.b.textContent,'Total solar eclipse')
  assert.match(labels.small.textContent,/Year 2/)
  assert.doesNotThrow(()=>updateEclipseWatch(t,calendar,{querySelector:()=>null}))
})

test('Northern lights persist through midnight, respond to clouds and spells, and leave the seed untouched',()=>{
  const clear=Object.freeze(town('1234',42.575))
  const sky=auroraState(clear)
  assert.deepEqual(auroraState(clear),sky)
  assert.deepEqual(skyAlmanac(clear).aurora,sky)
  assert.equal(sky.strength,1)
  assert.equal(sky.evening,auroraState(town('1234',42.78)).evening)
  assert.equal(sky.phase,auroraState(town('1234',42.78)).phase)
  assert.notEqual(sky.phase,auroraState(town('Other',42.575)).phase)
  assert.equal(auroraState(town('1234',42)).strength,0)
  const storm=town('1234',42.575,'Storm')
  assert.ok(auroraState(storm).strength<.01)
  assert.equal(auroraReadout(storm,calendar).detail,'Active behind the clouds')
  const t=town('1234',.58)
  assert.ok(auroraState(t).strength<.1)
  t.events=[{time:.55,spell:'aurora'}]
  const before=structuredClone(t)
  assert.equal(auroraState(t).strength,1)
  assert.match(auroraReadout(t,calendar).detail,/Violet fire/)
  assert.deepEqual(t,before)
  const nights=Array.from({length:480},(_,i)=>auroraState(town('1234',i+.6)))
  const brilliant=nights.filter(s=>s.strength>.72)
  assert.ok(brilliant.length>0&&brilliant.length<nights.length*.16)
})

test('Projected curtains contain overlapping folds and move reproducibly under a fixed sky',()=>{
  const a=new Curtains('1234'),b=new Curtains('1234')
  const sky=auroraState(town('1234',42.575))
  a.project(0,sky);b.project(0,sky)
  assert.deepEqual(a.bytes,b.bytes)
  const {width,height}=a.texture.image
  let passes=0
  for(let x=0;x<width;x++){
    let count=0
    for(let y=0;y<height;y++)if(a.bytes[4*(y*width+x)+2]>16)count++
    passes=Math.max(passes,count)
  }
  assert.ok(passes>3)
  a.project(1,sky)
  assert.notDeepEqual(a.bytes,b.bytes)
  b.project(1,sky)
  assert.deepEqual(a.bytes,b.bytes)
  const revision=a.texture.version
  a.project(2,{...sky,strength:0})
  assert.equal(a.texture.version,revision)
  a.texture.dispose();b.texture.dispose()
})

test('The weather watch switches from the strong-night forecast to live visibility',()=>{
  const small={}
  const watch={querySelector:()=>small,getAttribute:key=>watch[key],setAttribute:(k,v)=>watch[k]=v}
  const root={querySelector:key=>key==='.aurora-watch'?watch:null}
  updateEclipseWatch(town(),calendar,root)
  assert.match(small.textContent,/Spring 4/)
  assert.equal(watch['data-visible'],'false')
  updateEclipseWatch(town('1234',42.575),calendar,root)
  assert.match(small.textContent,/Brilliant/)
  assert.equal(watch['data-visible'],'true')
  assert.ok(watch['aria-label'].includes(small.textContent))
  updateEclipseWatch(town('1234',42.913),calendar,root)
  assert.doesNotMatch(small.textContent,/Winter 7$/)
})
