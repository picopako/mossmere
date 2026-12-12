import * as T from 'three'
import {vec,tint,smooth,clamp,TAU} from './geometry.js'
const {sin,cos,abs,max,min,PI}=Math
const up=vec(0,1,0)
// These are the actual participants in the saved encounter. All motion is a
// function of the date, so a newly opened moment has a full wake immediately.
export function meeting(scene,town,d,clock){
  if(!d.airborne||!d.mounted)return null
  const visitor=d.duty==='threat'&&town.monster
  const boat=d.duty==='escort'&&town.harbour?.ships.find(s=>s.phase==='inbound')
  if(!visitor&&!boat)return null
  const row=visitor&&town.aerie.history.find(e=>e.aerieId===d.id&&e.time>=visitor.arrival&&
    ['A familiar shape below','Wide wings at the ford'].includes(e.title)&&e.text.includes(visitor.name))
  if(!row&&!boat)return null
  const age=boat?(town.time*12-town.tick)*4:clock-48*row.time
  if(age<0||age>(boat?4:10))return null
  const key=visitor?'monster':'ship:'+boat.id
  const actor=scene.children.find(o=>o.visible&&o.userData.key===key)
  if(!actor)return null
  const centre=actor.position.clone()
  const gentle=!!boat||row.title==='A familiar shape below'
  const weight=boat?sin(PI*age/4)**2:smooth(0,2.13,age)*(1-smooth(6.4,10,age))
  const bearing=Math.atan2(centre.x,centre.z+4.3)
  const radius=boat?9.4:8.35
  const angle=bearing+(boat?1.26:1.43)-.197*age
  const pos=vec(centre.x+sin(angle)*radius,centre.y+(boat?7.86:6.41)+.42*cos(age*.7),centre.z+cos(angle)*radius)
  const dir=vec(-cos(angle)-.36*sin(angle),-.13,sin(angle)-.36*cos(angle)).normalize()
  return {centre,weight,pos,dir,gentle,boat:!!boat,age}
}

