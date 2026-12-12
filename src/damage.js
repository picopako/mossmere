import {habitats} from './ecology.js'
import * as T from 'three'
import { Batch, rng, TAU, clamp, smooth, vec } from './geometry.js'

const { sin, cos, abs, hypot, min, max, floor, round } = Math
const pick = (random, a) => a[floor(random() * a.length)]

// Shape, depth, tint multiplier, and persistence in days. Small events at the
// old arch precede the deeper marks of an actual raid on the settlement.
const traces = {
  arrival: [1.34, .095, [.52,.36,.33], 1.58],
  dragon: [2.43, .32, [.21,.14,.11], 4.7],
  golem: [2.14, .34, [.39,.27,.22], 4.1],
  slime: [1.98, .17, [.46,.88,.32], 3.25],
  wolf: [1.95, .14, [.74,.41,.27], 3.45],
  spider: [1.99, .13, [.55,.62,.77], 3.1],
  wraith: [2.12, .19, [.42,.52,.88], 3.9],
  camp: [2.75, .17, [.73,.48,.32], 3.6],
  siege: [1.9, .24, [.32,.21,.17], 3.84],
  rift: [1.7, .17, [.53,.46,.83], 2.6],
  comet: [1.84, .28, [.35,.28,.32], 3.34],
  lightning: [1.77, .19, [.36,.24,.27], 2.9],
  aurora: [1.62, -.1, [.58,.92,.97], 1.85],
  bloom: [2.04, -.14, [.89,1.26,.54], 2.86],
  harvest: [2.23, -.18, [1.52,1.13,.49], 3],
  ward: [1.83, -.105, [.72,.87,1.28], 3],
}

const sites = {
  fields: [[8.12,3.13],[11.3,-.16],[14.46,5.2],[5.04,3.51],[15.04,-.19],[16.84,5.44]],
  cottages: [[-3.72,3.35],[2.9,5.77],[-.92,7.26],[-2,9.36],[5.52,5.3]],
  camp: [[9.78,-1.78],[7.86,2.21],[11.09,-6.74],[5.67,3.16]],
  siege: [[-4.3,2.37],[-1.74,-1.1],[3.04,.29],[5.42,2.97],[6.97,4.39]],
  ruins: [[-16.2,-3.17],[-15.22,-1.67],[-17.89,-3.03]],
  wizard: [[-15.64,4.94],[-15.8,-.72],[-15.27,6.2]],
  castle: [[-1.42,-1.66],[1.11,-2.61],[-3.12,-3.02]],
}
const protectedRadius = { castle: 3.75, mill: 1.43, farm: 1.73, market: 1.61, inn: 1.94, wizard: 1.55, ruins: 1.61, chapel: 1.86, smithy: 1.63, cottages: 2.35 }

function eventKind(e) {
  if (e.type === 'monster') {
    if (!e.species || e.buildingId === 'castle') return null
    if (e.den) return e.species
    return e.buildingId === 'ruins' ? 'arrival' : e.species
  }
  if (e.type === 'war') return e.title === 'Peace returns' ? null : e.title === 'The watch holds firm' ? 'siege' : 'camp'
  if (e.type === 'magic') return e.spell
  return null
}

function effectSite(e, kind) {
  if (kind === 'arrival' || kind === 'rift') return 'ruins'
  if (kind === 'camp' || kind === 'siege') return kind
  if (kind === 'ward') return 'castle'
  if (e.type === 'magic' && e.buildingId === 'wizard') return 'wizard'
  if (e.buildingId === 'cottages') return 'cottages'
  return 'fields'
}

function groundMask(map, x, z, lots) {
  if (map.onBridge(x, z) || map.distance(x, z) < .61) return 0
  let available = 1
  for (const [cx, cz, radius, expansion] of lots) {
    if (expansion && abs(x-cx)<3.52 && abs(z-cz)<3.52) return 0
    const d = (x - cx) ** 2 + (z - cz) ** 2
    if (d < radius * radius) return 0
    if (d < (radius + .63) ** 2) available = min(available, smooth(radius, radius + .63, Math.sqrt(d)))
  }
  return available
}

