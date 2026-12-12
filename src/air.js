import * as T from 'three'
import { rng, smooth } from './geometry.js'

// All particles live in world space. Their quads turn with the lens, but
// the direction in which they drift stays fixed as the camera orbits.
const head = `
uniform float time, dark, rain, storm, snow, mist, winter, autumn, spring;
varying vec2 st;
varying vec4 ink;
varying float detail;
varying float kind;
`
function layer(parent, uniforms, name, seeds, vertex, fragment, add = false) {
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3))
  geo.setIndex([0,1,2,0,2,3])
  const options = new T.InstancedBufferAttribute(new Float32Array(seeds.length * 4), 4)
  const origins = new T.InstancedBufferAttribute(new Float32Array(seeds.length * 4), 4)
  seeds.forEach(([x,y,z,group,a,b,c,d],i) => {
    origins.setXYZW(i,x,y,z,group)
    options.setXYZW(i,a,b,c,d)
  })
  geo.setAttribute('origin', origins)
  geo.setAttribute('seed', options)
  geo.instanceCount = seeds.length
  const mat = new T.ShaderMaterial({
    transparent:true, depthWrite:false, uniforms,
    blending:add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader:head + `
      attribute vec4 origin, seed;
      void main() {
        vec3 p = origin.xyz;
        kind = origin.w;
        detail = 0.;
        st = position.xy;
        float angle = 0.;
        float push = 0.;
        vec2 size = vec2(1.);
        ` + vertex + `
        vec4 eye = modelViewMatrix * vec4(p,1.);
        vec2 offset = mat2(cos(angle),sin(angle),-sin(angle),cos(angle)) * (position.xy * size);
        eye.xy += offset;
        eye.z += push;
        gl_Position = projectionMatrix * eye;
        if (ink.a < .001) gl_Position = vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:head + `
      uniform sampler2D billow;
      void main() {
        vec4 color = ink;
        float r2 = dot(st,st);
        ` + fragment + `
        gl_FragColor = color;
        #include <colorspace_fragment>
      }`
  })
  const mesh = new T.Mesh(geo,mat)
  mesh.name = name
  mesh.frustumCulled = false
  mesh.renderOrder = add ? 4 : 3
  // Avoid particle hits when the player picks a villager or a roof.
  mesh.raycast = () => {}
  parent.add(mesh)
  return mesh
}

// Tileable value noise, baked once. The two drifting samples in the cloud
// shader shear through each other without boiling as the wind changes.
function cloudMap(rand) {
  const n = 128, data = new Float32Array(n*n)
  for (let freq = 4; freq <= 64; freq *= 2) {
    const lattice = Float32Array.from({length:freq*freq},rand)
    const at = (x,y) => lattice[(y%freq)*freq + x%freq]
    const amp = .5 * (4 / freq) ** .85
    for (let y=0; y<n; y++) {
      const fy = y*freq/n, row = Math.floor(fy), v = smooth(0,1,fy-row)
      for (let x=0; x<n; x++) {
        const fx = x*freq/n, col = Math.floor(fx), u = smooth(0,1,fx-col)
        const a = at(col,row)*(1-u) + at(col+1,row)*u
        const b = at(col,row+1)*(1-u) + at(col+1,row+1)*u
        data[y*n+x] += amp * (a*(1-v) + b*v)
      }
    }
  }
  const tex = new T.DataTexture(Uint8Array.from(data,x=>Math.min(255,x*245)),n,n,T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = tex.needsUpdate = true
  return tex
}

const vapor = `
  float phase = seed.w * 6.283185;
  float life;
  if(kind < .5){
    // A thread of smoke leaves each flue in a tight column, then spreads.
    life = fract(time * (.204 + seed.w*.046) + seed.x);
    float curl = time*.96 - 4.9*life + phase;
    float breeze = .89 + .26*sin(time*.42 + p.z*.44) + .83*storm;
    float width = .12 + life*.47 + .31*life*life;
    angle = sin(curl)*.54 + seed.z*4. + time*(seed.y-.5)*.47;
    p.y += life*(2.06 + .73*seed.w) + .032;
    p.x += life*(breeze*life + .32*sin(curl) + .16*sin(curl*2.8) + .21*(seed.y-.5));
    p.z += life*(.22*cos(curl*1.55) + .12*sin(curl*2.) - .26*life);
    size = width*vec2(.94,1.2);
    float visibility = smoothstep(0.,.12,life) * pow(1.-life,1.45);
    ink = vec4(mix(vec3(.95,.916,.824),vec3(.255,.32,.45),dark),visibility*.27);
    ink.a *= 1. + .33*winter - .25*rain;
    detail = seed.z*5. + life*.15;
  } else if (kind < 1.5) {
    // A cool plume of spray just above the basin at the waterfall.
    life = fract(time*.44+seed.x);
    p += vec3(.28*life*sin(phase+time), life*.84, life*.53);
    size = vec2(.45+.68*life,.38+.56*life);
    angle = phase + life*1.81;
    ink = vec4(mix(vec3(.77,.99,1.),vec3(.24,.38,.56),dark), .113*sin(3.14159*life));
    detail = seed.y+life*.19;
  } else {
    // Broad bands stay low, behind the town or along the course of the river.
    life = fract(time*.042 + seed.x);
    p.x += (life-.5)*6.6;
    p.z += .81*sin(phase + life*3.);
    size = vec2(3.7 + 2.48*seed.z,.64+.81*seed.y);
    // Tip the veil back along the terrain so its bottom remains feathered
    // where it meets a road, even when viewed from a low camera angle.
    float pitch = abs(viewMatrix[1].z);
    push = -.85*st.y*size.y*sqrt(max(0.,1.-pitch*pitch));
    size.y *= mix(1.,pitch,.85);
    angle = (seed.x-.5)*.108;
    float haze = .18*mist + .048*rain + .032*snow;
    if(kind > 2.5) haze += .088;
    ink = vec4(mix(vec3(.86,.9,.895),vec3(.19,.26,.414),dark),haze*sin(3.14159*life));
    detail = phase + life*.41;
  }
`
const vaporShade = `
  vec2 uv = st*.42+detail;
  float a = texture2D(billow,uv+vec2(.025,-.058)*time).r;
  float b = texture2D(billow,uv*1.73+vec2(-.024,-.011)*time).r;
  float textureMask = (.66*a+.34*b);
  float edge = 1.-smoothstep(.04,.98,r2 + .56*(.5-textureMask));
  color.a *= edge*smoothstep(.16,.75,textureMask);
  color.rgb *= .89 + .23*textureMask + st.y*.065;
`

const meadow = `
  float phase = seed.x * 6.283185;
  float air = 1.-.91*max(max(rain,snow),mist);
  if (kind < .5){
    // Dust caught in sunlight. A pulse and a short vertical meander keep
    // only a handful of flecks visible at a time.
    float wave = time*(.45+.33*seed.z)+phase;
    p.x += .85*sin(wave*.45)+.18*cos(wave*1.83);
    p.z += .44*sin(wave*.74);
    p.y += .28*cos(wave)+.14*sin(3.*wave);
    size = vec2(.038+seed.w*.049);
    float a = smoothstep(.02,1.,sin(wave))*(1.-dark)*(1.-.64*winter);
    ink = vec4(1.,.87,.45,air*a*.78);
  } else if(kind < 1.5){
    float wave = time*(.89+seed.z*.65)+phase;
    p.x += .53*sin(wave*.48) + .12*sin(wave*1.3);
    p.y += .17*sin(wave) + .09*cos(wave*2.18);
    p.z += .58*cos(wave*.54) + .15*cos(wave);
    size = vec2(.15 + seed.w*.08);
    float pulse = smoothstep(-.52,.9,sin(wave+.4*sin(wave*2.)));
    ink = vec4(1.,.965,.29,air*dark*pulse*(1.-.72*winter));
  } else {
    // Blossoms tumble from the fruit trees, becoming copper leaves in fall.
    float life = fract(time*(.104+seed.y*.05)+seed.x);
    float wave = time*1.95 + phase;
    p.x += life*(.71+1.3*seed.y) + .27*sin(wave);
    p.z += life*.62 + .25*cos(wave*.9);
    p.y -= life*(2.4+seed.z*.92) + .113*sin(2.*wave);
    angle = wave*.58 + .51*sin(wave*1.4);
    size = vec2(.042+.022*seed.z,.064+.025*seed.w);
    size.x *= .25+.75*abs(sin(wave*1.27));
    vec3 tint = mix(vec3(1.,.49,.63),vec3(1.,.92,.81),seed.y);
    tint = mix(tint,vec3(1.,.19+.29*seed.w,.018),autumn);
    ink = vec4(tint*(1.-.74*dark),air*(.89*spring + .98*autumn)*sin(3.14159*life));
  }
`
const meadowShade = `
  if (kind < 1.5) {
    float core = 1.-smoothstep(.008,kind<.5?.34:.057,r2);
    color.a *= core + (1.-core)*.39*exp(-5.9*r2);
    color.rgb += core*vec3(.32,.12,.25);
  } else {
    float shape = dot(vec2(st.x*(1.+.22*st.y),st.y),vec2(st.x*(1.+.22*st.y),st.y));
    color.a *= 1.-smoothstep(.57,1.,shape);
    color.rgb *= 1.06-.25*st.x;
  }
`

const lantern = `
  float phase = seed.x*6.283185;
  float intensity = (.96+.026*sin(time*5.4+phase)+.014*sin(time*12.3+phase))*smoothstep(.05,.91,dark);
  if(kind < .5){
    size = vec2(1.27);
    push = .22;
    ink = vec4(1.,.406,.071,intensity);
  } else {
    // Lay the pool flat on the path, including its depth, so railings
    // and the silhouettes of passing villagers correctly occlude it.
    float pitch = abs(viewMatrix[1].z);
    size = vec2(1.45,1.45*pitch);
    ink = vec4(1.,.36,.055,intensity*.206);
    push = -.015 - st.y * 1.45 * sqrt(max(0.,1.-pitch*pitch));
  }
`
const lanternShade = `
  if(kind < .5){
    float core = exp(-167.*r2);
    color.a *= .44*exp(-5.36*r2)+.73*exp(-27.*r2)+core;
    color.rgb += vec3(.53,.66,.39)*core;
  }else{
    color.a *= exp(-3.4*r2)*(1.-smoothstep(.63,1.,r2));
  }
`
const showers = `
  float phase = seed.z*6.283185;
  if(kind < .5){
    float life = fract(seed.x+time*(.86+.34*seed.y));
    vec3 fall = vec3(1.85+storm*2.8,-13.,-.7);
    p += fall * life;
    vec2 projected = (viewMatrix * vec4(fall,0.)).xy;
    angle = atan(projected.y,projected.x)-1.570796;
    size = vec2(.017+seed.z*.009, length(projected)*(.016+.015*seed.w));
    ink = vec4(.63,.805,1.,rain*(.22+.14*seed.z+.085*storm));
    ink.a *= smoothstep(0.,.08,life) * (1.-smoothstep(.9,1.,life));
  } else {
    float life = fract(seed.x+time*(.104+.058*seed.y));
    float wave = phase+time*(.71+.54*seed.w);
    p.y -= 13.*life;
    p.x += 1.66*life + .48*sin(wave) + .09*sin(wave*2.43);
    p.z += .54*cos(wave*.91);
    size = vec2(.029+.061*seed.w);
    ink = vec4(.91,.976,1.,snow*(.64+.32*seed.z));
    ink.a *= smoothstep(0.,.07,life) * (1.-smoothstep(.9,1.,life));
  }
  ink.rgb *= 1.-dark*.49;
`
const showerShade = `
  if(kind < .5){
    color.a *= (1.-smoothstep(.14,1.,abs(st.x))) * (1.-st.y*st.y);
  } else {
    color.a *= 1.-smoothstep(.15,1.,r2);
  }
`

export class Air {
  constructor(scene,map,valley) {
    const rand = rng(map.seed+'air')
    const sample = (x,y,z,k) => [x,y,z,k,rand(),rand(),rand(),rand()]
    this.root = new T.Group()
    this.root.name = 'Valley air'
    scene.add(this.root)
    this.uniforms = { billow:{value:cloudMap(rand)} }
    const uniforms = this.uniforms
    for(const name of ['time','dark','rain','storm','snow','mist','winter','autumn','spring'])uniforms[name] = {value:0}
    this.map = map
    this.vaporSeeds = []
    for(let i=0;i<19;i++)this.vaporSeeds.push(sample(map.riverX(-11.7)+3.1*(rand()-.5),-.45,-10.6+rand()*.46,1))
    for(let i=0;i<37;i++){
      const x = rand()*47-23.5, z = i<14 ? -14-rand()*4 : rand()*27-12
      this.vaporSeeds.push(sample(x,Math.max(-.46,map.height(x,z))+.61,z,i<14 ? 3 : 2))
    }
    this.setChimneys([])
    const motes = []
    for(let i=0;i<160;i++){
      const x = rand()*45-22.5, z = rand()*28-12
      motes.push(sample(x,Math.max(-.35,map.height(x,z))+.4+rand()*5,z,0))
    }
    for(let i=0;i<61;i++){
      const z = rand()*25-10
      const x = i<23 ? map.riverX(z)+(rand()-.5)*5.7 : rand()*40-20
      motes.push(sample(x,Math.max(-.54,map.height(x,z))+.55+rand()*1.18,z,1))
    }
    for(const spot of [[-6.5,-5.28],[3.87,-6.91],[8.36,-2.4],[2.71,11],[12.07,11.53],[-14.74,5.64],[-14.18,-7.72],[18.96,6.76]]){
      const [x,z] = map.warp(...spot)
      for(let i=0;i<6;i++)motes.push(sample(x+(rand()-.5)*3,map.height(x,z)+2.42+rand()*.8,z+(rand()-.5)*2.4,2))
    }
    layer(this.root,uniforms,'Pollen, fireflies and petals',motes,meadow,meadowShade)
    const lamps = []
    for(const [x,y,z] of valley.lamps) {
      const spot = sample(x,y,z,0)
      lamps.push(spot,[x,y-1.23,z,1,...spot.slice(4)])
    }
    this.lamps = layer(this.root,uniforms,'Lanterns',lamps,lantern,lanternShade,true)
    const drops = []
    for(let i=0;i<3900;i++)drops.push(sample(rand()*62-32,12+rand()*1.2,rand()*53-24,i<2100 ? 0 : 1))
    this.precip = layer(this.root,uniforms,'Rain and snow',drops,showers,showerShade)
    this.initial = true
  }

  setChimneys(positions) {
    const rand = rng(this.map.seed+'flues')
    const clouds = [...this.vaporSeeds]
    for(const {x,y,z} of positions) {
      const phase = rand(), chimney = rand()
      for(let i=0;i<19;i++)clouds.push([x,y,z,0,(i/19+phase)%1,rand(),rand(),chimney])
    }
    if(this.clouds){
      this.clouds.removeFromParent()
      this.clouds.geometry.dispose()
      this.clouds.material.dispose()
    }
    this.clouds = layer(this.root,this.uniforms,'Smoke, mist and falls spray',clouds,vapor,vaporShade)
  }

  update(t,dt,night,weather,season,camera) {
    const u = this.uniforms, ease = this.initial ? 1 : 1-Math.exp(-dt*1.91)
    this.initial = false
    u.time.value = t
    u.dark.value = night
    const mix = (key,on) => { u[key].value += (Number(on)-u[key].value)*ease }
    mix('rain',weather==='Rain'||weather==='Storm')
    mix('storm',weather==='Storm')
    mix('snow',weather==='Snow')
    mix('mist',weather==='Mist')
    mix('spring',season==='Spring')
    mix('winter',season==='Winter')
    mix('autumn',season==='Autumn')
    this.precip.visible = u.rain.value + u.snow.value > .003
    this.lamps.visible = night > .055
  }

  dispose(){
    this.root.removeFromParent()
    for(const item of this.root.children){
      item.geometry.dispose()
      item.material.dispose()
    }
    this.uniforms.billow.value.dispose()
  }
}