// Expand line pairs in view space. The silk core, colour fringe, soft corona
// and the moving embers all share one small indexed buffer and a single draw.
function fireMaterial(){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`
      attribute vec3 along, dye;
      attribute vec2 breadth;
      varying vec3 pigment;
      varying float edge;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        vec2 axis=(modelViewMatrix*vec4(along,0.)).xy;
        view.xy+=breadth.x*vec2(-axis.y,axis.x)/max(.0001,length(axis));
        edge=breadth.y;
        pigment=dye;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying float edge;
      varying vec3 pigment;
      void main(){
        float u=abs(edge);
        float core=exp(-u*u*197.);
        float flame=exp(-u*u*23.);
        float halo=pow(max(0.,1.-u),2.);
        gl_FragColor=vec4(pigment*(1.52*core+.47*flame+.36*halo)+core*dot(pigment,vec3(.19)),1.);
      }`
  })
}
const ember=tint(0xff6c2c),ice=tint(0x43e9ff),sun=tint(0xffdf79),sea=tint(0xb8fff0)
export class Watchfire{
  constructor(scene,d){
    const g=this.geo=new T.BufferGeometry()
    const length=3150
    for(const [name,n] of [['position',3],['along',3],['breadth',2],['dye',3]]){
      const attr=new T.BufferAttribute(new Float32Array(length*n),n)
      attr.setUsage(T.DynamicDrawUsage)
      g.setAttribute(name,attr)
    }
    g.setIndex(new T.BufferAttribute(new Uint16Array(length*3),1).setUsage(T.DynamicDrawUsage))
    const mesh=this.mesh=new T.Mesh(g,fireMaterial())
    mesh.material.forceSinglePass=true
    mesh.frustumCulled=false;mesh.renderOrder=5;mesh.name=d.name+' · watchfire'
    mesh.raycast=()=>{}
    mesh.userData.dynamic=true
    mesh.visible=false
    this.silk=tint(d.palette[3])
    this.path=Array.from({length:108},()=>vec())
    scene.add(mesh)
  }
  trace(n,width,dye,energy,profile,curve){
    const {position,along,breadth,dye:color}=this.geo.attributes
    const path=this.path,idx=this.geo.index.array
    for(let i=0;i<=n;i++)curve(i/n,path[i])
    for(let i=0;i<=n;i++){
      const u=i/n,p=path[i],a=path[max(i-1,0)],b=path[min(i+1,n)]
      const q=profile(u),f=energy*q
      const j=this.count
      const radius=width*(.27+.73*q)
      for(let k=0;k<2;k++){
        position.setXYZ(j+k,p.x,p.y,p.z)
        along.setXYZ(j+k,b.x-a.x,b.y-a.y,b.z-a.z)
        color.setXYZ(j+k,dye.r*f,dye.g*f,dye.b*f)
        breadth.setXY(j+k,k?radius:-radius,k?1:-1)
      }
      if(i){
        idx[this.indices++]=j-2;idx[this.indices++]=j-1;idx[this.indices++]=j
        idx[this.indices++]=j;idx[this.indices++]=j-1;idx[this.indices++]=j+1
      }
      this.count+=2
    }
  }
  update(root,d,phase,clock,flight,dusk,encounter){
    this.mesh.visible=flight>.76
    if(!this.mesh.visible)return
    this.count=this.indices=0
    const t=clock,scale=root.scale.x,origin=root.position
    const active=['hunt','threat','guard','escort'].includes(d.duty)
    const gentle=encounter?.gentle,blue=gentle||(!encounter&&d.id==='moon')
    const main=blue?ice:ember,hot=blue?sea:sun
    const power=smooth(.76,.99,flight)*(.87+.33*dusk)
    const local=(p,x,y,z)=>p.set(x,y,z).multiplyScalar(scale).applyQuaternion(root.quaternion).add(origin)
    const taper=u=>(1-u)**1.34
    const tail=vec(),tip=vec()
    local(tail,.267+.29*sin(phase*.53-6.41),.2+.097*sin(phase*.57-5.87),-3.205)
    // Keep the two fine wing trails attached to the articulated wing tips.
    for(const side of [-1,1]){
      const angle=.023+.49*sin(phase-1.03)+.175*sin(phase*2-1.4)
      local(tip,side*(.222+3.338*cos(angle)-.147*sin(angle)),.08+3.338*sin(angle)+.147*cos(angle),-.196)
      const end=tip.clone()
      this.trace(24,active?.11:.065,active?hot:this.silk,power*(active?.74:.39),taper,(u,p)=>{
        local(p,side*(3.48-.35*u),.4*sin(phase-u*4),-.2-u*(active?5.45:3.1))
        p.lerp(end,1-u**.76)
        p.y+=.23*sin(8*u)*u
      })
    }
    const length=active?6.8:3.4
    const coil=(p,u,spin,k)=>{
      const a=10*u-2.78*t+spin,drift=.29*sin(u*5+t)*u
      local(p,.267+.29*sin(phase*.53-6.41)+u*u*1.24+drift+k*sin(a)*u,.2+.097*sin(phase*.57-5.87)+u*.29+k*cos(a)*u,-3.205-u*length)
    }
    for(let j=0;j<(active?4:2);j++){
      this.trace(36,(active?j?.18:.45:.083)*scale,j===0?main:j===1?hot:this.silk,power*(active?j?.94:1.25:.36),taper,(u,p)=>coil(p,u,j*TAU/3,j?.59:.09))
    }
    if(active){
      const spark=vec()
      for(let i=0;i<28;i++){
        const u=(i*.618+t*.71)%1
        coil(spark,u,13.7*i,.43+.39*cos(i))
        spark.y+=u*(.55+.36*sin(i*3.2))
        this.trace(2,.06,i%3?hot:main,power*(1-u)*1.6,x=>1-abs(x*2-1),(v,p)=>p.set(spark.x,spark.y+.082*v,spark.z+.032*v))
      }
    }
    if(encounter?.weight>.2)this.cast(root,phase,t,power,encounter,main,hot,local)
    this.geo.setDrawRange(0,this.indices)
    for(const attr of Object.values(this.geo.attributes))attr.needsUpdate=true
    this.geo.index.needsUpdate=true
  }
  cast(root,phase,t,power,meeting,main,hot,local){
    const {centre,gentle,boat,weight}=meeting
    const strength=power*smooth(.2,.94,weight)
    const start=local(vec(),.057*sin(phase*.24),.203+.04*sin(phase*.53),1.972)
    const end=centre.clone();end.y+=boat?3.16:1.64
    const across=vec().subVectors(end,start).cross(up).normalize()
    const control=local(vec(),0,.08,5.1)
    const low=end.clone().addScaledVector(across,1.07)
    low.y+=3.08
    const curve=new T.CubicBezierCurve3(start,control,low,end)
    const waver=(p,u,angle,radius)=>{
      curve.getPoint(u,p)
      const q=radius*sin(PI*u),a=15*u-t*4.3+angle
      p.addScaledVector(across,cos(a)*q)
      p.y+=sin(a)*q
    }
    for(let j=0;j<5;j++){
      this.trace(56,(j?.13:.47)*(gentle?.84:1),j===0?main:hot,strength*(j?.88:1.5),
        u=>.78+.16*sin(21*u-6*t+j),(u,p)=>waver(p,u,j*TAU/4,j?.31:.073))
    }
    const radius=boat?2.41:gentle?1.39:1.85
    for(let j=0;j<3;j++){
      this.trace(50,j?.116:.24,j?hot:main,strength*1.36,u=>sin(PI*u)**.49,(u,p)=>{
        const a=TAU*u*1.26+t*(.87+j*.11)+j*2.03,r=radius*(.74+.36*u+j*.11)
        p.set(centre.x+r*cos(a),centre.y+.22+.16*j+.75*u+sin(3*a)*.12,centre.z+r*sin(a))
      })
    }
    for(let i=0;i<64;i++){
      const u=(i*.618+t*.47)%1, p0=vec()
      if(i%2)waver(p0,u,i,.28+.52*abs(cos(i)))
      else {
        const a=i*2.395+t*.68
        const r=radius*(.24+.79*abs(sin(i*9.32)))
        p0.set(centre.x+r*cos(a),centre.y+.19+u*3.65,centre.z+r*sin(a))
      }
      this.trace(2,.099,i%3?hot:main,strength*2.2*sin(PI*u),x=>1-abs(2*x-1),(v,p)=>p.set(p0.x,p0.y+.14*v,p0.z+.039*v))
    }
  }
  dispose(){
    this.mesh.removeFromParent();this.geo.dispose();this.mesh.material.dispose()
  }
}
