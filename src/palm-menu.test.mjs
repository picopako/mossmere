import test from 'node:test'
import assert from 'node:assert/strict'
import {createPalmMenu,palmSample} from './palm-menu.mjs'
const y=-.34,z=-.42
const data={
 wrist:[.18,y,z],
 'middle-finger-phalanx-proximal':[.18,y,z-.07],
 'index-finger-phalanx-proximal':[.215,y,z-.065],
 'pinky-finger-phalanx-proximal':[.15,y,z-.06],
 'middle-finger-tip':[.18,y,z-.123],
 'index-finger-tip':[.215,y,z-.116],
}
const source=handedness=>({handedness,hand:new Map(Object.keys(data).map(k=>[k,k]))})
const right=source('right'),left=source('left')
const getFrame=(map,shift=0)=>({getJointPose(key){
 const v=map[key];if(!v)return null
 return {transform:{position:{x:v[0]+shift,y:v[1],z:v[2]}}}
}})
const eye={position:{x:0,y:0,z:0}}
test('palm-up classifies both hands; face-down, fists and missing joints do not open',()=>{
 const down=Object.fromEntries(Object.entries(data).map(([k,[x,y,z]])=>[k,[-x,y,z]]))
 assert.ok(palmSample(getFrame(data),right,{}).normalY>.95)
 assert.ok(palmSample(getFrame(down),left,{}).normalY>.95)
 assert.ok(palmSample(getFrame(down),right,{}).normalY<-.95)
 const fist={...data,'middle-finger-tip':[.18,y-.018,z-.06]}
 assert.equal(palmSample(getFrame(fist),right,{}).openFingers,false)
 assert.equal(palmSample(getFrame({}),right,{}),null)
})
test('countdown is one second, resets on motion/loss, and cannot repeat for a held palm',()=>{
 const g=createPalmMenu(),run=(n,frame=getFrame(data))=>g.sample(n,frame,{},[right],eye)
 assert.equal(run(0).progress,0)
 assert.equal(run(500).progress,.5)
 assert.equal(run(700,getFrame(data,.15)).progress,0)
 assert.equal(run(999,getFrame({})).anchor,null)
 assert.equal(run(1100).progress,0)
 assert.equal(run(2099).open,false)
 assert.equal(run(2100).open,true)
 assert.equal(run(3300).anchor,null)
 assert.equal(run(3500,getFrame({})).anchor,null)
 assert.equal(run(3900).anchor,null)
 const lowered=Object.fromEntries(Object.entries(data).map(([k,[x,y,z]])=>[k,[x,y-.45,z]]))
 assert.equal(run(4100,getFrame(lowered)).anchor,null)
 assert.equal(run(4200).progress,0)
 assert.equal(run(5200).open,true)
})
