// Serrated anticlines in three nested ranges. The valley is open on the
// southern shore, with a long chain of low islands beyond the docks.
import * as T from 'three'
import {rng,TAU,smooth} from './geometry.js'

const {sin,cos,abs,floor,max,min}=Math
const square=x=>x*x

function field(rand){
  const grid=Float32Array.from({length:65536},()=>rand()*2-1)
  const get=(x,y)=>grid[(x&255)+((y&255)<<8)]
  return (x,y)=>{
    const i=floor(x),j=floor(y),a=smooth(0,1,x-i),b=smooth(0,1,y-j)
    return (get(i,j)*(1-a)+get(i+1,j)*a)*(1-b)+(get(i,j+1)*(1-a)+get(i+1,j+1)*a)*b
  }
}

// Each group of peaks shelters a saddle. Subsidiary spurs fan out from
// the high ribs on the inner flank, so summits do not read as cones.
function profile(r,n,layer){
  const crests=[]
  const count=[22,27,35][layer]
  for(let i=0;i<count;i++){
    const a=((i+.67*r())/count-.5)*TAU
    crests.push([a,.087+r()*.163,.43+.42*r(),.4+r()*.49])
  }
  if(layer===1)crests.push([-.48+r()*.06,.158,.98,.87],[.091+r()*.04,.119,.9,.67])
  if(layer===2)crests.push([-.382,.16,.92,.78],[.26,.135,1,.72],[-.703,.15,.99,.91])
  return a=>{
    const x=sin(a),z=-cos(a)
    const harbour=1-.68*smooth(.47,.84,z)
    const warp=a+.017*n(x*18,z*18)+.0054*n(53*x,53*z)
    let y=.14
    for(const [angle,width,h,slope] of crests){
      const da=abs(warp-angle)
      const d=min(da,abs(TAU-da))/width
      if(d<1.41)y=max(y,h*(1-.687*d**slope))
    }
    const valley=1-.36*Math.exp(-square((a+.158)/.105))
    return harbour*valley*(.11+.89*y)
  }
}

