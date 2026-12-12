// Print the gallery illustrations from the real WebGL scene. Run with the
// development server on port 3000. Each argument is art,time,route[,yaw,pitch].
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
const dest=process.env.PLATES||'public/moments'
await mkdir(dest,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']})
const page=await browser.newPage({viewport:{width:1480,height:860}})
page.setDefaultTimeout(180000)
page.on('pageerror',e=>console.error(e.message))
page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))})
let at=-1
try{
 for(const arg of process.argv.slice(2)){
  const [key,day,route,pan,pitch]=arg.split(',')
  if(!/^[a-z0-9-]+$/.test(key))throw new Error('Invalid plate name')
  if(+day<at||at===-1||process.env.RELOAD){
    await page.goto('http://localhost:3000/?seed=1234#moment=v4~'+day,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.simulator)
    await page.waitForSelector('#loading',{state:'detached'})
  }
  at=+day
  const image=await page.evaluate(({day,route,pan,pitch})=>{
    const {game:g,world:w,ui,advance}=window.simulator
    if(g.town.time<+day)advance(+day-g.town.time)
    ui.close();w.setLayer(false);w.orbit.reset()
    // After a jump, refresh vessel positions before asking to board.
    if(route.startsWith('voyage-'))w.fleet.update(w.visualTime,0,g.town)
    if(route.startsWith('room:'))w.setLayer(false,route.slice(5))
    else if(route.startsWith('see:'))w.focus(route.slice(4),true)
    else if(route==='sea')w.setLayer('sea')
    else if(route==='depths')w.setLayer(true)
    else if(route!=='table')w.vista(route)
    if(pan)w.vistas.turn(+pan,+pitch||0)
    w.orbit.step(5);w.changed=true;w.frame(4,0)
    return w.renderer.domElement.toDataURL('image/webp',.88).split(',')[1]
  },{day,route,pan,pitch})
  await writeFile(dest+'/'+key+'.webp',Buffer.from(image,'base64'))
  console.log('Printed',key,day,route)
 }
}finally{await browser.close()}
