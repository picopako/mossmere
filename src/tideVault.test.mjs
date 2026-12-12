import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,createTown} from './sim.js'
import {TideVault,delivered,treasures} from './tideVault.js'
import {seaPlan} from './soundings.js'
import {vaultPanel} from './tidePanel.js'

test('The vault waits for a return to port and gives each find its own provenance',()=>{
 const town=createTown('1234','Mossmere')
 const gallery=new TideVault(town,'vault')
 const {sites}=seaPlan(town.seed)
 const tools={item:(a,i,n,m='')=>[a,n,m].join(' '),escape:String,stat:(n,v)=>n+v,titleLine:String,calendar:(_t,n)=>n,date:String}
 const original=gallery.exhibits.get('bell')
 assert.equal(gallery.exhibits.size,sites.length)
 assert.ok(original.name.includes('Empty'))
 for(const day of [16,16.5,20,40,120]){
   advance(town,day-town.time)
   const saved=JSON.stringify(town)
   gallery.update(day,.1,town)
   if(day===16){
     assert(town.soundings.sites.bell.treasure)
     assert(!delivered(town,'bell'))
     assert.equal(gallery.exhibits.get('bell'),original)
   }else assert(delivered(town,'bell'))
   for(const {id,name} of sites){
     const show=gallery.exhibits.get(id)
     const record=town.soundings.sites[id].treasure
     assert.equal(show.userData.key,'treasure:'+id)
     const {html}=vaultPanel(town,id,tools,'treasure')
     assert(html.includes(name)&&html.includes('isle:'+id))
     if(record)assert(html.includes(town.soundings.crew[record.who].name))
     if(delivered(town,id))assert.equal(show.name,treasures[id][0])
     else assert.ok(show.name.includes('Empty'))
     show.traverse(o=>{if(o.isMesh)assert(o.geometry.attributes.position.array.every(Number.isFinite))})
   }
   assert.equal(JSON.stringify(town),saved)
 }
 assert.equal(town.soundings.awakened,sites.length)
 gallery.dispose()
})
