import * as T from 'three'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {replay} from './memories.js'
import {meeting} from './aerieFire.js'
import {AerieWorld} from './aerieWorld.js'
import {plan} from './valley.js'
import {streets} from './motion.js'

test('The escort and interception replay in 3D with a full, deterministic trail and unchanged simulation state',()=>{
  const map=plan('1234'),graph=streets(map)
  for(const [time,id,place,peace] of [[7.47,'sun','windward',true],[86.47,'moon','river',false]]){
    const town=replay('1234','Mossmere','v4~'+time),state=JSON.stringify(town)
    const scene=new T.Scene(),monster=new T.Group()
    const node=graph.named[place]
    monster.position.set(node.x,map.walkY(node.x,node.z),node.z)
    monster.userData.key='monster'
    scene.add(monster)
    const d=town.aerie.drakes.find(x=>x.id===id)
    const here=meeting(scene,town,d,time*48)
    assert.equal(here.gentle,peace)
    assert.deepEqual(here.centre,monster.position)
    const w=new AerieWorld(scene,map,town)
    const f=w.flock.get(id).fire
    assert.ok(f.mesh.visible&&f.geo.drawRange.count>2000)
    assert.ok(f.geo.drawRange.count<=f.geo.index.count)
    const pos=f.geo.attributes.position.array.slice(0,f.count*3)
    assert.ok(pos.every(Number.isFinite))
    w.update(0,0,town)
    assert.deepEqual(f.geo.attributes.position.array.slice(0,f.count*3),pos)
    assert.equal(JSON.stringify(town),state)
    monster.removeFromParent()
    w.update(0,0,town)
    assert.ok(f.geo.drawRange.count<2000)
    w.dispose()
    assert.equal(scene.children.length,0)
  }
})

test('A ship escort follows the moving hull and releases it after the watch',()=>{
  const t=replay('1234','Mossmere','v4~39.375')
  const d=t.aerie.drakes.find(d=>d.duty==='escort'&&d.mounted)
  const ship=t.harbour.ships.find(s=>s.phase==='inbound')
  const deck=new T.Group(),scene=new T.Scene()
  deck.userData.key='ship:'+ship.id
  deck.position.set(17,0,22)
  scene.add(deck)
  const pass=()=>meeting(scene,t,d,48*t.time)
  assert.equal(pass().gentle,true)
  const bow=pass().centre
  deck.position.x+=1
  assert.equal(pass().centre.x,bow.x+1)
  deck.visible=false
  assert.equal(pass(),null)
})