// Use a patch of actual terrain vertices. A ragged outline and an off-centre
// low spot keep the scar from looking like a painted circle on a flat plane.
function footprint(site, x, z) {
  const dx = (x - site.x) / site.radius, dz = (z - site.z) / site.radius
  if (abs(dx) > 1.36 || abs(dz) > 1.36) return null
  const u = dx * site.c + dz * site.s
  const v = (dz * site.c - dx * site.s) / site.aspect
  const k = site.phase
  const grain = .076 * sin(13.7 * u + 4 * v + k) * cos(10.4 * v + 2 * u) + .061 * sin(7 * v + 5 * u + k)
  const r = hypot(u, v) + grain
  if (r > 1.12) return null
  const fade = 1 - smooth(.45, 1.12, r)
  const groove = .14 * sin(9.4 * u + k) * cos(v * 8.3) + .08 * sin(12 * v - 6.3 * u)
  const rim = smooth(.45,.68,r) * (1 - smooth(.68,.92,r))
  const bowl = 1 - smooth(.03,.82, r)
  let shape = -.89 * bowl + .39 * rim + groove
  if (site.kind === 'camp') shape = -.61 * bowl + .93 * rim + groove
  if (site.kind === 'siege') shape = -.7 * bowl + .74 * rim + groove
  const shade = clamp(fade * (.86 + .16 * sin(7 * u + k) + groove * .8))
  return { dy: site.depth * fade * shape, shade }
}

function chooseSite(map, lots, e, kind) {
  const random = rng(map.seed + ':mark:' + e.id)
  const group = effectSite(e, kind)
  const anchors = e.den&&habitats[e.habitat] ? [habitats[e.habitat]] : sites[group]
  const offset = floor(random() * anchors.length)
  let score = -Infinity
  let x, z
  for (let i = 0; i < anchors.length; i++) {
    let [u,v] = anchors[(offset + i) % anchors.length]
    if (map.warp && group !== 'fields') [u,v] = map.warp(u, v)
    u += (random() - .5) * .38
    v += (random() - .5) * .42
    // Avoid building foundations, cliffs and wet ground even on distorted maps.
    if (kind === 'camp' && u < 9.5 && v > .8) u = min(u,7.75)
    const center = map.height(u, v)
    let rank = groundMask(map, u, v, lots) * 6 - .19 * i
    for (let j = 0; j < 8; j++) {
      const a = TAU * j / 8
      const xi = u + cos(a) * 1.09, zi = v + sin(a) * 1.09
      rank += .39 * groundMask(map, xi, zi, lots) - .39 * abs(center - map.height(xi, zi))
    }
    if (rank > score) { x = u; z = v; score = rank }
  }
  const [size, depth, tint, duration] = traces[kind]
  const phase = random() * TAU
  return {
    id: e.id, time: e.time, kind, random, x, z, phase, c: cos(phase), s: sin(phase),
    depth, tint, radius: size * (.93 + random() * .13), aspect: .71 + random() * .24,
    duration, until: e.time + duration, strength: 1, points: [], pieces: [], anim: [],
  }
}

function makeTent(batch, x, y, z, scale, fabric) {
  const sx = scale * .67, length = scale * 1.33
  // Sloping canvas panels with contrast seams, ridge caps and dark interiors.
  for (const side of [-1,1]) {
    batch.box(fabric, x + side * sx * .51, y + scale * .496, z,
      scale * 1.19, .065, length, 0, 0, -side * .963)
    for (const edge of [-1,1]) batch.beam(0xffcb83, x + side*sx, y, z + edge*length*.5,
      x, y + scale, z + edge*length*.5, scale * .03)
  }
  batch.beam(0x764025, x, y + scale, z - length*.61, x, y + scale, z + length*.61, .041)
  const panel = (ink, a, b, c) => {
    const tri = new T.BufferGeometry()
    tri.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3))
    tri.computeVertexNormals()
    batch.add(tri, ink)
    tri.dispose()
  }
  const back = z-length*.477, front = z+length*.485
  panel(0x7c3630, [x+sx,y,back], [x-sx,y,back], [x,y+scale,back])
  // Fold back both front flaps. A dark inner panel keeps the opening in shade.
  panel(0x382024, [x-sx*.71,y,front-.04], [x+sx*.71,y,front-.04], [x,y+scale*.89,front-.04])
  const ridge = [x,y+scale,front], peak=[x,y+scale*.68,front+.036]
  for (const side of [-1,1]) {
    const outside=[x+sx*side,y,front]
    const hem=[x+sx*side*.54,y,front+.1]
    if (side<0) {
      panel(fabric,outside,hem,peak)
      panel(fabric,outside,peak,ridge)
    } else {
      panel(fabric,hem,outside,peak)
      panel(fabric,peak,outside,ridge)
    }
    batch.beam(0xffd89c,...peak,...hem,.021)
    batch.beam(0x88603a,...ridge,x+sx*side*1.23,y,front+.29,.012)
    batch.pole(0x694530,x+sx*side*1.23,y+.069,front+.29,.024,.19,.024)
  }
  batch.beam(0xf2ba67,...ridge,...peak,.02)
  batch.dot(0xfbce85,x,y+scale,z+length*.56,.062,.064,.075)
}

