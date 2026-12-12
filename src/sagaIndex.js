import {seriesBooks} from './timeSeries.js'
import {collection,stageChapter} from './momentIndex.js'
import {townSagas} from './sagas.js'
import {replay,memoryCode} from './memories.js'

const moment=(id,title,text)=>{
 const match=collection.find(m=>m.id===id)
 return {...match,title:title||match.title,text:text||match.text}
}
const scene=(art,time,view,title,text,category='Townsfolk',pace=.22,seconds=13)=>({
 id:'page-'+art,art,seed:'1234',town:'Mossmere',code:'v4~'+time,time,title,text,category,pace,seconds,
 ...(view[0]==='@'?{focus:view.slice(1)}:{view})
})
const act=(art,time,title,text)=>scene(art,time,'recollection',title,text)
const outlook=(art,time,title,people,houses,coins,text)=>({
 ...scene(art,time,'yearbook',title,text,'Seasons',.35,10),
 people,houses,coins
})
const chapters=ids=>ids.map(id=>moment(id))
// Counts at the instant the two sets of plates were exposed. The replay
// test checks these so a change in the simulation cannot silently age them.
const willow=[
 ['Dusk','keptdusk',[43,394],[43,394]],
 ['Raid','keptroof',[43,408],[43,433]],
 ['Hoist','keptnoon',[43,429],[45,397]],
 ['Tiles','keptslate',[43,365],[45,388]],
 ['Beacon','keptlight',[45,404],[46,456]],
 ['Year 2','kepttown',[68,907],[76,1361]]
]
const guarded=[
 ['The chapel answers','Forty favour sends a ward over the rooftops for three days. Daeir is still in the valley.'],
 ['Safe under the ward','Daeir withdraws. Rain slides off the intact roof, and the family stays at home.'],
 ['Two more places at table','No carpenter is needed at Willow House. The town has welcomed two more villagers than it did without the ward.'],
 ['The spell has faded','The ward is gone. Willow House still has its old slate and the builders have other work.'],
 ['A familiar shadow','Daeir has returned. There is no glass beacon on this roof, and this time the chapel is quiet.'],
 ['A different spring','One blessing altered the next year. Compare the two valleys at the same hour. Neither history changes your saved town.']
]
// Both routes are real replays. The only input that changes is the ward
// at 20:00 on the ninth day. The branch follows the story across chapters.
export function otherFate(story){
 const original=volumes.find(v=>v.id==='rebuild')
 if(story?.id!==original.id)return null
 if(story.warded)return original
 return {...original,warded:true,title:'Under the ward',chapters:original.chapters.map((m,i)=>({
   ...m,code:m.code+'~w8.5',title:guarded[i][0],text:guarded[i][1],art:willow[i][1],counts:willow[i][3]
 }))}
}
export const volumes=[
 {id:'years',title:'A valley through time',art:'frost',category:'Seasons',compare:true,
  text:'Stand above the same bend in the river from the first spring to the third. Watch the town double in size and Highkeep rise above the trees.',
  chapters:[
   outlook('founding',.055,'The founding spring',38,5,320,'Five cottages stand among the fruit trees. Thirty-eight neighbours are getting ready for their first season together.'),
   outlook('hay',13.086,'Water for the mill',43,7,370,'The weir holds a full head of water. Two more cottages have appeared, and the mill serves five new neighbours.'),
   outlook('copper',33.085,'Copper leaves',51,9,531,'Copper leaves cover the valley. Nine cottages shelter the town, and the first snows are only a few days away.'),
   outlook('frost',41.09,'The first deep snow',58,11,738,'Chimneys punctuate the white hillside. The town has welcomed twenty more people since the first spring.'),
   outlook('towers',77.086,'The new battlements',76,14,1506,'Highkeep has grown to its third tier above fourteen cottages. The fishery has expanded down by the water.'),
   outlook('renewal',101.085,'Spring returns',76,14,1943,'The town has twice its founding population. The rebuilt shipyard and chandlery join a larger fishery on the waterfront.')
 ]},
 {id:'clouds',title:'A city on the wind',art:'whalesong',category:'Adventures',
  text:'Fly with Lara and the calf she brings to the valley. Follow the mail ferry, visit the gardens of Ivorybell and hear a young voice lead the choir.',
  chapters:chapters(['whalesong','cloudwake','smallshadow','echoes','miststair','solo','ivorybell','choirhall'])},
 {id:'rebuild',title:'Two fates of Willow House',art:'derrick',category:'Townsfolk',compare:'fates',metrics:[['UsersRound','people'],['Coins','gold']],
  text:'Spend forty favour or let the raid play out. Drag the divider to compare both histories, then play a chapter to change the fate of Willow House.',
  chapters:chapters(['beforestrike','breach','derrick','tealroof','beacon','aftermath']).map((m,i)=>({...m,label:willow[i][0],counts:willow[i][2]}))},
 {id:'sunless',title:'The Sunless Sea',art:'spine',category:'Adventures',
  text:'Follow the first ferry into the dark. As the crew restore the islands, pilgrims take to the water and the empty plinths of Highkeep fill with treasure.',
  chapters:['soundings','sails','petals','spine','crossing','tidevault'].map(id=>moment(id))},
 {id:'makers',title:'By the hands of Mossmere',art:'loom',category:'Townsfolk',
  text:'Spend a morning with the three guilds. Then follow the townsfolk to supper in the new wing of the inn and home for a bedtime story.',
  chapters:['hours','loom','tradehall','twilight','bedtime'].map(id=>moment(id))},
 {id:'gossamer',title:'A widow in the ruins',art:'silk',category:'Wilds',
  text:'Watch the same spot beside the old arches as a Runespine widow settles, receives an offering and leaves a little of her magic in the soil.',
  chapters:['silk','offerings','wildlace'].map(id=>moment(id))},
 {id:'magic',title:'The four schools',art:'greenweaving',category:'Magic',
  text:'In a courtyard above the roofs, four apprentices try their first spells. Follow their teachers through a year of rain, flame, flowers and stars.',
  chapters:['tidecalling','hearthsong','greenweaving','starlore'].map(id=>moment(id))
 },
 ...seriesBooks,
 {id:'verse',title:'The missing verse',art:'vows',category:'Townsfolk',
  text:'A guard and an innkeeper quarrel over a song. Follow Ada Reed and Alma Flint across twenty-five years, from their first duet to a letter from Greywood.',
  chapters:[
   act('verse',3.417,'A song for two','Alma runs out of words. Ada picks up the missing verse, the whole inn joins in, and two old rivals make peace.'),
   act('ribbons',4.167,'The walk home','The day after their duet, Alma and Ada leave the fair together. They hold hands all the way home.'),
   moment('war','The border watch','The War of the Three Hills calls Ada away. Above the mill she and Nivold tend the blue watchfire.'),
   moment('vows'),
   act('orchard',98.167,'The apple tree','In their third spring, Ada and Alma plant a little apple tree outside their cottage.'),
   act('dance',880.18,'Their wedding song','Alma is sixty-nine now. The tune from the wedding is playing, and she takes Ada out to dance once again.'),
   scene('letters',1152.346,'wagon-2045','We still write','Alma takes the west road to Greywood. Ada inherits their apple tree on the day it blooms. “We still write to one another,” she says.')
 ]},
 {id:'frostflower',title:'The frost flower',art:'escort',category:'Magic',
  text:'A farmer learns to call water. When a wraith leaves a frost flower on the window, her neighbour sounds the alarm. Two winters later, the sign returns.',
  chapters:[
   act('wave',6.26,'A wave in a cup','Ida Hart has nearly given up on Tidecalling. Edwin whispers a hint and water rises out of a cup, curling around a finger.'),
   moment('escort','A mark on the glass','Ida recognises Daeir by a frost flower left on the window. Alba guides the wraith past the watchfires while Hollis runs for the guard.'),
   scene('watchbell',8.46,'square','The watch against Daeir','Hollis sounds the alarm. Daeir flees, and Ida loses her chance to make peace. The players put the quarrel on stage while the two farmers become rivals.'),
   act('bread',30.167,'Half a loaf','A storm breaks over the town. Months of hurt give way to a handshake over a loaf of bread.'),
   scene('omen',99.975,'@monster','An offering for Omareth','A second frost flower. This time Hollis carries the bowl as Ida sings her Tidecalling charm. Watch Omareth the Swift turn back towards the hills.','Wilds',.161,15)
 ]},
 {id:'nest',title:'A nest beyond the pass',art:'snowride',category:'Wilds',
  text:'Sable keeps a piece of eggshell in her pocket. The tiny creature that answered the tap of her spoon will one day carry her over the winter valley.',
  chapters:[
   scene('shell',3.02,'@aerie:star','A spoon and a shell','Zarea has hatched. A tap of Sable Whitlock’s spoon brings an answer from the spire.','Wilds'),
   scene('nest',12.04,'flight-star','The wrong chimney','Zarea ventures across the river after Zarys. The fledgling comes down on the wrong chimney.','Wilds',.23),
   scene('snowride',37.045,'flight-star','Flying through snow','Sable is in the saddle for a winter flight. Far below, the valley is contending with Saffith.','Wilds'),
   scene('twigs',38.018,'aerie','The first bundle','Zarea takes twigs over the pass to start a new roost. A fresh egg lies in the aerie.','Wilds'),
   scene('fledgling',43.016,'@aerie:star','A different call','The same perch has a new occupant. Celia Copperpot is learning how to care for Kyrea.','Wilds')
 ]},
 {id:'pippin',title:'Saffron Pippin',art:'pippin',category:'Wilds',
  text:'Two women plant an apple tree. A raid nearly costs them the first harvest, and a gift of one apple begins a tradition that outlasts their time together.',
  chapters:[
   act('orchard',98.167,'A tree of their own','In the third spring of Mossmere, Ada Reed and Alma Flint plant an apple tree. Alma, the elder of the two, is its first keeper.'),
   scene('sapling',98.25,'fruit-apple-902','By the cottage door','The sapling barely reaches the windowsill. Its name is Saffron Pippin.','Wilds'),
   scene('blossom',105.1,'fruit-apple-902','Blossom time','A week after planting, pink flowers open at the tips of the branches. Summer will tell how many set fruit.','Seasons'),
   scene('pippin',123.133,'fruit-apple-902','Five apples left','Rurin broke branches in a raid on the outskirts. Five apples still cling to the tree, with four days until the harvest.','Wilds'),
   scene('basket',126.963,'basket-apple-902','One for Rowan','Only three apples survive until picking day. Alma keeps two for the household and sends one to Rowan Peregrin.'),
   scene('legacy',1152.115,'fruit-apple-902','The next keeper','The day Alma retires to Greywood, Ada inherits a tree in blossom. It has yielded 160 apples. Neighbours have received 45 of them.','Seasons')
 ]},
 {id:'skies',title:'The sky watchers',art:'borealis',category:'Magic',
  text:'Keep a year of observations from the valley. The clockmakers track the sun, the tower reads the stars and a winter night brings two wonders at once.',
  chapters:['clock','eclipse','orrery','aurora','borealis'].map(id=>moment(id))},
]
export function localVolumes(t){
 const code=memoryCode(t)
 if(!code)return []
 return townSagas(t).map(s=>({...s,seed:String(t.seed),source:code,chapters:s.chapters.map(m=>stageChapter(t,m))}))
}
export function sagaURL(saga,base,index=0,tour=true){
 const u=new URL(base);u.hash='';u.search=''
 u.searchParams.set('saga',saga.id)
 if(saga.warded)u.searchParams.set('ward','1')
 if(saga.source){
   u.searchParams.set('seed',saga.seed)
   u.hash='chronicle='+saga.source
 }
 if(index)u.searchParams.set('chapter',index+1)
 if(!tour)u.searchParams.set('tour','0')
 return u.href
}
export function readSaga(href,nameFor){
 const u=new URL(href),p=u.searchParams
 const id=p.get('saga')
 if(!id)return null
 let story=volumes.find(s=>s.id===id)
 if(id==='rebuild'&&p.get('ward')==='1')story=otherFate(story)
 if(!story&&id.startsWith('saga-')&&u.hash.startsWith('#chronicle=')){
   const seed=p.get('seed')
   if(!seed||seed.length>32)return null
   const t=replay(seed,nameFor(seed),u.hash.slice(11))
   if(t)story=localVolumes(t).find(s=>s.id===id)
 }
 if(!story)return null
 const index=Number(p.get('chapter')||1)-1
 if(!Number.isInteger(index)||index<0||index>=story.chapters.length)return null
 return {story,index,chapter:story.chapters[index],tour:p.get('tour')!=='0'}
}
