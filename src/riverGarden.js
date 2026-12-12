import {waterGarden} from './pondLife.js'
// Surveys the actual seeded shoreline. On each shelf, stones and rooted
// rushes remain fixed while the pads and seed heads react to water and wind.
import * as T from 'three'
import {rng,tint,Batch,TAU,clamp} from './geometry.js'

const {cos,sin,floor,abs}=Math
const side=[-1,1]
const grey=[0x6d6b62,0x938571,0x968b77,0x64645d,0xb89978,0x927b66]
const seaweed=[0x506e31,0x63833d,0x657d35,0x8a973a,0x909d45,0xa8ad44]
const alpine=[0x609a3b,0x67803e,0x729343,0x4a692f]
const petals=[0xffdb6d,0xfbc148,0xffefe0,0xaca1df,0x746cb5]

function leafBand(b,x,y,z,a,length,spread,width,shade,droop=0){
  const base=b.p.length/3
  const c=cos(a),s=sin(a),color=new T.Color(shade)
  for(let j=0;j<4;j++){
    const u=j/3,w=width*(j===3?.025:1-.49*u)
    const bend=spread*(.27*u+.73*u*u)
    for(const d of side){
      const k=(.43+.65*u)*(d<0?.81:1.12)
      b.p.push(x+s*bend+c*d*w,y+length*u-droop*u*u*u,z+c*bend-s*d*w)
      b.n.push(-s*.64,.68+.31*u,-c*.64)
      b.c.push(color.r*k,color.g*k,color.b*k)
    }
    if(j){
      const i=base+2*j
      b.i.push(i-2,i-1,i+1,i+1,i,i-2)
    }
  }
}

// Lily pads are concave fans with raised edges and an open cleft. All
// vertices in a cluster share the same vertical offset at a particular level.
function pad(b,x,y,z,r,a,shade){
  const base=b.p.length/3, col=new T.Color(shade)
  b.p.push(x,y,z);b.n.push(0,1,0);b.c.push(col.r*.51,col.g*.63,col.b*.77)
  for(let j=0;j<15;j++){
    const theta=a+j*TAU/14.82
    const scale=r*(.955+.043*cos(j*2.46))
    const k=1.04+.19*cos(j*4.32)
    b.p.push(x+scale*sin(theta),y+.009+.007*cos(2.12*j),z+scale*cos(theta)*.87)
    b.n.push(-.085*sin(theta),.994,-.085*cos(theta))
    b.c.push(col.r*k,col.g*k,col.b*k)
    if(j)b.i.push(base,base+j,base+j+1)
  }
}

