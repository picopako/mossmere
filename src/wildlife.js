import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const water = -.68, tau = Math.PI * 2
const { sin, cos, abs } = Math
const sides = [-1, 1]
const dye = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
const foam = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: .66, depthWrite: false })
const vec = (x, y, z) => new T.Vector3(x, y, z)
const mix = (a, b, f) => a + (b - a) * f

// Combine the painted pieces of each moving creature or prop into one draw.
class Carving {
  parts = []
  put(geometry, color, position, rotation) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry
    g.deleteAttribute('uv')
    if (!g.attributes.normal) g.computeVertexNormals()
    if (rotation?.isQuaternion) g.applyQuaternion(rotation)
    else if (rotation) g.rotateX(rotation[0]).rotateY(rotation[1]).rotateZ(rotation[2])
    if (position) g.translate(...position)
    const c = new T.Color(color)
    const rgb = new Float32Array(3 * g.attributes.position.count)
    for (let j = 0; j < rgb.length; j += 3) c.toArray(rgb, j)
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    this.parts.push(g)
  }
  box(c, p, w, h, d, r) {
    this.put(new T.BoxGeometry(w, h, d), c, p, r)
  }
  drop(c, p, x, y, z, r, n = 7) {
    this.put(new T.SphereGeometry(1, n, 5).scale(x, y, z), c, p, r)
  }
  bar(c, from, to, r, cap = r, seg = 6) {
    const a = vec(...from), b = vec(...to), direction = b.clone().sub(a)
    const shape = new T.CylinderGeometry(cap, r, direction.length(), seg)
    const q = new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), direction.normalize())
    this.put(shape, c, a.lerp(b, .5).toArray(), q)
  }
  face(c, a, b, d, e) {
    const tri = e ? [...a, ...b, ...d, ...a, ...d, ...e] : [...a, ...b, ...d]
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(tri, 3))
    this.put(g, c)
  }
  finish(name, mat = dye) {
    const g = mergeGeometries(this.parts)
    this.parts.length = 0
    const m = new T.Mesh(g, mat)
    m.name = name
    m.castShadow = m.receiveShadow = mat === dye
    return m
  }
}

const ink = 0x2a1a27

// Tapered foam ribbons avoid relying on platform-specific line widths.
function wake(length, beam) {
  const ripples = new Carving()
  for (const s of sides) {
    for (let row=0; row<3; row++) {
      const point = (f, edge) => {
        const width = .017*sin(f*Math.PI)
        const k = f*(1-.18*row)+row*.20
        return [(k-.39)*length, 0, s*(beam*(.18+Math.sqrt(k)*1.38+row*.18+.21*k*k*k)+width*edge)]
      }
      for (let i=0; i<14; i++) {
        if (row && i%6===1) continue
        const a = i/14, b = (i+1)/14
        ripples.face(row === 0 ? 0xf3fffe : 0xa5eced,point(a,-1),point(b,-1),point(b,1),point(a,1))
      }
    }
  }
  return ripples.finish('Bow wave',foam)
}

function mallard(chick) {
  const m = new Carving()
  const down = chick ? 0xffc04d : 0x9e6f48
  m.drop(down,[0,.102,0],.29,.154,.175)
  m.drop(chick ? 0xffe598 : 0xe7c792,[-.08,.091,0],.205,.127,.17)
  m.drop(chick ? 0xe59d3d : 0x312f39,[.23,.15,0],.126,.066,.09,[0,0,.43])
  for (const s of sides) {
    m.drop(chick?0xffdb6c:0xc39d72,[.06,.143,.126*s],.197,.084,.058,[0,0,.192])
    if (!chick) m.drop(0x315984,[.125,.16,.175*s],.078,.038,.015,[0,0,.22])
  }
  m.drop(chick?0xffce5e:0x71392a,[-.149,.19,0],.146,.126,.13)
  if (!chick) m.bar(0xffefc0,[-.161,.222,0],[-.167,.263,0],.107,.118)
  m.drop(chick?0xffd866:0x126652,[-.182,.333,0],.136,.132,.134,null,9)
  m.drop(0xf49727,[-.326,.301,0],.096,.035,.075)
  for (const s of sides) {
    m.drop(ink,[-.249,.358,.104*s],.024,.025,.021)
    m.drop(0xfff5e5,[-.255,.367,.121*s],.008,.008,.006)
  }
  return m.finish(chick?'Duckling':'Mallard')
}

