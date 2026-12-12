import * as T from 'three'
import {Batch,clamp,smooth,tint,TAU,PI} from './geometry.js'

const {sin,cos,abs,pow}=Math

// Per-vertex span data permits all the falls, including their threads of
// whitewater and spray, to be rendered and animated in one draw call.
export class Cascade{
 constructor(){
   this.positions=[]
   this.uv=[]
   this.indices=[]
   this.phase=[]
 }
 add(x,y,z,side,width,drop,reach){
   const N=23
   for(let i=0;i<=N;i++){
     const t=i/N
     const s=pow(t,.721)
     for(let k=0;k<=6;k++){
       const u=k/6
       const p=x+side*(reach*s+.012*sin(u*18+t*7))
       const w=width*(.5-u)*(.921+.54*t+.17*sin(t*51))
       const n=this.positions.length/3
       this.positions.push(p,y-drop*s*s,z+w)
       this.uv.push(u,t)
       this.phase.push(z+side)
       if(i>0&&k>0)this.indices.push(n-8,n-7,n,n,n-1,n-8)
     }
   }
 }
 finish(m){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(this.positions,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
   g.setAttribute('phase',new T.Float32BufferAttribute(this.phase,1))
   g.setIndex(this.indices)
   const mat=new T.ShaderMaterial({
     transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
     uniforms:{clock:{value:0},darkness:{value:0}},
     vertexShader:`
       attribute float phase;
       uniform float clock;
       varying vec2 coords;
       varying float time;
       void main(){
         time=clock+phase;
         coords=uv;
         vec3 p=position;
         p.z+=uv.y*.067*sin(uv.y*5.-time*1.66);
         p.x+=.036*uv.y*sin(uv.y*5.-time*2.78);
         gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
       }
     `,
     fragmentShader:`
       varying vec2 coords;
       varying float time;
       uniform float darkness;
       void main(){
         float d=coords.y;
         float v=coords.x+.028*cos(d*24.-time*9.);
         float a=d*39.-time*13.;
         float b=v*37.+.25*sin(d*15.-time*6.);
         float w=.61*sin(b+sin(a))+.27*cos(a*.97+b*2.1)+.18*sin(v*98.);
         float white=smoothstep(.27,.74,w);
         float edge=smoothstep(.01,.157,min(v,1.-v));
         float fade=1.-smoothstep(.31,1.,d);
         vec3 water=mix(vec3(.035,.521,.69),vec3(.824,1.4,1.47),white);
         float alpha=max(.02,.7+w*.47)*edge*fade;
         gl_FragColor=vec4(water*(1.+darkness*.19),alpha);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
       }
     `
   })
   const water=new T.Mesh(g,mat)
   water.name='Water curtains'
   m.root.add(water)
   m.moves.push((t,night)=>{
     mat.uniforms.clock.value=t
     mat.uniforms.darkness.value=night
   })
 }
}

export function pennon(m,x,y,z,length,height,c){
 // Two forked lengths of silk sewn with a narrow gold border.
 const g=new T.BufferGeometry(),pos=[],uv=[],col=[],idx=[]
 for(let i=0;i<=12;i++){
   const t=i/12
   for(const u of [0,.09,.42,.5,.58,.91,1]){
     const id=pos.length/3
     const k=abs(u-.5)
     const l=t*(1-.274*(1-2*k))
     pos.push(0,-u*height*(1-.073*t),-l*length)
     uv.push(t,u)
     const dye=tint(k>.45||i===0||i===8?0xffd072:c,1.24)
     col.push(dye.r,dye.g,dye.b)
     if(t>0&&u>0)idx.push(id-8,id-7,id,id,id-1,id-8)
   }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(idx)
 g.computeVertexNormals()
 const flag=new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}))
 flag.name='Processional pennant'
 flag.position.set(x,y,z)
 m.root.add(flag)
 m.moves.push(t=>{
   const p=g.attributes.position
   for(let i=0;i<p.count;i++){
     const v=uv[i*2],phase=t*4.8-6.8*v+x*2
     p.setX(i,.093*v*sin(phase)+.06*v)
     p.setY(i,pos[i*3+1]+v*(.036*sin(phase+.83)-.096))
   }
   p.needsUpdate=true
   g.computeVertexNormals()
 })
}

function walker(b){
 // Dimensions in millimetres, subsequently scaled to each pilgrim.
 b.pole(0xdeb48b,0,65,0,12,28,11)
 b.cyl(0x342c38,0,61,0,13,7,13)
 b.rock(0x875432,0,87,0,12,14,11)
 b.cyl(0xffdc92,0,93,0,13,9,13)
 b.pole(0xffd39c,0,39,0,16,41,16)
 b.cyl(0xffb559,0,51,0,13,5,13)
 b.pole(0xd4763d,0,99,0,9,16,9)
 b.box(0xffe9bc,0,53,-9,18,57,8,0,.166)
}

export function travelers(m){
 const {r,level:L}=m
 const people=[]
 const b=new Batch()
 walker(b)
 const mat=new T.MeshLambertMaterial({vertexColors:true})
 const robe=b.mesh()
 const n=4+L*2
 const bodies=new T.InstancedMesh(robe.geometry,mat,n)
 const limbs=new T.InstancedMesh(new T.BoxGeometry(),mat,n*4)
 bodies.frustumCulled=limbs.frustumCulled=false
 bodies.name='Travelers on the cloister walk'
 limbs.name='Travelers in step'
 robe.material.dispose()
 m.root.add(bodies,limbs)
 for(let i=0;i<n;i++){
   const route=i>=n-2
   const color=[0xffded9,0x6bc8cf,0x91a8e3,0xf4756f,0xffd377,0xe7aace][i%6]
   bodies.setColorAt(i,tint(color))
   for(let j=0;j<4;j++)limbs.setColorAt(i*4+j,tint(j<2?0x392c3a:color))
   const v=(i%2?1:-1)*(route?.146:.206)
   people.push({route,v,s:.0011+r()*.00028,offset:route?i*PI:i*TAU/(n-2)})
 }
 const parent=new T.Object3D(),joint=new T.Object3D(),mix=new T.Matrix4()
 m.moves.push(t=>{
   people.forEach(({route,v,s,offset},i)=>{
     const a=offset+t*v
     const east=v>0,k=east?1:-1
     let x,y,z,angle
     if(route){
       x=1.068+.781*sin(a)
       y=.011+.125*smooth(1.137,1.388,x)
       z=.4+k*.052*cos(a)
       angle=Math.atan2(.781*k*cos(a),-.052*sin(a))
     }else{
       x=.531*sin(a);z=1.232+.531*cos(a);y=.014;angle=a+k*PI*.5
     }
     const phase=t*8.8+offset,walk=route?Math.min(1,abs(cos(a))*3):1
     parent.position.set(x,y+.0017*walk*cos(phase*2),z)
     parent.rotation.set(0,angle,0)
     parent.scale.setScalar(s)
     parent.updateMatrix()
     bodies.setMatrixAt(i,parent.matrix)
     for(let j=0;j<4;j++){
       const side=j%2?1:-1
       const stride=side*.39*sin(phase)*walk
       const arm=j>=2,rx=arm?-stride:stride
       joint.position.set(side*(arm?14:6),arm?55:14,-sin(rx)*12)
       joint.rotation.x=rx
       joint.scale.set(arm?5:7,arm?24:28,7)
       joint.updateMatrix()
       limbs.setMatrixAt(i*4+j,mix.multiplyMatrices(parent.matrix,joint.matrix))
     }
   })
   bodies.instanceMatrix.needsUpdate=limbs.instanceMatrix.needsUpdate=true
 })
}
