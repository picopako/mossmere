import test from 'node:test'
import assert from 'node:assert/strict'
import {replay,memoryCode} from './memories.js'
import {createTown,advance} from './sim.js'
import {SkySanctum} from './skySanctum.js'
import {instrumentPanel,playCall} from './skySanctumPanel.js'

const helpers={
  item:(route,icon,title,text='')=>[route,title,text].join('|'),
  stat:(key,value)=>key+value,titleLine:String,escape:String
}
const inspect=room=>{
  const result=[]
  room.root.updateMatrixWorld(true)
  room.root.traverse(o=>{
    if(!o.isMesh)return
    const points=o.geometry.attributes.position
    assert(points.array.every(Number.isFinite))
    assert(o.matrixWorld.elements.every(Number.isFinite))
    result.push(points.count)
  })
  return result
}
test('Four sanctuary restorations change the arches, keep all stations reachable and preserve the save',()=>{
  const t=createTown('1234','Mossmere')
  const room=new SkySanctum(t,'sanctum'),counts=[]
  for(const [i,day] of [0,16,36,105.5].entries()){
    advance(t,day-t.time)
    const saved=JSON.stringify(t)
    room.update(day,.1,t)
    assert.equal(room.era.stage,i+1)
    assert.equal(room.exhibits.size,4)
    const world={room}
    const menu=instrumentPanel(t,null,helpers,world)
    for(const [id,o] of room.exhibits){
      assert(menu.html.includes('instrument:'+id))
      assert.equal(o.userData.key,'instrument:'+id)
      assert.equal(o.parent,room.root)
      const index=o.userData.keeper
      const panel=instrumentPanel(t,id,helpers,world)
      assert.equal(panel.title,o.name)
      assert(panel.html.includes(t.sky.keepers[index].name))
      assert(panel.html.includes('sky:keeper-'+index))
      if(id==='voices'||id==='organ')for(const [n,title] of t.sky.songs.entries()){
        assert(panel.html.includes('hearCall:'+n))
        assert(panel.html.includes(title))
      }
    }
    const globe=room.root.getObjectByName('Celestial globe')
    const rotation=globe.rotation.y
    assert(!room.update(day+.83,.83,t))
    assert.notEqual(globe.rotation.y,rotation)
    counts.push(inspect(room).reduce((a,b)=>a+b,0))
    assert.equal(JSON.stringify(t),saved)
  }
  assert.equal(new Set(counts).size,4)
  const earlier=replay(t.seed,t.name,memoryCode(t,0))
  room.update(0,0,earlier)
  assert.equal(room.era.stage,1)
  assert.equal(inspect(room).reduce((a,b)=>a+b,0),counts[0])
  assert(!instrumentPanel(earlier,'voices',helpers,{room}).html.includes('hearCall:'))
  room.dispose()
  assert.equal(room.scene.children.length,0)
})

test('A melody remembers its rhythm across visits and the harp calls up a lower whale answer',()=>{
  const play=song=>{
    const notes=[]
    const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}
    const connectable=()=>({connect(node){return node}})
    const ctx={
      currentTime:0,createGain:()=>({...connectable(),gain:param}),
      createBiquadFilter:()=>({...connectable(),Q:{},frequency:param}),
      createBufferSource:()=>({...connectable(),start(){}})
    }
    const sound={enabled:true,ctx,oscillator(v,kind,hz,at,end){
      notes.push({kind,hz,at,end})
      return {frequency:param}
    }}
    const room={id:'sanctum'}
    playCall(sound,song,room)
    assert.equal(room.call.pulses.length,6)
    assert.ok(notes.some(n=>n.kind==='sine'&&n.hz<140))
    assert.ok(notes.every(n=>n.end>n.at&&n.at>0))
    return notes
  }
  const a=play('Deepwater'),b=play('Oyster moon')
  assert.notDeepEqual(a,b)
  assert.deepEqual(play('Deepwater'),a)
})
