import * as T from 'three'

export const PI = Math.PI, TAU = PI*2
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
export const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a)); return t*t*(3-2*t)}
export function rng(seed) {
  let h = 2166136261
  for(const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0),16777619)
  return () => {
    let x = h = (h+0x6D2B79F5)>>>0
    x = Math.imul(x ^ x>>>15, x|1)
    x ^= x + Math.imul(x ^ x>>>7, x|61)
    return ((x^x>>>14)>>>0)/4294967296
  }
}
export const vec=(...a)=>new T.Vector3(...a)
export const tint=(hex,k=1)=>new T.Color(hex).multiplyScalar(k)
const empty = new T.Matrix4(), white = new T.Color(0xffffff)
const p=vec(), n=vec(), col=new T.Color(), normal=new T.Matrix3()
const matrix = new T.Matrix4(), quat = new T.Quaternion(), euler = new T.Euler()
const box = new T.BoxGeometry(), ball = new T.DodecahedronGeometry(1,0), detail = new T.IcosahedronGeometry(1,1), oct = new T.OctahedronGeometry(), trunk = new T.CylinderGeometry(.75,1,1,6), cyl = new T.CylinderGeometry(1,1,1,8), ringCache=new Map()
// Combine painted geometry into indexed draw calls. Preserve normals and local palette variation.
export class Batch {
  constructor() { this.p=[]; this.n=[]; this.c=[]; this.i=[] }
  add(g,c=white,m=empty) {
    const a=g.attributes, base=this.p.length/3, color=c?.isColor?c:col.set(c)
    normal.getNormalMatrix(m)
    for(let j=0;j<a.position.count;j++){
      p.fromBufferAttribute(a.position,j).applyMatrix4(m)
      n.fromBufferAttribute(a.normal,j).applyMatrix3(normal).normalize()
      this.p.push(p.x,p.y,p.z); this.n.push(n.x,n.y,n.z)
      if (a.color) this.c.push(color.r*a.color.getX(j),color.g*a.color.getY(j),color.b*a.color.getZ(j))
      else this.c.push(color.r,color.g,color.b)
    }
    if(g.index) { const idx=g.index.array; for(let j=0;j<idx.length;j++)this.i.push(base+idx[j]) }
    else for(let j=0;j<a.position.count;j++) this.i.push(base+j)
  }
  shape(g,c,x,y,z,sx,sy=sx,sz=sx,ry=0,rx=0,rz=0){
    quat.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
    matrix.compose(p.set(x,y,z),quat,n.set(sx,sy,sz))
    this.add(g,c,matrix)
  }
  box(...a){this.shape(box,...a)}
  rock(...a){this.shape(ball,...a)}
  puff(...a){this.shape(detail,...a)}
  dot(...a){this.shape(oct,...a)}
  cyl(...a){this.shape(cyl,...a)}
  pole(...a){this.shape(trunk,...a)}
  beam(c,ax,ay,az,bx,by,bz,r){
    const axis=vec(bx-ax,by-ay,bz-az), l=axis.length()
    quat.setFromUnitVectors(vec(0,1,0),axis.normalize())
    matrix.compose(p.set((ax+bx)/2,(ay+by)/2,(az+bz)/2),quat,n.set(r,l,r))
    this.add(trunk,c,matrix)
  }
  mesh(mat=null, shadow=true) {
    const g=new T.BufferGeometry()
    for(const [name,values] of [['position',this.p],['normal',this.n],['color',this.c]]) g.setAttribute(name,new T.Float32BufferAttribute(values,3))
    g.setIndex(this.i)
    this.p=[];this.n=[];this.c=[];this.i=[]
    const obj=new T.Mesh(g,mat||new T.MeshLambertMaterial({vertexColors:true}))
    obj.castShadow=shadow;obj.receiveShadow=true
    return obj
  }
}
export function pack(root) {
  const out=new T.Group(), solids=new Batch(), lights=new Map(), other=[]
  root.updateMatrixWorld(true)
  function walk(o){
    if(o.userData.dynamic||o.userData.tick||o.userData.smoke||o.isSprite||o.isPoints||o.isLine||o.isLight){ other.push(o); return }
    if(o.isMesh) {
      const m=o.material
      if(m.map||m.transparent||m.isShaderMaterial||m.isMeshBasicMaterial||m.side===T.DoubleSide||Array.isArray(m)||!o.geometry.attributes.normal){ other.push(o);return }
      const glow=m.emissive?.getHex() && m.emissiveIntensity
      if(glow){
        const hex=m.emissive.getHex()
        if(!lights.has(hex))lights.set(hex,new Batch())
        lights.get(hex).add(o.geometry,m.color,o.matrixWorld)
      } else solids.add(o.geometry,m.color,o.matrixWorld)
    }
    o.children.forEach(walk)
  }
  walk(root)
  for(const o of other) out.attach(o)
  if(solids.p.length)out.add(solids.mesh())
  for(const [hex,light] of lights)out.add(light.mesh(new T.MeshLambertMaterial({vertexColors:true,emissive:hex,emissiveIntensity:.51})))
  return out
}
export function glowTexture(){
  const c=document.createElement('canvas');c.width=c.height=128
  const ctx=c.getContext('2d'), grad=ctx.createRadialGradient(64,64,0,64,64,64)
  ;[[0,1],[.07,.93],[.18,.5],[.42,.15],[1,0]].forEach(([t,a])=>grad.addColorStop(t,'rgba(255,255,255,'+a+')'))
  ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(c)
}
