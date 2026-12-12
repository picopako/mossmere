import test from 'node:test'
import assert from 'node:assert/strict'
import {Scene} from 'three'
import {createTown,advance} from './sim.js'
import {catalogue} from './species.js'
import {Denmarks,denRecords,denSites} from './denmarks.js'
import {denLinks,denPanel} from './denmarksPanel.js'
import {plan} from './valley.js'
import {reservedDistrict} from './quarters.js'

const sample=()=>createTown('1234','Mossmere')
const model=town=>new Denmarks({scene:new Scene(),map:plan(town.seed)})
const digest=root=>root.children.map(c=>{
  const arr=c.geometry.attributes.position.array
  return [arr.length,arr.slice(0,31),arr.slice(-31)]
})
test('A truce, slow regrowth and another weaver all use the same clearing',()=>{
  const t=sample(),dens=model(t)
  assert.equal(dens.sync(t),false)
  advance(t,2.14)
  assert(dens.sync(t))
  const root=dens.entries.get('ruins')
  assert.equal(root.name,'Saffra’s silk loom')
  const {site,record}=root.userData
  assert.equal(record.stage,0)
  assert(dens.cleared(site.x,site.z,.01))
  const before=digest(root)
  assert.equal(dens.sync(t),false)
  advance(t,1.86)
  assert(dens.sync(t))
  assert.equal(root.userData.record.state,'friendly')
  assert.notDeepEqual(before,digest(root))
  assert(t.people.some(p=>p.id===root.userData.record.c.friendId))
  advance(t,4)
  dens.sync(t)
  assert.equal(root.userData.record.stage,2)
  advance(t,3)
  dens.sync(t)
  assert.equal(root.userData.record.stage,3)
  assert.equal(dens.entries.get('quarry').userData.record.state,'raided')
  advance(t,17.1)
  dens.sync(t)
  assert.equal(dens.entries.get('ruins'),root)
  assert.equal(root.name,'Rowanra’s silk loom')
  assert.equal(root.userData.record.stage,0)
  dens.dispose()
  assert.equal(dens.world.scene.children.length,0)
})
test('The forest remembers each visitor after the town news and old scars have gone',()=>{
  const t=sample()
  advance(t,145.5)
  const rows=denRecords(t)
  assert(rows.length>=4)
  const original=model(t)
  original.sync(t)
  const snapshot=JSON.parse(JSON.stringify(t)),copy=model(snapshot)
  snapshot.events=[];snapshot.ecology.scars=[]
  const before=JSON.stringify(snapshot)
  copy.sync(snapshot)
  original.update(3,t,.6);copy.update(3,snapshot,.6)
  for(const {id} of rows)assert.deepEqual(digest(original.entries.get(id)),digest(copy.entries.get(id)))
  assert.equal(before,JSON.stringify(snapshot))
  original.dispose();copy.dispose()
})
test('Field notes follow the current occupant and remember their friend and shelter',()=>{
  const t=sample(),world={denmarks:model(t)}
  const line=(...a)=>a.join(' ')+'\n'
  const helpers={stat:line,escape:String,item:line,locate:line,personLink:p=>'person:'+p.id,titleLine:line}
  const panel=()=>denPanel(t,'ruins',helpers,'den',world)
  assert.match(denLinks(t,helpers,world),/first creature/)
  advance(t,2.14)
  world.denmarks.sync(t)
  assert.match(panel().html,/Follow Saffra/)
  advance(t,1.86)
  world.denmarks.sync(t)
  const {html,sub}=panel()
  assert.match(sub,/peace offering/)
  assert.match(html,/den:ruins/)
  assert(html.includes('person:'+t.lore.creatures.Saffra.friendId))
  assert(!html.includes('undefined'))
  assert(!html.includes('Follow Saffra'))
  assert.match(denPanel(t,null,helpers,'dens',world).html,/den:ruins/)
  world.denmarks.dispose()
})
test('Each body plan leaves finite geometry without changing the town clock, RNG or records',()=>{
  const t=sample(),dens=model(t)
  const forms=new Set()
  for(const kind of catalogue(t)){
    const c=kind.members[0]
    t.monster={...c}
    t.lore.creatures={[c.name]:{name:c.name,kind:c.kind,species:c.species,visits:1,trust:0,lastSeen:0,raids:0,history:[]}}
    for(const day of [0,1,5,13]){
      t.time=day
      if(day>0)t.monster=null
      const before=JSON.stringify(t)
      dens.sync(t);dens.update(1.1,t,.9)
      const root=dens.entries.get(c.habitat)
      assert(root)
      if(!day)forms.add(root.children[0].geometry.index.count+'-'+root.children[1].geometry.index.count)
      root.updateMatrixWorld(true)
      root.traverse(o=>{
        assert(o.matrixWorld.elements.every(Number.isFinite))
        if(o.geometry)for(const a of Object.values(o.geometry.attributes))assert(a.array.every(Number.isFinite))
      })
      assert.equal(before,JSON.stringify(t))
    }
  }
  assert(forms.size>=6)
  dens.dispose()
})
test('Surveyed clearings avoid existing and future homes, roads, water and guild sites',()=>{
  for(let i=0;i<35;i++){
    const map=plan('grove-'+i),sites=Object.values(denSites(map))
    assert.equal(sites.length,6)
    for(const {x,z,clearance,yaw,pitch,u,v} of sites){
      assert(pitch>=.55&&pitch<=.94)
      assert.equal(Math.sin(yaw),u)
      assert.equal(Math.cos(yaw),v)
      assert(clearance>.12)
      assert(map.distance(x,z)>.38)
      assert(map.track(x,z)>.64)
      assert(!reservedDistrict(map,x,z,.11))
      for(const [u,v] of Object.values(map.slots))assert(Math.hypot(x-u,z-v)>2.1)
    }
  }
})
