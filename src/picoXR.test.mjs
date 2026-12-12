import test from 'node:test'
import assert from 'node:assert/strict'
import {actionAt,actionCenter,inputPriority,swipeDirection} from './picoXR.js'

test('XR atlas maps all eight controls and rejects gutter or off-panel rays',()=>{
  assert.deepEqual(Array.from({length:8},(_,i)=>actionAt(...actionCenter(i))),[0,1,2,3,4,5,6,7])
  assert.equal(actionAt(317/1200,actionCenter(0)[1]),-1)
  assert.equal(actionAt(-.01,.4),-1)
  assert.equal(actionAt(1,.4),-1)
  assert.equal(actionAt(.2,1.01),-1)
  assert.equal(actionAt(.2,-.01),-1)
})

test('runtime and hands rank ahead of controllers; drag requires lateral motion',()=>{
  assert.equal(inputPriority({targetRayMode:'transient-pointer'}),0)
  assert.equal(inputPriority({targetRayMode:'gaze'}),0)
  assert.equal(inputPriority({targetRayMode:'tracked-pointer',hand:new Map()}),1)
  assert.equal(inputPriority({targetRayMode:'tracked-pointer'}),2)
  const origin={x:0,y:0,z:0}
  assert.equal(swipeDirection(origin,{x:.18,y:.02,z:0}),1)
  assert.equal(swipeDirection(origin,{x:-.18,y:0,z:0}),-1)
  assert.equal(swipeDirection(origin,{x:.08,y:0,z:0}),0)
  assert.equal(swipeDirection(origin,{x:.18,y:.18,z:0}),0)
  assert.equal(swipeDirection(origin,null),0)
})

import * as T from 'three'
import {attachPicoXR} from './picoXR.js'

