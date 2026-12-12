import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'

const url=process.env.GAME_URL||'http://localhost:3210/'
const shots=process.env.SHOTS||'/tmp/mossmere-sunless'
await mkdir(shots,{recursive:true})
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--ignore-gpu-blocklist','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle='+(process.env.ANGLE||'swiftshader'),'--disable-dev-shm-usage']
})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errors=[]
page.setDefaultTimeout(55000)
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
try{
  await visit('?seed=1234#moment=v4~96.125')
  await action('audio','.utilities')
  await action('descend','.explore')
  await action('dive','.deep-nav')
  await check('ocean','.at-sea')
  assert.equal(await page.locator('#placenames [data-act^="isle:"]').count(),6)
  await action('soundings','.deep-nav')
  await check('chart','#panel h2')
  await action('isle:whale','#panel')
  await check('leviathan','#panel [data-act="treasure:whale"]')
  await action('treasure:whale','#panel')
  await check('chart-tooth','.indoors')
  await page.locator('#panel [data-act^="soundings:hand-"]').first().click()
  await check('finder','#panel h2')
  await action('close','#panel')
  await check('vault','#roomLife')
  await action('surface','#roomNav')
  await page.keyboard.press('q')
  await action('society:ridge','#panel')
  await action('hall:ridge','#panel')
  await check('ridge','#roomLife .room-names button')
  await page.locator('#roomLife [data-act^="artisan:"]').first().click()
  await check('artisan','#panel')
  await action('close','#panel')
  await action('surface','#roomNav')
  await action('town')
  await action('dens','#panel')
  await page.locator('#panel [data-act^="den:"]').first().click()
  await check('habitat','#panel')
  await action('close','#panel')
  await page.keyboard.press('u')
  for(const width of [390,320]){
    await page.setViewportSize({width,height:810})
    await check('sea-'+width,'.at-sea')
    const positions=await page.locator('.deep-nav button:visible').evaluateAll(bs=>bs.map(b=>b.getBoundingClientRect()).map(r=>[r.x,r.right]))
    assert.equal(positions.length,5)
    assert(positions.every(([x,end])=>x>=0&&end<=width))
  }
  await action('vault','.deep-nav')
  await check('mobile-vault','.indoors')
  await page.setViewportSize({width:1280,height:760})
  await visit('?saga=sunless')
  await check('story','[data-film=next]')
  await visit('?moments=sagas&story=makers')
  await check('makers','.saga-parts')
  await visit('?scene=twilight')
  await check('supper','[data-film=library]')
  await page.locator('[data-film=audio]').click()
  await page.waitForTimeout(3400)
  assert.deepEqual(errors,[])
  console.log('Complete')
}finally{await browser.close()}
