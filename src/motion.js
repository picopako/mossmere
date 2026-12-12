import {guildOf} from './guildLife.js'
import * as T from 'three'
import { makeMonster, makePerson } from './actors.js'
import { Batch, rng, clamp, TAU } from './geometry.js'
import { calendar } from './sim.js'
import { theatreMark, theatreSeats } from './troupe.js'

const { sin, cos, atan2, hypot, abs } = Math
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
const angle = (a, b) => atan2(sin(b - a), cos(b - a))
const pick = (actor, list) => list[Math.floor(actor.rand() * list.length)]

// The painted roads cross objects in the square. Route around the actual
// market stalls, fountain, field fences and bridge piers instead of cutting
// straight towards the building centres. Coordinates are doorsteps, not lots.
function bankX(map, x, z, clearance) {
  if (x > -4 || x < -18 || map.onBridge(x, z)) return x
  const direction = x < map.riverX(z) ? -1 : 1
  for (let i = 0; i < 3; i++) {
    const room = map.distance(x, z)
    if (room >= clearance) break
    x += direction * (clearance - room)
  }
  return x
}

// Private spurs off the barley road. Quays are fixed in world space even on
// seeds whose roads bend. A plank has a height, a land node uses walkY.
function waterfront(map, point, path) {
  const add=(name,x,z,y)=>point(name,x,z,true,y)
  const spur=(name,prev,x,z,y)=>{
    add(name,x,z,y)
    path(prev,name)
  }
  // Match the last overlapping tread of bridgeToBank in harbour.js. Each
  // narrow approach has its own bank height, even on the eastern cliffs.
  const gangway=(id,from,x,z,y)=>{
    let v=z-.346,ground=map.height(x,v)
    while(v>z-5.28 && ground<-.019){v-=.083;ground=map.height(x,v)}
    spur(id+'Bank',from,x,v,ground+.084)
    spur(id+'Ramp',id+'Bank',x,z,y)
  }
  spur('netRoad','hops',18.051,7.29)
  spur('headland','netRoad',20.29,9.04)
  spur('waxRoad','headland',23.027,9.19)
  spur('ribRoad','waxRoad',24.285,9.18)
  spur('cargoRoad','ribRoad',31.532,8.61)
  spur('customsRoad','cargoRoad',35.005,8.93)
  gangway('fishery','netRoad',18.051,11.7615,.174)
  // Round the pennant and the rope barrel. The long outer pier is clear
  // except for a box by the water and the bollards at each end.
  spur('netFlag','fisheryRamp',18.52,11.935,.174)
  spur('netPost','netFlag',18.807,12.247,.174)
  spur('netTurn','netPost',19.329,12.38,.174)
  spur('netCrate','netTurn',19.331,14.418,.174)
  spur('netSide','netCrate',19.584,15.025,.174)
  spur('netWinch','netSide',19.331,15.651,.174)
  spur('netEnd','netWinch',19.331,17.625,.174)
  gangway('chandlery','waxRoad',23.027,12.046,.347)
  spur('waxDoor','chandleryRamp',23.269,12.355,.347)
  spur('waxLamp','waxDoor',23.276,12.831,.347)
  gangway('shipyard','ribRoad',24.285,12.3825,.244)
  spur('ribStack','shipyardRamp',24.269,12.56,.244)
  spur('ribBench','ribStack',25.28,12.557,.244)
  gangway('warehouse','cargoRoad',31.532,11.8075,.333)
  spur('cargoStack','warehouseRamp',31.515,11.96,.333)
  spur('cargoHoist','cargoStack',30.41,11.96,.333)
  gangway('harbourmaster','customsRoad',35.005,12.4805,.398)
  spur('customsCorner','harbourmasterRamp',35.543,12.642,.398)
  spur('customsSide','customsCorner',35.558,14.345,.398)
  // The lighthouse has no mainland bridge. Reach its causeway from the
  // Customs House under the gallery, between the two supporting posts.
  spur('customsPile','customsSide',35.577,14.742,.398)
  spur('customsBarrel','customsPile',35.738,15.057,.398)
  spur('customsPorch','customsBarrel',35.683,15.373,.398)
  spur('customsDoor','customsPorch',33.648,15.247,.398)
  spur('lampBridge','customsDoor',33.616,15.56,.408)
  spur('lampBase','lampBridge',33.25,17.441,.408)
  spur('lampRock','lampBase',33.503,17.677,.432)
}

const shifts = {
  fishery:['netWinch','netEnd','netCrate'],
  chandlery:['waxLamp','waxDoor'],
  shipyard:['ribBench','ribStack'],
  warehouse:['cargoHoist','cargoStack'],
  harbourmaster:['customsSide','customsCorner'],
  lighthouse:['lampRock','lampBase'],
}

// Workers gather on the bank before the harbour pays the 10 o'clock
// roster. This gives them time to get across town even from the west gate.
// No one walks on a projected platform, and a cancelled shift sends them
// back to their ordinary schedule. The paid roster is always authoritative.
function morningCall(town,hour) {
  const h=town.harbour
  if(!h || hour<6 || hour>=10 || town.time+((10-hour)/24)<=h.born+1 ||
    town.weather==='Storm'||town.gold<12)return null
  const d=Math.floor(town.time+1/3+1e-7)
  const call={}
  function muster(job,road){
    const workers=town.people.filter(p=>p.job===job&&p.wallet)
    const p=workers[d%workers.length]
    if(p)call[p.id]=road
  }
  if(!town.war||town.wardUntil>town.time)muster('Fisher','fisheryBank')
  const works=h.buildings.find(b=>b.phase!=='open')
  if(works&&!town.war&&h.deliveries>=works.calls&&town.time+((10-hour)/24)>=h.born+works.day){
    const planned=works.phase==='planned'
    if(planned&&(town.gold<works.gold+50||town.wood<works.wood+16))return call
    const road={chandlery:'waxRoad',shipyard:'ribRoad',warehouse:'cargoRoad',harbourmaster:'customsRoad'}
    const bank=works.id==='lighthouse'?'harbourmasterBank':works.id+'Bank'
    muster('Carpenter',planned&&road[works.id]||bank)
  }
  return call
}

