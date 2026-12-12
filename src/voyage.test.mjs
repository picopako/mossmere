import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Scene,Vector3} from 'three'
import {createTown} from './sim.js'
import {Fleet,voyage} from './fleet.js'
import {replay} from './memories.js'
import {plan} from './valley.js'

function approach(town){
  const scene=new Scene(),map=plan(town.seed)
  const fleet=new Fleet(scene,map,town)
  return {town,fleet,map,vistas:{camera:new PerspectiveCamera()}}
}

test('The voyage lens frames the hull and sails from the outer bay to the berth',()=>{
  const town=createTown('1234','Mossmere'),w=approach(town)
  const [redwake,sloop,cog]=town.harbour.ships
  const camera=w.vistas.camera
  const point=new Vector3()
  for(const ship of [redwake,sloop,cog]){
    for(const phase of ['inbound','docked','outbound']){
      ship.phase=phase
      for(let i=0;i<=20;i++){
        if(phase==='docked'&&i>0)break
        ship.progress=i/20
        const before=town.rng
        w.fleet.update(i/4,0,town)
        const {body}=w.fleet.models.get(ship.id)
        body.updateWorldMatrix(true,true)
        for(const aspect of [16/9,390/844]){
          camera.aspect=aspect
          const lens=voyage(w,ship.id)
          assert.ok(lens.name.includes(ship.captain.name))
          camera.fov=lens.fov*(aspect<1?1.49:1)
          camera.position.copy(lens.from);camera.lookAt(lens.at)
          camera.updateProjectionMatrix();camera.updateMatrixWorld()
          for(const mesh of body.children){
            const pos=mesh.geometry.attributes.position
            for(let j=0;j<pos.count;j+=29){
              point.fromBufferAttribute(pos,j).applyMatrix4(mesh.matrixWorld).project(camera)
              assert.ok(Math.abs(point.x)<1&&Math.abs(point.y)<1,`${ship.name} ${phase} ${i} ${point.toArray()}`)
            }
          }
          assert.equal(before,town.rng)
        }
      }
    }
    ship.phase='away'
    w.fleet.update(6,0,town)
    assert.equal(voyage(w,ship.id),null)
  }
  assert.equal(voyage(w,'missing'),null)
  w.fleet.dispose()
})

test('The featured visit is reproducible and retains the captain and the cargo',()=>{
  const t=replay('1234','Mossmere','v4~91.025')
  const w=approach(t),before=JSON.stringify(t)
  const view=voyage(w,'sail-1')
  assert.equal(view.name,'Redwake · Captain Dara Flint')
  assert.equal(t.harbour.ships[0].phase,'inbound')
  assert.equal(JSON.stringify(t),before)
  w.fleet.dispose()
})