function ruinedCart(batch, x, y, z, random) {
  const wood = 0x71412e, iron = 0x4c4241
  for (let i = 0; i < 5; i++) {
    batch.box(i%2 ? 0x875234 : 0xb97542, x+(i-2)*.171, y+.23+(i-2)*.034, z, .16,.1,.83+random()*.49,.08,.12,.18)
  }
  for (let i = 0; i < 3; i++) batch.box(wood,x+.35,y+.41+i*.125,z,.099,.086,1.21,.08,.1,.21)
  batch.beam(iron,x-.54,y+.17,z-.07,x+.75,y+.36,z,.064)
  const wheel = (xx,yy,zz,tilt,broken) => {
    const rim = (i,r=.34) => [xx+sin(tilt)*r*cos(i), yy+cos(tilt)*r*cos(i), zz+r*sin(i)]
    for (let j = 0; j < (broken ? 9 : 12); j++) {
      const a = j * TAU / 12, b = (j + 1) * TAU / 12
      batch.beam(wood,...rim(a),...rim(b),.048)
      if (!(j%2)) batch.beam(0x9c6536,xx,yy,zz,...rim(a),.025)
    }
    batch.rock(iron,xx,yy,zz,.085,.079,.079)
  }
  wheel(x+.565,y+.37,z,.22,false)
  wheel(x-.79,y+.084,z+.35,1.48,true)
  for (const s of [-1,1]) batch.beam(wood,x+s*.296,y+.16,z+.17,x+s*.37,y+.028,z+1.27+random()*.48,.041)
}

