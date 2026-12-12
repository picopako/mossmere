// The choir sits in a bowl of gilt stone. The pilasters are laid out as
// chords of the same ellipse as the steps, so the open bays look out to sky.
import * as T from 'three'
import {Interior} from './inside.js'
import {PI,TAU,cos,sin,brass,gold,bronze,ivory,tea,oak,ink,tint,hoop,shaft,tip,disk,facet,sphere,candle,book,table,Mason} from './insideKit.js'
import {makePerson} from './actors.js'
import {equip,gesture} from './roomRoutesGestures.js'

const sides=[-1,1]
const deep=0x10283f, midnight=0x151b39, jade=0x116568, azure=0x027c92, pearl=0xe8dbbf, amber=0xffc365, dark=0x332239
const paints=[
  [0x50edd3,0x207ba0,0xffad5b,0x4271dc],
  [0x91dcff,0x3d58be,0xe679a8,0x795cca],
  [0x4ffad2,0x239b84,0xffba37,0x2663a3],
  [0x59cddd,0x145091,0xfa7882,0x9543ad]
]
const rim=new T.CylinderGeometry(1,1,1,80)
const shell=new T.SphereGeometry(1,40,22)
const stages=['Wind chapel','Glass choir','Hall of the singers','Celestial conservatory']
export class SkySanctum extends Interior{
  place(){return {id:'sanctum',name:'Choir of Tides',type:'sanctum',level:1}}
  evolution(t){
    const level=t.sky?.city||1
    return {stage:level,key:'choir-'+level+'-'+(t.sky?.songs?.length||0),name:stages[level-1]}
  }
  layout(m,{stage}){
    this.exhibits=new Map()
    this.glass=m.pick(paints)
    if(!this.sky){
      this.sky=this.scene.children.find(o=>o.geometry?.type==='PlaneGeometry').material
      this.sky.uniforms={clock:this.time,day:this.day,seed:{value:23*m.world.glass[0]%533}}
      this.sky.fragmentShader=clouds
      this.water=new T.ShaderMaterial({uniforms:{clock:this.time},vertexShader:`
        varying vec2 p;
        void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader:pool})
    }
    foundation(m,stage)
    arcade(m,stage)
    armillary(m,stage)
    musicians(m,stage)
  }
  update(time,dt,town){
    const changed=super.update(time,dt,town)
    this.key.color.set(0xffe4c5)
    this.hemi.intensity+=.21+.19*(1-this.day.value)
    this.key.intensity+=.28+.35*(1-this.day.value)
    this.rim.color.set(0x85dfff)
    this.rim.intensity=1.29
    this.flame.position.set(0,2.05,-.3)
    this.flame.color.set(this.glass[0])
    this.flame.intensity=3.76+.81*sin(time*1.22)
    this.luminous.color.set(0xfff6ee).multiplyScalar(1.18)
    if(this.call){
      const {ctx,pulses,start}=this.call
      const now=ctx.currentTime
      const sound=pulses.reduce((intensity,t)=>Math.max(intensity,1-Math.abs(now-t)*5),0)
      const bass=Math.max(0,1-Math.abs(now-start-.66)*.89)
      this.luminous.color.multiplyScalar(1+.58*sound)
      this.flame.intensity+=sound*4.6+bass*11
      if(now>start+3)this.call=null
    }
    return changed
  }
  dispose(){
    // Actor pigments belong to the whole valley. Only the stage owns
    // the keepers' geometries.
    for(const o of this.exhibits.values())o.traverse(node=>{
      if(node.isMesh)node.material=this.rock
    })
    super.dispose()
  }
}

const clouds=`
varying vec3 pos;
uniform float clock,day,seed;
float hash(vec2 p){ return fract(sin(dot(p,vec2(13.9,51.22)))*3834.71); }
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
void main(){
 vec2 p=pos.xy*.36+vec2(seed+.033*clock,.007*clock);
 float f=0.,w=.48;
 for (int i=0;i<5;i++){ f+=noise(p)*w; p=mat2(1.66,1.13,-1.13,1.66)*p+1.34;w*=.53; }
 float shadow=.33+.67*smoothstep(2.5,6.7,length(pos.xy*vec2(.93,1.22)));
 float a=pow(max(0.,f*1.42-.39),1.92);
 vec3 sky=mix(vec3(.012,.023,.081),vec3(.017,.084,.13),day);
 sky+=mix(vec3(.089,.147,.24),vec3(.19,.31,.389),day)*a;
 sky+=vec3(.25,.126,.154)*smoothstep(.51,.81,f)*day;
 gl_FragColor=vec4(sky*shadow,1.);
 #include <colorspace_fragment>
}`
const pool=`
varying vec2 p;
uniform float clock;
void main(){
 float d=length(p),a=atan(p.y,p.x+.0001);
 float r=sin(d*37.-clock*2.6+2.*sin(p.x*15.+clock*.62)+sin(p.y*17.));
 float sparkle=pow(max(0.,r),12.)*(.55+.45*sin(7.*a+clock));
 float froth=smoothstep(1.31,1.38,d+.016*r);
 vec3 c=mix(vec3(.012,.14,.19),vec3(.037,.57,.66),.45+.28*r+.26*sin(18.*d+clock));
 c=(.42+.62*smoothstep(0.,.92,d))*c+vec3(.66,1.,.88)*(.46*sparkle+froth);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`

function foundation(m,stage){
  const {b,g}=m
  for(const [c,y,r,h] of [[bronze,-.597,4.28,.19],[gold,-.493,4.44,.067],[deep,-.282,4.58,.36],[brass,-.122,4.65,.098],[gold,-.034,4.59,.067],[midnight,-.014,4.49,.05]]){
    b.shape(rim,c,0,y,0,r,h,r*.8)
  }
  for(let i=0;i<100;i++){
    const a=TAU*i/100,x=sin(a),z=cos(a)
    b.box(i%2?jade:deep,x*4.58,-.29,z*3.67,.217,.223,.09,a)
    b.box(i%2?gold:brass,x*4.58,-.289,z*3.67,.091,.091,.115,a,0,PI*.25)
    if(!(i%5))facet(g,amber,x*4.582,-.29,z*3.69,.038)
  }
  // Tesserae are radial bands with a pair of inlaid brass meridians.
  for(let j=0;j<9;j++){
    const n=32+8*j,r=1.746+j*.315
    for(let i=0;i<n;i++){
      const a=TAU*i/n,s=sin(a),c=cos(a)
      const color=(j===0||j===7)?i%2?pearl:brass:j===3?jade:(j+i)%2?0x275071:0x1c3859
      const dy=.013+(j%2)*.003
      b.box(m.tone(color,.73,.48),r*s,dy,c*r*.8,TAU*r/n*.933,.04,.283,a)
      if(j===3||j===6)b.box(j===6?gold:0x9deac7,r*s,.04,c*r*.8,.102,.018,.102,a+PI/4)
    }
  }
  const ring=new T.TorusGeometry(1,.009,5,80)
  for(const radius of [2.53,2.99,3.98,4.27,4.455])b.shape(ring,brass,0,.042,0,radius,radius*.8,radius,0,PI/2)
  for(const [c,y,r,h] of [[deep,.047,1.68,.154],[brass,.133,1.6,.055],[jade,.208,1.56,.157],[gold,.31,1.61,.06],[deep,.344,1.516,.04]]){
    b.shape(rim,c,0,y,-.29,r,h,r)
  }
  const mirror=new T.Mesh(new T.CircleGeometry(1.382,72),m.world.water)
  mirror.rotation.x=-PI/2;mirror.position.set(0,.368,-.29);m.root.add(mirror)
  for(let i=0;i<36;i++){
    const a=i*TAU/36
    b.box(i%2?pearl:0x88cbce,sin(a)*1.49,.376,-.29+1.49*cos(a),.245,.069,.179,a)
    facet(i%3?b:g,i%3?brass:m.world.glass[0],sin(a)*1.555,.207,-.29+cos(a)*1.555,.085)
  }
  for(let i=0;i<6+stage*2;i++){
    const a=i*TAU/(6+stage*2)+m.r()*.135,r=1.04+m.r()*.21
    lotus(m,r*sin(a),.39,r*cos(a)-.29,.8+m.r()*.87)
  }
  // Front steps and a projecting prow with paired lamps.
  for(let i=0;i<5;i++){
    const z=3.41+i*.185,w=2.43-.24*i
    b.box(i%2?deep:jade,0,-.04-i*.12,z,w,.169,.31)
    b.box(brass,0,.024-i*.12,z+.139,w,.033,.059)
    b.box(dark,0,.055-i*.12,z,.727,.022,.29)
    for(const s of sides)b.box(gold,s*.318,.071-i*.12,z,.024,.022,.28)
  }
  for(const s of sides){
    for(let j=0;j<4;j++)candle(m,s*(1.25+j*.289),.07,3.11-.101*j,.62+.37*sin(j*7),j===1)
  }
}
function lotus(m,x,y,z,k){
  const {b,g}=m
  b.cyl(jade,x,y,z,.146*k,.018,.131*k)
  for(let j=0;j<8;j++){
    const a=j*TAU/8
    b.rock(j%2?0xf6a7b4:0xe4789b,x+sin(a)*.051*k,y+.052*k,z+cos(a)*.051*k,.044*k,.083*k,.032*k,a,.734)
  }
  facet(g,0xffedbb,x,y+.097*k,z,.046*k)
}
const pillars=[[1.6,-3,3.208],[3.121,-2.27,2.955],[4.12,-.931,2.421],[4.26,.739,1.986],[3.794,1.907,.813]]
function arcade(m,stage){
  const {b,g}=m
  const crest=m.world.glass[0]
  const bays=stage===1?1:stage===2?2:3
  arch(m,3.2,2.721,-3)
  if(stage>=2)fan(m,stage)
  for(const s of sides){
    for(let i=0;i<=bays;i++){
      const [u,z,h]=pillars[i],x=s*u
      post(m,x,z,h+(i===0?.16:0),i===0)
      if(i===0)continue
      const [v,Z]=pillars[i-1]
      const length=Math.hypot(u-v,z-Z)
      m.at(s*(u+v)*.5,0,(z+Z)*.5,-Math.atan2(s*(z-Z),u-v),()=>{
        arch(m,length,h,0)
        if(stage>=2&&i<=2)window(m,h,length)
        else{
          for(const k of [-1,0,1]){
            const x=k*.36,d=(1-Math.abs(k))*.239,top=h+.479
            shaft(b,gold,[x,top,0],[x,h-.42-d,0],.011)
            lamp(m,x,h-.42-d,0,k?.65:1)
          }
        }
        b.box(deep,0,.381,0,length,.612,.357)
        b.box(brass,0,.709,0,length,.068,.392)
        for(const k of sides){
          b.box(jade,k*.396,.38,.18,.561,.423,.072)
          b.box(brass,k*.396,.38,.225,.242,.242,.047,0,0,.7854)
          b.dot(crest,k*.396,.38,.259,.107,.13,.055)
        }
      })
    }
    if(stage>=3){
      const [a,bay]=pillars[1]
      for(let i=0;i<4;i++){
        const ang=(.177+i*.387)
        const x=s*(a-.318*sin(ang)),z=bay+.249*cos(ang)
        vine(m,x,2.762-.217*i,z,.817+m.r()*.49)
      }
    }
    if(stage===4){
      const x=4.113*s,z=1.651
      for(const [c,r,h,H] of [[deep,.85,.269,.51],[gold,.885,.526,.089],[jade,.749,.622,.116],[brass,.796,.706,.052]]){
        disk(b,c,x,h,z,r,H)
      }
      tree(m,x,.728,z,s)
    }
  }
  // The three-point suspension leaves the back arch open to the sky.
  for(const s of sides){
    const A=[1.59*s,3.369,-3.011],B=[0,4.365,-.278]
    for(const [r,c] of [[.076,bronze],[.029,gold]]){
      shaft(b,c,[A[0],A[1]+r,A[2]],B,r)
    }
    for(let j=0;j<15;j++){
      const f=j/15
      const x=A[0]*(1-f),z=A[2]*(1-f)+B[2]*f,y=A[1]*(1-f)+B[1]*f
      facet(b,j%3?brass:gold,x,y+.061,z,j%3?.082:.116)
      if(j%3===0&&stage>1){
        shaft(b,gold,[x,y,z],[x,y-.227,z],.016)
        facet(g,crest,x,y-.276,z,.059,.121,.059)
      }
    }
    if(stage>=3){
      // The crown borrows the radial form of the flower in the vault.
      const C=[s*3.08,2.975,-2.217],D=[0,4.51,-.272]
      let pt=C
      for(let j=1;j<=28;j++){
        const f=j/28,x=C[0]*(1-f),z=C[2]*(1-f)+D[2]*f
        const y=C[1]*(1-f)+D[1]*f+.601*sin(PI*f)
        shaft(b,brass,pt,[x,y,z],.064)
        shaft(b,gold,[pt[0],pt[1]+.077,pt[2]],[x,y+.077,z],.021)
        pt=[x,y,z]
        if(j%3===1){
          const h=.071+.187*sin(PI*f)
          tip(b,gold,x,y+h*.51,z,.061,h)
          facet(g,crest,x,y+h,z,.041)
          if(stage===4&&j%2===1){
            const l=.356+.158*cos(f*TAU)
            shaft(b,brass,pt,[x,y-l,z],.013)
            b.pole(gold,x,y-l-.021,z,.113,.136,.113)
            disk(b,brass,x,y-l-.086,z,.122,.031)
            facet(g,amber,x,y-l-.119,z,.057)
          }
        }
      }
    }
  }
  disk(b,brass,0,4.371,-.278,.286,.127)
  disk(b,gold,0,4.437,-.278,.256,.052)
  sphere(b,jade,0,4.559,-.278,.192,.167,.192)
  tip(b,gold,0,4.821,-.278,.098,.361)
  facet(g,crest,0,4.992,-.278,.079,.132,.079)
}

function fan(m,stage){
  const {b,g}=m,glass=m.world.glass,z=-2.866,h=2.722
  const count=12+2*Math.floor(m.r()*4)
  const P=(a,r)=>[r*cos(a),h+r*1.05*sin(a),z]
  let prev
  for(let i=0;i<=48;i++){
    const a=i*PI/48
    const pt=P(a,1.093)
    if(i)shaft(b,gold,prev,pt,.021)
    prev=pt
  }
  for(let i=0;i<count;i++){
    const a=PI*i/count,q=PI*(i+1)/count,v=(a+q)/2
    const A=P(a,1.093),B=P(q,1.093),C=P(a,1.52),D=P(q,1.52)
    const E=P(v,1.335)
    const points=[A,B,D,C,A]
    for(let j=0;j<4;j++){
      const p=points[j],u=points[j+1],idx=g.p.length/3
      const color=tint(glass[(i+j)%2?1:3],.251+m.r()*.352)
      for(const pt of [p,u,E]){g.p.push(...pt);g.n.push(0,0,1);g.c.push(color.r,color.g,color.b)}
      g.i.push(idx,idx+1,idx+2,idx,idx+2,idx+1)
      shaft(b,j===0?gold:bronze,p,E,.012)
    }
    shaft(b,brass,A,C,.027)
    facet(g,glass[i%2?0:2],...E,.053,.076,.042)
    if(stage>2&&i%2){
      const p=P(a,1.091),d=.152+m.r()*.334
      shaft(b,brass,p,[p[0],p[1]-d,z],.011)
      facet(b,gold,p[0],p[1]-d,z,.082,.129,.074)
      facet(g,glass[0],p[0],p[1]-d,z+.04,.047,.111,.052)
    }
  }
}

function post(m,x,z,h,major){
  const {b,g}=m,r=major?.229:.174
  disk(b,deep,x,h*.5,z,r,h)
  for(const [Y,w,d,c] of [[.125,1.56,.25,ink],[.263,1.46,.063,gold],[.385,1.232,.196,jade],[.528,1.34,.083,brass],[h-.325,1.104,.039,gold],[h-.165,1.21,.096,brass],[h-.044,1.426,.134,pearl],[h+.01,1.442,.062,gold]]){
    disk(b,c,x,Y,z,r*w,d)
  }
  for(let i=0;i<9;i++){
    const a=TAU*i/9
    b.pole(i%3?pearl:gold,x+sin(a)*r,h*.5+.135,z+cos(a)*r,r*.176,h-.803,r*.176)
    if(i%3===0)b.dot(gold,x+sin(a)*r*1.236,h-.239,z+cos(a)*r*1.236,.069,.116,.069)
  }
  tip(b,jade,x,h+.347,z,r*1.43,.653)
  tip(b,gold,x,h+.592,z,r*.652,.382)
  facet(g,m.world.glass[0],x,h+.841,z,.048,.086,.048)
  lamp(m,x,h-.574,z+.318,.7)
}
function lamp(m,x,y,z,k){
  const {b,g}=m
  tip(b,brass,x,y+.141*k,z,.141*k,.178*k)
  for(const s of sides)disk(b,gold,x,y+s*.128*k,z,.138*k,.057*k)
  b.pole(bronze,x,y-.202*k,z,.076*k,.165*k,.076*k)
  facet(g,amber,x,y,z,.156*k,.192*k,.156*k)
  for(let i=0;i<5;i++){
    const a=i*TAU/5
    b.cyl(brass,x+k*.121*sin(a),y,z+k*.121*cos(a),.013*k,.256*k,.013*k)
  }
  m.light(x,y,z+.084,amber,k*1.016,2.14,.641*k)
}

function arch(m,len,base,z){
  const {b,g}=m,R=len*.5,rise=R*1.047
  for(let j=0;j<26;j++){
    const a=PI*j/26,A=a+PI/26,mid=(a+A)*.5
    const w=PI/26*(R+.025)
    b.box(j%2?0xc5c3ae:pearl,(R+.052)*cos(mid),base+(rise+.052)*sin(mid),z,w*1.25,.187,.326,0,0,mid-PI*.5)
    for(const [rr,dy,c,r,t] of [[R-.071,rise-.071,brass,.043,.152],[R+.105,rise+.105,jade,.067,.159],[R+.166,rise+.166,gold,.024,.16]]){
      shaft(b,c,[rr*cos(a),base+dy*sin(a),z+t],[rr*cos(A),base+dy*sin(A),z+t],r)
    }
    if(j%2===0)facet(g,m.world.glass[2],(R+.114)*cos(a),base+(rise+.114)*sin(a),z+.218,.049)
  }
}
function window(m,y,len){
  const {b,g}=m
  const colors=m.world.glass,N=16
  const rr=Math.min(.645,len*.37),height=y-.435
  const pick=m.r()>.5?1:3
  const point=(radius,a)=>[radius*cos(a),height+radius*sin(a)]
  // The lead lines are raised above the painted glass. Each petal is cut
  // from a pair of triangles, giving the rose the grain of real panes.
  function glass(c,A,B,C){
    const i=g.p.length/3,k=tint(c,.52+.42*m.r())
    for(const [x,y] of [A,B,C]){
      g.p.push(x,y,.001);g.n.push(0,0,1);g.c.push(k.r,k.g,k.b)
    }
    g.i.push(i,i+1,i+2,i,i+2,i+1)
  }
  for(let i=0;i<N;i++){
    const a=TAU*i/N,d=a+TAU/N,v=a+PI/N
    const inner=point(rr*.236,a),outer=point(rr,a),inner2=point(rr*.236,d),outer2=point(rr,d)
    const star=point(rr*(i%2?.61:.849),v)
    glass(colors[i%2?0:2],inner,star,inner2)
    glass(colors[pick],outer,outer2,star)
    glass(colors[2],outer,star,inner)
    glass(colors[i%2?3:0],inner2,star,outer2)
    for(const [P,Q] of [[inner,outer],[inner,star],[inner2,star]])shaft(b,deep,[...P,.018],[...Q,.018],.014)
    if(i%2===0)facet(b,gold,star[0],star[1],.05,.048)
  }
  for(const r of [rr,rr*.244])hoop(b,gold,0,height,.038,r,.035,32)
  facet(g,amber,0,height,0,.143,.143,.083)
  for(const s of sides){
    for(let j=0;j<2;j++){
      const x=s*(.162+.349*j),L=height-.157-.355*(1-j)
      const h=L-.704
      g.box(tint(colors[j?1:3],.53),x,.704+h*.5,-.064,.311,h,.043)
      b.box(brass,x,.704+h*.5,-.008,.018,h,.031)
      for(let k=1;k<=Math.ceil(h*3);k++){
        const q=.704+h*k/(Math.ceil(h*3)+1)
        b.box(gold,x,q,.013,.107,.107,.024,0,0,.785)
        b.box(ink,x,q,.04,.31,.023,.027)
      }
    }
    for(const r of [.327,.659])b.box(brass,s*r,y*.5+.45,0,.038,y-.3,.074)
    b.beam(gold,0,y+.336,.003,s*.611,height+.224,.003,.021)
  }
  m.light(0,height,.188,colors[pick],1.501,2.53,.822)
}

function vine(m,x,y,z,h){
  const {b}=m
  let p=[x,y,z]
  const first=m.pick([0xa965cd,0xb17aed,0xd6afff,0xb15ac1,0x9eaccf])
  for(let i=0;i<15;i++){
    const a=i*2.36,u=i/15,X=x+.051*sin(a),Z=z+.031*cos(a)
    const Y=y-u*h,w=.153*(1-u*.67)
    shaft(b,0x315848,p,[X,Y,Z],.014)
    b.rock(i<4?m.pick([0x38834b,0x55ab67,0x408856]):m.tone(first),X,Y,Z,w,w*.862,w*.862,a,.522)
    p=[X,Y,Z]
  }
}
function tree(m,x,y,z,s){
  const {b}=m
  for(let i=0;i<10;i++){
    const a=i*2.39,h=.93+.514*m.r(),w=.24+.484*m.r()
    const A=[x,y,z],B=[x+.31*s,y+h*.59,z+.11*cos(a)],C=[x+.237*s+w*sin(a),y+h,z+w*cos(a)]
    b.beam(tea,...A,...B,.108)
    b.beam(oak,...B,...C,.057)
    b.puff(m.pick([jade,0x349276,0x73b68d,0x317f66]),...C,.353,.215,.377)
    for(let j=0;j<9;j++){
      const X=C[0]+.255*sin(j*2.372),Y=C[1]+.179*m.r(),Z=C[2]+.247*cos(j*2.372)
      b.rock(m.pick([0xac599a,0xe597aa,0xffdbcc,0xc58dc8]),X,Y,Z,.096,.082,.097)
    }
    if(i%2===0)vine(m,...C,.513+.263*m.r())
  }
  for(let j=0;j<7;j++)lotus(m,x+.61*sin(j),y,z+.62*cos(j),.819)
}
function exhibit(m,id,name,keeper,x,y,z,a,description){
  const o=new T.Group()
  o.position.set(x,y,z);o.rotation.y=a
  o.name=name
  o.userData={kind:'instrument',key:'instrument:'+id,id,name,keeper,description}
  m.root.add(o)
  m.world.exhibits.set(id,o)
  return new Mason(m.world,o,id)
}
function armillary(m,stage){
  const A=exhibit(m,'sphere','The star cradle',2,0,2.451,-.278,0,'A small sea hangs over the lilies. The brass meridians turn at different speeds, carrying the sun and moon through the constellations. Catch a reflection between the petals and you can read the season on the underside of the world.')
  const {b,g,r}=A
  const light=m.world.glass
  // A double gimbal hangs from the ceiling. The shafts pass through the
  // pivots, keeping the globe still at the centre as the other axes turn.
  shaft(b,gold,[0,1.922,0],[0,1.347,0],.047)
  disk(b,brass,0,1.708,0,.113,.161)
  sphere(b,gold,0,1.515,0,.11)
  const n=9+Math.floor(r()*3)
  const world=A.mobile(0,0,0,(b,g)=>{
    b.shape(shell,0x113b6e,0,0,0,.673)
    for(let i=-2;i<=2;i++){
      const d=.654*sin(i*.46)
      hoop(b,i?azure:gold,0,d,0,Math.sqrt(.68**2-d*d),i?.009:.019,48,true)
    }
    for(let j=0;j<6;j++){
      const u=j*PI/6
      let p
      for(let i=0;i<=48;i++){
        const a=i*TAU/48
        const pt=[.677*cos(a)*cos(u),.677*sin(a),.677*cos(a)*sin(u)]
        if(i)shaft(b,j%2?brass:azure,p,pt,.009)
        p=pt
      }
    }
    for(let land=0;land<n;land++){
      const a=r()*TAU,h=(r()-.5)*2.03
      let x=a,y=h
      for(let j=0;j<18;j++){
        const d=.667
        x+=.16*(r()-.43);y+=.14*(r()-.5)
        const X=d*sin(x)*cos(y),Y=d*sin(y),Z=d*cos(x)*cos(y)
        b.rock(A.pick([0x358c89,0x79b399,0x439890,0x429695]),X,Y,Z,.069,.066,.047,x,-y)
        if(j===1)facet(g,0xffffb1,1.091*X,1.091*Y,1.091*Z,.031)
      }
    }
    for(const s of sides){
      for(const [y,r,h] of [[.644,.237,.037],[.699,.106,.091],[.761,.063,.052]]){
        disk(b,gold,0,s*y,0,r,h)
      }
    }
  },(o,t)=>{o.rotation.order='ZXY';o.rotation.z=.351;o.rotation.y=t*.231})
  world.name='Celestial globe'
  for(let i=0;i<stage+1;i++){
    const R=.823+i*.146,metal=i%2?gold:brass
    const count=16+8*i
    const ring=A.mobile(0,0,0,(b,g)=>{
      hoop(b,metal,0,0,0,R,.035,64)
      if(i>0)hoop(b,metal,0,0,0,R-.081,.016,64)
      for(let j=0;j<count;j++){
        const a=TAU*j/count
        b.box(j%4?brass:gold,(R-.03)*sin(a),(R-.03)*cos(a),0,.021,j%4?.094:.134,.053,0,0,-a)
        if(j%4===0)facet(g,light[i%4],sin(a)*R,cos(a)*R,.035,.04)
      }
      if(i>0){
        const d=i===1?.138:.074
        sphere(b,i===1?gold:jade,R,0,0,d)
        hoop(b,gold,R,0,0,d*1.43,.019,20,true)
        sphere(g,light[i%4],-R,0,0,.077)
      }
    },(o,t)=>{
      o.rotation.order='YXZ'
      o.rotation.x=i===0?.08:.154+i*.378
      o.rotation.y=i===0?.18:.63*i+.177*sin(.355*t)
      o.rotation.z=t*(i%2?1:-1)*(.221+i*.052)
    })
    ring.name='Brass gimbal'
  }
  hoop(b,gold,0,0,0,1.46,.043,80)
  for(let i=0;i<48;i++){
    const a=i*TAU/48,u=sin(a),v=cos(a)
    const radius=i%6?.082:.174
    b.box(brass,u*1.428,v*1.428,0,.043,radius,.041,0,0,-a)
    if(i%3===0){
      b.dot(gold,1.465*u,1.465*v,0,.092,.092,.088)
      facet(g,i%2?light[0]:amber,1.465*u,1.465*v,.081,.043)
    }
  }
  sphere(b,brass,0,-1.474,0,.141)
  tip(b,gold,0,-1.648,0,.114,.278)
  facet(g,light[0],0,-1.812,0,.147,.181,.147)
  A.finish()
}

function attendant(m,k,job,task,x,y,z,a){
  const {world:w,root}=m
  const p=w.town.sky?.keepers?.[k]||{name:job,age:33,id:k}
  const person=makePerson({...p,job},w.seed,false,false,true)
  const pivot=new T.Group()
  pivot.position.set(x,y,z);pivot.rotation.y=a
  pivot.add(person);root.add(pivot)
  const pose={root:pivot,doll:person,spot:{gesture:task,angle:a},head:person.getObjectByName('Head')}
  person.traverse(o=>{o.castShadow=false})
  equip(pose,w.rock,w.luminous)
  const phase=m.r()*TAU
  w.ticks.push(time=>{
    person.userData.animate(time+phase)
    gesture(pose,time+phase,false)
  })
  const shadow=new T.CircleGeometry(.207,20)
  m.b.shape(shadow,0x102339,x,y+.008,z,1,.572,1,0,-PI/2)
}
function musicians(m,stage){
  // Musical register. More strings are paired with resonator pipes each
  // time a new floor opens in the aerial city.
  const harper=exhibit(m,'organ','The tide harp',1,-3,.058,-.24,1.021,'Every string is twined from strands of silverweed. Low notes set the pipes humming, and the sound travels down through the floor into the whale’s ribs.')
  const {b,g}=harper
  const count=4+stage*2
  b.box(tea,0,.351,0,1.733,.701,.639)
  for(const y of [.088,.654,.792])b.box(brass,0,y,0,1.851,.075,.757)
  b.box(deep,0,.73,0,1.78,.113,.724)
  for(let i=-count;i<=count;i++){
    const x=i*.741/count,c=i%3?gold:bronze
    const h=.781+1.219*(1-Math.abs(i/count))+.143*sin(i*1.372)
    const r=.32/count
    disk(b,c,x,.814+h*.5,-.129,r,h)
    disk(b,ink,x,.814+h,-.129,r*.755,.01)
    for(const u of [.037,.11,h-.087,h-.019])disk(b,brass,x,.814+u,-.129,r*1.165,.023)
    shaft(b,pearl,[x,.794,.078],[x,.814+h,.078],.007)
    facet(g,amber,x,.813+h,-.064,.029)
  }
  for(const s of sides){
    disk(b,bronze,s*.813,1.257,.048,.08,1.089)
    sphere(b,brass,s*.813,1.792,.048,.132)
    tip(b,gold,s*.813,1.965,.048,.094,.316)
    lamp(harper,s*.811,1.109,.185,.71)
    for(let j=0;j<5;j++){
      b.box(pearl,s*(.226+.061*j),.856,.344,.055,.048,.237)
      b.box(midnight,s*(.257+.061*j),.884,.306,.023,.035,.141)
    }
    b.box(jade,s*.354,.368,.331,.631,.43,.027)
    b.box(brass,s*.354,.368,.352,.281,.281,.023,0,0,PI*.25)
  }
  b.box(tea,0,.781,.392,1.431,.068,.222)
  attendant(harper,1,'Bard','organ',0,.035,.798,PI)
  harper.finish()

  const scribe=exhibit(m,'atlas','The atlas of promises',3,2.54,.064,.942,.342,'The scribe marks a promise with twin pinpricks on the chart. One is the place where a letter was written, the other the hearth where it will be read.')
  table(scribe,1.808,.938,.651)
  const t=scribe.b
  t.box(pearl,.007,.668,0,1.063,.022,.698)
  for(const s of sides){
    shaft(t,ivory,[.539*s,.72,-.377],[.539*s,.72,.377],.053)
    for(const q of sides)facet(t,gold,.541*s,.724,q*.392,.067)
    for(let j=0;j<3;j++)book(scribe,s*.753,.667+.078*j,0,.308,.446,.078,j%2?jade:dark)
  }
  candle(scribe,-.749,.91,-.059,.683)
  for(let i=0;i<34;i++){
    const x=(scribe.r()-.5)*.924,z=(scribe.r()-.5)*.569
    t.dot(i%3?azure:bronze,x,.682,z,.023,.007,.02)
    if(i%7===0)shaft(t,ink,[x,.686,z],[x+.074,.686,z+.072],.007)
  }
  hoop(t,brass,0,.688,0,.239,.009,20,true)
  attendant(scribe,3,'Scholar','write',-.06,.005,-.666,0)
  scribe.finish()

  const voices=exhibit(m,'voices','The book of calls',0,.057,.066,2.161,-.227,'The chorister learns each call by ear. After a new melody is sung, a piece of coloured glass is set into the low rail beside the book.')
  const v=voices.b
  for(const [y,d,w] of [[.042,.083,.382],[.128,.082,.278],[.393,.482,.144],[.621,.109,.233]])disk(v,y>.51?gold:jade,0,y,0,w,d)
  v.box(brass,0,.698,0,.843,.076,.562,0,.192)
  for(const s of sides){
    v.box(dark,s*.196,.761,0,.412,.029,.512,0,.19,s*.111)
    v.box(pearl,s*.185,.782,0,.36,.04,.487,0,.19,s*.117)
    for(let i=0;i<8;i++){
      const z=.047*i-.165
      v.box(i?ink:0x942337,s*.182,.824-z*.19,z,.254,.007,.012,0,.19,s*.117)
    }
  }
  for(const s of sides){
    v.box(deep,s*.984,.188,.364,.857,.317,.193)
    v.box(brass,s*.984,.357,.364,.872,.048,.222)
  }
  const songs=m.world.town.sky?.songs||[]
  for(let i=0;i<songs.length;i++){
    const s=i%2?1:-1,x=s*(.642+.135*Math.floor(i/2))
    v.dot(gold,x,.321,.429,.079,.138,.069)
    facet(voices.g,m.world.glass[i%4],x,.327,.473,.061,.106,.061)
  }
  attendant(voices,0,'Priest','bell',-.617,.005,-.026,1.427)
  voices.finish()

  // The gardener is part of the cradle group, whose coordinates are centred
  // on the gimbals rather than the floor.
  const cradle=m.world.exhibits.get('sphere')
  const garden=new Mason(m.world,cradle,'lily-keeper')
  attendant(garden,2,'Herbalist','water',1.628,-2.383,-1.411,-.756)
  garden.finish()
}
