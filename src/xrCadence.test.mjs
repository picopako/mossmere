import test from 'node:test'
import assert from 'node:assert/strict'
import {createCadence} from './xrCadence.js'

test('XR cadence measures actual intervals and skips interrupted gaps',()=>{
  const cadence=createCadence()
  cadence.record(0);cadence.record(11.11);cadence.record(22.22)
  cadence.interrupt()
  cadence.record(6000);cadence.record(6011.11);cadence.record(6070.11)
  const m=cadence.report()
  assert.equal(m.n,4)
  assert.equal(m.p95,59)
  assert.equal(m.long,1)
  assert.ok(m.fps<90)
})