// The same surface samples drive both foot placement and shadow tangents.
// Apart from entry to a gangway, relief is unaffected by the private routes.
function pavement(a,x,z,walkY) {
  const u=a.node,v=a.target
  if(u.y==null&&v?.y==null)return walkY(x,z)
  if(!v||u.y===v.y)return u.y
  if(u.y==null||v.y==null){
    const bank=u.y==null?v:u
    return walkY(x,z)+.084*clamp(1-hypot(bank.x-x,bank.z-z)/.24)
  }
  const dx=v.x-u.x,dz=v.z-u.z
  return u.y+(v.y-u.y)*clamp(((x-u.x)*dx+(z-u.z)*dz)/(dx*dx+dz*dz))
}

export function streets(map) {
  const nodes = []
  const named = {}
  function point(name, x, z, port=false, y=undefined) {
    // This flight of stone steps and the high bridge are fixed meshes.
    if (!port && map.warp && !['steps', 'castle', 'bridgeWest', 'bridge', 'bridgeEast'].includes(name)) {
      [x, z] = map.warp(x, z)
    }
    x = bankX(map, x, z, 1.05)
    const n = { name, x, z, port, y, i: nodes.length, edges: [] }
    nodes.push(n)
    named[name] = n
    return n
  }
  function path(...args) {
    let last
    for (const arg of args) {
      const node = typeof arg === 'string' ? named[arg] : point(...arg)
      if (last) {
        last.edges.push(node)
        node.edges.push(last)
      }
      last = node
    }
  }
  const bx = map.bx, bz = map.bridgeZ
  path(['west', -20.5, 5.15], ['wizard', -16.1, 4.57], ['bank', -14.4, 3.44],
    ['bridgeWest', bx - 3.48, bz], ['bridge', bx, bz], ['bridgeEast', bx + 3.48, bz],
    ['forgeCross', -5.71, 2.27], ['smithy', -4.21, 2.02], ['westStalls', -2.52, 2.05],
    ['stallCorner', -2.02, .62], ['highCross', -1.32, .22], ['hall', .75, .04],
    ['eastCross', 3.53, .55], ['inn', 5.42, 1.02], ['orchard', 8.31, .27],
    ['grain', 10.2, .02], ['mill', 12.58, -.19], ['fork', 15.31, -.04],
    ['farm', 18.18, .58], ['eastRoad', 20.94, 1.32], ['east', 23, 2.03])
  path('highCross', ['ridge', -1.42, -1.42], ['court', -1.28, -2.51],
    ['steps', -1.3, -3.41], ['castle', -1.3, -5.14])
  path('westStalls', ['fruit', -1.48, 3.47], ['poolWest', -.48, 4.15],
    ['market', .84, 4.86], ['poolEast', 2.26, 4.39], ['ribbons', 3.57, 3.76],
    ['eastStalls', 4.08, 2.21], 'eastCross')
  path('court', ['courtyard', 1.88, -2.74], ['innBack', 3.54, -3.92],
    ['chapel', 5.33, -5.49], ['chapelGate', 7.72, -5.65],
    ['hedge', 8.96, -3.45], 'orchard')
  path('chapelGate', ['north', 11.27, -7.33], ['windward', 15.59, -6.8],
    ['millGate', 15.68, -2.2], 'fork')
  path('orchard', ['ale', 8.12, 2.84], ['turn', 7.95, 5.42],
    ['garden', 6.96, 6.27], ['green', 4.63, 6.58], ['lane', 2.66, 6.81],
    ['well', .18, 8.21], ['cottages', -3.33, 8.58], ['wood', -5.64, 8.39],
    ['willow', -6.29, 5.25], 'forgeCross')
  path('market', ['south', .88, 6.36], 'well', ['bend', -1.28, 10.35],
    ['dock', -1, 13.5], ['quay', 1.44, 13.08], ['gate', 5.57, 11.29],
    ['meadow', 7.37, 8.71], 'garden')
  path('ribbons', 'green')
  path('lane', 'south')
  path('farm', ['barn', 18.13, 3.89], ['hops', 15.72, 5.32],
    ['barley', 12.23, 5.5], ['hives', 10.38, 5.48], 'turn')
  path('wizard', ['tower', -14.16, .64], ['rune', -14.91, -2.64], ['ruins', -16.67, -4.47])
  path('wizard', ['forest', -14.79, 7.32], ['river', -14.06, 9.2])
  const publicNodes=nodes.slice()
  waterfront(map,point,path)
  // Dead ends keep other traffic, new homes and monster routes on the
  // public street network. Each row is approached from the nearest aisle.
  const stage=map.warp?map.warp(...theatreMark):theatreMark
  for(const seat of theatreSeats){
    path(seat.aisle,[seat.name,seat.x,seat.z])
    named[seat.name].stage=stage
  }
  const nearest = (x, z) => {
    let result, d = Infinity
    for (const n of publicNodes) {
      const r = (x - n.x) ** 2 + (z - n.z) ** 2
      if (r < d) { result = n; d = r }
    }
    return result
  }
  // A single all-pairs lookup per map keeps per-person navigation constant time.
  const costs = nodes.map(() => new Float64Array(nodes.length).fill(Infinity))
  const next = nodes.map(() => [])
  for (const a of nodes) {
    costs[a.i][a.i] = 0
    for (const b of a.edges) {
      costs[a.i][b.i] = dist(a, b)
      next[a.i][b.i] = b
    }
  }
  for (const k of nodes) for (const a of nodes) for (const b of nodes) {
    const cost = costs[a.i][k.i] + costs[k.i][b.i]
    if (cost < costs[a.i][b.i]) {
      costs[a.i][b.i] = cost
      next[a.i][b.i] = next[a.i][k.i]
    }
  }
  for (const [key, [x,z]] of Object.entries(map.slots)) {
    if (!named[key]) named[key] = nearest(x, z)
  }
  return { nodes, named, nearest, next, costs }
}

