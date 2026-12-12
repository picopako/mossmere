// Miniatures are built once, in articulated pieces. Each piece has one indexed
// geometry, with painted vertex colours and a little darker paint near its base.
import * as T from 'three'

const PI = Math.PI, TAU = PI * 2
const sides = [-1, 1]
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const forms = new Map()
function form(id, generate) {
  if (!forms.has(id)) forms.set(id, generate())
  return forms.get(id)
}
const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .045 })
const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: .84, side: T.DoubleSide })
const shine = new T.MeshBasicMaterial({ vertexColors: true })
const resin = new T.MeshStandardMaterial({ vertexColors: true, roughness: .231, metalness: .097 })
// Local coordinates keep the pigment fixed to a moving figurine. Mipmaps
// gradually remove the brush grain when the camera pulls out over the town.
function pigment() {
  const n = 256, data = new Uint8Array(n * n * 4), rnd = dice('egg-tempera')
  const layers = [8, 32, 128].map(width => ({
    width, values: Float32Array.from({length: width * width}, () => rnd() - .5)
  }))
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const offset = (x + n * y) * 4
    for (const [i, {width, values}] of layers.entries()) {
      const u = x * width / n, v = y * width / n
      const a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b
      const next = (a + 1) % width, row = (b + 1) % width
      const l = values[a + b * width] * (1 - f) + values[next + b * width] * f
      const h = values[a + row * width] * (1 - f) + values[next + row * width] * f
      data[offset + i] = (l * (1 - g) + h * g + .5) * 255
    }
    data[offset + 3] = Math.floor(rnd() * 256)
  }
  const varnish = new T.DataTexture(data, n, n)
  varnish.wrapS = varnish.wrapT = T.RepeatWrapping
  varnish.minFilter = T.LinearMipmapLinearFilter
  varnish.magFilter = T.LinearFilter
  varnish.generateMipmaps = true
  varnish.needsUpdate = true
  return varnish
}
const grainMap = pigment()
for (const material of [paint, cloth]) {
  material.customProgramCacheKey = () => 'miniature-pigment-v1'
  material.onBeforeCompile = shader => {
    shader.uniforms.brush = { value: grainMap }
    shader.vertexShader = 'varying vec3 paintUV;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      paintUV = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));`)
    shader.fragmentShader = 'varying vec3 paintUV; uniform sampler2D brush;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 pigmentUV = vec2(paintUV.x + paintUV.z * .48, paintUV.y - paintUV.z * .735);
      vec4 bristle = texture2D(brush, pigmentUV * 1.31) - .5;
      float stroke = dot(bristle, vec4(.115,.157,.172,.142));
      diffuseColor.rgb *= 1. + stroke;`)
  }
}
const gold = 0xffc055, white = 0xfff1d2, leather = 0x6a3629, ink = 0x28182d
const darkMetal = 0x3c4965, metal = 0x91acb9, bright = 0xfffdf2

function dice(text) {
  let state = 2166136261
  for (const ch of String(text)) state = Math.imul(state ^ ch.charCodeAt(0), 16777619)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let n = Math.imul(state ^ state >>> 15, 1 | state)
    n = (n + Math.imul(n ^ n >>> 7, n | 61)) ^ n
    return ((n ^ n >>> 14) >>> 0) / 4294967296
  }
}
function dye(c, factor) { return new T.Color(c).multiplyScalar(factor) }

// The same painted vertices serve the tabletop and the close-up. A lighter
// index list omits fine facial details that cannot cover a pixel at town scale.
function distantIndices(g, part, w, h, d) {
  if (part === 'eyes' && (g.type !== 'CircleGeometry' || w < 1.2)) return []
  if (g.type === 'CylinderGeometry' && w < (part === 'head' ? 1.59 : .93) && h < 15) return []
  if (g.type === 'TorusGeometry' && part === 'head') return []
  if (g.type === 'SphereGeometry') {
    const radius = Math.max(w, h, d)
    if (radius < (part === 'head' ? 3.79 : 2.32)) return []
    if (g.userData.tabletop) return g.userData.tabletop
    const {widthSegments: cols, heightSegments: rows} = g.parameters
    const ids = [], nx = Math.min(cols, cols >= 9 ? 6 : 4), ny = Math.min(rows, 3)
    const index = (i, j) => Math.round(j * rows / ny) * (cols + 1) + Math.round(i * cols / nx)
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const a = index(x + 1, y), b = index(x, y), c = index(x, y + 1), e = index(x + 1, y + 1)
      if (y) ids.push(a, b, e)
      if (y < ny - 1) ids.push(b, c, e)
    }
    return g.userData.tabletop = ids
  }
  return g.userData.tabletop || g.index?.array
}

class Piece {
  constructor(part) {
    this.part = part
    if (part) this.distant = []
    this.p = []; this.n = []; this.c = []; this.i = []
  }
  put(g, colour, x, y, z, w, h, d, rot) {
    const pos = g.getAttribute('position'), norm = g.getAttribute('normal')
    const q = rot?.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...(rot || [0, 0, 0])))
    const temp = v(), col = new T.Color(colour)
    const first = this.p.length / 3
    for (let j = 0; j < pos.count; j++) {
      temp.fromBufferAttribute(pos, j)
      const k = 0.94 + Math.max(-1, Math.min(1, temp.y)) * .095
      temp.set(temp.x * w, temp.y * h, temp.z * d).applyQuaternion(q)
      this.p.push(x + temp.x, y + temp.y, z + temp.z)
      temp.fromBufferAttribute(norm, j)
      temp.set(temp.x / w, temp.y / h, temp.z / d).normalize().applyQuaternion(q)
      this.n.push(temp.x, temp.y, temp.z)
      this.c.push(col.r * k, col.g * k, col.b * k)
    }
    if (this.part) {
      const ids = distantIndices(g, this.part, w, h, d)
      if (ids) for (const id of ids) this.distant.push(first + id)
      else for (let j = 0; j < pos.count; j++) this.distant.push(first + j)
    }
    if (g.index) for (const id of g.index.array) this.i.push(first + id)
    else for (let j = 0; j < pos.count; j++) this.i.push(first + j)
  }
  egg(c, x, y, z, w, h = w, d = w, rot, seg = 6, rows = 3) {
    const g = form('e' + seg + ',' + rows, () => new T.SphereGeometry(1, seg, rows))
    this.put(g, c, x, y, z, w, h, d, rot)
  }
  gem(c, x, y, z, w, h = w, d = w, rot) {
    this.put(form('gem', () => new T.OctahedronGeometry()), c, x, y, z, w, h, d, rot)
  }
  box(c, x, y, z, w, h, d, rot) {
    this.put(form('box', () => new T.BoxGeometry()), c, x, y, z, w, h, d, rot)
  }
  drum(c, x, y, z, top, bottom, height, depth = 1, rot, count = 9, open = false) {
    const r = Math.max(top, bottom)
    const g = form(['d', top / r, bottom / r, count, open].join(), () =>
      new T.CylinderGeometry(top / r, bottom / r, 1, count, 1, open))
    this.put(g, c, x, y, z, r, height, r * depth, rot)
  }
  rod(c, a, b, r, r2 = r, seg = 6) {
    const axis = v(...b).sub(v(...a))
    const len = axis.length()
    if (len < .00001) return
    const q = new T.Quaternion().setFromUnitVectors(v(0, 1, 0), axis.normalize())
    this.drum(c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r2, r, len, 1, q, seg, true)
  }
  ring(c, x, y, z, radius, tube, rot = [0, 0, 0], seg = 12) {
    this.put(form('r' + seg + ',' + tube / radius, () => new T.TorusGeometry(1, tube / radius, 4, seg)), c, x, y, z, radius, radius, radius, rot)
  }
  disk(c, x, y, z, w, h, rot, seg = 10) {
    this.put(form('o' + seg, () => new T.CircleGeometry(1, seg)), c, x, y, z, w, h, 1, rot)
  }
  face(c, a, b, d) {
    const offset = this.p.length / 3
    const norm = v(...b).sub(v(...a)).cross(v(...d).sub(v(...a))).normalize()
    const col = new T.Color(c)
    for (const p of [a, b, d]) {
      this.p.push(...p)
      this.n.push(norm.x, norm.y, norm.z)
      this.c.push(col.r, col.g, col.b)
    }
    this.i.push(offset, offset + 1, offset + 2)
  }
  finish(name, mat = paint, pivot = [0, 0, 0]) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3))
    // Over glazes of umber and flax keep the pigment within a natural range.
    if (mat !== shine) {
      for (let i = 0; i < this.c.length; i += 3) {
        const l = .23 * this.c[i] + .68 * this.c[i + 1] + .09 * this.c[i + 2]
        this.c[i] = .746 * this.c[i] + l * .212
        this.c[i + 1] = .719 * this.c[i + 1] + l * .193
        this.c[i + 2] = .688 * this.c[i + 2] + l * .183
      }
    }
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    if (this.part) {
      g.setIndex(this.i.concat(this.distant))
      g.setDrawRange(0, this.i.length)
    } else g.setIndex(this.i)
    g.translate(-pivot[0], -pivot[1], -pivot[2])
    const mesh = new T.Mesh(g, mat)
    if (this.part) {
      const full = this.i.length, reduced = this.distant.length
      mesh.onBeforeRender = (renderer, scene, camera) => {
        if (camera.isOrthographicCamera && (camera.top - camera.bottom) / camera.zoom > 13.5) g.setDrawRange(full, reduced)
      }
      mesh.onAfterRender = () => g.setDrawRange(0, full)
    }
    mesh.name = name
    mesh.position.set(...pivot)
    mesh.castShadow = mat !== shine
    mesh.receiveShadow = mat !== shine
    return mesh
  }
}

// Each occupation dyes its own fabrics. The second row of a palette is used
// for the bright lining of the coat, hat band, scarf, and accessories.
const palettes = {
  Farmer: [0x348b80, 0xeea142, 0xba5035], Miller: [0x698bad, 0xe9c888, 0xbd5840],
  Smith: [0x506581, 0xcf5b35, 0x94492e], Guard: [0x45608d, 0xc7473a, 0xdca847],
  Baker: [0xde7552, 0x68a2ae, 0xd89f4c], Innkeeper: [0x9e3f42, 0xe79d42, 0x47676f],
  Healer: [0x3b9586, 0xe67575, 0x84b077], Herbalist: [0x589445, 0xdda15a, 0x387b6e],
  Fisher: [0x397aa7, 0xd29d45, 0x439492], Scholar: [0x574188, 0xc66449, 0x267a8b],
  Child: [0xdb5250, 0x2eaaa6, 0xfab548, 0xa25591], Mage: [0x5f4497, 0x28619f, 0x943d74],
  Bard: [0xbb3850, 0x289d8a, 0x7754b3], Weaver: [0x9e537f, 0x3e9294, 0xcd7a43],
  Brewer: [0x96442d, 0x3b7086, 0xc0974d], Mason: [0x4a7391, 0x955146, 0x3f8175],
  Priest: [0x734f98, 0xae4545, 0x485ba0], Ranger: [0x32634b, 0x3d8a66, 0x396885],
  Merchant: [0xc34f36, 0x6a459a, 0x267e88], Carpenter: [0x397582, 0xb94934, 0xd48a32],
  Woodcutter: [0xb4402e, 0x45846b, 0xa4603a], Beekeeper: [0xd69b27, 0x51948a, 0xcb5e3e]
}
const hairColours = [0x4c2c24, 0x271c27, 0x8b442b, 0xd16a35, 0xe4a64b, 0x6a3526, 0x462637, 0x3b2937, 0xb1532d]
const skins = [0xf9c18e, 0xf1aa76, 0xc78055, 0xf5bc8e, 0xffc9a0, 0x985237, 0xc88660, 0x8a503a, 0xe4a677]

function flower(p, x, y, z, c, scale = 1) {
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5
    p.egg(c, x + 3 * Math.cos(a) * scale, y + 3 * Math.sin(a) * scale, z, 2.5 * scale, 2.4 * scale, 1.6 * scale, null, 5, 3)
  }
  p.egg(gold, x, y, z + 1 * scale, 2.2 * scale, 2.2 * scale, 1.7 * scale, null, 5, 3)
}

function outfit(p, head, job, colour, trim, rng, hero) {
  const gold2 = 0xd98f35, sun = 0xf6bd54, oak = 0xa95b2d, jade = 0x50c495
  const light = dye(colour, 1.48), deep = dye(colour, .52)
  function feather(x, y, z, c) {
    head.rod(gold, [x, y, z], [x + 9, y + 16, z], 1.2, .2, 5)
    head.egg(c, x + 7, y + 12, z, 4, 10, 2.1, [0, 0, -.52], 6, 4)
    head.rod(white, [x, y, z + 1.9], [x + 10, y + 17, z + 1.9], .7, .2, 4)
  }
  function cap(c, band, brim = false) {
    head.egg(c, 0, 15, -1, 23.4, 12, 22.7, [0, 0, .08], 10, 5)
    head.drum(band, 0, 13.2, -1, 24.6, 24.8, 4.8, .99, [0, 0, .04], 12)
    if (brim) head.egg(c, 0, 12, 14, 20, 2.1, 14, [-.05, 0, 0], 8, 3)
  }
  function book(x, y, z, c) {
    p.box(white, x, y, z, 13, 15, 4.5, [0, 0, -.22])
    for (const s of sides) p.box(c, x, y, z + 2.5 * s, 15, 16.2, 1.0, [0, 0, -.22])
    p.gem(gold, x, y, z + 3.3, 3.1, 4.3, 1)
  }
  function bib(c) {
    p.box(c, 0, 32, 12.39, 18, 22, 1.66, [-.125, 0, 0])
    p.rod(dye(c, .662), [-8.96, 23.8, 14.47], [8.96, 23.8, 14.47], .409, .409, 4)
    for (const s of sides) p.box(c, 7 * s, 46, 12.6, 3.6, 10, 2.4, [0, 0, -.18 * s])
    p.box(dye(c, .82), 0, 28.22, 14.11, 10.73, 5.42, .88, [-.12, 0, 0])
  }
  function satchel(x = 16) {
    p.box(leather, x, 31, 8, 11, 12, 8, [0, 0, -.13])
    p.box(0xb86436, x, 34, 12, 11.2, 5.8, 2.1, [0, 0, -.13])
    p.box(gold, x, 32, 13.1, 2.6, 3.4, 1)
  }
  function spectacles() {
    for (const s of sides) head.ring(gold2, s * 8.6, -.7, 19.8, 6.1, .85, [0, s * .32, 0], 10)
    head.box(gold2, 0, 0, 21.3, 6, 1.4, 1.1)
  }
  switch (job) {
    case 'Farmer': case 'Beekeeper': {
      head.drum(sun, 0, 12, -1, 23, 31, 5.2, .96, null, 12)
      head.drum(0xf4c364, 0, 19, -1, 16, 23, 12.8, 1, null, 11)
      head.drum(job === 'Beekeeper' ? leather : trim, 0, 16, -1, 21.8, 23.3, 4.2, .99, null, 11)
      head.drum(gold2, 0, 9.5, -1, 31.2, 31.6, 1.9, .96, null, 12)
      if (job === 'Farmer') {
        for (let i = 0; i < 3; i++) {
          const x = 19 + i * 3
          p.rod(0xb27625, [19, 29, 11], [x, 53 - i * 2, 17], .76)
          p.egg(0xffc14b, x, 54 - i * 2, 17, 2.1, 5, 2, [0, 0, -i * .2], 5, 3)
        }
        flower(head, 15, 16, 15, white, .78)
      } else {
        bib(white)
        p.drum(oak, 15, 39, 16, 6.5, 5, 11)
        p.drum(sun, 15, 45, 16, 6.8, 6.8, 2.6)
        p.egg(0xfabb24, 14, 42.5, 22.5, 1.8, 3.7, 1)
      }
      break
    }
    case 'Baker':
      bib(white)
      head.drum(white, 0, 16, -1, 21.7, 23, 9.5, .98, null, 11)
      for (const s of [-1, 0, 1]) head.egg(bright, 13 * s, 26 - Math.abs(s) * 2, -1, 13, 13, 19, null, 7, 4)
      p.egg(0xe69136, 13, 42, 17, 7, 14, 5, [0, 0, -.52])
      for (const i of [-1, 0, 1]) p.egg(0xffce7d, 13 + i * 2.8, 42 + i * 5.1, 21.6, 3.6, 1.3, 1.0, [0, 0, .12], 5, 3)
      break
    case 'Innkeeper': case 'Brewer':
      if (job === 'Brewer') cap(deep, trim)
      else flower(head, 17, 9, 15, trim, .94)
      bib(job === 'Innkeeper' ? white : oak)
      p.drum(0xae622b, 17, 40, 17, 6.4, 5.9, 13)
      for (const y of [35.6, 44.7]) p.drum(gold, 17, y, 17, 6.7, 6.7, 1.8)
      p.ring(gold, 23, 40, 16, 4, 1.3)
      p.egg(white, 16, 47, 17, 6.3, 2.9, 6.3)
      break
    case 'Woodcutter': case 'Mason': case 'Carpenter': case 'Smith':
      bib(job === 'Smith' ? 0x55302b : 0x925032)
      if (job === 'Smith') {
        head.drum(leather, 0, 14, -1, 23.5, 25, 6.3, .98, null, 11)
        for (const s of sides) {
          head.disk(darkMetal, s * 8.8, 14, 20.2, 6.2, 6.2)
          head.disk(0x4fbecf, s * 8.8, 14, 20.6, 4.3, 4.3)
          head.ring(gold2, s * 8.8, 14, 20.4, 5.6, 1.5, null, 9)
          head.disk(bright, s * 8.8 - 1.1, 15.4, 20.9, 1.5, 1.5)
        }
      } else {
        cap(job === 'Woodcutter' ? colour : trim, deep, job !== 'Woodcutter')
        if (job === 'Woodcutter') head.egg(white, 0, 28, -1, 5)
        else head.rod(gold, [18, 2, 12], [23, 20, 13], 1.2, 1.2)
      }
      satchel()
      break
    case 'Guard':
      head.egg(metal, 0, 10, -2, 25, 18, 24, null, 11, 6)
      head.drum(darkMetal, 0, 9, -1, 25.4, 26, 4, .96, null, 12)
      head.drum(gold, 0, 10.8, -1, 25.3, 25.6, 1.4, .96, null, 12)
      head.gem(gold, 0, 12.4, 23.7, 4.8, 6, 2)
      head.egg(0xcd323d, 0, 29, -7, 5.8, 9.8, 15, [-.25, 0, 0])
      head.egg(0xa12e3e, 0, 22, -20, 4.8, 13, 7, [-.48, 0, 0])
      for (const s of sides) {
        head.box(metal, 21.3 * s, 1.5, 4, 5.5, 16, 12, [0, 0, -.1 * s])
        p.egg(metal, s * 16, 46, 0, 7.97, 4.76, 8.87, null, 9, 5)
      }
      p.gem(gold, 0, 40, 14, 4, 5.3, 2)
      break
    case 'Mage': {
      const brim = [0, 0, -.085]
      head.egg(deep, 0, 12, -1, 30, 4.2, 28, brim, 12, 4)
      head.drum(colour, -1, 22, -1, 12.3, 23.4, 22, 1, [0, 0, .1], 11)
      head.egg(colour, -2, 31, -1, 13.3, 7.5, 13.3, null, 10, 5)
      head.rod(colour, [-2, 30, -1], [-10, 42, -3], 12.6, 6.4, 9)
      head.egg(light, -10, 41, -3, 7, 6, 7, null, 8, 4)
      head.rod(light, [-9, 41, -3], [-24, 40, -4], 6.9, .2, 8)
      head.drum(gold, -.4, 17, -1, 20.6, 22.5, 4.6, 1, [0, 0, .09], 11)
      head.gem(0x66fff5, 0, 18, 21, 4.8, 6.2, 2.2)
      head.egg(gold, -23.5, 39, -4, 2.8)
      p.rod(oak, [20, 5, 10], [26, 65, 14], 1.8, 2.1)
      p.egg(gold, 26, 65, 14, 4.5, 3.8, 4.5)
      p.gem(0x44edfa, 26.4, 72, 14, 5.3, 8.7, 5.3)
      break
    }
    case 'Bard':
      head.egg(colour, -4, 18, -2, 28, 12, 23, [0, 0, -.19], 10, 5)
      head.drum(deep, 0, 12, -1, 24, 23, 4.5, .96, null, 10)
      feather(15, 13, 13, sun)
      p.egg(oak, -6, 31, 18, 11, 11.5, 5, null, 8, 5)
      p.egg(0xe69d49, -6, 31, 20, 10.1, 10.6, 3, null, 8, 4)
      p.rod(leather, [0, 36, 19], [26, 56, 13], 3, 2.2)
      p.disk(ink, -5, 32, 23.2, 3.5, 3.5)
      p.rod(white, [-10, 28, 23.4], [22, 53, 16], .5, .48)
      break
    case 'Scholar':
      cap(deep, gold)
      head.box(colour, 0, 23, 0, 39, 3.8, 39, [0, .7, 0])
      spectacles()
      book(10, 37, 18, 0xa94035)
      break
    case 'Priest': case 'Healer':
      if (job === 'Priest') {
        head.drum(white, 0, 20, -2, 15.5, 22, 17, .95)
        head.drum(gold, 0, 14, -2, 22, 23, 4)
        head.gem(colour, 0, 20, 16, 4, 6.5, 2.5)
        book(12, 35, 18, deep)
      } else {
        cap(white, 0xffddbc)
        head.box(0xca4946, 0, 17, 21, 3.4, 11, 1.4)
        head.box(0xca4946, 0, 17, 21, 10.5, 3.5, 1.4)
        satchel()
      }
      for (const s of sides) p.box(white, 7.3 * s, 37, 13.6, 5.4, 28, 1.6, [0, 0, .08 * s])
      break
    case 'Fisher':
      cap(colour, white)
      head.drum(light, 0, 11, -1, 24.4, 29.6, 5, .92, [0, 0, -.03], 12)
      p.egg(0x78d2d0, 18, 37, 15, 6, 11, 4, [0, 0, .23])
      p.gem(0x338daa, 20, 26, 15, 6, 4, 2)
      p.disk(ink, 16, 42, 19, 1.2, 1.2)
      break
    case 'Herbalist': case 'Weaver':
      for (let i = 0; i < 4; i++) {
        const x = 7 + i * 4
        head.egg(0x49894a, x, 13.4 - i * .8, 19 - i * 2.6, 2.8, 5.6, 2.4, [0, 0, -.65 + .43 * i], 5, 3)
      }
      flower(head, 16, 10, 15, job === 'Herbalist' ? white : 0xff7ca4)
      if (job === 'Herbalist') {
        for (let i = 0; i < 3; i++) {
          p.rod(0x567039, [18, 32, 13], [14 + 4 * i, 43 + i * 3, 18], 1)
          flower(p, 14 + 4 * i, 43 + 3 * i, 18, i === 1 ? 0xff6989 : 0xb481ee, .7)
        }
      } else {
        p.egg(trim, 15, 39, 17, 8)
        for (const s of sides) p.rod(oak, [14, 34, 16], [15 + 8 * s, 55, 18], .9, .6)
      }
      break
    case 'Ranger':
      head.egg(colour, 0, 4, -7, 27, 26.5, 23, null, 10, 6)
      head.rod(colour, [0, 16, -7], [-8, 27, -29], 15.2, .3)
      for (const s of sides) head.egg(colour, 21 * s, 1, 6, 5.4, 15, 8.5)
      feather(15, 11, 13, 0xe5773c)
      satchel()
      break
    case 'Child':
      cap(colour, trim)
      head.egg(trim, 0, 29, 0, 5.5)
      p.egg(0xeab065, 13, 36, 17, 7.5)
      for (const s of sides) p.egg(oak, 13 + 5 * s, 41, 17, 3.4)
      break
    default:
      cap(job === 'Miller' ? white : colour, trim, job === 'Miller')
      if (job === 'Merchant') { feather(13, 13, 14, jade); spectacles() }
      satchel()
      p.egg(0xcdae76, -17, 34, 14, 8.5, 9.5, 7)
      p.drum(leather, -17, 41, 14, 5.3, 4.2, 3)
  }
  if (hero) {
    p.egg(gold, -15, 47, 1, 8.1, 4.4, 9.31, null, 8, 5)
    p.gem(0x49e8e8, -14, 48.5, 10.3, 3.4, 4.1, 1.9)
    head.gem(gold, -12, 12, 18, 3.4, 5.7, 2)
  }
}

function weddingDress(body,head,hue,trim) {
  // Flower crowns, pearl clasps and braid replace work tools at a wedding.
  head.drum(0x385f45,0,13.1,-.9,23.8,24.4,3.6,.94,null,20)
  for(let i=0;i<18;i++){
    const a=i*TAU/18
    const x=23.5*Math.sin(a),z=22.5*Math.cos(a)
    head.egg(i%2?0x467446:0x6f883e,x,14.1,z,3.1,4.1,2.5,[.4,a,-.71],6,4)
    if(Math.cos(a)>-.25)flower(head,x,14+1.56*Math.cos(a*3),z+1.39,i%3?white:0xe36569,.78)
    else head.egg(white,x,15,z-.8,3.3,2.7,3.2,null,7,4)
  }
  for(const side of sides){
    body.rod(0xe2b258,[side*14,47.8,5],[side*3.7,39.4,12.12],1.19,.69,7)
    for(let i=0;i<5;i++)body.egg(white,side*(5.1+i*1.58),40.42+i*1.36,11.94-i*.918,.947,.977,.934,null,6,4)
    body.egg(hue,side*15.4,46.84,.487,6.37,4.04,6.49,null,10,5)
    body.rod(gold,[side*2.45,31.31,12.71],[side*7.63,12.21,14.63],.485,.84,6)
  }
  body.gem(gold,0,39.6,12.68,3.7,4.61,1.15)
  body.gem(0x9f2549,0,39.6,13.45,2.43,3.15,1.17)
  body.drum(trim,0,32.23,0,14.87,15.02,2.95,.825,null,14)
}
// Close-up figures have two hinged sleeves and a wrist socket on each side.
// Street crowds keep their batched coat and their usual carried tool.
function sleeve(torso,side,colour,trim,skin) {
  const upper=new Piece(),lower=new Piece(),cloth=dye(colour,.89)
  upper.egg(colour,0,0,0,5.85,4.39,6.32,null,8,5)
  upper.rod(colour,[0,0,0],[0,-11.9,0],5.28,4.1,9)
  upper.drum(trim,0,-4.63,0,5.04,4.87,1.12,1,null,9)
  lower.egg(cloth,0,0,0,4.4,4.13,4.52,null,8,5)
  lower.rod(cloth,[0,0,0],[0,-11.55,0],4.56,3.3,9)
  lower.drum(trim,0,-10.29,0,3.92,3.8,2.95,1,null,9)
  lower.drum(gold,0,-9.01,0,3.96,3.89,.71,1,null,9)
  lower.egg(skin,0,-13.75,.55,2.97,3.88,2.67,null,7,5)
  lower.egg(skin,-side*2.1,-13.3,2.32,1.35,1.88,1.14,null,6,4)
  for(let i=-1;i<=1;i++)lower.egg(skin,i*1.39,-16.84,.51,.782,1.46,1.53,null,5,3)
  const shoulder=upper.finish('Sleeve'),elbow=lower.finish('Cuff'),hand=new T.Group()
  hand.name='Palm'
  shoulder.position.set(15.45*side,45.69,.23)
  elbow.position.set(0,-11.9,0)
  hand.position.set(0,-14.76,1.81)
  torso.add(shoulder);shoulder.add(elbow);elbow.add(hand)
  return {shoulder,elbow,hand,side}
}

export function makePerson(person, seed, hero = false, finery = false, articulated = false) {
  const rng = dice(seed + '/' + person.id + '/' + person.name)
  const pick = values => values[Math.floor(rng() * values.length)]
  const age = person.age ?? 26
  const child = age < 15 || person.job === 'Child'
  const job = child ? 'Child' : hero && !['Ranger', 'Bard', 'Guard', 'Mage', 'Healer'].includes(person.job)
    ? pick(['Guard', 'Mage', 'Bard', 'Ranger', 'Healer']) : person.job
  const woman = person.sex ? person.sex === 'f' : rng() < .5
  const skin = pick(skins), hair = age > 59 ? pick([0xcabeb5, 0xe5ddd4, 0xbdaea0, 0x989199]) : pick(hairColours)
  const palette = palettes[job] || palettes.Merchant
  const index = Math.floor(rng() * palette.length)
  const colour = new T.Color(palette[index]).offsetHSL((rng() - .5) * .04, 0, (rng() - .5) * .07)
  const trim = hero ? 0xe63d43 : palette[(index + 1) % palette.length]
  const dark = dye(colour, .49), deepHair = dye(hair, .67)
  const root = new T.Group(), doll = new T.Group()
  root.name = person.name || job
  root.add(doll)
  const foot = new Piece('boot'), body = new Piece('coat'), head = new Piece('head'), eyes = new Piece('eyes')
  const trousers = pick([0x4b403c, 0x5c4835, 0x374553, 0x393032, 0x594a39])
  const hide = pick([0x542f24, 0x5c3928, 0x432a20, 0x33282b])
  // A tucked trouser leg, turned leather cuff and welted boot.
  foot.drum(trousers, 0, 32, 0, 6.1, 4.5, 24.5, 1.03, null, 7, true)
  foot.egg(trousers, 0, 23.2, 1.4, 4.9, 6.6, 4.1, null, 7, 4)
  foot.drum(hide, 0, 12.3, -.2, 4.6, 3.5, 17.2, 1.11, null, 7, true)
  foot.drum(dye(hide, 1.35), 0, 19.7, -.25, 5.45, 5.04, 3.65, 1.1, null, 7)
  foot.egg(hide, 0, 3.99, 2.37, 4.29, 3.83, 7.62, null, 8, 4)
  foot.drum(0x2f2521, 0, 1.24, 2.35, 4.33, 4.53, 1.86, 1.791, null, 8)
  const legA = foot.finish('Boot', paint, [0, 42.1, 0]), legB = legA.clone()
  legB.onBeforeRender = legA.onBeforeRender
  legB.onAfterRender = legA.onAfterRender
  legA.position.x = -5.77; legB.position.x = 5.77
  legA.rotation.y = -.104; legB.rotation.y = .129
  doll.add(legA, legB)
  const skirt = woman || ['Priest', 'Mage', 'Scholar'].includes(job)
  const hemHeight = skirt ? 10.2 : 20.4
  const hem = skirt ? 20.7 : 16.8
  body.drum(colour, 0, (hemHeight + 32) / 2, 0, 13.7, hem, 32 - hemHeight, .771, null, 10, true)
  body.drum(dark, 0, hemHeight + .98, 0, hem - .12, hem + .31, 2.14, .783, null, 10, true)
  body.drum(colour, 0, 40.13, 0, 16.33, 13.68, 16.89, .737, null, 10, true)
  body.egg(colour, 0, 47.08, 0, 17.6, 4.08, 11.93, null, 10, 4)
  body.drum(skin, 0, 52.12, 0, 5.9, 5.71, 8.11, .95, null, 8, true)
  body.drum(hide, 0, 32.2, 0, 14.47, 14.71, 3.27, .81, null, 10)
  if (!['Mason', 'Carpenter', 'Smith', 'Woodcutter', 'Baker', 'Brewer', 'Innkeeper', 'Beekeeper'].includes(job)) {
    body.box(0xc79748, 0, 32.23, 11.82, 4.66, 3.67, 1.34)
    body.box(hide, 0, 32.23, 12.44, 2.93, 1.89, .91)
    for (const y of [36.79, 39.82, 42.91]) body.egg(0xc69c55, 0, y, 11.24, .83, .75, .78, null, 5, 3)
  }
  if (hero || ['Ranger', 'Mage', 'Priest', 'Guard', 'Bard', 'Scholar'].includes(job)) {
    const cape = hero ? 0x8e2e29 : dark
    body.drum(cape, 0, 31.55, -12.7, 14.93, 23.4, 36.6, .312, [.207, 0, .021], 10)
    for (const s of sides) body.rod(dye(cape, 1.28), [s * 10, 48.9, -7], [s * 16.2, 13.29, -12.8], 1.7, 3.13, 5)
  }
  body.egg(trim, 0, 49.4, 0, 14.71, 3.64, 12.46, null, 10, 4)
  body.gem(0xe3b952, 0, 47, 12.3, 2.4, 3.13, 2.1)
  // Contrast piping follows the cut of the coat. The clasp and two side
  // panels catch light even on the little figures crossing the market.
  const embroidery = dye(trim, .81)
  for (const side of sides) {
    body.rod(embroidery, [side * 4.8, 47.23, 11.11], [side * 1.2, 43.51, 12.07], .721, .516, 5)
    body.rod(dye(colour, 1.16), [side * 5.8, 30.72, 10.22], [side * (hem * .511), hemHeight + 1.64, hem * .682], .482, .741, 4)
    body.rod(dye(colour, .672), [side * 11.01, 31.79, 6.21], [side * (hem * .851), hemHeight + 1.94, hem * .419], .483, .889, 4)
  }
  const ears = rng() < .14
  const plait = woman && rng() < .55
  const grasp = {
    Farmer: [19.1, 34.1, 12.2], Baker: [15.8, 35.2, 18.6], Beekeeper: [14.1, 34.3, 18.4],
    Innkeeper: [20.6, 36.8, 15.6], Brewer: [20.4, 37.3, 16.4], Bard: [14.8, 47.2, 15.4],
    Mage: [23.6, 35.9, 12.9], Scholar: [15.8, 34.3, 17.8], Priest: [17.6, 32.4, 17.2],
    Herbalist: [18.6, 35.8, 14.4], Fisher: [17.2, 33.44, 15.3], Weaver: [15.4, 34.1, 17.6],
    Child: [11.32, 32.9, 17.76],
  }[job]
  const relaxed = rng() < .48
  for (const s of sides) {
    const occupied = finery ? [s*12.24,33.4,16.25] : s === 1 ? grasp : job === 'Bard' ? [-10, 33.61, 23.29] :
      job === 'Miller' || job === 'Merchant' ? [-17.4, 39.46, 16.71] : null
    const pocket = !occupied && relaxed && s === 1
    const [x, y, z] = occupied || (pocket ? [14.6, 32.2, 10.13] : [s * (18.6 + rng() * 1.94), 24.7 + rng() * 1.17, 1.2 + rng() * 3.63])
    if (!articulated) {
      const elbow = [s * (occupied || pocket ? 20.97 : 18.97), y > 41 ? 38.8 : 35.8, occupied ? 4.63 : -.99]
      const wrist = [x + s * (occupied ? .86 : .2), y + (occupied ? .35 : 2.47), z - (occupied ? 2.07 : .31)]
      const cuff = v(...wrist).lerp(v(...elbow), .223).toArray()
      const sleeve = dye(colour, .91)
      body.egg(colour, s * 15.38, 45.64, .23, 5.66, 4.34, 6.37, null, 8, 4)
      body.rod(colour, [s * 15.45, 45.69, .2], elbow, 5.46, 4.37, 8)
      body.egg(sleeve, ...elbow, 4.41, 3.49, 4.48, null, 7, 4)
      body.rod(sleeve, elbow, wrist, 4.51, 3.18, 8)
      body.rod(trim, cuff, wrist, 3.83, 3.76, 7)
      body.egg(skin, x, y, z, 2.91, occupied ? 2.48 : 3.39, occupied ? 3.37 : 2.38, [0, -.32 * s, .04], 7, 4)
      body.egg(skin, x - s * 1.9, y + .36, z + 1.54, 1.08, 1.53, 1.61, [0, -.38 * s, .02], 5, 3)
      if (occupied) for (let finger = 0; finger < 3; finger++) {
        body.egg(dye(skin, .943), x - s * .53, y + 1.2 - finger * 1.03, z + 2.51, 1.96, .674, .829, [0, .18, .04], 5, 3)
      }
    }
    head.egg(skin, s * 21.4, -2, 0, 4.2, 5.1, 4.3, null, 5, 3)
    if (ears) head.rod(skin, [s * 21, -2, 0], [s * 30.4, 5.7, -2], 4.8, .24)
    if (woman && !child) head.egg(gold, s * 23, -6.5, 2.3, 1.8, 2.5, 1.8, null, 5, 3)
    if (plait) {
      for (let i = 0; i < 3; i++) head.egg(i === 2 ? trim : hair, s * (18 + .85 * i), -8 - i * 7.3, -9 + 2 * i, 6 - i * .75, 7, 6 - i, [0, 0, .3 * s], 6, 3)
    }
  }
  // A joined jaw, cheekbones and brow with a flatter front than the cranium.
  const skull = form('sculpted-head', () => {
    const rings = [[-21.31, 3.89, 5.99, 9.12], [-19.76, 10.4, 10.64, 5.81],
      [-14.6, 16.04, 14.19, 3.27], [-7.12, 19.02, 17.7, 1.96],
      [-2.2, 20.18, 18.98, .59], [1.15, 20.67, 18.2, .48],
      [4.33, 20.81, 19.25, .28], [9.31, 20.66, 18.21, .06],
      [15.42, 18.1, 16.01, 0], [20.61, 11.32, 10.6, 0], [22.11, .02, .02, 0]]
    const pos = [], idx = [], n = 14
    for (let j = 0; j < rings.length; j++) {
      const [y, w, d, z] = rings[j]
      for (let k = 0; k < n; k++) {
        const a = k * TAU / n, x = Math.sin(a), depth = Math.cos(a)
        pos.push(w * x, y, z + d * depth)
        if (!j) continue
        const b = j * n + k, next = j * n + (k + 1) % n
        idx.push(b - n, next - n, next, b - n, next, b)
      }
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    const low = []
    for (let j = 2; j < rings.length; j += 2) for (let k = 0; k < n; k += 2) {
      const b = j * n + k, next = j * n + (k + 2) % n
      low.push(b - n * 2, next - n * 2, next, b - n * 2, next, b)
    }
    g.userData.tabletop = low
    return g
  })
  head.put(skull, skin, 0, 0, 0, 1, 1, 1)
  const covered = !finery && !['Ranger', 'Smith', 'Herbalist', 'Innkeeper', 'Weaver'].includes(job)
  if (covered) {
    head.egg(deepHair, 0, 1, -6, 22.7, 19, 15.7, null, 8, 4)
    head.egg(hair, 0, 11, -.6, 21.1, 10.8, 18.1, null, 8, 3)
  } else {
    head.egg(deepHair, 0, 4, -6, 23.3, 20.9, 18.7, null, 10, 6)
    head.egg(hair, 0, 12.2, -1.9, 23.5, 14.6, 21.8, null, 10, 6)
  }
  const swoop = rng() < .5 ? -1 : 1
  for (const s of sides) {
    head.egg(hair, s * 19.3, covered ? 3.2 : 5, 7, 4.5, covered ? 7.6 : 10, 7.3, [0, 0, s * .17], 6, 3)
    head.egg(hair, s * (s === swoop ? 6.8 : 13), covered ? 10.4 : (s === swoop ? 13.3 : 12.3), covered ? 12.9 : 14.2,
      s === swoop ? 12.8 : 8.3, covered ? 4.1 : 6.1, covered ? 4.9 : 5.7, [0, s * .24, s * -.4], 6, 3)
    const fore = [0, s * .409, s * .048]
    const iris = [0x51342a, 0x436256, 0x35404d][(Math.abs(Number(person.id) || 0) + 1) % 3]
    eyes.egg(0xffe5cd, s * 7.77, -.88, 18.027, 3.53, 1.36, .73, fore, 8, 4)
    eyes.disk(iris, s * 7.63, -.84, 18.83, 1.39, 1.41, fore, 9)
    eyes.disk(0x211e1f, s * 7.63, -.87, 18.94, .826, 1.117, fore, 8)
    eyes.disk(bright, s * 7.63 - .39, -.427, 19.09 + .23 * s, .374, .336, fore, 5)
    eyes.egg(0x563528, s * 7.78, .26, 18.41, 3.9, .51, .543, fore, 6, 3)
    const bold = ['Bold', 'Daring', 'Stubborn'].includes(person.trait)
    head.egg(deepHair, s * 8.23, 3.33, 18.46, 4.89, .805, .908, [0, s * .412, s * (bold ? .21 : -.081)], 6, 3)
  }
  head.rod(dye(skin, .961), [0, 3.7, 18.59], [0, -5.43, 21.88], 1.46, 2.61, 7)
  head.egg(skin, 0, -5.65, 21, 2.79, 1.95, 2.91, null, 7, 4)
  for (const side of sides) head.egg(dye(skin, .776), side * 2.01, -6.56, 20.38, 1.43, 1.09, 1.68, null, 5, 3)
  const beard = !child && !woman && age > 26 && rng() < .57
  if (beard) {
    head.egg(hair, 0, -15.54, 8.48, 15.83, age > 45 ? 13.34 : 9.33, 10.75, null, 9, 5)
    for (const s of sides) head.rod(hair, [s * 17.37, -5.19, 8.73], [s * 10.15, -17.09, 13.18], 2.82, 5.69, 7)
    for (const s of sides) head.egg(deepHair, s * 4.6, -9.7, 18.9, 6.1, 2.54, 2.68, [0, s * .25, -.25 * s])
  } else {
    head.egg(dye(skin, .875), 0, -11.53, 18.49, 4.12, 1.26, 1.21, null, 6, 3)
    for (const s of sides) head.rod(0x784339, [0, -10.93, 19.41], [s * 4.43, -10.25, 18.12], .53, .32, 5)
  }
  if(finery)weddingDress(body,head,colour,trim)
  else outfit(articulated?new Piece():body, head, job, colour, trim, rng, hero)
  const torso = body.finish('Coat')
  if (articulated) root.userData.arms=sides.map(side=>sleeve(torso,side,colour,trim,skin))
  const face = head.finish('Head')
  const gaze = eyes.finish('Eyes')
  face.add(gaze)
  const rig = new T.Group()
  torso.scale.set((woman ? .706 : .754) + rng() * .08, 1.249, .782)
  torso.rotation.y = (rng() - .5) * .248
  torso.position.y = 17.35
  face.position.y = child ? 89.99 : 90.39
  const breadth = .928 + rng() * .109
  face.scale.set(.409 * breadth, .458, .423)
  rig.add(torso, face)
  doll.add(rig)
  const phase = rng() * TAU, blinkPeriod = 2.65 + rng() * 2.85
  const height = (child ? .0081 : .0095 + rng() * .001) * (hero ? 1.07 : 1)
  doll.scale.setScalar(height)
  if (child) face.scale.multiplyScalar(1.146)
  const tilt = -.066 - rng() * .068
  const poise = (rng() - .5) * .062, stance = rng() * .173 - .05
  root.userData.animate = (time, walking = false) => {
    const t = time + phase
    const step = walking ? Math.sin(t * 10.5) : 0
    const breath = Math.sin(t * 3.4)
    rig.position.y = walking ? 1.48 * Math.abs(step) : breath * .49
    rig.rotation.z = walking ? .012 * step : poise + .005 * breath
    face.rotation.y = Math.sin(t * 1.56) * (walking ? .07 : .21)
    face.rotation.x = tilt + .039 * Math.cos(t * 3)
    face.rotation.z = Math.sin(t * 2) * .037
    legA.rotation.x = walking ? step * .347 : stance
    legB.rotation.x = walking ? -step * .347 : -.64 * stance
    const blink = (t % blinkPeriod)
    gaze.scale.y = blink < .15 ? .07 + .93 * Math.abs(blink / .075 - 1) : 1
  }
  root.userData.animate(0)
  return root
}

// A tapered, curved form for horns, tails and talons. Circular cross sections
// follow the path and share normals for a continuous, carved silhouette.
function curl(piece, colour, points, sides = 8) {
  const start = piece.p.length / 3, col = new T.Color(colour)
  let ref = v(1, 0, 0)
  points.forEach(([x, y, z, radius], i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)]
    const axis = v(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    if (Math.abs(ref.dot(axis)) > .99) ref = v(0, 0, 1)
    const tangent = v().crossVectors(axis, ref).normalize()
    ref = v().crossVectors(tangent, axis).normalize()
    for (let j = 0; j < sides; j++) {
      const angle = j * TAU / sides
      const ray = ref.clone().multiplyScalar(Math.cos(angle)).addScaledVector(tangent, Math.sin(angle))
      piece.p.push(x + ray.x * radius, y + ray.y * radius, z + ray.z * radius)
      piece.n.push(ray.x, ray.y, ray.z)
      const k = .82 + i / points.length * .35
      piece.c.push(col.r * k, col.g * k, col.b * k)
      if (!i) continue
      const q = start + i * sides + j, r = start + i * sides + ((j + 1) % sides)
      piece.i.push(q - sides, r - sides, r, q - sides, r, q)
    }
  })
}

function beastEye(part, x, y, z, size, iris, tilt, cat = false) {
  const s = x < 0 ? -1 : 1
  const rot = [-.1, tilt * s, 0]
  const p = (dx, dy, dz) => v(dx, dy, dz).multiplyScalar(size).applyEuler(new T.Euler(...rot)).add(v(x, y, z)).toArray()
  part.egg(0x23152c, ...p(0, 0, 0), size, size * 1.17, size * .53, rot, 10, 6)
  part.egg(iris, ...p(-.05 * s, -.05, .32), size * .83, size * .97, size * .39, rot, 10, 6)
  part.egg(ink, ...p(-.13 * s, .07, .53), size * (cat ? .29 : .6), size * .84, size * .27, rot, 10, 5)
  part.egg(bright, ...p(-.29, .44, .76), size * .22, size * .26, size * .15, rot, 7, 4)
  part.egg(white, ...p(.27, -.47, .73), size * .105, size * .12, size * .096, rot, 6, 4)
}

// Creature silhouettes and markings are inherited. The sculpt is baked into
// the same articulated part as its attachment, including the floating hoods,
// the jelly's flexible stem and each independently turning head.
function crest(part, genes, y, z, r) {
  if (!genes?.crest) return
  const k = genes.individual, spread = .82 + .32 * k
  const tip = 0x7deee4, base = 0x603c47, middle = 0xb86f50, horn = 0xe6c797
  const at = (dx, dy, dz) => [dx * r * spread, y + r * dy, z + r * dz]
  const spine = (colour, a, b, from, to = .005) => part.rod(colour, at(...a), at(...b), from * r, to * r, 6)
  const crystal = (x, height, lean, depth, thickness) => {
    const root = [x, -.09, depth]
    const mid = [x + lean * .69, height * .69, depth - .094]
    const point = [x + lean, height, depth - .156]
    spine(0x328fa1, root, mid, thickness * .76, thickness)
    spine(tip, mid, point, thickness)
  }
  if (genes.crest === 'antlers') {
    for (const s of sides) {
      const h = 1.22 + k * .46
      const joint = [s * .758, h * .515, -.196]
      const bend = [s * .896, h * .774, -.414]
      const knee = [s * .583, h * .302, -.073]
      spine(base, [s * .328, -.18, 0], knee, .15, .114)
      spine(horn, knee, joint, .116, .081)
      spine(horn, joint, bend, .083, .064)
      spine(white, bend, [s * .7, h, -.529], .066)
      spine(horn, knee, [s * .312, .724, .137], .087)
      spine(horn, joint, [s * 1.173, h * .814, -.226], .07)
      if (k > .47) spine(white, bend, [s * 1.219, h * .977, -.41], .048)
      part.egg(horn, ...at(...joint), r * .088, r * .084, r * .093, null, 5, 3)
    }
  } else if (genes.crest === 'crystals') {
    crystal(0, 1.2 + .28 * k, -.092, -.08, .222)
    for (const s of sides) {
      crystal(.239 * s, .783 + .13 * k, .344 * s, .106, .168)
      crystal(.441 * s, .409 + .098 * k, .425 * s, -.1, .141)
      crystal(.11 * s, .463, .126 * s, .221, .118)
    }
  } else if (genes.crest === 'quills') {
    const n = 3 + Math.round(3 * k)
    for (let j = -n; j <= n; j++) {
      const a = j / n
      const h = 1.287 - .726 * Math.abs(a) + .109 * Math.cos(j * 3)
      const start = [a * .59, -.133, -.123 * Math.abs(a)]
      const mid = [a * 1.054, h * .68, -.386]
      spine(j % 2 ? base : middle, start, mid, .113, .053)
      spine(j % 2 ? horn : tip, mid, [a * 1.29, h, -.61 + a * .12], .058)
    }
  } else if (genes.crest === 'crown') {
    part.drum(0xc78f4a, 0, y + .182 * r, z, .62 * r, .552 * r, .334 * r, .843, null, 12)
    for (let j = 0; j < 8; j++) {
      const a = j * TAU / 8, dx = Math.sin(a), dz = Math.cos(a)
      const x = .474 * dx, d = .419 * dz, h = (j % 2 ? .65 : .941) + k * .231
      spine(gold, [x, .137, d], [x * 1.38, h, d * 1.28], .189, .008)
      part.gem(tip, ...at(x * 1.25, h * .713, d * 1.32), .099 * r, .177 * r, .108 * r)
    }
  } else if (genes.crest === 'frill') {
    const anchor = at(0, -.388, -.231)
    let previous
    for (let i = -5; i <= 5; i++) {
      const a = i * .302
      const x = Math.sin(a), h = Math.cos(a)
      const point = at(1.414 * x, (1.2 + k * .164) * h - .121, -.45 + .29 * x * x)
      const root = at(.336 * x, -.31, -.13)
      part.rod(horn, root, point, .064 * r, .011 * r)
      if (previous) {
        const mid = v(...previous).lerp(v(...point), .5).lerp(v(...anchor), .163).toArray()
        for (const [a, b] of [[point, mid], [mid, previous]]) {
          part.face(i % 2 ? 0x428d92 : middle, anchor, a, b)
          part.face(base, anchor, b, a)
        }
      }
      previous = point
    }
  } else if (genes.crest === 'fins') {
    for (const s of sides) for (let j = 0; j < 3; j++) {
      const x = s * (.534 + .046 * j), height = 1.066 - .345 * j
      const root = [x * .41, -.16 - .072 * j, .147 - .12 * j]
      const end = [s * (1.02 + .264 * j), height, -.337 + .119 * j]
      const rib = [s * (.966 + .175 * j), .086 - .207 * j, -.113 + .127 * j]
      spine(j === 0 ? horn : base, root, end, .073)
      const a = at(...root), b = at(...rib), c = at(...end)
      part.face(j === 1 ? middle : 0x399891, a, b, c)
      part.face(0x469997, a, c, b)
      part.rod(base, a, b, r * .107, r * .041, 6)
      part.rod(middle, b, c, r * .044, r * .004, 5)
    }
  }
}

// Shader instances are shared by all coats. The four normalized bytes on a
// vertex encode the dye mask, pattern, individual stripe offset and radiance.
const pelts = new Map()
function patternedMaterial(source) {
  if (pelts.has(source)) return pelts.get(source)
  const material = source.clone()
  material.customProgramCacheKey = () => 'inherited-coat-v1:' + source.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    source.onBeforeCompile(shader, renderer)
    shader.uniforms.coatNoise = { value: grainMap }
    shader.vertexShader = 'attribute vec4 coat; varying vec4 inherited; varying vec3 coatPos;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        inherited = coat;
        coatPos = position;
      `)
    shader.fragmentShader = 'uniform sampler2D coatNoise; varying vec4 inherited; varying vec3 coatPos;\n' +
      shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        vec2 hideUV = vec2(coatPos.x + coatPos.z * .51, coatPos.y - .46 * coatPos.z);
        float phase = inherited.z * 6.2832;
        vec4 wool = texture2D(coatNoise, hideUV * .427 + vec2(inherited.z, inherited.z * .414));
        float mark;
        if (inherited.y < .167) {
          mark = smoothstep(.49, .681, dot(wool.rg, vec2(.833,.167)));
        } else if (inherited.y < .5) {
          mark = smoothstep(.44,.76,cos(hideUV.y * 15.2 + phase + 1.24 * sin(hideUV.x * 6.4 + phase) + wool.r * 1.81));
        } else if (inherited.y < .834) {
          mark = smoothstep(.727,.874,wool.g);
        } else {
          float vein = abs(sin(hideUV.x * 8.15 + hideUV.y * 4.4 + wool.r * 8.4 + wool.g * 1.82 + phase));
          mark = 1. - smoothstep(.105,.392,vein);
        }
        float cover = mark * inherited.x;
        diffuseColor.rgb = diffuseColor.rgb * (1. - .103 * inherited.x + .548 * cover) + vec3(.064,.052,.031) * cover;
        totalEmissiveRadiance += diffuseColor.rgb * inherited.w * (.049 + .371 * cover);
      `)
  }
  pelts.set(source, material)
  return material
}
function inheritedPaint(root, genes) {
  const pattern = Math.max(0, ['mottled', 'banded', 'speckled', 'marbled'].indexOf(genes.pattern))
  const pigment = new T.Color(), original = new T.Color(), hsl = { h: 0, s: 0, l: 0 }
  const hue = genes.hue + .055 * (genes.individual - .5)
  root.traverse(mesh => {
    if (!mesh.isMesh) return
    const g = mesh.geometry, colour = g.attributes.color
    const luminous = mesh.material === shine
    const inherited = new Uint8Array(colour.count * 4)
    for (let i = 0; i < colour.count; i++) {
      original.fromBufferAttribute(colour, i)
      original.getHSL(hsl, T.SRGBColorSpace)
      const l = hsl.l
      const gem = hsl.h > .433 && hsl.h < .537 && l > .565 && hsl.s > .35
      const mask = luminous || gem ? 1 : T.MathUtils.smoothstep(l, .088, .22) * (1 - T.MathUtils.smoothstep(l, .598, .882))
      const metal = hsl.h > .068 && hsl.h < .145 && l > .51 && hsl.s > .43
      const hueShift = luminous || gem ? .138 : (hsl.h - .5) * .094
      const lightness = luminous || gem ? .56 + genes.glow * .185 : l * (.925 + .134 * genes.individual)
      pigment.setHSL(hue + hueShift, (.217 + .518 * genes.saturation) * (gem ? 1 : .82 + hsl.s * .204),
        Math.min(.899, lightness), T.SRGBColorSpace)
      original.lerp(pigment, mask * (metal ? .225 : .811))
      if (luminous || gem) original.multiplyScalar(.953 + genes.glow * .961)
      colour.setXYZ(i, original.r, original.g, original.b)
      inherited[4 * i] = Math.round(255 * mask * (metal ? .24 : 1))
      inherited[4 * i + 1] = pattern * 85
      inherited[4 * i + 2] = Math.round(genes.individual * 255)
      inherited[4 * i + 3] = Math.round(genes.glow * 255 * mask)
    }
    if (!luminous) {
      g.setAttribute('coat', new T.Uint8BufferAttribute(inherited, 4, true))
      mesh.material = patternedMaterial(mesh.material)
    }
  })
}

function dragon(root, rng, anim, genes) {
  const p = new Piece(), h = new Piece(), tail = new Piece()
  const [main, dark, wing, belly] = rng() < .6
    ? [0x97352a, 0x552837, 0xcf783d, 0xd6aa6e]
    : [0x22615e, 0x1f344d, 0x4b9b82, 0xd6a174]
  const accent = 0xe79a36
  p.egg(main, 0, .99, -.083, .563, .597, .977, [-.23, 0, 0], 16, 10)
  p.egg(belly, 0, .912, .34, .44, .512, .592, [-.25, 0, 0], 14, 8)
  curl(p, main, [[0, 1.09, .239, .502], [0, 1.385, .38, .401], [0, 1.628, .479, .31], [0, 1.899, .613, .261], [0, 2.047, .847, .251]], 14)
  for (let i = 0; i < 8; i++) {
    const h = i / 7
    p.egg(i % 2 ? belly : dye(belly, .92), 0, .759 + h * 1.186, .827 + .04 * Math.cos(i * .68) + .047 * h, .355 - .163 * h, .113, .093, [-.17, 0, 0], 10, 5)
  }
  for (let i = 0; i < 7; i++) {
    const y = 1.977 - i * .087, z = .422 - i * .19
    p.rod(dark, [0, y - .087, z], [0, y + .22 - .021 * i, z - .178], .117 - .007 * i, .003, 6)
  }
  h.egg(main, 0, 2.06, .57, .634, .542, .735, null, 16, 10)
  h.egg(belly, 0, 1.84, 1.19, .437, .179, .578, [-.1, 0, 0], 13, 7)
  h.egg(0x4f1c20, 0, 1.93, 1.238, .454, .105, .548, [-.11, 0, 0], 12, 6)
  h.egg(main, 0, 2.038, 1.214, .46, .221, .602, null, 14, 8)
  h.gem(gold, 0, 2.53, .96, .14, .21, .085, [-.54, 0, 0])
  h.gem(0xffebaa, 0, 2.54, 1, .081, .13, .062, [-.54, 0, 0])
  for (const s of sides) {
    // A wing fan is subdivided at the scallops and painted on both sides.
    const w = new Piece()
    const a = [.42 * s, 1.55, -.19], wrist = [1.09 * s, 2.39, -.41]
    const tips = [[2.28 * s, 2.51, -.72], [2.2 * s, 1.78, -.86], [1.78 * s, 1.21, -.98], [1.12 * s, .95, -.91], [.51 * s, 1.05, -.56]]
    const elbows = [[1.69 * s, 2.69, -.51], [1.82 * s, 2.22, -.68], [1.55 * s, 1.78, -.89], [1.07 * s, 1.54, -.93], a]
    w.rod(main, a, wrist, .13, .082, 8)
    w.egg(main, ...wrist, .113, .115, .13, null, 8, 5)
    w.rod(belly, wrist, [1.13 * s, 2.67, -.46], .093, .002, 7)
    for (let j = 0; j < tips.length; j++) {
      const tip = tips[j], elbow = elbows[j]
      w.rod(main, wrist, elbow, j === 0 ? .09 : .054, .043, 7)
      w.rod(main, elbow, tip, .051, .008, 7)
      const edge = tips[j + 1]
      if (!edge) continue
      const middle = v(...tip).lerp(v(...edge), .5).lerp(v(...wrist), .18).toArray()
      const shade = dye(wing, 1.03 - .1 * j)
      w.face(shade, wrist, elbow, elbows[j + 1])
      w.face(shade, elbow, tip, middle)
      w.face(shade, elbows[j + 1], middle, edge)
      w.face(shade, elbow, middle, elbows[j + 1])
    }
    const wingMesh = w.finish('Scalloped wing', cloth, a)
    root.add(wingMesh)
    anim.push(t => {
      wingMesh.rotation.z = s * (.15 + .33 * Math.sin(t * 3.94))
      wingMesh.rotation.y = s * .12 * Math.sin(t * 3.94 + 1.4)
    })
    h.egg(main, s * .57, 2.26, .45, .25, .11, .26, [0, s * .2, s * .32])
    if (!genes) curl(h, white, [[s * .4, 2.39, .38, .185], [s * .55, 2.72, .2, .13], [s * .56, 2.87, .01, .08], [s * .47, 2.98, -.17, .003]])
    if (!genes) h.rod(gold, [s * .48, 2.54, .3], [s * .51, 2.62, .267], .166, .159, 9)
    h.rod(dark, [s * .52, 2.22, .36], [s * .98, 2.51, .13], .155, .007)
    beastEye(h, s * .411, 2.246, 1.054, .109, 0xffb837, .48, true)
    h.egg(dark, s * .415, 2.384, 1.024, .221, .065, .091, [-.23, .62 * s, .27 * s], 9, 5)
    h.egg(dark, s * .181, 2.142, 1.682, .073, .05, .05, [-.34, .22 * s, .1], 8, 4)
    for (let j = 0; j < 4; j++) {
      const x = s * (.414 - .047 * j), z = 1.328 + j * .107
      h.rod(white, [x, 1.96, z], [x * .98, j === 1 ? 1.777 : 1.856, z + .024], .044 - j * .004, .002, 6)
    }
    for (let j = 0; j < 3; j++) {
      const y = 2.34 - .168 * j
      h.rod(dark, [s * .486, y, .567], [s * (.984 - .023 * j), y + .169 - .042 * j, .176], .136, .002, 7)
    }
    p.egg(main, .473 * s, .639, -.396, .316, .435, .465, [-.21, 0, -.27 * s], 11, 7)
    curl(p, main, [[s * .534, .67, -.331, .229], [s * .662, .407, -.437, .191], [s * .668, .19, -.12, .167]], 9)
    p.egg(main, .66 * s, .153, -.11, .259, .165, .323, null, 10, 6)
    curl(p, main, [[s * .334, 1.238, .427, .245], [s * .49, 1.036, .517, .193], [s * .572, .791, .472, .142], [s * .538, .482, .78, .109], [s * .496, .248, .877, .117]], 9)
    p.egg(main, .496 * s, .155, .92, .183, .139, .219, null, 10, 6)
    for (let i = -1; i <= 1; i++) {
      p.rod(white, [.665 * s + i * .129, .156, .047], [.665 * s + i * .151, .038, .358 - Math.abs(i) * .064], .067, .002)
      p.rod(white, [.498 * s + i * .089, .151, 1.017], [.499 * s + i * .102, .048, 1.231 - Math.abs(i) * .046], .054, .002)
    }
    for (let j = 0; j < 5; j++) {
      const u = j / 4
      p.egg(dye(main, 1.25), s * (.414 + .043 * Math.sin(j * .62)), 1.272 - .1 * u, -.45 + .186 * j, .111, .051, .125, [.11, 0, -.72 * s], 7, 4)
    }
    for (let i = 0; i < 3; i++) {
      h.egg(accent, s * (.54 + .05 * i), 2.02 + .02 * i, .985 - .092 * i, .039, .029, .036, null, 5, 3)
    }
  }
  curl(tail, main, [[0, .86, -.36, .48], [.24, .63, -.87, .35], [.85, .56, -1.15, .23], [1.23, .68, -1.24, .17], [1.41, 1, -1.32, .11], [1.38, 1.22, -1.38, .065]], 10)
  tail.gem(wing, 1.39, 1.28, -1.36, .22, .35, .17, [0, 0, .18])
  for (let j = 0; j < 4; j++) {
    p.rod(dark, [0, 1.71 - .17 * j, -.15 - .16 * j], [0, 2.06 - .2 * j, -.42 - .2 * j], .165, .002)
  }
  for (let j = 0; j < 4; j++) {
    const u = j / 4
    tail.rod(dark, [.335 + u, .779 - .122 * Math.sin(u * PI), -.895 - .388 * u], [.371 + u, 1.058 - .139 * Math.sin(u * PI), -1.048 - .388 * u], .079, .003, 6)
  }
  const swish = tail.finish('Flame tail', paint, [0, .88, -.36])
  crest(h, genes, 2.466, .487, .673)
  const face = h.finish('Dragon', paint, [0, 1.78, .55])
  face.scale.set(.696, .712, .865)
  face.position.set(0, 1.851, .878)
  root.add(p.finish('Scales'), face, swish)
  anim.push(t => {
    swish.rotation.y = Math.sin(t * 2.5) * .25
    face.rotation.y = Math.sin(t * 1.36) * .21
    face.rotation.x = -.17 + .064 * Math.sin(t * 2.3)
    root.position.y = .023 + .016 * Math.sin(t * 3.94 - 1.3)
  })
}

function slime(root, rng, anim, genes) {
  const c = new Piece(), sprout = new Piece()
  const [jelly, sheen, spot] = rng() < .5 ? [0x219c78, 0x80cab0, 0x193c35] : [0x356a7b, 0x78c9c6, 0x222d49]
  const dome = form('jelly', () => new T.LatheGeometry([
    [0, 0], [.73, .026], [.94, .18], [1.038, .387], [1.065, .552], [1.026, .731], [.965, .935], [.89, 1.142],
    [.798, 1.325], [.685, 1.481], [.544, 1.611], [.39, 1.707], [.19, 1.767], [0, 1.79],
  ].map(([x, y]) => new T.Vector2(x, y)), 32))
  c.put(dome, jelly, 0, 0, 0, .985, 1, .839)
  for (let i = 0; i < 7; i++) {
    const a = i * TAU / 7
    c.egg(jelly, Math.cos(a) * .73, .25, Math.sin(a) * .59, .365, .248, .367, null, 11, 6)
  }
  for (const s of sides) {
    beastEye(c, s * .294, .974, .783, .063, spot, .35)

    for (let j = 0; j < 3; j++) {
      const x = .73 + j * .075
      c.egg(sheen, s * x, .65 + .135 * j, .62 - .15 * j, .064 - .012 * j, .054 - .01 * j, .052, null, 7, 4)
    }
    if (!genes) sprout.egg(s === 1 ? 0x7ec832 : 0x52aa4c, .26 * s + .07, 1.99 + .056 * s, -.043, .32, .094, .17, [0, 0, .48 * s], 10, 6)
  }
  c.egg(spot, 0, .761, .843, .084, .019, .026, [.24, 0, 0], 9, 5)
  for (let j = 0; j < 37; j++) {
    const a = rng() * TAU, y = rng() * 1.29 + .25
    const r = .018 + rng() * .052
    const radius = 1.02 * Math.sqrt(Math.max(.1, 1 - Math.pow((y - .589) / 1.19, 2)))
    const x = Math.cos(a) * radius, z = Math.sin(a) * radius * .848
    if (z > .56 && Math.abs(x) < .409 && y > .63 && y < 1.11) continue
    c.egg(sheen, x, y, z, r, r * 1.14, r, null, 6, 4)
  }
  c.egg(0xbefff4, -.33, 1.54, .448, .195, .081, .044, [-.79, -.37, .32], 10, 6)
  c.egg(bright, -.57, 1.373, .453, .055, .06, .03)
  crest(sprout, genes, 1.653, -.026, .639)
  if (!genes) sprout.rod(0x356d3e, [.035, 1.55, 0], [.07, 1.97, -.05], .055, .037)
  const leaf = sprout.finish('Lucky sprout', paint, [.04, 1.72, 0])
  root.add(c.finish('Dewdrop', resin), leaf)
  for (let i = 0; i < 6; i++) {
    const bead = new Piece(), r = rng() * .085 + .035
    bead.egg(i % 2 ? jelly : sheen, 0, 0, 0, r, r, r, null, 9, 5)
    bead.egg(white, -r * .33, r * .51, r * .74, r * .22)
    const o = bead.finish('Dew pearl')
    root.add(o)
    anim.push(t => {
      const a = TAU / 6 * i + t * .64
      o.position.set(1.2 * Math.cos(a), .86 + .54 * Math.sin(a * 2.6 + i * 4), .48 * Math.sin(a))
    })
  }
  anim.push((t, walking) => {
    const wave = Math.sin(t * (walking ? 7.6 : 3.6))
    root.scale.set(1 - wave * .065, 1 + wave * .113, 1 - wave * .065)
    root.position.y = walking ? Math.max(0, wave) * .25 : 0
    leaf.rotation.z = (genes ? .088 : .23) * Math.sin(t * 4 + 1.1)
  })
}

function spider(root, rng, anim, genes) {
  const p = new Piece()
  const shell = rng() < .5 ? 0x48334a : 0x364253, body = 0x241f28, spot = 0xcd5d2d
  p.egg(shell, 0, .91, -.36, .755, .74, .89, [.18, 0, 0], 18, 11)
  p.egg(body, 0, .77, .51, .671, .559, .55, null, 16, 10)
  p.gem(gold, 0, 1.634, -.31, .231, .065, .31)
  p.gem(spot, 0, 1.656, -.31, .142, .059, .235)
  p.gem(spot, 0, 1.201, .86, .073, .126, .048, [-.65, 0, 0])
  for (const s of sides) {
    beastEye(p, s * .184, .86, 1.033, .122, 0xff9742, .24)
    beastEye(p, s * .467, .936, .896, .078, 0xffac41, .78)
    beastEye(p, s * .305, 1.116, .887, .057, 0xffb749, .47)
    beastEye(p, s * .481, .765, .899, .055, 0xffb749, .58)
    for (let j = 0; j < 17; j++) {
      const u = j / 16
      const x = (.421 + .18 * Math.sin(u * PI)) * s
      const y = .735 + .406 * Math.sin(u * PI)
      const z = -.843 + 1.649 * u
      p.rod(shell, [x, y, z], [x * 1.243, y + .089 * Math.cos(j * .61), z - .052], .036, .001, 4)
    }
    p.egg(shell, s * .174, .5, .968, .17, .166, .17, null, 11, 6)
    curl(p, white, [[s * .18, .51, 1.023, .078], [s * .22, .36, 1.155, .05], [s * .158, .263, 1.22, .005]])
    for (let i = 0; i < 4; i++) {
      const leg = new Piece(), z = -.67 + i * .421
      const origin = [s * .43, .77, z], knee = [s * (1.14 + .19 * Math.sin(i * PI / 3)), 1.24 - i * .08, z + (i - 1.5) * .25]
      const foot = [s * (1.5 - .13 * Math.abs(i - 1.5)), .017, z + (i - 1.34) * .394]
      leg.rod(shell, origin, knee, .089, .088, 8)
      leg.egg(spot, ...knee, .1, .106, .1, null, 8, 5)
      leg.rod(body, knee, foot, .094, .013, 8)
      const band1 = v(...knee).lerp(v(...foot), .155)
      const band2 = v(...knee).lerp(v(...foot), .247)
      leg.rod(spot, band1.toArray(), band2.toArray(), .091, .084, 8)
      const l = leg.finish('Dancer', paint, origin)
      root.add(l)
      anim.push((t, walking) => {
        const wave = Math.sin(t * (walking ? 9 : 3.2) + i * 2.3 + s * 1.5)
        l.rotation.z = s * (1 + wave) * (walking ? .128 : .034)
        l.rotation.y = Math.cos(t * 7 + i * 2.3 + s * 1.5) * (walking ? .16 : .04)
      })
      p.egg(i % 2 ? spot : gold, s * (.36 + .07 * (i % 2)), 1.48 - .07 * Math.abs(i - 1.5), -.886 + .28 * i, .087, .046, .106, [0, 0, -.59 * s], 8, 5)
    }
  }
  crest(p, genes, 1.495, -.347, .727)
  const core = p.finish('Embersilk', paint, [0, .864, .12])
  root.add(core)
  anim.push(t => { core.position.y = .86 + Math.sin(t * 4.8) * .037; core.rotation.x = -.083 + Math.cos(t * 2.7) * .046 })
}

function golem(root, rng, anim, genes) {
  const body = new Piece(), sigils = new Piece()
  const moss = 0x6c9b42, light = 0x91a58b, stone = rng() < .5 ? 0x677987 : 0x867874
  const dark = 0x344553, rune = 0x4ff9eb
  function rock(p, c, x, y, z, a, b, d, rot = [0, 0, 0]) {
    p.put(form('boulder', () => new T.DodecahedronGeometry(1, 0)), c, x, y, z, a, b, d, rot)
  }
  rock(body, stone, 0, 1.33, 0, .91, .78, .62)
  rock(body, light, 0, 1.58, .17, .85, .48, .6, [0, .11, 0])
  rock(body, dark, 0, 2.018, .134, .578, .482, .494)
  rock(body, stone, 0, 2.304, .073, .676, .382, .566)
  rock(body, moss, -.12, 2.51, .05, .59, .24, .46)
  rock(body, dark, 0, 1.506, .655, .36, .423, .128)
  sigils.gem(rune, 0, 1.51, .72, .215, .295, .108)
  sigils.gem(bright, 0, 1.512, .764, .109, .19, .08)
  for (const s of sides) {
    rock(body, light, s * .408, 2.019, .386, .204, .276, .231, [0, .1, .21 * s])
    sigils.egg(rune, s * .19, 2.058, .588, .098, .04, .054, [0, 0, .19 * s], 9, 5)
    sigils.rod(rune, [s * .275, 1.52, .694], [s * .46, 1.67, .583], .026)
    sigils.rod(rune, [s * .46, 1.67, .583], [s * .55, 1.67, .529], .026)
    const arm = new Piece(), leg = new Piece()
    rock(arm, stone, s * .886, 1.686, 0, .549, .547, .568, [0, .14, s * .2])
    rock(arm, moss, s * .951, 1.99, -.06, .455, .303, .456)
    rock(arm, dark, s * 1.109, 1.227, .027, .321, .443, .386)
    rock(arm, light, s * 1.185, .96, .218, .47, .477, .504, [0, .19, .19 * s])
    rock(arm, stone, s * 1.207, .71, .245, .443, .377, .412)
    for (let j = 0; j < 3; j++) {
      rock(arm, stone, s * (1.007 + j * .183), .628, .519, .125, .234, .15)
      const a = j * .9
      arm.egg(j % 2 ? 0x99cf45 : moss, s * (1.105 + .092 * Math.sin(a)), 2.17, -.1 + j * .104, .073, .185, .077, [.18, 0, s * (j - 1) * .77])
    }
    const forearm = arm.finish('Mossy arm', paint, [s * .83, 1.74, 0])
    rock(leg, dark, s * .413, .652, .003, .329, .516, .383)
    rock(leg, light, s * .444, .354, .069, .419, .353, .498)
    rock(leg, stone, s * .441, .196, .19, .456, .23, .575)
    const boot = leg.finish('Foundation', paint, [s * .407, .85, 0])
    root.add(forearm, boot)
    anim.push((t, walking) => {
      forearm.rotation.x = s * Math.sin(t * (walking ? 5.3 : 1.9)) * (walking ? .34 : .092)
      boot.rotation.x = walking ? -.39 * s * Math.sin(t * 5.3) : 0
      forearm.rotation.z = s * .033 * Math.sin(t * 2.2)
    })
  }
  crest(body, genes, 2.523, .107, .682)
  if (!genes) for (let i = 0; i < 3; i++) {
    body.egg(0x8fc34b, -.241 + i * .117, 2.754, .087, .075, .186, .066, [0, 0, (1 - i) * .674])
  }
  root.scale.set(.903, 1.087, .962)
  const floating = new T.Group()
  floating.add(body.finish('Ancient granite'), sigils.finish('Heartstone', shine))
  root.add(floating)
  anim.push(t => { floating.position.y = Math.cos(t * 2.2) * .048; floating.rotation.y = .08 * Math.sin(t * 1.51) })
}

function wraith(root, rng, anim, genes) {
  const veil = new Piece(), mask = new Piece(), glow = new Piece()
  const shadow = 0x151629, fabric = rng() < .5 ? 0x392d49 : 0x273d4e, lining = 0x5a4a72, eye = 0x68fff7
  veil.egg(fabric, 0, 1.537, -.04, .731, .784, .635, null, 16, 10)
  veil.egg(shadow, 0, 1.568, .225, .61, .626, .546, null, 16, 10)
  veil.drum(fabric, 0, .918, 0, .434, .759, .88, .72, null, 13)
  if (!genes) curl(veil, fabric, [[0, 1.86, -.03, .54], [-.125, 2.198, -.124, .39], [-.27, 2.427, -.25, .25], [-.535, 2.584, -.367, .133], [-.715, 2.531, -.425, .005]], 12)
  for (let i = 0; i < 13; i++) {
    const angle = i * TAU / 13
    const x = .645 * Math.cos(angle), z = .43 * Math.sin(angle)
    const length = .06 + rng() * .29
    curl(veil, i % 2 ? lining : fabric, [[x * .9, .787, z * .92, .193], [x, .514, z, .19], [x * 1.1, .266 + length * .7, z - .06, .142], [x * 1.2, length, z - .223, .006]], 7)
  }
  for (const s of sides) {
    mask.egg(lining, s * .49, 1.505, .419, .159, .522, .205, [0, 0, -.127 * s], 11, 6)
    mask.egg(fabric, s * .268, 2.015, .432, .398, .205, .22, [-.171, .239 * s, -.389 * s], 10, 6)
    mask.rod(gold, [s * .16, 2.025, .639], [s * .476, 2.221, .444], .039, .025)
    mask.rod(gold, [s * .476, 2.221, .444], [s * .555, 2.453, .388], .036, .005)
    glow.egg(eye, s * .205, 1.617, .736, .125, .053, .059, [-.068, s * .314, s * .321], 11, 6)
    glow.egg(bright, s * .202, 1.618, .778, .06, .036, .046, null, 8, 5)
    mask.egg(lining, s * .381, 1.113, .349, .463, .152, .218, [.1, .01, s * .423], 10, 6)
    const hand = new Piece()
    hand.drum(fabric, s * .811, .983, .315, .159, .334, .556, 1, [-.813, .136, s * .564], 9)
    hand.egg(shadow, s * .899, .791, .508, .311, .159, .288, [-.813, .136, s * .564], 10, 6)
    for (let j = 0; j < 3; j++) {
      const x = s * (.785 + .111 * j)
      curl(hand, 0x8bd6da, [[x, .855, .605, .057], [x + s * .042, .685 + j * .044, .724, .057], [x + s * .096, .733 + j * .033, .819, .005]], 6)
    }
    const sleeve = hand.finish('Phantom fingers', paint, [s * .67, 1.211, .12])
    root.add(sleeve)
    anim.push(t => { sleeve.rotation.x = .236 * Math.sin(t * 2.16 + s); sleeve.rotation.z = s * .176 * Math.cos(t * 2.12 + s) })
  }
  mask.gem(gold, 0, 2.098, .65, .168, .315, .087)
  glow.gem(eye, 0, 2.096, .69, .094, .219, .064)
  mask.gem(gold, 0, 1.052, .611, .16, .211, .073)
  glow.gem(eye, 0, 1.053, .651, .108, .147, .05)
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const x = s * (.052 + .079 * j)
      mask.rod(0x29263e, [x, 1.382, .721 - j * .02], [x * 1.53, 1.237, .657 - j * .021], .031, .012)
    }
    mask.rod(0xb99b68, [s * .13, 1.036, .646], [s * .513, 1.21, .522], .021)
    mask.rod(0xaa8557, [s * .493, 1.21, .524], [s * .63, 1.326, .38], .021)
  }
  root.scale.set(.812, 1.197, .86)
  crest(mask, genes, 2.163, .019, .743)
  root.add(veil.finish('Silk veil'), mask.finish('Circlet'), glow.finish('Phantom light', shine))
  for (let i = 0; i < 6; i++) {
    const star = new Piece()
    star.gem(i % 2 ? eye : 0xd890ff, 0, 0, 0, .046, .104, .046)
    const ray = star.finish('Wisp', shine)
    root.add(ray)
    anim.push(t => {
      const a = i * TAU / 6 + t * .81
      ray.position.set(1.119 * Math.sin(a), 1.145 + .791 * Math.cos(i * 2.16 + t * 1.514), .51 * Math.cos(a))
      ray.rotation.y = t * 2.57
    })
  }
  anim.push(t => { root.position.y = .184 + .14 * Math.sin(t * 2.32); root.rotation.z = .062 * Math.cos(t * 1.76) })
}

function wolf(root, rng, anim, genes) {
  const b = new Piece(), h = new Piece(), plume = new Piece()
  const main = rng() < .5 ? 0x566273 : 0x756a61, pale = 0xe6d7bd, dark = 0x363744, mane = 0x9ba7a1, gem = 0x65babc
  b.egg(main, 0, 1.126, -.042, .468, .493, .995, [-.077, 0, 0], 16, 10)
  b.egg(pale, 0, 1.13, .463, .424, .59, .451, [-.24, 0, 0], 13, 8)
  h.egg(main, 0, 1.493, .684, .593, .601, .653, null, 16, 10)
  h.egg(pale, 0, 1.345, 1.265, .371, .241, .542, null, 13, 8)
  h.egg(ink, 0, 1.457, 1.742, .179, .112, .129, null, 11, 6)
  h.egg(0x897791, -.062, 1.513, 1.848, .045, .024, .022)
  h.gem(gold, 0, 1.906, 1.151, .116, .181, .072, [-.497, 0, 0])
  h.gem(gem, 0, 1.908, 1.173, .079, .127, .076, [-.497, 0, 0])
  for (const s of sides) {
    h.rod(main, [s * .375, 1.769, .631], [s * .588, 2.46, .402], .288, .013, 8)
    h.rod(0xe6b09d, [s * .405, 1.868, .754], [s * .567, 2.378, .506], .17, .008, 7)
    h.egg(pale, s * .357, 1.385, 1.039, .277, .181, .234, [0, .49 * s, .189 * s], 10, 6)
    beastEye(h, s * .318, 1.634, 1.206, .082, gem, .4)
    h.egg(dark, s * .332, 1.725, 1.178, .172, .068, .067, [-.27, .45 * s, .328 * s], 9, 5)
    h.rod(0x79342f, [0, 1.304, 1.791], [s * .257, 1.284, 1.657], .021, .017)
    h.rod(white, [s * .277, 1.283, 1.56], [s * .259, 1.139, 1.604], .047, .004)
    for (let j = 0; j < 4; j++) {
      const y = 1.596 - .161 * j
      curl(h, [mane, pale, mane, pale][j], [[s * .379, y, .786, .18], [s * .619, y - .052, .73, .17], [s * (.85 - .037 * j), y + .089 - .062 * j, .546, .009]], 7)
    }
    b.egg(mane, s * .278, 1.329, .481, .236, .418, .386, [.13, 0, .521 * s], 10, 6)
    for (const j of sides) {
      const leg = new Piece()
      const x = s * .314, z = .618 * j
      leg.egg(main, x, .927, z, .191, .431, .231, [.116 * j, 0, 0], 10, 6)
      leg.rod(main, [x, .863, z], [x, .458, z - .05], .151, .106, 8)
      leg.rod(pale, [x, .511, z - .057], [x, .175, z + .087], .116, .086, 8)
      leg.egg(pale, x, .104, z + .139, .146, .108, .208, null, 9, 5)
      leg.drum(gold, x, .333, z + .018, .126, .122, .059, 1, [-.189, 0, 0], 9)
      const paw = leg.finish('Paw', paint, [x, .965, z])
      root.add(paw)
      anim.push((t, walking) => { paw.rotation.x = walking ? Math.sin(t * 8.91) * .504 * s * j : 0 })
    }
  }
  curl(plume, main, [[0, .813, -.601, .241], [.184, 1.06, -1.011, .299], [.358, 1.329, -1.315, .317], [.51, 1.676, -1.424, .242]], 12)
  curl(plume, pale, [[.452, 1.519, -1.371, .31], [.536, 1.822, -1.425, .218], [.469, 2.051, -1.458, .133], [.261, 2.209, -1.506, .005]], 12)
  crest(h, genes, 1.989, .761, .62)
  const face = h.finish('Moon wolf', paint, [0, 1.262, .616])
  const tail = plume.finish('Brush', paint, [0, .813, -.601])
  face.scale.set(.779, .805, .917)
  face.position.set(0, 1.486, .785)
  tail.position.y = 1.023
  b.egg(main, 0, 1.444, .541, .389, .497, .465, [-.37, 0, 0], 12, 8)
  for (let i = 0; i < 5; i++) {
    const fill = i % 2 ? main : dye(main, 1.16)
    b.rod(fill, [0, 1.46 + i * .071, .075 + .119 * i], [0, 1.691 + i * .086, -.23 + .121 * i], .147 - .012 * i, .003, 7)
  }
  root.add(b.finish('Winter coat'), face, tail)
  anim.push(t => {
    tail.rotation.z = .36 * Math.sin(t * 3.26)
    face.rotation.y = .204 * Math.sin(t * 1.83)
    face.rotation.x = -.148 + .075 * Math.cos(t * 2.27)
    face.rotation.z = .109 * Math.sin(t * 1.42)
  })
}

export function makeMonster(species, seed, genome = undefined) {
  const root = new T.Group(), creature = new T.Group(), animations = []
  root.name = species
  const rng = dice(species + ':' + seed)
  const build = { dragon, slime, golem, wraith, spider, wolf }[species] || slime
  const genes = genome && {
    hue: .44, saturation: .63, pattern: 'mottled', crest: 'crystals',
    scale: 1, build: 1, glow: .21, individual: dice(seed + ':appearance')(), ...genome,
  }
  build(creature, rng, animations, genes)
  if (genes) {
    // Keep inherited dimensions outside the animation rig. Pulsing jellies
    // and the controller's arrival and departure scaling can then coexist.
    const frame = new T.Group()
    frame.scale.set(genes.scale * genes.build, genes.scale, genes.scale * Math.sqrt(genes.build))
    frame.add(creature)
    root.add(frame)
    inheritedPaint(creature, genes)
  } else root.add(creature)
  const phase = rng() * TAU
  const pace = genes ? (.918 + genes.individual * .164) / Math.sqrt(genes.scale) : 1
  root.userData.animate = (time, walking = false) => {
    for (const update of animations) update(time * pace + phase, walking)
  }
  root.userData.animate(0)
  return root
}
