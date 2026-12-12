import * as T from 'three'
import {Batch,TAU,clamp,rng,smooth} from './geometry.js'
import {Foliage} from './botany.js'

const {sin,cos,hypot,min,max,floor}=Math
const familySites=[[-26,-4],[26,-3],[29,2],[-29,1],[12,-21],[-6,-20]]
const oldGrowth=[[-6.5,-5.28],[3.87,-6.91],[-7.05,-9.79],[-5.29,-11.6],[8.9,-6.5],[8.36,-2.4],[10.12,-1.35],[-6.77,4.54],[-2.22,4.36],[3.33,6.81],[6.46,4.17],[2.71,11],[-6.03,12.67],[12.07,11.53],[-14.74,5.64],[-19.08,-2.8],[-14.18,-7.72],[17.66,-1.42],[18.96,6.76],[4.06,-11.12],[10.75,-6.86]]

// Grow young stands in the gaps between the established forest and the farms.
// Placement uses the original seed and all surveyed lots, including empty ones.
// An index in this array therefore identifies the same tree after a reload.
function nursery(map,seed) {
  const random=rng(seed+':woodland-succession')
  const trees=[],lots=Object.entries(map.slots), towns=Object.values(map.outposts||{})
  const elders=oldGrowth.map(([x,z])=>map.warp?map.warp(x,z):[x,z])
  function plant(x,z,kind,fringe=false,managed=false){
    if(z>map.shore(x)-.79||map.distance(x,z)<.69||map.track(x,z)<(managed?1.13:1.31))return false
    if(x>8.31&&x<16.27&&z>.02&&z<9.33)return false
    if(map.onBridge(x,z)||hypot(x+1.33,z+7.9)<5.6)return false
    if(towns.some(([u,v])=>hypot(x-u,z-v)<6.4))return false
    if(lots.some(([id,[u,v]])=>hypot(x-u,z-v)<(id==='market'?3.58:id==='inn'?3.22:managed?2.116:2.49)))return false
    if(elders.some(([u,v])=>hypot(x-u,z-v)<1.57))return false
    if(trees.some(t=>(t.x-x)**2+(t.z-z)**2<(managed?1.11:2.04)))return false
    const y=map.height(x,z)
    if(y<-.057||Math.abs(map.height(x+.21,z)-map.height(x-.21,z))>.354||Math.abs(map.height(x,z+.21)-map.height(x,z-.21))>.354)return false
    let family=-1
    for(let j=0;j<familySites.length;j++){
      const f=familySites[j],d=hypot(x-f[0],z-f[1])
      if(d<3.214)return false
      if(d<5.31)family=j
    }
    const species=kind===-1?(random()<.45?2:random()<.23?3:random()>.5?1:0):kind
    const h=(managed?.939:1)*(species===2?3.298:2.736)*(.72+random()*.47)*(fringe?1.09:z>4?.773:.91)
    const q=random(),age=q<.36?.46+random()*3.02:q<.73?3.71+random()*5.597:10+random()*19
    trees.push({x,y:y-.025,z,h,species,family,age,initial:managed?max(age,4.127+random()*12.164):age,delay:1.11+random()*1.98,
      mature:9.24+random()*5.36,lifespan:40.35+random()*44.5,tolerance:random(),bank:map.distance(x,z)<1.74,index:trees.length})
    return true
  }
  // Small mixed coppices are intentionally more densely planted than the
  // wildlife reserve. Each has enough mature timber to show selective felling.
  for(const [x,z] of [[-18.5,8],[19,-6],[18.5,8]]){
    let n=0
    for(let i=0;i<125&&n<7;i++){
      const a=random()*TAU, rad=.26+Math.sqrt(random())*(i<90?2.36:2.94)
      if(plant(x+sin(a)*rad,z+cos(a)*rad,n%3===1?1:2,false,true))n++
    }
  }
  const stands=[
    [-6.41,7.81,2.56,3,1],[-3.16,2.26,3.31,2,3],[5.513,5.032,2.139,3,0],[8.976,-4.472,3.62,4,2],
    [1.294,12.464,3.685,3,3],[11.533,11.839,2.291,4,1],[-14.467,8.234,4.151,6,2],
    [-13.58,-3.26,3.13,4,0],[14.485,-8.105,4.334,6,2],[17.532,8.171,3.215,6,0],
    [-20.71,5.483,5.276,7,-1],[22.569,3.87,5.22,6,-1],[1.615,-12.003,5.02,5,2]
  ]
  for(const [u,v,r,count,kind] of stands){
    let n=0
    for(let j=0;j<count*16&&n<count;j++){
      const angle=random()*TAU,rad=Math.sqrt(random())*r
      if(plant(u+sin(angle)*rad,v+cos(angle)*rad,kind))n++
    }
  }
  // A grazed perimeter remains open in the middle. Tree loss on its edge
  // reduces cover for the resident family until the saplings fill in.
  for(const [u,v] of familySites){
    const turn=random()*TAU
    for(let j=0;j<9;j++){
      const a=turn+TAU*j/9, r=3.54+random()*.973
      plant(u+sin(a)*r,v+cos(a)*r,-1,true)
    }
  }
  for(const [x,z] of towns)for(let j=0;j<12;j++){
    const a=(j+random()*.41)*TAU/12,rad=6.8+random()*2.52
    plant(x+sin(a)*rad,z+cos(a)*rad,-1,true)
  }
  for(const [x,z] of [[-21.7,-5],[21.3,6.8],[-8.6,-13],[6.9,-13.8]]){
    let n=0
    for(let i=0;i<64&&n<4;i++){
      const a=random()*TAU,rad=Math.sqrt(random())*3.23
      if(plant(x+sin(a)*rad,z+cos(a)*rad,n%3===0?1:2,false,true))n++
    }
  }
  return trees
}

