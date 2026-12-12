// Exercise the gallery through its public links and controls, with a real WebGL world.
import {collection} from '../src/momentIndex.js'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const url=process.env.GAME_URL||'http://localhost:3210/'
const dir=process.env.SHOTS||'/tmp/mossmere-moments'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']})
const p=await browser.newPage({viewport:{width:1500,height:960},permissions:['clipboard-read','clipboard-write']})
p.setDefaultTimeout(135000)
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(-220))}})
const click=selector=>p.locator(selector).first().click()
const sceneReady=async()=>{await p.waitForSelector('#screening');await p.waitForSelector('#loading',{state:'detached'})}
async function photo(id){
 await p.mouse.move(1,1)
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>i.decode()))})
 await p.waitForTimeout(520);await p.screenshot({path:dir+'/'+id+'.png',animations:'disabled'});console.log('Captured',id)
}
try{
 await p.goto(url+'?moments=1',{waitUntil:'domcontentloaded'})
 await p.waitForSelector('#book-cards .bm-card')
 await photo('gallery')
 const home=await p.evaluate(()=>localStorage.getItem('mossmere.v1.1234'))
 assert(home)
 const list=p.locator('#book-cards article')
 assert.equal(await list.count(),collection.length)
 await click('[data-book=feature][data-n="1"]');await photo('lanterns')
 await click('[data-book=feature][data-n="0"]')
 await p.setViewportSize({width:390,height:844});await photo('mobile')
 assert(await p.evaluate(()=>document.querySelector('#moments').scrollWidth<=innerWidth))
 await p.setViewportSize({width:1440,height:900})
 await click('[data-genre=Magic]')
 assert(await list.count()>2&&await list.count()<collection.length)
 await p.fill('#moment-search','darkness');assert.equal(await list.count(),1)
 await click('article .bm-keep')
 await click('[data-tab=Saved]');assert.equal(await list.count(),1)
 await click('article .bm-link')
 assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),url+'?scene=eclipse')
 await click('[data-tab="Town history"]');assert(await list.count()>0);await photo('history')
 await click('[data-tab=Saved]');await photo('saved')
 if(!process.env.GALLERY_ONLY){
  await click('article .bm-open')
  await sceneReady()
  assert.equal(p.url(),url+'?scene=eclipse')
  await p.keyboard.press('Space')
  await p.waitForSelector('[data-film=toggle][aria-label=Play]')
  await photo('player')
  await click('[data-film=rate]')
  assert.equal(await p.locator('[data-film=rate]').innerText(),'2×')
  await click('[data-film=library]')
  await click('[data-book=capture]');await p.fill('#keep-name','Crown above the keep')
  await photo('compose')
  await click('#keep-form .m-gold')
  assert.equal(await list.count(),2)
  await click('article .bm-link')
  const link=await p.evaluate(()=>navigator.clipboard.readText())
  assert.match(link,/scene=visit.*lens=.*#moment=v4/)
  await click('article .bm-open');await sceneReady()
  assert.equal(await p.locator('#screening h1').textContent(),'Crown above the keep')
  await click('[data-film=explore]')
  await p.waitForSelector('#return-town:visible')
  assert.equal(await p.evaluate(()=>localStorage.getItem('mossmere.v1.1234')),home)
  await click('#return-town')
  await p.waitForSelector('#hud .explore [data-act=moments]:visible')
  await p.waitForSelector('#loading',{state:'detached'})
  await photo('town')
  await click('#hud .explore [data-act=moments]')
  await click('[data-tab=Saved]')
  assert.equal(await list.count(),2)
 }
 assert.deepEqual(errors,[])
 console.log('Gallery passed')
}finally{await browser.close()}