// Baked miniature details are rebuilt only for new chronicle entries.
function dressing(site, map) {
  const { random, kind, x, z, radius, phase } = site
  const props = new Batch(), light = new Batch()
  const y = (dx, dz) => map.height(x + dx, z + dz)
  const base = y(0,0)
  const rock = [0x665348, 0x735845, 0x8c7054, 0x945b3d, 0x59463a]
  const ash = [0x4b362d,0x332728,0x69483d,0x905138,0x50342b]
  const scorched = ['dragon','siege','comet','lightning'].includes(kind)
  const garden = ['bloom','harvest','aurora'].includes(kind)
  const arcane = ['rift','ward','comet','lightning','aurora','wraith'].includes(kind)
  const cool = ['spider','wraith'].includes(kind)
  const colour = kind === 'ward' ? 0xa6f7ff : kind === 'wraith' ? 0x7fe3ff : kind === 'slime' ? 0xadf05f : kind === 'aurora' ? 0xfda0ef : 0xb895ff
  site.scorched = scorched
  site.motes = scorched || arcane || garden || kind === 'camp'
  site.sparkColour = new T.Color(scorched || kind === 'camp' ? 0xff9a30 : garden ? 0xffe690 : colour)
  const fence = (p, q, leaning = 0) => {
    const h = y(p,q)
    props.pole(0x754329, x+p,h+.41,z+q,.081,.9,.087,0,leaning*.55,leaning)
    props.box(0xba8b49, x+p-.39*sin(leaning),h+.791,z+q+.21*leaning, .16,.08,.145,0,0,leaning)
    return [x+p-.34*sin(leaning),h+.724,z+q+.18*leaning]
  }
  if (kind === 'camp') {
    makeTent(props, x-.67, y(-.67,-.18), z-.18, 1.15, 0xb72a36)
    makeTent(props, x+.79, y(.79,-.58), z-.58, .93, 0xf0c17f)
    const xx=x+.32, zz=z+.38, h=y(.32,.38)
    props.cyl(0x714938,xx,h+.96,zz,.033,2.03,.033)
    props.dot(0xffcf57,xx,h+2.057,zz,.058,.112,.058)
    props.box(0xaf2332,xx+.321,h+1.72,zz,.675,.42,.041,0,0,.049)
    props.box(0xffda86,xx+.304,h+1.721,zz,.157,.157,.052,0,0,.785)
    for (let i=0;i<12;i++) {
      const a=phase+.14*i, r=radius*.694
      const u=r*cos(a),v=.78*r*sin(a), height=.34+random()*.41
      props.pole(0x7d4e2e,x+u,y(u,v)+height*.4,z+v,.101,height,.11,a,.17)
      props.pole(0xb88051,x+u,y(u,v)+height*.79,z+v,.109,.088,.118,a,.17)
    }
    for(let i=0;i<8;i++) {
      const a=i*TAU/8
      props.rock(rock[i%5],x+.416+.283*cos(a),base+.058,z+.96+.27*sin(a),.134,.112,.128,a)
    }
    light.puff(0xff6a1a,x+.416,base+.16,z+.96,.21,.23,.2)
    light.dot(0xffe183,x+.416,base+.244,z+.96,.133,.34,.13)
  } else if (kind === 'siege' || kind === 'dragon') {
    ruinedCart(props,x,base,z-.38,random)
  } else if (kind === 'spider') {
    const a=fence(-.91,-.3,-.25), b=fence(.92,-.09,.21)
    const center=[x,base+.515,z-.18]
    const rim = (i,f) => {
      const u=cos(i)*.906*f, v=sin(i)*.495*f
      return [x+u,base+.52+v+abs(u)*.11,z-.16+.074*cos(i*3)*f]
    }
    for (let i=0;i<10;i++) {
      const t=i*TAU/10
      props.beam(0xe5faff,...center,...rim(t,1),.012)
      for(let j=1;j<5;j++) props.beam(0xd4effa,...rim(t,j*.21),...rim(t+TAU/10,j*.21),.009)
    }
    props.beam(0xffffff,...a,...b,.018)
    for (let i=0;i<7;i++) props.puff(0xeafcff,...rim(i*2.11,.84),.027)
  } else if (kind === 'wolf') {
    const a=fence(-.95,-.21,-.49), b=fence(.24,-.12,.84)
    props.beam(0x946039,...a,x-.05,base+.069,z+.217,.064)
    props.beam(0xa87239,...b,x+1.03,base+.06,z-.25,.07)
    for (let i=0;i<3;i++) {
      props.rock(0xd19855,x+.17*i,base+.119,z+.24+i*.19,.133,.156,.181,i,.1,.54)
    }
  } else if (kind === 'golem') {
    for (let i=0;i<6;i++) {
      const a=i*2.43, r=.25+random()*.77, size=.21+random()*.36
      props.rock(pick(random,rock),x+r*cos(a),base+.109,z+r*sin(a),size,size*1.29,size*.89,a,.15,-.5+.9*random())
    }
  } else if (kind === 'slime') {
    for (let i=0;i<19;i++) {
      const a=i*2.41, r=random()*1.14, u=r*cos(a), v=r*sin(a)
      const s=.1+.24*random()
      props.puff(pick(random,[0x92bb23,0x66b433,0xa5cf40]),x+u,y(u,v)+.054,z+v,s*1.35,s*.6,s)
      if (!(i%3)) light.dot(0xebff9b,x+u-.038,y(u,v)+s*.6+.051,z+v,.044,.025,.043)
    }
  }
  for (let i=0;i<(garden ? 42 : 36);i++) {
    const a=i*2.37+phase, r=radius*(.22+random()*.74), u=cos(a)*r,v=sin(a)*r*.82
    const xx=x+u, zz=z+v, h=y(u,v)
    if (map.distance(xx,zz) < .45) continue
    const s=.055+random()*.128
    if (garden) {
      const tint=kind==='harvest'?0xffbe2d:pick(random,[0xff96ba,0xf1d1ff,0xffe386,0xff665c])
      const hh=.16+random()*.21
      props.pole(0x5b973c,xx,h+hh*.47,zz,.023,hh,.026)
      for(let j=0;j<4;j++) props.dot(tint,xx+.069*cos(j*1.57),h+hh,zz+.07*sin(j*1.57),.067,.051,.062)
      light.dot(0xffed96,xx,h+hh+.058,zz,.043,.045,.042)
    } else if (arcane && i%4 === 0) {
      const size = .18+random()*.4
      props.dot(kind==='wraith'?0x75c2e2:0x8865c4,xx,h+size*.42,zz,s*.89,size,s,0,.23*sin(a),.47*cos(a))
      light.dot(colour,xx+.04*cos(a),h+size*.83,zz+.04*sin(a),s*.64,size*.49,s*.64,0,.19*sin(a),.47*cos(a))
    } else {
      const c=cool?pick(random,[0x9fcef2,0x97a2bf,0xabb1cc]):pick(random,scorched ? ash : rock)
      props.rock(c,xx,h+.012,zz,s*1.12,s*(.29+random()*.47),s*.82,a,.13,-.1)
    }
  }
  // Branching fissures and incandescent seams follow the uneven ground.
  if (scorched || ['golem','rift','wraith'].includes(kind)) {
    for (let i=0;i<7;i++) {
      let u=0,v=0,a=phase+i*TAU/7
      for(let j=0;j<5;j++) {
        a+=(random()-.5)*1.16
        const nu=u+cos(a)*radius*.159,nv=v+sin(a)*radius*.14
        const from=[x+u,y(u,v)+.032,z+v], to=[x+nu,y(nu,nv)+.032,z+nv]
        props.beam(0x3c2522,...from,...to,.064-j*.008)
        if (kind!=='golem' && j<4) {
          from[1]+=.048; to[1]+=.048
          light.beam(scorched ? (j<2?0xffb539:0xf85420) : colour, ...from,...to,.029-j*.004)
        }
        u=nu; v=nv
      }
    }
  }
  if (props.p.length) site.pieces.push(props.mesh(new T.MeshLambertMaterial({vertexColors:true,transparent:true}),false))
  if (light.p.length) site.pieces.push(light.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true}),false))
  for (const piece of site.pieces) {
    piece.name = kind + ' trace'
    piece.raycast = () => {}
    piece.renderOrder = 1
    const attr = piece.geometry.attributes.position
    const rests = new Float32Array(attr.count)
    for (let i=0;i<attr.count;i++) rests[i]=attr.getY(i)
    site.anim.push({attr,rests})
  }
}

