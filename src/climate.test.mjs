import test from 'node:test'
import assert from 'node:assert/strict'
import {createTown,advance} from './sim.js'
import {climateStep,forecast} from './climate.js'

test('The four forecast days arrive as predicted and do not consume the town random stream',()=>{
  for(const seed of ['1234','Silver reed','Bran']){
    const t=createTown(seed,'Mossmere'),copy=structuredClone(t)
    const future=t.climate.forecast
    for(let i=0;i<96;i++)forecast(t,i)
    assert.deepEqual(t,copy)
    for(const day of future){
      advance(t,1)
      assert.deepEqual(t.climate.today,day)
      assert.equal(t.weather,day.weather)
    }
    const winter=forecast(t,41),summer=forecast(t,17)
    assert.ok(summer.sunset>winter.sunset&&summer.sunrise<winter.sunrise)
  }
})
test('Snow persists through clear days, then melts into the spring watershed',()=>{
  const t=createTown('1234','Mossmere')
  advance(t,41)
  assert.equal(t.weather,'Snow')
  assert.ok(t.climate.snow>10&&t.climate.ice>0)
  advance(t,1)
  assert.equal(t.weather,'Clear')
  assert.ok(t.climate.snow>0)
  let melted=0
  for(let i=0;i<24;i++){
    advance(t,1)
    const c=t.climate
    assert.ok(c.ice>=0&&c.ice<=1&&c.snow>=0&&c.snow<=52)
    assert.ok(c.moisture>=0&&c.moisture<=100&&c.wetness>=0&&c.wetness<=1)
    if(c.thaw>0){melted+=c.thaw;assert.ok(c.runoff>0)}
  }
  assert.ok(melted>1)
  assert.equal(t.climate.snow,0)
  assert.equal(t.climate.history.length,48)
})
test('Stored water limits drought losses and rain restores the fields',()=>{
  const dry=createTown('garden','Rosewood')
  dry.climate.moisture=25
  const wet=structuredClone(dry)
  wet.ecology.storage=85
  const notes=[]
  for(const t of [dry,wet]){
    for(let i=0;i<24;i++)climateStep(t,2*(i%12),(_,kind,title)=>{if(t===dry)notes.push(title)})
  }
  assert.ok(wet.climate.moisture>dry.climate.moisture)
  assert.ok(wet.climate.yield>dry.climate.yield)
  assert.ok(dry.climate.dry)
  dry.weather='Rain'
  for(let i=0;i<40;i++)climateStep(dry,2*(i%12),(_,kind,title)=>notes.push(title))
  assert.equal(dry.climate.dry,false)
  assert.deepEqual(notes,['The lower fields go dry','Water reaches the roots'])
})
