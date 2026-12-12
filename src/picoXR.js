import * as T from 'three'
import {createCadence} from './xrCadence.js'

const UNIT = 9
const W=1200,H=600
const COLS=4,GAP=14,L=42,CELL=269,TOP=182,ROW=155,HEIGHT=131
const EXIT=7,DWELL_MS=1500,REPEAT_MS=360
const C = {
  en: {enter:'Enter PICO Full Space',ready:'Look down at the panel. Point and pinch or pull the trigger. To exit without hands, look at Exit and hold.',unsupported:'Full Space is unavailable here. You can still play in this browser.',error:'Could not enter Full Space. The browser game is still running.',pending:'Opening Full Space…',overview:'Return to the town overview before entering Full Space.',title:'Keeper’s Atlas',subtitle:'A field journal of Mossmere',hint:'Point & pinch or pull the trigger',paused:'Town paused',resume:'Town resumed',harvest:'Harvest blessed',ward:'Ward raised',already:'This blessing is already active',lastStats:'Last XR session',display:'runtime',need:'Not enough favour',favor:'Favour',actions:['Turn left','Pause / play','Turn right','Look closer','Overview','Harvest','Ward','Exit']},
  zh: {enter:'进入 PICO 全空间',ready:'低头找到面板，指向后捏合或扣扳机。也可以凝视「退出」并停留。',unsupported:'此浏览器暂不支持全空间，可以继续普通模式。',error:'未能进入全空间，普通模式仍可继续。',pending:'正在进入全空间……',overview:'请先回到小镇总览，再进入全空间。',title:'镇守者图册',subtitle:'苔泽镇的随身手记',hint:'指向后捏合，或扣动扳机',paused:'小镇已暂停',resume:'小镇已继续',harvest:'已赐福丰收',ward:'已升起守护',already:'这项赐福仍然生效',lastStats:'上次全空间',display:'运行时',need:'恩惠值不足',favor:'恩惠',actions:['向左转','暂停／继续','向右转','靠近观察','回到总览','赐福丰收','守护小镇','退出']},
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
  const copy=(navigator.languages?.[0]||navigator.language||'en').startsWith('zh')?C.zh:C.en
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
  const card=new T.Mesh(new T.PlaneGeometry(1.16,.58),paper)
  card.visible=false
  rig.add(card)
  const pointer=new T.Mesh(new T.RingGeometry(.006,.012,20),new T.MeshBasicMaterial({color:0xe5a159}))
  pointer.visible=false
  card.add(pointer)
  const backdrop=document.createElement('canvas')
  backdrop.width=W;backdrop.height=H
  const bg=backdrop.getContext('2d')
  const ray=new T.Raycaster(),matrix=new T.Matrix4()
  const o=new T.Vector3(),d=new T.Vector3()
  let session=null,pending=false,anchored=false,look=-1,since=0,shadowEnabled=true
  let angle=0,near=false,home=new T.Vector3(),leaveRequested=false
  let samples=null,frameStamp,observedRate
  const interrupt=()=>{samples?.interrupt();frameStamp=undefined}
  const lastActionAt=new Map()
  let feedback='',feedbackUntil=0,paintKey=''
  const nowMs=()=>performance.now()
  function round(c,x,y,w,h,r){
    c.beginPath()
    c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r)
    c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()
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
    const message=now<feedbackUntil?feedback:copy.hint
    const favor=game.town?.favor
    const key=[i,Math.floor(elapsed*12),message,favor,game.speed,near].join('|')
    if(key===paintKey)return
    paintKey=key
    ctx.clearRect(0,0,W,H);ctx.drawImage(backdrop,0,0)
    ctx.fillStyle='#31473b';ctx.font='bold 54px Georgia,serif';ctx.textAlign='left';ctx.fillText(copy.title,55,87)
    ctx.fillStyle='#77563b';ctx.font='30px Georgia,serif';ctx.fillText(copy.subtitle,58,122)
    if(Number.isFinite(favor)){
      ctx.textAlign='right';ctx.fillStyle='#3e5a47';ctx.font='bold 36px system-ui,sans-serif'
      ctx.fillText(copy.favor+' '+Math.floor(favor),1129,92)
    }
    for(let n=0;n<8;n++){
      const x=L+(n%COLS)*(CELL+GAP),y=TOP+Math.floor(n/COLS)*ROW
      round(ctx,x,y,CELL,HEIGHT,15)
      ctx.fillStyle=n===i?'#d5bd80':n===EXIT?'#dfba8d':'#e9d8ad';ctx.fill()
      ctx.strokeStyle=n===i?'#4a654a':'#9e8050';ctx.lineWidth=n===i?6:2;ctx.stroke()
      glyph(ctx,n,x+CELL/2,y+34)
      ctx.textAlign='center';ctx.fillStyle='#344538';ctx.font='bold 35px system-ui,sans-serif'
      ctx.fillText(copy.actions[n],x+CELL/2,y+87,CELL-18)
      if(n===EXIT&&i===EXIT&&elapsed>0){ctx.fillStyle='#8a5038';ctx.fillRect(x+14,y+HEIGHT-12,(CELL-28)*Math.min(1,elapsed),5)}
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
    if(!transform||!card.visible)return null
    matrix.fromArray(transform.matrix).premultiply(rig.matrixWorld)
    o.setFromMatrixPosition(matrix)
    d.set(0,0,-1).transformDirection(matrix)
    ray.set(o,d)
    const p=ray.intersectObject(card,false)[0]
    return p?.uv?{action:actionAt(p.uv.x,p.uv.y),u:p.uv.x,v:p.uv.y}:null
  }
  function invoke(i,now=nowMs()){
    if(!session||leaveRequested||i<0||now-(lastActionAt.get(i)??-Infinity)<REPEAT_MS)return
    lastActionAt.set(i,now)
    if(i===EXIT){leaveRequested=true;session.end().catch(()=>{leaveRequested=false});return}
    if(i===1){interrupt();game.setSpeed(game.speed?0:(game.lastSpeed||1));announce(game.speed?copy.resume:copy.paused);return}
    if(i===0||i===2){angle+=(i===0?1:-1)*Math.PI/6;moveRig();return}
    if(i===3){near=true;moveRig();return}
    if(i===4){near=false;angle=0;moveRig();return}
    const power=i===5?'harvest':i===6?'ward':null
    if(power&&game.town&&applyBlessing&&!(game.town[power+'Until']>game.town.time)){
      const before=game.town.favor
      applyBlessing(power)
      announce(game.town.favor<before?copy[power]:copy.need)
    }else if(power)announce(copy.already)
  }
  function select(event){
    const ref=renderer.xr.getReferenceSpace()
    if(!ref||session?.visibilityState==='hidden')return
    try{
      const pose=event.frame.getPose(event.inputSource.targetRaySpace,ref)
      invoke(hit(pose?.transform)?.action??-1)
    }catch{/* a session that is ending can invalidate the input frame */}
  }
  function clean(){
    interrupt()
    const last=samples?.report()
    if(last?.n>=60){
      performanceStatus.textContent=copy.lastStats+': '+last.fps.toFixed(1)+' fps · P95 '+(last.p95===null?'—':last.p95.toFixed(1)+' ms')+' · ≥50 ms: '+last.long+(observedRate?' · '+copy.display+' '+observedRate+' Hz':'')
      performanceStatus.hidden=false
    }else performanceStatus.hidden=true
    samples=null
    session=null;anchored=false;leaveRequested=false;card.visible=false;pointer.visible=false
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
      session.addEventListener('visibilitychange',interrupt)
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
      if(!session||!pose||!this.visible){interrupt();look=-1;since=0;pointer.visible=false;return}
      if(game.speed)frameStamp=now
      else interrupt()
      if(!anchored){
        const {x,y,z}=pose.transform.position
        home.set(x,y,z);angle=0;near=false;lastActionAt.clear();feedbackUntil=0;moveRig()
        card.position.copy(home).add(new T.Vector3(0,-.46,-1.31))
        card.rotation.set(-.27,0,0);card.visible=true
        rig.updateMatrixWorld(true)
        anchored=true;look=-1
      }
      let aimed=null
      for(const source of session.inputSources){
        if(source.targetRayMode==='gaze')continue
        const input=frame.getPose(source.targetRaySpace,ref)
        const h=hit(input?.transform)
        if(h&&(!aimed||aimed.action<0))aimed=h
      }
      const gaze=hit(pose.transform)
      const gazeAction=gaze?.action??-1
      if(gazeAction!==look){look=gazeAction;since=now}
      const progress=gazeAction===EXIT?(now-since)/DWELL_MS:0
      if(progress>=1)invoke(EXIT)
      const focus=aimed??(gazeAction===EXIT?gaze:null)
      pointer.visible=!!focus
      if(focus)pointer.position.set((focus.u-.5)*1.16,(focus.v-.5)*.58,.003)
      paint(gazeAction===EXIT&&progress>0?EXIT:focus?.action??-1,progress)
    },
    draw(){
      renderer.render(scene,camera)
      if(frameStamp!==undefined){samples?.record(frameStamp);frameStamp=undefined}
    },
  }
}