// A single transparent draw for all soft contact shadows, including the
// projection of a flying creature. These never enter the portrait hierarchy.
function makeShadows() {
  const size = 32
  const pixels = new Uint8Array(size * size * 4)
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const d = ((i + .5) / 16 - 1) ** 2 + ((j + .5) / 16 - 1) ** 2
    pixels.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - d) ** 2.4)], (j * size + i) * 4)
  }
  const map = new T.DataTexture(pixels, size, size)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map, color: 0x261915, transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -3 }), 128)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.name = 'Contact shadows'
  mesh.raycast = () => {}
  mesh.frustumCulled = false
  mesh.count = 0
  return mesh
}

function standard() {
  const batch = new Batch()
  batch.cyl(0x5c3523, -.254, .9, -.078, .022, 1.67, .022)
  batch.dot(0xffcb58, -.254, 1.78, -.078, .059, .106, .059)
  const mast = batch.mesh(null, false)
  const flag = new Batch()
  flag.box(0x9e1c36, -.298, 0, 0, .601, .342, .027)
  flag.box(0xffc05f, -.299, .154, 0, .603, .033, .033)
  flag.box(0xffc05f, -.299, -.154, 0, .603, .033, .033)
  flag.box(0xffd67f, -.235, 0, 0, .131, .131, .04, 0, 0, Math.PI / 4)
  flag.box(0xffdf98, -.507, 0, 0, .042, .34, .04)
  const silk = flag.mesh(null, false)
  silk.position.set(-.254, 1.49, -.078)
  mast.add(silk)
  return { mast, silk }
}

const places = {
  farm: ['farm', 'hops', 'barley', 'barn', 'grain', 'hives', 'fork'],
  castle: ['castle', 'court', 'ridge', 'courtyard', 'highCross'],
  market: ['fruit', 'poolWest', 'market', 'poolEast', 'eastStalls', 'ribbons', 'westStalls', 'hall'],
  mill: ['mill', 'millGate', 'fork', 'grain'],
  inn: ['inn', 'eastStalls', 'eastCross', 'ale', 'orchard'],
  chapel: ['chapel', 'chapelGate', 'innBack', 'north'],
  smithy: ['forgeCross', 'smithy', 'westStalls'],
  cottages: ['well', 'south', 'cottages', 'wood', 'green', 'willow', 'meadow', 'bend'],
  wizard: ['tower', 'wizard', 'rune'], ruins: ['ruins', 'rune', 'tower'],
}
const homes = ['cottages', 'wood', 'well', 'bend', 'green', 'meadow', 'lane', 'gate', 'willow']
const commons = ['poolEast', 'westStalls', 'garden', 'forgeCross', 'court', 'barley', 'inn', 'willow', 'market', 'bridgeWest', 'grain', 'south', 'windward', 'wood', 'ale', 'wizard', 'turn', 'gate', 'dock']
const lodgings = [...homes, 'wizard', 'inn', 'windward', 'farm', 'chapel', 'castle', 'mill', 'smithy', 'west']
const occupational = {
  Guard: ['castle', 'court', 'ridge', 'forgeCross', 'bridgeEast'],
  Fisher: ['dock', 'river', 'bridgeEast', 'quay'],
  Beekeeper: ['hives', 'barley', 'hops'],
  Woodcutter: ['wood', 'forest', 'willow', 'river'],
  Ranger: ['ruins', 'rune', 'wizard', 'forest', 'bridgeWest'],
  Baker: ['grain', 'inn', 'eastStalls', 'mill'],
  Merchant: ['westStalls', 'fruit', 'ribbons', 'poolEast', 'market', 'inn', 'grain'],
  Child: ['well', 'cottages', 'south', 'green', 'lane'],
}

// The first stop is a lair. The rest are reachable approaches to patrol.
const ranges = {
  orchard: ['orchard','grain','garden','ale','hedge'],
  ruins: ['ruins','rune','tower','wizard'],
  river: ['river','forest','bank','bridgeWest','bridgeEast'],
  forest: ['forest','river','west','wizard'],
  quarry: ['windward','north','millGate','fork'],
  streets: ['well','lane','green','market','eastCross','inn'],
}
const awakeAt = (hours, h) => hours === 'night' ? h >= 19 || h < 6 :
  hours === 'twilight' ? (h >= 5 && h < 9) || (h >= 17 && h < 21) :
  hours === 'day' ? h >= 6 && h < 19 : true

