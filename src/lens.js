import * as T from 'three'
import { vec,clamp,smooth } from './geometry.js'

// A single optical system is shared between the valley, every dollhouse and
// the cavern. Its scene-linear plate keeps the radiance of lanterns and sparks.
export function makeLens(renderer,scene,defaultCamera,soft){
  const hdr=!soft&&renderer.extensions.has('EXT_color_buffer_float')
  const target=new T.WebGLRenderTarget(1,1,{type:hdr?T.HalfFloatType:T.UnsignedByteType,samples:soft?0:4,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
  const diffusion=new T.WebGLRenderTarget(1,1)
  const bloom=new T.WebGLRenderTarget(1,1)
  const plate=new T.Scene(), eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
  const shader=(uniforms,fragmentShader)=>new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,vertexShader,fragmentShader:'varying vec2 v;\n'+fragmentShader})
  const lightMap=shader({image:{value:target.texture},stepUV:{value:new T.Vector2()},first:{value:true}},`
    uniform sampler2D image;
    uniform vec2 stepUV;
    uniform bool first;
    void main(){
      vec3 sum=vec3(0.);
      for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){
        vec2 n=vec2(float(i),float(j));
        vec3 p=texture2D(image,v+n*stepUV).rgb;
        float bright=max(p.r,max(p.g,p.b));
        float factor=first?smoothstep(.43,1.,bright):1.;
        sum+=min(p,vec3(1.6))*factor*exp(-.36*dot(n,n));
      }
      gl_FragColor=vec4(sum*.121,1.);
    }`)
  const u={
    projection:{value:new T.Vector4()},plate:{value:target.texture},depth:{value:target.depthTexture},pixel:{value:new T.Vector2()},radius:{value:1},edge:{value:1},
    light:{value:1},sky:{value:null},scatter:{value:diffusion.texture},halo:{value:bloom.texture},
    eyeToWorld:{value:new T.Matrix4()},clock:{value:0},altitude:{value:15},cloudiness:{value:0},outside:{value:false}
  }
  const pass=shader(u,`
    uniform sampler2D plate,depth,scatter,halo,sky;
    uniform vec2 pixel;
    uniform float radius,edge,light,altitude,clock,cloudiness;
    uniform mat4 eyeToWorld;
    uniform vec4 projection;
    float distanceAt(float z){
      return projection.w>.5 ? (projection.x*projection.y)/(projection.y-z*(projection.y-projection.x)) :
        mix(projection.x,projection.y,z);
    }
    uniform bool outside;
    float occ(float z,vec2 offset){
      float dz=z-distanceAt(texture2D(depth,v+offset).x);
      return smoothstep(.025,.169,dz)*(1.-smoothstep(.23,1.35,dz));
    }
    void main(){
      vec3 c=texture2D(plate,v).rgb;
      float rawZ=texture2D(depth,v).x;
      float z=distanceAt(rawZ);
      bool photo=projection.w>.5;
      vec2 q=(v-.5)*vec2(1.,1.35);
      float o=0.;
      vec2 dir=vec2(1.,0.);
      for(int i=0;i<12;i++){
        dir=mat2(-.737,.676,-.676,-.737)*dir;
        o+=occ(z,pixel*dir*radius*(.16+.095*float(i)));
      }
      // A tilted plane of sharpest focus. Keep individual moving figurines
      // sharp in the middle, and let lamp highlights form soft discs nearby.
      float defocus=abs((z-projection.z)/altitude);
      float blur=edge*max(smoothstep(.32,1.38,defocus)*.97,
          smoothstep(.29,.78,abs(q.y)*.89+q.x*q.x*.52));
      if(photo){
        float focus=abs(projection.z-z)/max(.5,z);
        blur=edge*(.48*smoothstep(.42,1.26,focus)+.19*smoothstep(.43,.79,length(q)));
        if(z>72.)blur*=.28;
      }
      vec3 b=c*1.9;
      dir=vec2(1.,0.);
      for(int i=0;i<12;i++){
        dir=mat2(-.737,.676,-.676,-.737)*dir;
        b+=texture2D(plate,v+dir*pixel*blur*(1.1+.37*float(i))).rgb;
      }
      c=mix(c,b/13.9,min(1.,blur*1.58));
      vec3 soften=(texture2D(plate,v+pixel*vec2(.63,0.)).rgb+texture2D(plate,v-pixel*vec2(.63,0.)).rgb+texture2D(plate,v+pixel*vec2(0.,.63)).rgb+texture2D(plate,v-pixel*vec2(0.,.63)).rgb)*.25;
      c=mix(c,soften,.165*(1.-min(blur*1.7,1.)));
      c*=1.-min(.6,.066*o);
      if(outside&&z<86.){
        vec4 hit=eyeToWorld*vec4(vec3(v,rawZ)*2.-1.,1.);
        vec3 world=hit.xyz/hit.w;
        vec2 position=world.xz+world.y*vec2(.48,.25);
        vec2 drift=vec2(-.0041,.0016)*clock;
        float shade=texture2D(sky,position*.012+drift).r*.74+texture2D(sky,position*.036+drift*1.68).r*.26;
        float cover=smoothstep(.42,.68,shade+.07*cloudiness);
        float sun=light*(1.-cloudiness*.79);
        c*=mix(vec3(1.07,1.05,1.02),vec3(.76,.82,.94),cover*sun);
        // Warm scattering into the cool shadow of the ridge.
        float haze=pow(max(0.,1.-1.27*length(v-vec2(.11,1.06))),3.);
        float beam=.74+.14*sin(v.x*18.-v.y*7.)+.07*sin(v.x*43.+v.y*22.);
        c+=vec3(.63,.37,.137)*haze*sun*beam;
        c+=vec3(.009,.007,.004)*sun;
      }
      vec3 glow=texture2D(scatter,v).rgb*.13+texture2D(halo,v).rgb*.39;
      c+=glow*mix(.91,.36,light)*vec3(1.,.91,.79);
      float lum=dot(c,vec3(.213,.715,.072));
      c=mix(vec3(lum),c,1.055);
      c*=vec3(1.071,1.045,1.046);
      c+=vec3(.001,.003,.009)*(1.-smoothstep(.0,.12,lum));
      c*=1.+.118*smoothstep(.12,.54,lum);
      c*=1.04-.315*smoothstep(.36,.8,length(q));
      c=pow(max(c,vec3(0.)),vec3(1.078,1.066,1.055));
      // Compress the brightest highlights without reducing the midtones.
      c=min(c,.78)+.22*(1.-exp(-max(c-.78,vec3(0.))/.22));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`)
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),pass);plate.add(screen)
  return (night,enabled=true,subject=scene,camera=defaultCamera)=>{
    u.projection.value.set(camera.near,camera.far,camera.userData.focus||50,camera.isPerspectiveCamera?1:0)
    const w=renderer.domElement.width,h=renderer.domElement.height
    if(target.width!==w||target.height!==h){
      target.setSize(w,h)
      diffusion.setSize(Math.ceil(w/4),Math.ceil(h/4))
      bloom.setSize(Math.ceil(w/10),Math.ceil(h/10))
    }
    const air=subject.userData.air
    u.outside.value=!!air;u.sky.value=air?.billow.value||null
    u.clock.value=air?.time.value||0;u.cloudiness.value=Math.max(air?.rain.value||0,air?.snow.value||0,air?.mist.value||0)
    u.eyeToWorld.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse)
    u.pixel.value.set(1/w,1/h);u.radius.value=clamp(h/camera.top*.102,3,16)
    u.edge.value=enabled?clamp(h/935,.74,1.34):0;u.light.value=1-night;u.altitude.value=camera.top
    renderer.setRenderTarget(target);renderer.render(subject,camera)
    const l=lightMap.uniforms
    screen.material=lightMap
    l.image.value=target.texture;l.first.value=true;l.stepUV.value.set(1.53/w,1.53/h)
    renderer.setRenderTarget(diffusion);renderer.render(plate,eye)
    l.image.value=diffusion.texture;l.first.value=false;l.stepUV.value.set(7.6/w,7.6/h)
    renderer.setRenderTarget(bloom);renderer.render(plate,eye)
    screen.material=pass;renderer.setRenderTarget(null);renderer.render(plate,eye)
  }
}
export function orbit(renderer,camera,soft){
  const initialYaw=.153, initPitch=.677, center=vec(.02,4.18,-.99), dest=center.clone()
  let yaw=initialYaw, angle=yaw, pitch=initPitch, elev=pitch, zoom=1, near=1
  let base=15,tracking=null, onAim=false, underground=false,sea=false, watching=false, room=false, framed=false, lastPanel=false
  function size(){
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,soft?1:1.8,2200/innerWidth))
    renderer.setSize(innerWidth,innerHeight)
    base=innerWidth/innerHeight<.82?16.37:15.79
    if(innerWidth/innerHeight>1.97)base=15.63
    camera.updateProjectionMatrix()
  }
  function frameRoom(){
    const a=innerWidth/innerHeight
    const inspect=document.body.classList.contains('inspecting')
    const slide=inspect&&innerWidth>650?Math.min(411,innerWidth*.47)/innerWidth:0
    lastPanel=inspect
    const half=Math.max(4.99,6.34/(a*(1-slide)))
    near=base/half
    const offset=half*a*slide
    dest.set(.57+Math.cos(angle)*offset,1.41-(inspect&&innerWidth<=650?half*.44:0),-.12-Math.sin(angle)*offset)
  }
  function step(dt){
    if(room&&framed&&lastPanel!==document.body.classList.contains('inspecting'))frameRoom()
    if(tracking){
      const pt=tracking.getWorldPosition(vec())
      dest.copy(pt);dest.y+=onAim
      const space=!watching&&innerWidth>750?Math.min(390,innerWidth*.33)/innerHeight*base/near:0
      dest.x+=Math.cos(angle)*space;dest.z-=Math.sin(angle)*space
      if(watching)dest.y-=base/near*.22
      else if(innerWidth<=750)dest.y-=base/near*.57
    }
    const l=1-Math.exp(-dt*(watching?4.6:8.9))
    center.lerp(dest,l); yaw+=(angle-yaw)*l;pitch+=(elev-pitch)*l;zoom+=(near-zoom)*l
    const h=base/zoom,w=h*innerWidth/innerHeight
    camera.left=-w;camera.right=w;camera.top=h;camera.bottom=-h;camera.updateProjectionMatrix()
    camera.position.set(Math.sin(yaw)*Math.cos(pitch)*50,Math.sin(pitch)*50,Math.cos(yaw)*Math.cos(pitch)*50).add(center);camera.lookAt(center); camera.updateMatrixWorld()
  }
  function pan(x,y){
    tracking=null;framed=false
    const f=base*2/near/innerHeight,dx=x*f,dz=y*f/Math.sin(elev)
    if(room){
      dest.x=clamp(dest.x-Math.cos(angle)*dx-Math.sin(angle)*dz,-6.5,6.5)
      dest.z=clamp(dest.z+Math.sin(angle)*dx-Math.cos(angle)*dz,-5,5)
      return
    }
    dest.x=clamp(dest.x-Math.cos(angle)*dx-Math.sin(angle)*dz,underground?-28:-44,underground?28:44)
    dest.z=clamp(dest.z+Math.sin(angle)*dx-Math.cos(angle)*dz,underground?-20:-39,underground?20:25)
  }
  function magnify(f){framed=false;near=clamp(near*f,room?.72:underground?.29:.4,room?9.65:5.4)}
  function face(y,p){angle=y;elev=p}
  function turn(dx,dy=0){angle-=dx*.006;if(room)angle=clamp(angle,-.99,1.12);elev=clamp(elev+dy*.004,room?.245:.36,1.15);if(room&&framed)frameRoom()}
  function reset(){
    tracking=null;watching=false;framed=room
    if(room){angle=.27;elev=.57;frameRoom();return}
    if(sea){
      dest.set(0,1.4,0);near=clamp(innerWidth/innerHeight*.56,.29,.94);angle=-.095;elev=.835
    }else if(underground){
      dest.set(0,1,.47);near=clamp(innerWidth/innerHeight*.51,.30,.75);angle=-.085;elev=.916
    }else{dest.set(.02,4.18,-.99);near=1;angle=initialYaw;elev=initPitch}
  }
  function layer(below,inside=false,aboard=false){underground=below;room=inside;sea=aboard;reset();step(4)}
  function region(){tracking=null;angle=.04;elev=.962;near=clamp(innerWidth/innerHeight*.305,.41,.635);dest.set(0,1,-16)}
  function focus(obj,offset,scale,cinematic=false){
    tracking=obj;onAim=offset;watching=cinematic;framed=false
    near=scale*(cinematic?.82:1)*clamp(innerWidth/innerHeight*1.5,.7,1)
    elev=underground?.716:offset<1.2?.48:.615
    if(watching)angle=angle%(2*Math.PI)*.12+.19
  }
  size();step(1);window.addEventListener('resize',()=>{size();if(room&&framed)frameRoom();else if(underground&&!tracking)reset()})
  function snapshot(){
    return [center.x,center.y,center.z,yaw,pitch,zoom].map(v=>+v.toFixed(5)).join(',')
  }
  function restore(code){
    const values=code.split(',').map(Number)
    if(values.length!==6||!values.every(Number.isFinite))return
    const [x,y,z,a,p,n]=values
    tracking=null;framed=false;watching=false
    dest.set(clamp(x,-70,70),clamp(y,-32,32),clamp(z,-70,70))
    angle=a%(2*Math.PI);elev=clamp(p,.245,1.15);near=clamp(n,underground?.29:.4,9.65);step(5)
  }
  return {step,reset,layer,face,turn,pan,magnify,focus,region,snapshot,restore,untrack:()=>{tracking=null},get tracking(){return tracking},get zoom(){return zoom}}
}