function raise(tree,r,b,f) {
  const {x,y,z,h,species}=tree
  tree.trunkStart=b.p.length
  tree.leafStart=f.p.length
  const bark=species===2?'#4d3525':species===3?'#62422f':'#503b2b'
  b.pole(bark,x,y+h*.327,z,h*.033,h*.681,h*.033,r()*TAU,.01,.023)
  if(species===2){
    const light=.76+r()*.396
    for(let j=0;j<3;j++)for(let k=0;k<5;k++){
      const angle=k*TAU/5+j*1.707+r()*.18
      f.branch(2,x,y+h*(.079+j*.231),z,h*(.483-j*.095),h*(.519-j*.049),angle,.316+r()*.213-j*.082,light*(.702+j*.192))
    }
    for(let k=0;k<3;k++)f.branch(2,x,y+h*.702,z,h*.231,h*.339,k*2.096,.067,light*1.144)
  }else{
    const turn=r()*TAU,light=.818+r()*.214
    for(let j=0;j<6;j++){
      const angle=j*2.39996+turn,rad=h*(j<4?.178+r()*.094:.058+r()*.081)
      const u=x+sin(angle)*rad,v=z+cos(angle)*rad,k=y+h*(j<4?.514+r()*.09:.696+r()*.063)
      b.beam(bark,x,y+h*.246,z,u,k,v,h*.016)
      for(let m=0;m<4;m++){
        const pitch=.337+.447*r(),w=h*(.348+r()*.126)
        f.branch(species,u,k-h*.128,v,w,w*(.842+r()*.172),angle+m*1.579,pitch,light*(.715+r()*.563))
      }
    }
  }
  tree.trunkEnd=b.p.length
  tree.leafEnd=f.p.length
}

