import * as T from 'three'
import {Batch,clamp,rng,smooth,TAU,vec,tint} from './geometry.js'
const {sin,cos,max,min,abs,hypot,floor}=Math
const branch=(p,a,d,h)=>vec(p.x+sin(a)*d,p.y+h,p.z+cos(a)*d)
const pick=(r,list)=>list[floor(r()*list.length)]
const weddingBands=new T.TorusGeometry(.041,.008,5,18)
const varieties=[0xbe282a,0xdc5725,0x9f2031,0xed9c28,0x8ca52d]
const leaves=[0x3a6934,0x739739,0x87a936,0x416f36,0x669541,0x8dab42]
const bark=[0x764624,0x603f28,0x6c452d,0x6b432b]

// Reserve the same three sites even when the first or second tree is gone.
// Houses and future lots use the town plan. Score shade, footpaths, grade,
// forest and water independently of the order in which families are loaded.
function sites(world,id,building){
 const {map}=world,[cx,cz,yaw]=map.slots[id]||[building.position.x,building.position.z,building.rotation.y]
 const r=rng(map.seed+'|espalier|'+id),sample=[],chosen=[]
 const others=Object.entries(map.slots).filter(([key])=>key!==id)
 const groves=(world.forest?.trees||[]).filter(p=>abs(p.x-cx)<5.2&&abs(p.z-cz)<5.2)
 for(const dist of [2.53,2.87,3.19])for(let j=0;j<36;j++){
  const a=TAU*(j+.049*r())/36
  const u=sin(a)*dist,v=cos(a)*dist
  const x=cx+sin(a+yaw)*dist,z=cz+cos(a+yaw)*dist,y=map.height(x,z)
  const near=map.track?.(x,z)??2
  const coast=map.distance?.(x,z)??3
  const grade=abs(map.height(x+.25,z)-map.height(x-.25,z))+abs(map.height(x,z+.25)-map.height(x,z-.25))
  let cost=abs(dist-2.63)*1.4+max(0,.93-near)*13+max(0,.86-coast)*27+grade*11+max(0,-.12-y)*60
  cost+=max(0,.88-hypot(max(0,abs(u)-1.56),max(0,abs(v)-1.31)))*19
  cost+=v>0&&abs(u)<.81?6:0
  cost+=max(0,-v)*.58+.14*abs(u)+r()*.16
  for(const [key,[xx,zz]] of others){
   const clearance=key==='market'?3.31:key==='castle'?5.8:2.39
   cost+=max(0,clearance-hypot(xx-x,zz-z))*18
  }
  for(const o of groves)cost+=max(0,1.61-hypot(o.x-x,o.z-z))*6
  sample.push({x,y,z,cost,angle:a+yaw})
 }
 for(let n=0;n<3;n++){
  let best=Infinity,spot
  for(const p of sample){
   const score=p.cost+chosen.reduce((s,o)=>s+max(0,2.26-hypot(p.x-o.x,p.z-o.z))*24,0)
   if(score<best){best=score;spot=p}
  }
  chosen.push(spot)
 }
 return chosen
}
function vertex(b,p,c){
 b.p.push(p.x,p.y,p.z);b.c.push(c.r,c.g,c.b);b.n.push(0,1,0)
}
function bridge(b,k,m,n){
 for(let i=0;i<n;i++){
  const j=(i+1)%n
  b.i.push(k+i,k+j,m+i,k+j,m+j,m+i)
 }
}
// Unequal rings carried along a crooked centreline. The same longitudinal
// splits in the bark continue around each bend and into the swollen collars.
function limb(b,line,radii,r,paint,n=7){
 const grooves=Array.from({length:n},()=>.68+.49*r())
 const rot=r()*TAU,phase=r()*3
 let ref=vec(1,0,0),last
 for(let i=0;i<line.length;i++){
  const p=line[i],axis=line[min(i+1,line.length-1)].clone().sub(line[max(0,i-1)]).normalize()
  if(abs(axis.dot(ref))>.96)ref=vec(0,0,1)
  const cross=vec().crossVectors(axis,ref).normalize()
  ref=vec().crossVectors(cross,axis).normalize()
  const k=b.p.length/3
  for(let j=0;j<n;j++){
   const a=j*TAU/n+rot+.107*sin(phase+i*.69),d=radii[i]*(.83+.18*grooves[j]+.089*sin(3*a+.53*i))
   const point=p.clone().addScaledVector(ref,cos(a)*d).addScaledVector(cross,sin(a)*d)
   vertex(b,point,tint(paint,grooves[j]*(.72+.26*r()+.18*min(p.y,1))))
  }
  if(i)bridge(b,last,k,n)
  last=k
 }
}
function twig(b,p,a,size,r,paint){
 const q=branch(p,a,.31*size,(.044+.146*r())*size),end=branch(q,a+(r()-.5)*.85,.188*size,.19*size)
 limb(b,[p,q,end],[.024,.011,.003],r,paint,4)
 return end
}
function trunk(tree,key,material){
 const b=new Batch(),r=rng(key+'|bark'),tone=pick(r,bark),tips=[]
 const left=r()>.5?1:-1,tilt=(r()-.5)*.27
 const line=[vec(0,-.102,0),vec(.015,.083,0),vec(-.062*left,.23,.014),vec(-.071*left,.463,.059),vec(.034*left,.684,.063),vec(.085*left,.843,.016),vec(tilt,1.03,-.042),vec(tilt-.128*left,1.19,-.051),vec(tilt-.156*left,1.43,.021),vec(tilt,1.61,.054)]
 for(let i=0;i<7;i++){
  const a=TAU*i/7+r()*.35
  limb(b,[line[2],branch(line[1],a,.117,-.017),branch(line[1],a+.32*r(),.32+r()*.13,-.121)],[.071,.064,.009],r,tone)
 }
 limb(b,line.slice(0,4),[.162,.15,.112,.101],r,tone,12)
 b.cyl(0x9c673c,line[3].x,.461,line[3].z,.1,.008)
 b.cyl(0xdfb778,line[3].x,.467,line[3].z,.077,.006)
 b.cyl(0xc59562,line[3].x,.472,line[3].z,.054,.005)
 b.cyl(0xe4bb7c,line[3].x,.475,line[3].z,.049,.004)
 const ground=rng(key+'|understorey')
 for(let j=0;j<21;j++){
  const a=j*2.399,d=.19+ground()*.184,u=d*sin(a),v=d*cos(a)
  b.rock(tint(j%4?0x657941:0x8c805f,.68+ground()*.59),u,.022,v,.064,.027,.053,a)
  for(let i=0;i<4;i++)b.dot(pick(ground,leaves),u+.031*sin(i*1.7),.05,v+.031*cos(i*1.7),.016,.038+ground()*.069,.021,i*1.7,.53)
 }
 const stump=b.i.length
 limb(b,line.slice(3),[.109,.108,.086,.068,.061,.036,.014],r,tone,12)
 const crown=r()*TAU,pear=tree.species==='pear'
 for(let j=0;j<9;j++){
  const a=crown+2.39996*j+.25*r(),p=line[4+floor(j*.565)]
  const d=(.55+.31*r())*(pear?.76:1)*(1-j*.025),twist=(r()-.5)*1.61
  const elbow=branch(p,a,d*.4,.19+.14*r())
  const knuckle=branch(elbow,a+twist,d*.47,.043+r()*.155)
  const end=branch(knuckle,a+twist*.44,d*.24,.194+.134*r())
  limb(b,[p,elbow,knuckle,end],[.071-j*.0035,.046,.033,.009],r,tone)
  b.rock(tint(tone,.91),knuckle.x,knuckle.y,knuckle.z,.036,.039,.036)
  tips.push(end)
  for(let q=0;q<5;q++){
   const stem=q<2?elbow:q<4?knuckle:end
   const dir=a+(q%2?-1:1)*(.67+.84*r())
   tips.push(twig(b,stem,dir,.55+.41*r(),r,tone))
  }
 }
 // A knotted double ribbon below the first fork, and paired wedding rings.
 const p=line[4],dye=pick(r,[0xb43c39,0x1c7783,0xcb6a2b,0x824075])
 for(const sign of [-1,1]){
  const c=sign<0?dye:0xefcd85
  b.cyl(c,p.x,.674+sign*.021,p.z,.113,.037)
  b.puff(c,p.x+sign*.052,.665,p.z+.111,.066,.035,.023,0,0,sign*.39)
  b.box(c,p.x+.052*sign,.566,p.z+.119,.035,.196,.01,0,-.09,sign*.255)
  b.shape(weddingBands,0xfac35e,p.x+sign*.026,.614,p.z+.149,1)
 }
 const wood=b.mesh(material)
 wood.geometry.computeVertexNormals()
 wood.name='Twisted heartwood'
 return {wood,tips,stump,full:wood.geometry.index.count}
}
function leaf(b,p,a,length,w,lift,c){
 const k=b.p.length/3
 for(let j=0;j<=3;j++){
  const t=j/3,d=t*length
  const q=branch(p,a,d,lift*t+.037*sin(t*Math.PI))
  const width=j===0||j===3?.002:w
  for(const s of [-1,0,1]){
   const m=branch(q,a+Math.PI*.5,s*width,s===0?.01:-.004)
   vertex(b,m,tint(c,(s===0?1.28:s<0?.91:.7)*(.76+.38*t)))
  }
  if(j)for(let u=0;u<2;u++){
   const i=k+3*j+u
   b.i.push(i,i+1,i-3,i-3,i+1,i-2)
  }
 }
}
function bloom(b,p,a,r,hue){
 const s=.7+.47*r()
 for(let j=0;j<5;j++){
  const rot=a+j*TAU/5,base=b.p.length/3
  const mid=branch(p,rot,s*.036,s*.021)
  vertex(b,p,tint(hue,.74))
  for(let i=0;i<6;i++){
   const angle=rot-2.34+i*.936
   const q=branch(mid,angle,.026*s,.012*cos(angle-rot)*s)
   vertex(b,q,tint(i%2?hue:0xfff7de,.92+r()*.14))
   if(i)b.i.push(base,base+i,base+i+1)
  }
 }
 b.dot(0xe68c27,p.x,p.y+.018,p.z,.016,.018,.016)
 for(const i of [-1,1])b.dot(0xffcc4a,p.x+i*.011,p.y+.031,p.z,.006,.009,.006)
}
function fruit(b,p,pear,r,tone,unripe){
 const a=TAU*r(),q=branch(p,a,.031,-.096),radius=(.071+.031*r())*(unripe?.69:1)
 b.beam(0x5d391d,p.x,p.y,p.z,q.x,q.y+.025,q.z,.006)
 const shoulder=pear?[.065,.24,.39,.49,.78,1,.94,.61,.09]:[.11,.46,.8,.95,1,.88,.65,.39,.05]
 let prev
 for(let i=0;i<shoulder.length;i++){
  const k=b.p.length/3
  for(let j=0;j<12;j++){
   const angle=j*TAU/12,d=radius*shoulder[i]*(1+.053*sin(angle*5))
   const m=branch(q,angle,d,-i*radius*(pear?.273:.223)+(i===0?-.029:0))
   const blush=(.51+.45*cos(angle-a))*(1-.58*i/8)
   const c=new T.Color(tone).lerp(new T.Color(unripe?0xc3da51:pear?0xe18b30:0xffb238),blush*.72).multiplyScalar(.69+.25*r()+.25*blush)
   vertex(b,m,c)
  }
  if(i)bridge(b,prev,k,12)
  prev=k
 }
 b.dot(0x654123,q.x,q.y-radius*(pear?2.16:1.77),q.z,.012,.01,.012)
 for(let i=0;i<5;i++){
  const rot=a+r()*.91,d=radius*(.989+.047*sin(rot*5))
  b.dot(0xf7d785,q.x+d*sin(rot),q.y-radius*(.89+r()*.18),q.z+d*cos(rot),.0025)
 }
}
function canopy(tree,key,tips,mat){
 const b=new Batch(),seed=rng(key+'|paint'),pear=tree.species==='pear'
 const shade=pick(seed,pear?[0xf6fff0,0xfff4d7]:[0xffbbc5,0xffc3bb,0xf7d9ec])
 const rind=/^(Saffron|Golden|Honey|Lemon)/.test(tree.name)?0xe59722:pick(seed,pear?[0xb9af3b,0xd3bb43,0xa8b64b]:varieties)
 const colour=pick(seed,leaves),spring=tree.stage==='blossom',ripe=tree.stage==='fruit'
 for(const [i,p] of tips.entries()){
  const r=rng(key+'|sprig|'+i),angle=r()*TAU
  const density=spring?6:tree.stage==='sapling'?5:10
  for(let j=0;j<density;j++){
   const a=angle+j*2.399
   const dye=ripe&&r()<.38?pick(r,[0x9b8f24,0xd19039,0xa5842f]):r()<.53?colour:pick(r,leaves)
   const start=branch(p,a,.014*r(),.03*r()-.028)
   leaf(b,start,a,(.095+.114*r())*(spring?.78:1),.039+.037*r(),.19*r()-.091,dye)
  }
  if(spring){
   for(let j=0;j<3;j++){
    const a=angle+j*2.399,q=branch(p,a,.042+.057*r(),.019+.063*r())
    b.beam(0x638038,p.x,p.y,p.z,q.x,q.y,q.z,.0047)
    bloom(b,q,a,r,shade)
   }
  }
 }
 const marks=[b.i.length]
 if(ripe||tree.stage==='green'){
  const random=rng(key+'|harvest')
  const order=tips.map((p,i)=>({p,rank:random()+.14*p.z})).sort((a,b)=>b.rank-a.rank)
  for(const {p} of order.slice(0,Math.max(16,tree.fruit||0))){
   fruit(b,p,pear,random,ripe?rind:0x56942d,!ripe)
   marks.push(b.i.length)
  }
 }
 const mesh=b.mesh(mat,false)
 mesh.geometry.computeVertexNormals()
 mesh.name=spring?'Orchard blossom':ripe?'Ripening fruit':'Summer leaves'
 mesh.userData.crops=marks
 return mesh
}

