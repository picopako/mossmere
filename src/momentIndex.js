import {seriesBooks} from './timeSeries.js'
// All plates are printed by the Three.js world. The catalogue stores a date
// and a lens, never a copy of the citizens, their possessions or the future.
import {setFor} from './remember.js'
import {memoryCode} from './memories.js'
import {highlights} from './highlights.js'
import {calendar} from './sim.js'

export const collection=[
  ['whalesong','A city on the wind','Adventures',0,'whalesong',.35,13,'Thalia holds a shell to the sky. A low note shakes the windows. Lara turns, and a whole garden city comes over the ridge.'],
  ['cloudwake','The Copper Heron','Adventures',.116,'cloudwake',.42,16,'The ferry has seven hours to reach the gardens and begin the return crossing. Look down through the rigging for Highkeep.'],
  ['smallshadow','A smaller shadow','Wilds',9.125,'firstflight',.31,12,'Lara trusts the valley with a secret. A calf slips out from under her fin. The listeners call the little one Loi.'],
  ['echoes','Two notes, then a tune','Magic',19.25,'firstflight',.26,12,'Edwin picks out Tidecalling in the storm. Loi sings back the last two notes, then the whole phrase.'],
  ['miststair','Miststair lights up','Adventures',27.58,'mooring',.35,12,'The third berth is open. Lamps shine out over the mountains to guide the Copper Heron home.'],
  ['solo','The little voice leads','Wilds',64.25,'firstflight',.27,13,'Lara falls silent. Loi takes the high part of Starlore, and the whole city of Ivorybell sings in reply.'],
  ['ivorybell','The hanging gardens','Magic',72.25,'skygarden',.35,13,'A trade in pearls has raised a golden crown above the gardens. A pair of tiny kingfishers marks a friendship that began with a letter.'],
  ['choirhall','Choir of Tides','Magic',72.57,'/sanctum',.32,14,'Inside the sanctuary, four keepers tend the instruments. Choose Explore, then the book of calls, to hear the songs that Loi has learned.'],
  ['beforestrike','Willow House','Townsfolk',8.5,'@building:cottages',.28,12,'Daeir has entered the valley. The chapel has enough favour to protect the roofs. What changes if it spends forty tonight?'],
  ['breach','The roof gives way','Townsfolk',9.125,'@building:cottages',.25,13,'Daeir has struck Willow House. Under the rain the broken rafters still smoke.'],
  ['derrick','The first new beam','Townsfolk',11.125,'@building:cottages',.28,12,'A second blow costs the builders a day. Theo Briar raises a derrick to hoist the timbers into place.'],
  ['tealroof','A different shade of blue','Townsfolk',13.29,'@building:cottages',.25,12,'The crew works under pennants, laying a new course of tiles over the exposed beams.'],
  ['beacon','A beacon for the house','Townsfolk',16.125,'@building:cottages',.28,13,'The scaffold comes down. In memory of the raid, the builders leave a beacon of coloured glass above the hearth.'],
  ['aftermath','Another spring','Seasons',55,'yearbook',.28,13,'A year later the consequences reach beyond Willow House. Try the ward and compare the population, gold and number of strikes.'],
  ['soundings','A sea beneath the river','Adventures',.125,'sea',.55,13,'At the foot of the water stair, the Grey Petrel waits for a chart. Her crew can just make out a tower under the water.'],
  ['petals','The petal crossing','Adventures',104,'@isle:bloom',.32,13,'Silver has taken root in the old orchard. Twenty pilgrims make the crossing to see the first flowers.'],
  ['silk','A loom of her own','Wilds',2.14,'@den:ruins',.26,12,'Saffra spins silver thread between the stones. Across the old path two deer keep their distance.'],
  ['sails','A home for the tide','Adventures',18.875,'/vault',.52,12,'Two plinths are full. Look for a bell tongue and the ring of a court long since drowned.'],
  ['hours','A house for the stars','Townsfolk',96.125,'/guild-ridge',.34,13,'High on the ridge, the makers work under a moving model of the heavens. A new commission is on the benches.'],
  ['offerings','A peace offering','Wilds',4,'@den:ruins',.23,12,'Someone has braved the web to leave a gift. Saffra’s silk still catches the morning mist.'],
  ['loom','The colour of the river','Townsfolk',107.125,'/guild-west',.38,13,'Follow the threads through the western hall, from the dye baths to the loom where the weavers keep their patterns.'],
  ['tradehall','A weight in brass','Townsfolk',108.125,'/guild-east',.38,13,'Goods come in from the east. Crates wait beside the scales while the guild records its share.'],
  ['spine','A cathedral of bone','Adventures',123,'@isle:whale',.36,14,'The procession of wishes winds between the ribs of a leviathan. Its tooth, carved with a sea chart, is safe in Highkeep.'],
  ['wildlace','What the silk left behind','Wilds',8.14,'@den:ruins',.27,12,'Flowers come up along the threads. The clearing will keep a trace of Saffra long after the web falls away.'],
  ['crossing','The night of bronze','Adventures',144.125,'@isle:bell',.33,14,'Twenty-five pilgrims have come to the belfry. Lanterns float beneath the restored towers.'],
  ['twilight','When the guilds close','Townsfolk',130.425,'/inn',.32,14,'Downstairs, supper is served. Follow the line of tables into the new wing to find the organist at the keys.'],
  ['bedtime','One more story','Townsfolk',130.51,'/cottage-4',.27,12,'Under the family portrait, Sora tells Ash a story before bed.'],
  ['tidevault','The keeper’s treasures','Adventures',144.2,'/vault',.3,12,'Every island has a place in the vault now. Inspect a treasure to learn who brought it up from the deep.'],
  ['eclipse','A crown of darkness','Magic',7.063,'eclipse',.18,17,'The moon slips across the sun. Watch the windows of Highkeep as the valley slips into night before noon.'],
  ['tidecalling','The sea in a teacup','Magic',6.25,'lesson',.45,16,'Ida has almost given up. Edwin leans in with a hint, the wave breaks over the rim, and two new friends leave the court.'],
  ['hearthsong','A choir of flames','Magic',10.25,'lesson',.45,16,'Pippa sets out a row of cold lamps. The tower bells fall quiet as Tamsin learns to sing fire into the wicks.'],
  ['greenweaving','A garden underfoot','Magic',27.25,'lesson',.45,16,'On her third try, Una coaxes a garden out of the flagstones. Jasper stands beside her as the first flowers open.'],
  ['starlore','A handful of stars','Magic',44.25,'lesson',.45,16,'Thalia whispers the last instruction. Above Milo’s little bowl of water, a constellation turns in the falling snow.'],
  ['lanterns','The river of wishes','Townsfolk',15.585,'lanterns',.26,13,'Each family sets a wish afloat. At the turn of the river, the little lights gather beneath the stone bridge.'],
  ['clock','The clockmaker’s secret','Magic',.143,'clock',.21,17,'As noon approaches, look above the castle clock. A pair of gilded figures is about to give a performance.'],
  ['harbour','Bringing Redwake home','Adventures',91.025,'voyage-sail-1',.52,14,'Join Captain Dara Flint on the final approach to an expanded harbour. Watch the pilot guide Redwake between the piers.'],
  ['orrery','The wings of Starfall','Magic',12.54,'orrery',.255,17,'Three little worlds are turning above Starfall Tower. When the last falls into place, a constellation spreads its wings.'],
  ['lilies','A summer in miniature','Wilds',13.16,'lilies',.32,15,'Just above the weir, the lilies have opened. Watch the gleam of a dragonfly as it skims the pool beneath Whitewater Falls.'],
  ['vows','Beneath the chapel bells','Townsfolk',37.167,'recollection',.21,15,'Once rivals, Ada Reed and Alma Flint exchange their vows in the snow. In the square below, every table is set for the feast.'],
  ['borealis','The northern lights','Seasons',42.575,'borealis',.32,16,'Snow lies deep on the roofs of Highkeep. A shower of meteors crosses the green folds of the aurora as midnight approaches.'],
  ['firelight','A ring of fire','Magic',86.452,'flight-moon',.17,14,'Rurin has reached the winter crossing. Watch Ada Reed and Nivold draw a circle of fire over the river.'],
  ['theatre','The silver apple','Townsfolk',.445,'square',.36,15,'The puppeteers have given Othun a second chance. Will the knight put down his sword before the curtain falls?'],
  ['festival','A sky full of sparks','Seasons',.494,'shore',.36,14,'The first garlands are up. Look past the windmill as spring fireworks blossom over the slate roofs.'],
  ['garden','The rose keepers','Wilds',24.071,'glass',.48,13,'Follow the bees between four autumn rose beds. Each variety has a keeper, a lineage and a chance of carrying magical pollen.'],
  ['flight','On the wings of Zarys','Wilds',.04,'flight-sun',.43,17,'Take the morning watch above Highkeep. The red stormwing banks over the market, with a rider tucked between the wings.'],
  ['ruins','The Turquoise Font','Adventures',.54,'@expedition:1',.38,16,'Below the Elder Ruins, the Silver Foxes have found their way to a spring of impossible blue.'],
  ['escort','A friend at the ford','Wilds',7.454,'flight-sun',.19,15,'Alba Ashby and Zarys recognise Daeir at the river. Fly with them as they lead the wraith safely past the watchfires.'],
  ['winter','Snow on the spires','Seasons',41.09,'spire',.52,16,'Winter softens the busy streets. Watch chimney smoke rise through the falling snow on the hillside.'],
  ['monster','An uneasy truce','Wilds',2.05,'@monster',.51,15,'Saffra, a Runespine widow, has taken to the valley. The neighbours are already arguing over what to do about her.'],
  ['war','The border watch','Adventures',10.448,'flight-moon',.21,15,'The War of the Three Hills has reached the valley. Ride with Ada as Nivold lights a blue watchfire above the mill.'],
  ['wizard','The star reader','Magic',.10,'/wizard',.54,14,'Look inside Starfall Tower, where an intricate brass orrery spins over the work of the town’s spellcasters.'],
  ['inn','Five places at supper','Townsfolk',7.47,'/inn',.29,15,'Five neighbours warm themselves at the Gilded Hare. Outside, a visitor called Daeir has divided the town.'],
  ['bridge','The players arrive','Adventures',.005,'crossing',.54,13,'A travelling stage, a pipe organ and a very patient horse make their way over the Glass Bridge.'],
  ['aurora','The Silver Lance','Magic',12.57,'shore',.35,14,'Look high above the pass. On this clear summer night the Silver Lance draws brief silver lines across the sky.'],
  ['summer','The barley road','Seasons',15.26,'mill',.56,13,'Walk out past the hives for a summer afternoon among the grain. Across the field, the sails of the mill turn with the wind.'],
  ['dawn','The first morning','Seasons',0,'shore',.39,15,'Thirty-eight neighbours, a newly opened market and the first bells of spring. This is where the story of Mossmere begins.']
].map(([id,title,category,time,target,pace,seconds,text])=>({
 id,title,text,art:id,category,time,pace,seconds,seed:'1234',town:'Mossmere',code:'v4~'+time,
 ...(target.startsWith('@')?{focus:target.slice(1)}:target.startsWith('/')?{room:target.slice(1)}:{view:target}),
}))
export const categories=['All','Magic','Townsfolk','Wilds','Adventures','Seasons']
export const portraits=new Set(['keptdusk','keptnoon','keptslate','keptlight','keptroof','kepttown',...collection.map(m=>m.art),...seriesBooks.flatMap(s=>s.chapters.map(c=>c.art)),'founding','hay','copper','frost','towers','renewal','wave','bread','verse','ribbons','watchbell','orchard','omen','letters','dance','shell','nest','snowride','twigs','fledgling','sapling','blossom','pippin','legacy','basket'])
export function stamp(t){
 const c=calendar(null,t.time)
 const n=v=>String(v).padStart(2,'0')
 return c.season+' '+c.day+' · Year '+c.year+' · '+n(c.hour)+':'+n(c.minute)
}
export const illustration=m=>m.photo?.startsWith('data:image/webp;base64,')?m.photo:(import.meta.env?.BASE_URL??'/')+'moments/'+(portraits.has(m.art)?m.art:'dawn')+'.webp'
export function stageChapter(t,m){
 const row=t.events.find(e=>e.time===m.time&&setFor(e))
 if(!row||!(row.title===m.title||row.text.startsWith(m.text.replace(/…$/,''))))return m
 const {focus,room,floor,...chapter}=m
 return {...chapter,view:'recollection',art:setFor(row),pace:.215}
}
export function historyOf(t){
 return highlights(t,30).map(m=>stageChapter(t,{...m,seed:t.seed,town:t.name,code:memoryCode(t,m.time),pace:.37,seconds:14}))
}
export const unique=m=>JSON.stringify([String(m.seed),m.code,m.view,m.room,m.floor,m.focus,m.lens,m.orbit])
export function belongs(m){return collection.find(e=>unique(e)===unique(m))}
export function match(rows,category,search){
 const phrase=search.toLowerCase().trim().split(/\s+/)
 return rows.filter(m=>(category==='All'||m.category===category)&&phrase.every(s=>[m.title,m.text,m.town,m.category,stamp(m)].join(' ').toLowerCase().includes(s)))
}
export function momentURL(m,base,autoplay=false){
 const u=new URL(base)
 u.search='';u.hash=''
 const featured=belongs(m)
 if(featured)u.searchParams.set('scene',featured.id)
 else{
   u.searchParams.set('scene','visit')
   u.searchParams.set('seed',m.seed)
   for(const k of ['view','room','floor','focus','lens','orbit','art'])if(m[k])u.searchParams.set(k,m[k])
   u.hash='moment='+m.code
 }
 if(autoplay)u.searchParams.set('tour','1')
 return u.href
}
export function fromURL(href){
 const u=new URL(href),p=u.searchParams,id=p.get('scene')
 if(!id)return null
 if(id!=='visit')return collection.find(m=>m.id===id)||null
 if(!p.get('seed')||!u.hash.startsWith('#moment='))return null
 const row={seed:p.get('seed').slice(0,32),code:u.hash.slice(8),pace:.37,seconds:14,title:'A moment in the valley',text:'',art:'dawn'}
 for(const k of ['view','room','floor','focus','lens','orbit','art'])if(p.has(k))row[k]=p.get(k).slice(0,130)
 if(!portraits.has(row.art))row.art='dawn'
 if(row.focus&&!/^(?:[a-z]+:)?[a-z0-9-]+$/i.test(row.focus))delete row.focus
 return row
}
