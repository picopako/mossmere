import * as T from 'three'
import {Batch,rng,smooth,tint,TAU} from './geometry.js'
import {raiseFrame,finishRoof} from './reweaveWorks.js'

// Each lot has its own packed tile geometry. Measure the actual ridge after
// each extension, including those built while a repair is in progress.
function surface(building){
  const solids=building.children.filter(o=>o.isMesh&&o.material?.vertexColors&&o.geometry.attributes.color)
  const tiles=solids.reduce((a,b)=>!a||a.geometry.attributes.position.count<b.geometry.attributes.position.count?b:a,null)
  if(!tiles)return
  const p=tiles.geometry.attributes.position
  const z=building.userData.id==='market'?-1.42:building.userData.id==='farm'?.58:.26
  // Prefer a broad roof to the very top of a narrow chimney or weather vane.
  let best
  for(const x of [-.56,0,.56]){
    const heights=[0,0,0,0,0,0,0,0,0]
    for(let i=0;i<p.count;i++){
      const a=Math.floor(1.5+(p.getX(i)-x)/.28),b=Math.floor(1.5+(p.getZ(i)-z)/.28)
      if(a>=0&&a<=2&&b>=0&&b<=2)heights[a+b*3]=Math.max(heights[a+b*3],p.getY(i))
    }
    heights.sort((a,b)=>a-b)
    const score=heights[5]-.63*(heights[8]-heights[4])-.19*Math.abs(x)
    if(!best||score>best.score)best={score,x,z,y:Math.max(1.25,heights[7],heights[8]-.29)}
  }
  return {...best,solids}
}

