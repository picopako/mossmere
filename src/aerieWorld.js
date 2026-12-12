import * as T from 'three'
import {Batch,vec,TAU,tint,rng,smooth} from './geometry.js'
import {wyvern} from './aerieModel.js'
import {meeting,Watchfire} from './aerieFire.js'
import {ensureAerie} from './aerie.js'
const {sin,cos,PI,atan2,hypot}=Math
const slate=0x2f4251,oak=0x644129,copper=0xac7042,gilt=0xf0ba64,silver=0xf3dca8
function spire(seed){
  const rand=rng(seed+'aerie'),b=new Batch(),glow=new Batch()
  const c=0x857668
  const disc=(color,y,r,h)=>b.cyl(color,0,y,0,r,h,r,PI/8)
  for(let y=-2.14;y<4.08;y+=.21){
    const rad=.86+Math.max(0,1.08-y)*.114
    disc(tint(c,.74+rand()*.21),y,rad,.221)
    for(let j=0;j<8;j++){
      const a=j*PI/4,s=sin(a),q=cos(a)
      for(const k of [-1,1]){
        const x=s*rad*.918+q*k*.19*rad,z=q*rad*.918-s*k*.19*rad
        b.box(tint(c,.81+rand()*.54),x,y,z,rad*.367,.194,.065,a)
      }
    }
  }
  for(let j=0;j<8;j++){
    const a=j*PI/4,s=sin(a),q=cos(a)
    const post=(col,r,y,w,h,d)=>b.box(col,s*r,y,q*r,w,h,d,a)
    post(slate,.846,2.7,.462,1.354,.099)
    post(0x2b2725,.906,2.691,.32,1.08,.087)
    glow.box(0xffaf53,s*.959,2.68,q*.959,.189,.871,.048,a)
    post(oak,1.019,2.734,.044,.96,.062)
    for(const v of [2.44,2.823])post(oak,1.018,v,.236,.04,.07)
    post(copper,.986,2.08,.49,.114,.21)
    const x=sin(a+PI/8),z=cos(a+PI/8)
    b.box(slate,x*.877,1.489,z*.877,.172,4.371,.262,a+PI/8)
    b.beam(oak,x*.904,2.963,z*.904,x*1.65,4.002,z*1.65,.105)
    b.beam(copper,x*.904,3.606,z*.904,x*1.72,3.945,z*1.72,.089)
    b.cyl(gilt,x*1.72,4.215,z*1.72,.073,.68,.073)
    glow.puff(0xffce73,x*1.72,4.59,z*1.72,.078,.134,.078)
    b.beam(gilt,x*1.72,4.395,z*1.72,sin(a+3*PI/8)*1.72,4.395,cos(a+3*PI/8)*1.72,.025)
  }
  for(const [y,r,h,col] of [[1,.99,.18,slate],[1.17,1.03,.082,copper],[3.47,1.027,.153,slate],[3.55,1.08,.052,gilt],[3.88,1.55,.16,oak],[3.968,1.79,.113,slate],[4.046,1.79,.067,copper],[4.106,1.691,.066,oak]])disc(col,y,r,h)
  for(const x of [-1.34,1.34]){
    for(let k=-3;k<=3;k++)b.box(tint(oak,.85+rand()*.43),x+k*.17,4.174,.052,.161,.083,1.52)
    b.beam(copper,x*.5,2.85,.06,x*1.34,4.076,.063,.109)
  }
  // Woven nest and two long wind vanes.
  for(let j=0;j<79;j++){
    const a=j*TAU/79,r=.58+rand()*.21,y=4.18+rand()*.142
    b.beam(tint(0xa16d38,.74+.76*rand()),sin(a)*r,y,cos(a)*r+.45,sin(a+.77)*r,y+rand()*.074-.034,cos(a+.77)*r+.45,.032)
  }
  for(const s of [-1,1]){
    const x=s*.83
    b.pole(oak,x,5.55,-1.137,.071,3.871,.074)
    for(const y of [4.72,5.01,6.05,7.19])b.cyl(gilt,x,y,-1.137,.105,.069,.105)
    b.dot(gilt,x,7.624,-1.137,.095,.41,.095)
    for(let k=0;k<13;k++){
      const u=k/12,y=6.918-.23*u+.124*sin(5.3*u),z=-1.138+.08*cos(6.4*u)
      b.box(k%6===0?gilt:0x257474,x+s*(.058+u*1.13),y,z,.107,(1-u)*.491+.079,.043)
      b.box(gilt,x+s*(.058+u*1.13),y+(1-u)*.205,z,.105,.028,.05)
    }
  }
  b.beam(gilt,-.83,6.234,-1.14,.83,6.234,-1.14,.039)
  for(let j=0;j<26;j++){
    const a=j*TAU/26
    b.beam(j%4?gilt:silver,.507*sin(a),5.721+.507*cos(a),-1.137,.507*sin(a+TAU/26),5.721+.507*cos(a+TAU/26),-1.137,.026)
    if(j%2===0)b.dot(gilt,.515*sin(a),5.72+.515*cos(a),-1.137,.058,.089,.048)
  }
  glow.dot(0x91fbff,0,5.72,-1.137,.196,.377,.196)
  const root=new T.Group()
  root.add(b.mesh(),glow.mesh(new T.MeshBasicMaterial({vertexColors:true}),false))
  return root
}
function steepFlight(d,s){
  const first=d.id==='sun',young=d.id==='star'
  const a=TAU*(s/(first?33:young?24:39))+(first?.76:young?2.34:3.88)
  const x=15.9*cos(a),z=11.4*sin(a)-5.39
  const huge=1-smooth(3,10,hypot(x+1.4,z+8)),high=smooth(9,14,-z)
  const h=8.21+sin(3*a-.86)*.71+high*5.48+huge*5.13+(young?1.34:0)
  return vec(x,h,z)
}
function tag(id){return {id,key:'aerie:'+id,kind:'aerie',dynamic:true}}
export class AerieWorld{
  constructor(scene,map,town){
    this.map=map;this.scene=scene;this.entries=new Map();this.flock=new Map()
    const post=spire(town.seed)
    post.userData=tag('spire')
    post.position.set(14.65,map.height(14.65,-13.05)-.34,-13.05)
    this.post=post
    this.entries.set('spire',post);scene.add(post)
    this.update(0,0,town)
  }
  update(time,dt,town,night,season){
    const a=ensureAerie(town)
    for(const d of a.drakes){
      let f=this.flock.get(d.id)
      if(!f||f.name!==d.name||f.egg!==(d.age<0)){
        const target=f?.root
        if(f)this.free(f)
        if(d.age<0){
          const b=new Batch()
          b.puff(0xf7dac0,0,.251,0,.208,.30,.208)
          for(let i=0;i<17;i++){
            const a=i*2.4,y=(i%6-2.5)*.066
            const r=.199*Math.sqrt(1-y**2/.087)
            b.rock(d.palette[1],sin(a)*r,.245+y,cos(a)*r,.031,.027,.034)
          }
          f={root:new T.Group(),egg:true}
          f.root.add(b.mesh())
        }else{f=wyvern(d);f.egg=false;f.fire=new Watchfire(this.scene,d)}
        // Preserve the orbit camera's object reference through hatching.
        if(target){
          target.clear()
          target.scale.setScalar(1);target.rotation.set(0,0,0)
          target.add(...f.root.children.slice())
          f.root=target
        }
        f.name=d.name;f.root.userData=tag(d.id);f.root.name=d.name
        this.flock.set(d.id,f);this.entries.set(d.id,f.root)
        this.scene.add(f.root)
      }
      const pup=d.id==='star',left=d.id==='sun'
      const perch=this.post.position.clone().add(vec(pup?0:left?-1.237:1.237,pup?4.32:4.582,pup?.484:.282))
      const g=f.root
      if(f.egg){g.position.copy(perch);continue}
      const stop=left?-.79:.79
      const clock=town.time*48
      const dest=steepFlight(d,clock)
      const heading=steepFlight(d,clock+.14).sub(dest).normalize()
      const visit=meeting(this.scene,town,d,clock)
      if(visit){
        const {weight,pos,dir}=visit
        pos.y=Math.max(pos.y,this.map.height(pos.x,pos.z)+4.7)
        dest.lerp(pos,weight)
        heading.lerp(dir,weight).normalize()
      }
      const yaw=atan2(heading.x,heading.z)
      if(f.airborne!==d.airborne){
        f.start=f.airborne==null||!dt?clock-5:clock;f.airborne=d.airborne
        f.source=g.position.clone();f.yaw0=g.rotation.y;f.heading=f.yaw0
      }
      const q=smooth(0,3.8,clock-f.start),flight=d.airborne?q:1-q
      g.position.copy(f.source).lerp(d.airborne?dest:perch,q)
      g.position.y+=sin(q*PI)*4.43+flight*.103*sin(time*3.19)
      const angle=d.airborne?yaw:stop
      f.heading+=atan2(sin(angle-f.heading),cos(angle-f.heading))
      const turn=f.heading-f.yaw0
      const roll=.33+.163*sin(clock*.48)-.6*(visit?.weight||0)
      g.rotation.set(-flight*heading.y*.41,f.yaw0+turn*q,flight*roll,'YXZ')
      const size=(pup?Math.min(.88,.225+d.age*.024):1)*(d.span/7.04)
      g.scale.setScalar(size*(.666+.334*flight))
      f.mount(d.mounted?town.people.find(p=>p.id===d.riderId):null,town.seed)
      const phase=f.animate(.74*time+.26*clock,flight,night,visit?.weight||0)
      f.fire.update(g,d,phase,clock,flight,night||0,visit)
    }
  }
  free(f){
    f.fire?.dispose()
    f.root.removeFromParent()
    f.root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!['Boot','Coat','Head','Eyes'].includes(o.name))o.material.dispose()})
  }
  dispose(){
    for(const f of this.flock.values())this.free(f)
    this.free({root:this.post});this.entries.clear();this.flock.clear()
  }
}
