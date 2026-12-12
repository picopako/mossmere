import * as T from 'three'
import { rng, TAU, clamp } from './geometry.js'
import { calendar } from './sim.js'

// The soil and fences live in valley.js. Each row here starts inside its
// matching ridge, so planting and harvesting never disturb the paths.
const plots = [
  [11.44, 2.97, 4.23, 3.02],
  [10.56, 7.41, 3.16, 2.38],
  [14.37, 7.49, 3.35, 2.56]
]
const { cos, sin, floor, PI } = Math
const pick = (range, random) => range[floor(random() * range.length)]
const green = [0x50832a,0x609631,0x728d27,0x82a536,0x457231]
const cabbage = [0x62833c,0x7c9e4d,0x80a944,0x719b45,0x84a845,0x64803e]
const petals = [0xf6cce0,0xe683ad,0xfdeac1,0xf5dbdf]
const wood = [0x694424,0x805230,0x815536,0x775332]

// Eight different sprays, each painted from curved culms, leaf blades,
// paired grains and fine awns. Crossed, bent pairs leave real gaps between
// the ears even when the camera moves down into the field.
function barleyAtlas(random) {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const ctx = c.getContext('2d')
  ctx.lineCap = 'round'
  function line(x,y,u,v,bend,width,color) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.quadraticCurveTo((x+u)/2+bend, (y+v)/2, u, v)
    ctx.stroke()
  }
  for(let tile=0;tile<8;tile++) {
    ctx.save()
    ctx.translate(tile%4*256, floor(tile/4)*512)
    ctx.beginPath();ctx.rect(2,2,252,510);ctx.clip()
    for(let i=0;i<15;i++){
      const x=25+random()*206, y=254+random()*172
      const s=random()>.5?1:-1
      const tip=x+s*(32+random()*66), h=y-40-random()*76
      ctx.fillStyle=pick(['#847128','#908032','#726428','#b39a37','#ab7c24','#b18f31'],random)
      ctx.beginPath();ctx.moveTo(x,514)
      ctx.quadraticCurveTo(x+7,y,tip,h)
      ctx.quadraticCurveTo(x+18,y+28,x+6,514)
      ctx.fill()
    }
    for(let i=0;i<9;i++){
      const x=17+i*27+random()*11, y=117+random()*113
      const lean=(x-128)*.23+(random()-.5)*43
      const bottom=123+(x-128)*.73
      const stem=pick(['#bd8c2f','#cc9e3a','#b78725','#e6b443','#c39c39'],random)
      line(bottom,513,x,y,-lean*.52,5.2,stem)
      line(bottom-1,513,x-1,y,-lean*.52,1.47,'#f8db79')
      for(let j=0;j<2;j++) {
        const dir=(i+j)%2?1:-1
        const u=(x+bottom)*.5+random()*13, v=265+random()*113
        const tip=u+dir*(31+random()*45)
        ctx.fillStyle=pick(['#97812a','#d39e2e','#b8922c','#e5b239','#8e7c23'],random)
        ctx.beginPath();ctx.moveTo(u,v+32)
        ctx.quadraticCurveTo(u+dir*11,v-67,tip,v-102)
        ctx.quadraticCurveTo(u+dir*22,v-65,u,v+32)
        ctx.fill()
      }
      ctx.save();ctx.translate(x,y);ctx.rotate(lean*.0031)
      const high=.74+random()*.43
      ctx.scale(.8+random()*.32,high)
      line(0,8,1,-82,2,8.2,'#bd8129')
      for(let j=0;j<8;j++) for(const d of [-1,1]) {
        const yy=-j*9.3+(d===1?3:0)
        const xx=d*(4.6-j*.33)
        const edge=xx+d*(4+random()*6)
        const height=yy-28-random()*24
        line(xx,yy-3,edge,height,d*1.2,1.26,'#ffdc79')
        ctx.save();ctx.translate(xx,yy);ctx.rotate(d*.435)
        ctx.beginPath();ctx.ellipse(0,0,4.73-j*.18,9.32-j*.25,0,0,TAU)
        ctx.fillStyle=pick(['#dc9c2d','#e8b23c','#f0c350','#d19425','#efb432','#df9b1c'],random)
        ctx.fill()
        line(-2,4,-2,-5,.51,2.14,'#ffe695')
        ctx.restore()
      }
      for(let j=-2;j<=2;j++)line(j,-61,j*4,-96-random()*16,j*1.45,1.29,'#ffe38c')
      ctx.restore()
    }
    ctx.restore()
  }
  const texture=new T.CanvasTexture(c)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=2
  return texture
}

