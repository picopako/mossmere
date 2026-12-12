import * as T from 'three'
import {Batch,rng,smooth,tint,vec,TAU} from './geometry.js'

const {sin,cos,min}=Math
const votives=new Set(['spring','summer','stars','lights','longest','peace','wedding','birth','blossom'])
export const lanternFestival=a=>!!a&&votives.has(a.kind)
export const lanternNight=(t,a=t.festivals?.active)=>lanternFestival(a)&&!a.quiet&&!['Storm','Rain','Snow'].includes(t.weather)&&(t.climate?.ice||0)<.74&&!t.ecology?.flooded
const gilt=0xffb34f,brass=0xbf6927,wood=0x773016,wick=0xfff4ad,trim=0xffd780
const taper=new T.CylinderGeometry(.13,1,1,8)
const scoop=new T.CylinderGeometry(1,.58,1,8)
const fabric=new T.SphereGeometry(1,10,6)
const tints=[0xffb248,0xffcf6d,0xff7846,0xffc67b,0xff9f2c,0xfcde8c]
// The light inside the paper is baked by facet, leaving the ribs in silhouette.
// A separate pigment for each hull modulates the gold, the shade and its glow.
function votive(kind,dye){
 const b=new Batch(),rose=kind%2===1
 const shade=tints[kind],frame=kind===3?0x405649:wood
 const n=[6,8,4,6,8,4][kind],h=[.235,.211,.241,.189,.174,.209][kind]
 const r=kind===2?.115:kind===4?.127:.104
 const foot=.073,top=foot+h
 // A folded floating flower or a slim skiff with a high prow.
 if(rose){
  b.shape(scoop,wood,0,.021,0,.125,.064,.15)
  for(let k=0;k<8;k++){
   const a=k*TAU/8+.117
   b.dot(tint(dye,k%2?1.5:.87),.116*sin(a),.071,.116*cos(a),.055,.029,.104,a,-.435)
   b.dot(k%2?brass:gilt,.089*sin(a),.078,.089*cos(a),.037,.022,.086,a,-.464)
  }
 }else{
  b.shape(scoop,dye,0,.023,0,.134,.072,.219)
  b.cyl(brass,0,.056,0,.136,.016,.222)
  for(const s of [-1,1]){
   b.dot(dye,0,.058,s*.169,.086,.049,.113,0,-s*.394)
   b.dot(gilt,0,.102,s*.24,.038,.021,.048,0,-s*.475)
   b.box(wood,s*.089,.071,0,.019,.016,.23)
  }
 }
 b.cyl(frame,0,.078,0,r+.008,.03)
 b.cyl(gilt,0,.096,0,r+.011,.011)
 if(kind===1||kind===4){
  b.shape(fabric,shade,0,foot+h*.54,0,r,h*.533,r)
  for(const s of [-1,1])b.cyl(brass,0,foot+h*(.54+s*.22),0,r*.93,.007)
 }else{
  for(let j=0;j<n;j++){
   const a=TAU*j/n,dist=r*cos(Math.PI/n)
   b.box(tint(shade,.9+.21*cos(a*2)),dist*sin(a),foot+h*.51,dist*cos(a),2*r*sin(Math.PI/n),h*.926,.006,a)
   const v=a+Math.PI/n
   b.cyl(frame,r*sin(v),foot+h*.51,r*cos(v),.006,h*.947)
   if(kind===2||kind===5){
    b.dot(0xfff6c2,(dist+.005)*sin(a),foot+h*.526,(dist+.005)*cos(a),.029,.05,.004,a)
    b.dot(0xffd071,(dist+.009)*sin(a),foot+h*.526,(dist+.009)*cos(a),.014,.023,.003,a)
   }
  }
 }
 if(kind===4||kind===5){
  b.cyl(trim,0,top-.007,0,r*.92,.016)
  b.dot(wick,0,top+.034,0,.039,.067,.036,0,.213)
 }else{
  b.cyl(frame,0,top,0,r+.009,.02)
  b.cyl(gilt,0,top+.013,0,r+.016,.009)
  b.shape(taper,kind===1?gilt:dye,0,top+.056,0,r+.012,.086,r+.012)
  b.dot(trim,0,top+.098,0,.018,.033,.018)
  if(kind===3||kind===0){
   for(let i=0;i<4;i++){
    const a=i*TAU/4
    b.beam(gilt,(r+.003)*sin(a),top+.021,(r+.003)*cos(a),0,top+.086,0,.0045)
   }
  }
 }
 const mesh=b.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
 // Hand-painted gradients. The bottom of a panel is dark where it meets
 // the frame. The upper facets pick up warm firelight and the cool sky.
 const {color,position,normal}=mesh.geometry.attributes
 for(let i=0;i<color.count;i++){
  const px=position.getX(i),py=position.getY(i),pz=position.getZ(i)
  const paper=py>.092&&py<top+.01&&color.getX(i)>.8
  const illumination=paper?1.52+.63*cos(12*px+5*pz):.418+.108*normal.getY(i)+.075*normal.getX(i)
  color.setXYZ(i,color.getX(i)*illumination,color.getY(i)*illumination,color.getZ(i)*illumination)
 }
 return mesh
}
// Reflection axes follow the eye ray in both the overhead lens and the
// ground-level camera. Short broken ribbons pick up their own boat's colour.
function lightOnWater(count){
 const geo=new T.PlaneGeometry(1,1),mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  uniforms:{clock:{value:0}},
  vertexShader:`varying vec3 light; varying vec2 coord; varying float phase;
   void main(){
    vec3 center=instanceMatrix[3].xyz;
    float size=length(instanceMatrix[0].xyz);
    vec3 eye=projectionMatrix[3][3]==1. ? vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]) : normalize(cameraPosition-center);
    vec2 toward=normalize(eye.xz+vec2(.00001));
    float spread=clamp(1.4-1.05*eye.y,.31,1.4);
    vec2 across=vec2(toward.y,-toward.x);
    vec3 world=center;
    world.xz+=size*(toward*(uv.y-.24)*spread+across*(uv.x-.5)*.68);
    world.y+=.025;
    phase=instanceMatrix[3].x*3.29+instanceMatrix[3].z*1.116;
    coord=uv;light=instanceColor;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`varying vec3 light; varying vec2 coord; varying float phase; uniform float clock;
   void main(){
    float t=coord.y-.24,x=coord.x-.5;
    float a=sin(t*87.+phase*11.+clock*2.5);
    float b=sin(146.*t+clock*3.76-phase+8.*x);
    float ripple=cos(55.*t+phase*1.361-clock*2.);
    float scatter=.5+.5*sin(phase*2.4+t*72.+ripple*3.+clock*1.87);
    float bend=x+.065*a+.046*b+.065*ripple;
    float edge=smoothstep(0.,.15,coord.y)*(1.-smoothstep(.61,1.,coord.y));
    float ray=exp(-abs(bend)*11.)*(.21+1.32*scatter)*exp(-max(0.,t)*3.8);
    float pool=exp(-dot(vec2(x,t*1.65),vec2(x,t*1.65))*20.);
    gl_FragColor=vec4(light,edge*(ray+.37*pool)*(1.-smoothstep(.32,.5,abs(x))));
   }`
 })
 mat.forceSinglePass=true
 const obj=new T.InstancedMesh(geo,mat,count)
 obj.renderOrder=5;obj.frustumCulled=false
 obj.raycast=()=>{}
 return obj
}
const types=6,lanes=5,rows=46
export const votiveCount=lanes*rows
export class LanternFlotilla{
 constructor(map,seed,a,palette){
  this.map=map
  const random=rng(seed+'|wishes|'+a.day+'|'+a.kind)
  const water=this.reflections=lightOnWater(votiveCount)
  this.root=water;water.name='The flotilla of wishes'
  this.models=Array.from({length:types},(_,i)=>{
   const form=votive(i,palette[(a.colour+i)%palette.length])
   const obj=new T.InstancedMesh(form.geometry,form.material,Math.ceil((votiveCount-i)/types))
   obj.frustumCulled=false;obj.raycast=()=>{}
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
   water.add(obj)
   return obj
  })
  // The launch is below the weir. Separate files of boats squeeze together
  // inside the arch before unfurling into a fan along the southern shore.
  const points=[]
  for(let z=-1.42;z<15.68;z+=.395){
   const pinch=smooth(-.8,1.36,z)*(1-smooth(3.64,5.71,z))
   const x=map.riverX(z)
   points.push(vec(x+(map.bx-x)*pinch*.78,0,z))
  }
  for(const [x,z] of [[-9.42,16.88],[-7.82,17.66],[-5.6,18.03],[-2.78,18.39],[.72,18.76],[3.22,19.06],[7.81,19.88],[11.75,20.46],[15.45,21.44]])points.push(vec(x,0,z))
  this.curve=new T.CatmullRomCurve3(points)
  this.length=this.curve.getLength()
  this.seeds=Array.from({length:votiveCount},(_,i)=>{
   const lane=i%lanes,style=i%types,model=this.models[style]
   const value=random(),shade=new T.Color(tints[style]).lerp(new T.Color(0xffdea5),value*.4)
   const paint=new T.Color(1,.73+random()*.34,.68+random()*.55)
   model.setColorAt(Math.floor(i/types),paint)
   water.setColorAt(i,shade)
   return {lane,style,offset:(Math.floor(i/lanes)+lane*.307+random()*.32)/rows,
     phase:random()*TAU,scale:.617+random()*.427,tall:.76+random()*.432,shade}
  })
  this.helper=new T.Object3D()
  this.cursor=vec()
  this.ahead=vec()
  this.root.visible=false
 }
 update(time,clock,light,halo){
  const {helper,curve,cursor,ahead,map}=this
  this.root.visible=true
  this.reflections.material.uniforms.clock.value=time
  for(let i=0;i<votiveCount;i++){
   const boat=this.seeds[i],{lane,phase,style,shade}=boat
   const progress=(boat.offset+time*(.192+.021*lane)/this.length)%1
   curve.getPointAt(progress,cursor)
   curve.getPointAt(min(progress+.002,1),ahead).sub(cursor).normalize()
   const wide=smooth(14.8,18.6,cursor.z)
   const bank=min(1.38,map.rWidth(cursor.z)*.621)
   const arch=smooth(-.66,1.19,cursor.z)*(1-smooth(3.85,5.66,cursor.z))
   const width=bank+(2.14-bank)*wide+(.83-bank)*arch
   const swirl=(.026+.074*wide)*sin(time*.37+phase)+.049*sin(cursor.z*1.9+lane*.2)
   const offset=(lane-2)*.452*width+swirl
   const x=cursor.x+ahead.z*offset,z=cursor.z-ahead.x*offset
   const y=map.waterLevel?.(x,z)??-.68
   const pulse=1+.085*sin(time*3.79+phase)+.051*sin(time*6.12+phase*.87)
   const size=boat.scale*smooth(0,.021,progress)*(1-smooth(.961,1,progress))*clock
   helper.position.set(x,y,z)
   helper.rotation.set(.057*cos(phase+time*2.19),Math.atan2(ahead.x,ahead.z)+.352*sin(time*.636+phase),.073*sin(phase+time*2.55),'YXZ')
   helper.scale.set(size,size*boat.tall,size)
   helper.updateMatrix()
   this.models[style].setMatrixAt(Math.floor(i/types),helper.matrix)
   this.reflections.setMatrixAt(i,helper.matrix)
   if(size>.025)halo.put(x,y+.19*size*boat.tall,z,size*(.82+light*.44),shade,pulse*(.43+.41*light))
  }
  for(const m of this.models)m.instanceMatrix.needsUpdate=true
  this.reflections.instanceMatrix.needsUpdate=true
 }
}
