import * as T from 'three'
import {TAU,rng,tint,vec,clamp} from './geometry.js'

// A nursery grown from branching rules. Each atlas holds two deciduous
// varieties, flowering cherry and a spray of fir needles, at the current seed.
function nursery(seed) {
  const r=rng('nursery'+seed), canvas=document.createElement('canvas')
  canvas.width=canvas.height=1024
  const ctx=canvas.getContext('2d')
  function twig(x,y,u,v,w,c) {
    ctx.lineWidth=w;ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
  }
  function leaf(x,y,a,w,h,tone,lit) {
    ctx.fillStyle=tone
    ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,TAU);ctx.fill()
    if(lit)twig(x,y,x+Math.cos(a)*w,y+Math.sin(a)*w,1.1,'#fff7b36c')
  }
  for(let type=0;type<4;type++){
    ctx.save();ctx.translate(type%2*512+256,(type>>1)*512)
    ctx.lineCap='round'
    if(type===2){
      twig(0,477,0,58,6,'#62442d')
      function spray(x,y,angle,length,rank){
        const dx=Math.sin(angle),dy=-Math.cos(angle)
        twig(x,y,x+dx*length,y+dy*length,rank+1,'#584531')
        const base=80+r()*46
        for(let i=0;i<length;i+=rank===2?10:1.95){
          const a=angle+(r()>.5?1:-1)*(.42+r()*.88)
          if(rank===2){
            const len=(1-i/length)*42+19
            for(let d of [-1,1])spray(x+dx*i,y+dy*i,angle+d*(.56+r()*.53),len,1)
          }else{
            let l=7+12*r()
            const v=(base+30*i/length)*(.57+.62*r())
            twig(x+dx*i,y+dy*i,x+dx*i+Math.sin(a)*l,y+dy*i-Math.cos(a)*l,1.6+r()*2,'rgb('+v*.58+','+v+','+v*.58+')')
          }
        }
      }
      for(let j=0;j<16;j++)for(const s of [-1,1])spray(0,457-j*23,s*(.82+r()*.64),213*(1-j/21)+r()*16,2)
      spray(0,155,.01,122,2)
    }else{
      const pink=type===3
      for(let j=0;j<46;j++){
        const a=j*2.39996+r()*.27, dist=Math.sqrt(1-j/47)*(143+r()*77)
        const x=Math.sin(a)*dist,y=243+Math.cos(a)*dist
        const base=(.52+.45*(1-dist/220))*(.86+r()*.25)
        const u=x*.53+r()*25-12,v=y*.62+169
        twig(0,484,u,v,3.4,'#53402a');twig(u,v,x,y,2.25,'#70573d')
        for(let k=0;k<117;k++){
          const b=r()*TAU,d=r()**.74*54,xx=x+d*Math.sin(b),yy=y+d*Math.cos(b)
          let f=(base+r()*.41)*(k<45?.68:1.07)+(.5-yy/512)*.4
          const c=pink&&k>10?[243,145+r()*55,147+r()*66]:type===0?[142,168,46]:[83,131,54]
          const tone='rgb('+c.map(v=>Math.round(v*f)).join(',')+')'
          leaf(xx,yy,b+r()*1.51,pink?3.9+r()*4:4.4+r()*6.5,2.1+r()*3.4,tone,k>77)
        }
      }
    }
    ctx.restore()
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=2
  return tex
}
const {sin,cos}=Math
export class Foliage {
  constructor(seed,shared=false){this.texture=shared?null:nursery(seed);this.p=[];this.n=[];this.c=[];this.uv=[];this.i=[]}
  branch(type,x,y,z,w,h,angle,lean,color=1){
    const {p,n,c,uv,i}=this,j=p.length/3
    const sa=sin(angle),ca=cos(angle),sl=sin(lean),cl=cos(lean)
    const tinting=typeof color==='number'?new T.Color().setScalar(color):color
    const count=type===2?2:3
    for(let v=0;v<2;v++)for(let q=0;q<count;q++){
      const u=q/(count-1),r=(u-.5)*w, bow=(u===.5?.17:-.056)*w
      p.push(x+ca*r+sa*(sl*h*v+bow),y+v*cl*h-sl*bow,z-sa*r+ca*(sl*h*v+bow))
      const normal=vec(sa*.38+ca*(u-.5)*.88,.58+v*.45,ca*.38-sa*(u-.5)*.88).normalize()
      n.push(normal.x,normal.y,normal.z)
      const light=.58+v*.61
      c.push(tinting.r*light,tinting.g*light,tinting.b*light)
      uv.push((type%2+u*.99+.005)/2,1-((type>>1)+(1-v)*.99+.005)/2)
    }
    for(let q=0;q<count-1;q++){
      const a=j+q
      i.push(a,a+1,a+count,a+count,a+1,a+count+1)
    }
  }
  mesh(){
    const g=new T.BufferGeometry()
    for(const [a,b,d] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2]])g.setAttribute(a,new T.Float32BufferAttribute(b,d))
    g.setIndex(this.i)
    const m=new T.MeshLambertMaterial({map:this.texture,alphaTest:.46,side:T.DoubleSide,vertexColors:true})
    m.onBeforeCompile=s=>{
      s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n if(!gl_FrontFacing) normal=-normal;')
    }
    const tree=new T.Mesh(g,m);tree.castShadow=tree.receiveShadow=true
    tree.name='Living canopy';return tree
  }
}
