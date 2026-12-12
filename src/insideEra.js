// The journal and the miniature read the same saved counters. The order of
// visits, the simulation speed and the animation clock have no bearing on them.
const designs={
  inn:[
    ['Roadside tavern','Two tables, a low bar and a hearth for travellers.'],
    ['Upstairs snug','A staircase leads up to a candlelit reading gallery.'],
    ['Music room','A vaulted side stage houses a great bank of gilded pipes.'],
    ['Grand gathering hall','A brass chandelier lights the feast. The musicians share their wing with a long supper table.']
  ],
  home:[
    ['First hearth','Plain bed linen, unpainted boards and the family workbench.'],
    ['Family table','Woven rugs, fresh flowers and a reading corner surround the supper table.'],
    ['Portrait room','The family has hung its likenesses in a new parlour and framed the bed with carved oak.'],
    ['Winter garden','The parlour opens onto a glass-fronted garden. A quilted canopy hangs over the bed.']
  ],
  farm:[
    ['Threshing room','A harvest bench and bundles of straw.'],
    ['Harvest house','Fresh panelling and a carved cornice shelter the harvest.'],
    ['Hayloft','A timber bay holds the sheaves above the threshing floor.'],
    ['Seed exchange','The hayloft opens onto a stall of seed trays and plants.']
  ],
  mill:[
    ['Grist mill','A pair of gears drives the mill.'],
    ['Flour house','The millers have fitted out the rafters and laid a new floor.'],
    ['Bakehouse','A vaulted brick oven glows in the new wing.'],
    ['Bread hall','Cooling loaves and a baker’s bench fill the extension.']
  ],
  smithy:[
    ['Forge','A hot forge and a bench for the smith.'],
    ['Guild forge','The guild has paid for dressed stone and carved beams.'],
    ['Armoury','A new wing displays blades with finely worked hilts.'],
    ['Royal armoury','A suit of plate stands watch over the sword rack.']
  ],
  market:[
    ['Trading yard','Three awnings shade the stalls.'],
    ['Guild market','The traders have decorated the yard and renewed its paving.'],
    ['Cloth arcade','A loom stands under a pitched roof beside the stalls.'],
    ['Silk exchange','A second stall displays stacks of bright folded silks.']
  ],
  wizard:[
    ['Observatory','A turning orrery marks the paths of the stars.'],
    ['Star chamber','New carvings and stonework frame the celestial dial.'],
    ['Crystal gallery','A great crystal turns in the new gallery.'],
    ['Astral library','A writing desk and a collection of grimoires fill the vaulted gallery.']
  ],
  castle:[
    ['Great chamber','A map of the valley lies before the throne.'],
    ['Royal court','Carved trim and fine marble adorn the hall.'],
    ['Hall of banners','Gilded standards and lances fill a new guardroom.'],
    ['Crown treasury','The guardroom now houses a chest of tribute and the crown.']
  ],
  chapel:[
    ['Sanctuary','The rose window lights the altar.'],
    ['Carved sanctuary','New masonry frames the rose window.'],
    ['Bell chapel','A bronze bell hangs in its own arched tower.'],
    ['Pilgrims’ chapel','A garden of votive lights grows beneath the bell.']
  ]
}
const counted=(n,noun)=>n+' '+noun+(n===1?'':'s')
const step=(n,a,b,c)=>n>=c?3:n>=b?2:n>=a?1:0
export function lodging(t){
  return (t.heroes||[]).filter(p=>p.status==='Resting'||p.status==='Visiting')
}
export function roomEvolution(t,id){
  const room=t.indoors?.rooms[id]||{}
  const level=t.buildings.find(b=>b.id===id)?.level||1
  const w=t.workshops||{},made=w.made||{},sold=w.sold||{}
  // Normalize different production scales to roughly comparable milestones.
  // A paid upgrade can bring construction forward even in a failing trade.
  const metric={
    inn:[sold.bread,4,'loaves sold'],market:[w.receipts,4,'gold from trade'],
    farm:[made.barley,3,'barley harvested'],mill:[made.flour,3,'flour ground'],
    smithy:[made.tools,.8,'tools forged'],chapel:[sold.elixir,.72,'elixirs sold'],
    wizard:[made.elixir,.8,'elixirs brewed'],castle:[w.wages,2,'gold in wages']
  }[id]
  if(metric){
    const [count=0,rate,unit]=metric
    const stage=Math.min(3,Math.max(level-1,step(count/rate,8,32,94)))
    const [name,detail]=designs[id][stage]
    const party=id==='inn'&&lodging(t)[0]
    const gear=party?' The shield by the casks belongs to '+party.name+'.':''
    return {stage,name,detail:detail+gear,record:count+' '+unit+' · Building level '+level,key:[stage,level].join('/')}
  }
  const family=t.people.filter(p=>p.homeId===id)
  const trees=t.orchard?.trees?.filter(o=>o.homeId===id)||[]
  const {meals=0,guests=0,friendships=0}=room
  const stage=step(meals+guests+friendships,2,9,22)
  const [name,detail]=designs.home[stage]
  // Each resident's miniature and quilt patch ages with them. Orchard cuttings
  // and jars from past harvests stay on the shelf through winter.
  const jars=Math.min(6,trees.reduce((n,o)=>n+(o.picked||0),0))
  const key=[stage,level,...family.map(p=>p.id+'-'+p.name+(p.age<15?'c':p.age>=60?'e':'a')),trees[0]?.species,jars].join('/')
  const tree=trees[0]
  const cutting=tree&&stage>=2?' A cutting of '+tree.name+' grows by the portraits.':''
  return {stage,name,detail:detail+cutting,record:counted(meals,'supper')+' · '+counted(guests,'guest'),family,trees,jars,key}
}
