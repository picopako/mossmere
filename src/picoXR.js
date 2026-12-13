import * as T from 'three'
import {createCadence} from './xrCadence.js'
import {createPalmMenu} from './palm-menu.mjs'

const UNIT = 9
const W=1200,H=600
const COLS=4,GAP=14,L=42,CELL=269,TOP=182,ROW=155,HEIGHT=131
export const MENU=8,CLOSE=9
const EXIT=7,DWELL_MS=1000,REPEAT_MS=360,SWIPE_METRES=.10
export const ATLAS_SIZE=[.88,.44], TAB_SIZE=[.19,.084], CLOSE_SIZE=[.24,.084]
const RAW_WAIT=105, PRESS_TIMEOUT=1600, ENDED_GRACE=220, CONFIRM_GUARD=300
const OPEN=.43, PINCHED=.27
const SPEEDS=[1,2,4,12]
const C = {
  en: {enter:'Enter PICO Full Space',ready:'Raise an open palm for one second. Once the Atlas appears, aim at a button for one second. If hands aren’t tracked, look down for its tab.',unsupported:'Full Space is unavailable here. You can still play in this browser.',error:'Could not enter Full Space. The browser game is still running.',pending:'Opening Full Space…',overview:'Return to the town overview before entering Full Space.',title:'Keeper’s Atlas',subtitle:'A field journal of Mossmere',hint:'Aim for 1 second; look away to hide',menu:'Atlas',close:'Close atlas',paused:'Town paused',resume:'Town resumed',harvest:'Harvest blessed',ward:'Ward raised',already:'This blessing is already active',lastStats:'Last XR session',display:'runtime',need:'Not enough favour',favor:'Favour',actions:['Turn left','Pause / play','Turn right','Look closer','Town & time','Harvest','Ward','Exit Full Space']},
  zh: {enter:'进入 PICO 全空间',ready:'抬手、掌心朝上停留 1 秒打开图册；对准按钮 1 秒触发。没追踪到手时，低头可找备用图册标签。',unsupported:'此浏览器暂不支持全空间，可以继续普通模式。',error:'未能进入全空间，普通模式仍可继续。',pending:'正在进入全空间……',overview:'请先回到小镇总览，再进入全空间。',title:'镇守者图册',subtitle:'苔泽镇的随身手记',hint:'对准按钮 1 秒；移出图册 1 秒收起',menu:'图册',close:'收起图册',paused:'小镇已暂停',resume:'小镇已继续',harvest:'已赐福丰收',ward:'已升起守护',already:'这项赐福仍然生效',lastStats:'上次全空间',display:'运行时',need:'恩惠值不足',favor:'恩惠',actions:['向左转','暂停／继续','向右转','靠近观察','镇务与时间','赐福丰收','守护小镇','退出全空间']},
}
const extra={
  en:{tools:'Town & time',back:'Back to Atlas',home:'Reset view',pop:'Residents',food:'Food',gold:'Gold',speed:'Speed',swipe:'On a turn tile, pinch and drag sideways to orbit'},
  zh:{tools:'镇务与时间',back:'回到图册',home:'恢复总览',pop:'居民',food:'粮食',gold:'金币',speed:'速度',swipe:'对准转向格，捏住后左右拖动可旋转'},
}
export function inputPriority(source){
  if(source.targetRayMode==='transient-pointer'||source.targetRayMode==='gaze')return 0
  if(source.hand)return 1
  return 2
}
export function swipeDirection(start,end){
  if(!start||!end)return 0
  const dx=end.x-start.x,dy=end.y-start.y,dz=end.z-start.z
  if(![dx,dy,dz].every(Number.isFinite)||Math.abs(dx)<SWIPE_METRES||Math.abs(dx)<1.5*Math.hypot(dy,dz))return 0
  return dx<0?-1:1
}
export function actionAt(u,v){
  const x=u*W-L,y=(1-v)*H-TOP
  if(x<0||y<0)return -1
  const col=Math.floor(x/(CELL+GAP)),row=Math.floor(y/ROW)
  if(col>=COLS||row>=2||x%(CELL+GAP)>CELL||y%ROW>HEIGHT)return -1
  return row*COLS+col
}
export function actionCenter(i){
  return [
    (L+(i%COLS)*(CELL+GAP)+CELL/2)/W,
    1-(TOP+Math.floor(i/COLS)*ROW+HEIGHT/2)/H
  ]
}
export function attachPicoXR(world,game,applyBlessing){
  const {renderer,scene}=world
  const lang=(navigator.languages?.[0]||navigator.language||'en').startsWith('zh')?'zh':'en'
  const copy=C[lang],strings=extra[lang]
  const shell=document.createElement('aside')
  shell.className='pico-xr-launch'
  const button=document.createElement('button')
  button.type='button';button.textContent=copy.enter;button.disabled=true
  const status=document.createElement('small')
  status.setAttribute('role','status');status.textContent=copy.unsupported
  const performanceStatus=document.createElement('small')
  performanceStatus.hidden=true
  shell.append(button,status,performanceStatus)
  document.body.append(shell)
  const rig=new T.Group()
  rig.scale.setScalar(UNIT)
  const camera=new T.PerspectiveCamera(60,1,.03,60)
  rig.add(camera)
  scene.add(rig)

  const cardCanvas=document.createElement('canvas')
  cardCanvas.width=W;cardCanvas.height=H
  const ctx=cardCanvas.getContext('2d')
  if(!ctx){shell.remove();return null}
  const tex=new T.CanvasTexture(cardCanvas)
  tex.colorSpace=T.SRGBColorSpace
  const paper=new T.MeshBasicMaterial({map:tex,side:T.FrontSide,transparent:true,alphaTest:.12})
  const card=new T.Mesh(new T.PlaneGeometry(...ATLAS_SIZE),paper)
  card.visible=false
  rig.add(card)
  card.name='moss-atlas'
  function makeTab(name,label,size,action){
    const canvas=document.createElement('canvas');canvas.width=480;canvas.height=168
    const ink=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas)
    texture.colorSpace=T.SRGBColorSpace
    const mesh=new T.Mesh(new T.PlaneGeometry(...size),new T.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.12}))
    mesh.name=name;mesh.visible=false;rig.add(mesh)
    let prior
    return {mesh,size,action,paint(progress=0,focus=false){
      const key=[focus,Math.min(12,Math.floor(progress*12))].join('/')
      if(key===prior)return
      prior=key;ink.clearRect(0,0,480,168)
      round(ink,8,8,464,152,34);ink.fillStyle=focus?'#f5dfaa':'#ead6a7';ink.fill();ink.strokeStyle='#765735';ink.lineWidth=8;ink.stroke()
      ink.textAlign='center';ink.fillStyle='#31473b';ink.font='bold 62px system-ui,sans-serif';ink.fillText(label,240,103,432)
      if(progress>0)arcProgress(ink,410,86,26,progress,8)
      texture.needsUpdate=true
    }}
  }
  const tab=makeTab('moss-atlas-tab',copy.menu,TAB_SIZE,MENU)
  const close=makeTab('moss-atlas-close',copy.close,CLOSE_SIZE,CLOSE)
  const pointer=new T.Mesh(new T.RingGeometry(.0035,.006,16),new T.MeshBasicMaterial({color:0xbd6129,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
  pointer.visible=false
  rig.add(pointer)
  const palm=createPalmMenu()
  const ringCanvas=document.createElement('canvas');ringCanvas.width=ringCanvas.height=128
  const ringInk=ringCanvas.getContext('2d'),ringTex=new T.CanvasTexture(ringCanvas)
  ringTex.colorSpace=T.SRGBColorSpace
  const ring=new T.Mesh(new T.PlaneGeometry(.065,.065),new T.MeshBasicMaterial({map:ringTex,transparent:true,depthWrite:false}))
  ring.visible=false;ring.name='moss-palm-countdown';rig.add(ring)
  const viewer=new T.Vector3(),heading=new T.Vector3(),right=new T.Vector3(),orient=new T.Matrix4()
  let ringStep=-1
  function drawRing(result){
    const pt=result.anchor
    ring.visible=!open&&!!pt
    if(!ring.visible)return
    ring.position.set(pt.x,pt.y+.061,pt.z)
    ring.quaternion.setFromRotationMatrix(orient.lookAt(viewer,ring.position,new T.Vector3(0,1,0)))
    const step=Math.floor(result.progress*24)
    if(step===ringStep)return
    ringStep=step
    drawProgress(ringInk,64,64,47,step/24,9)
    ringTex.needsUpdate=true
  }
  const backdrop=document.createElement('canvas')
  backdrop.width=W;backdrop.height=H
  const bg=backdrop.getContext('2d')
  const ray=new T.Raycaster(),matrix=new T.Matrix4()
  const o=new T.Vector3(),d=new T.Vector3()
  let viewerTransform=null
  let session=null,pending=false,anchored=false,look=-1,since=0,dwellLatch=-1,shadowEnabled=true
  let angle=0,near=false,home=new T.Vector3(),leaveRequested=false,page=0,open=false
  let lockUntil=-Infinity,awaySince=null,rawPending=null
  const presses=new Map(),cancelled=new WeakMap(),hands=new Map()
  let samples=null,frameStamp,observedRate
  const interrupt=()=>{samples?.interrupt();frameStamp=undefined}
  function resetInput(){
    const now=nowMs()
    for(const source of presses.keys())cancelled.set(source,now+ENDED_GRACE)
    presses.clear();hands.clear();rawPending=null;look=-1;since=0;dwellLatch=-1;awaySince=null;pointer.visible=false;ring.visible=false;palm.reset()
  }
  const lastActionAt=new Map()
  let feedback='',feedbackUntil=0,paintKey=''
  const nowMs=()=>performance.now()
  function round(c,x,y,w,h,r){
    c.beginPath()
    c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r)
    c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()
  }
  function arcProgress(c,x,y,r,p,line=5){
    c.save();c.lineWidth=line;c.lineCap='round'
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.strokeStyle='#72553675';c.stroke()
    c.beginPath();c.arc(x,y,r,-Math.PI/2,-Math.PI/2+Math.PI*2*Math.min(1,p));c.strokeStyle='#4a654a';c.stroke()
    c.restore()
  }
  function drawProgress(c,x,y,r,p,line){
    c.clearRect(0,0,x*2,y*2);c.fillStyle='#ead6a7';c.beginPath();c.arc(x,y,r+line/2,0,Math.PI*2);c.fill()
    arcProgress(c,x,y,r,p,line)
  }
  function preparePaper(){
    round(bg,8,8,W-16,H-16,33)
    const shade=bg.createLinearGradient(0,0,W,H)
    shade.addColorStop(0,'#ead6a7');shade.addColorStop(.45,'#faebc5');shade.addColorStop(1,'#dabe87')
    bg.fillStyle=shade;bg.fill();bg.save();bg.clip()
    for(let k=0;k<13;k++){
      const x=(k*293)%W,y=(k*161)%H,gr=bg.createRadialGradient(x,y,3,x,y,99+k*6)
      gr.addColorStop(0,k%3===0?'#75895830':'#a9764133');gr.addColorStop(1,'#cfab7400')
      bg.fillStyle=gr;bg.fillRect(0,0,W,H)
    }
    bg.lineWidth=4;bg.strokeStyle='#80613b';round(bg,24,24,W-48,H-48,21);bg.stroke()
    bg.lineWidth=1.5;bg.strokeStyle='#b3935c';round(bg,31,31,W-62,H-62,16);bg.stroke()
    // Hand-drawn ridgeline and chapel stamp, not an external art asset.
    bg.beginPath();bg.moveTo(812,135);bg.lineTo(883,92);bg.lineTo(936,119)
    bg.lineTo(1004,67);bg.lineTo(1090,126);bg.lineTo(1155,102);bg.stroke()
    bg.beginPath();bg.moveTo(61,144);bg.lineTo(1129,144);bg.stroke()
    bg.restore()
  }
  function glyph(c,n,x,y){
    c.save();c.translate(x,y);c.strokeStyle='#654934';c.lineWidth=4;c.lineJoin='round';c.lineCap='round'
    c.beginPath()
    if(n===0||n===2){const sign=n===0?-1:1;c.moveTo(-14*sign,0);c.lineTo(14*sign,0);c.moveTo(4*sign,-10);c.lineTo(14*sign,0);c.lineTo(4*sign,10)}
    if(n===1){c.moveTo(-6,-11);c.lineTo(-6,11);c.moveTo(6,-11);c.lineTo(6,11)}
    if(n===3){c.arc(-4,-3,10,0,Math.PI*2);c.moveTo(3,5);c.lineTo(13,15)}
    if(n===4){c.moveTo(-15,1);c.lineTo(0,-13);c.lineTo(15,1);c.moveTo(-10,-3);c.lineTo(-10,12);c.lineTo(10,12);c.lineTo(10,-3)}
    if(n===5){c.moveTo(0,15);c.lineTo(0,-15);for(const dy of [-8,0,8]){c.moveTo(0,dy);c.lineTo(-9,dy-5);c.moveTo(0,dy);c.lineTo(9,dy-5)}}
    if(n===6){c.moveTo(-12,-11);c.lineTo(12,-11);c.lineTo(10,4);c.lineTo(0,14);c.lineTo(-10,4);c.closePath()}
    if(n===7){c.moveTo(-12,-13);c.lineTo(7,-13);c.lineTo(7,13);c.lineTo(-12,13);c.closePath();c.moveTo(0,2);c.lineTo(17,2)}
    c.stroke();c.restore()
  }
  function paint(i=-1,elapsed=0,now=nowMs()){
    const message=now<feedbackUntil?feedback:page===0&&(i===0||i===2)?strings.swipe:copy.hint
    const town=game.town,favor=Math.floor(town?.favor)
    const stats=town?[town.population,town.food,town.gold].map(Math.floor):[]
    const values=[strings.pop,strings.food,strings.gold].map((label,n)=>label+' '+(Number.isFinite(stats[n])?stats[n]:'—'))
    const key=[i,Math.floor(elapsed*12),message,favor,game.speed,near,page,...(page?stats:[])].join('|')
    if(key===paintKey)return
    paintKey=key
    ctx.clearRect(0,0,W,H);ctx.drawImage(backdrop,0,0)
    ctx.fillStyle='#31473b';ctx.font='bold 54px Georgia,serif';ctx.textAlign='left';ctx.fillText(page?strings.tools:copy.title,55,87)
    ctx.fillStyle='#77563b';ctx.font='30px Georgia,serif';ctx.fillText(page?values.join('   ·   '):copy.subtitle,58,122,1080)
    if(Number.isFinite(favor)){
      ctx.textAlign='right';ctx.fillStyle='#3e5a47';ctx.font='bold 36px system-ui,sans-serif'
      ctx.fillText(copy.favor+' '+Math.floor(favor),1129,92)
    }
    for(let n=0;n<8;n++){
      const x=L+(n%COLS)*(CELL+GAP),y=TOP+Math.floor(n/COLS)*ROW
      round(ctx,x,y,CELL,HEIGHT,15)
      ctx.fillStyle=n===i?'#d5bd80':n===EXIT?'#dfba8d':'#e9d8ad';ctx.fill()
      ctx.strokeStyle=n===i?'#4a654a':'#9e8050';ctx.lineWidth=n===i?6:2;ctx.stroke()
      if(!page||n===EXIT)glyph(ctx,n,x+CELL/2,y+34)
      else if(n<4&&game.speed===SPEEDS[n]){
        ctx.fillStyle='#4a654a';ctx.beginPath();ctx.arc(x+CELL/2,y+36,8,0,Math.PI*2);ctx.fill()
      }
      const label=page?[...SPEEDS.map(n=>n+'×'),copy.actions[1],strings.home,strings.back,copy.actions[EXIT]][n]:copy.actions[n]
      ctx.textAlign='center';ctx.fillStyle='#344538';ctx.font='bold 35px system-ui,sans-serif'
      ctx.fillText(label,x+CELL/2,y+87,CELL-18)
      if(n===i&&elapsed>0)arcProgress(ctx,x+CELL-28,y+31,16,elapsed,5)
    }
    ctx.fillStyle='#465540';ctx.font='31px Georgia,serif';ctx.fillText(message,W/2,542,W-110)
    tex.needsUpdate=true
  }
  preparePaper();paint()
  function announce(message){feedback=message;feedbackUntil=nowMs()+2300}
  function moveRig(){
    const distance=near?15:21,eye=new T.Vector3(Math.sin(angle)*distance,near?8:10,Math.cos(angle)*distance)
    rig.rotation.set(0,angle,0)
    rig.position.copy(eye).sub(home.clone().multiplyScalar(UNIT).applyAxisAngle(new T.Vector3(0,1,0),angle))
    rig.updateMatrixWorld(true)
  }
  function hit(transform){
    if(!transform?.matrix)return null
    matrix.fromArray(transform.matrix).premultiply(rig.matrixWorld)
    o.setFromMatrixPosition(matrix)
    d.set(0,0,-1).transformDirection(matrix)
    ray.set(o,d)
    const targets=open?[{mesh:card,size:ATLAS_SIZE},close]:[tab]
    for(const target of targets){
      if(!target.mesh.visible)continue
      const p=ray.intersectObject(target.mesh,false)[0]
      if(p?.uv)return {target,action:target.action??actionAt(p.uv.x,p.uv.y),u:p.uv.x,v:p.uv.y}
    }
    return null
  }
  function setOpen(value,now){
    open=value;card.visible=value;close.mesh.visible=value;tab.mesh.visible=false;ring.visible=false;awaySince=value?now:null
    if(value){page=0;paint(-1,0,now)}
    pointer.visible=false;look=-1;since=0;dwellLatch=-1
    rig.updateMatrixWorld(true)
  }
  function face(mesh,eye){
    mesh.quaternion.setFromRotationMatrix(orient.lookAt(eye,mesh.position,new T.Vector3(0,1,0)))
  }
  function placeTab(pose){
    viewer.set(pose.position.x,pose.position.y,pose.position.z)
    heading.set(0,0,-1).transformDirection(matrix.fromArray(pose.matrix))
    heading.y=0;if(heading.lengthSq()<.04)heading.set(0,0,-1)
    heading.normalize()
    tab.mesh.position.copy(viewer).addScaledVector(heading,1.43)
    tab.mesh.position.y-=.61;face(tab.mesh,viewer)
  }
  function placeSurface(transform,palmPoint){
    viewer.set(transform.position.x,transform.position.y,transform.position.z)
    heading.set(0,0,-1).transformDirection(matrix.fromArray(transform.matrix))
    heading.y=0;if(heading.lengthSq()<.04)heading.set(0,0,-1)
    heading.normalize();right.set(-heading.z,0,heading.x)
    const point=palmPoint??tab.mesh.position
    const px=point.x-viewer.x,pz=point.z-viewer.z
    const depth=Math.max(.15,px*heading.x+pz*heading.z)
    const lateral=Math.max(-.53,Math.min(.53,(px*right.x+pz*right.z)/depth))
    const height=Math.max(-.72,Math.min(-.32,(point.y-viewer.y)/depth))
    card.position.copy(viewer).addScaledVector(heading,1.60).addScaledVector(right,1.40*lateral)
    card.position.y+=1.40*height;face(card,viewer)
    close.mesh.position.set(0,-.275,0).applyQuaternion(card.quaternion).add(card.position)
    close.mesh.quaternion.copy(card.quaternion)
  }
  function turn(sign){angle+=sign*Math.PI/6;moveRig()}
  function pause(){interrupt();game.setSpeed(game.speed?0:(game.lastSpeed||1));announce(game.speed?copy.resume:copy.paused)}
  function overview(){near=false;angle=0;moveRig()}
  function invoke(i,now=nowMs()){
    const key=i===EXIT?'exit':page*8+i
    if(!session||leaveRequested||i<0||now<lockUntil||now-(lastActionAt.get(key)??-Infinity)<REPEAT_MS)return false
    if((!open&&i!==MENU)||(open&&i===MENU))return false
    // One physical pinch may produce tracked-hand and system events on different sources.
    lockUntil=now+CONFIRM_GUARD;rawPending=null
    lastActionAt.set(key,now)
    if(i===look)dwellLatch=i
    if(i===MENU||i===CLOSE){if(i===MENU&&viewerTransform)placeSurface(viewerTransform);setOpen(i===MENU,now);return true}
    if(i===EXIT){leaveRequested=true;session.end().catch(()=>{leaveRequested=false});return}
    if(page){
      if(i<4){interrupt();game.setSpeed(SPEEDS[i]);announce(strings.speed+' '+SPEEDS[i]+'×')}
      if(i===4)pause()
      if(i===5)overview()
      if(i===6)page=0
      return
    }
    if(i===1){pause();return}
    if(i===0||i===2){turn(i===0?1:-1);return}
    if(i===3){near=true;moveRig();return}
    if(i===4){page=1;return}
    const power=i===5?'harvest':i===6?'ward':null
    if(power&&game.town&&applyBlessing&&!(game.town[power+'Until']>game.town.time)){
      const before=game.town.favor
      applyBlessing(power)
      announce(game.town.favor<before?copy[power]:copy.need)
    }else if(power)announce(copy.already)
  }
  function sourceHit(frame,source,ref){
    try{
      const pose=source.targetRaySpace&&frame.getPose(source.targetRaySpace,ref)
      return pose?{action:hit(pose.transform)?.action??-1}:null
    }catch{return null}
  }
  function joint(frame,source,ref,id){
    try{
      const space=source.hand?.get(id)
      return space&&frame.getJointPose?.(space,ref)?.transform.position
    }catch{return null}
  }
  const wrist=(frame,source,ref)=>joint(frame,source,ref,'wrist')
  function handSample(frame,source,ref){
    const tip=joint(frame,source,ref,'index-finger-tip'), thumbs=joint(frame,source,ref,'thumb-tip')
    const palm=wrist(frame,source,ref),middle=joint(frame,source,ref,'middle-finger-phalanx-proximal')
    if(!tip||!thumbs||!palm||!middle)return null
    const span=Math.hypot(palm.x-middle.x,palm.y-middle.y,palm.z-middle.z)
    const gap=Math.hypot(tip.x-thumbs.x,tip.y-thumbs.y,tip.z-thumbs.z)/span
    return span>=.025&&span<=.19&&Number.isFinite(gap)?gap:null
  }
  function isController(source){
    return inputPriority(source)===2 && source.targetRayMode==='tracked-pointer'
  }
  const hasHand=()=>[...hands.values()].some(h=>h.valid)
  function selectStart(event){
    const ref=renderer.xr.getReferenceSpace(),source=event.inputSource,now=nowMs()
    if(!ref||session?.visibilityState!=='visible'||(isController(source)&&hasHand()))return
    cancelled.delete(source)
    const initial=sourceHit(event.frame,source,ref)
    const mayDrag=open&&page===0&&inputPriority(source)===1&&(initial?.action===0||initial?.action===2)
    presses.set(source,{start:mayDrag?wrist(event.frame,source,ref):null,initial,page,open,now})
  }
  function selectEnd(event){
    const pressed=presses.get(event.inputSource)
    if(pressed)pressed.ended=nowMs()
  }
  function select(event){
    const ref=renderer.xr.getReferenceSpace(),source=event.inputSource,now=nowMs()
    if(!ref||session?.visibilityState!=='visible'||(cancelled.get(source)??0)>now||(isController(source)&&hasHand()))return
    const pressed=presses.get(source)
    presses.delete(source)
    if(pressed&&(pressed.page!==page||pressed.open!==open||now-pressed.now>PRESS_TIMEOUT||(pressed.ended!==undefined&&now-pressed.ended>ENDED_GRACE)))return
    const end=sourceHit(event.frame,source,ref)
    const start=pressed?.initial
    const stable=source.targetRayMode==='transient-pointer'||source.targetRayMode==='gaze'
    const action=start?(stable||!end||end.action===start.action?start.action:-1):(end?.action??-1)
    const swipe=pressed?.start?swipeDirection(pressed.start,wrist(event.frame,source,ref)):0
    invoke(swipe>0?0:swipe<0?2:action,now)
  }
  function sampleHands(now,frame,ref){
    const seen=new Set()
    for(const source of session.inputSources){
      if(!source.hand)continue
      seen.add(source)
      const gap=handSample(frame,source,ref)
      if(gap===null){
        hands.delete(source)
        if(rawPending?.source===source)rawPending=null
        continue
      }
      const h=hands.get(source)??{valid:true,armed:false,latched:false,frames:0}
      hands.set(source,h)
      if(gap>=OPEN){h.armed=true;h.latched=false;h.frames=0;continue}
      if(!h.armed||h.latched)continue
      h.frames=gap<PINCHED?h.frames+1:0
      if(h.frames<2)continue
      h.latched=true
      const aimed=sourceHit(frame,source,ref)?.action??-1
      if(aimed>=0&&!rawPending&&now>=lockUntil){
        rawPending={source,action:aimed,open,page,at:now+RAW_WAIT}
      }
    }
    for(const source of hands.keys())if(!seen.has(source))hands.delete(source)
    if(rawPending&&now>=rawPending.at){
      const p=rawPending;rawPending=null
      if(hands.has(p.source)&&p.open===open&&p.page===page){
        const h=sourceHit(frame,p.source,ref)
        if(h?.action===p.action)invoke(p.action,now)
      }
    }
  }
  function clean(){
    interrupt();resetInput()
    const last=samples?.report()
    if(last?.n>=60){
      performanceStatus.textContent=copy.lastStats+': '+last.fps.toFixed(1)+' fps · P95 '+(last.p95===null?'—':last.p95.toFixed(1)+' ms')+' · ≥50 ms: '+last.long+(observedRate?' · '+copy.display+' '+observedRate+' Hz':'')
      performanceStatus.hidden=false
    }else performanceStatus.hidden=true
    samples=null
    session=null;anchored=false;leaveRequested=false;card.visible=false;pointer.visible=false;tab.mesh.visible=false;close.mesh.visible=false;ring.visible=false;open=false
    renderer.shadowMap.enabled=shadowEnabled
    renderer.shadowMap.needsUpdate=true
    world.changed=true
    document.body.classList.remove('pico-xr-active')
    button.disabled=false;status.textContent=copy.ready
  }
  async function enter(){
    if(!world.canEnterPicoXR()){status.textContent=copy.overview;return}
    if(session||pending)return
    pending=true;button.disabled=true;status.textContent=copy.pending
    let request
    try{
      // Keep requestSession before the first await (transient activation).
      request=navigator.xr.requestSession('immersive-vr',{optionalFeatures:['hand-tracking']})
      session=await request
      shadowEnabled=renderer.shadowMap.enabled
      renderer.shadowMap.enabled=false
      samples=createCadence();frameStamp=undefined;observedRate=undefined
      session.addEventListener('end',clean,{once:true})
      session.addEventListener('visibilitychange',()=>{interrupt();resetInput();if(anchored)setOpen(false,nowMs())})
      session.addEventListener('inputsourceschange',event=>{
        for(const source of event.removed??[]){
          // A transient input can disappear immediately before its final select.
          if(inputPriority(source)!==0)presses.delete(source)
          hands.delete(source);if(rawPending?.source===source)rawPending=null
        }
      })
      session.addEventListener('selectstart',selectStart)
      session.addEventListener('selectend',selectEnd)
      session.addEventListener('select',select)
      // Conservative per-eye render budget; no dependency on eye tracking.
      renderer.xr.enabled=true
      renderer.xr.setReferenceSpaceType('local')
      renderer.xr.setFramebufferScaleFactor(.66)
      renderer.xr.setFoveation?.(.65)
      await renderer.xr.setSession(session)
      document.body.classList.add('pico-xr-active')
      const active=session
      observedRate=active?.frameRate
      if(active?.supportedFrameRates?.includes(90)&&active.updateTargetFrameRate&&active.frameRate!==90){
        active.updateTargetFrameRate(90).then(()=>{
          if(session===active)observedRate=active.frameRate
        }).catch(()=>{})
      }
    }catch(e){
      console.warn('Mossmere XR unavailable',e)
      if(session){const s=session;try{await s.end()}catch{/* cleanup below */}if(session===s)clean()}
      button.disabled=false;status.textContent=copy.error
    }finally{pending=false}
  }
  if(typeof location!=='undefined'&&new URLSearchParams(location.search).has('xrcheck')){
    // Local smoke-test state only: no hand or eye coordinates and no transmission.
    window.getMossmereXRCheck=()=>({presenting:renderer.xr.isPresenting,panel:card.visible,ring:ring.visible,page,speed:game.speed})
  }
  button.addEventListener('click',enter)
  if(globalThis.isSecureContext&&navigator.xr){
    navigator.xr.isSessionSupported('immersive-vr').then(ok=>{
      if(ok){button.disabled=false;status.textContent=copy.ready}
    }).catch(()=>{})
  }
  return {
    get presenting(){return renderer.xr.isPresenting},
    get visible(){return session?.visibilityState==='visible'},
    interrupt,
    frame(now,frame){
      const ref=renderer.xr.getReferenceSpace()
      const pose=frame&&ref&&frame.getViewerPose(ref)
      if(!session||!pose||!this.visible){interrupt();resetInput();return}
      if(game.speed)frameStamp=now
      else interrupt()
      viewerTransform=pose.transform
      const {x,y,z}=viewerTransform.position
      viewer.set(x,y,z)
      if(!anchored){
        home.set(x,y,z);angle=0;near=false;page=0;lastActionAt.clear();feedbackUntil=0;lockUntil=-Infinity;moveRig()
        placeTab(viewerTransform)
        setOpen(false,now)
        anchored=true
      }
      const palmState=palm.sample(now,frame,ref,session.inputSources,viewerTransform)
      if(!open){
        // Only show the no-hand fallback when looking down. In all paths the panel starts hidden.
        const down=viewerTransform.matrix?.[9]??0
        tab.mesh.visible=!palmState.tracked&&down>.22
        drawRing(palmState)
        if(palmState.open){
          placeSurface(viewerTransform,palmState.anchor);setOpen(true,now);return
        }
      }
      for(const [source,p] of presses)if(now-p.now>PRESS_TIMEOUT||(p.ended!==undefined&&now-p.ended>ENDED_GRACE))presses.delete(source)
      sampleHands(now,frame,ref)
      let aimed=null,priority=Infinity,gazeTransform=null
      for(const source of session.inputSources){
        if(!source.targetRaySpace||(isController(source)&&hasHand()))continue
        const rank=inputPriority(source)
        if(source.targetRayMode==='transient-pointer')continue
        try{
          const input=frame.getPose(source.targetRaySpace,ref)
          if(source.targetRayMode==='gaze'&&input?.transform)gazeTransform??=input.transform
          if(rank<priority){
            const h=hit(input?.transform)
            if(h?.action>=0){aimed=h;priority=rank}
          }
        }catch{/* Do not discard the frame when one input loses tracking. */}
      }
      // 'gaze' is the runtime's continuous ray, and can be head-derived. A transient
      // pointer is a confirmation event, never a continuous eye ray.
      const sight=hit(gazeTransform??viewerTransform)
      const action=sight?.action??-1
      if(dwellLatch!==-1&&dwellLatch!==action)dwellLatch=-1
      if(action!==look){look=action;since=now}
      const progress=action<0||dwellLatch===action?0:(now-since)/DWELL_MS
      if(open){
        if(sight){awaySince=null}
        else{
          awaySince??=now
          if(now-awaySince>=1000){setOpen(false,now);return}
        }
      }
      if(progress>=1&&now>=lockUntil){
        dwellLatch=action
        invoke(action,now)
        // Open/close and exit update visibility; don't paint stale geometry this frame.
        if(action===MENU||action===CLOSE||action===EXIT)return
      }
      const focus=sight?.action>=0?sight:aimed
      const target=focus?.target
      pointer.visible=!!target
      if(target){
        pointer.position.set((focus.u-.5)*target.size[0],(focus.v-.5)*target.size[1],.004)
        pointer.position.applyMatrix4(target.mesh.matrix)
        pointer.quaternion.copy(target.mesh.quaternion)
      }
      if(open){
        paint(focus?.action??-1,(sight?.target.mesh===card&&dwellLatch!==action)?progress:0,now)
        close.paint(action===CLOSE&&dwellLatch!==action?progress:0,focus?.action===CLOSE)
      }else if(tab.mesh.visible){tab.paint(action===MENU?progress:0,focus?.action===MENU)}
    },
    draw(){
      renderer.render(scene,camera)
      if(frameStamp!==undefined){samples?.record(frameStamp);frameStamp=undefined}
    },
  }
}