export class Residents {
  constructor(scene, map, town) {
    this.scene = scene
    this.map = map
    this.streets = streets(map)
    this.entries = new Map()
    this.actors = new Map()
    this.shadows = makeShadows()
    this.matrix = new T.Matrix4()
    this.time = 0
    this.serial = town.serial
    this.scene.add(this.shadows)
    this.sync(town)
    this.update(0, 0, town)
  }

  add(key, kind, id, person, node, obj, index = 0) {
    const rand = rng(this.map.seed + ':routes:' + key + ':' + id)
    Object.assign(obj.userData, { kind, key, id, person })
    obj.traverse(child => { child.castShadow = false })
    if (kind === 'hero') obj.scale.setScalar(1.07)
    const a = {
      key, id, kind, person, obj, rand, index,
      x: node.x + (rand() - .5) * .48, z: node.z + (rand() - .5) * .46, node,
      target: null, dest: null, wait: rand() * 2.4, facing: (rand() - .5) * 2.8,
      speed: (.74 + rand() * .41) * (person?.age > 64 ? .86 : 1),
      lane: .11 + rand() * .17, salt: rand() * TAU, clock: rand() * 8,
      px: 0, pz: 0, active: true, size: obj.scale.x, scale: 1, chat: null,
    }
    this.entries.set(key, obj)
    this.actors.set(key, a)
    this.scene.add(obj)
    obj.rotation.y = a.facing
    obj.position.set(a.x, this.map.walkY(a.x, a.z), a.z)
    return a
  }

  remove(a) {
    this.actors.delete(a.key)
    this.entries.delete(a.key)
    a.obj.removeFromParent()
    const geometries = new Set()
    a.obj.traverse(o => { if (o.geometry) geometries.add(o.geometry) })
    for (const g of geometries) g.dispose()
    if (a.flag) {
      a.flag.mast.material.dispose()
      a.flag.silk.material.dispose()
    }
  }