export function riverGarden(map,parent,clock,ecology,freeze){
  const bed=new Batch(),bank=new Batch(),pads=new Batch(),r=rng(map.seed+':thalweg')
  const choose=list=>list[floor(r()*list.length)]
  const color=(list,lo=.79)=>tint(choose(list),lo+.3*r())
  const verge=(sign,z,y)=>{
    const mid=map.riverX(z)
    let l=.45,h=map.rWidth(z)+1.1
    for(let i=0;i<10;i++){
      const u=(h+l)*.5
      if(map.height(mid+u*sign,z)>y)h=u
      else l=u
    }
    return mid+sign*(h+l)*.5
  }
  // Greywacke and quartz shoals form lines parallel to the current.
  for(const sign of side){
    for(let i=0;i<132;i++){
      const z=-10.2+21.1*i/132+r()*.09
      if(abs(z+2.6)<.9||abs(z-map.bridgeZ)<1.26||Math.sin(3.03*z+sign*1.62)>.75)continue
      const x=verge(sign,z,-.63+r()*.34)
      for(let j=0;j<5;j++){
        const u=x+(r()-.5)*.58,v=z+(r()-.5)*.39
        const y=map.height(u,v),s=.022+.112*r()**2
        if(y<-.765||y>.045)continue
        bed.rock(color(grey,y<-.45?.55:.77),u,y+.006,v,s,.5*s,s*(.67+r()*.92),r()*TAU,(r()-.5)*.23,(r()-.5)*.34)
        if(y>-.41&&s>.072&&r()>.62)bed.dot(color(alpine),u,y+s*.38,v,.76*s,.19*s,.72*s,r()*TAU)
      }
    }
    for(let i=0;i<76;i++){
      const z=-10.17+21.11*r()
      if(abs(z+2.6)<1.14||abs(z-map.bridgeZ)<1.34||cos(3.71*z+sign*1.87)>.31)continue
      const x=verge(sign,z,-.33+.41*(r()-.5)),y=map.height(x,z)
      if(y>.31||y<-.83)continue
      const size=.55+.53*r(),tall=r()>.69
      for(let j=0;j<12;j++){
        const u=x+(r()-.5)*.187,v=z+(r()-.5)*.25,angle=j*2.4+.15*r()
        const stem=(tall?.71:.44)*(.63+.58*r())*size
        leafBand(bank,u,y-.062,v,angle,stem,.15+r()*.22,.016+r()*.019,color(seaweed),.025+.18*r())
      }
      if(tall){
        for(let j=0;j<4;j++){
          const u=x+(r()-.5)*.27,v=z+(r()-.5)*.3,tip=y+size*(.598+.41*r())
          bank.beam(0x747840,u,y-.032,v,u+.042,tip+.124,v,.011)
          bank.cyl(0x915f33,u+.036,tip,v,.03,.178,.03,0,0,-.044)
          bank.dot(0xc8a461,u+.04,tip+.084,v,.029,.043,.028)
        }
      }else{
        const flower=choose(petals)
        for(let k=0;k<2;k++){
          const u=x+(r()-.5)*.26,v=z+(r()-.5)*.23,t=y+size*(.35+r()*.17)
          bank.beam(0x65883b,u,y-.034,v,u,t,v,.013)
          for(let j=0;j<5;j++){
            const a=j*TAU/5
            bank.dot(flower,u+.045*sin(a),t+.013,v+.045*cos(a),.04,.032,.057,a,.3)
          }
          bank.dot(0xf0a443,u,t+.032,v,.028,.028,.029)
        }
      }
    }
    // Leave clear stretches between the small colonies of flowering pads.
    for(const z0 of [-8.24,.21,5.16,8.15,9.67]){
      const centreZ=z0+sign*.433+r()*.115
      const centreX=verge(sign,centreZ,-.72)-.215*sign
      let bud=false
      for(let q=0;q<13;q++){
        const angle=q*2.4,dist=.189*Math.sqrt(q)
        const x=centreX+.61*dist*sin(angle),z=centreZ+dist*cos(angle),rad=.062+r()*.103
        if(map.height(x,z)>-.761||abs(x-map.riverX(z))<1.04)continue
        const y=-.657+r()*.012
        pad(pads,x,y,z,rad,angle,choose([0x438055,0x5a8541,0x627d38,0x859447,0x479271]))
        if(bud&&r()>.16||rad<.082)continue
        bud=true
        const tip=r()>.62?0xffd6bb:0xffefd7
        for(let j=0;j<9;j++){
          const a=.26+TAU*j/9
          pads.dot(tip,x+.04*sin(a),y+.038,z+.04*cos(a),.023,.025,.069,a,-.38)
          if(j%2===0)pads.dot(0xffbd84,x+.018*sin(a),y+.059,z+.018*cos(a),.023,.022,.05,a,-.67)
        }
        pads.rock(0xf5a32a,x,y+.074,z,.028,.021,.028)
      }
    }
  }
  const stones=bed.mesh(null,false)
  stones.name='Waterline shingle'
  parent.add(stones)
  const air={value:new T.Vector4()}
  function ledge(batch,floating){
    const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
    m.customProgramCacheKey=()=>floating?'river-pad-2':'water-grass-2'
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{bankFlow:clock,waterline:air,bankState:ecology,bankIce:freeze})
      s.vertexShader='uniform float bankFlow;uniform vec4 waterline;uniform vec4 bankState;uniform float bankIce;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float reedPhase = 4.7*position.x+position.z*2.11+bankFlow*1.66;
        float surge = 1.-smoothstep(.46,1.,length(vec2((position.x+10.7)/7.5,(position.z-6.24+.13*(position.x+10.7))/5.32)));
        ${floating?`
          float down=smoothstep(-2.79,-2.41,position.z);
          transformed.y+=(1.-down)*waterline.x-down*waterline.y*(1.-smoothstep(1.35,4.3,position.z))+surge*waterline.z;
          transformed.y+=.006*sin(reedPhase)-.41*waterline.w;
          transformed.x+=.019*cos(reedPhase*.33);
        `:`
          transformed.x+=.031*sin(reedPhase*.44)*smoothstep(-.4,.47,position.y);
          transformed.z+=.015*sin(reedPhase)*smoothstep(-.4,.46,position.y);
        `}
      `)
      s.fragmentShader='uniform vec4 bankState;uniform float bankIce;uniform vec4 waterline;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float stress=clamp(.81*bankState.x+.51*bankIce+waterline.w,0.,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.165,.063)*(.53+diffuseColor.g),stress);
      `)
    }
    const mesh=batch.mesh(m,false)
    mesh.userData.dynamic=true
    mesh.name=floating?'Lilies on the millpond':'Flag irises and rushes'
    parent.add(mesh)
  }
  ledge(bank,false);ledge(pads,true)
  const pond=waterGarden(map,parent,clock)
  return (rise,drop,overflow,town)=>{
    const days=(town?.time||0)+1/3,season=floor(days/12)%4
    const dormancy=season===3?1:season===2?clamp(days%12*.079):season===0?clamp((town?.climate?.snow||0)/12):0
    air.value.set(rise,drop,overflow,dormancy)
    pond.update(town)
  }
}