function swallow() {
  const m = new Carving()
  const navy = 0x19324d, blue = 0x294b69, white = 0xffefcc
  m.drop(navy,[0,0,0],.071,.062,.181)
  m.drop(white,[0,-.024,.024],.07,.045,.129)
  m.drop(navy,[0,.019,.117],.069,.066,.082)
  m.drop(0xc74c29,[0,-.013,.169],.057,.04,.048)
  m.bar(ink,[0,.018,.177],[0,.017,.26],.033,.004)
  for(const s of sides) {
    m.drop(ink,[s*.048,.038,.165],.014,.014,.013)
    m.drop(0xfff5d6,[s*.053,.043,.175],.005,.005,.005)
    m.face(blue,[0,0,-.126],[s*.058,.01,-.063],[s*.122,.012,-.343])
    m.face(navy,[s*.028,0,.069],[s*.258,.043,.087],[s*.225,.037,-.058],[s*.036,0,-.083])
    m.face(blue,[s*.258,.043,.087],[s*.489,.026,-.103],[s*.226,.037,-.057])
    m.face(white,[s*.24,.046,.052],[s*.398,.044,-.043],[s*.256,.045,-.008])
  }
  return m.finish('Swallow')
}

function butterfly(color) {
  const m = new Carving()
  m.drop(ink,[0,0,0],.016,.016,.084)
  for (const s of sides) {
    const point = (u,v,h=0) => [s*u,h,v]
    const rim = [[.009,.03],[.121,.146],[.174,.125],[.154,.026],[.112,-.012],[.115,-.081],[.058,-.113],[.009,-.049]]
    for(let i=0;i<rim.length;i++){
      const a = rim[i], b = rim[(i+1)%rim.length]
      const inner = ([x,z])=>point(x*.83,z*.83,.003)
      m.face(ink,point(...a),point(...b),inner(b),inner(a))
      m.face(i===1 ? 0xffeab5 : color,inner(a),inner(b),point(.034,0,.003))
    }
  }
  const model = m.finish('Butterfly')
  model.castShadow = false
  return model
}

// Fold both wings at the shoulder with a soft flex toward the tips.
function hinge(m, shoulder) {
  const attr = m.geometry.attributes.position, base = attr.array.slice()
  attr.setUsage(T.DynamicDrawUsage)
  const indices = []
  for (let i=0;i<attr.count;i++) if(abs(base[3*i])>shoulder) indices.push(i)
  return angle => {
    const s = sin(angle), c = cos(angle)
    for(const i of indices){
      const x = base[3*i], span = abs(x)-shoulder
      attr.setXY(i, Math.sign(x)*(shoulder+span*c), base[3*i+1]+span*s)
    }
    attr.needsUpdate = true
  }
}

// The upstream and downstream paths are offset. The bends at either end
// let ducklings follow in their parent's wake without teleporting.
function duckRoute(height, riverX) {
  const points = []
  const point = (x,z) => {
    const mid = riverX(z)
    for(let j=0;j<8 && height(x,z)>water-.23;j++) x=mix(x,mid,.36)
    points.push(vec(x,0,z))
  }
  for(let z=5;z<=15;z++) point(riverX(z)+.49,z)
  point(riverX(16)+.7,16)
  point(riverX(17)+2.04,17.15)
  // Leave room for the quay, its mooring posts and a duckling's turn.
  point(-4.3,18.1)
  point(-3.18,18.94)
  point(-4.24,19.98)
  point(-6.4,19.24)
  point(riverX(17.7)-.54,17.7)
  for(let z=16;z>=5;z--) point(riverX(z)-.49,z)
  point(riverX(4.49),4.49)
  return new T.CatmullRomCurve3(points,true)
}

