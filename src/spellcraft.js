// The same works appear in the street and in close-up lessons. Every moving
// part is posed from its age, so a paused view can be inspected from any side.
import * as T from 'three'
import {Batch,vec,TAU,PI,rng,smooth} from './geometry.js'
import {shaft,hoop,disk,tip,brass,gold,bronze,ink,sphere,cup} from './insideKit.js'

const {sin,cos,pow,max,abs,sqrt}=Math
const sides=[-1,1]
function layer(parent,name,x=0,y=0,z=0){
 const g=new T.Group()
 g.name=name;g.position.set(x,y,z);parent.add(g)
 return g
}
function piece(parent,b,mat){
 const g=b.mesh(mat,false)
 g.receiveShadow=false
 parent.add(g)
 return g
}
// One draw call per moving cloud. Each element has its own starting phase,
// trajectory and orientation, rather than billboarding a flat sprite.
function drift(ctx,name,n,colors,move,round=false){
 const mesh=new T.InstancedMesh(round?new T.IcosahedronGeometry(1,0):new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),n)
 const data=Array.from({length:n},()=>[ctx.r(),ctx.r(),ctx.r(),ctx.r()])
 data.forEach((p,j)=>mesh.setColorAt(j,new T.Color(colors[Math.floor(p[2]*colors.length)])))
 mesh.name=name;mesh.frustumCulled=false;ctx.root.add(mesh)
 const o=new T.Object3D()
 ctx.steps.push((time,u,crest)=>{
  for(let j=0;j<n;j++){
   move(o,...data[j],time,u,crest)
   o.updateMatrix();mesh.setMatrixAt(j,o.matrix)
  }
  mesh.instanceMatrix.needsUpdate=true
 })
}
function stem(b,c,points,width){
 for(let i=1;i<points.length;i++)shaft(b,c,points[i-1],points[i],width)
}
function lightSeed(b,x,y,z,s,c=0xffffdf){
 b.dot(c,x,y,z,s*.82,s*.82,s*.82)
 b.dot(c,x,y,z,s*.22,s*2.95,s*.23)
 b.dot(c,x,y,z,s*1.92,s*.19,s*.2)
}
// A five-chimney brass lamp is lit from end to end. The little firebird
// takes its colouring from the copper, amber and milk glass below it.
function hearth(ctx){
 const {root,steps,metal,shine}=ctx
 const base=new Batch(),row=layer(root,'Singing lanterns')
 for(let i=0;i<5;i++){
  const q=i-2,x=.39*q,z=.218-.061*q*q,h=.37+abs(q)*.114
  disk(base,ink,x,.035,z,.156,.07);disk(base,brass,x,.082,z,.121,.048)
  disk(base,bronze,x,h/2,z,.048,h)
  for(const y of [.14,h-.058,h-.024])disk(base,gold,x,y,z,.079,.024)
  cup(base,0xb5702f,x,h,z,.155,.064)
  for(let j=0;j<6;j++){
   const a=TAU*j/6,X=x+.125*cos(a),Z=z+.125*sin(a)
   shaft(base,brass,[X,h+.04,Z],[X,h+.34,Z],.012)
   shaft(base,gold,[X,h+.34,Z],[x,h+.45,z],.013)
   if(j%2)base.puff(0xb64e29,X,h+.172,Z,.022,.043,.021)
  }
  hoop(base,bronze,x,h+.315,z,.139,.018,16,true)
  tip(base,0x8c4822,x,h+.373,z,.172,.134)
  tip(base,gold,x,h+.394,z,.153,.124)
  base.puff(brass,x,h+.466,z,.026,.058,.026)
  const wick=layer(row,'Wick '+(i+1),x,h+.057,z)
  const f=new Batch()
  f.cyl(0xe15c11,0,.127,0,.102,.252,.102)
  sphere(f,0xffb529,0,.117,0,.111,.115,.111)
  f.puff(0xfff2a2,0,.106,.035,.072,.097,.083)
  tip(f,0xffe273,.011,.173,.043,.073,.18)
  piece(wick,f,shine)
  const spark=new Batch()
  lightSeed(spark,0,.159,.138,.048,0xffeca0)
  piece(wick,spark,shine)
  steps.push((t,u)=>{
   const s=smooth(.08+i*.285,.47+i*.285,u)
   wick.scale.set(s,s*(.952+.057*sin(10*t+i)+.042*sin(17*t+q)),s)
  })
 }
 piece(row,base,metal)
 const bird=layer(root,'The coalbird'),plume=new Batch(),gilt=new Batch()
 const chest=0xe05519,cream=0xffecbb,red=0xb62920
 plume.puff(chest,0,.018,0,.146,.247,.15)
 plume.puff(cream,0,.026,.063,.094,.18,.103)
 plume.puff(chest,0,.212,.124,.129,.177,.128)
 plume.puff(chest,0,.326,.192,.146,.143,.141)
 plume.puff(cream,0,.293,.265,.117,.082,.068)
 for(const q of sides){
  plume.puff(0x381b18,.079*q,.35,.305,.032,.03,.028)
  sphere(gilt,cream,.076*q,.359,.331,.01)
  for(let i=0;i<3;i++)plume.rock(i?gold:red,q*(.014+i*.02),.459,.143-.047*i,.024,.119,.038,.05,-.73,q*.305)
 }
 plume.rock(0xe88424,0,.302,.351,.061,.045,.098)
 for(let j=-3;j<=3;j++){
  const l=.317-.03*abs(j)
  plume.rock(abs(j)%2?red:chest,j*.074,-l,-.12,.054,l,.045,0,.28,j*.264)
  gilt.rock(abs(j)%2?0xff7824:gold,j*.102,-l*1.45,-.147,.015,l*.52,.016,0,.29,j*.26)
 }
 piece(bird,plume,metal);piece(bird,gilt,shine)
 for(const q of sides){
  const wing=layer(bird,'Flight feathers',.103*q,.085,-.059)
  const feathers=new Batch(),edges=new Batch()
  for(let i=0;i<11;i++){
   const n=i/10,theta=-.89+1.13*n
   const x=q*(.27+.219*n),y=.024+.38*n-.23*(1-n),z=-.052+.015*i
   const l=.39-.095*n
   feathers.rock(i%2?chest:red,x,y,z,l,.076,.054,0,0,q*theta)
   feathers.rock(i%2?0xff8b18:0xfcac26,x*.87,y*.863,z+.028,l*.79,.057,.038,0,0,q*theta)
   edges.rock(i%2?cream:gold,x,y,z+.06,l*.864,.009,.009,0,0,q*theta)
   edges.rock(0xffce5d,x+q*l*.877*cos(theta),y+l*.877*sin(theta),z,.115,.045,.02,0,0,q*theta)
  }
  feathers.puff(0xc94418,.173*q,.082,.081,.213,.113,.067,0,0,q*.35)
  for(let i=0;i<6;i++)edges.dot(gold,(.075+.051*i)*q,.02+i*.02,.155,.026,.05,.017,0,0,q*.62)
  piece(wing,feathers,metal);piece(wing,edges,shine)
  steps.push(t=>{wing.rotation.y=-q*(.31+.447*cos(t*4));wing.rotation.z=q*(.032+.338*sin(t*4))})
 }
 steps.push((t,u,crest)=>{
  const open=smooth(1.04,2.32,u)*crest
  bird.scale.setScalar(.88*open)
  bird.position.set(.105*sin(t*1.42),.57+.846*open+.065*sin(t*4),-.044+.082*cos(t*1.45))
  bird.rotation.y=.38*sin(t*1.6)+.13
  bird.rotation.z=-.105*cos(t*2.05)
 })
 drift(ctx,'Drifting embers',116,[0xff7427,0xffd06b,0xffeac2],(o,a,b,c,d,t,u,crest)=>{
  const age=(t*(.335+c*.306)+b)%1
  const s=(.01+d*.016)*sin(PI*age)*smooth(a*1.32,a*1.32+.54,u)*(.34+.66*crest)
  o.position.set((a-.5)*1.69+age*.118*sin(7*age+TAU*c),.52+age*(1.11+.82*c),.21-.41*b+.24*sin(age*4+c))
  o.rotation.set(age*5,c,-.21+.83*sin(age*3+a*6))
  o.scale.set(.6*s,s*1.64,s*.5)
 })
}
// Vines emerge from separate joints in the paving. Petals open after their
// own stem has reached the bud, then the low plants remain after the bloom.
function green(ctx){
 const {root,r,steps,metal,shine}=ctx
 const leaves=[0x13463a,0x2a694b,0x398954,0x619645,0x8aab4c]
 const cluster=layer(root,'Living roots')
 const carpet=new Batch(),pollen=new Batch()
 for(let i=0;i<93;i++){
  const a=TAU*r(),rad=.25+sqrt(r())*.845
  const x=rad*sin(a),z=rad*.61*cos(a)
  carpet.rock(leaves[i%5],x,.074,z,.064,.05,.074+.13*r(),a,.42+r()*.48)
  if(i%3===0){
   const c=i%6?0xfffae4:0xffc9b3
   for(let j=0;j<5;j++)carpet.rock(c,x+.042*sin(j*TAU/5),.141,z+.042*cos(j*TAU/5),.039,.026,.062,j*TAU/5,.278)
   pollen.dot(gold,x,.165,z,.034)
  }
 }
 piece(cluster,carpet,metal);piece(cluster,pollen,shine)
 steps.push((t,u)=>cluster.scale.setScalar(.04+.96*smooth(.01,1.04,u)))
 for(let i=0;i<9;i++){
  const dir=i%2?1:-1
  const stalk=layer(root,'Vine '+(i+1)),b=new Batch(),lit=new Batch()
  const a=r()*TAU,delay=i*.108,h=i===0?1.73:1.58-.117*i+r()*.198
  const x=i===0?0:dir*(.24+.44*(i/8)+.066*r()),z=i<5?-.24+.061*i:.26+.14*r()
  const point=n=>[x*(.42+.58*n)+.128*sin(a+n*6.2),h*n,z+.171*n*cos(a+n*5.21)]
  for(let j=1;j<=18;j++){
   const n=j/18,v=point(n),q=dir*(j%4?1:-1)
   shaft(b,0x3b682e,point(n-1/18),v,.047*(1-n*.78))
   if(j%2===0&&j>1&&j<17&&r()>.22){
    const u=.098+.076*r(),w=r()*1.35
    b.rock(leaves[j%5],v[0]+q*u*.635,v[1]+u*.576,v[2],.059,u,.028,w,0,q*-.74)
    shaft(b,0xadcf65,v,[v[0]+q*u*1.21,v[1]+u*1.11,v[2]],.007)
    if(j%4===0)lit.puff(0xffce48,v[0]+.077*q,v[1]+.03,v[2]+.06,.026,.04,.03)
   }
  }
  piece(stalk,b,metal);piece(stalk,lit,shine)
  const bud=layer(stalk,'Porcelain anemone',...point(1))
  const ivory=new Batch(),eye=new Batch()
  for(let j=0;j<14;j++){
   const angle=TAU*j/7+(j>6?.34:0),w=j>6?.71:1
   ivory.puff(j>6?0xffedcd:j%2?0xfffcf3:0xf4ebde,.14*w*sin(angle),.138*w*cos(angle),.027*(j>6?1:-1),.091*w,.154*w,.037,0,.19,-angle)
  }
  ivory.puff(0xc97923,0,0,.056,.097,.099,.079)
  for(let j=0;j<19;j++){
   const angle=j*2.4,w=.023+.056*r()
   eye.dot(j%3?0xffd343:0xfffcce,w*sin(angle),w*cos(angle),.124-(j%5)*.003,.013,.013,.022)
  }
  piece(bud,ivory,metal);piece(bud,eye,shine)
  bud.rotation.set(-.44-.55*r(),(i===0?1:dir)*.45*r(),a)
  steps.push((t,u,crest)=>{
   const growth=smooth(.04+delay,1.52+delay,u)*(.2+.8*crest)
   stalk.scale.set(.24+.76*growth,max(.001,growth),.51+.49*growth)
   stalk.rotation.z=.059*sin(t*1.25+a)+.026*cos(t*.85+i)
   const open=smooth(1.08+delay,2.08+delay,u)*crest*(i===0?1.31:.84+.131*cos(i))
   bud.scale.set(open,open,.183+.825*open)
  })
 }
 drift(ctx,'Floating petals',87,[0xffefcb,0xf4ffbe,0xffdf98,0xcce972],(o,a,b,c,d,t,u,crest)=>{
  const n=(t*(.16+.173*c)+a)%1,angle=n*3.64+b*TAU
  const s=(.016+.031*d)*sin(PI*n)*crest*smooth(.53,2.08,u)
  const rad=.37+.69*b
  o.position.set(sin(angle)*rad,n*2.18,.056+.657*cos(angle))
  o.rotation.set(t*2.16+b*6,t*.776,b*5+angle)
  o.scale.set(s*.653,s*1.34,s*.337)
 })
}
// Two schools share a tradition of casting with water. One needs a handled
// drinking cup; a star reader needs a shallow silver mirror on three feet.
function vessel(ctx,mirror){
 const {root,metal,shine,steps}=ctx
 const b=new Batch(),g=new Batch(),s=mirror?.47:.163
 const col=mirror?0x70879b:0x166586
 disk(b,ink,0,.035,0,s*1.18,.07)
 disk(b,gold,0,.071,0,s*1.1,.02)
 disk(b,brass,0,.185,0,.073,.26)
 for(let j=0;j<3;j++){
  const a=TAU*j/3,d=s*.8
  const rail=(r,y)=>[sin(a)*r,y,cos(a)*r]
  stem(b,brass,[rail(d,.066),rail(d*.38,.187),rail(d,.392)],.022)
  sphere(b,gold,...rail(d,.082),.041)
 }
 disk(b,bronze,0,.31,0,s*.8,.07)
 cup(b,col,0,.323,0,s,.192)
 hoop(b,gold,0,.511,0,s,.018,28,true)
 if(!mirror)hoop(b,brass,.166,.421,0,.073,.013,18)
 for(let i=0;i<16;i++){
  const a=i*TAU/16
  b.dot(i%2?gold:0x85c8d0,.93*s*sin(a),.44,.93*s*cos(a),.024,.043,.024,a)
 }
 disk(g,mirror?0x2c2b62:0x4cc7db,0,.519,0,s*.88,.007)
 if(mirror){
  const sky=new Batch(),spin=layer(root,'Starlight on the water',0,.525,0)
  for(let i=0;i<38;i++){
   const a=i*2.4,rad=.034+.361*sqrt(i/38)
   const x=rad*sin(a),z=rad*cos(a)
   if(i%6===0)lightSeed(sky,x,.006,z,.016,0xf9eeac)
   else sky.dot(i%2?0xb397ff:0xb8d3ff,x,.004,z,.008)
  }
  for(let j=1;j<=2;j++)hoop(sky,j===1?0x7166af:0xbbc2ff,0,.001,0,.176*j,.004,36,true)
  piece(spin,sky,shine)
  steps.push((t,u,crest)=>{
   spin.rotation.y=t*.56
   spin.scale.setScalar(.26+.74*crest*smooth(.012,1.18,u))
  })
 }
 piece(root,b,metal);piece(root,g,shine)
}
function tide(ctx){
 const {root,steps,metal,shine}=ctx
 vessel(ctx,false)
 const ribbon=layer(root,'Crest of the tide',0,.521,0)
 const slices=56,sides=20,stride=sides+1,points=[],colors=[],faces=[]
 for(let i=0;i<=slices;i++)for(let j=0;j<=sides;j++){
  const a=TAU*j/sides
  points.push(0,0,0)
  const col=new T.Color(0x095b87).lerp(new T.Color(0x49e2ed),.35+.245*sin(3*a+.1*i)+.41*i/slices)
  if(j%4===0)col.lerp(new T.Color(0xd8ffff),.36)
  colors.push(col.r,col.g,col.b)
  if(i&&j){
   const k=i*stride+j
   faces.push(k-stride-1,k-1,k,k-stride-1,k,k-stride)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setIndex(faces)
 const glass=new T.MeshPhongMaterial({vertexColors:true,shininess:87,specular:0xabe8ee,emissive:0x043345,
  depthWrite:false,transparent:true,opacity:.82,side:T.DoubleSide})
 const curl=new T.Mesh(geo,glass)
 curl.name='Curling wave';curl.frustumCulled=false
 ribbon.add(curl)
 // A closed elliptical cross-section turns with the wave. Its centre and
 // radius both change as the water climbs, folds over, and falls into the cup.
 function path(o,n,a,t,w){
  const theta=-PI*.5-(6.28+.83*sin(t*1.9))*n
  const lift=.838+.109*sin(t*1.54),core=lift*(1-.814*n)
  const thick=(.076+.136*sin(n*PI))*(1-pow(n,6))*(.93+.084*cos(t*5-12*n+a*3))
  const radius=core+thick*cos(a)*w
  // The root sinks into the cup with its section horizontal, then bends
  // into the wave. There is no open pipe end above the water.
  const bend=smooth(0,.085,n)
  const x=(.112*n+cos(theta)*radius)*bend+thick*cos(a)*w*(1-bend)
  const y=lift+sin(theta)*radius-(1-bend)*(.068-thick*cos(a)*w)
  const z=sin(a)*thick*w*(1+1.15*n)+.114*sin(n*TAU+t*2)*n
  o.set(x,y,z)
 }
 const p=vec()
 steps.push((t,u,crest)=>{
  const raised=smooth(.03,1.94,u)*crest
  ribbon.visible=raised>.001
  if(!ribbon.visible)return
  ribbon.scale.set(.218+.782*raised,raised,raised)
  ribbon.rotation.y=.203+.248*cos(t*1.31)
  for(let i=0;i<=slices;i++)for(let j=0;j<=sides;j++){
   path(p,i/slices,TAU*j/sides,t,1)
   geo.attributes.position.setXYZ(i*stride+j,p.x,p.y,p.z)
  }
  geo.attributes.position.needsUpdate=true
  geo.computeVertexNormals()
 })
 const foam=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial(),124)
 const d=new T.Object3D()
 for(let j=0;j<foam.count;j++)foam.setColorAt(j,new T.Color(j%3?0xcfffff:0x6fecff))
 foam.name='Wavelets';foam.frustumCulled=false;ribbon.add(foam)
 steps.push(t=>{
  for(let j=0;j<foam.count;j++){
   const n=(j*.38197+t*.42)%1
   path(d.position,n,j*2.466+n*5,t,1.07)
   const size=(.014+.006*sin(j*46))*sin(PI*n)
   d.rotation.z=-n*6.38;d.scale.set(size*2.16,size*.751,size)
   d.updateMatrix();foam.setMatrixAt(j,d.matrix)
  }
  foam.instanceMatrix.needsUpdate=true
 })
 for(let i=0;i<2;i++){
  const koi=layer(ribbon,'Flying koi'),body=new Batch(),mark=new Batch()
  const orange=i?0xc6261d:0xe87321
  body.puff(0xfff3ce,0,0,0,.186,.092,.074)
  body.puff(orange,.097,.014,0,.098,.082,.069)
  body.puff(orange,-.098,.008,0,.077,.073,.068)
  for(const q of [-1,1]){
   body.puff(0x151e2b,.124,.027,q*.055,.016)
   mark.dot(0xffefdd,.129,.029,q*.068,.007)
   body.rock(0xffab58,-.017,-.03,q*.084,.078,.017,.039,q*.63)
  }
  body.rock(orange,-.058,.072,0,.075,.041,.013,0,0,-.4)
  piece(koi,body,metal);piece(koi,mark,shine)
  const fin=new Batch()
  for(const q of [-1,1])fin.rock(orange,-.054,.034*q,0,.079,.032,.014,0,0,-q*.6)
  const tail=piece(koi,fin,metal);tail.position.x=-.154
  steps.push(t=>{
   const a=t*(i?1.65:1.37)+i*PI
   koi.position.set(.793*sin(a),.616+.337*sin(a*2+1)+i*.192,.547*cos(a))
   koi.rotation.set(0,a,.44*cos(a*2+1),'YXZ')
   koi.scale.setScalar(i?.74:1);tail.rotation.y=.64*sin(t*11+i)
  })
 }
 drift(ctx,'Falling spray',91,[0xbfecff,0x4dc4f1,0xf1ffff],(o,a,b,c,d,t,u,crest)=>{
  const n=(t*(.46+.29*b)+d)%1,h=n*(1-n),k=(.011+.019*b)*sin(PI*n)*crest*smooth(.18,1.56,u)
  o.position.set(n*(a-.5)*2.04,.52+(4.59+c*2.09)*h-.452*n,sin(b*TAU)*n*.773)
  o.rotation.set(a,0,.19-.36*n);o.scale.set(k,k*(1+abs(.5-n)*2.75),k)
 },true)
}
function stars(ctx){
 const {root,steps,r,shine}=ctx
 vessel(ctx,true)
 const stag=layer(root,'The silver hart'),hide=new Batch(),night=new Batch(),stars=new Batch()
 const cloud=0x8473c5,violet=0x62489f,ice=0xcbeeff
 const silver=0xb5b2ff,blue=0x6c9bed,pearl=0xfff7cf
 // A faceted body inside the constellation. Separate legs keep the figure
 // readable even when the observer moves around the terrace.
 hide.puff(violet,.076,.012,0,.488,.184,.163)
 hide.rock(cloud,-.18,.022,0,.184,.185,.175)
 hide.puff(cloud,-.289,.171,0,.121,.288,.115,0,0,.423)
 hide.puff(blue,-.403,.408,0,.147,.112,.109,0,0,.133)
 hide.puff(ice,-.535,.381,0,.099,.061,.079,0,0,.27)
 hide.rock(0x3f3266,-.606,.404,0,.041,.038,.059)
 hide.rock(ice,.557,.104,0,.104,.05,.047,0,0,.52)
 for(const q of sides){
  const z=q*.101,angle=q*.26
  hide.rock(ice,-.299,.536,z,.044,.107,.026,-angle,0,-.618)
  sphere(stars,pearl,-.454,.433,z,.022)
  const fore=[[-.203,.026,z],[-.221+q*.032,-.16,z],[-.373+q*.091,-.251,z],[-.394+q*.116,-.406,z]]
  const hind=[[.382,.014,z],[.32,-.192,z],[.404+q*.073,-.292,z],[.506+q*.184,-.42,z]]
  for(const nodes of [fore,hind]){
   for(let i=0;i<3;i++)shaft(hide,i===0?cloud:silver,nodes[i],nodes[i+1],[.064,.039,.019][i])
   sphere(hide,silver,...nodes[1],.061)
   sphere(hide,silver,...nodes[2],.036)
   for(const point of nodes)night.puff(ice,...point,.021)
   stars.dot(0xffebba,...nodes.at(-1),.032,.038,.03)
  }
  const branch=[[-.387,.462,z*.49],[-.287,.623,z*1.18],[-.128,.705,z*1.59],[.018,.741,z*2.03],[.117,.891,z*2.2]]
  stem(night,gold,branch,.017)
  for(let i=1;i<4;i++){
   const [x,y,z]=branch[i],end=[x-.07,y+.126+.095*r(),z+q*.09]
   stem(night,0xffcc77,[branch[i],[x-.045,y+.088,z+.02*q],end],.012)
   lightSeed(stars,...end,.018,pearl)
  }
  lightSeed(stars,...branch.at(-1),.024,pearl)
  const chart=[[-.451,.41,z],[-.281,.21,z],[-.182,.026,z*1.65],[.046,.117,z*1.55],[.211,-.04,z*1.54],[.422,.03,z*1.22]]
  stem(night,ice,chart,.0063)
  for(const pt of chart)lightSeed(stars,...pt,.017,pearl)
  for(let j=0;j<21;j++)night.dot(silver,r()*.556-.14,r()*.198-.09,z*1.51,.004+r()*.01)
 }
 const veil=new T.MeshStandardMaterial({vertexColors:true,emissive:0x492d92,emissiveIntensity:.67,roughness:.38,metalness:.22})
 piece(stag,hide,veil);piece(stag,night,shine);piece(stag,stars,shine)
 const sphereOfStars=layer(root,'The sky in a bowl',0,1.25,0)
 const zodiac=new Batch()
 for(let i=0;i<6;i++){
  const a=i*TAU/6,lat=(i%3-1)*.73
  let last
  for(let j=0;j<4;j++){
   const theta=a+j*.19,phi=lat+(r()-.5)*.49
   const p=[sin(theta)*cos(phi),sin(phi),cos(theta)*cos(phi)*.695]
   if(last)shaft(zodiac,0x8879d1,last,p,.0048)
   lightSeed(zodiac,...p,.011+r()*.014,i%2?0xfde3a9:0xb8e9ff)
   last=p
  }
 }
 piece(sphereOfStars,zodiac,shine)
 steps.push((t,u,crest)=>{
  const rise=smooth(.51,2.19,u)*crest
  stag.scale.setScalar(.89*rise)
  stag.position.set(.024*sin(t*2),.53+rise*(.704+.045*cos(t*2.5)),0)
  stag.rotation.y=.46*sin(t*.93)+.124
  stag.rotation.z=-.081+.046*sin(2*t)
  const aperture=smooth(.108,1.895,u)*crest
  sphereOfStars.rotation.set(.108*sin(t),.23*t,.073*sin(.9*t))
  sphereOfStars.scale.setScalar(aperture)
 })
 drift(ctx,'Stardust',123,[0xf8f0ff,0x88c6ff,0xcc80ff,0xffd194],(o,a,b,c,d,t,u,crest)=>{
  const n=(a+.12*t+b*.044*t)%1
  const theta=n*6.282+TAU*b,rad=n*(.449+c*.672)
  const k=(.009+d*.013)*(.648+.352*sin(t*4+d*57))*sin(PI*n)*crest*smooth(.09,1.35,u)
  o.position.set(sin(theta)*rad,.518+n*1.79,cos(theta)*rad*.716)
  o.scale.set(k,k*1.75,k)
 })
}
const schools={Hearthsong:hearth,Tidecalling:tide,Greenweaving:green,Starlore:stars}

export function makeCraft(school,seed,loop=false){
 if(!Object.hasOwn(schools,school))return null
 const root=new T.Group(),steps=[],r=rng(seed+'#'+school)
 root.name=school;root.userData.dynamic=true
 const metal=new T.MeshStandardMaterial({vertexColors:true,metalness:.184,roughness:.53,emissive:0x311505,emissiveIntensity:.096})
 const shine=new T.MeshBasicMaterial({vertexColors:true})
 schools[school]({root,steps,r,metal,shine})
 root.traverse(o=>{o.raycast=()=>{}})
 const effect={root,school,age:0,duration:loop?Infinity:27,
  update(age){
   effect.age=max(0,age)
   // In the street, linger as a flowerbed, a row of lit lamps or an
   // enchanted vessel. In the theatre the apprentice can try once more.
   const u=loop?(effect.age+.4)%10.1:effect.age
   const crest=1-smooth(6.74,9.17,u)
   const scale=loop?1:smooth(-.16,.58,u)*(1-smooth(23,27,u))
   root.visible=scale>.0001
   root.scale.setScalar(scale)
   for(const pose of steps)pose(effect.age,u,crest)
  },
  dispose(){
   root.removeFromParent()
   const materials=new Set([metal,shine])
   root.traverse(o=>{
    if(o.isInstancedMesh)o.dispose()
    if(o.geometry)o.geometry.dispose()
    if(o.material)materials.add(o.material)
   })
   for(const mat of materials)mat.dispose()
  }
 }
 effect.update(0)
 return effect
}
