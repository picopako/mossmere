import {denRecords} from './denmarks.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {advance,bless,createTown} from './sim.js'
import {memoryCode,replay} from './memories.js'
import {OrthographicCamera} from 'three'
import {orbit} from './lens.js'
import {Vistas,scenes,specialViews} from './vistas.js'
import {skyAlmanac} from './horizonAlmanac.js'
import {lanternNight} from './riverLanterns.js'
import {belongs,categories,collection,fromURL,historyOf,illustration,match,momentURL,stamp,unique} from './momentIndex.js'

const base='https://example.test/valley/?seed=stale&room=mill&tour=1#moment=v2~5'
const ids=rows=>rows.map(m=>m.id)
const featured=id=>collection.find(m=>m.id===id)

test('Each Discover entry has its own replay, printed plate and reachable camera',()=>{
 assert.equal(new Set(ids(collection)).size,collection.length)
 assert.equal(new Set(collection.map(unique)).size,collection.length)
 assert.deepEqual(new Set(collection.map(m=>m.category)),new Set(categories.filter(c=>c!=='All')))
 for(const id of ['flight','eclipse','lanterns','harbour','festival','war','escort','firelight'])assert.ok(featured(id),id)
 for(const m of collection){
  assert.ok(m.title&&m.text&&m.seconds>0&&m.pace>0,m.id)
  assert.equal([m.room,m.view,m.focus].filter(Boolean).length,1,m.id)
  const image=illustration(m)
  assert.equal(image,'/moments/'+m.art+'.webp')
  assert.ok(statSync(new URL('../public'+image,import.meta.url)).size>0)
  const t=replay(m.seed,m.town,m.code)
  assert.equal(t?.time,m.time,m.id)
  if(m.room==='sanctum')assert.equal(t.sky.city,4,m.id)
  else if(m.focus==='building:cottages')assert.equal(t.repairs.sites.cottages?.stage,({breach:0,derrick:1,tealroof:2,beacon:3})[m.id],m.id)
  else if(m.room==='vault')assert.ok(Object.values(t.soundings.sites).some(s=>s.treasure?.deliveredAt!=null),m.id)
  else if(m.room?.startsWith('guild-'))assert.ok(t.guilds[m.room.slice(6)].present.length,m.id)
  else if(m.room)assert.ok(t.indoors.present[m.room]?.length,m.id)
  else if(m.view==='sea')assert.ok(t.soundings.ship,m.id)
  else if(m.focus?.startsWith('isle:'))assert.equal(t.soundings.sites[m.focus.slice(5)].stage,4,m.id)
  else if(m.focus?.startsWith('den:'))assert.ok(denRecords(t).some(r=>r.id===m.focus.slice(4)),m.id)
  else if(m.focus==='monster')assert.ok(t.monster&&m.text.includes(t.monster.name),m.id)
  else if(m.focus?.startsWith('expedition:')){
   const party=t.heroes.find(p=>'expedition:'+p.id===m.focus)
   assert.ok(party?.chamberId&&m.text.toLowerCase().includes(party.name.toLowerCase()),m.id)
  }else if(m.view?.startsWith('flight-')){
   const d=t.aerie.drakes.find(d=>'flight-'+d.id===m.view)
   assert.ok(d?.mounted&&d.age>=0,m.id)
   assert.ok((m.title+' '+m.text).includes(d.name),m.id)
   if(m.id==='war')assert.ok(t.war&&m.text.includes(t.war.name)&&d.duty==='guard')
   if(m.id==='firelight'||m.id==='escort'){
    assert.ok(t.monster&&m.text.includes(t.monster.name)&&d.duty==='threat')
    assert.equal(t.aerie.history[0].aerieId,d.id)
    assert.equal(t.aerie.history[0].title,m.id==='escort'?'A familiar shape below':'Wide wings at the ford')
   }
  }else if(m.view?.startsWith('voyage-')){
   const ship=t.harbour.ships.find(s=>'voyage-'+s.id===m.view)
   assert.ok(ship?.phase==='inbound'&&m.title.includes(ship.name))
  }else assert.ok([...scenes,...specialViews].some(v=>v.id===m.view),m.id)
  if(m.id==='theatre')assert.ok(t.troupe.performing)
  if(m.id==='lanterns')assert.ok(lanternNight(t))
  if(m.id==='festival')assert.ok(t.festivals.active?.show)
  if(m.id==='winter')assert.equal(t.weather,'Snow')
  if(m.id==='eclipse')assert.ok(skyAlmanac(t).eclipse.active)
  if(m.id==='aurora')assert.ok(skyAlmanac(t).active&&skyAlmanac(t).name===m.title)
 }
})

test('Discover combines category and every search term across names, descriptions and dates',()=>{
 const before=ids(collection)
 assert.deepEqual(ids(match(collection,'All','  ')),before)
 for(const c of categories.slice(1))assert.deepEqual(match(collection,c,''),collection.filter(m=>m.category===c))
 assert.deepEqual(ids(match(collection,'Adventures','  redWAKE   Mossmere  dara  ')),['harbour'])
 assert.deepEqual(match(collection,'Wilds','Redwake'),[])
 assert.deepEqual(match(collection,'All','Redwake nonexistent'),[])
 assert.deepEqual(ids(match(collection,'All','08:00 spring year')),['whalesong','aftermath','petals','offerings','dawn'])
 assert.equal(stamp(featured('dawn')),'Spring 1 · Year 1 · 08:00')
 assert.deepEqual(ids(collection),before)
})

