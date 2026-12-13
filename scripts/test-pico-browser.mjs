import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {chromium} from 'playwright'
const root='/mossmere/'
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'}
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname
  if(!path.startsWith(root))return res.writeHead(404).end()
  const name=path.slice(root.length)||'index.html'
  try{const bytes=await readFile(new URL('../dist/'+name,import.meta.url));res.writeHead(200,{'Content-Type':types[extname(name)]||'application/octet-stream'}).end(bytes)}
  catch{res.writeHead(404).end()}
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const address='http://127.0.0.1:'+server.address().port+root+'?xrcheck=1'
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
 const page=await browser.newPage({viewport:{width:960,height:640}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 await page.addInitScript(()=>{
   const p=WebGL2RenderingContext.prototype,v=p.viewport
   window.eyes={left:0,right:0}
   p.viewport=function(x,y,w,h){
     if(w===320&&h===360){if(x===0)window.eyes.left++;if(x===320)window.eyes.right++}
     return v.call(this,x,y,w,h)
   }
   p.makeXRCompatible=async()=>{}
   Object.defineProperty(window,'XRWebGLBinding',{value:undefined})
   Object.defineProperty(window,'XRWebGLLayer',{value:class{
     framebufferWidth=640;framebufferHeight=360;framebuffer=null;ignoreDepthValues=true;fixedFoveation=0
     getViewport(view){return {x:view.eye==='left'?0:320,y:0,width:320,height:360}}
   }})
   const tf=(x=0,y=0,z=0)=>({
     position:{x,y,z},orientation:{x:0,y:0,z:0,w:1},
     matrix:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]),
     inverse:{matrix:new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1])},
   })
   const aim=(x,y,z)=>{
     const t=tf(),n=Math.hypot(x,y,z)
     t.matrix[8]=-x/n;t.matrix[9]=-y/n;t.matrix[10]=-z/n;return t
   }
   const eye=(eye,x)=>({eye,transform:tf(x),projectionMatrix:new Float32Array([1.11,0,0,0,0,1.1,0,0,x,0,-1.002,-1,0,0,-.2,0])})
   const viewer={transform:tf(),views:[eye('left',-.032),eye('right',.032)]}
   const handPoints={wrist:[0,-.26,-.55],'middle-finger-phalanx-proximal':[0,-.26,-.62],
    'index-finger-phalanx-proximal':[.034,-.26,-.61],'pinky-finger-phalanx-proximal':[-.03,-.26,-.61],
    'middle-finger-tip':[0,-.26,-.675],'index-finger-tip':[.035,-.26,-.67],'thumb-tip':[.09,-.26,-.61]}
   window.petInput={palm:false,drop:0,lowered:false,direction:[0,0,-1]}
   const xrHand={handedness:'right',targetRayMode:'tracked-pointer',targetRaySpace:1,hand:new Map(Object.keys(handPoints).map(j=>[j,j]))}
   const gaze={targetRayMode:'gaze',targetRaySpace:2}
   const frame={getViewerPose:()=>viewer,getPose:k=>({transform:k===2?aim(...window.petInput.direction):tf()}),
     getJointPose(key){const p=handPoints[key],s=window.petInput;if(s.drop>0&&key==='wrist')s.lowered=true;return s.palm&&p?{transform:tf(p[0],p[1]-s.drop,p[2])}:null}}
   let current
   class XR extends EventTarget{
     ended=false;visibilityState='visible';renderState={};inputSources=[xrHand,gaze];environmentBlendMode='opaque';frameRate=90
     updateRenderState(s){Object.assign(this.renderState,s)}
     async requestReferenceSpace(){return new EventTarget()}
     requestAnimationFrame(f){return this.ended?0:requestAnimationFrame(t=>{if(!this.ended)f(t,frame)})}
     cancelAnimationFrame(id){cancelAnimationFrame(id)}
     async end(){this.ended=true;this.dispatchEvent(new Event('end'))}
   }
   Object.defineProperty(navigator,'xr',{value:{async isSessionSupported(){return true},requestSession(mode,opts){window.xrRequest={mode,opts,active:navigator.userActivation.isActive};current=new XR();return Promise.resolve(current)}}})
 })
 await page.goto(address,{waitUntil:'load'})
 const launch=page.getByRole('button',{name:'Enter PICO Full Space'})
 await launch.click({timeout:30000})
 await page.waitForFunction(()=>window.getMossmereXRCheck?.().presenting&&window.eyes.left&&window.eyes.right)
 assert.equal(await page.evaluate(()=>window.getMossmereXRCheck().panel),false)
 assert.equal(await page.evaluate(()=>window.getMossmereXRCheck().ring),false)
 assert.deepEqual(await page.evaluate(()=>window.xrRequest),{mode:'immersive-vr',opts:{optionalFeatures:['hand-tracking']},active:true})
 await page.evaluate(()=>{window.petInput.palm=true})
 await page.waitForFunction(()=>window.getMossmereXRCheck().ring)
 await page.waitForFunction(()=>window.getMossmereXRCheck().panel)
 await page.waitForFunction(()=>!window.getMossmereXRCheck().panel)
 await page.waitForFunction(()=>!window.getMossmereXRCheck().ring)
 await page.evaluate(()=>{window.petInput.drop=.48})
 await page.waitForFunction(()=>window.petInput.lowered)
 await page.evaluate(()=>{window.petInput.drop=0;window.petInput.direction=[.312,-.692,-1.573]})
 await page.waitForFunction(()=>window.getMossmereXRCheck().panel)
 await page.waitForFunction(()=>!window.getMossmereXRCheck().presenting)
 await launch.waitFor()
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({productionSubpath:root,views:await page.evaluate(()=>window.eyes),clearStart:true,palmRing:true,opened:true,autoHide:true,dwellExit:true,errors}))
}finally{await browser?.close();await new Promise(r=>server.close(r))}