function farmMaterial(uniforms, atlas) {
  const m=new T.MeshLambertMaterial({
    vertexColors:true, side:T.DoubleSide, map:atlas||null, alphaTest:atlas?.isTexture ? .225 : 0
  })
  m.customProgramCacheKey=()=>atlas?'ears-of-grain-v1':'kitchen-garden-v1'
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader=`
      varying vec3 plantPoint;
      varying vec2 sickle;
      attribute vec4 bed;
      attribute vec3 plant;
      uniform vec3 phases, grainTint;
      uniform float gust, bend, blessing, frost, fallColor;
      `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float phase = plant.x<.5 ? phases.x : plant.x<1.5 ? phases.y : phases.z;
      float age = fract(phase-bed.w);
      float cut = 1.-smoothstep(.974,1.,age);
      float harvest = smoothstep(.025,.525,age)*cut;
      float ripe = smoothstep(.235,.578,age)*cut;
      harvest = mix(harvest*(1.-frost*.951),1.,blessing);
      ripe = mix(ripe*(1.-frost),1.,blessing);
      float kind=plant.y;
      float wave=sin(bed.x*2.7+bed.z*.98-gust*1.84)+.42*sin(bed.z*5.5-bed.x*1.53-gust*2.501);
      vec3 delta=position-bed.xyz;
      float lift=.255+.745*harvest;
      plantPoint=position;
      sickle=vec2(0.,1.);
      if(kind<.5) {
        // Ripening cereal and a low row of stubble left after the sickle.
        sickle=vec2(delta.y,.286+.614*smoothstep(.115,.682,harvest));
        delta.y*=lift*(1.+.143*blessing);
        delta.xz*=.444+.556*harvest;
        vColor.xyz*=mix(vec3(.201,.781,.487),grainTint,ripe);
        vColor.xyz*=mix(.885,1.131,blessing);
        vColor.xyz=mix(vColor.xyz,vec3(.824,.887,1.),frost*(1.-blessing)*.67);
      } else if(kind<2.5) {
        // The beans climb their supports. The squash acquires its deep
        // russet colour only at the end of its growing season.
        delta*=.061+.939*harvest;
        if(kind>1.5){
          delta*=.65+.35*ripe;
          vColor.xyz=mix(vec3(.216,.369,.028),vColor.xyz,ripe);
        } else {
          vColor.xyz*=vec3(1.+.276*fallColor,1.-.12*fallColor,1.-.174*fallColor);
        }
        delta*=1.+.087*blessing;
        delta.y-=.079*frost*(1.-blessing);
        vColor.xyz=mix(vColor.xyz,vec3(.794,.825,.918),frost*(1.-blessing)*.57);
      } else if(kind>3.5) {
        float rime=frost*(1.-.96*blessing);
        float snowCover=smoothstep(.015,.066,delta.y)*rime;
        vColor.xyz=mix(vColor.xyz,vec3(.772,.867,.92)*(1.+.068*wave),snowCover);
        vColor.xyz*=1.-.291*harvest;
      }
      delta.x+=plant.z*bend*delta.y*delta.y*(.041+.135*wave);
      delta.z+=plant.z*bend*delta.y*delta.y*.057*cos(gust*1.69+bed.z*2.74+bed.x);
      transformed=bed.xyz+delta;
      `)
    // The two sides of a narrow blade both transmit the sun.
    shader.fragmentShader='varying vec3 plantPoint; varying vec2 sickle;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      if(sickle.x>sickle.y)discard;
      vec3 p=fract(plantPoint*vec3(157.43,228.13,277.46));
      p+=dot(p,p.yxz+46.362);
      float speck=fract((p.x+p.y)*p.z);
      diffuseColor.rgb*=.912+.163*speck;
    `).replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      if(!gl_FrontFacing)normal=-normal;
    `)
  }
  return m
}

// The whole harvest is two draws. A packed root and row index make sowing,
// wind and harvesting a vertex operation, with no per-plant work each frame.
function bedMesh() {
  const position=[],normal=[],colors=[],bed=[],plant=[],uv=[],indices=[]
  let origin=[0,0,0,0], tag=[0,0,0]
  const pigment=new T.Color()
  function at(x,y,z,offset,plot,kind,wind=0) {
    origin=[x,y,z,offset]
    tag=[plot,kind,wind]
  }
  function vertex(x,y,z,color,brightness=1,dx=0,dz=0,u=0,v=0) {
    const i=position.length/3
    position.push(x+origin[0],y+origin[1],z+origin[2])
    const d=Math.hypot(dx,1,dz)
    normal.push(dx/d,1/d,dz/d)
    pigment.set(color).multiplyScalar(brightness)
    colors.push(pigment.r,pigment.g,pigment.b)
    uv.push(u,v);bed.push(...origin);plant.push(...tag)
    return i
  }
  function quad(a,b,c,d){indices.push(a,b,c,a,c,d)}
  function tri(a,b,c){indices.push(a,b,c)}
  function finish(name,material) {
    const g=new T.BufferGeometry()
    for(const [key,array,size] of [['position',position,3],['normal',normal,3],['uv',uv,2],['color',colors,3],['bed',bed,4],['plant',plant,3]]){
      g.setAttribute(key,new T.Float32BufferAttribute(array,size))
    }
    g.setIndex(indices)
    const m=new T.Mesh(g,material)
    m.name=name;m.receiveShadow=true;m.userData.dynamic=true
    m.raycast=()=>{}
    return m
  }
  return {at,vertex,tri,quad,finish}
}

function grain(b,r) {
  const twist=r()*TAU, width=.288+r()*.096, height=.606+r()*.219
  const lean=(r()-.449)*.131
  for(let j=0;j<3;j++){
    const a=twist+PI*j/3+r()*.166, dx=cos(a),dz=sin(a)
    const tile=floor(r()*8), u=tile%4*.25, v=.5-floor(tile/4)*.5
    const h=height*(.88+r()*.161)
    const base=.674+.481*r()
    const row=(t,profile,shade)=>{
      const w=width*profile*.51
      const x=lean*t*t, z=sin(a*1.3)*.061*t*t
      const color=0xfffdf7
      const l=b.vertex(x-dx*w,h*t-.009,z-dz*w,color,base*shade,-.206*dx,-.206*dz,u+.001,v+.001+t*.498)
      const g=b.vertex(x+dx*w,h*t-.009,z+dz*w,color,(base+.071)*shade,.229*dx,.229*dz,u+.249,v+.001+t*.498)
      return [l,g]
    }
    const foot=row(0,.69,.405),neck=row(.597,.964,.82),tips=row(1,1,1.103)
    b.quad(foot[0],foot[1],neck[1],neck[0])
    b.quad(neck[0],neck[1],tips[1],tips[0])
  }
}

function leaf(b, angle, x,y,z, length, width, lift, color, curl) {
  const co=cos(angle), si=sin(angle)
  function section(t,w,h,bright){
    const u=x+co*length*t, v=z+si*length*t
    return [-1,0,1].map(s=>b.vertex(u+si*w*s,y+h-Math.abs(s)*width*.239,v-co*w*s,
      color,bright*(s===0?1.211:.943),co*t*.466+si*s*.729,si*t*.466-co*s*.729))
  }
  const base=b.vertex(x,y,z,color,.541)
  const near=section(.37,width*.823,lift*.54,.843)
  const far=section(.792,width,lift*.91+curl*.43,1.038)
  const tip=b.vertex(x+co*length,y+lift+curl,z+si*length,color,1.121,co,si)
  for(let j=0;j<2;j++){
    b.tri(base,near[j],near[j+1])
    b.quad(near[j],far[j],far[j+1],near[j+1])
    b.tri(far[j],tip,far[j+1])
  }
}
function rosette(b,r) {
  const spin=r()*TAU, size=.867+r()*.291
  for(let j=0;j<14;j++){
    const angle=spin+j*2.39996, k=j/13
    const tint=k>.78?pick([0x9db94e,0x94b549,0xa8be66],r):pick(cabbage,r)
    leaf(b,angle,0,.014+k*.096,0,(.223-.136*k)*size,.099-.023*k,.139+.007*k,tint,(k-.454)*.122)
  }
  // Pale inner leaves fold over one another around a tightly curled heart.
  const head=pick([0x85ae49,0x97b84c,0xa7c555,0x97af53],r)
  let last
  for(let j=0;j<5;j++){
    const a=PI*(j*.21-.30),rad=cos(a)*.099*size
    const section=[]
    for(let k=0;k<10;k++){
      const angle=spin+k*TAU/10+.111*j
      const f=k%2?1.074:.947
      section.push(b.vertex(rad*cos(angle)*f,.208+.108*sin(a)*size,rad*sin(angle)*f,head,
        (.833+j*.084)*(k%2?1:.827),cos(a)*cos(angle),cos(a)*sin(angle)))
    }
    if(last)for(let k=0;k<10;k++)b.quad(last[k],last[(k+1)%10],section[(k+1)%10],section[k])
    last=section
  }
}
function pumpkin(b,r,scale) {
  const color=pick([0xe47517,0xed8922,0xdf611a,0xe69832,0xcd6415],r)
  const radius=scale*(.148+r()*.035),bands=5,segments=16
  let prev
  for(let j=0;j<=bands;j++){
    const angle=(j/bands-.5)*PI, f=cos(angle), y=radius*(.805+sin(angle)*.834)
    const current=[]
    for(let i=0;i<segments;i++){
      const a=i*TAU/segments, ridge=i%2?1.07:.878
      const x=cos(a),z=sin(a)
      current.push(b.vertex(x*f*radius*ridge,y,z*f*radius*ridge,color,
        (.58+.556*j/bands)*(i%2?1.178:.896),x*f*1.54,z*f*1.54))
    }
    if(prev) for(let i=0;i<segments;i++) {
      const k=(i+1)%segments
      b.quad(prev[i],prev[k],current[k],current[i])
    }
    prev=current
  }
  stem(b,[0,radius*1.61,0],[.026,radius*1.94,.013],.017,0x5d6b27)
}
function stem(b,a,d,w,c) {
  for(let k=0;k<4;k++){
    const p=PI*k*.5,q=p+PI*.5
    const point=(pt,angle,r,s)=>b.vertex(pt[0]+cos(angle)*r,pt[1],pt[2]+sin(angle)*r,c,s,cos(angle),sin(angle))
    b.quad(point(a,p,w,.7),point(a,q,w,.8),point(d,q,w*.788,1.174),point(d,p,w*.788,.97))
  }
}
function kitchenGarden(b,r,x,y,z,w,d) {
  const h=.91+r()*.111
  // Peas and runner beans wind up two rows of hazel poles.
  const back=z-d*.5+.193
  for(let i=0;i<9;i++){
    const u=(i+.5)/9-.5, xx=x+u*(w-.071)
    const train=.082*u+.034*r()
    b.at(xx,y,back,train,1,3)
    stem(b,[0,0,0],[i%2 ? .036 : -.036,h+.09,0],.019,pick(wood,r))
    b.at(xx,y,back,train,1,1,.054)
    stem(b,[0,0,0],[.004,h,.03],.012,0x3e7122)
    for(let j=0;j<11;j++){
      const a=2.39*j+u*8.36
      const level=.069+h*(j/11)+.02*r()
      leaf(b,a,0,level,0,.147+r()*.061,.069,.045+r()*.091,pick(green,r),-.125)
      if(j%3===2) {
        const px=.089*cos(a),pz=.089*sin(a)
        for(let l=0;l<3;l++){
          leaf(b,l*TAU/3,px,level+.035,pz,.048,.03,.051,pick(petals,r),.006)
        }
      }
    }
  }
  b.at(x,y,back,0,1,3)
  for(const level of [.51,h-.044]){
    const a=b.vertex(-w*.48,level,-.013,0x8f6240), c=b.vertex(w*.48,level,-.013,0x8c6236)
    b.quad(a,c,b.vertex(w*.48,level+.038,-.013,0xa17a44),b.vertex(-w*.48,level+.038,-.013,0xa27b42))
    b.quad(a,c,b.vertex(w*.48,level,.025,0x88643a),b.vertex(-w*.48,level,.025,0x9d6b41))
  }
  const flip=r()>.5?1:-1
  for(let i=0;i<7;i++)for(let j=0;j<4;j++){
    const xx=x+((i+.5)/7-.5)*(w-.099)*flip+(r()-.5)*.061
    const zz=z-d*.5+.626+j*.456+(r()-.5)*.082
    const train=.079*(i/7-.5)+.04*r()
    b.at(xx,y,zz,train,1,1,.246)
    if(i<4)rosette(b,r)
    else {
      const a=r()*TAU
      for(let k=0;k<8;k++)leaf(b,a+k*2.39,0,.042,0,.224+r()*.073,.061+r()*.054,.109,pick(green,r),-.088)
      b.at(xx,y+.035,zz,train,1,2,0)
      pumpkin(b,r,.793+r()*.303)
    }
  }
}
function furrow(b,r,bedX,y,z,d,plot,track) {
  b.at(bedX,y-.013,z,track,plot,4)
  let prev
  const steps=Math.ceil(d/.254)
  for(let j=0;j<=steps;j++){
    const row=[]
    const v=(j/steps-.5)*d
    for(let k=-1;k<=1;k++){
      const shade=pick([0x865028,0x966037,0x81522e,0x91582d],r)
      row.push(b.vertex(k*(.102+r()*.019),k===0 ? .059+r()*.018 : .009+r()*.017,v,shade,k===0?1:.73,k*.76,0))
    }
    if(prev)for(let k=0;k<2;k++)b.quad(prev[k],row[k],row[k+1],prev[k+1])
    prev=row
  }
}
export class Crops {
  constructor(scene,map,town) {
    const random=rng('fields-'+town.seed), wheat=bedMesh(), greens=bedMesh()
    this.root=new T.Group()
    this.root.name='Barley and kitchen gardens'
    this.root.userData.dynamic=true
    this.uniforms={
      phases:{value:new T.Vector3()},
      grainTint:{value:new T.Vector3(1,1,1)},
      gust:{value:0},bend:{value:1},blessing:{value:0},frost:{value:0},fallColor:{value:0}
    }
    this.offsets=[.74+.04*random(),.677+.05*random(),.595+.091*random()]
    for(let i=0;i<plots.length;i++){
      const [x,z,w,d]=plots[i], y=map.height(x,z)+.128
      const rows=Math.ceil(w/.296)
      for(let j=0;j<rows;j++){
        const bedX=x+((j+.5)/rows-.5)*w
        const track=.117*((j+.5)/rows-.5)
        furrow(greens,random,bedX,y,z,d,i,track)
        if(i===1)continue
        const clusters=Math.ceil(d/.139)
        for(let k=0;k<clusters;k++){
          const xx=bedX+(random()-.5)*.071
          const zz=z-d*.5+(k+.5)/clusters*d+(random()-.5)*.059
          wheat.at(xx,y,zz,track+random()*.016+.009*k/clusters,i,0,.873+random()*.357)
          grain(wheat,random)
        }
      }
      if(i===1)kitchenGarden(greens,random,x,y,z,w,d)
    }
    const atlas=barleyAtlas(random)
    this.root.add(wheat.finish('Windblown barley',farmMaterial(this.uniforms,atlas)))
    this.root.add(greens.finish('Cabbages, climbing beans and squash',farmMaterial(this.uniforms)))
    scene.add(this.root)
    this.update(0,0,town)
  }
  update(t,dt,town) {
    const u=this.uniforms, days=town.time, season=calendar(town).season
    u.phases.value.set(days/6.24+this.offsets[0],days/4.89+this.offsets[1],days/7.14+this.offsets[2])
    u.gust.value=t
    u.bend.value=town.weather==='Storm'?1.937:town.weather==='Rain'?1.296:1
    u.fallColor.value=season==='Autumn'?1:0
    u.frost.value=season==='Winter'?1:0
    if(season==='Spring')u.grainTint.value.set(.967,1.06,.87)
    else if(season==='Summer')u.grainTint.value.set(1.13,.986,.82)
    else if(season==='Autumn')u.grainTint.value.set(1.08,.764,.647)
    else u.grainTint.value.set(.94,.908,.84)
    const active=town.harvestUntil>days?1:0
    u.blessing.value+=((dt<=0&&t===0)?1:clamp(1-Math.exp(-2.15*dt)))*(active-u.blessing.value)
  }
  dispose() {
    this.root.removeFromParent()
    for(const mesh of this.root.children) {
      mesh.geometry.dispose()
      mesh.material.map?.dispose()
      mesh.material.dispose()
    }
  }
}