test('Featured links discard prior route state and preserve autoplay only on request',()=>{
 for(const m of collection){
  const bookmark={...m,title:'My title',photo:'data:image/webp;base64,AAAA'}
  assert.equal(belongs(bookmark),m)
  const link=momentURL(bookmark,base)
  assert.equal(link,'https://example.test/valley/?scene='+m.id)
  assert.equal(fromURL(link),m)
  const play=momentURL(m,base,true)
  assert.equal(new URL(play).searchParams.get('tour'),'1')
  assert.equal(fromURL(play),m)
 }
 assert.equal(fromURL(base),null)
 assert.equal(fromURL('https://example.test/?scene=missing'),null)
 assert.equal(fromURL('https://example.test/?scene=visit&seed=x'),null)
 assert.equal(fromURL('https://example.test/?scene=visit#moment=v4~2'),null)
})

test('Kept lenses, orbits, lofts and focus targets survive a share without sending local photos or names',()=>{
 const t=createTown('Bees + roses & rain','Rosewood')
 advance(t,.25)
 assert.ok(bless(t,'ward'))
 advance(t,.25)
 const shot={seed:t.seed,code:memoryCode(t),art:'garden',photo:'data:image/webp;base64,AAAA',title:'My secret view'}
 const orbit='-4.51,1.19,2.23,0.361,0.54,2.24'
 for(const camera of [{view:'glass',lens:'-0.12,0.18,1.5,47,8.33'},{room:'home2',floor:'loft',orbit},{view:'depths',orbit},{focus:'chamber:gate'},{orbit}]){
  const m={...shot,...camera}
  const link=momentURL(m,base,true),url=new URL(link)
  assert.equal(url.searchParams.get('scene'),'visit')
  assert.equal(url.searchParams.get('tour'),'1')
  assert.equal(url.hash,'#moment='+shot.code)
  assert.doesNotMatch(decodeURIComponent(link),/AAAA|secret|stale/)
  const copy=fromURL(link)
  assert.equal(unique(copy),unique(m))
  assert.equal(copy.art,m.art)
  const rebuilt=replay(copy.seed,t.name,copy.code)
  assert.deepEqual(rebuilt.chronicle.choices,t.chronicle.choices)
  assert.equal(rebuilt.wardUntil,t.wardUntil)
 }
 const custom={...featured('flight'),lens:'0,0,1,50,10'}
 assert.notEqual(unique(custom),unique(featured('flight')))
 assert.equal(new URL(momentURL(custom,base)).searchParams.get('scene'),'visit')
 assert.equal(illustration(shot),shot.photo)
 assert.equal(illustration({photo:'https://other.test/foo',art:'../other'}),'/moments/dawn.webp')
 const bad=fromURL('https://example.test/?scene=visit&seed=x&art=..%2Fbad&focus=bad%2Fkey#moment=v4~2')
 assert.equal(bad.focus,undefined)
 assert.equal(bad.art,'dawn')
})

test('Reopening an actual saved camera restores its framing in both projection modes',ctx=>{
 const globals={innerWidth:1280,innerHeight:760,devicePixelRatio:1,window:{addEventListener(){}},document:{body:{classList:{add(){}}}}}
 for(const [key,value] of Object.entries(globals)){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  ctx.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
  globalThis[key]=value
 }
 const renderer={setPixelRatio(){},setSize(){},shadowMap:{}}
 const turntable=()=>orbit(renderer,new OrthographicCamera(),false)
 const camera=turntable()
 camera.turn(132,-21);camera.pan(43,67);camera.magnify(2);camera.step(5)
 const shot={seed:'1234',code:'v4~1',orbit:camera.snapshot()}
 const copy=fromURL(momentURL(shot,base))
 const restored=turntable()
 restored.restore(copy.orbit)
 assert.equal(restored.snapshot(),camera.snapshot())

 const world={renderer,residents:{streets:{named:{}}},town:replay(copy.seed,'Mossmere',copy.code)}
 const v=new Vistas(world)
 v.enter('glass');v.turn(-42,27);v.magnify(1.4);v.step(5)
 const lens=[v.azimuth,v.elevation,v.magnitude,v.fov,v.distance].map(x=>+x.toFixed(4)).join(',')
 const view=fromURL(momentURL({seed:shot.seed,code:shot.code,view:v.id,lens},base))
 const reopened=new Vistas(world)
 reopened.enter(view.view);reopened.restore(view.lens)
 assert.equal(reopened.id,v.id)
 assert.ok(reopened.camera.position.distanceTo(v.camera.position)<1e-6)
 assert.ok(reopened.camera.quaternion.angleTo(v.camera.quaternion)<.0001)
 assert.equal(reopened.camera.fov,v.camera.fov)
})

test('Town history links reconstruct the original seed with only the blessings made by each date',()=>{
 const t=createTown('Wind and oak','Windfall')
 advance(t,2)
 assert.ok(bless(t,'harvest'))
 advance(t,3)
 const saved=JSON.stringify(t),rows=historyOf(t)
 assert.ok(rows.length>0&&rows.length<=30)
 assert.ok(rows.some(m=>m.time<2)&&rows.some(m=>m.time>=2))
 assert.deepEqual(rows,historyOf(JSON.parse(saved)))
 assert.equal(JSON.stringify(t),saved)
 for(const [i,m] of rows.entries()){
  assert.ok(!i||rows[i-1].time>=m.time)
  assert.equal(m.seed,t.seed)
  assert.equal(m.town,t.name)
  assert.equal(m.code,memoryCode(t,m.time))
  assert.equal(unique(fromURL(momentURL(m,base))),unique(m))
 }
 for(const m of [rows[0],rows.at(-1)]){
  const q=replay(m.seed,m.town,m.code)
  assert.equal(q.time,m.time)
  assert.deepEqual(q.chronicle.choices,t.chronicle.choices.filter(([time])=>time<=m.time))
 }
 assert.deepEqual(historyOf({time:4,events:[]}),[])
})
