// Let a real-time tour finish two acts on a portrait viewport.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const url=process.env.GAME_URL||'http://localhost:3210/'
const dir=process.env.SHOTS||'/tmp/mossmere-moments'
await mkdir(dir,{recursive:true})
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']})
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
p.setDefaultTimeout(170000)
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,160))}})
async function capture(name){
 await p.waitForSelector('#loading',{state:'detached'})
 await p.screenshot({path:dir+'/'+name+'.png'})
 console.log('Captured',name,p.url())
 const overflow=await p.evaluate(()=>[...document.querySelectorAll('#screening button:not([hidden])')].filter(b=>b.getBoundingClientRect().right>innerWidth+1).map(b=>b.title))
 assert.deepEqual(overflow,[])
}
try{
 await p.goto(url+'?scene=clock&tour=1',{waitUntil:'domcontentloaded'})
 await p.waitForSelector('[data-film=tour][aria-pressed=true]')
 await capture('noon')
 await p.waitForURL(url+'?scene=harbour&tour=1',{waitUntil:'domcontentloaded'})
 await p.locator('[data-film=tour]').tap()
 await p.waitForSelector('[data-film=tour][aria-pressed=false]')
 await capture('sailing')
 await p.waitForSelector('.film-next')
 assert.equal(await p.locator('#film-time').innerText(),'0:14 / 0:14')
 await capture('next-up')
 await p.locator('[data-film=explore]').tap()
 await p.waitForSelector('#post [data-act=moments]:visible')
 await capture('ship-hud')
 await p.locator('#post [data-act=moments]').tap()
 await p.waitForSelector('#moments[open]')
 assert.deepEqual(errors,[])
 console.log('Autoplay, end frame, phone controls and camera passed')
}finally{await b.close()}