// All smoke and sparks share one camera-facing particle buffer. Their age
// comes from the simulation date, so paused and reloaded scenes agree.
function makeMist() {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  g.setIndex([0,1,2,0,2,3])
  for (const key of ['center','ink']) g.setAttribute(key,new T.InstancedBufferAttribute(new Float32Array(4*256),4).setUsage(T.DynamicDrawUsage))
  g.instanceCount = 0
  const m = new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader: `
      attribute vec4 center;
      attribute vec4 ink;
      varying vec2 point;
      varying vec4 shade;
      void main() {
        vec4 p=modelViewMatrix*vec4(center.xyz,1.);
        point=position.xy;
        shade=ink;
        p.xy+=point*center.w;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 point;
      varying vec4 shade;
      void main() {
        float r=dot(point,point);
        float a=(1.-smoothstep(.01,1.,r))*shade.a;
        gl_FragColor=vec4(shade.rgb,a);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(g,m)
  mesh.name='Embers and smoke'
  mesh.frustumCulled=false
  mesh.renderOrder=4
  mesh.raycast=()=>{}
  return mesh
}

export class Damage {
  constructor(scene, map, valley, town) {
    this.scene=scene
    this.map=map
    this.ground=valley.ground.geometry
    this.sites=new Map()
    this.changed=new Map()
    this.lots=Object.entries(map.slots).map(([id,[x,z]])=>[x,z,protectedRadius[id] ?? 2.86,id.startsWith('cottage-')])
    const { width, height, widthSegments, heightSegments } = this.ground.parameters
    this.cols=widthSegments+1
    this.rows=heightSegments+1
    this.gx=width/widthSegments
    this.gz=height/heightSegments
    this.x0=this.ground.attributes.position.getX(0)
    this.z0=this.ground.attributes.position.getZ(0)
    this.mist=makeMist()
    this.scene.add(this.mist)
    this.sync(town)
    this.particles(town.time)
  }

  add(e,kind) {
    const site=chooseSite(this.map,this.lots,e,kind)
    const {position}=this.ground.attributes
    const {cols,rows,gx,gz,x0,z0}=this
    const r=site.radius*1.4
    const x1=max(0,floor((site.x-r-x0)/gx)), x2=min(cols-1,round((site.x+r-x0)/gx))
    const z1=max(0,floor((site.z-r-z0)/gz)), z2=min(rows-1,round((site.z+r-z0)/gz))
    for(let j=z1;j<=z2;j++) for(let i=x1;i<=x2;i++) {
      const k=j*cols+i
      const x=position.getX(k),z=position.getZ(k)
      const patch=footprint(site,x,z)
      if(!patch) continue
      const edge=groundMask(this.map,x,z,this.lots)
      if(edge>.001) site.points.push({k,dy:patch.dy*edge,shade:patch.shade*edge})
    }
    dressing(site,this.map)
    for (const mesh of site.pieces) this.scene.add(mesh)
    this.sites.set(e.id,site)
    return site
  }

  remove(site) {
    for (const mesh of site.pieces) {
      mesh.removeFromParent()
      mesh.material.dispose()
      mesh.geometry.dispose()
    }
    this.sites.delete(site.id)
  }

  sync(town) {
    if(this.serial===town.serial && this.last===floor(town.time*36))return
    let peace=null
    const alive=new Set()
    for (const e of town.events) {
      const age=town.time-e.time
      if(age>15) break
      if(age<0) continue
      if(e.type==='war' && e.title==='Peace returns') { peace=e.time; continue }
      const kind=eventKind(e)
      if(!traces[kind]) continue
      const end=e.den&&town.monster?.id===e.id?town.time+traces[kind][3]:kind==='camp' ? ((peace ?? Infinity)+traces.camp[3]) : e.time+traces[kind][3]
      if(town.time>=end) continue
      const site=this.sites.get(e.id) || this.add(e,kind)
      site.until=end
      alive.add(e.id)
    }
    for(const [id,site] of this.sites) if(!alive.has(id)) this.remove(site)
    this.serial=town.serial
    this.refresh(town.time)
  }

  // Sampling the real displaced vertices rather than the underlying formula
  // lets residents follow the exact same ramps, including overlapping scars.
  offset(x,z) {
    if(!this.changed.size) return 0
    const u=(x-this.x0)/this.gx, v=(z-this.z0)/this.gz
    const i=floor(u),j=floor(v)
    if(i<0||j<0||i>=this.cols-1||j>=this.rows-1)return 0
    const k=j*this.cols+i, fx=u-i,fz=v-j, changed=this.changed
    return ((changed.get(k)?.offset || 0)*(1-fx)+(changed.get(k+1)?.offset || 0)*fx)*(1-fz) +
      ((changed.get(k+this.cols)?.offset || 0)*(1-fx)+(changed.get(k+this.cols+1)?.offset || 0)*fx)*fz
  }

  refresh(time) {
    const { position:pos,color,normal }=this.ground.attributes
    this.last=floor(time*36)
    if (!this.sites.size && !this.changed.size) return
    for(const v of this.changed.values()) {
      // If the town builder has replaced the local terrain, adopt its new
      // baseline. The growth system owns the cottage foundations entirely.
      if (pos.getY(v.k)!==v.applied) v.y=pos.getY(v.k)
      v.offset=0;v.r=v.g=v.b=1;v.keep=false
    }
    for (const site of [...this.sites.values()].sort((a,b)=>a.id-b.id)) {
      if(time>=site.until){ this.remove(site);continue }
      const recovery=clamp(1-(site.until-time)/site.duration)
      const factor=site.strength=1-smooth(.14,1,recovery)
      site.detail=site.kind==='camp' ? 1-smooth(0,.13,recovery) : 1-smooth(.42,.84,recovery)
      for(const {k,dy,shade} of site.points) {
        let v=this.changed.get(k)
        if(!v){
          v={k,y:pos.getY(k),nx:normal.getX(k),ny:normal.getY(k),nz:normal.getZ(k),
            r0:color.getX(k),g0:color.getY(k),b0:color.getZ(k),offset:0,r:1,g:1,b:1}
          this.changed.set(k,v)
        }
        v.keep=true
        v.offset+=dy*factor
        const tone=shade*factor
        v.r*=1+(site.tint[0]-1)*tone
        v.g*=1+(site.tint[1]-1)*tone
        v.b*=1+(site.tint[2]-1)*tone
      }
    }
    let lo=Infinity,hi=-1
    for (const v of this.changed.values()) {
      const {k}=v
      lo=min(lo,k);hi=max(hi,k)
      v.offset=clamp(v.offset,-.435,.32)
      pos.setY(k,v.y+v.offset)
      v.applied=pos.getY(k)
      color.setXYZ(k,v.r0*v.r,v.g0*v.g,v.b0*v.b)
      if(!v.keep){
        normal.setXYZ(k,v.nx,v.ny,v.nz)
        this.changed.delete(k)
      }
    }
    // Recalculate only the affected slopes, preserving untouched normals and
    // avoiding a full re-index of the terrain for every stage of recovery.
    const n=vec()
    for(const {k} of this.changed.values()) {
      const dx=(pos.getY(k-1)-pos.getY(k+1))/(2*this.gx)
      const dz=(pos.getY(k-this.cols)-pos.getY(k+this.cols))/(2*this.gz)
      n.set(dx,1,dz).normalize()
      normal.setXYZ(k,n.x,n.y,n.z)
    }
    // The plot builder may have touched unrelated parts of this same buffer
    // since the last render. Preserve the full pending GPU upload in that case.
    if(hi>=lo)for(const attr of [pos,color,normal]) attr.needsUpdate=true
    for(const site of this.sites.values()) {
      for(let j=0;j<site.pieces.length;j++){
        const mesh=site.pieces[j]
        mesh.visible=site.detail>.002
        if(!mesh.visible)continue
        mesh.material.opacity=site.detail
        const {attr,rests}=site.anim[j]
        for(let i=0;i<attr.count;i++){
          const x=attr.getX(i),z=attr.getZ(i)
          attr.setY(i,rests[i]+this.offset(x,z))
        }
        attr.needsUpdate=true
      }
    }
  }

  particles(time) {
    const g=this.mist.geometry
    const {center,ink}=g.attributes
    let count=0
    for(const a of this.sites.values()){
      if(!a.motes || a.detail<.01) continue
      const camp=a.kind==='camp',smoke=camp||a.scorched
      const age=max(0,time-a.time), heat=camp ? 1 : 1-smooth(.11,smoke ? 1.08 : 1.75,age)
      if(heat<=0)continue
      const x=a.x+(camp ? .416 : 0),z=a.z+(camp ? .96 : 0),y=this.map.height(x,z)+this.offset(x,z)+.1
      const c=a.sparkColour
      for(let i=0;i<24 && count<256;i++){
        const seed=i*2.39996+a.phase
        const puff=smoke&&i<11
        const f=(seed+age*(puff ? 13 : 27)*(1.18+.25*sin(i*2.83)))%1
        const flicker=sin(Math.PI*f)*heat*a.detail
        const radial=puff ? .12+.34*f : (camp ? .21 : .74)*(1+.5*cos(i*3.33))
        center.setXYZW(count,x+radial*cos(seed+f*2)-f*f*(puff ? .84 : .25),
          y+f*(puff?2.58:1.32)+.24,z+radial*sin(seed+f*3.1),puff ? .31+.66*f : .065+.042*sin(seed))
        if(puff) ink.setXYZW(count,.055+.24*f,.039+.22*f,.032+.19*f,.35*flicker)
        else ink.setXYZW(count,c.r*1.85,c.g*1.58,c.b*1.34,flicker)
        count++
      }
    }
    g.instanceCount=count
    this.mist.visible=count>0
    if(count)center.needsUpdate=ink.needsUpdate=true
  }

  update(t,dt,town) {
    if(this.serial!==town.serial)this.sync(town)
    else if(this.last!==floor(town.time*36))this.refresh(town.time)
    this.particles(town.time)
  }

  dispose() {
    for(const site of this.sites.values())this.remove(site)
    this.refresh(0)
    this.mist.removeFromParent()
    this.mist.geometry.dispose()
    this.mist.material.dispose()
  }
}
