// The shoreline shader follows the actual generated island radii. Its reflected
// light paths turn with the viewer and ignite when a sanctuary is awakened.
import * as T from 'three'
import {PI,rng,TAU} from './geometry.js'
import {cyan} from './underStone.js'
const lights={bloom:0xeb7ed1,gaze:0x79f7e5,palace:0xffc266,whale:0x61ace8,bell:0xe58245,choir:0xc18aff}
export function basin(world){
  const {plan,scene,seed}=world
  const r=rng(seed+'-basin')
  const land=plan.sites.map(s=>new T.Vector4(s.x,s.z,s.r,0))
  const halos=plan.sites.map(s=>new T.Color(lights[s.kind]||cyan))
  const count=land.length
  const ferry=new T.Vector4(),clock={value:0}
  const mat=new T.ShaderMaterial({
    uniforms:{land:{value:land},halos:{value:halos},ferry:{value:ferry},clock,phase:{value:r()*TAU}},
    vertexShader:`
      varying vec2 p,eye;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        p=world.xz;
        eye=normalize(vec2(viewMatrix[0][2],viewMatrix[2][2]));
        gl_Position=projectionMatrix*viewMatrix*world;
      }
    `,fragmentShader:`
      uniform vec4 land[${count}],ferry;
      uniform vec3 halos[${count}];
      uniform float clock,phase;
      varying vec2 p,eye;
      float hash(vec2 v){
        vec3 n=fract(v.xyx*vec3(.1031,.1030,.0973));
        n+=dot(n,n.yzx+33.33);
        return fract((n.x+n.y)*n.z);
      }
      float swell(vec2 q){
        return .41*sin(q.x+cos(q.y*1.78))+.28*cos(1.63*q.y-q.x*.38)+.31*sin(q.x*2.32+q.y*.89+cos(q.x));
      }
      void main(){
        float t=clock*.44+phase;
        vec2 dims=abs(p/vec2(27.9,18.6));
        float edge=pow(dot(dims*dims,dims*dims),.25);
        float c=swell(p*.48);
        float m=swell(p*1.3+vec2(t,-t*.64)+.45*c);
        vec2 wave=p*vec2(2.5,5.3)+vec2(sin(t+p.y),cos(p.x+t*.7))*1.19;
        float n=swell(wave+vec2(t*1.8,t))+m*.59;
        float ray=pow(max(0.,1.-abs(n)),8.);
        float shimmer=smoothstep(.42,1.14,n);
        float overflow=0.;
        vec3 glow=vec3(0.);
        float d=100.;
        for(int i=0;i<${count};++i){
          vec4 island=land[i];
          vec2 delta=p-island.xy;
          float q=length(delta)-island.z;
          d=min(d,q);
          float x=dot(delta,vec2(-eye.y,eye.x)),z=dot(delta,eye);
          float l=abs(x+m*.72+n*.27);
          float stripe=smoothstep(island.z-.58,island.z+.5,z)*(1.-smoothstep(.0,6.6,z-island.z));
          glow+=halos[i]*stripe*(.42*shimmer+ray*.15+.034)*(.22+island.w*.33)/(1.+l*l);
          float shelf=1.-smoothstep(-.26,3.2,q);
          glow+=halos[i]*shelf*(.038+.118*ray)*(.36+.64*island.w);
          overflow+=shelf*(1.-smoothstep(.0,.095,abs(fract((q-m*.091)*1.4-clock*.246)-.5)))*.21;
        }
        float margin=min(d+.3*c,(.89-edge)*17.);
        float shelf=1.-smoothstep(-.65,2.69,margin+.45*m);
        float trough=smoothstep(-.82,.9,c+m*.38);
        vec3 col=mix(vec3(.002,.016,.054),vec3(.004,.106,.177),trough);
        col=mix(col,vec3(.008,.378,.382),shelf*.73);
        col+=vec3(.046,.265,.37)*(ray*(.13+.41*shelf)+shimmer*.215+overflow);
        // Diamond wakes and reflected lantern below the outbound ferry.
        vec2 b=p-ferry.xy;
        float x=dot(b,vec2(ferry.w,-ferry.z)),z=dot(b,ferry.zw);
        float line=abs(abs(x)-(.58-.376*z+.12*n));
        col+=vec3(.093,.72,.87)*(1.-smoothstep(0.,.19,line))*smoothstep(-6.,0.,z)*(1.-smoothstep(.0,.94,z));
        col+=vec3(1.,.45,.17)*(.31+.43*shimmer)/(1.+3.7*dot(b,b));
        // Below the tide is a drowned district. Its mosaic outlines show
        // through the shoals as the swells distort the water surface.
        vec2 bottom=p*.29+vec2(.44,.83)*phase+vec2(m+n*.34,n)*.016;
        bottom=mat2(.961,.28,-.28,.961)*bottom;
        vec2 block=floor(bottom);
        float stone=hash(block);
        vec2 curb=abs(fract(bottom)-.5);
        float key=max(curb.x,curb.y);
        float outline=1.-smoothstep(.019,.052,abs(key-.37));
        float cellar=1.-smoothstep(.23,.27,key);
        float light=.051*outline-.024*cellar;
        float reveal=smoothstep(.28,.93,swell(p*.41)+.23*stone+.1*m);
        col+=vec3(.183,.753,.887)*light*reveal;
        col+=glow;
        float depth=1.-smoothstep(.816,1.026,edge+.032*c);
        col=mix(vec3(.002,.004,.014),col,depth);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }
    `
  })
  const plane=new T.Mesh(new T.PlaneGeometry(68,48),mat)
  plane.rotation.x=-PI*.5;scene.add(plane)
  // Slow shoals of translucent lanternfish. The golden head leads a smaller
  // trail of fry, each school following a current through the open channel.
  const n=18*34,positions=new Float32Array(n*3),colors=new Float32Array(n*3)
  for(let i=0;i<n;i++){
    const a=r()*TAU,j=i*3
    positions[j]=r()*TAU;positions[j+1]=.12+r()*.32;positions[j+2]=a
    new T.Color(i%34?0x93ffe1:0xffbe79).multiplyScalar(i%34?.26+r()*.44:1.1).toArray(colors,j)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  geo.setAttribute('color',new T.BufferAttribute(colors,3))
  const sparkle=new T.ShaderMaterial({
    uniforms:{clock,phase:{value:r()*TAU}},blending:T.AdditiveBlending,transparent:true,depthWrite:false,vertexColors:true,
    vertexShader:`
      varying vec3 tint;
      varying vec2 head;
      uniform float clock,phase;
      void main(){
        float index=float(gl_VertexID);
        float k=floor(index/34.), f=mod(index,34.);
        float a=phase+k*2.4+.096*clock*(.79+sin(k)*.26)-f*.0062;
        float w=k<9.?18.27:7.;
        float h=k<9.?1.71:7.48;
        float spread=position.y*(.49+.027*f);
        vec3 p=vec3(w*cos(a)+3.*sin(k),.05,h*sin(2.*a)+sin(k*4.3));
        p.xz+=spread*vec2(1.9*cos(position.x),3.*sin(position.x));
        p.z+=.071*sin(clock*4.+position.z);
        vec3 dir=mat3(viewMatrix)*vec3(-w*sin(a),0.,2.*h*cos(2.*a));
        head=normalize(dir.xy);
        tint=color*(.6+.4*sin(clock*1.83+index*1.76));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_PointSize=clamp((f==0.?116.:76.)*projectionMatrix[1][1],2.,16.);
      }
    `,
    fragmentShader:`
      varying vec2 head;
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord-.5;
        p.y=-p.y;
        float x=dot(head,p),y=dot(vec2(-head.y,head.x),p);
        float f=1.-smoothstep(.03,.51,length(vec2(x,y*2.75)));
        gl_FragColor=vec4(tint,f);
        #include <colorspace_fragment>
      }
    `
  })
  const fish=new T.Points(geo,sparkle);fish.frustumCulled=false
  scene.add(fish)
  const update=(time,boat,stages)=>{
    clock.value=time
    ferry.set(boat.x,boat.z,Math.sin(boat.angle),Math.cos(boat.angle))
    for(const [i,s] of plan.sites.entries())land[i].w=(stages[s.id]?.stage||0)/4
  }
  update.dispose=()=>{mat.dispose();sparkle.dispose()}
  return update
}

// Cast the bloom halos as a single point cloud. One hand-blown lantern is
// still identifiable even when the detailed miniature is viewed at a distance.
export function lanterns(world){
  const {glows,scene}=world
  const p=[],c=[],h=[]
  for(const [x,y,z,hex,r,phase] of glows){
    p.push(x,y,z)
    c.push(...new T.Color(hex).toArray());h.push(r,phase)
  }
  const g=new T.BufferGeometry()
  for(const [attr,array,n] of [['position',p,3],['color',c,3],['halo',h,2]])g.setAttribute(attr,new T.Float32BufferAttribute(array,n))
  const mat=new T.ShaderMaterial({
    uniforms:{clock:{value:0}},vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float clock;
      attribute vec2 halo;
      varying vec3 tint;
      void main(){
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        gl_PointSize=min(190.,halo.x*900.*projectionMatrix[1][1]);
        gl_Position.z-=.015;
        tint=color*(.61+.1*sin(halo.y+clock*4.3));
      }
    `,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        float t=max(0.,1.-2.*length(gl_PointCoord-.5));
        gl_FragColor=vec4(tint,t*t*t*.49+t*.028);
        #include <colorspace_fragment>
      }
    `})
  const halo=new T.Points(g,mat)
  scene.add(halo)
  return halo
}
