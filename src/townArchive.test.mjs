import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,bless,createTown} from './sim.js'
import {memoryCode,replay} from './memories.js'
import {canExportTown,downloadTown,importTown,readTownArchive,townArchive} from './townArchive.js'

const key=seed=>'mossmere.v1.'+seed
const nameFor=seed=>seed==='1234'?'Mossmere':'Willowmere'
const copy=t=>JSON.parse(JSON.stringify(t))
const opening=seed=>createTown(seed,nameFor(String(seed)))
const read=text=>readTownArchive(text,nameFor).town

function session(seed='1234'){
  const game={town:opening(seed),nameFor,visiting:false}
  const files=new Map([[key(seed),JSON.stringify(game.town)],['currentTown',String(seed)]])
  const prompts=[],routes=[]
  const api={prompts,routes,files,game,reloads:0,allow:true}
  const browser=api.browser={
    confirm(text){prompts.push(text);return api.allow},
    location:{href:'https://new.example/play/?scene=visit&seed=abc#moment=v4~2',reload(){api.reloads++}},
    history:{replaceState(_state,_title,href){routes.push(href)}},
    localStorage:{
      setItem(k,v){if(k===api.full)throw new Error('quota');files.set(k,v)},
      getItem(k){return files.get(k)??null},
      removeItem(k){files.delete(k)}
    }
  }
  api.restore=source=>importTown(game,source,browser)
  return api
}

test('Only the seed and full replay history travel between sites',()=>{
  const t=opening('衣 🌲 A&b?#+')
  advance(t,.1071)
  assert.ok(bless(t,'harvest'))
  assert.ok(bless(t,'ward'))
  advance(t,4.32123)
  const before=copy(t),file=townArchive(t)
  assert.equal(canExportTown(t),true)
  assert.ok(file.includes(memoryCode(t)))
  assert.ok(file.length<150)
  assert.deepEqual(copy(read(file)),before)
  assert.deepEqual(copy(t),before)
  const forged=copy(t)
  forged.gold=999999;forged.buildings=[];forged.name='Imposter'
  assert.equal(townArchive(forged),file)
})

test('Migration events and numeric seed types survive an archive round trip',()=>{
  for(const [seed,code] of [['1234','v2~0.4'],['1234','v3~1.09'],[1234,'v4~0.113']]){
    const t=replay(seed,nameFor(String(seed)),code)
    assert.ok(t)
    advance(t,1.25)
    const restored=read(townArchive(t))
    assert.equal(typeof restored.seed,typeof seed)
    assert.deepEqual(copy(restored),copy(t))
    advance(t,2.37);advance(restored,2.37)
    assert.deepEqual(copy(restored),copy(t))
  }
})

test('Unreplayable towns cannot silently produce a partial save',()=>{
  const t=opening('1234')
  for(const bad of [{...t,time:1201},{...t,chronicle:undefined},{...t,seed:'a'.repeat(33)},
    {...t,chronicle:{version:4,choices:Array(901).fill([0,'ward'])}}]){
    assert.equal(canExportTown(bad),false)
    assert.throws(()=>townArchive(bad),/recorded history/)
  }
})

test('Corrupt files, raw save data, invalid seeds and impossible actions are rejected',async()=>{
  const ctx=session(),before=new Map(ctx.files)
  const file=townArchive(ctx.game.town)
  const link='https://old.example/?seed=1234#moment='
  for(const input of [
    file.replace('1234','1235'),file.slice(0,-2),file.slice(0,-1)+',{}]',
    JSON.stringify({seed:'1234',code:'v4~0',people:[]}),['1234','v4~0'],{},
    new Blob(['a'.repeat(32769)]),new Blob([]),
    'javascript:alert(0)?seed=1234#moment=v4~0',
    'https://old.example/?seed=a&seed=b#moment=v4~2',
    'https://old.example/?seed='+('x'.repeat(33))+'#moment=v4~0',
    'https://old.example/?seed=%00x#moment=v4~0',
    'https://old.example/?seed=1234','https://old.example/?scene=bogus',
    link+'v4~1201',link+'v4~0~h0~h0',link+'v4~0~w3',link+'v4~3~h2~w1'
  ])await assert.rejects(ctx.restore(input))
  assert.deepEqual(ctx.files,before)
  assert.equal(ctx.prompts.length,0)
  assert.equal(ctx.reloads,0)
})

