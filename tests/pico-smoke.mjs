import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile,writeFile} from 'node:fs/promises'
import {chromium} from 'playwright'

const mime={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',svg:'image/svg+xml',woff2:'font/woff2',txt:'text/plain'}
const base='/mossmere/'
const server=createServer(async(req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname
  if(!path.startsWith(base)||path.includes('..')){res.writeHead(404).end();return}
  const file=path.slice(base.length)||'index.html'
  try{
    const data=await readFile(new URL('../dist/'+file,import.meta.url))
    res.writeHead(200,{'Content-Type':mime[file.split('.').at(-1)]||'application/octet-stream'});res.end(data)
  }catch{res.writeHead(404).end()}
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
const url='http://127.0.0.1:'+server.address().port+base
let browser
try{
  const doc=await fetch(url)
  assert.equal(doc.status,200)
  const html=await doc.text()
  const refs=[...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)].map(m=>m[1])
  assert.ok(refs.some(f=>f.includes('/assets/')&&f.endsWith('.js')))
  assert.ok(refs.some(f=>f.endsWith('/crest.svg')))
  for(const file of [...refs,'./moments/dawn.webp','./.nojekyll']){
    const response=await fetch(new URL(file,url))
    assert.equal(response.status,200,file)
  }
  const license=await fetch(url+'LICENSE'), notices=await fetch(url+'third-party-notices.txt')
  assert.ok((await license.text()).includes('Copyright (c) 2026 Ethan Mollick'))
  assert.ok((await notices.text()).includes('SIL OPEN FONT LICENSE'))
  console.log('PASS: static /mossmere/ Pages URLs, entry/assets, and license files')
  if(!process.env.STATIC_ONLY){
  browser=await chromium.launch({...(process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:{}),args:['--no-sandbox','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
  const desktop=await browser.newPage({viewport:{width:1280,height:720}})
  const failures=[]
  desktop.on('pageerror',e=>failures.push(e.message))
  desktop.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url())})
  await desktop.goto(url,{waitUntil:'networkidle',timeout:100000})
  await desktop.locator('#world canvas').waitFor({timeout:120000})
  await desktop.locator('#loading').waitFor({state:'detached',timeout:120000})
  assert.equal(await desktop.getByRole('button',{name:'Enter PICO Full Space'}).isDisabled(),true)
  const [w,h]=await desktop.locator('#world canvas').evaluate(c=>[c.width,c.height])
  assert.ok(w>300&&h>200)
  assert.equal(await desktop.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('mossmere.v1.'))),true)
  if(process.env.MOSSMERE_SCREENSHOT){
    await desktop.keyboard.press('Space')
    await desktop.screenshot({path:process.env.MOSSMERE_SCREENSHOT,timeout:90000})
  }
  assert.deepEqual(failures,[])
  await desktop.close()
  const rejecting=await browser.newPage({viewport:{width:1190,height:680}})
  await rejecting.addInitScript(()=>{
    const createElement=document.createElement.bind(document)
    document.createElement=(tag,...args)=>{
      const el=createElement(tag,...args)
      if(tag.toLowerCase()==='canvas') (window.mossmereCanvases??=[]).push(el)
      return el
    }
    Object.defineProperty(navigator,'xr',{configurable:true,get:()=>({
      isSessionSupported:async type=>type==='immersive-vr',
      requestSession:(type,init)=>{
        window.xrInvocation={type,init,activation:navigator.userActivation.isActive}
        return Promise.reject(new DOMException('test denial','NotAllowedError'))
      },
    })})
  })
  await rejecting.goto(url,{waitUntil:'networkidle',timeout:100000})
  await rejecting.locator('#loading').waitFor({state:'detached',timeout:120000})
  const atlas=await rejecting.evaluate(()=>{
    const c=window.mossmereCanvases.find(el=>el.width===1200&&el.height===600)
    return c?.toDataURL()
  })
  assert.ok(atlas?.startsWith('data:image/png;base64,'))
  if(process.env.MOSSMERE_ATLAS)await writeFile(process.env.MOSSMERE_ATLAS,Buffer.from(atlas.split(',')[1],'base64'))
  const enter=rejecting.getByRole('button',{name:'Enter PICO Full Space'})
  await enter.click()
  await rejecting.getByText('Could not enter Full Space. The browser game is still running.').waitFor()
  assert.deepEqual(await rejecting.evaluate(()=>window.xrInvocation),{type:'immersive-vr',init:{optionalFeatures:['hand-tracking']},activation:true})
  assert.equal(await enter.isEnabled(),true)
  assert.equal(await rejecting.locator('#world canvas').isVisible(),true)
  console.log('PASS: desktop scene and save, explicit unsupported state, activation-bound XR denial and fallback')
  }
}finally{
  await browser?.close()
  await new Promise(resolve=>server.close(resolve))
}
