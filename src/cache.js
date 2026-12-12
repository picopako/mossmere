import * as T from 'three'

const water = new Set(['The Glass River', 'Whitewater Falls', 'Falling mist'])

// A static Lambert surface can be relit without drawing the town again.
// Capture its albedo and the three independent light weights in one pass.
// The latter include the sun's shadow and the normal's hemisphere blend.
function captureMaterial(source) {
  const mat = source.clone()
  mat.fog = false
  mat.customProgramCacheKey = () => 'landscape-v1-' + source.customProgramCacheKey()
  mat.onBeforeCompile = function(shader,renderer) {
    source.onBeforeCompile.call(this,shader,renderer)
    shader.fragmentShader = 'layout(location=1) out highp vec4 pigmentLayer;\n' +
      shader.fragmentShader.replace('#include <lights_lambert_fragment>', `
        #include <lights_lambert_fragment>
        pigmentLayer = vec4(sqrt(max(diffuseColor.rgb * .5, vec3(0.))), 1.);
        material.diffuseColor = vec3(1.);
      `)
  }
  return mat
}

function backdrop(target) {
  const uniforms = {
    weights:{value:target.textures[0]}, albedo:{value:target.textures[1]},
    depthMap:{value:target.depthTexture},
    lightA:{value:new T.Color()}, lightB:{value:new T.Color()},
    sky:{value:new T.Color()}, soil:{value:new T.Color()},
    fogTint:{value:new T.Color()}, fogAndClip:{value:new T.Vector4()},
    lookup:{value:new T.Matrix4()}, depthShift:{value:0}
  }
  const material = new T.ShaderMaterial({
    uniforms, depthFunc:T.AlwaysDepth, depthWrite:true,
    vertexShader:`
      uniform mat4 lookup;
      varying vec2 cachedUV;
      void main(){
        cachedUV = (lookup * vec4(position.xy,0.,1.)).xy * .5 + .5;
        gl_Position = vec4(position.xy,0.,1.);
      }
    `,
    fragmentShader:`
      uniform sampler2D weights, albedo, depthMap;
      uniform vec3 lightA, lightB, sky, soil, fogTint;
      uniform vec4 fogAndClip;
      uniform float depthShift;
      varying vec2 cachedUV;
      void main(){
        float stored = texture2D(depthMap,cachedUV).x;
        float z = stored >= 1. ? 1. : clamp(stored + depthShift, 0., 1.);
        vec3 k = texture2D(weights,cachedUV).rgb;
        vec3 a = texture2D(albedo,cachedUV).rgb;
        vec3 lit = (k.r*lightA + k.g*lightB + mix(soil,sky,k.b)) * (2.*a*a);
        float distanceToEye = mix(fogAndClip.z, fogAndClip.w, z);
        float fog = smoothstep(fogAndClip.x, fogAndClip.y, distanceToEye);
        gl_FragColor = vec4(mix(lit,fogTint,stored >= 1. ? 1. : fog),1.);
        gl_FragDepth = z;
      }
    `
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(2,2),material)
  mesh.frustumCulled = false
  mesh.renderOrder = -100000
  mesh.visible = false
  mesh.name = 'Relit terrain and masonry'
  mesh.raycast = () => {}
  return mesh
}

// Craters and magical traces modify a few hundred vertices in a large terrain
// grid. Share the vertex buffers and draw just the affected triangles live.
// Repartition only when a site appears or disappears, not as its scar fades.
function changingSoil(world) {
  const ground=world.valley.ground, original=ground.geometry
  const indices=original.index.array
  const mask=new Uint8Array(original.attributes.position.count)
  function subset(){
    const geo=new T.BufferGeometry()
    for(const [name,attribute] of Object.entries(original.attributes))geo.setAttribute(name,attribute)
    geo.setIndex(new T.BufferAttribute(new indices.constructor(indices.length),1))
    return geo
  }
  const fixed=subset(), active=subset()
  const live=new T.Mesh(active,ground.material)
  live.name='Recovering terrain'
  live.visible=false
  live.receiveShadow=ground.receiveShadow
  live.frustumCulled=false
  world.scene.add(live)
  let key='', enabled=false
  function update(){
    const sites=world.damage?.sites
    const next=sites?.size ? Array.from(sites.keys()).join(',') : ''
    if(key===next)return false
    key=next
    enabled=!!next
    if(!enabled)return true
    mask.fill(0)
    for(const site of sites.values())for(const point of site.points)mask[point.k]=1
    const moving=active.index.array, still=fixed.index.array
    let n=0,m=0
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i], b=indices[i+1], c=indices[i+2]
      if(mask[a]||mask[b]||mask[c]){
        moving[n++]=a; moving[n++]=b; moving[n++]=c
      }else{
        still[m++]=a; still[m++]=b; still[m++]=c
      }
    }
    active.index.needsUpdate=fixed.index.needsUpdate=true
    active.setDrawRange(0,n)
    fixed.setDrawRange(0,m)
    return true
  }
  return {
    update,
    begin(){ground.geometry=enabled ? fixed : original},
    end(){ground.geometry=original},
    show(on){live.visible=enabled&&on},
    dispose(){live.removeFromParent();active.dispose();fixed.dispose()}
  }
}