  sync(town) {
    const alive = new Set()
    const { named } = this.streets
    const { hour }=calendar(town)
    const harbour=town.harbour
    const gathering=morningCall(town,hour)
    const onDuty=hour>=10 && hour<20 && harbour?.workers?.length
    for (const p of town.people) {
      const key = 'person:' + p.id
      alive.add(key)
      const survey=!!p.chamberId || town.depths?.locals?.some(group=>group.chamberId&&group.memberIds.includes(p.id))
      const atGuild=!!guildOf(town,p.id)
      const available=!survey && !atGuild && !p.insideId && !p.gatherStop && !p.lifeStop && !/Asleep at home|at the tower$|at the bridge$|by the gate$/.test(p.activity)
      const muster=available&&gathering?.[p.id]||null
      const paid=onDuty && available && harbour.workers.find(w=>w.personId===p.id)
      const site=paid && harbour.buildings.find(b=>b.id===paid.harbourId && b.phase!=='planned')
      const duty=site && shifts[site.id]?site.id:null
      let a = this.actors.get(key)
      if (a && (a.job !== p.job || a.old !== (p.age > 59))) {
        this.remove(a)
        a = null
      }
      if (!a) {
        const count = p.id - 1
        const office = occupational[p.job] || places[p.buildingId] || commons
        const spot = count % 3 === 1 ? office[count % office.length] :
          count % 3 === 2 ? homes[Math.floor(count / 3) % homes.length] : commons[Math.floor(count / 3) % commons.length]
        // A restored mid-shift worker starts at the workplace, without
        // relocating any actor that already exists in the running scene.
        const seating = !duty&&!p.lifeStop&&named[p.gatherStop]?.stage && named[p.gatherStop]
        const start = duty ? named[shifts[duty][0]] : seating || (count >= 38 ? named[p.homeId] : named[spot])
        a = this.add(key, 'person', p.id, p, start, makePerson(p, town.seed))
        if(seating){
          a.x=start.x;a.z=start.z
          a.obj.rotation.y=a.facing=atan2(start.stage[0]-a.x,start.stage[1]-a.z)
        }
        if(duty){
          a.x=start.x;a.z=start.z
          a.obj.position.set(a.x,start.y,a.z)
        }
        a.job = p.job
        a.old = p.age > 59
        a.home = named[p.homeId]
        if (p.activity === 'Asleep at home') {
          a.active = false
          a.scale = 0
          a.obj.visible = false
          a.node = a.home
          a.x = a.home.x
          a.z = a.home.z
        }
      }
      a.person = a.obj.userData.person = p
      a.surveying=survey||atGuild||!!p.insideId||!!p.flightId
      if(duty!==a.duty){
        a.duty=duty
        a.obj.userData.shift=duty?{harbourId:duty,activity:duty==='fishery'?'Hauling nets at '+site.name:
          (site.phase==='open'?'Finishing work at ':'Building ')+site.name}:null
        if(duty){a.chat=null;a.wait=0}
      }
      const activity=a.obj.userData.shift?.activity||p.activity
      if (a.activity !== activity || a.homeId !== p.homeId || a.lifeStop !== (p.lifeStop||p.gatherStop) || a.muster!==muster) {
        a.muster=muster
        a.lifeStop = p.lifeStop||p.gatherStop
        a.activity = activity
        a.homeId = p.homeId
        a.home = named[p.homeId]
        this.schedule(a)
        // Reverse on the current edge instead of finishing a long trip in
        // the wrong direction when a shift or a personal story interrupts.
        if(a.target && a.dest && (duty||muster||a.target.port||a.node.port) &&
          this.streets.next[a.node.i][a.dest.i]!==a.target) {
          const target=a.node
          a.node=a.target
          a.target=target
          a.tx=target.x
          a.tz=target.z
        }
      }
    }
    for (const party of town.heroes) {
      if (party.chamberId) continue
      party.members.forEach((name, i) => {
        const key = 'hero:' + party.id + ':' + i
        alive.add(key)
        let a = this.actors.get(key)
        if (!a) {
          const person = town.depths?.heroes.find(h=>h.id===party.memberIds?.[i]) ?? { id: key, name, age: 24 + (i * 11 + party.id) % 18, job: ['Guard', 'Mage', 'Ranger'][i % 3], sex: (party.id + i) % 2 ? 'f' : 'm' }
          const start = party.status === 'Visiting' ? (party.id === 1 ? 'grain' : 'eastRoad') : party.status === 'Resting' ? 'inn' : 'bridgeWest'
          a = this.add(key, 'hero', party.id, person, named[start], makePerson(person, town.seed, true), i)
          a.x += i * .85
          a.z += (i % 2 ? .31 : -.23)
          a.speed = 1.32 + (i % 2) * .018
          a.lane = .03 + i * .125
          a.wait = i * .17
        }
        a.party = party
        if (a.status !== party.status) {
          a.status = party.status
          const stop = ({ Visiting: 'inn', Resting: 'inn', Exploring: 'ruins', Defending: 'court', Hunting: 'bridgeWest' })[party.status]
          a.dest = named[stop || 'inn']
          if (party.status !== 'Visiting') a.wait = i * .52
        }
      })
    }
    if (town.monster) {
      const m = town.monster
      alive.add('monster')
      let a = this.actors.get('monster')
      if (a && a.id !== m.id) { this.remove(a); a = null }
      if (!a) {
        const range = ranges[m.habitat] || ranges.ruins
        a = this.add('monster', 'monster', m.id, null, named[range[0]], makeMonster(m.species, town.seed + ':' + m.name, m.genome))
        a.species = m.species
        a.obj.name = m.name
        a.size = m.species === 'dragon' ? 1.22 : .84
        a.baseSpeed = ({ wolf: 1.49, slime: .65, spider: 1.15, golem: .62, wraith: 1.03, dragon: 1 })[m.species] || 1
        a.territory = range.map(key => named[key])
        a.den = a.territory[0]
        a.patrol = 0
        a.reconsider = 0
        a.lane = 0
        a.wait = .2
        a.dest = a.den
        a.flight = 0
        a.orbitX = a.x
        a.orbitZ = a.z
        a.radius = 1.7
        a.obj.userData.species = m.species
      }
      a.monster = m
    }
    if (town.war) {
      const count = 5 + Math.ceil(3 * town.war.strength / town.war.maxStrength)
      for (let i = 0; i < count; i++) {
        const key = 'war:' + i
        alive.add(key)
        let a = this.actors.get(key)
        if (!a) {
          const p = { name: town.war.enemy + ' sentry', id: 'invasion' + i, job: 'Guard', age: 33, sex: i % 3 ? 'm' : 'f' }
          a = this.add(key, 'war', i, p, named.eastRoad, makePerson(p, town.seed + ':border'), i)
          a.x += Math.floor(i / 2) * .84
          a.z += (i % 2 ? .31 : -.31) + Math.floor(i / 2) * .17
          a.lane = i % 2 ? .29 : -.27
          a.speed = .92
          a.wait = Math.floor(i / 2) * .64
          a.dest = named.grain
          if (i === 0 || i === 4) {
            a.flag = standard()
            a.obj.add(a.flag.mast)
          }
        }
      }
    }
    for (const [key, a] of this.actors) if (!alive.has(key)) this.remove(a)
    if (town.serial !== this.serial) {
      for (const e of town.events) {
        if (e.id <= this.serial) break
        if (e.type !== 'society' || !e.personId || !e.otherId) continue
        const a = this.actors.get('person:' + e.personId)
        const b = this.actors.get('person:' + e.otherId)
        if (!a || !b || !a.active || !b.active || a.duty || b.duty || a.muster || b.muster || a.surveying || b.surveying || a.dest?.stage || b.dest?.stage || dist(a, b) > 11) continue
        const place = this.streets.nearest((a.x + b.x) / 2, (a.z + b.z) / 2)
        a.chat = { other: b, until: this.time + 8 }
        b.chat = { other: a, until: this.time + 8 }
        a.dest = b.dest = place
        a.wait = b.wait = 0
        break
      }
      this.serial = town.serial
    }
  }

