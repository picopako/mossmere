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
import {attachPicoXR,ATLAS_SIZE} from './picoXR.js'

test('Full Space starts clear; palm-up, gaze dwell, one-second dismissal, exit and fallbacks',async()=>{
  const props=['document','navigator','isSecureContext','performance']
  const previous=Object.fromEntries(props.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]))
  let now=0
  const fake={classes:new Set(),click:null}
  const context=new Proxy({createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get(o,k){return o[k]??(()=>{})}})
  const doc={body:{append(){},classList:{add(k){fake.classes.add(k)},remove(k){fake.classes.delete(k)}}},createElement(tag){return {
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
  for(const [k,value] of Object.entries({document:doc,navigator:{language:'en',xr},isSecureContext:true,performance:{now:()=>now}})){
    Object.defineProperty(globalThis,k,{configurable:true,value})
  }
  const renderer={shadowMap:{enabled:true},xr:{isPresenting:false,setReferenceSpaceType(){},setFramebufferScaleFactor(){},getReferenceSpace(){return {}},
      async setSession(){this.isPresenting=true}},render(scene,camera){assert.equal(camera.isPerspectiveCamera,true);assert.equal(scene.isScene,true)}}
  const scene=new T.Scene(), world={renderer,scene,canEnterPicoXR:()=>true}, game={speed:2,lastSpeed:2,town:{time:3,favor:80,harvestUntil:0},setSpeed(n){this.speed=n}}
  const blessings=[]
  const bless=(name)=>{blessings.push(name);game.town.favor-=40;game.town[name+'Until']=6}
  try{
    const adapter=attachPicoXR(world,game,bless)
    await Promise.resolve()
    assert.equal(fake.button.disabled,false)
    const entered=fake.click()
    assert.deepEqual(call,['immersive-vr',{optionalFeatures:['hand-tracking']}])
    await fake.click();await entered
    assert.equal(adapter.presenting,true)
    assert.equal(renderer.shadowMap.enabled,false)
    const eye=new T.Vector3(),up=new T.Vector3(0,1,0),head=new T.Matrix4(),gaze=new T.Matrix4(),pointer=new T.Matrix4()
    const tf=m=>({position:eye,matrix:m.toArray()})
    const rig=scene.children[0],card=rig.getObjectByName('moss-atlas'),tab=rig.getObjectByName('moss-atlas-tab'),ring=rig.getObjectByName('moss-palm-countdown')
    const aim=(matrix,mesh,u=.5,v=.5,size=ATLAS_SIZE)=>{
      mesh.updateMatrix()
      const target=new T.Vector3((u-.5)*size[0],(v-.5)*size[1],0).applyMatrix4(mesh.matrix)
      matrix.lookAt(eye,target,up)
    }
    const at=(matrix,i)=>aim(matrix,card,...actionCenter(i))
    const miss=(matrix)=>matrix.identity()
    const raw={
      wrist:[.18,-.34,-.42],
      'middle-finger-phalanx-proximal':[.18,-.34,-.49],
      'index-finger-phalanx-proximal':[.215,-.34,-.485],
      'pinky-finger-phalanx-proximal':[.15,-.34,-.48],
      'middle-finger-tip':[.18,-.34,-.543],
      'index-finger-tip':[.215,-.34,-.536],
      'thumb-tip':[.27,-.34,-.52],
    }
    let lower=false, pinch=false, lost=false
    const handSpace={}
    const hand={targetRayMode:'tracked-pointer',targetRaySpace:handSpace,handedness:'right',hand:new Map(Object.keys(raw).map(k=>[k,k]))}
    const gazeSpace={},continuous={targetRayMode:'gaze',targetRaySpace:gazeSpace}
    const transient={targetRayMode:'transient-pointer',targetRaySpace:{}}
    const controller={targetRayMode:'tracked-pointer',targetRaySpace:{}}
    const frame={getViewerPose:()=>({transform:tf(head)}),getPose:(space)=>({transform:tf(space===gazeSpace?gaze:pointer)}),getJointPose(key){
      if(lost||!raw[key])return null
      const [x,y,z]=pinch&&key==='thumb-tip'?raw['index-finger-tip']:raw[key]
      return {transform:{position:{x,y:y-(lower?.45:0),z}}}
    }}
    const step=t=>{now=t;adapter.frame(t,frame);adapter.draw()}
    const fire=(kind,source,eventFrame=frame)=>{
      const e=new Event(kind)
      Object.assign(e,{frame:eventFrame,inputSource:source})
      session.dispatchEvent(e)
    }
    step(0)
    assert.equal(card.visible,false);assert.equal(tab.visible,false);assert.equal(ring.visible,false)
    session.inputSources=[hand,continuous]
    step(10);step(510);assert.equal(card.visible,false);assert.equal(ring.visible,true)
    lost=true;step(600);assert.equal(ring.visible,false)
    lost=false;step(700);step(1699);assert.equal(card.visible,false)
    step(1700);assert.equal(card.visible,true);assert.equal(ring.visible,false)
    at(gaze,1);at(pointer,5);miss(head)
    step(1720);step(2719);assert.equal(game.speed,2,'not before full second')
    step(2720);assert.equal(game.speed,0)
    step(4000);assert.equal(game.speed,0,'cannot repeat while still aimed')
    aim(gaze,card,.5,.5);step(4001);step(5200);assert.equal(card.visible,true,'inside panel gutter keeps it open')
    at(gaze,5);step(5210);at(gaze,6);step(5800);step(6799);assert.deepEqual(blessings,[])
    step(6800);assert.deepEqual(blessings,['ward'],'new target starts its own timer')
    miss(gaze);at(head,1);step(6810);step(7809);assert.equal(card.visible,true)
    step(7810);assert.equal(card.visible,false,'valid runtime gaze is preferred even when head points inside')
    step(8880);assert.equal(card.visible,false,'held palm cannot re-open a dismissed panel')
    lower=true;step(8900);lower=false;step(9000);step(10000);assert.equal(card.visible,true)
    at(gaze,4);at(pointer,4);step(10050)
    fire('selectstart',transient);fire('selectend',transient);at(pointer,6)
    fire('select',transient,{...frame,getPose(){return null}})
    at(pointer,3);at(gaze,3);step(10400)
    fire('select',controller);assert.equal(game.speed,0,'controllers cannot take over a tracked idle hand')
    fire('select',transient);assert.equal(game.speed,12,'select-only system action reaches time controls')
    at(gaze,6);step(10800);step(11800)
    at(pointer,5);at(gaze,5);step(12150);pinch=true
    step(12160);step(12176);step(12282);assert.deepEqual(blessings,['ward','harvest'],'tracked joints work without a native select event')
    fire('select',transient);assert.deepEqual(blessings,['ward','harvest'],'duplicate native select after raw action does not recast')
    pinch=false;at(gaze,7);step(12590);step(13589);assert.equal(adapter.presenting,true)
    step(13590);await Promise.resolve()
    assert.equal(adapter.presenting,false);assert.equal(renderer.shadowMap.enabled,true)
    assert.equal(fake.classes.has('pico-xr-active'),false);assert.equal(fake.button.disabled,false)
    await fake.click();session.inputSources=[];miss(head);step(14000)
    aim(head,tab,.5,.5,[.19,.084]);step(14001);assert.equal(tab.visible,true)
    step(15001);assert.equal(card.visible,true,'fallback when hands are unavailable')
    session.visibilityState='hidden';session.dispatchEvent(new Event('visibilitychange'))
    assert.equal(card.visible,false);assert.equal(ring.visible,false)
    session.visibilityState='visible';session.dispatchEvent(new Event('visibilitychange'))
    await session.end()
  }finally{
    for(const [k,v] of Object.entries(previous)){if(v)Object.defineProperty(globalThis,k,v);else delete globalThis[k]}
  }
})
