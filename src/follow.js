import * as T from 'three'

const tau = Math.PI * 2
const ignoreRay = () => {}

function illustration(size, draw) {
  const el = document.createElement('canvas')
  el.width = el.height = size
  const c = el.getContext('2d')
  c.translate(size / 2, size / 2)
  c.scale(size / 256, size / 256)
  draw(c)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function gildedCircle(ctx) {
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 127)
  halo.addColorStop(0, 'rgba(255,184,68,.025)')
  halo.addColorStop(.58, 'rgba(255,189,68,.095)')
  halo.addColorStop(.732, 'rgba(255,213,88,.32)')
  halo.addColorStop(.79, 'rgba(255,201,67,.53)')
  halo.addColorStop(.97, 'rgba(255,181,50,0)')
  ctx.fillStyle = halo
  ctx.fillRect(-128, -128, 256, 256)
  function stroke(radius, colour, width) {
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, tau)
    ctx.lineWidth = width
    ctx.strokeStyle = colour
    ctx.stroke()
  }
  stroke(98, 'rgba(75,39,8,.69)', 10)
  stroke(98, '#efac3d', 7.8)
  stroke(98, '#fff4bc', 3.8)
  stroke(89, 'rgba(255,237,154,.64)', 1.8)
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2)
    ctx.beginPath()
    ctx.moveTo(-6, 98)
    ctx.lineTo(0, 88)
    ctx.lineTo(6, 98)
    ctx.lineTo(0, 111)
    ctx.closePath()
    ctx.fillStyle = '#fff7c3'
    ctx.fill()
  }
}

function chevron(ctx) {
  const enamel = ctx.createLinearGradient(0, -67, 0, 87)
  enamel.addColorStop(0, '#fffad1')
  enamel.addColorStop(.47, '#ffe29a')
  enamel.addColorStop(1, '#d68b24')
  ctx.beginPath()
  ctx.moveTo(-85, -47)
  ctx.lineTo(0, -16)
  ctx.lineTo(85, -47)
  ctx.lineTo(0, 78)
  ctx.closePath()
  ctx.lineJoin = 'round'
  ctx.shadowColor = 'rgba(27,13,4,.7)'
  ctx.shadowOffsetY = 8
  ctx.shadowBlur = 14
  ctx.lineWidth = 23
  ctx.strokeStyle = '#503114'
  ctx.stroke()
  ctx.shadowColor = 'transparent'
  ctx.fillStyle = enamel
  ctx.fill()
  ctx.lineWidth = 8
  ctx.strokeStyle = '#fff0af'
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(0, -11)
  ctx.lineTo(76, -39)
  ctx.lineTo(0, 68)
  ctx.closePath()
  ctx.fillStyle = '#eca839'
  ctx.fill()
}