  // Decide on the next destination occasionally, leaving the actual route
  // and foot placement to the same street graph that the residents use.
  instinct(a, town) {
    const m = a.monster, mood = m.temperament || 'curious'
    const awake = m.awake ?? awakeAt(m.activeHours, calendar(town).hour)
    if (a.awake === awake && this.time < a.reconsider) return
    const changed = a.awake !== awake
    a.awake = awake
    a.reconsider = this.time + .72 + a.rand() * .48
    const { named, nearest, costs, next } = this.streets
    if(a.species==='dragon')a.node=nearest(a.x,a.z)
    const people = []
    let closest, intruder, hero
    for (const b of this.actors.values()) {
      if (b === a || !b.active || b.sleeping) continue
      people.push(b)
      if (!closest || dist(a,b)<dist(a,closest)) closest=b
      if (!intruder || dist(a.den,b)<dist(a.den,intruder)) intruder=b
      if (b.kind==='hero' && (!hero || dist(a,b)<dist(a,hero))) hero=b
    }
    const bond = town.lore?.creatures?.[m.name]?.friendId
    const friend = people.find(b=>b.kind==='person' && b.id===bond)
    const guardian = people.find(b=>b.kind==='person' && b.id===m.guardian)
    const near = closest && dist(a,closest)<3.5
    const stop = b => nearest(b.x,b.z)
    const ready = changed || !a.dest || (a.node===a.dest && a.wait<=0) ||
      (a.species==='dragon' && this.time>=(a.newOrbit || 0))
    const elsewhere = list => {
      const options = list.filter(n=>n!==a.node)
      return pick(a,options.length ? options : list)
    }
    let goal=a.dest, watch=null
    let pace=awake ? 1 : .62
    if(mood==='skittish' && near && closest!==friend && (awake || dist(a,closest)<1.45)) {
      // Pick a clear exit, accounting for how far it is by road. A tempting
      // hiding place across the river is no help if the bridge is occupied.
      let best=-Infinity
      for(const n of [...a.node.edges,...a.territory,named.forest,named.west,named.east,named.dock]){
        if(n.port||n.stage)continue
        const first=next[a.node.i][n.i]
        const road=costs[a.node.i][n.i]
        if(!first || road>9.5)continue
        let clearance=9
        for(const p of people)clearance=Math.min(clearance,dist(n,p))
        const score=clearance+dist(first,closest)*.91+dist(n,closest)*.28-road*.37-dist(n,a.den)*.18
        if(score>best){best=score;goal=n}
      }
      pace=1.56
    } else if(!awake) {
      goal=a.den
      watch=near?closest:null
    } else if(mood==='sociable') {
      watch=friend||guardian||closest
      goal=watch?stop(watch):named.inn
      pace=watch&&dist(a,watch)>5?1.24:.86
    } else if(mood==='territorial') {
      if(intruder && dist(a.den,intruder)<3.8){
        watch=intruder;goal=stop(intruder);pace=1.28
      }else if(ready)goal=a.territory[++a.patrol%a.territory.length]
    } else if(mood==='greedy') {
      const treasure=town.gold>town.food ? ['castle','court','ribbons','smithy'] : ['barn','hops','grain','fruit']
      if(ready)goal=elsewhere(treasure.map(s=>named[s]))
      if(closest?.person?.job==='Merchant' && near) { watch=closest;goal=stop(closest) }
    } else if(mood==='proud') {
      if(hero && dist(a,hero)<5){watch=hero;goal=stop(hero)}
      else if(ready)goal=elsewhere([named.court,named.castle,named.bridge,named.market,a.den])
      pace=.87
    } else if(mood==='curious') {
      if(ready) {
        const visitors=people.filter(p=>dist(a,p)<7&&p.node!==a.node)
        goal=visitors.length&&a.rand()<.68?stop(pick(a,visitors)):elsewhere([...a.territory,named.wizard,named.market,named.dock,named.chapel])
      }
      if(near)watch=closest
    } else if(ready)goal=elsewhere(a.territory)
    if(ready)a.newOrbit=this.time+3.8+3*a.rand()
    a.watch=watch
    a.speed=a.baseSpeed*(m.speed || 1)*pace
    if(changed || goal!==a.dest)a.wait=0
    a.dest=goal
  }

  schedule(a) {
    const { named } = this.streets
    const p = a.person
    const office = occupational[p.job] || places[p.buildingId] || commons
    a.sleeping = a.activity === 'Asleep at home'
    if (a.sleeping) {
      a.chat = null
      // A faraway field worker can spend the night in a nearby bunkhouse.
      let room = a.home
      if (dist(a, room) > 8) {
        for (const name of lodgings) {
          if (dist(a, named[name]) < dist(a, room)) room = named[name]
        }
      }
      a.dest = room
      a.wait = 0
      return
    }
    if (!a.active) {
      a.active = true
      a.wait = a.rand() * 1.8
    }
    if (a.duty || a.muster) {
      a.chat=null
      a.dest=named[a.muster||shifts[a.duty][0]]
      a.wait=0
      a.pace=clamp(this.streets.costs[a.node.i][a.dest.i]/7,1.48,2.55)
    }
    else if (named[a.lifeStop]?.stage) {
      a.chat=null
      a.dest=named[a.lifeStop]
      a.wait=0
    }
    else if (a.chat && a.chat.until > this.time) return
    else if (named[a.lifeStop]) a.dest = named[a.lifeStop]
    else if (a.activity.endsWith('at the tower')) a.dest = named.tower
    else if (a.activity.endsWith('at the bridge')) a.dest = named.bridgeEast
    else if (a.activity.endsWith('by the gate')) a.dest = named.court
    else if (a.activity === 'Sharing supper at home' || a.activity === 'Listening to a story') a.dest = a.home
    else if (a.activity === 'Talking at the inn') a.dest = named.inn
    else if (a.activity === 'Walking by the river') a.dest = named[a.x < -9 ? 'river' : 'dock']
    else if (a.activity === 'Visiting a neighbour') a.dest = named[pick(a, homes)]
    else if (a.activity === 'Taking a midday break') {
      a.dest = a.rand() > .57 ? named[pick(a, places.market)] : pick(a, a.node.edges.filter(n=>!n.port&&!n.stage)) || a.home
    } else if (a.activity === 'Standing watch at the gates') {
      a.dest = named[pick(a, ['court', 'ridge', 'forgeCross', 'inn', 'orchard'])]
    } else if (a.activity === 'Keeping the night watch') {
      a.dest = named[pick(a, ['court', 'inn', 'well', 'smithy'])]
    } else a.dest = named[pick(a, office)]
  }

