// Exercise the actual download, file chooser, old-address links and pagehide
// autosave in a disposable browser profile. No development controls required.
import {chromium} from 'playwright'
import {mkdir,readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const base=new URL(process.env.GAME_URL||'http://localhost:3000/')
const dir=process.env.SHOTS||'/tmp/mossmere-transfer'
await mkdir(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']})
const p=await browser.newPage({viewport:{width:1200,height:800},acceptDownloads:true})
p.setDefaultTimeout(180000)
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)})
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(-480))})
const click=act=>p.locator('[data-act="'+act+'"]:visible').first().click()
const byName=name=>p.getByRole('button',{name,exact:true})
const read=seed=>p.evaluate(seed=>JSON.parse(localStorage.getItem('mossmere.v1.'+seed)),seed)
const ready=async()=>{
  await p.waitForSelector('#loading',{state:'detached'})
  await p.waitForSelector('.speeds [data-act="pause"]')
  if(await p.getByRole('button',{name:'Pause time',exact:true}).isVisible())await click('pause')
  await p.evaluate(()=>document.fonts.ready)
}
const open=async()=>{
  await click('settings')
  await click('transfer')
  await byName('Save to file').waitFor()
}
const snap=async name=>{
  await p.mouse.move(1,1)
  await p.screenshot({path:dir+'/'+name+'.png',animations:'disabled'})
}
const pick=async file=>{
  const wait=p.waitForEvent('filechooser')
  await byName('Restore from file').click()
  await (await wait).setFiles(file)
}
async function consent(accept,action){
  const dialog=p.waitForEvent('dialog')
  const nav=accept?p.waitForEvent('framenavigated',f=>f===p.mainFrame()):null
  const request=action()
  const prompt=await dialog
  const message=prompt.message()
  if(accept)await prompt.accept()
  else await prompt.dismiss()
  await request
  if(nav){await nav;await ready()}
  return message
}
try{
  base.search='?seed=1234'
  await p.goto(base.href,{waitUntil:'domcontentloaded'})
  await ready()
  await click('bless:ward')
  const before=await read('1234')
  assert.equal(before.chronicle.choices.at(-1)[1],'ward')
  await open()
  await snap('Move-a-town')
  const download=p.waitForEvent('download')
  await byName('Save to file').click()
  const file=await download
  assert.match(file.suggestedFilename(),/^Mossmere-.*\.json$/)
  const path=dir+'/'+file.suggestedFilename()
  await file.saveAs(path)
  const text=await readFile(path,'utf8')
  assert.ok(text.length<512&&!text.includes('buildings'))
  await p.locator('#archive-files-status').filter({hasText:'Download started'}).waitFor()
  console.log('Downloaded',file.suggestedFilename())
  await click('close')
  await click('bless:harvest')
  assert.equal((await read('1234')).chronicle.choices.length,2)
  await open()
  await pick({name:'unsafe.json',mimeType:'application/json',buffer:Buffer.from('{"gold":9999999}')})
  await p.locator('#archive-files-status.archive-warning').waitFor()
  const question=await consent(false,()=>pick(path))
  assert.match(question,/replaces the town/)
  await p.getByText('Cancelled. Your saves are unchanged.',{exact:true}).waitFor()
  assert.equal((await read('1234')).chronicle.choices.length,2)
  console.log('Rejected raw state and cancelled a replacement')
  await consent(true,()=>pick(path))
  assert.deepEqual((await read('1234')).chronicle.choices,before.chronicle.choices)
  console.log('Restored the same seed and survived pagehide')
  await p.setViewportSize({width:390,height:844})
  await open()
  const link=p.getByRole('textbox',{name:'Replay link'})
  await link.fill('https://old.example/?seed=Willow%20Valley#moment=v3~1.17~h0.2')
  await link.scrollIntoViewIfNeeded()
  assert.ok(await p.locator('.town-transfer').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  await snap('Move-a-town-phone')
  const imported=await consent(true,()=>byName('Restore from link').click())
  assert.match(imported,/Continue from this replay/)
  assert.equal(new URL(p.url()).origin,base.origin)
  assert.equal(new URL(p.url()).searchParams.get('seed'),'Willow Valley')
  assert.equal(new URL(p.url()).hash,'')
  const legacy=await read('Willow Valley')
  assert.equal(legacy.chronicle.fourthAt,1.17)
  assert.deepEqual(legacy.chronicle.choices,[[.2,'harvest']])
  assert.deepEqual((await read('1234')).chronicle.choices,before.chronicle.choices)
  assert.equal(await p.evaluate(()=>localStorage.getItem('currentTown')),'Willow Valley')
  assert.deepEqual(errors,[])
  console.log('Restored an earlier release on mobile, preserving the other saved town')
}finally{await browser.close()}
