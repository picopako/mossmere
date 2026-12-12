import {chromium} from 'playwright'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
const file=pathToFileURL(process.argv[2]||'Mossmere-v4.5-offline.html')
// Managed Chromium may prohibit all file URLs. In that case let Playwright
// deliver just this document, with the browser still in offline mode.
const documentURL=process.env.MOCK_DOCUMENT?'http://localhost/Mossmere.html':file.href
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']})
const p=await browser.newPage({viewport:{width:1160,height:760},offline:true})
p.setDefaultTimeout(95000)
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log('Exception',e.message.slice(0,190))})
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,180))}})
if(process.env.MOCK_DOCUMENT)await p.route('**/*',route=>{
 const u=new URL(route.request().url())
 if(u.origin+u.pathname===documentURL&&route.request().isNavigationRequest())return route.fulfill({path:file.pathname,contentType:'text/html'})
 return route.abort()
})
p.on('request',r=>{if(/^https?:/.test(r.url())&&!(r.isNavigationRequest()&&r.url().split('?')[0]===documentURL))errors.push('Unexpected network request '+r.url())})
try{
 await p.goto(documentURL,{waitUntil:'domcontentloaded'})
 await p.waitForSelector('#years-range',{timeout:9000})
 assert.equal(await p.locator('.saga-row button').count()>=6,true)
 assert(await p.evaluate(()=>window.portableLink(location.href+'?saga=pippin').endsWith('?saga=pippin')&&!window.portableLink(location.href+'?saga=pippin').includes('file:')))
 await p.locator('[data-book=saga][data-id=skies]').click()
 await p.evaluate(async()=>{await document.fonts.ready;await document.querySelector('.saga-scene').decode()})
 console.log('All assets embedded, gallery opened without a connection')
 await p.locator('.saga-parts li:last-child .saga-chapter').click()
 await p.waitForSelector('#screening')
 await p.keyboard.press('Space')
 await p.waitForSelector('#loading',{state:'detached'})
 await p.waitForSelector('canvas')
 assert.match(await p.locator('#screening h1').innerText(),/northern lights/)
 await p.screenshot({path:process.env.SHOT||'/tmp/m42-offline.png'})
 await p.locator('[data-film=library]').click()
 assert.equal(await p.locator('.saga-story .m-gold').innerText(),'Resume saga')
 assert.deepEqual(errors,[])
 console.log('Offline gallery, chapter navigation, playback and progress passed')
}finally{await browser.close()}
