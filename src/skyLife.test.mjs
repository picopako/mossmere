import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,calendar,createTown,bless} from './sim.js'
import {replay,memoryCode} from './memories.js'
import {ensureSky,skyStatus,stepSky,restoreSky} from './skyLife.js'
import {skyPanel,skyLink} from './skyLifePanel.js'

function seek(t,time){
 advance(t,time-t.time)
 return skyStatus(t)
}
const h={calendar,date:c=>c.season+' '+c.day,escape:String,icon:i=>i,item:(act,sym,label,note='')=>act+' '+label+' '+note,stat:(n,v)=>n+' '+v,titleLine:String,personLink:(p,v)=>p?.name||''}

test('The migration, each leg of the ferry and the calf story follow simulation time',()=>{
 const t=createTown('1234')
 const s=t.sky
 assert.equal(s.name,'Lara of the Silver Wake')
 assert.equal(s.childName,'Loi')
 assert.equal(s.active,true)
 assert.equal(s.calfStage,0)
 assert.equal(s.city,1)
 assert.equal(s.port,1)
 assert.equal(seek(t,.125).sailing,true)
 assert.ok(Math.abs(skyStatus(t).crossing-.1)<1e-8)
 assert.equal(skyStatus(t).passengers.length,2)
 assert.equal(seek(t,.25).phase,'At the garden pier')
 assert.equal(seek(t,.43).phase,'Returning to '+s.portName)
 assert.equal(seek(t,.5).sailing,false)
 assert.equal(s.ledger.trips,1)
 assert.equal(seek(t,3.5).active,false)
 assert.equal(s.ledger.trips,4)
 assert.ok(s.contract)
 assert.equal(s.next,9)
 assert.equal(seek(t,9).calf,true)
 assert.equal(s.calfStage,1)
 assert.equal(seek(t,9.5).port,2)
 assert.equal(s.city,2)
 assert.equal(seek(t,19.25).calfStage,2)
 assert.equal(seek(t,37.25).calfStage,3)
 assert.equal(seek(t,64.25).calfStage,4)
 assert.equal(seek(t,72).port,4)
 assert.equal(s.city,4)
})
test('The passenger manifest, pearl accounts and listener memories survive replay and migration',()=>{
 const t=createTown('A crow on the roof')
 advance(t,1)
 assert(bless(t,'ward'))
 advance(t,111.125)
 const saved=JSON.stringify(t)
 const old=JSON.parse(saved)
 delete old.sky
 const result=restoreSky(old,replay,memoryCode)
 assert.deepEqual(result,t.sky)
 for(let i=0;i<5;i++){ensureSky(t);stepSky(t);skyStatus(t)}
 assert.equal(JSON.stringify(t),saved)
 const uninterrupted=createTown(t.seed)
 advance(uninterrupted,1);bless(uninterrupted,'ward')
 for(let n=1;n<=111;n++)advance(uninterrupted,1)
 advance(uninterrupted,.125)
 assert.deepEqual(uninterrupted.sky,t.sky)
})
test('Every pearl is accounted for across different trades, costs, squalls and gifts',()=>{
 const whales=new Set(),returnDays=new Set()
 for(const seed of ['Moss','Vesper','Willow','A','1234']){
  const t=createTown(seed),s=t.sky
  whales.add(s.name);returnDays.add(s.next)
  for(const day of [4,13,36,62,115,147]){
   seek(t,day)
   const b=s.ledger
   assert.equal(b.earned,b.paid+b.port+b.city+b.built+b.aid)
   assert.equal(b.paid,Object.values(s.people).reduce((v,p)=>v+p.pearls,0))
   assert(b.city>=0&&b.port>=0&&b.aid>=0)
   assert(s.history.length<=36&&s.tracks.length<=16)
   assert(s.history.every(r=>r.time<=day&&!/undefined|NaN/.test(r.text)))
  }
  assert.equal(s.city,4)
  assert.equal(s.port,4)
  assert.equal(s.calfStage,4)
  assert.equal(s.tracks.filter(row=>row.type==='calf').length,4)
  const keepers=s.keepers.reduce((n,k)=>n+k.letters,0)
  const writers=Object.values(s.people).flatMap(p=>Object.values(p.replies))
  assert.equal(keepers,writers.reduce((n,r)=>n+r.letters,0))
  assert(writers.every(p=>p.letters<4||p.garden))
 }
 assert.ok(whales.size>=4&&returnDays.size>1)
})
test('A ward protects a storm crossing without drawing from the town random stream',()=>{
 const t=createTown('Rook')
 seek(t,.19)
 const other=structuredClone(t)
 for(const [i,k] of [t,other].entries()){
   k.weather='Storm';k.war=null;k.monster=null;k.heroes=[]
   k.lore.creatures={}
   for(const p of k.people)p.lore.school=null
   k.wardUntil=i
   k.tick=3;k.time=.25
   const before=JSON.stringify({...k,sky:undefined})
   stepSky(k)
   assert.equal(JSON.stringify({...k,sky:undefined}),before)
 }
 assert.equal(t.sky.ledger.squalls,1)
 assert.equal(other.sky.ledger.escorts,1)
 assert.equal(other.sky.manifest.payment-t.sky.manifest.payment,9)
 assert(other.sky.trust>t.sky.trust)
})
test('Ferry records and keeper biographies work both in port and beyond the horizon',()=>{
 const t=createTown('1234')
 const views=['airship','sky','sky:log','sky:trade','whale','calf','skycity','skyport',...[0,1,2,3].map(i=>'sky:keeper-'+i)]
 for(const at of [0,.125,.27,.4,1,3.5,9.14,33,72,144.3]){
  seek(t,at)
  const before=JSON.stringify(t)
  for(const path of [...views,...Object.keys(t.sky.people).map(id=>'sky:friend-'+id)]){
   const [view,id]=path.split(':')
   const panel=skyPanel(t,id,h,view)
   assert(panel.title&&panel.sub&&panel.html)
   assert.doesNotMatch(JSON.stringify(panel),/NaN|undefined|Infinity/)
   if(view==='skycity')assert.match(panel.html,/enterSanctum/)
  }
  for(const p of t.people)assert.equal(!!skyLink(t,p,h),!!t.sky.people[p.id])
  assert.equal(JSON.stringify(t),before)
 }
})
