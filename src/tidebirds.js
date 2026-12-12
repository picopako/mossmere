import * as T from 'three'
import {Batch,vec,rng} from './geometry.js'

// A flock in the ship's slipstream. Wings have an elbow, a swept hand and
// dark primary feathers. All the wing beats and glides share a draw call.
export function shearwaters(seed,clock,reef){
  const b=new Batch(),flight=[],random=rng(seed+':terns')
  const white=0xfff9e7,grey=0xb1c3cb,ink=0x25313e
  function feather(colour,a,c,d){
    const n=vec(...c).sub(vec(...a)).cross(vec(...d).sub(vec(...a))).normalize()
    const base=b.p.length/3,tone=new T.Color(colour)
    for(const p of [a,c,d]){
      b.p.push(...p);b.c.push(tone.r,tone.g,tone.b);b.n.push(n.x,n.y,n.z)
    }
    b.i.push(base,base+1,base+2)
  }
  const origins=[[-1.9,2.55,-2.77],[.94,1.66,-3.41],[2.89,2.51,2.16],[-2.81,3.74,2.38],[2.06,3.86,-3.18]]
  for(const [x,y,z] of origins){
    b.puff(white,0,0,0,.192,.078,.069)
    b.rock(white,-.143,.059,0,.076,.071,.068)
    b.rock(0xf0aa38,-.226,.044,0,.073,.021,.024,0,0,.114)
    for(const side of [-1,1]){
      b.dot(ink,-.163,.072,.062*side,.012)
      const root=[-.08,.03,.028*side],rear=[.139,.012,.042*side]
      const wrist=[-.112,.103,.281*side],elbow=[.069,.081,.32*side]
      feather(grey,root,rear,wrist)
      feather(white,rear,elbow,wrist)
      feather(white,[.097,.02,0],[.309,.045,side*.102],[.172,.016,-side*.025])
      for(let j=0;j<5;j++){
        const point=n=>[.084+.024*n,.043+.007*n,side*(.63-.044*n)]
        const q=point(j),r=point(j+1)
        const a=[q[0]-.071,q[1]+.014,q[2]-side*.092]
        feather(j>2?white:grey,wrist,elbow,a)
        feather(j===4?white:ink,a,q,r)
        feather(ink,a,r,elbow)
      }
    }
    const phase=random()*6.28
    while(flight.length/4<b.p.length/3)flight.push(x,y,z,phase)
  }
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{seaClock:clock,atRest:reef})
    s.vertexShader='attribute vec4 flight; uniform float seaClock,atRest;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float phase=flight.w;
      float beat=seaClock*(9.4+.27*phase)+phase;
      float glide=smoothstep(-.35,.35,sin(seaClock*1.61+phase));
      float span=abs(position.z);
      float stroke=sin(beat-.91*span)*(.054+.64*glide);
      transformed.y+=max(0.,span-.057)*stroke+max(0.,span-.25)*.38*cos(beat)*glide;
      transformed.z*=1.-.24*abs(stroke);
      float t=seaClock*.62+phase;
      float bank=.28*sin(t*1.31);
      transformed.yz=mat2(cos(bank),sin(bank),-sin(bank),cos(bank))*transformed.yz;
      transformed+=flight.xyz+vec3(.94*sin(t*.73),.34*sin(t*1.41),.45*cos(t*1.21));
      transformed.x+=atRest*(1.83+.6*sin(t));
    `)
  }
  const mesh=b.mesh(mat,false)
  mesh.geometry.setAttribute('flight',new T.Float32BufferAttribute(flight,4))
  mesh.geometry.boundingSphere=new T.Sphere(vec(0,2.44,0),7.2)
  mesh.name='Terns following the wake'
  mesh.raycast=()=>{}
  return mesh
}