test('Cancelling or confirming a same-seed replacement includes both dates and protects the import on pagehide',async()=>{
  const ctx=session()
  advance(ctx.game.town,15)
  const t=opening('1234')
  advance(t,.093)
  const input=new Blob([townArchive(t)])
  ctx.allow=false
  const previous=new Map(ctx.files)
  assert.equal(await ctx.restore(input),false)
  assert.match(ctx.prompts[0],/Spring 1, Year 1/)
  assert.match(ctx.prompts[0],/replaces.*Summer 4/)
  assert.deepEqual(ctx.files,previous)
  assert.equal(ctx.reloads,0)
  assert.equal(ctx.game.importing,undefined)
  ctx.allow=true
  assert.equal(await ctx.restore(input),true)
  assert.equal(ctx.game.importing,true)
  assert.equal(ctx.reloads,1)
  assert.deepEqual(JSON.parse(ctx.files.get(key('1234'))),copy(t))
  assert.deepEqual(ctx.routes,['https://new.example/play/?seed=1234'])
})

test('Replay imports create a playable saved town locally and leave other histories intact',async()=>{
  const ctx=session()
  advance(ctx.game.town,.36)
  const seed='A&B 🌾 + Môr'
  const u=new URL('https://old.example/?scene=visit&room=wizard&floor=loft#moment=v3~0.84')
  u.searchParams.set('seed',seed)
  ctx.files.set(key('B'),'{untouched}')
  ctx.files.set('mossmere.keepsakes.v1','keepsakes')
  assert.equal(await ctx.restore(u.href),true)
  assert.match(ctx.prompts[0],/Continue from this replay/)
  assert.equal(ctx.files.get('currentTown'),seed)
  assert.equal(ctx.files.get(key('B')),'{untouched}')
  assert.equal(ctx.files.get('mossmere.keepsakes.v1'),'keepsakes')
  assert.deepEqual(JSON.parse(ctx.files.get(key('1234'))),copy(ctx.game.town))
  const t=JSON.parse(ctx.files.get(key(seed)))
  assert.equal(t.name,'Willowmere')
  assert.equal(t.time,.84)
  assert.equal(t.chronicle.fourthAt,.84)
  const route=new URL(ctx.routes[0])
  assert.equal(route.origin,'https://new.example')
  assert.equal(route.hash,'')
  assert.deepEqual([...route.searchParams],[['seed',seed]])
  assert.equal(read('https://other.example/?scene=flight').time,.04)
})

test('A quota failure leaves the destination and the active town pointer intact',async()=>{
  for(const full of ['currentTown',key('other'),key('1234')]){
    const ctx=session()
    const t=opening('other')
    ctx.files.set(key('other'),JSON.stringify(t))
    advance(t,3.42)
    const before=new Map(ctx.files)
    ctx.full=full
    await assert.rejects(ctx.restore(townArchive(t)),/storage/)
    assert.deepEqual(ctx.files,before)
    assert.equal(ctx.reloads,0)
    assert.equal(ctx.game.importing,undefined)
  }
})

test('A concurrent update to the destination invalidates the confirmation',async()=>{
  const ctx=session()
  ctx.browser.confirm=()=>{ctx.files.set(key('1234'),'a newer save');return true}
  await assert.rejects(ctx.restore(townArchive(ctx.game.town)),/another tab/)
  assert.equal(ctx.files.get(key('1234')),'a newer save')
  assert.equal(ctx.reloads,0)
})

test('Download produces an importable JSON file and releases the temporary link',async()=>{
  const t=opening('1234')
  advance(t,.075)
  const link={click(){this.clicked=true},remove(){this.removed=true}}
  let blob,revoked
  const browser={
    document:{createElement(tag){assert.equal(tag,'a');return link},body:{append(a){assert.equal(a,link)}}},
    URL:{createObjectURL(data){blob=data;return 'blob:local'},revokeObjectURL(url){revoked=url}},
    setTimeout(f){f()}
  }
  assert.equal(downloadTown(t,browser),'Mossmere-Y1-Spring-1.json')
  assert.ok(link.clicked&&link.removed)
  assert.equal(revoked,link.href)
  assert.equal(blob.type,'application/json')
  const ctx=session('neighbour')
  await ctx.restore(blob)
  assert.deepEqual(JSON.parse(ctx.files.get(key(t.seed))),copy(t))
})

test('Importing from a replay never saves the temporary version over the home town',async()=>{
  const ctx=session('home')
  ctx.game.visiting=true
  const prior=ctx.files.get(key('home'))
  advance(ctx.game.town,6)
  await ctx.restore(townArchive(opening('import')))
  assert.equal(ctx.files.get(key('home')),prior)
  assert.equal(ctx.files.get('currentTown'),'import')
})

test('Blocked storage and quota exhaustion on a new site do not leave a partial import',async()=>{
  const ctx=session()
  ctx.game.visiting=true
  ctx.files.clear()
  const file=townArchive(opening('new'))
  ctx.full=key('new')
  await assert.rejects(ctx.restore(file),/storage/)
  assert.equal(ctx.files.size,0)
  Object.defineProperty(ctx.browser,'localStorage',{get(){throw new Error('blocked')}})
  await assert.rejects(ctx.restore(file),/storage/)
  assert.equal(ctx.reloads,0)
})
