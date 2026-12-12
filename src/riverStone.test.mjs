import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {plan} from './valley.js'
import {Batch,rng} from './geometry.js'
import {oldBridge} from './riverStone.js'
import {waterways} from './water.js'

test('Silver Arch paving follows the crossing used by residents',()=>{
  for(const seed of ['1234','sedge','aquamarine']){
    const map=plan(seed),b=new Batch(),lamps=[]
    oldBridge(b,map,lamps)
    const stone=b.mesh(),ray=new T.Raycaster()
    assert.equal(lamps.length,4)
    for(let i=-19;i<=19;i++){
      const x=map.bx+i*.173
      ray.set(new T.Vector3(x,3,map.bridgeZ),new T.Vector3(0,-1,0))
      const hit=ray.intersectObject(stone)[0]
      assert.ok(hit&&Math.abs(hit.point.y-map.walkY(x,map.bridgeZ))<.04,seed+' at '+i)
    }
  }
})

test('A dam shifts the lilies and the splash pool along with the water',()=>{
  const map=plan('sedge'),group=new T.Group()
  const update=waterways(map,rng('river'),group)
  for(const mesh of group.children){
    const geo=mesh.geometry
    assert.ok(geo.attributes.position.array.every(Number.isFinite),mesh.name)
    assert.ok(geo.index.array.every(index=>index<geo.attributes.position.count),mesh.name)
  }
  const pads=group.getObjectByName('Lilies on the millpond')
  const spray=group.getObjectByName('Falling mist')
  const shader={uniforms:{},vertexShader:'',fragmentShader:''}
  pads.material.onBeforeCompile(shader)
  const {waterline,bankState,bankIce}=shader.uniforms
  const upstream=()=>map.waterLevel(map.riverX(-8),-8)
  const downstream=()=>map.waterLevel(map.riverX(0),0)
  const base=upstream(),mist=spray.position.y
  update(1,{ecology:{dam:1,flow:0,storage:100,pollution:100},climate:{ice:.8},time:38})
  assert.ok(Math.abs(upstream()-base-waterline.value.x)<1e-6)
  assert.ok(Math.abs(downstream()-base+waterline.value.y)<1e-6)
  assert.ok(spray.position.y>mist)
  assert.equal(bankState.value.x,1)
  assert.equal(bankIce.value,.8)
  assert.equal(waterline.value.w,1)
  update(2,{ecology:{flooded:true},time:8})
  assert.ok(waterline.value.z>.8)
  assert.equal(waterline.value.w,0)
  update(3,{})
  assert.equal(upstream(),base)
  assert.equal(downstream(),base)
  assert.equal(spray.position.y,mist)
})