  nextStop(a) {
    const { named } = this.streets
    let candidates
    if (a.kind === 'person') {
      if (a.sleeping) { a.active = false; return }
      if (a.chat && a.chat.until > this.time) return
      const p = a.person
      const office = occupational[p.job] || places[p.buildingId] || commons
      if (a.muster) return
      if (a.duty) candidates = shifts[a.duty]
      else if (named[a.lifeStop]) candidates = [a.lifeStop]
      else if (a.activity.endsWith('at the tower')) candidates = ['tower','wizard']
      else if (a.activity.endsWith('at the bridge')) candidates = ['bridgeEast','bank','bridgeWest']
      else if (a.activity.endsWith('by the gate')) candidates = ['court','ridge']
      else if (/home|neighbour|story/.test(a.activity)) candidates = homes
      else if (/break/.test(a.activity)) candidates = places.market
      else if (/at the inn/.test(a.activity)) candidates = places.inn
      else if (/watch/.test(a.activity)) candidates = ['court', 'inn', 'market', 'orchard', 'forgeCross']
      else candidates = a.rand() < .18 ? commons : office
    } else if (a.kind === 'hero') {
      candidates = a.status === 'Exploring' ? ['ruins', 'rune'] :
        a.status === 'Defending' ? ['court', 'highCross', 'ridge'] :
        a.status === 'Hunting' ? ['bridgeWest', 'wizard', 'tower', 'bank', 'bridgeEast'] :
        ['inn', 'eastStalls', 'orchard', 'eastCross']
    } else if (a.kind === 'war') {
      candidates = ['orchard', 'grain', 'mill', 'fork', 'eastCross', 'inn', 'ale']
    } else {
      candidates = ['bank', 'wizard', 'forest', 'bridgeWest', 'bridgeEast', 'forgeCross']
    }
    const options = candidates.filter(s => named[s] !== a.node)
    a.dest = named[pick(a, options.length ? options : candidates)]
  }

  walk(a, dt) {
    a.walking = false
    if (a.chat && this.time >= a.chat.until) {
      a.chat = null
      this.schedule(a)
    }
    if (!a.active) return
    if(a.kind==='monster'){
      const b=a.watch
      if(b?.active&&dist(a,b)<1.62){
        a.facing=atan2(b.x-a.x,b.z-a.z)
        return
      }
      if(!a.target&&a.node===a.dest){
        a.wait=Math.max(0,a.wait-dt)
        return
      }
    }
    if (a.chat && dist(a, a.chat.other) < 1.35) {
      const b = a.chat.other
      a.facing = atan2(b.x + b.px - a.x - a.px, b.z + b.pz - a.z - a.pz)
      return
    }
    if (a.wait > 0) {
      a.wait -= dt
      return
    }
    if (!a.target && a.dest === a.node) this.nextStop(a)
    if (!a.active || !a.dest) return
    if (!a.target) {
      const n = this.streets.next[a.node.i][a.dest.i]
      if (!n) return
      a.target = n
      const length = dist(a.node, n)
      // Keep traffic in loose lanes. Independent offsets avoid a parade of
      // single-file villagers without pushing anybody over the bridge rails.
      const narrow=n.port||a.node.port||n.stage
      const lane=narrow?0:a.lane
      a.tx = n.x + lane * (n.z - a.node.z) / length
      a.tz = n.z - lane * (n.x - a.node.x) / length
      if (n === a.dest && !a.chat && !narrow) {
        a.tx += (a.rand() - .5) * .37
        a.tz += (a.rand() - .5) * .37
      }
    }
    const dx = a.tx - a.x, dz = a.tz - a.z
    const len = hypot(dx, dz)
    // A shift lasts twenty simulation seconds. Allow a brisk commute from
    // distant houses, then slow down before the first tread of a gangway.
    const deck=a.node.y!=null && a.target.y!=null
    const speed = a.stride = deck ? 1.1+a.speed*.18 : (a.duty||a.muster) ? a.pace :
      a.node.port ? 1.84 : a.speed * (a.sleeping ? 1.34 : 1)
    // The steep Highkeep staircase is a much longer walk than its map length.
    const slope = a.target.name === 'castle' || a.node.name === 'castle' ? .64 : 1
    const step = Math.min(len, dt * speed * slope)
    if (len > .0001) {
      a.x += dx * step / len
      a.z += dz * step / len
      a.facing = atan2(dx, dz)
      a.walking = true
    }
    if (len - step < .002) {
      a.node = a.target
      a.target = null
      if (a.node === a.dest) {
        if (a.sleeping) { a.active = false; return }
        a.wait = a.duty ? .92+a.rand()*1.36 : a.kind === 'war' ? 1.4 + a.rand() * 2 :
          a.kind === 'monster' ? .6 + a.rand() : 1.6 + a.rand() * 3
        a.facing += (a.rand() - .5) * 2.45
      }
    }
  }