export function createCache(world) {
  const {renderer,scene,camera,valley,sun,fill,hemi} = world
  const capture = new T.WebGLRenderTarget(1,1,{
    count:2, depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    minFilter:T.NearestFilter, magFilter:T.NearestFilter
  })
  const plate = backdrop(capture), u = plate.material.uniforms
  const view = camera.clone(), oldVP = new T.Matrix4(), inverse = new T.Matrix4()
  const layer = new T.Group()
  layer.renderOrder = -100000
  layer.add(plate)
  scene.add(layer)
  const soil=changingSoil(world)
  let width=0, height=0, generation=null, season, sourceTop=0
  const solids = [], materials = new Map()
  const lights = [sun,fill,hemi]
  const daylight = lights.map(light=>({color:light.color.clone(),intensity:0}))
  const groundLight = new T.Color()

  // Only opt static opaque geometry into the cache. New spells, people, signs,
  // emissive windows and other scene objects keep their usual render path.
  function register(obj) {
    if (obj.userData.dynamic || obj.userData.tick || water.has(obj.name)) return
    const mat = obj.material
    if (obj.isMesh && mat?.isMeshLambertMaterial && !mat.transparent && !mat.emissive.getHex()) {
      if(!materials.has(mat))materials.set(mat,captureMaterial(mat))
      solids.push({obj,mat,baked:materials.get(mat),visible:true})
    }
    for(const child of obj.children)register(child)
  }

  function collect() {
    solids.length=0
    register(valley.parent)
    if(world.region)for(const village of world.region.entries.values())register(village)
    for(const building of world.buildings.values())register(building)
    for(const plot of world.plots.meadows.values())register(plot)
    const used = new Set(solids.map(s=>s.mat))
    for(const [source,mat] of materials) {
      if(!used.has(source)){mat.dispose();materials.delete(source)}
    }
    generation=world.ticks
  }

  function refresh(w,h) {
    width=w
    height=h
    season=world.info.season
    sourceTop=camera.top
    // An overscan border lets a tracking shot follow a moving person by
    // translating the stored orthographic view without rebuilding every step.
    const margin = world.orbit.tracking ? .16 : 0
    const padX=Math.ceil(w*margin),padY=Math.ceil(h*margin)
    capture.setSize(w+2*padX,h+2*padY)
    view.copy(camera)
    view.top*=1+2*padY/h; view.bottom*=1+2*padY/h
    view.left*=1+2*padX/w; view.right*=1+2*padX/w
    view.updateProjectionMatrix()
    view.updateMatrixWorld()
    oldVP.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse)
    const hidden=[], fixed=new Set(solids.map(s=>s.obj))
    const previous=renderer.getRenderTarget()
    scene.traverseVisible(o=>{
      if ((o.isLight && !lights.includes(o)) ||
          ((o.isMesh||o.isSprite||o.isLine||o.isPoints) && !fixed.has(o))) hidden.push(o)
    })
    for(const o of hidden)o.visible=false
    for(const s of solids)s.obj.material=s.baked
    soil.begin()
    groundLight.copy(hemi.groundColor)
    hemi.groundColor.setRGB(0,0,0)
    for(let i=0;i<lights.length;i++){
      const l=lights[i], was=daylight[i]
      was.color.copy(l.color);was.intensity=l.intensity
      l.color.setRGB(i===0?1:0,i===1?1:0,i===2?1:0)
      l.intensity=Math.PI
    }
    try {
      renderer.setRenderTarget(capture)
      renderer.render(scene,view)
    } finally {
      renderer.setRenderTarget(previous)
      soil.end()
      hemi.groundColor.copy(groundLight)
      lights.forEach((l,i)=>{l.color.copy(daylight[i].color);l.intensity=daylight[i].intensity})
      for(const s of solids)s.obj.material=s.mat
      for(const o of hidden)o.visible=true
    }
  }

  function align() {
    inverse.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
    const m = u.lookup.value.multiplyMatrices(oldVP,inverse).elements
    u.depthShift.value = -.5*m[14]
    // Allow the last subpixel of camera easing to settle without paying
    // for another full pass over the terrain and forest.
    return Math.abs(m[12])+Math.abs(m[0])<=1+1/capture.width &&
           Math.abs(m[13])+Math.abs(m[5])<=1+1/capture.height
  }

  function render(night,lensOn) {
    const {width:w,height:h}=renderer.domElement
    if(!w||!h)return
    const changed=generation!==world.ticks
    if(changed)collect()
    const moved=view.quaternion.angleTo(camera.quaternion)>.00008 ||
      Math.abs(camera.top-sourceTop)>.0006*camera.top || !align()
    if(soil.update() || changed || moved || width!==w || height!==h ||
       season!==world.info.season || renderer.shadowMap.needsUpdate) {
      refresh(w,h)
      align()
    }
    u.lightA.value.copy(sun.color).multiplyScalar(sun.intensity/Math.PI)
    u.lightB.value.copy(fill.color).multiplyScalar(fill.intensity/Math.PI)
    u.sky.value.copy(hemi.color).multiplyScalar(hemi.intensity/Math.PI)
    u.soil.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity/Math.PI)
    u.fogTint.value.copy(scene.fog.color)
    u.fogAndClip.value.set(scene.fog.near,scene.fog.far,camera.near,camera.far)
    for(const s of solids){s.visible=s.obj.visible;s.obj.visible=false}
    plate.visible=true
    soil.show(true)
    try {
      world.draw(night,lensOn)
    } finally {
      soil.show(false)
      plate.visible=false
      for(const s of solids)s.obj.visible=s.visible
    }
  }
  render.dispose=()=>{
    layer.removeFromParent()
    soil.dispose()
    capture.dispose()
    plate.geometry.dispose();plate.material.dispose()
    for(const mat of materials.values())mat.dispose()
    materials.clear()
  }
  return render
}
