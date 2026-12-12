import assert from 'node:assert/strict'
import test from 'node:test'
import {Vector3,Group} from 'three'
import {SkyWhale} from './skyWhale.js'

function pose(whale,time){
  whale.update(time,.8);whale.root.updateMatrixWorld(true)
  const body=whale.root.getObjectByName('Indigo and ivory')
  const {geometry}=body
  const p=new Vector3(),q=new Vector3(),sample=[]
  for(let i=0;i<geometry.attributes.position.count;i+=9){
    p.fromBufferAttribute(geometry.attributes.position,i)
    body.getVertexPosition(i,q)
    assert(q.toArray().every(Number.isFinite))
    sample.push([p.x,p.y,p.z,q.x,q.y,q.z])
  }
  return sample
}

test('Sky whale has a steady saddle and independently swimming flukes and pectorals',()=>{
  const whale=new SkyWhale('Moon Tide')
  const start=pose(whale,0)
  const parent=new Group()
  parent.add(whale.root)
  parent.scale.setScalar(.49)
  parent.position.set(-8,15,27)
  parent.rotation.y=1.4
  parent.updateMatrixWorld(true)
  const moved=pose(whale,2.13)
  let still=0,beats=0,port=0,starboard=0
  for(const [i,[x,y,z,u,v,w]] of moved.entries()){
    if(y>.93&&Math.abs(z)<1.98){
      still++
      assert(Math.hypot(x-u,y-v,z-w)<.0001)
    }
    if(Math.abs(v-start[i][4])>.09){
      if(z< -5)beats++
      if(x>3.15)port++
      if(x< -3.15)starboard++
    }
  }
  for(const n of [still,beats,port,starboard])assert(n>12,[still,beats,port,starboard].join(','))
  whale.dispose()
  assert.equal(parent.children.length,0)
})

test('A calf inherits its own family’s markings and the mesh can be replayed from a seed',()=>{
  const adult=new SkyWhale('Moss'),baby=new SkyWhale('Moss','calf')
  const sibling=new SkyWhale('Moss','calf'),other=new SkyWhale('Slate','calf')
  const family=w=>[w.dots,w.crest,w.blaze,w.hue,w.flukeSpan]
  assert.deepEqual(family(adult),family(baby));assert.notDeepEqual(family(other),family(baby))
  assert.deepEqual(pose(baby,15.2),pose(sibling,15.2))
  assert.notDeepEqual(pose(adult,15.2).length,pose(sibling,15.2).length)
  for(const w of [adult,baby,sibling,other]){
    const first=pose(w,4.32)
    pose(w,6.8);assert.deepEqual(first,pose(w,4.32))
    const blink=(3.337+w.period-w.phase*2)%w.period
    w.update(blink)
    for(const eye of w.eyelids)assert(eye.bone.scale.y<.05)
    w.update(blink+.65)
    for(const eye of w.eyelids)assert.equal(eye.bone.scale.y,1)
    let triangles=0
    w.root.traverse(o=>{
      if(!o.isSkinnedMesh)return
      const {skinWeight,skinIndex}=o.geometry.attributes
      triangles+=o.geometry.index.count/3
      for(let j=0;j<skinWeight.count;j++){
        assert(skinIndex.getX(j)<w.skeleton.bones.length&&skinIndex.getY(j)<w.skeleton.bones.length)
        assert(Math.abs(skinWeight.getX(j)+skinWeight.getY(j)-1)<.000001)
      }
    })
    assert(triangles<(w.calf?40000:66000))
    w.dispose()
  }
})
