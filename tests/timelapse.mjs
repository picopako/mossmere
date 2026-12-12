// Run against the built game, with the same URL and browser options as sagas.mjs.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'

const base=process.env.GAME_URL||'http://localhost:3210/'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
page.setDefaultTimeout(120000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const click=selector=>page.locator(selector).first().click()
try{
  await page.goto(base+'?moments=sagas&story=tavern')
  await page.waitForSelector('#years-range')
  const saved=()=>page.evaluate(()=>localStorage.getItem('mossmere.v1.1234'))
  const initial=await saved()
  for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:width>600?930:844})
    await click('[data-book=saga][data-id=years]')
    await click('[data-book=year][data-n="5"]')
    for(const id of ['tavern','hearth','crossings','magic']){
      await click('[data-book=saga][data-id='+id+']')
      assert.equal(await page.locator('.saga-parts ol li').count(),4)
      if(id!=='magic'){
        await click('[data-book=year][data-n="3"]')
        assert.match(await page.locator('#later-year').innerText(),/Year 4/)
        assert(!(await page.locator('.years-stats').innerText()).includes('undefined'))
      }
      assert(await page.evaluate(()=>document.querySelector('#moments').scrollWidth<=innerWidth))
    }
  }
  await page.setViewportSize({width:1280,height:720})
  await click('[data-book=begin][data-n="0"]')
  await page.waitForSelector('#screening')
  await page.waitForSelector('#loading',{state:'detached'})
  assert(page.url().includes('saga=magic'))
  await page.goto(base+'?timelapse=inn&day=52&hold=1')
  await page.waitForSelector('#lapse')
  await page.waitForSelector('#loading',{state:'detached'})
  const caption=()=>page.locator('.lapse-label strong').innerText()
  assert.equal(await caption(),'Music room')
  await click('[data-day="144"]')
  assert.equal(await caption(),'Grand gathering hall')
  await click('[data-place=depths]')
  assert.equal(await caption(),'7 of 7 halls explored')
  await click('[data-lapse=explore]')
  await page.waitForSelector('#lapse',{state:'detached'})
  assert(page.url().includes('view=depths#moment=v4~144.125'))
  assert.equal(await saved(),initial)
  assert.deepEqual(errors,[])
}finally{await browser.close()}
