import {test,afterEach} from "node:test"
import assert from 'node:assert/strict'
import {Vistas,scenes,streetDirections} from './vistas.js'
import {plan} from './valley.js'
import {streets} from './motion.js'
import {createTown} from './sim.js'
import {AerieWorld} from './aerieWorld.js'
import {Scene,Vector3} from 'three'

afterEach(()=>{for(const k of ["document","matchMedia","innerWidth","innerHeight"])delete globalThis[k]})
function camera(seed){
  globalThis.innerWidth=1350;globalThis.innerHeight=850
  globalThis.document={body:{classList:new Set()}}
  document.body.classList.remove=document.body.classList.delete
  globalThis.matchMedia=()=>({matches:false})
  const map=plan(seed)
  const town=createTown(seed,'Alder')
  return new Vistas({map,town,residents:{streets:streets(map)},renderer:{shadowMap:{}}})
}
test('All twelve views can be reached, resized, cycled and restored on a different seed',()=>{
  for(const seed of ['1234','Vesper','Frost']){
    const v=camera(seed)
    assert.equal(scenes.length,12)
    for(const s of scenes){
      v.enter(s.id)
      assert.equal(v.id,s.id)
      assert.ok(v.camera.isPerspectiveCamera)
      assert.ok(document.body.classList.has('vista'))
      assert.ok([...v.camera.projectionMatrix.elements,...v.camera.matrixWorld.elements].every(Number.isFinite))
      assert.ok(!s.node||v.node.name===s.node)
      globalThis.innerWidth=390
      v.step(1);assert.equal(v.camera.aspect,390/850)
      v.cycle(1);v.cycle(-1);assert.equal(v.id,s.id)
      v.exit();assert.ok(!document.body.classList.has('vista'))
    }
  }
})
test('Walking follows the street graph and stays on the raised bridge deck',()=>{
  const v=camera('1234'),net=v.graph
  const todo=[net.named.south],seen=new Set(todo)
  while(todo.length){
    const n=todo.shift()
    for(const {node,bearing} of streetDirections(n,0)){
      assert.ok(!node.port&&!node.stage)
      assert.equal(streetDirections(n,bearing)[0].node,node)
      if(seen.has(node))continue
      todo.push(node);seen.add(node)
    }
  }
  assert.equal(seen.size,net.nodes.filter(n=>!n.port&&!n.stage).length)
  v.enter('lane-bridgeWest')
  v.azimuth=Math.PI/2;v.walk()
  assert.equal(v.node.name,'bridge')
  v.step(.27);assert.ok(v.camera.position.y>1.4)
  v.step(3);assert.ok(v.camera.position.y>1.8)
  assert.equal(v.id,'lane-bridge')
  v.walk();v.step(3);assert.equal(v.id,'lane-bridgeEast')
  v.walk(Math.PI);v.step(3);assert.equal(v.id,'lane-bridge')
  const here=v.camera.position.clone()
  v.enter(v.id);assert.ok(v.camera.position.distanceTo(here)<.0001)
  v.restore('NaN,5,7,42,8');assert.ok(Number.isFinite(v.yaw))
  v.restore('1,.5,2,42,8');assert.equal(v.zoom,2);assert.equal(v.camera.fov,21)
  v.enter('lane-missing');assert.equal(v.id,'shore')
})
test('The flight lens keeps a named wyvern framed during the circuit without advancing the town',()=>{
  const v=camera('1234'),w=v.world
  delete globalThis.document
  w.aerie=new AerieWorld(new Scene(),w.map,w.town)
  globalThis.document={body:{classList:{add(){},remove(){}}}}
  v.enter('flight-sun');assert.equal(v.title,w.town.aerie.drakes[0].name)
  const last=v.camera.position.clone()
  w.town.time=.064;w.aerie.update(2,2,w.town,0,'Spring')
  v.step(2)
  const body=w.aerie.entries.get('sun').getWorldPosition(new Vector3()).project(v.camera)
  assert.ok(Math.abs(body.x)<.05&&Math.abs(body.y)<.36)
  assert.ok(v.camera.position.distanceTo(last)>1)
  assert.equal(w.town.time,.064)
  v.enter('flight-star');assert.equal(v.id,'shore')
})
