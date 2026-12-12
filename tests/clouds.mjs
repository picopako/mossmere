import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const url=process.env.GAME_URL||'http://localhost:3210/'
const shots=process.env.SHOTS||'/tmp/mossmere-clouds'
await mkdir(shots,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--ignore-gpu-blocklist','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle='+(process.env.ANGLE||'swiftshader'),'--disable-dev-shm-usage']
})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.setDefaultTimeout(90000)
page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,200))}})
const action=(act,parent='')=>page.locator(parent+' [data-act="'+act+'"]:visible').first().click()
const check=async(name,selector='body')=>{
  await page.waitForSelector(selector)
  await page.waitForTimeout(550)
  await page.screenshot({path:shots+'/'+name+'.jpg',quality:91})
  assert.doesNotMatch(await page.locator('#hud').innerText(),/\b(NaN|undefined)\b/)
  assert.deepEqual(errors,[])
  console.log(name,await page.locator('body').getAttribute('class'))
}
const visit=async query=>{
  await page.goto(url+query,{waitUntil:'domcontentloaded',timeout:90000})
  if(!query.startsWith('?moments='))await page.waitForSelector('#loading',{state:'detached',timeout:90000})
}
const panel=act=>action(act,'#panel')
const screen=act=>page.locator('[data-film="'+act+'"]').first().click()
try{
 await visit('?seed=1234#moment=v4~72.25')
 await check('city','#sky-button')
 const exploreBox=await page.locator('.explore').boundingBox()
 const returnBox=await page.locator('#return-town').boundingBox()
 assert(returnBox.x>=exploreBox.x+exploreBox.width||returnBox.y>=exploreBox.y+exploreBox.height,'Return button covers part of the menu')
 await action('sky','.explore')
 await check('post','#panel .primary')
 await panel('whale')
 await check('whale','#panel')
 await panel('vista:whalesong')
 await check('song','.vista #skyNav')
 await action('viewStep:next','#vistaHead')
 await check('terrace','.vista #skyNav')
 await action('enterSanctum','#vistaNav')
 await check('temple','#roomLife [data-act="instrument:voices"]')
 await action('instrument:organ','#roomLife')
 await check('organ','#panel [data-act^="hearCall:"]')
 await page.locator('#panel [data-act^="hearCall:"]').first().click()
 await page.waitForTimeout(1500)
 assert.deepEqual(errors,[])
 await panel('close')
 await action('surface','#roomNav')
 await action('town')
 await panel('repairs')
 await check('damage','#panel')
 await panel('repairs:cottages')
 await check('home','#panel')
 assert(await page.locator('#panel [data-act^="roofMemory:"]').count())
 await panel('close')
 for(const width of [390,320]){
   await page.setViewportSize({width,height:821})
   await check('start-'+width,'#sky-button')
   assert(await page.locator('.explore button').evaluateAll(bs=>bs.every(b=>{
     const r=b.getBoundingClientRect()
     return r.left>=0&&r.right<=innerWidth
   })))
 }
 await page.setViewportSize({width:1360,height:815})
 await visit('?saga=rebuild&chapter=2&tour=0')
 await check('breach','[data-film=fate]')
 const before=await page.locator('.film-fate span').innerText()
 assert.match(before,/1 strike$/)
 await screen('fate')
 await page.waitForURL('**/*ward=1*')
 await page.waitForSelector('#loading',{state:'detached'})
 await check('safe','[data-film=fate]')
 const after=await page.locator('.film-fate span').innerText()
 assert.notEqual(before,after)
 console.log(before,after)
 await page.setViewportSize({width:390,height:820})
 await check('ward-mobile','[data-film=fate]')
 await screen('next')
 await page.waitForURL('**/*chapter=3*')
 await page.waitForSelector('#loading',{state:'detached'})
 assert.equal(new URL(page.url()).searchParams.get('ward'),'1')
 await check('ward-next','[data-film=fate]')
 await page.setViewportSize({width:1320,height:758})
 await visit('?timelapse=sky&day=72&hold=1')
 await check('lapse','#lapse')
 await page.selectOption('#lapse select','sanctum')
 await check('choir-lapse','.indoors')
 await page.selectOption('#lapse select','roof')
 await check('roof-lapse','#lapse')
 await page.selectOption('#lapse select','sky')
 await page.locator('[data-lapse=explore]').click()
 await check('free','.vista #skyNav')
 console.log('Complete')
}finally{await browser.close()}