test('XR adapter requests once from click; ray select pauses; head dwell exits and restores state',async()=>{
  const original=Object.fromEntries(['document','navigator','isSecureContext'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
  const fake={classes:new Set(),click:null}
  const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get(o,k){return o[k]??(()=>{})}})
  const body={append(){},classList:{add(k){fake.classes.add(k)},remove(k){fake.classes.delete(k)}}}
  const doc={body,createElement(tag){return {
    setAttribute(){},append(){},getContext(){return context},
    addEventListener(name,f){if(tag==='button'&&name==='click'){fake.click=f;fake.button=this}},
  }}}
  let call=null
  class Session extends EventTarget{
    inputSources=[]
    visibilityState='visible'
    async end(){renderer.xr.isPresenting=false;this.dispatchEvent(new Event('end'))}
  }
  const session=new Session()
  const xr={isSessionSupported:async()=>true,requestSession(...args){call=args;return Promise.resolve(session)}}
  Object.defineProperties(globalThis,{document:{configurable:true,value:doc},navigator:{configurable:true,value:{language:'en',xr}},isSecureContext:{configurable:true,value:true}})
  const renderer={
    shadowMap:{enabled:true},
    xr:{
      isPresenting:false,setReferenceSpaceType(){},setFramebufferScaleFactor(){},getReferenceSpace(){return {}},
      async setSession(){this.isPresenting=true},
    },
    render(scene,camera){assert.equal(camera.isPerspectiveCamera,true);assert.equal(scene.isScene,true)}
  }
  const scene=new T.Scene(), world={renderer,scene,canEnterPicoXR:()=>true}, game={speed:2,lastSpeed:2,town:{time:3,favor:80,harvestUntil:0},setSpeed(n){this.speed=n}}
  const blessings=[]
  const bless=(name)=>{blessings.push(name);game.town.favor-=40;game.town[name+'Until']=6}
  try{
    const adapter=attachPicoXR(world,game,bless)
    await Promise.resolve()
    assert.equal(fake.button.disabled,false)
    const first=fake.click()
    assert.deepEqual(call,['immersive-vr',{optionalFeatures:['hand-tracking']}])
    await fake.click()
    await first
    assert.equal(adapter.presenting,true)
    assert.equal(renderer.shadowMap.enabled,false)
    const head=new T.Matrix4()
    const transform=m=>({position:{x:0,y:0,z:0},matrix:m.toArray()})
    const frame={getViewerPose:()=>({transform:transform(head)}),getPose:()=>({transform:transform(head)})}
    adapter.frame(0,frame)
    adapter.draw()
    const card=scene.children[0].children[1]
    const aimAt=(index)=>{
      const [u,v]=actionCenter(index)
      const x=(u-.5)*1.16,dy=(v-.5)*.58
      const target=new T.Vector3(x,dy,0).applyMatrix4(card.matrixWorld).applyMatrix4(scene.children[0].matrixWorld.clone().invert())
      head.lookAt(new T.Vector3(),target,new T.Vector3(0,1,0))
    }
    aimAt(1)
    const sel=new Event('select')
    Object.assign(sel,{frame,inputSource:{targetRaySpace:{}}})
    session.dispatchEvent(sel)
    assert.equal(game.speed,0)
    session.dispatchEvent(sel)
    assert.equal(game.speed,0,'duplicate pause must not resume')
    aimAt(5)
    session.dispatchEvent(sel)
    session.dispatchEvent(sel)
    assert.deepEqual(blessings,['harvest'])
    assert.equal(game.town.favor,40)
    function fire(kind,source,eventFrame=frame){
      const event=new Event(kind)
      Object.assign(event,{frame:eventFrame,inputSource:source})
      session.dispatchEvent(event)
    }
    const pinch={targetRayMode:'transient-pointer',targetRaySpace:{}}
    aimAt(4)
    fire('selectstart',pinch)
    // Shift the apparent ray before release; the runtime's initial target is the one used.
    aimAt(6)
    fire('select',pinch,{...frame,getPose:()=>{throw Error('transient end frame lost its pose')}})
    fire('selectend',pinch)
    aimAt(3)
    fire('select',pinch)
    assert.equal(game.speed,12,'runtime pinch opens time controls and changes real simulation speed')
    aimAt(6)
    fire('select',pinch)
    aimAt(3)
    const controller={targetRayMode:'tracked-pointer',targetRaySpace:{}}
    fire('selectstart',controller)
    aimAt(6)
    fire('select',controller)
    assert.deepEqual(blessings,['harvest'],'moving aim to an active Ward button cannot cast it')
    const hand={targetRayMode:'tracked-pointer',targetRaySpace:{},hand:new Map([['wrist',{}]])}
    let wrist={x:0,y:0,z:0}
    const handFrame={...frame,getJointPose:()=>({transform:{position:wrist}})}
    aimAt(0)
    const rig=scene.children[0]
    const oldAngle=rig.rotation.y
    fire('selectstart',hand,handFrame)
    wrist={x:-.20,y:0,z:0}
    aimAt(6)
    fire('select',hand,handFrame)
    assert.deepEqual(blessings,['harvest'],'pinch drag cannot fall through into a blessing')
    assert.ok(rig.rotation.y<oldAngle,'tracked pinch drag orbits in the signed direction')
    aimAt(6)
    fire('selectstart',hand,handFrame)
    session.visibilityState='hidden'
    session.dispatchEvent(new Event('visibilitychange'))
    session.visibilityState='visible'
    session.dispatchEvent(new Event('visibilitychange'))
    fire('select',hand,handFrame)
    assert.deepEqual(blessings,['harvest'],'an input interrupted by system UI cannot fire on return')
    fire('selectstart',hand,handFrame)
    fire('select',hand,handFrame)
    assert.deepEqual(blessings,['harvest','ward'],'an intentional second pinch can cast Ward')
    aimAt(7)
    adapter.frame(10,frame)
    adapter.frame(1510,frame)
    await Promise.resolve()
    assert.equal(adapter.presenting,false)
    assert.equal(renderer.shadowMap.enabled,true)
    assert.equal(fake.classes.has('pico-xr-active'),false)
    assert.equal(fake.button.disabled,false)
    assert.equal(game.speed,12)
  }finally{
    for(const [k,v] of Object.entries(original)){if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k]}
  }
})
