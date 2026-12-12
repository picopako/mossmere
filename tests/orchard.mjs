// Exercise the orchard from a public chapter link, including jumping back
// from the household ledger to a close view in the 3D world.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdir} from 'node:fs/promises'
const base=process.env.GAME_URL||'http://localhost:3210/'
const dir=process.env.SHOTS||'/tmp/m42-orchard'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']})
const p=await browser.newPage({viewport:{width:1360,height:850}})
p.setDefaultTimeout(150000)
const errors=[]
p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,170))})
const click=a=>p.locator('[data-act="'+a+'"]:visible').first().click()
const shot=async name=>{
 await p.mouse.move(1,1)
 await p.evaluate(()=>document.fonts.ready)
 await p.screenshot({path:dir+'/'+name+'.png',animations:'disabled'})
 console.log('Captured',name)
}
try{
 await p.goto(base+'?saga=pippin&chapter=5&tour=0',{waitUntil:'domcontentloaded'})
 await p.waitForSelector('#screening')
 await p.keyboard.press('Space')
 await p.waitForSelector('#loading',{state:'detached'})
 assert.match(await p.locator('#screening').innerText(),/One for Rowan/)
 await shot('gift')
 await p.locator('[data-film=explore]').click()
 await p.keyboard.press('e')
 await click('orchard')
 const target=p.locator('button.fruit-row[data-act="orchard:apple-902"]')
 if(!await target.isVisible())await p.locator('.orchard-more summary').click()
 await target.click()
 const text=await p.locator('#panel').textContent()
 assert.match(text,/Saffron Pippin/);assert.match(text,/Rowan Peregrin/);assert.match(text,/Alma Flint/)
 await shot('inspector')
 await click('vista:fruit-apple-902')
 await p.waitForSelector('body.vista:not(.inspecting)')
 await p.waitForFunction(()=>document.body.innerText.includes('Saffron Pippin'))
 await shot('branches')
 assert.equal(await p.evaluate(()=>localStorage.getItem('mossmere.v1.1234')),null)
 assert.deepEqual(errors,[])
 console.log('The orchard, gift, keeper and vista checks passed')
}finally{await browser.close()}