// Draw the selected miniature in the ordinary lighting, reserving a narrow
// interval of depth in front of the landscape. The pieces still occlude each
// other correctly and the original world coordinates still determine shading.
function foregroundPaint(source) {
  const material = source.clone()
  material.transparent = true
  material.depthTest = material.depthWrite = true
  material.blending = T.NoBlending
  material.forceSinglePass = true
  material.customProgramCacheKey = () => 'follow-v1-' + source.customProgramCacheKey()
  material.onBeforeCompile = function (shader, renderer) {
    source.onBeforeCompile.call(this, shader, renderer)
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
      #include <project_vertex>
      gl_Position.z = gl_Position.z * .19 - gl_Position.w * .77;
    `)
  }
  return material
}

function isPresent(target, scene) {
  if (!target || !target.parent || target.scale.x <= .01) return false
  const { kind, person } = target.userData
  if (kind !== 'hero' && kind !== 'person' && kind !== 'monster') return false
  if (person?.activity === 'Asleep at home') return false
  for (let o = target; o; o = o.parent) {
    if (!o.visible) return false
    if (o === scene) return true
  }
  return false
}

export function makeFollow(world) {
  const { scene, camera } = world
  const layer = new T.Group()
  layer.name = 'Tracked miniature'
  layer.userData.dynamic = true
  layer.renderOrder = 11000
  layer.visible = false
  const markers = { transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false }
  const ring = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial({
    ...markers, map: illustration(256, gildedCircle), side: T.DoubleSide, forceSinglePass: true
  }))
  ring.rotation.x = -Math.PI / 2
  const pin = new T.Sprite(new T.SpriteMaterial({ ...markers, map: illustration(128, chevron) }))
  ring.renderOrder = 10
  pin.renderOrder = 30
  pin.raycast = ring.raycast = ignoreRay
  layer.add(ring, pin)
  scene.add(layer)

  const paint = new Map(), pieces = []
  const matrix = new T.Matrix4(), up = new T.Vector3(), anchor = new T.Vector3()
  let selected = null, radius = .5
  function change(target) {
    for (const pair of pieces) layer.remove(pair.copy)
    pieces.length = 0
    selected = target
    layer.visible = !!target
    if (!target) return
    const monster = target.userData.kind === 'monster'
    radius = monster ? (target.userData.species === 'dragon' ? 1.9 : 1.32) : .451
    target.traverse(o => {
      if (!o.isMesh || Array.isArray(o.material) || o.material.transparent) return
      if (!paint.has(o.material)) paint.set(o.material, foregroundPaint(o.material))
      const copy = new T.Mesh(o.geometry, paint.get(o.material))
      copy.receiveShadow = o.receiveShadow
      copy.matrixAutoUpdate = false
      copy.raycast = ignoreRay
      copy.renderOrder = 20
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
      pieces.push({ original: o, copy })
      layer.add(copy)
    })
  }

  function update(t, dt) {
    const tracked = world.orbit.tracking
    const target = isPresent(tracked, scene) ? tracked : null
    if (target !== selected) change(target)
    if (!target) return
    target.updateWorldMatrix(true, true)
    anchor.setFromMatrixPosition(target.matrixWorld)
    up.setFromMatrixColumn(camera.matrixWorld, 1)
    let top = -Infinity
    // Find the upper edge in camera space, including hats and moving wings.
    // Transform just the support point of each local box along camera up.
    for (let i = 0; i < pieces.length; i++) {
      const { original, copy } = pieces[i]
      copy.visible = true
      for (let node = original; node !== target; node = node.parent) {
        if (!node || !node.visible) { copy.visible = false; break }
      }
      if (!copy.visible) continue
      copy.matrix.copy(original.matrixWorld)
      copy.matrixWorldNeedsUpdate = true
      matrix.multiplyMatrices(camera.matrixWorldInverse, original.matrixWorld)
      const e = matrix.elements, { min, max } = original.geometry.boundingBox
      const y = e[13] + e[1] * (e[1] > 0 ? max.x : min.x) +
        e[5] * (e[5] > 0 ? max.y : min.y) + e[9] * (e[9] > 0 ? max.z : min.z)
      top = Math.max(top, y)
    }
    layer.visible = Number.isFinite(top)
    if (!layer.visible) return
    const pixels = world.renderer.domElement.clientHeight || window.innerHeight
    const unit = (camera.top - camera.bottom) / (camera.zoom * pixels)
    ring.position.copy(anchor)
    ring.position.y += .016
    ring.scale.setScalar(Math.max(unit * 19.5, radius * target.scale.x))
    ring.material.opacity = .89 + .074 * Math.sin(t * 2.43)
    const markerY = Math.min(top + unit * (19 + 1.76 * Math.sin(t * 2.8)), camera.top / camera.zoom - unit * 16)
    const lift = markerY - anchor.applyMatrix4(camera.matrixWorldInverse).y
    pin.position.copy(ring.position).addScaledVector(up, lift)
    pin.scale.setScalar(unit * 27)
  }
  update.dispose = () => {
    change(null)
    layer.removeFromParent()
    for (const m of paint.values()) m.dispose()
    paint.clear()
    ring.geometry.dispose()
    for (const m of [ring.material, pin.material]) {
      m.map.dispose()
      m.dispose()
    }
  }
  return update
}
