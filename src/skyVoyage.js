// The observatory, four chase lenses and town all look at these same models.
// The hull, saddle and permanent pier are stable targets across renovations.
import * as T from 'three'
import {vec,clamp,rng,TAU} from './geometry.js'
import {SkyWhale} from './skyWhale.js'
import {SkyCity} from './skyCity.js'
import {SkyHarbor,CloudFerry} from './skyHarbor.js'
import {skyStatus} from './skyLife.js'
import {flightPlan,positions,flightViews} from './skyRoute.js'
import {Shoal} from './cloudShoal.js'

const {sin,cos,PI}=Math
function anchor(parent,id){
  const m=new T.Group()
  m.userData={id,key:id,kind:id}
  parent.add(m)
  return m
}

function drifters(seed){
  const r=rng(seed+':milkweed')
  const geo=new T.BufferGeometry(),points=[],colors=[]
  const ink=new T.Color()
  for(let i=0;i<256;i++){
    const a=r()*TAU,d=1.1+1.6*r(),length=r()
    points.push(cos(a)*d*(1+length),.9+sin(a)*d-3*length,-length*9.3)
    ink.setHex(r()<.6?0xffd381:0xa4ffe8)
    colors.push(ink.r,ink.g,ink.b)
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const mat=new T.ShaderMaterial({
    uniforms:{t:{value:0},glow:{value:0}},transparent:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float t,glow;
      varying vec4 tint;
      void main(){
        vec3 p=position;
        float a=fract(-p.z/9.3+t*.113);
        float f=sin(a*3.14159);
        p.z=1.9-a*11.4;
        p.y+=.32*sin(t+p.x*3.)-a*.7;
        p.x+=.87*cos(p.z*.74+p.x+t*.6);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((projectionMatrix[2][3]==0.?48.*projectionMatrix[1][1]:52./(-mv.z))*(.68+.67*f),1.3,14.);
        tint=vec4(color,f*f*(.25+glow*.71)*(.7+.29*sin(t*2.+p.x*8.)));
      }`,
    fragmentShader:`
      varying vec4 tint;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float k=max(0.,1.-dot(q,q));
        gl_FragColor=vec4(tint.rgb,tint.a*k*k);
      }`})
  const out=new T.Points(geo,mat)
  out.frustumCulled=false
  return out
}

export class SkyVoyage{
  constructor(world){
    this.world=world
    const {town,scene}=world,seed=town.seed
    this.plan=flightPlan(seed)
    this.root=new T.Group()
    scene.add(this.root)
    this.elder=anchor(this.root,'whale')
    this.baby=anchor(this.root,'calf')
    this.pier=anchor(this.root,'skyport')
    this.boat=anchor(this.root,'airship')
    this.city=anchor(this.elder,'skycity')
    this.targets=[this.elder,this.baby,this.pier,this.boat]
    this.anchors=new Map([...this.targets,this.city].map(o=>[o.userData.key,o]))
    this.mother=new SkyWhale(seed,'elder')
    this.ship=new CloudFerry(seed)
    this.dust=drifters(seed)
    this.formation=new Shoal(seed)
    this.elder.add(this.mother.root,this.formation.root,this.dust)
    this.boat.add(this.ship.root)
    this.update(0,town,0)
  }
  refit(status){
    const seed=this.world.town.seed
    if(this.stage!==status.city){
      this.deck?.dispose()
      this.deck=new SkyCity(seed,status.city)
      this.city.add(this.deck.root)
      this.stage=status.city;this.visited=-1
    }
    if(this.rank!==status.port){
      this.port?.dispose()
      this.port=new SkyHarbor(seed,status.port)
      this.pier.add(this.port.root)
      this.rank=status.port
    }
    if(!this.young&&status.calf){
      this.young=new SkyWhale(seed,'calf')
      this.baby.add(this.young.root)
    }
  }
  update(clock,town,night){
    const state=this.state=skyStatus(town)
    this.refit(state)
    if(this.visited!==town.tick){
      this.deck.dedications?.(town)
      this.visited=town.tick
    }
    const pose=this.pose=positions(this.plan,state,town.time,clock)
    const {whale,port,baby,bearing,yaw,ferry,heading}=pose
    this.elder.visible=this.city.visible=state.active
    this.baby.visible=pose.calf
    if(state.active){
      this.elder.position.copy(whale)
      this.elder.rotation.set(.029*sin(clock*.81),yaw,.038*sin(clock*.62),'YXZ')
      this.mother.update(clock,night)
      this.deck.update(clock,night)
      this.formation.update(clock,night)
      this.dust.material.uniforms.t.value=clock
      this.dust.material.uniforms.glow.value=night
    }
    if(pose.calf){
      this.baby.position.copy(baby)
      this.baby.rotation.set(.094*sin(clock*1.41),yaw+.23*cos(clock*.69),.13*cos(clock*1.14),'YXZ')
      this.baby.scale.setScalar(.39+.079*Math.min(state.calfStage-1,3))
      this.young.update(clock*1.27+24,night)
    }
    this.pier.position.copy(port)
    this.pier.rotation.y=bearing
    this.port.update(clock,night)
    this.boat.position.copy(ferry)
    this.boat.rotation.set(.03*sin(clock*1.1),heading,.04*sin(clock*1.17),'YXZ')
    this.ship.update(clock,night)
    const tracking=this.world.orbit.tracking
    if(tracking&&!tracking.visible&&this.anchors.has(tracking.userData.key))this.world.orbit.reset()
  }
  available(){
    const {active,calf}=this.state
    return flightViews.filter(s=>s.id!=='cloudwatch'&&(active||s.id==='mooring'||s.id==='cloudwake')&&(s.id!=='firstflight'||calf))
  }
  look(v){
    const {camera:c}=v
    let id=v.site.id
    if(!this.state.active&&['whalesong','firstflight','skygarden'].includes(id))id='mooring'
    if(id==='firstflight'&&!this.baby.visible)id='whalesong'
    const t=this.world.visualTime,{whale,yaw,port,ferry,baby}=this.pose
    const story=this.world.town.sky
    const aim=vec()
    let angle=0,elevation=.28,radius=15
    switch(id){
      case 'cloudwatch':
        aim.set(1,10,-3)
        radius=42;angle=-.064;elevation=.381
        break
      case 'skygarden':
        aim.copy(whale);aim.y+=2.18
        angle=yaw-.86+.34*sin(t*.121)
        radius=5.19;elevation=.364
        break
      case 'cloudwake':
        aim.copy(ferry);aim.y+=.61
        angle=.73+.23*cos(t*.14)
        elevation=.32+.11*cos(t*.19)
        radius=5.69
        break
      case 'mooring':
        aim.copy(port);aim.y+=.65
        radius=11.59;angle=.46+.31*sin(t*.14);elevation=.318
        break
      case 'firstflight':
        aim.lerpVectors(baby,whale,.31)
        radius=12.95;angle=yaw+1.265+.151*sin(t*.209);elevation=.256
        break
      default:
        aim.copy(whale);aim.y+=.64
        radius=14.09;angle=yaw-1.148+.238*sin(t*.133);elevation=.245+.121*cos(t*.17)
    }
    v.customName=({whalesong:story.name,firstflight:story.childName,cloudwake:story.ship})[id]||flightViews.find(s=>s.id===id).name
    const a=angle+v.yaw, e=clamp(elevation+v.tilt,-.49,1.34)
    const r=radius*Math.max(1,(id==='cloudwatch'?1.55:.703)/c.aspect)
    c.position.set(cos(e)*sin(a),sin(e),cos(e)*cos(a)).multiplyScalar(r).add(aim)
    c.lookAt(aim);v.position.copy(c.position)
    v.direction.subVectors(aim,c.position).normalize()
    v.distance=r
  }
}