export class HeirloomWorld{
 constructor(world){
  this.world=world
  this.entries=new Map()
  this.lots=new Map()
  this.clock={value:0}
  this.wind={value:0}
  this.bark=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  this.green=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x291d12,shininess:22})
  this.green.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{treeClock:this.clock,treeWind:this.wind})
   shader.vertexShader='uniform float treeClock,treeWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float phase=treeClock*2.1+modelMatrix[3].x*1.47+position.z*2.87;
    transformed.x+=treeWind*(.014*sin(phase)+.004*sin(phase*3.+position.x*6.));
    transformed.y+=.007*treeWind*sin(phase*1.66+position.x*5.);
   `)
  }
  this.green.customProgramCacheKey=()=>'orchard-leaf-1'
  if(world.town)this.update(0,world.town)
 }
 remove(id){
  const o=this.entries.get(id)
  if(!o)return
  o.removeFromParent()
  o.traverse(m=>m.geometry?.dispose())
  this.entries.delete(id)
 }
 update(time,town){
  this.clock.value=time;this.wind.value=clamp((town.climate?.today?.wind??15)/22,.36,1.85)
  const {world}=this,trees=town.orchard?.trees||[]
  let changed=false
  const seen=new Set()
  for(const tree of trees){
   const home=world.buildings.get(tree.homeId)
   if(!home)continue
   seen.add(tree.id)
   const key=town.seed+'|heirloom|'+tree.id+'|'+tree.species
   const slot=clamp(tree.slot||0,0,2)
   let root=this.entries.get(tree.id)
   if(root&&(root.userData.seed!==key||root.userData.homeId!==tree.homeId||root.userData.slot!==slot)){
    this.remove(tree.id);root=null
   }
   if(!root){
    if(!this.lots.has(tree.homeId))this.lots.set(tree.homeId,sites(world,tree.homeId,home))
    const lot=this.lots.get(tree.homeId)[slot]
    root=new T.Group()
    root.position.set(lot.x,lot.y-.008,lot.z)
    root.rotation.y=lot.angle
    root.name=tree.name
    root.userData={id:tree.id,kind:'fruit',key:'fruit:'+tree.id,dynamic:true,seed:key,homeId:tree.homeId,slot}
    root.treeForm=trunk(tree,key,this.bark)
    root.add(root.treeForm.wood)
    world.scene.add(root);this.entries.set(tree.id,root)
    changed=true
   }
   const form=root.treeForm,lost=tree.stage==='lost'
   const bearing=tree.stage==='fruit'||tree.stage==='green'
   if(form.stage!==tree.stage||bearing&&tree.fruit>=form.crown?.userData.crops.length){
    if(form.crown){form.crown.removeFromParent();form.crown.geometry.dispose();form.crown=null}
    form.wood.geometry.setDrawRange(0,lost?form.stump:form.full)
    if(!lost&&tree.stage!=='bare'){
     form.crown=canopy(tree,key,form.tips,this.green)
     root.add(form.crown)
    }
    form.stage=tree.stage
    root.userData.stage=tree.stage
    changed=true
   }
   if(bearing){
    const crops=form.crown.userData.crops
    const size=clamp(floor(tree.fruit||0),0,crops.length-1)
    form.crown.geometry.setDrawRange(0,crops[size])
   }
   const m=smooth(0,20,tree.age??0),height=.325+.676*m,width=.241+.759*m
   root.scale.set(width,height*(tree.species==='pear'?1.114:1),width)
   if(form.growth!==floor(m*11)){form.growth=floor(m*11);changed=true}
  }
  for(const id of this.entries.keys())if(!seen.has(id)){this.remove(id);changed=true}
  if(changed&&world.renderer?.shadowMap)world.renderer.shadowMap.needsUpdate=true
 }
 dispose(){
  for(const id of this.entries.keys())this.remove(id)
  this.lots.clear()
  this.bark.dispose();this.green.dispose()
 }
}