export function makeWildlife(seed, height, riverX, waterLevel) {
  let season = 0
  for (const c of String(seed)) season = (season*31 + c.charCodeAt(0)) % 8191
  const phase = season/8191*tau
  const g = new T.Group()
  g.name = 'Little lives of the valley'
  g.userData.dynamic = true
  const route = duckRoute(height,riverX), length = route.getLength()
  const ducks = Array.from({length:5},(_,i)=>{
    const bird = mallard(i>0), v = wake(.82,.143)
    const size = i ? .57 + .06*cos(i+phase) : 1.08
    bird.scale.setScalar(size)
    g.add(bird,v)
    return {bird,v,size}
  })
  const flock = Array.from({length:4},(_,i)=>{
    const bird = swallow()
    bird.scale.setScalar(.89+.09*sin(i+phase))
    g.add(bird)
    return {bird,flap:hinge(bird,.13)}
  })
  const flowers = [[-3.1,4.24],[-3.95,3.86],[10.35,5.4],[11.3,5.7],[2.18,7.72],[-6.17,-4.04],[2.39,-.68],[4.03,-6.08]]
  const sprites = flowers.map(([x,z],i)=>{
    const bug = butterfly([0xf98830,0xfce568,0x81dafa,0xf4baff,0xffeeae][(i+season)%5])
    g.add(bug)
    return {bug, flap:hinge(bug,.018), x,z}
  })
  const path = vec(), heading = vec()
  g.userData.tick = t => {
    for(let i=0;i<ducks.length;i++) {
      const {bird,v,size} = ducks[i]
      const a = t*1.1+i*2.6, distance = 6.12 + t*.67 + .22*sin(t*.81) - i*.584
      const u = distance/length%1
      route.getPointAt(u,path)
      route.getTangentAt(u,heading)
      const lateral = i ? .132*sin(a*.58)+.082*(i%2===0?1:-1) : .069*sin(a)
      const level=waterLevel?.(path.x,path.z)??water
      bird.position.set(path.x+lateral*heading.z,level+.017*sin(a*2.4),path.z-lateral*heading.x)
      bird.rotation.set(.034*sin(a*2),Math.atan2(heading.z,-heading.x)+.115*sin(a),.042*sin(a*3))
      v.position.copy(bird.position)
      v.position.y=level+.021
      v.rotation.y=bird.rotation.y
      v.scale.set(size,1,size*(1+.09*sin(a*1.34)))
    }
    for(let i=0;i<flock.length;i++) {
      const {bird,flap}=flock[i]
      const u=t*.22 + i*.081+.22, f=i*2.66+phase
      const w=19.7+1.1*sin(f), d=11.9+1.09*cos(f)
      const x=w*cos(u), z=d*sin(u)+1.48
      const rise=.5+.5*cos(.78*t+f)
      bird.position.set(x,8.3-2.15*sin(u)+.6*sin(u*4+f)+.33*rise,z)
      bird.rotation.order = 'YXZ'
      bird.rotation.set(.09*cos(4*u+f),Math.atan2(-w*sin(u),d*cos(u)),.23+.18*cos(u*2+f))
      flap(.14+(.12+.65*rise)*sin(t*15+f))
    }
    for(let i=0;i<sprites.length;i++) {
      const {bug,flap,x,z} = sprites[i]
      const f=.7*t+phase+i*1.86, radius=.51+.38*sin(.62*f)
      const x0=x+radius*cos(f),z0=z+radius*sin(f*1.52)
      bug.position.set(x0,height(x0,z0)+.74+.37*sin(f*1.27)+.068*sin(3.75*t+i),z0)
      bug.rotation.set(.16*cos(f),-f+.75*sin(f*1.33),.32*sin(f*2.03))
      flap(.49+.72*sin(t*(19+i*.65)+i*1.6))
    }
  }
  g.userData.tick(0,0)
  return g
}