// The damaged rafters bow inward and the slate and masonry blacken around
// the impact. Restore exact vertex data before cranking in the replacement.
function fracture(s,site){
  if(site.stage>1)return ()=>{}
  const edits=[]
  const depth=site.stage===0?1:.68
  for(const o of s.solids){
    const {position:p,color:c}=o.geometry.attributes
    const backup=[]
    for(let i=0;i<p.count;i++){
      const x=p.getX(i)-s.x,z=p.getZ(i)-s.z,y=p.getY(i)-s.y
      if(Math.abs(x)>1.44||Math.abs(z)>1.6||y< -1.85)continue
      const dist=Math.hypot(x,.86*z)
      const d=dist+.076*Math.sin(9.4*x+8*z)+.069*Math.cos(10*z-5*x)
      const ash=(1-smooth(.32,1.36,d))*smooth(-1.85,-.72,y)
      if(ash<.005)continue
      backup.push(i,p.getY(i),c.getX(i),c.getY(i),c.getZ(i))
      const drop=(1-smooth(.145,.846,d))*smooth(-1.33,-.45,y)*depth
      p.setY(i,p.getY(i)-drop*(.84+.61*Math.max(y,0)))
      const k=1-.96*ash*depth
      c.setXYZ(i,c.getX(i)*k+.013*ash,c.getY(i)*k+.009*ash,c.getZ(i)*k+.011*ash)
    }
    if(!backup.length)continue
    p.needsUpdate=c.needsUpdate=true
    edits.push([p,c,new Float32Array(backup)])
  }
  return ()=>{
    for(const [p,c,backup] of edits){
      for(let i=0;i<backup.length;i+=5){
        const j=backup[i]
        p.setY(j,backup[i+1]);c.setXYZ(j,backup[i+2],backup[i+3],backup[i+4])
      }
      p.needsUpdate=c.needsUpdate=true
    }
  }
}
function plume(root,random,jobs,blue){
  // Instanced, camera-facing puffs preserve their shape while orbiting.
  const count=29
  const geometry=new T.PlaneGeometry(1,1)
  const a=new Float32Array(count)
  for(let i=0;i<count;i++)a[i]=(i+random()*.42)/count
  geometry.setAttribute('phase',new T.InstancedBufferAttribute(a,1))
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uBlue:{value:blue?1:0}},
    vertexShader:`attribute float phase; uniform float uTime;
      varying vec2 vUv; varying float age;
      void main(){
        float t=fract(phase+.23*uTime); float a=phase*37.+2.7*t;
        float size=.47+1.01*t+.17*sin(37.*phase);
        vec4 pt=modelViewMatrix*vec4(.29*sin(a)+t*t*1.16,t*3.6-.16,.25*cos(a),1.);
        pt.xy+=position.xy*size;
        vUv=uv;age=t;
        gl_Position=projectionMatrix*pt;
      }`,
    fragmentShader:`varying vec2 vUv; varying float age; uniform float uBlue;
      void main(){
        vec2 q=vUv*2.-1.; float t=age;
        float l=length(q)+.039*sin(13.*q.x+8.*q.y+18.*t)+.037*sin(q.y*17.+t*6.);
        float a=.94*(1.-smoothstep(.07,.98,l))*pow(1.-t,.67);
        vec3 col=mix(vec3(.012,.009,.017),vec3(.69,.612,.494),t*t);
        col+=mix(vec3(1.61,.298,.023),vec3(.031,1.06,1.61),uBlue)*(1.-smoothstep(.02,.237,t));
        gl_FragColor=vec4(col,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const cloud=new T.InstancedMesh(geometry,material,count)
  cloud.renderOrder=2
  cloud.frustumCulled=false
  root.add(cloud)
  jobs.push(time=>{material.uniforms.uTime.value=time})
}
function wreck({root,b,g,random,site,jobs}){
  const blue=site.kind==='wraith',hot=blue?0x6ceeff:0xff6913
  for(let j=0;j<32;j++){
    const a=j*TAU/32,r=.29+random()*.47,x=Math.sin(a)*r,z=Math.cos(a)*r
    b.rock(tint(0x332725,.54+random()),x,-.42+random()*.31,z,.081+random()*.159,.055+random()*.19,.098+random()*.1,a,.4)
    if(j%2===0)b.box(0x21191b,x,-.31,z,.083,.132,.433,a,random()-.4,random())
  }
  for(let j=0;j<10;j++){
    const y=random()*.56-.18,a=2.4*j,x=.51*Math.sin(a),z=.44*Math.cos(a)
    b.beam(0x281d1a,x,-.67,z,x*1.39,y,z*1.55,.074)
    b.box(0x684831,x*1.39,y,z*1.55,.074,.054,.11,a,.44)
  }
  if(site.stage!==0)return
  const sparks=new Batch()
  for(let i=0;i<47;i++){
    const x=(random()-.5)*.97,z=(random()-.5)*.91
    g.dot(hot,x,-.09+random()*.13,z,.018+random()*.064,.028+random()*.183,.052,0,x,-z)
    sparks.dot(i%3?hot:0xffe8ad,x+.135*random(),random()*1.18,z,.011,.014+random()*.037,.013)
  }
  const ember=sparks.mesh(new T.MeshBasicMaterial({vertexColors:true,transparent:true}),false)
  root.add(ember)
  jobs.push(t=>{
    ember.position.y=.25*Math.sin(4.24*t)
    ember.rotation.y=t*.62
    ember.material.opacity=.66+.27*Math.sin(9.8*t)
  })
  plume(root,random,jobs,blue)
}
function construct(model,site,s){
  const root=new T.Group(),jobs=[],b=new Batch(),g=new Batch()
  root.userData.dynamic=true
  root.name='Roof works · '+site.id
  root.position.set(s.x,s.y,s.z)
  const kit={root,jobs,b,g,site,random:rng(site.key)}
  const restore=fracture(s,site)
  if(site.stage<2)wreck(kit)
  if(site.stage===1||site.stage===2)raiseFrame(kit)
  if(site.stage===3)finishRoof(kit)
  if(b.p.length)root.add(b.mesh())
  if(g.p.length){
    const glow=g.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
    root.add(glow)
    if(!site.stage)jobs.push(t=>glow.scale.y=1+.16*Math.sin(t*16)+.14*Math.cos(t*11))
  }
  model.add(root)
  const dispose=()=>{
    restore()
    root.removeFromParent()
    root.traverse(o=>{
      if(o.isInstancedMesh)o.dispose()
      o.geometry?.dispose()
      o.material?.dispose()
    })
  }
  return {model,root,roof:s.y,stamp:site.key+':'+site.stage,jobs,dispose}
}
export class Repairs{
  constructor(world){this.world=world;this.entries=new Map()}
  sync(town){
    const sites=town.repairs?.sites||{}
    let changed=false
    for(const [id,entry] of this.entries){
      if(!sites[id]||sites[id].key+':'+sites[id].stage!==entry.stamp||entry.model!==this.world.buildings.get(id)){
        entry.dispose()
        this.entries.delete(id)
        changed=true
      }
    }
    for(const [id,site] of Object.entries(sites)){
      const model=this.world.buildings.get(id)
      if(!model||this.entries.has(id))continue
      const s=surface(model)
      if(!s)continue
      this.entries.set(id,construct(model,site,s))
      changed=true
    }
    return changed
  }
  update(time,dt,town,night){
    for(const [id,r] of this.entries)for(const tick of r.jobs)tick(time,town.repairs.sites[id],night)
  }
  dispose(){for(const r of this.entries.values())r.dispose();this.entries.clear()}
}
