import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Matrix4,Vector3} from 'three'
import {plan} from './valley.js'
import {Pageantry} from './pageantry.js'
import {LanternFlotilla,lanternNight,votiveCount} from './riverLanterns.js'
import {createTown,advance} from './sim.js'

test('a clear celebration launches 230 lanterns without modifying the town or saved festival',()=>{
 const t=createTown(1234),scene=new Scene()
 advance(t,.5)
 const snapshot=JSON.stringify(t)
 const dress=new Pageantry(scene,plan(t.seed),t)
 dress.update(5,.1,t,1)
 const lights=dress.flotilla
 assert.equal(lights.models.reduce((n,m)=>n+m.count,0),230)
 assert.equal(lights.reflections.count,230)
 assert.equal(lights.models.length,6)
 lights.root.traverse(o=>{
  for(const attr of Object.values(o.geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
  assert.ok(o.instanceMatrix.array.every(Number.isFinite))
  assert.ok(o.instanceColor.array.every(Number.isFinite))
 })
 const first=lights.reflections.instanceMatrix.array.slice()
 dress.update(10,.1,t,1)
 assert.notDeepEqual(first,lights.reflections.instanceMatrix.array)
 dress.update(5,.1,t,1)
 assert.deepEqual(first,lights.reflections.instanceMatrix.array)
 assert.equal(JSON.stringify(t),snapshot)
 for(const condition of ['Rain','Storm','Snow']){
  t.weather=condition;dress.update(10,.1,t,1)
  assert.equal(lights.root.visible,false)
 }
 t.weather='Clear';t.climate.ice=.84
 assert.equal(lanternNight(t),false)
 t.climate.ice=0;t.ecology.flooded=true
 assert.equal(lanternNight(t),false)
 t.festivals.active=null;dress.update(10,.1,t,1)
 assert.equal(dress.root.children.length,0)
 dress.dispose()
 assert.equal(scene.children.length,0)
})

test('the lantern channel fits the stone arch and follows the changing waterline',()=>{
 for(const seed of ['1234','maple',9001,40245]){
  const map=plan(seed),m=new Matrix4(),p=new Vector3()
  const fleet=new LanternFlotilla(map,seed,{day:0,kind:'spring',colour:1},[0x224422,0x443322])
  let span=0,shore=0
  map.waterLevel=(x,z)=>-.68-Math.max(0,4-z)*.031
  for(const time of [0,4.2,14.8,23,45,100.1]){
   fleet.update(time,1,1,{put(){}})
   for(let i=0;i<votiveCount;i++){
    fleet.reflections.getMatrixAt(i,m);p.setFromMatrixPosition(m)
    assert.ok(Math.abs(p.y-map.waterLevel(p.x,p.z))<.00001)
    if(Math.abs(p.z-map.bridgeZ)<1.25){
     span++
     assert.ok(Math.abs(p.x-map.bx)<1.38)
    }
    if(p.x>0&&p.z>map.shore(p.x))shore++
   }
  }
  assert.ok(span>12&&shore>200)
 }
})
