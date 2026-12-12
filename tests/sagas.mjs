import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const base=process.env.GAME_URL||'http://localhost:3210/'
const out=process.env.SHOTS||'/tmp/m42-gallery'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']})
const p=await browser.newPage({viewport:{width:1480,height:960},permissions:['clipboard-read','clipboard-write']})
p.setDefaultTimeout(135000)
const errors=[]
p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,170))}})
const tap=s=>p.locator(s).first().click()
const shot=async name=>{
 await p.mouse.move(1,1)
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight&&i.getBoundingClientRect().width).map(i=>i.decode()))})
 await p.waitForTimeout(390);await p.screenshot({path:out+'/'+name+'.png',animations:'disabled'})
 const extra=await p.evaluate(()=>document.querySelector('#moments').scrollWidth-innerWidth)
 console.log(name,extra);assert(extra<=0,'horizontal overflow')
}
try{
 await p.goto(base+'?moments=sagas')
 await p.waitForSelector('#years-range');await shot('valley')
 const home=await p.evaluate(()=>localStorage.getItem('mossmere.v1.1234'))
 assert.equal(await p.locator('.saga-parts li').count(),6)
 const r=await p.locator('#years-range').boundingBox()
 await p.mouse.click(r.x+r.width*.71,r.y+r.height*.5)
 assert(Math.abs(+await p.locator('#years-range').inputValue()-70)<3)
 await tap('[data-book=year][data-n="5"]');assert.match(await p.locator('#later-year').textContent(),/Year 3/)
 await tap('[data-book=saga][data-id=rebuild]')
 await shot('willow')
 for(const [i,name] of ['dusk','roof','noon','slate','light','town'].entries()){
  await tap('[data-book=year][data-n="'+i+'"]')
  assert.equal(await p.locator('.year-glass img').first().getAttribute('src'),'/moments/kept'+name+'.webp')
  await p.locator('.year-glass img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())))
 }
 assert(Math.abs(+await p.locator("#years-range").inputValue()-70)<3)
 assert.deepEqual(await p.locator('.years-stats b').allTextContents(),['68','907','76','1361'])
 await p.locator('#years-range').press('Home')
 assert.equal(await p.locator('#years-range').inputValue(),'2')
 await p.locator('#years-range').press('End')
 assert.equal(await p.locator('#years-range').inputValue(),'98')
 await p.locator('#years-range').press('Home')
 for(let i=0;i<5;i++)await p.locator('#years-range').press('PageUp')
 await p.setViewportSize({width:320,height:840});await shot('willow-mobile')
 await p.setViewportSize({width:1480,height:960});await shot('willow-future')
 await tap('[data-book=saga][data-id=verse]');await shot('verse')
 assert.equal(await p.locator('.saga-parts li').count(),7)
 await tap('[data-book=shareSaga]')
 assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),base+'?saga=verse')
 await tap('.saga-parts li:nth-child(4) .bm-keep')
 await tap('[data-tab=Saved]');assert.equal(await p.locator('article').count(),1)
 await tap('[data-tab=Sagas]')
 await p.setViewportSize({width:390,height:844});await shot('verse-mobile')
 await tap('[data-book=saga][data-id=years]');await shot('valley-mobile')
 await p.setViewportSize({width:1440,height:900});await tap('[data-tab=Discover]');await shot('discover')
 await tap('[data-tab=Sagas]');await tap('[data-book=saga][data-id=skies]');await shot('skies')
 if(!process.env.GALLERY_ONLY){
  await tap('[data-book=saga][data-id=verse]');await tap('.saga-parts li:nth-child(4) .saga-chapter')
  await p.waitForSelector('#screening');await p.keyboard.press('Space')
  await p.waitForSelector('[data-film=toggle][aria-label="Play"]')
  await p.waitForSelector('#loading',{state:'detached'})
  assert.match(p.url(),/saga=verse&chapter=4/)
  assert.match(await p.locator('#screening h1').innerText(),/chapel/)
  await shot('vows-film')
  await tap('[data-film=library]')
  assert.equal(await p.locator('.saga-story .m-gold').innerText(),'Resume saga')
  assert.equal(await p.evaluate(()=>localStorage.getItem('mossmere.v1.1234')),home)
 }
 assert.deepEqual(errors,[])
 console.log('Saga gallery passed')
}finally{await browser.close()}
