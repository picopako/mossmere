import test from 'node:test'
import assert from 'node:assert/strict'
import {lapseRequest,lapseLayer,TimeLapse,caption} from './timeLapse.js'
import {replay} from './memories.js'
import {calendar} from './sim.js'
import {pavingPhase} from './streetsPaving.js'

test('Time-lapse dates are bounded and never replay arbitrary instructions',()=>{
  const read=s=>lapseRequest(new URLSearchParams(s))
  assert.equal(read('seed=77'),null)
  assert.equal(read('timelapse=town&day=42.55').code,'v4~42.125')
  assert.equal(read('timelapse=inn&day=-9').day,0)
  assert.equal(read('timelapse=home1&day=19~h1').code,'v4~0.125')
  assert.equal(read('timelapse=depths&day=1e20').day,144)
})
test('Skipping days has the same result as replaying every hour of each date',()=>{
  const game={town:replay('1234','Mossmere','v4~0.125')}
  let steps=0
  const l=Object.assign(Object.create(TimeLapse.prototype),{game,day:0,playing:true,refresh(){},world:{sync(){steps++}}})
  const stages=[]
  for(const d of [0,13,26,52,144]){
    l.seek(d)
    const actual=game.town
    stages.push(pavingPhase(actual))
    const t=replay('1234','Mossmere','v4~'+(d+.125))
    assert.equal(calendar(actual).hour,11)
    assert.equal(actual.rng,t.rng)
    assert.deepEqual(actual.depths.trails,t.depths.trails)
    for(const view of ['inn','home1','depths'])assert.deepEqual(caption(actual,view),caption(t,view))
  }
  assert.deepEqual([...new Set(stages)],[0,1,2,3])
  assert.equal(steps,4)
  assert.equal(l.playing,false)
})
test('The Sea, Vault and guild views share the same clock and match the saved ledger',()=>{
  const t=replay('1234','Mossmere','v4~0.125')
  for(const view of ['sea','vault','guild-ridge','guild-east','guild-west']){
    const input=lapseRequest(new URLSearchParams('timelapse='+view+'&day=96&hold=1'))
    assert.deepEqual(input,{day:96,view,code:'v4~96.125',hold:true})
  }
  assert.deepEqual(lapseLayer(t,'sea'),['sea'])
  assert.deepEqual(lapseLayer(t,'depths'),[true])
  assert.deepEqual(lapseLayer(t,'vault'),[false,'vault'])
  assert.match(caption(t,'vault')[1],/awaits a treasure/)
  assert.match(caption(t,'sea')[1],/first relic/)
  for(const id of ['ridge','west','east']){
    assert.deepEqual(lapseLayer(t,'guild-'+id),[false])
    assert.match(caption(t,'guild-'+id)[1],/0% built/)
  }
  const mature=replay('1234','Mossmere','v4~96.125')
  for(const id of ['ridge','west','east']){
    assert.deepEqual(lapseLayer(mature,'guild-'+id),[false,'guild-'+id])
    const [title,detail]=caption(mature,'guild-'+id)
    assert.equal(title,mature.guilds[id].name)
    assert(detail.includes(mature.guilds[id].completed+' order'))
  }
  assert.match(caption(mature,'vault')[1],/6 of 6/)
  const bell=replay('1234','Mossmere','v4~144.125')
  assert.equal(caption(bell,'sea')[0],bell.soundings.festival.title)
})
test('A planned hall visit opens on the first observed date with a charter',()=>{
  const game={town:replay('1234','Mossmere','v4~0.125')},entries=[]
  const l=Object.assign(Object.create(TimeLapse.prototype),{
    game,view:'guild-ridge',day:0,playing:true,refresh(){},world:{sync(){}},
    changeView(id){entries.push(id);this.world.room={id}}
  })
  l.seek(5)
  assert.deepEqual(entries,[])
  l.seek(48)
  assert.deepEqual(entries,['guild-ridge'])
  l.seek(96)
  assert.equal(entries.length,1)
})
