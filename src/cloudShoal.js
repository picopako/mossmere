import * as T from 'three'
import {rng,vec,TAU} from './geometry.js'
const {cos,sin,abs,pow}=Math

// A train of tiny golden mantas. A wave travels down each wing from
// shoulder to tip, with a later, softer beat on the trailing edge.
function mantle(){
  const pos=[],col=[],tris=[],w=20,d=10
  const ink=new T.Color()
  for(let j=0;j<=d;j++)for(let i=0;i<=w;i++){
    const u=i*2/w-1,f=j/d,q=abs(u)
    const z=(1-f)*(.49-.49*q*q)+f*(-.49+.56*q-.53*q**5-.58*(1-q)**25)
    pos.push(u,.071*(1-q)*sin(f*3.14),z)
    const edge=i===0||i===w||j===0||j===d||j===d-1||q<.01
    ink.setHex(edge?0xf5cf76:f<.35?0x007e94:0x084964)
    col.push(ink.r,ink.g,ink.b)
    const a=i+(w+1)*j
    if(i&&j)tris.push(a-w-2,a-w-1,a,a-w-2,a,a-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
  geo.setIndex(tris);geo.computeVertexNormals()
  return geo
}
export class Shoal{
  constructor(seed){
    const rand=rng(seed+':fish'),count=9+Math.floor(rand()*6)
    const mat=this.mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,emissive:0xd59a36,emissiveIntensity:.07})
    this.phase={value:0}
    mat.onBeforeCompile=s=>{
      s.uniforms.current=this.phase
      s.vertexShader='uniform float current;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float f=abs(position.x);
      float t=4.6*current+position.z*1.41-2.7*f+instanceMatrix[3][2];
      transformed.y+=f*f*sin(t)*.499;
      transformed.x*=1.-.147*f*abs(sin(t));
      transformed.x+=sin(t)*.158*max(0.,-position.z-.4);`)
    }
    this.root=new T.InstancedMesh(mantle(),mat,count)
    this.root.frustumCulled=false
    this.info=Array.from({length:count},(_,i)=>({size:.104+rand()*.198,side:i%2?1:-1,a:rand()*TAU,z:rand()*7.6-4.45,h:rand()*1.27}))
    this.tmp=new T.Object3D()
  }
  update(t,night){
    this.mat.emissiveIntensity=.075+.38*night
    this.phase.value=t
    const o=this.tmp
    this.info.forEach(({a,z,h,side,size},i)=>{
      const u=t*.48+a
      o.position.set(side*(2.91+.54*h+.43*sin(u)),.068+h+.45*cos(u*1.64),z+cos(u)*.61)
      o.rotation.set(.14*sin(3*u),.19*side*cos(u),.25*side*sin(u*.71))
      o.scale.setScalar(size);o.updateMatrix()
      this.root.setMatrixAt(i,o.matrix)
    })
    this.root.instanceMatrix.needsUpdate=true
  }
}
