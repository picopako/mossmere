import * as T from 'three'
import {Batch, rng, clamp, vec, TAU, tint} from './geometry.js'
import {calendar} from './sim.js'

const {sin,cos,atan2,hypot,abs,max,min,exp} = Math
const signs = [-1,1]
const bone = 0xefe0bf, dark = 0x2b2020, jet = 0x190f16
const chestnut=0xac6036, fawn=0xbf7847, cinnamon=0xc64f1b
const round = new T.SphereGeometry(1,8,5)
const small = new T.SphereGeometry(1,6,4)
const limb = new T.CylinderGeometry(.61,1,1,6,1,true)
const up = vec(0,1,0)

// Each species shares one fitted mesh. Joint numbers identify the vertices
// belonging to its neck, face, brush and individual legs.
function animal(kind) {
  const m=new Batch(), joints=[]
  let part=0
  const joint=n=>{while(joints.length<m.p.length/3)joints.push(part);part=n}
  const body=(c,x,y,z,w,h,d,pitch=0,roll=0,form=round)=>m.shape(form,c,x,y,z,w,h,d,0,pitch,roll)
  const oval=(c,x,y,z,w,h,d,pitch=0,roll=0)=>body(c,x,y,z,w,h,d,pitch,roll,small)
  function taper(c,a,b,r){
    const axis=vec(...b).sub(vec(...a))
    const q=new T.Quaternion().setFromUnitVectors(up,axis.clone().normalize())
    m.add(limb,c,new T.Matrix4().compose(vec(...a).lerp(vec(...b),.5),q,vec(r,axis.length(),r)))
  }
  const sheep=kind==='sheep', fox=kind==='fox', stag=kind==='stag'
  const deer=!fox&&!sheep
  const coat=fox?cinnamon:sheep?0xffeecd:stag?0x90502a:chestnut
  const face=sheep?0x453832:coat
  const h=fox?.204:sheep?.295:.438
  const z=fox?.132:sheep?.163:.192
  const cx=fox?.072:sheep?.102:.091
  const head=fox?vec(0,.291,.242):sheep?vec(0,.403,.306):vec(0,.797,.399)
  const neck=vec(0,h,z), tail=vec(0,h+.047,-z-.058)
  const width=fox?.105:sheep?.177:.155
  const hip=fox?.117:sheep?.141:.164
  // Haunch, ribs, pale belly and shoulder taper into one silhouette.
  body(coat,0,h,0,width,hip,z+.14)
  body(tint(coat,.87),0,h+.016,-z*.78,width*.94,hip*.96,z*.84)
  body(coat,0,h+.008,z*.78,width*.95,hip*.96,z*.78)
  oval(fox?bone:0xe0b87b,0,h-hip*.55,.043,width*.85,hip*.51,z*1.18)
  if (deer) {
    oval(bone,0,h+.021,-.275,.091,.081,.047,.3)
    for(const side of signs){
      if(!stag) for(let i=0;i<7;i++) {
        const zz=-.193+i*.052, yy=h+.05+.029*sin(i*2.4)
        const xx=(.14-.025*(zz/.21)**2-.017*sin(i*2.4))*side
        m.dot(0xffe4ad,xx,yy,zz,.012,.014,.017)
      }
    }
  }
  if(sheep){
    // Overlapping curls give the fleece an uneven outline even in profile.
    for(let i=0;i<26;i++) {
      const a=i*2.39996,b=-.24+i*.0185
      const r=Math.sqrt(1-(b/.34)**2)
      oval([0xffefd3,0xf3dfbf,0xe9d2af][i%3],.131*r*cos(a),h+.04+.09*r*sin(a),b,.074,.067,.067)
    }
    oval(0xfdf0d3,0,.369,.132,.159,.124,.135)
  }
  joint(1)
  const neckLen=head.clone().sub(neck)
  body(face,0,(head.y+h)*.5,(head.z+z)*.5,width*.72,neckLen.length()*.59,width*.7,atan2(neckLen.z,neckLen.y))
  if(!sheep) oval(fox?bone:0xd4975f,0,h+neckLen.y*.37-.024,z+neckLen.z*.37+.054,width*.64,neckLen.length()*.42,width*.44,atan2(neckLen.z,neckLen.y))
  else oval(coat,0,.354,.227,.133,.127,.122,.54)
  if(sheep) {
    oval(0x8f3631,0,.362,.26,.11,.038,.078,.55)
    m.cyl(0xe8af42,0,.286,.317,.034,.045,.034)
    m.dot(0x8e5928,0,.262,.319,.017,.011,.017)
  }
  joint(2)
  const y=head.y, muzzle=head.z
  const w=fox?.086:sheep?.089:.103
  body(face,0,y,muzzle,w,w*1.04,w*1.25,.14)
  const length=fox?.121:sheep?.101:.154
  const slope=fox?.038:sheep?.077:.079
  oval(sheep?0x69594b:bone,0,y-slope*.91,muzzle+length*.62,w*.66,.045,length*.61,.31)
  oval(sheep?0x4b3d38:fox?0xe5762e:fawn,0,y-slope*.52,muzzle+length*.62,w*.61,.056,length*.64,sheep?.67:.39)
  oval(jet,0,y-slope+.01,muzzle+length+.013,.035,.023,.024,.23)
  for (const s of signs) {
    const eyeX=s*w*.832
    oval(fox?0xffe3bb:0xc19468,eyeX,y+.018,muzzle+w*.59,.019,.026,.029)
    oval(jet,eyeX*1.064,y+.016,muzzle+w*.62,.018,.018,.021)
    m.dot(0xffecca,eyeX*1.18,y+.021,muzzle+w*.731,.005,.006,.005)
    if(fox) {
      oval(bone,s*.07,y-.01,muzzle+.002,.035,.031,.078,-.065)
      m.dot(0x52261c,s*.061,y+.096,muzzle-.021,.05,.094,.042,-.05,-.19,-s*.29)
      m.dot(0xe68457,s*.061,y+.095,muzzle-.003,.032,.064,.032,-.05,-.18,-s*.29)
    } else if(sheep) {
      oval(0x43332d,s*.111,y+.016,muzzle-.03,.066,.027,.037,0,-.43*s)
      oval(0xaf7562,s*.12,y+.014,muzzle-.012,.042,.015,.026,0,-.43*s)
    } else {
      oval(face,s*.096,y+.067,muzzle-.044,.041,.102,.035,-.42,-s*.91)
      oval(0xc39578,s*.103,y+.076,muzzle-.022,.026,.071,.018,-.42,-s*.91)
      if(stag) {
        const a=[s*.047,y+.06,muzzle], b=[s*.099,y+.173,muzzle-.041]
        const c=[s*.179,y+.248,muzzle-.115], d=[s*.184,y+.34,muzzle-.16]
        taper(0x754f2c,a,b,.024); taper(0x996c40,b,c,.017)
        taper(0xe0ba7a,c,d,.012)
        taper(0xe0ba7a,b,[s*.115,y+.26,muzzle+.008],.012)
        taper(0xe0ba7a,c,[s*.22,y+.334,muzzle-.073],.011)
      }
    }
  }
  if(sheep)for(const s of [-1,0,1])oval(0xffefd3,s*.042,y+.072,muzzle-.009,.052,.036,.067)
  joint(3)
  if(fox) {
    body(0xa94015,0,h-.012,-.351,.076,.075,.191,-.27)
    body(0xe26221,0,h-.044,-.466,.083,.081,.157,-.24)
    oval(bone,0,h-.06,-.583,.058,.055,.098,.145)
  } else oval(sheep?bone:fawn,0,h+.031,-z-.121,.044,.047,.08,.36)
  for(const s of signs)for(const f of signs) {
    const x=cx*s, base=f*z
    joint(s*f>0?4:5)
    const knee=base+(f===1?.013:-.056)
    oval(coat,x,h*.76,base,.053,h*.361,.064,(f===1?1:-1)*.18)
    taper(sheep?0x46352c:coat,[x,h*.78,base],[x,h*.415,knee],fox?.028:.042)
    taper(fox||sheep?dark:0x83502e,[x,h*.43,knee],[x,.033,base-.006],fox?.019:.025)
    oval(dark,x,.028,base+.006,fox?.023:.03,.027,.042)
  }
  joint(0)
  const mesh=m.mesh()
  const geometry=mesh.geometry
  mesh.material.dispose()
  geometry.setAttribute('joint',new T.Float32BufferAttribute(joints,1))
  const style=new T.MeshLambertMaterial({vertexColors:true})
  style.customProgramCacheKey=()=> 'meadow-animal-v1'
  style.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{snout:{value:head},withers:{value:neck},rump:{value:tail}})
    shader.vertexShader=`
      attribute float joint;
      attribute vec4 movement;
      uniform vec3 snout, withers, rump;
      varying vec3 coatPoint;
      mat2 bend(float a) {
        float s=sin(a),c=cos(a);
        return mat2(c,s,-s,c);
      }
      vec3 poseAnimal(vec3 p,float point){
        float graze=movement.y;
        if(joint==1. || joint==2.){
          if(joint==2.){
            p-=snout*point;
            p.yz=bend(-graze*.48)*p.yz;
            p.xz=bend(movement.z)*p.xz;
            p+=snout*point;
          }
          p-=withers*point;
          p.yz=bend(graze)*p.yz;
          p+=withers*point;
        } else if(joint==3.){
          p-=rump*point;
          p.xz=bend(movement.w)*p.xz;
          p.yz=bend(movement.w*.36)*p.yz;
          p+=rump*point;
        } else if(joint>=4.){
          p.z-=point*sign(position.z)*withers.z;
          p.y-=point*withers.y*.87;
          p.yz=bend(movement.x*(joint==4.?1.:-1.))*p.yz;
          p.y+=point*withers.y*.87;
          p.z+=point*sign(position.z)*withers.z;
        }
        return p;
      }
    `+shader.vertexShader.replace('#include <beginnormal_vertex>',`
       #include <beginnormal_vertex>
       objectNormal=poseAnimal(objectNormal,0.);
    `).replace('#include <begin_vertex>',`
       #include <begin_vertex>
       coatPoint=position;
       transformed=poseAnimal(transformed,1.);
    `)
    shader.fragmentShader='varying vec3 coatPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 fiber=fract(coatPoint*vec3(96.,66.,88.));
      float stipple=fract(11.74*dot(fiber,vec3(.734,1.28,.45)));
      diffuseColor.rgb*=.84+.23*stipple+.15*min(1.,coatPoint.y*2.);
    `)
  }
  return {geometry,style}
}

// These centers match the six clearings in valley.js. A family uses one
// clearing, avoiding nearby roads and following the terrain under its feet.
const glades=[
  [-26,-4,'deer',4],[26,-3,'sheep',5],[29,2,'fox',2],
  [-29,1,'sheep',4],[12,-21,'deer',4],[-6,-20,'fox',2]
]

// The browsing patches use folded blades and low clover heads. All six
// clearings share one colored buffer, including the pollen and pale petals.
function meadow(map) {
  const r=rng(map.seed+':clover'), positions=[], colors=[], indices=[]
  const greens=[0x607e31,0x87a541,0x606524,0xb1be56,0x5e7e43]
  const petals=[0xfff3b8,0xfffbef,0xf8c03c,0xb194ce,0xffab71]
  const color=new T.Color()
  function point(x,y,z,c,k) {
    positions.push(x,y,z)
    color.setHex(c).multiplyScalar(k)
    colors.push(color.r,color.g,color.b)
  }
  for(const [ox,oz] of glades){
    for(let j=0;j<87;j++){
      const a=r()*TAU, d=.39+Math.sqrt(r())*3.32
      const x=ox+cos(a)*d,z=oz+sin(a)*d
      if(map.roadDist?.(x,z)<.85)continue
      const y=map.height(x,z)
      if(y<-.14)continue
      const green=greens[Math.floor(r()*greens.length)],flower=r()<.27
      const petal=petals[Math.floor(r()*petals.length)]
      for(let k=0;k<7;k++){
        const phi=2.4*k+a,dx=cos(phi),dz=sin(phi)
        const w=.012+.025*r(),s=.072+r()*.11,u=x+dx*.031,v=z+dz*.031
        const tipX=u+dx*s*.69,tipZ=v+dz*s*.69
        const base=positions.length/3
        point(u-dz*w,y-.024,v+dx*w,green,.48)
        point(u+dz*w,y-.024,v-dx*w,green,.54)
        point(tipX,y+s,tipZ,green,1.48)
        indices.push(base,base+1,base+2)
        if(flower&&k<3) {
          const b=positions.length/3
          point(tipX,y+s,tipZ,0xffc036,1)
          for(let n=0;n<5;n++){
            const angle=n*TAU/5
            point(tipX+.038*cos(angle),y+s+.015+.009*sin(phi+angle),tipZ+.038*sin(angle),petal,1.15)
            indices.push(b,b+1+(n+1)%5,b+1+n)
          }
        }
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  const patch=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  patch.name='Clover and meadow grasses'
  patch.receiveShadow=true
  return patch
}

function shadows(count){
  const g=new T.PlaneGeometry(1,1)
  g.rotateX(-Math.PI/2)
  const m=new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:`varying vec2 st;
      void main(){
        st=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 st;
      void main(){
        float opacity=.45*pow(max(0.,1.-dot(st,st)),2.);
        gl_FragColor=vec4(.018,.012,.009,opacity);
        #include <colorspace_fragment>
      }`
  })
  return new T.InstancedMesh(g,m,count)
}

const turn=(a,b)=>atan2(sin(b-a),cos(b-a))
const unit=new T.Object3D()
function hoofing(map,x,z){
  const h=map.height(x,z)
  const dx=map.height(x+.19,z)-map.height(x-.19,z)
  const dz=map.height(x,z+.19)-map.height(x,z-.19)
  return {h,dx:dx/.38,dz:dz/.38,slope:h<-0.22?100:hypot(dx,dz)/.38}
}

function herdMesh(family,count) {
  const {geometry,style}=animal(family)
  const inst=new T.InstancedMesh(geometry,style,count)
  inst.instanceMatrix.setUsage(T.DynamicDrawUsage)
  inst.name={fox:'Red foxes',stag:'Antlered stags',deer:'Hinds and fawns',sheep:'Meadow sheep'}[family]
  inst.receiveShadow=true
  geometry.setAttribute('movement',new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage))
  return inst
}

export class Fauna {
  constructor(scene,map,town){
    this.scene=scene
    this.map=map
    this.rand=rng(town.seed+':meadow')
    const r=this.rand
    const root=this.root=new T.Group()
    root.userData.dynamic=true
    root.name='Valley wildlife'
    scene.add(root)
    this.herds=[]
    this.animals=[]
    this.meshes={}
    const species={}
    for(const [x,z,family,count] of glades){
      const herd={x,z,family,members:[],alarm:0,tx:0,tz:0,lastAlarm:''}
      this.herds.push(herd)
      for (let j=0;j<count;j++){
        const kind=family==='deer' && j===0?'stag':family
        const small=j===count-1
        const a={kind,herd,small,x,z,yaw:r()*TAU,phase:r()*TAU,step:r()*TAU,moving:0,
          graze:0,target:null,wait:.28+r()*4.1,walk:0,shade:r(),scale:(small?.7:1)*(.91+.16*r())}
        this.pick(a,true,false)
        if(a.target){
          a.x=a.target.x;a.z=a.target.z
          a.target=null
        }
        a.feet=hoofing(map,a.x,a.z)
        herd.members.push(a)
        a.id=this.animals.length
        this.animals.push(a)
        a.index=species[kind]||0
        species[kind]=a.index+1
      }
    }
    for(const [kind,count] of Object.entries(species)) {
      const mesh=this.meshes[kind]=herdMesh(kind,count)
      root.add(mesh)
    }
    const shade=this.shade=shadows(this.animals.length)
    root.add(shade)
    this.batches=[...root.children]
    this.clover=meadow(map)
    root.add(this.clover)
    // The number of partitioned herds is small. A conservative sphere keeps
    // the instanced batches within the camera's reach as individuals roam.
    for(const mesh of this.batches) {
      mesh.boundingSphere=new T.Sphere(vec(0,2,-8),36)
      mesh.raycast=()=>{}
    }
    this.update(0,0,town)
  }
  pick(a,spawn,cold) {
    const {map,rand:r}=this,{herd}=a
    let best=Infinity, result=null
    const leader=herd.members[0],alarm=herd.alarm>0
    for(let i=0;i<(spawn?22:9);i++){
      const ang=r()*TAU
      const d=Math.sqrt(r())*(cold&&!alarm?1.35:1.83)
      let x=herd.x+sin(ang)*d, z=herd.z+cos(ang)*d
      if(a.small&&leader&&!alarm){
        x+=(leader.x-x)*.29
        z+=(leader.z-z)*.29
      }
      const feet=hoofing(map,x,z)
      if(feet.slope>10) continue
      const travel=hypot(a.x-x,a.z-z)
      let cost=feet.slope*1.38+r()*.36+max(0,.88-(map.roadDist?.(x,z)??10))*.86
      if(!spawn){
        if(travel<.23 || map.height((a.x+x)/2,(a.z+z)/2)<-.21)continue
        cost+=abs(travel-(alarm?1.77:a.kind==='fox'?1.14:.73))*.21
      }
      if(alarm) cost-=.85*((x-herd.x)*herd.tx+(z-herd.z)*herd.tz)
      for(const peer of herd.members){
        if(peer===a)continue
        const at=peer.target||peer
        cost+=max(0,.87-hypot(at.x-x,at.z-z))*5
        cost+=max(0,.7-hypot(peer.x-x,peer.z-z))*4
      }
      if(cost<best){best=cost;result={x,z}}
    }
    a.target=result
  }
  update(t,dt,town) {
    const {season,hour}=calendar(town)
    const winter=season==='Winter', autumn=season==='Autumn'
    const danger=town.monster||town.war
    const warning=danger?String(danger.id??danger.started??danger.name):''
    const night=hour<6||hour>=21
    const threat=town.monster&&this.scene.children.find(o=>o.userData.kind==='monster')?.position
    const wind=town.weather==='Storm'
    const step=clamp(dt,0,.15)
    if(this.season!==season){
      this.season=season
      this.clover.visible=!winter
      this.clover.material.color.set(autumn?0xffb45c:0xffffff)
      for(const a of this.animals){
        const hue=a.kind==='fox'?winter?0xffd6b8:0xffeee3:a.kind==='sheep'?0xfffcf2:winter?0xc2b8ae:autumn?0xffbd92:0xffe8ce
        const mesh=this.meshes[a.kind]
        mesh.setColorAt(a.index,tint(hue,.82+.35*a.shade))
        mesh.instanceColor.needsUpdate=true
      }
    }
    for(const herd of this.herds){
      const dx=herd.x-(threat?.x??0), dz=herd.z-(threat?.z??0)
      const proximity=hypot(dx,dz)
      const alert=!!danger&&(proximity<18 || town.war || town.monster?.species==='dragon')
      if(alert && herd.lastAlarm!==warning){
        herd.lastAlarm=warning
        herd.alarm=3.4+this.rand()*1.5
        herd.tx=dx/max(.01,proximity)
        herd.tz=dz/max(.01,proximity)
        for(const a of herd.members){a.wait=this.rand()*.28;a.target=null}
      }
      if(!danger)herd.lastAlarm=''
      herd.alarm=max(0,herd.alarm-step)
      const bolting=herd.alarm>0
      for(const a of herd.members){
        const fox=a.kind==='fox', sheep=a.kind==='sheep', phase=a.phase
        const rest=night!==fox
        if(!a.target){
          a.wait-=step
          if(a.wait<=0){
            this.pick(a,false,winter||wind)
            if(!a.target)a.wait=.73
          }
        }
        let stride=0
        if(a.target){
          let x=a.target.x-a.x,z=a.target.z-a.z
          const d=hypot(x,z)
          for(const b of herd.members){
            if(a===b)continue
            const gap=hypot(a.x-b.x,a.z-b.z)
            if(gap>=.67)continue
            const n=(.67-gap)*1.8/max(gap,.01)
            x+=(a.x-b.x)*n;z+=(a.z-b.z)*n
          }
          const delta=turn(a.yaw,atan2(x,z))
          const speed=bolting?(sheep?1.56:2.55):fox?.67:sheep?.25:.37
          a.yaw+=delta*min(1,step*(bolting?8:4.35))
          const pace=speed*max(0,cos(delta))*a.scale
          const dist=min(d,pace*step)
          const nx=a.x+sin(a.yaw)*dist,nz=a.z+cos(a.yaw)*dist
          const ground=hoofing(this.map,nx,nz)
          a.walk+=step
          let blocked=false
          for(const b of herd.members){
            if(b===a)continue
            const nextGap=hypot(nx-b.x,nz-b.z)
            if(nextGap<.275*(a.scale+b.scale)&&nextGap<hypot(a.x-b.x,a.z-b.z)){blocked=true;break}
          }
          if(blocked||d<.073||a.walk>(bolting?2.85:6.6)||ground.slope>max(.85,a.feet.slope+.04)||hypot(nx-herd.x,nz-herd.z)>2.03){
            a.target=null
            a.wait=blocked?.32+this.rand()*.45:(bolting?.57:fox?.98:1.5)+this.rand()*(bolting?.84:rest?7:3.1)
            a.walk=0
          } else {
            a.x=nx;a.z=nz;a.feet=ground
            stride=clamp(pace/(fox?.78:.46))
            a.step+=dist*(fox?17.2:sheep?14.6:11.64)/a.scale
          }
        }
        a.moving+=(stride-a.moving)*(1-exp(-step*8.5))
        const walk=a.moving
        const active=bolting||wind||town.monster&&proximity<12
        const head=active?0:!a.target&&(sin(t*(fox?1.94:.98)+phase)>-.59||sheep&&a.wait>2.8)?1:0
        a.graze+=(head-a.graze)*(1-exp(-step*(active?9:3.6)))
        const nod=a.graze*(fox?1.29:sheep?1.37:1.647)+.038*sin(3.7*t+phase)
        const scan=.26*sin(1.4*t+phase)+.13*sin(t*.56+phase)
        const twitch=sin(t*(fox?3.05:6.34)+phase)*(fox?.54:.32)*(.48+.52*walk)
        const legs=(bolting?.67:.42)*sin(a.step)*walk
        const mesh=this.meshes[a.kind], attr=mesh.geometry.attributes.movement
        attr.setXYZW(a.index,legs,nod,scan,twitch)
        const {h,dx,dz}=a.feet
        const ax=clamp(atan2(-(dx*sin(a.yaw)+dz*cos(a.yaw)),1),-.61,.61)
        const az=clamp(atan2(dx*cos(a.yaw)-dz*sin(a.yaw),1),-.6,.6)
        unit.rotation.set(ax,a.yaw,az,'YXZ')
        unit.position.set(a.x,h+.016,a.z)
        unit.scale.set(a.scale*.71,1,a.scale*.97)
        unit.updateMatrix()
        this.shade.setMatrixAt(a.id,unit.matrix)
        const bounce=(bolting?.073:.017)*walk*(1-cos(2*a.step))*.5
        const spring=!bolting&&fox&&a.target?max(0,sin((t+phase)*1.68))**28*.125:0
        unit.position.y=h-.008+bounce+spring+.004*sin(t*2.64+phase)
        unit.scale.setScalar(a.scale)
        unit.updateMatrix()
        mesh.setMatrixAt(a.index,unit.matrix)
      }
    }
    for(const mesh of this.batches){
      mesh.instanceMatrix.needsUpdate=true
      if(mesh!==this.shade)mesh.geometry.attributes.movement.needsUpdate=true
    }
  }
}
