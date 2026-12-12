// A single photographic studio serves every inspection. Finished portraits are
// 2D prints, so keeping them never retains extra WebGL contexts.
import * as T from 'three'

let studio
function createStudio() {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(720, 600, false)
  renderer.setClearColor(0x000000, 0)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-.6, .6, .5, -.5, .1, 20)
  camera.position.z = 5
  const key = new T.DirectionalLight(0xffe4c8, 2.41)
  key.position.set(-3.2, 5, 4.7)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -1.1, right: 1.1, top: 1.1, bottom: -1.1, near: .5, far: 12 })
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = .0018
  key.shadow.bias = -.00019
  const rim = new T.DirectionalLight(0xffe4a8, 2.47)
  rim.position.set(3.5, 2.6, -4.8)
  const fill = new T.DirectionalLight(0xbad8ff, .61)
  fill.position.set(4, .5, 2)
  scene.add(new T.HemisphereLight(0xe6f0ff, 0xffdfc6, 1.49), key, rim, fill)
  return { scene, camera, renderer, key }
}

// Share only geometry and paint. The original transforms, animation state,
// visibility, circular references and event callbacks remain untouched.
function snapshot(source, isRoot = true) {
  let copy
  if (source.isMesh) {
    copy = new T.Mesh(source.geometry, source.material)
    copy.castShadow = !source.material.transparent
    copy.receiveShadow = !source.material.transparent
  } else if (source.isSprite && source.material.blending === T.AdditiveBlending) {
    copy = new T.Sprite(source.material)
  } else {
    copy = new T.Group()
  }
  if (!isRoot) {
    copy.position.copy(source.position)
    copy.quaternion.copy(source.quaternion)
    copy.scale.copy(source.scale)
    if (!source.matrixAutoUpdate) source.matrix.decompose(copy.position, copy.quaternion, copy.scale)
    if (source.name === 'Eyes') copy.scale.y = 1
    if (source.name === 'Head') copy.rotation.set(-.045, -.034, .028)
    if (source.name === 'Boot') copy.rotation.x = 0
  }
  for (const child of source.children) if (child.visible) copy.add(snapshot(child, false))
  return copy
}

export function portrait(model, kind = 'person') {
  studio ??= createStudio()
  const { scene, camera, renderer } = studio
  const figure = snapshot(model)
  const human = kind === 'person' || kind === 'hero'
  figure.rotation.set(...(human ? [.105, -.215, 0] :
    kind === 'monster' ? [.31, -.285, 0] : [.432, -.484, 0]))
  figure.updateMatrixWorld(true)
  const bounds = new T.Box3().setFromObject(figure, true)
  const size = bounds.getSize(new T.Vector3())
  const center = bounds.getCenter(new T.Vector3())
  // Crop figures at the lower tunic. Buildings and creatures are shown in full.
  const span = human ? Math.max(size.y * .629, size.x * .916) :
    Math.max(size.y * 1.083, size.x * .916)
  const scale = 1 / Math.max(span, .001)
  if (human) center.y = bounds.max.y - span * .453
  figure.scale.setScalar(scale)
  figure.position.copy(center).multiplyScalar(-scale)
  const print = document.createElement('canvas')
  print.width = 360; print.height = 300
  scene.add(figure)
  try {
    renderer.render(scene, camera)
    const ctx = print.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(renderer.domElement, 0, 0, print.width, print.height)
  } finally {
    scene.remove(figure)
    renderer.renderLists.dispose()
  }
  return print
}

export function disposePortraits() {
  if (!studio) return
  studio.key.shadow.dispose()
  studio.renderer.dispose()
  studio.renderer.forceContextLoss()
  studio = undefined
}