export function rangeGeometry(seed,layer){
  const random=rng(seed+':alpine:'+layer),n=field(random),p=profile(random,n,layer)
  const [start,distance,base,height,count,rings]=[
    [62,94,3.4,14,960,11],[91,159,6,34,1432,19],[155,278,14,48,1672,18]
  ][layer]
  const pos=[],topo=[],indices=[]
  const phase=random()*TAU
  const r0=distance-start
  for(let i=0;i<count;i++){
    const a=i/count*TAU-Math.PI,x=sin(a),z=-cos(a)
    const fold=.16*sin(4*a+phase)+.12*n(11*x,11*z)
    for(let j=0;j<=rings;j++){
      let u=1.15*j/rings
      const radius=start+r0*(u+fold+.018*n(90*x+j*.2,90*z))
      const k=n(x*6+u*1.9,z*6+u)*.054
      const tilt=.087*sin(a*9+phase)+k
      const az=a+(1-u)*tilt
      const ridge=p(az)
      const scale=1-abs(u-1)*.905
      const ax=40*sin(az)+u*1.61,az2=-40*cos(az)+u*1.1
      const broad=abs(n(ax*.58,az2*.58))*.17+abs(n(ax*1.52,az2*1.52))*.144
      const ravine=abs(n(ax*3.61,az2*3.61))*.092
      let y=base+height*((ridge-broad-ravine+.125)*scale+.046*n(x*radius,z*radius))
      // Glacial headwalls rise steeply just before the skyline. An eroded
      // continuation on the far side allows the next range to show through.
      y-=height*.49*max(0,1-u)**1.74
      const coast=smooth(.43,.69,z)
      y-=[17,12,4][layer]*coast
      // The southern range is an archipelago with an open passage for ships.
      // Broader islands break up the finer alpine crags on the coast.
      const sound=smooth(.78,.99,z)
      y=y*(1-.34*coast)-sound*(7+6*sin(15*a+phase))+5*coast*n(5*x,6*z)
      if(j===0)y=-16
      if(j===rings)y-=height*.64
      pos.push(x*radius,y,z*radius)
      topo.push(layer,Math.min(1,broad*2.11+ravine*2),Math.max(0,y/(base+height)))
      if(j<rings){
        const v=i*(rings+1)+j,w=(i+1)%count*(rings+1)+j
        if(random()<.5)indices.push(v,w,v+1,v+1,w,w+1)
        else indices.push(v,w,w+1,v,w+1,v+1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('terrain',new T.Float32BufferAttribute(topo,3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

export const rockVertex=`
attribute vec3 terrain;
varying vec3 hill,grad,cliff;
void main(){
  cliff=terrain;hill=position;grad=normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
export const rockFragment=`
varying vec3 hill,grad,cliff;
void main(){
  float belt=cliff.x;
  vec3 n=normalize(grad);
  vec3 dir=normalize(hill-cameraPosition);
  vec2 ripple=vec2(dot(hill.xz,vec2(.69,.41)),hill.y+.33*hill.x-.22*hill.z);
  float grain=fbm(ripple*vec2(.25,.14)+.04*hill.xz);
  float stratum=val(ripple*vec2(.61,2.5));
  float spots=val(hill.xz*.22);
  float tree=val(ripple*vec2(1.9,.22));
  float steep=clamp(n.y,0.,1.);
  float elevation=cliff.z+.19*(grain-.46)+.07*(stratum-.5)+.12*(spots-.5);
  float snowHeight=.625+.31*(1.-steep)-.28*frost;
  float snow=smoothstep(snowHeight-.09,snowHeight+.049,elevation)*smoothstep(.12,1.,belt+.24*frost);
  float forest=(1.-smoothstep(.22,.61,elevation+.16*tree))*step(belt,1.1);
  vec3 raw=mix(vec3(.082,.104,.145),vec3(.252,.239,.218),grain)*(.69+.42*stratum);
  vec3 pine=mix(vec3(.038,.087,.089),vec3(.106,.149,.118),.54*tree+.46*spots);
  raw=mix(raw,pine,forest);
  raw=mix(raw,vec3(.83,.876,.939)*(.89+.18*stratum),snow);
  float light=clamp(dot(n,normalize(vec3(solar.x*1.39-.43,max(.24,solar.y),.22))),0.,1.);
  float cut=clamp(1.15-.72*cliff.y,0.,1.);
  vec3 cool=mix(vec3(.35,.462,.605),vec3(.245,.217,.345),gold);
  vec3 direct=mix(vec3(1.03,.894,.743),vec3(1.51,.671,.32),gold);
  vec3 day=raw*(cool+direct*light*light)*cut;
  vec3 dark=raw*vec3(.052,.089,.211)*(.57+.75*light);
  vec3 body=mix(day,dark,night);
  float groundFog=1.-smoothstep(.025,.46,cliff.z+.25*(grain-.48));
  float veil=.194+.094*belt+(.52+.13*belt)*groundFog+.36*weather;
  // Drifting bands collect in hollows while the highest crags stay clear.
  float vapour=fbm(hill.xz*.029+vec2(time*.034,0.)+hill.y*.077);
  float depth=1.-smoothstep(.04,.27,abs(.346+.19*(vapour-.5)-cliff.z));
  veil+=depth*.27*smoothstep(.38,.7,vapour);
  float back=pow(max(0.,dot(solar,dir)),13.);
  vec3 air=mix(rim,zenith,.25+.09*belt);
  air*=.84+.056*belt;
  air=mix(air,vec3(1.,.651,.315),back*gold*.55*(1.-night));
  vec3 result=mix(body,air,clamp(veil,.02,.94));
  gl_FragColor=vec4(result,1.);
  #include <colorspace_fragment>
}`

// Beyond the finite shipping lanes the bay keeps going, up to the far
// headlands. Surface colour fades into the same mist as the last treeline.
export const seaVertex=`
varying vec3 point;
void main(){
  point=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
export const seaFragment=`
varying vec3 point;
void main(){
  vec3 ray=normalize(point-cameraPosition);
  vec2 ripple=point.xz*vec2(.39,1.27);
  float crest=val(ripple+vec2(-.017,.22)*time)+.41*val(ripple*2.36-vec2(.041,.37)*time);
  float dist=length(point-cameraPosition);
  vec3 mist=mix(rim,zenith,.41);
  vec3 water=mix(vec3(.022,.114,.151),vec3(.009,.018,.046),night);
  vec3 shade=mix(water,mist,smoothstep(8.,166.,dist)*.68+.125*crest);
  vec3 pick=mix(solar,lunar,night);
  shade+=vec3(.47,.38,.226)*pow(max(0.,dot(pick,normalize(vec3(ray.x,-ray.y,ray.z)))),88.)*smoothstep(.68,1.35,crest)*(1.-weather);
  float openSea=smoothstep(40.,66.,point.z);
  gl_FragColor=vec4(shade,openSea);
  #include <colorspace_fragment>
}`