  fly(a, dt) {
    const center=a.watch?.active?a.watch:a.dest
    const mood=a.monster.temperament
    const reach=!a.awake?1.5:a.watch?2.25:mood==='territorial'?3.35:mood==='proud'?7.8:5.4
    const response=1-Math.exp(-dt*.59*a.speed)
    a.orbitX+=(center.x-a.orbitX)*response
    a.orbitZ+=(center.z-a.orbitZ)*response
    a.radius+=(reach-a.radius)*response
    a.flight += dt*a.speed
    const u = a.flight * .52 + a.salt
    const x=a.orbitX+a.radius*cos(u), z=a.orbitZ+a.radius*.74*sin(u)
    const high=clamp((10-hypot(x+1.35,z+7.95))/6)
    const y=5.76+high*6.1+(mood==='proud'?1.14:0)+.73*cos(u*2-.8)+.27*sin(a.flight*2.4)
    if(dt>0)a.facing=atan2(x-a.x,z-a.z)
    a.x = x
    a.z = z
    a.obj.rotation.set(.085 * sin(u * 2) - .028, a.facing, .24 * sin(u + .25), 'YXZ')
    a.altitude = y
    a.walking = true
  }

  update(t, dt, town) {
    dt = clamp(dt, 0, 1.5)
    this.time += dt
    const list = []
    const { walkY } = this.map
    for (const a of this.actors.values()) {
      if(a.kind==='monster')this.instinct(a,town)
      if (a.species === 'dragon') this.fly(a, dt)
      else {
        // Substeps keep lane changes and short bends smooth at high time speeds.
        const steps = Math.max(1, Math.ceil(dt / .12))
        for (let i = 0; i < steps; i++) this.walk(a, dt / steps)
      }
      a.scale = clamp(a.scale + (a.active ? 1 : -1) * dt * 2.8)
      a.obj.visible = !a.surveying && a.scale > .001
      if (a.obj.visible) list.push(a)
      else a.obj.position.set(a.x, pavement(a,a.x,a.z,walkY), a.z)
    }
    for (let j = 0; j < list.length; j++) {
      const a = list[j]
      if (a.kind === 'monster') continue
      let x = 0, z = 0, friend, best = 1.35
      for (let k = 0; k < list.length; k++) {
        if (j === k) continue
        const b = list[k]
        const dx = a.x - b.x, dz = a.z - b.z
        if (abs(dx) > 1.4 || abs(dz) > 1.4 || b.species === 'dragon') continue
        const d = Math.sqrt(dx * dx + dz * dz) || .001
        if (d < best && !b.walking && !a.walking && a.kind === b.kind) {
          best = d
          friend = b
        }
        const gap = b.kind === 'monster' ? 1.25 : .58
        if (d >= gap) continue
        x += dx / d * (gap - d) * .61
        z += dz / d * (gap - d) * .61
      }
      const response = 1 - Math.exp(-dt * 9)
      a.px += (clamp(x, -.38, .38) - a.px) * response
      a.pz += (clamp(z, -.38, .38) - a.pz) * response
      if(a.node.stage && a.node===a.dest && !a.target){
        const [sx,sz]=a.node.stage
        a.facing=atan2(sx-a.x-a.px,sz-a.z-a.pz)
      }else if (friend && !a.chat) a.facing = atan2(friend.x - a.x, friend.z - a.z)
    }
    let shadowCount = 0
    for (const a of list) {
      const { obj } = a
      const narrow=a.node.port||a.target?.port
      const xPush=narrow?clamp(a.px,-.025,.025):a.px
      const zPush=narrow?clamp(a.pz,-.025,.025):a.pz
      let x = a.x + xPush, z = a.z + zPush
      if (!a.altitude && !narrow) {
        if (this.map.onBridge(x, z)) z = clamp(z, this.map.bridgeZ - .62, this.map.bridgeZ + .62)
        else {
          x = bankX(this.map, x, z, .74)
          if (z > 11) z = Math.min(z, this.map.shore(x) - .76)
        }
      }
      const height = pavement(a,x,z,walkY)
      const ground = height + (a.node.name === 'steps' || a.target?.name === 'steps' ? .05 : .008)
      obj.position.set(x, a.altitude ?? ground, z)
      obj.rotation.y += angle(obj.rotation.y, a.facing) * (1 - Math.exp(-dt * 10))
      obj.scale.setScalar(a.size * a.scale)
      a.clock += dt * (a.walking ? (a.stride??a.speed) : a.kind==='monster'&&!a.awake ? .48 : 1)
      obj.userData.animate(a.clock, a.walking)
      if (a.flag) {
        a.flag.silk.rotation.y = .48 + .34 * sin(a.clock * 4.5)
        a.flag.silk.rotation.z = .078 * cos(a.clock * 6.8)
        a.flag.mast.rotation.z = .048 * sin(a.clock * 3.1)
      }
      const size = a.scale * (a.kind === 'monster' ? (a.species === 'dragon' ? 3.8 : 2.45) : .89)
      const mat = this.matrix.makeScale(size, 1, size * .7)
      // Project the shadow onto the local tangent plane on hills and stairs.
      const sx = (pavement(a,x+.12,z,walkY) - height) / .12
      const sz = (pavement(a,x,z+.12,walkY) - height) / .12
      mat.elements[1] = sx * size
      mat.elements[9] = sz * size * .7
      mat.setPosition(x, ground + .032, z)
      this.shadows.setMatrixAt(shadowCount++, mat)
    }
    this.shadows.count = shadowCount
    this.shadows.instanceMatrix.needsUpdate = true
  }

  dispose() {
    for (const a of this.actors.values()) this.remove(a)
    this.shadows.removeFromParent()
    this.shadows.geometry.dispose()
    this.shadows.material.map.dispose()
    this.shadows.material.dispose()
    this.shadows.dispose()
  }
}
