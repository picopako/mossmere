import * as T from 'three'
import {rng,clamp,smooth} from './geometry.js'

// An angular map of the intersections of a line of sight with three
// independently folded sheets. We only project the lower edges on the CPU.
// Each sheet can turn back across itself twice. Separate rows preserve the
// foreground and background as starlight passes through multiple folds.
const width=2048,rows=9,span=3.8
const {sin,cos,abs,floor,ceil,max,min}=Math
export class Curtains{
  constructor(seed){
    this.bytes=new Uint8Array(width*rows*4)
    this.texture=new T.DataTexture(this.bytes,width,rows,T.RGBAFormat)
    this.texture.magFilter=this.texture.minFilter=T.LinearFilter
    this.texture.needsUpdate=true
    const draw=rng(seed+':ionosphere')
    const points=Float32Array.from({length:4096},draw)
    this.noise=x=>{
      const i=floor(x),r=x-i
      return points[i&4095]*(1-r)+points[(i+1)&4095]*r
    }
  }
  project(time,state){
    if(state.strength<.014)return
    const frame=floor(30*time)
    if(this.frame===frame&&this.evening===state.evening)return
    time=frame/30
    this.frame=frame
    this.evening=state.evening
    const data=this.bytes,n=this.noise
    data.fill(0)
    for(let layer=0;layer<3;layer++){
      const phase=state.phase+layer*2.11
      const clock=time*(layer===1?-.161:.126)+phase
      const near=layer===1,far=layer===0
      const altitude=far?.14:near?.252:.362
      const reflect=near?1:-1
      const weight=near?1:far?.59:.46
      let prev=0,previousHeight=0,previousS=0,row=3*layer,dir=1
      for(let j=0;j<=1320;j++){
        const s=j/1320*4.2-2.1
        const bend=(near?6.96:far?8.43:5.7)*s+clock+.41*sin(3.72*s-.6*clock+phase)
        const bearing=s+(.16+layer*.017)*sin(bend)+.017*sin(2.23*bend-.31*clock)
        const x=(bearing/span+.5)*width
        const height=altitude*(1+.258*sin(bend-.6)+.259*sin(3.8*s-.57*clock)+
          .075*cos(13.23*s+phase-.32*clock)+.025*sin(27.*s+clock))
        const increasing=x>prev?1:-1
        if(j>1&&dir!==increasing)row=layer*3+(row+1)%3
        dir=increasing
        if(j){
          const left=max(0,ceil(min(x,prev))),right=min(width,ceil(max(x,prev)))
          for(let k=left;k<right;k++){
            const f=(k-prev)/(x-prev),u=previousS+(s-previousS)*f
            const wave=u+reflect*time*.011
            const broad=n(wave*5.37+phase*4.5)
            const fine=n(wave*145.13+layer*12+2.6*sin(7.*wave+clock*.43))
            const silk=n(wave*473.7-phase+time*.41)
            const pulse=.6+.4*n(wave*22.6+phase*4.+time*.12)
            const fold=min(1,1.41/(.4+abs(x-prev)))
            const sparkle=(.52+.17*fine+.31*silk)*(.43+.57*broad)*pulse
            const strength=weight*(.156+.87*sparkle)*(.71+.64*fold)
            const h=previousHeight+(height-previousHeight)*f
            const key=(row*width+k)*4,encoded=floor(clamp(h)*65025)
            data[key]=floor(encoded/255)
            data[key+1]=encoded%255
            data[key+2]=floor(255*clamp(strength))
            data[key+3]=floor(255*(.25*fine+.18*silk+.57*broad))
          }
        }
        prev=x;previousHeight=height;previousS=s
      }
    }
    // A folded edge has a diffuse penumbra. Fade the intersections at
    // tangency and extend their elevation into the transparent texels to
    // keep bilinear filtering from dragging the arc down to the horizon.
    for(let k=4;k<data.length-4;k+=4){
      if(!data[k+2]||(data[k-2]&&data[k+6]))continue
      const step=data[k-2]?-4:4,edge=k-step
      data[edge]=data[k];data[edge+1]=data[k+1];data[edge+3]=data[k+3]
      for(let j=0,i=k;j<11&&data[i+2];j++,i+=step)
        data[i+2]=max(1,floor(data[i+2]*(.05+.95*smooth(-1,11,j))))
    }
    this.texture.needsUpdate=true
  }
}

export const borealisGLSL=`
uniform sampler2D folds;
uniform vec2 pole;
uniform float violet;
vec3 auroralLight(vec3 direction){
  // Project along the magnetic field. The shafts converge slightly toward
  // the magnetic zenith instead of remaining parallel on the picture plane.
  vec2 ground=direction.xz-pole*direction.y;
  float bearing=atan(ground.x,-ground.y);
  float col=bearing/${span}+.5;
  float high=direction.y/max(.14,length(ground));
  vec3 light=vec3(0.);
  if(abs(bearing)>1.88||high<.035||high>2.35)return light;
  for(int j=0;j<${rows};j++){
    vec4 line=texture2D(folds,vec2(col,(float(j)+.5)/${rows}.));
    if(line.z<.001)continue;
    float base=line.x+line.y/255.;
    float dy=(high-base)/max(.07,base);
    float y=max(0.,dy);
    float height=y/(.5+1.04*line.a);
    float oxygen=smoothstep(-.047,.096,dy)*exp(-3.95*height);
    float fringe=exp(-abs(dy-.019)*15.4);
    float bloom=.133*exp(-abs(dy)*3.15);
    float violetRay=smoothstep(.025,.52,height)*exp(-1.94*height);
    float cyan=mix(.08,.82,line.a);
    vec3 green=mix(vec3(.014,1.04,.26),vec3(.019,.75,.91),cyan*.58+violet*.2);
    vec3 top=mix(vec3(.263,.095,.59),vec3(.78,.125,.73),violet);
    vec3 ray=green*(oxygen+.31*fringe+bloom)+top*violetRay;
    ray+=vec3(.34,.072,.31)*exp(-abs(dy+.023)*33.)*(.36+violet);
    light+=line.z*ray;
  }
  return light*curtain*(1.-smoothstep(1.23,1.88,abs(bearing)));
}
`