// The original full-grown positions never change. Update only the ranges
// occupied by a tree, scaling from its own roots rather than the map origin.
function layer(mesh,materials,mode,name) {
  mesh.name=name
  mesh.userData.dynamic=true
  mesh.geometry.computeBoundingSphere()
  mesh.geometry.boundingSphere.radius+=2
  const {position,color}=mesh.geometry.attributes
  position.setUsage(T.DynamicDrawUsage);color.setUsage(T.DynamicDrawUsage)
  materials?.apply(mesh.material,mode)
  return {mesh,position,color,base:position.array.slice(),pigment:color.array.slice()}
}
function grow(layer,tree,first,end,width,height,brightness,green,blue) {
  const p=layer.position.array, c=layer.color.array, a=layer.base,pigment=layer.pigment
  const {x,z,y}=tree
  for(let i=first;i<end;i+=3){
    p[i]=x+(a[i]-x)*width
    p[i+1]=y+(a[i+1]-y)*height
    p[i+2]=z+(a[i+2]-z)*width
    c[i]=pigment[i]*brightness
    c[i+1]=pigment[i+1]*green
    c[i+2]=pigment[i+2]*blue
  }
}
function embers(scene,count) {
  const geometry=new T.BufferGeometry()
  const position=new T.BufferAttribute(new Float32Array(count*3),3)
  geometry.setAttribute('position',position.setUsage(T.DynamicDrawUsage))
  geometry.setDrawRange(0,0)
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{clock:{value:0}},
    vertexShader:`
      uniform float clock;
      varying float fade;
      void main(){
        float seed=mod(float(gl_VertexID)*.61803399,1.);
        float v=fract(clock*(.74+seed*.41)+seed*11.);
        vec3 p=position+vec3(sin(seed*30.+v*4.)*.14,v*(.59+seed*.63),cos(18.*seed+v*2.)*.11);
        fade=1.-v;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp(377.*projectionMatrix[1][1]*(.27+fade*.72)/max(gl_Position.w,1.),1.5,22.);
      }`,
    fragmentShader:`
      varying float fade;
      void main(){
        float d=length(gl_PointCoord-vec2(.5));
        float a=(1.-smoothstep(.06,.49,d))*fade;
        gl_FragColor=vec4(1.,.165+fade*.28,.026,a);
      }`
  })
  const points=new T.Points(geometry,mat)
  points.name='Windblown embers'
  points.userData.dynamic=true
  points.frustumCulled=false
  points.visible=false
  scene.add(points)
  return points
}
export class Forest {
  constructor(scene,map,valley,town,materials){
    this.trees=nursery(map,town.seed)
    this.stats={trees:0,saplings:0,young:0,mature:0,charred:0,recovering:0,averageAge:0,oldest:0,cleared:0,fire:0}
    this.familyCover=new Float32Array(familySites.length)
    this.sites=new Uint8Array(familySites.length)
    this.clock=-1
    const r=rng(town.seed+':branching'),b=new Batch(),f=new Foliage(town.seed,true)
    f.texture=valley.canopy.material.map
    for(const tree of this.trees){
      raise(tree,r,b,f)
      if(tree.family>=0)this.sites[tree.family]++
    }
    this.wood=layer(b.mesh(),materials,'walls','Growing trunks')
    this.leaves=layer(f.mesh(),materials,'leaf','Young woodland')
    this.fire=embers(scene,this.trees.length*6)
    scene.add(this.wood.mesh,this.leaves.mesh)
    this.update(0,0,town)
  }
  update(time,dt,town){
    this.fire.material.uniforms.clock.value=time
    const eco=town.ecology||{},scars=eco.scars||[],day=town.time
    const clock=floor(day*24),latest=scars[scars.length-1]
    if(this.clock===clock&&this.scarCount===scars.length&&this.latest===latest&&this.flood===eco.flooded&&this.health===eco.forest&&this.smog===eco.pollution)return
    this.clock=clock;this.scarCount=scars.length;this.latest=latest;this.flood=eco.flooded
    this.health=eco.forest;this.smog=eco.pollution
    const health=clamp((eco.forest??100)/100),pollution=clamp((eco.pollution??0)/100)
    const records=eco.treeLosses||(eco.treeLosses={})
    const s=this.stats
    s.saplings=s.young=s.mature=s.charred=s.recovering=s.trees=s.oldest=s.cleared=s.fire=0
    this.familyCover.fill(0)
    let totalAge=0,flames=0
    const pos=this.fire.geometry.attributes.position
    for(const tree of this.trees){
      const {index,x,y,z,lifespan,tolerance}=tree
      if(this.cleared?.(x,z,.47)){
        grow(this.wood,tree,tree.trunkStart,tree.trunkEnd,0,0,1,1,1)
        grow(this.leaves,tree,tree.leafStart,tree.leafEnd,0,0,1,1,1)
        tree.stage='cleared';s.cleared++
        continue
      }
      let loss=records[index]
      for(const scar of scars){
        if(!Number.isFinite(scar.x)||!Number.isFinite(scar.z)||!Number.isFinite(scar.time)||scar.time>day||scar.time<=(loss?.time??-1))continue
        const radius=scar.radius??scar.r??1.9
        if((x-scar.x)**2+(z-scar.z)**2>radius*radius)continue
        const fire=/fire|dragon|burn|war|flame|scorch|lightning|ember|inferno/i.test(scar.kind||'')
        loss=records[index]={time:scar.time,fire}
      }
      const flooded=tree.bank&&!!eco.flooded
      const felled=tolerance<.75*(1-health)**1.31||(pollution>.67&&tolerance<.83*(pollution-.67))
      const lost=flooded||felled
      if(lost&&!loss?.held)loss=records[index]={time:day,held:true,fire:!!loss?.fire&&day-loss.time<.86}
      else if(!lost&&loss?.held)loss=records[index]={time:day}
      const since=loss?max(0,day-loss.time):Infinity
      const rest=tree.delay+(loss?.fire?1.87:0)
      const age=lost?-1:loss?(since-rest)%lifespan:(tree.initial+day)%lifespan
      const bare=age<0, burned=!!loss?.fire&&since<rest, lit=burned&&since<.86
      const relative=clamp(age/tree.mature)
      const falloff=1-smooth(lifespan-3.21,lifespan,age)
      const size=bare?0:(.098+.901*smooth(-.068,1.138,relative))*(.826+.174*health)*(.448+.552*falloff)
      const decay=bare?0:1-.374*pollution-.21*(1-health)
      tree.age=max(0,age)
      tree.stage=bare?(burned?'charred':'cleared'):relative<.357?'saplings':relative<1?'young':'mature'
      s[tree.stage]++
      if(!bare){
        totalAge+=age;s.trees++;s.oldest=max(s.oldest,age)
        if(loss&&since<rest+tree.mature)s.recovering++
      }
      if(tree.family>=0)this.familyCover[tree.family]+=size
      if(lit){
        s.fire++
        for(let j=0;j<6;j++)pos.setXYZ(flames++,x,y+.062,z)
      }
      const bark=burned?.176:bare?.579:.89+.109*size
      grow(this.wood,tree,tree.trunkStart,tree.trunkEnd,bare?.842:size**.853,bare?(burned?.426:.139):size,bark,bark,bark)
      grow(this.leaves,tree,tree.leafStart,tree.leafEnd,size*(.91+.09*relative),size,decay*(1+pollution*.336),decay*(1-pollution*.363),decay*(1-.32*pollution))
    }
    for(let i=0;i<this.familyCover.length;i++)this.familyCover[i]/=max(1,this.sites[i])
    s.averageAge=Math.round(totalAge/max(1,s.trees)*10)/10;s.oldest=floor(s.oldest)
    this.fire.geometry.setDrawRange(0,flames);this.fire.visible=flames>0
    if(flames)pos.needsUpdate=true
    this.wood.position.needsUpdate=this.wood.color.needsUpdate=true
    this.leaves.position.needsUpdate=this.leaves.color.needsUpdate=true
  }
  dispose(){
    for(const o of [this.wood.mesh,this.leaves.mesh,this.fire]){
      o.removeFromParent();o.geometry.dispose();o.material.dispose()
    }
  }
}
