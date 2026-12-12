import * as T from 'three'
import {Batch,clamp,rng,tint,vec,smooth,TAU} from './geometry.js'
import {harbourLanding} from './harbour.js'
import {shearwaters} from './tidebirds.js'
import {outfit} from './shipwright.js'

const {PI,sin,cos,abs,min,max}=Math
const portAndStarboard=[-1,1]
const brass=0xe9ab4e, pine=0xbe7541, oak=0x743921, tar=0x40262a, line=0x613e2c, bone=0xffe9bf
const mix=(a,b,f)=>a+(b-a)*f
const join=(a,b,f)=>a.map((v,i)=>mix(v,b[i],f))

// A chase boat keeps to the seaward side of the merchantman. During the
// pilot's tight S-turn the camera crosses the stern on a wider arc, keeping
// the village on the horizon and staying outside the piles and gangway.
export function voyage(world,shipId){
  const group=world.fleet.entries.get(shipId),model=world.fleet.models.get(shipId)
  const ship=world.town.harbour?.ships.find(s=>s.id===shipId)
  if(!group?.visible||!model||!ship||ship.phase==='away')return null
  const departure=ship.phase==='outbound',p=model.p,scale=model.size
  const turn=departure?1:smooth(.65,.968,p)
  const ahead=departure?smooth(.06,.58,p):0
  const bearing=mix(-.47,.64,turn)+.24*ahead
  const aspect=world.vistas?.camera?.aspect||1
  const narrow=clamp((.80-aspect)/.43)
  const radius=(12.21+.58*turn)*scale*(1+.27*narrow)
  const lead=mix(1.02,-.79,turn)*(1-narrow)
  const from=group.position.clone().add(vec(radius*sin(bearing),scale*(4.53+.72*turn),radius*cos(bearing)))
  const at=group.position.clone().add(vec(lead*cos(bearing),scale*2.55,-lead*sin(bearing)))
  return {from,at,name:ship.name+' · Captain '+ship.captain.name,fov:40}
}

function panel(batch,paint,a,b,c,d) {
  const base=batch.p.length/3, colour=new T.Color(paint)
  const normal=vec(...b).sub(vec(...a)).cross(vec(...c).sub(vec(...a))).normalize()
  for(const p of [a,b,c,d]){
    batch.p.push(...p);batch.n.push(normal.x,normal.y,normal.z)
    batch.c.push(colour.r,colour.g,colour.b)
  }
  batch.i.push(base,base+1,base+2,base,base+2,base+3)
}

// A shipwright's table of offsets. Bow is -X and each station gives the
// half-breadth and sheer at that point on the rail.
function carveHull(b,lights,rig,flag,random) {
  const cog=rig==='cog', sloop=rig==='sloop'
  const width=cog?1.09:sloop?.88:1
  const rail=[[ -2.69,.012,1.06],[-2.5,.31,.9],[-2.22,.53,.8],[-1.73,.743,.74],
    [-1.25,.884,.717],[-.61,.961,.706],[.1,.982,.7],[.75,.958,.72],
    [1.25,.898,.78],[1.66,.825,.87],[2.08,.74,.982],[2.4,.636,1.06]]
  for(const p of rail){
    p[1]*=width
    if(cog&&abs(p[0])>1.5)p[2]+=(abs(p[0])-1.5)*.24
  }
  const navy=tint(flag,.34)
  const strakes=[[-.42,.39,0x42201c],[-.14,.724,0x593223],[.04,.84,0x69382c],
    [.1,.87,0xeda450],[.14,.887,0x583333],[.275,.946,0x924528],[.293,.95,0x67321e],
    [.425,.984,0xaf5d32],[.446,.995,0x6f321d],[.585,1.01,0x9d502b],
    [.643,1.025,0x522926],[.674,1.02,brass],[.892,1.012,navy],[.952,1.022,flag],[1,1.021,brass]]
  const at=([x,w,h],[level,spread],s)=>[
    x*(level<0?1+.29*level:1),level<0?level:level*h,s*w*spread]
  for(let j=1;j<rail.length;j++){
    const a=rail[j-1],b0=rail[j]
    for(let i=1;i<strakes.length;i++){
      const lo=strakes[i-1],hi=strakes[i]
      const c=tint(hi[2],.91+.16*random())
      for(const s of portAndStarboard)panel(b,c,at(a,lo,s),at(b0,lo,s),at(b0,hi,s),at(a,hi,s))
      if(j===rail.length-1)panel(b,c,at(b0,lo,-1),at(b0,hi,-1),at(b0,hi,1),at(b0,lo,1))
    }
    for(const s of portAndStarboard){
      const point=(p,y=0)=>[p[0],p[2]+y,p[1]*s]
      b.beam(oak,...point(a),...point(b0),.052)
      b.beam(brass,...point(a,.036),...point(b0,.036),.022)
      b.beam(pine,a[0],.52,.94*s*a[1],...point(a,.039),.041)
      b.dot(brass,a[0],a[2]*.789,a[1]*1.04*s,.043)
      if(j>2&&j<10){
        const p=join(at(a,[.782,1.024],s),at(b0,[.782,1.024],s),.49)
        b.rock(brass,...p,.077,.071,.028)
        b.rock(tar,p[0],p[1],p[2]+s*.018,.055,.05,.024)
      }
    }
    // Individually shaded planks and a dark caulking seam down the deck.
    for(let i=0;i<10;i++){
      const p=(q,k)=>[q[0],.52,q[1]*(k/5-1)*.984]
      panel(b,tint(i%2?0xbb7748:0xd49254,.9+.17*random()),p(a,i),p(a,i+1),p(b0,i+1),p(b0,i))
    }
  }
  b.beam(tar,-2.53,-.11,0,-2.7,1.1,0,.076)
  b.beam(pine,-2.16,.73,0,-3.37,1.43,0,.058)
  b.beam(brass,-3.17,1.311,0,-3.4,1.451,0,.044)
  // A gilded seabird figurehead, handrail and carved transom.
  b.rock(brass,-2.74,.914,0,.162,.12,.104,0,0,-.33)
  b.rock(brass,-2.866,1.008,0,.069,.082,.066)
  b.beam(brass,-2.85,1.022,0,-3.013,.987,0,.035)
  for(const s of portAndStarboard){
    b.rock(brass,-2.67,1.05,s*.122,.188,.042,.069,.35*s,0,.72)
    b.beam(line,-3.35,1.42,0,-2,.77,s*.59,.013)
  }
  const quarter=sloop?.85:cog?1.22:1.1
  b.box(oak,1.92,(.52+quarter)/2,0,1.015,quarter-.52,1.274)
  for(let j=-2;j<=2;j++){
    b.box(j%2?pine:0xc27e40,1.93,quarter+.017,j*.285,1.185,.066,.281)
    b.box(tar,2.439,quarter-.213,j*.233,.046,.261,.206)
    lights.box(0xffc160,2.464,quarter-.217,j*.233,.031,.176,.142)
    b.box(brass,2.49,quarter-.227,j*.233,.017,.025,.19)
  }
  for(const s of portAndStarboard){
    b.box(flag,1.932,quarter-.072,s*.696,1.217,.158,.085)
    b.box(brass,1.932,quarter-.013,s*.747,1.24,.042,.043)
    for(let i=0;i<=4;i++)b.cyl(oak,1.39+i*.27,quarter+.153,s*.661,.03,.226,.03)
    b.box(pine,1.93,quarter+.286,s*.661,1.194,.056,.06)
    b.cyl(brass,2.442,quarter+.39,s*.586,.042,.65,.042)
    for(const h of [.48,.73])b.cyl(tar,2.442,quarter+h,s*.586,.109,.045,.109)
    lights.cyl(0xffda79,2.442,quarter+.603,s*.586,.088,.218,.088)
    b.pole(flag,2.442,quarter+.79,s*.586,.097,.107,.097)
    b.dot(brass,2.442,quarter+.867,s*.586,.042)
  }
  b.box(oak,2.436,quarter+.234,0,.068,.175,1.354)
  b.box(brass,2.436,quarter+.325,0,.08,.035,1.354)
  for(let i=0;i<4;i++)b.box(pine,1.345-i*.118,quarter-.076-i*(quarter-.55)/4,.034,.16,.071,.52)
  // Helm with radial spokes. A ring of small straight chords reads as brass.
  for(let i=0;i<10;i++){
    const p=(n,r)=>[1.678,quarter+.381+sin(n*TAU/10)*r,cos(n*TAU/10)*r]
    b.beam(oak,...p(i,0),...p(i,.268),.016)
    b.beam(brass,...p(i,.207),...p(i+1,.207),.018)
  }
  b.cyl(oak,1.68,quarter+.225,0,.045,.42,.045)
  return quarter
}

function stores(b,good,flag,random) {
  for(const [x,z,r] of [[-.97,-.43,.212],[-.513,-.48,.19],[.66,.44,.194],[1.056,.41,.184]]){
    const oakwood=tint(0xb36b37,.75+random()*.38)
    b.cyl(oakwood,x,.765,z,r,.444,r)
    for(const y of [.59,.78,.94])b.cyl(tar,x,y,z,r+.005,.034,r+.005)
    b.cyl(pine,x,.995,z,r*.84,.019,r*.84)
    b.cyl(oak,x+r*.38,1.007,z,.025,.013,.025)
  }
  for(const [x,z] of [[-.16,.45],[.735,-.445],[1.1,-.41]]){
    b.box(0x96502b,x,.728,z,.334,.365,.359)
    for(const s of portAndStarboard){
      b.box(pine,x+.145*s,.723,z,.044,.376,.379)
      b.box(0xd18a47,x,.911,z+s*.156,.345,.044,.043)
      b.beam(pine,x-.143,.564,z+s*.182,x+.14,.882,z+s*.182,.023)
    }
    b.box(flag,x,.917,z,.063,.047,.33)
  }
  for(let i=0;i<5;i++){
    const x=-1.85+(i%3)*.265, z=.14+.265*Math.floor(i/3)
    if(good==='wood')b.beam(pine,x,.626,z-.35,x,.635,z+.24,.112)
    else{
      b.rock(good==='ore'?0x586270:0xe6c48d,x,.657,z,.152,.187,.16)
      if(good!=='ore')b.pole(0xc3985e,x,.851,z,.057,.076,.057)
    }
  }
  for(let k=0;k<3;k++)for(let i=0;i<12;i++){
    const point=j=>[.18+.172*cos(j*TAU/12),.553+k*.025,-.434+.131*sin(j*TAU/12)]
    b.beam(0xdba765,...point(i),...point(i+1),.014)
  }
}

function sailor(b,x,y,z,coat,captain,skin,r=0){
  // Local -X is forward. The officer wears a gold-bound tricorne.
  const point=(a,h,d)=>[x+a*cos(r)+d*sin(r),y+h,z+d*cos(r)-a*sin(r)]
  for(const s of portAndStarboard){
    b.beam(tar,...point(0,.037,s*.067),...point(.005,.312,s*.061),.054)
    b.rock(0x36252a,...point(-.027,.035,s*.067),.082,.043,.056,r)
    b.beam(coat,...point(0,.493,s*.118),...point(-.077,.384,s*.163),.057)
    b.beam(coat,...point(-.077,.384,s*.163),...point(-.21,.432,s*.139),.043)
    b.rock(skin,...point(-.218,.444,s*.133),.047,.047,.049)
    if(captain)b.rock(brass,...point(0,.528,s*.133),.069,.043,.071)
  }
  b.pole(coat,...point(0,.37,0),.158,.334,.159)
  b.cyl(oak,...point(0,.307,0),.153,.048,.154)
  b.box(brass,...point(-.152,.314,0),.028,.053,.076,r)
  b.cyl(bone,...point(0,.519,0),.105,.057,.108)
  b.puff(skin,...point(-.015,.633,0),.119,.15,.124,r)
  b.rock(0x59352a,...point(.042,.682,0),.121,.127,.139,r)
  b.rock(skin,...point(-.137,.632,0),.031,.031,.028)
  for(const s of portAndStarboard)b.dot(tar,...point(-.124,.66,s*.051),.014)
  if(captain){
    b.beam(0x52322a,...point(.027,.534,-.111),...point(.092,.288,.105),.023)
    b.rock(brass,...point(.108,.421,-.016),.027,.041,.036)
    for(const d of portAndStarboard){
      b.beam(brass,...point(.062,.461,.111*d),...point(.056,.329,.131*d),.013)
      for(let j=0;j<4;j++)b.dot(0xffd486,...point(-.121,.348+j*.042,.048*d),.013)
      b.beam(0xefba5d,...point(-.092,.391,.161*d),...point(-.124,.401,.156*d),.051)
      for(let j=0;j<5;j++)b.beam(brass,...point((j-2)*.018,.531,.177*d),...point((j-2)*.025,.463,.184*d),.008)
    }
    b.rock(0x2a2637,...point(0,.78,0),.142,.126,.139)
    for(let j=0;j<3;j++){
      const p=(i,h)=>point(.222*cos(i*TAU/3),h,.222*sin(i*TAU/3))
      b.beam(0x252239,...p(j,.789),...p(j+1,.789),.068)
      b.beam(brass,...p(j,.846),...p(j+1,.846),.014)
    }
    b.rock(bone,...point(.103,.963,.108),.046,.162,.038,r,.19,-.39)
  }else{
    b.rock(coat,...point(0,.755,0),.151,.084,.147,r)
    b.rock(brass,...point(0,.839,0),.044,.045,.044)
  }
}

// One continuous parametric surface per sheet of linen. Stitches, dyes and
// heraldry are expressed in cloth coordinates and follow the billow.
function rigging(b,rig,flag,seal,random){
  const xyz=[],uv=[],sheets=[],indices=[]
  const mainHeight=(rig==='barque'?5.4:rig==='cog'?4.94:5.16)+random()*.34
  const clock={value:0},reef={value:0}
  function sheet(corners,camber,type,dx=0,dz=1){
    const start=xyz.length/3,n=type===2?11:16,m=type===2?4:11
    const [a,b,c,d]=corners
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/m
      const p=join(join(a,b,u),join(c,d,u),v)
      const wind=camber*(.81*sin(PI*u)*(.34+.66*sin(PI*v))+.34*sin(PI*v))
      p[0]+=wind*dx;p[2]+=wind*dz
      if(type!==2)p[1]+=.091*sin(PI*u)*(1-v)
      else {
        p[0]-=.271*u**4*(1-abs(2*v-1))
        p[1]+=u*(.037*sin(6*u)-.098)+.076*u*(.5-v);p[2]+=.06*sin(8*u)
      }
      xyz.push(...p);uv.push(u,v);sheets.push(type,dx,dz,join(c,d,u)[1]-p[1])
      const k=start+i+j*(n+1)
      if(i<n&&j<m)indices.push(k,k+1,k+n+2,k,k+n+2,k+n+1)
    }
  }
  function mast(x,top,spread,main){
    b.beam(oak,x,.52,0,x,top,0,main?.099:.074)
    b.beam(pine,x,.65,.035,x,top,.029,main?.052:.043)
    for(const h of [.61,.79,1.23,top-.92,top-.68,top-.24,top-.026]){
      b.cyl(brass,x,h,0,main?.092:.07,.051,main?.092:.07)
    }
    b.rock(brass,x,top+.072,0,.095,.116,.095)
    for(const side of portAndStarboard){
      const a=[x-.39,.728,side*spread],c=[x+.384,.758,side*spread],tip=[x,top-.737,side*.041]
      b.beam(line,...a,...tip,.014)
      b.beam(line,...c,...tip,.014)
      for(let j=1;j<=13;j++)b.beam(0x805333,...join(a,tip,j*.058),...join(c,tip,j*.058),.009)
      for(const q of [a,c])b.rock(oak,...join(q,tip,.034),.049,.084,.04)
    }
    const l=main?1.3:.79,w=main?.388:.239
    sheet([[x+.028,top-w,0],[x+l,top-w+.046,.034],[x+.028,top,0],[x+l,top-.044,.034]],.03,2)
  }
  function square(x,w,low,high,type,slant){
    const a=Math.cos(slant),d=Math.sin(slant)
    const p=(side,y,sz=1)=>[x+side*a*w*sz,y,side*d*w*sz]
    b.beam(oak,...p(-1,high,1.092),...p(1,high,1.092),.049)
    for(const s of portAndStarboard){
      b.beam(line,x,high+.368,0,...p(s,high,1.031),.013)
      b.beam(line,...p(s,low,.91),x+.49,.76,s*.72,.011)
      b.rock(brass,...p(s,high,1.085),.046,.055,.046)
    }
    sheet([p(-1,low,.91),p(1,low,.91),p(-1,high),p(1,high)],.36,type,-d,a)
  }
  const barque=rig==='barque', cog=rig==='cog'
  const x=barque?-.035:cog?-.19:-.61, y=mainHeight
  mast(x,y,.904,true)
  if(cog){
    const slant=.77+random()*.29
    square(x,1.745,1.41,y-1.52,1,slant)
    square(x,1.227,y-1.4,y-.545,4,slant)
  }else{
    const h=barque?1.91:2.25
    const lowA=[x+.036,1.673,.02],lowB=[x+h,1.74,.374]
    const highA=[x+.041,y-.53,.013],highB=[x+h*.7,y-1.022,.248]
    b.beam(oak,...lowA,...lowB,.043)
    b.beam(pine,...highA,...highB,.042)
    b.beam(line,...highB,x,y-.39,0,.014)
    b.beam(line,...lowB,2.16,1.361,.557,.013)
    sheet([lowA,lowB,highA,highB],.344,1)
    b.beam(line,x,y-.498,0,2.452,1.26,-.452,.012)
  }
  let fore=x, peak=y-.616
  if(barque){
    fore=-1.435;peak=y-1.457
    mast(fore,peak+.48,.73,false)
    square(fore,1.076,1.53,peak-.933,0,.735)
    square(fore,.79,peak-.805,peak,4,.735)
    b.beam(line,fore,peak+.32,0,x,y-.422,0,.014)
    b.beam(line,fore,peak-.09,0,x,y-1.04,0,.012)
  }
  const foot=[-3.296,1.458,0],head=[fore-.065,peak-.041,0]
  b.beam(line,-3.37,1.434,0,fore,peak+.065,0,.016)
  b.beam(line,-2.6,1.043,0,fore,peak-.363,0,.012)
  sheet([foot,[fore-.127,1.457,.044],head,[fore-.014,peak-.041,0]],.218,3)
  if(!barque)b.beam(line,x,y-.64,0,2.224,1.144,-.452,.014)
  b.cyl(oak,x,y-.951,0,.249,.087,.249)
  b.cyl(flag,x,y-.86,0,.214,.09,.214)
  b.cyl(brass,x,y-.814,0,.231,.029,.231)
  // Soft footropes and small belaying blocks under the crow's nest.
  for(const side of portAndStarboard){
    const start=[x,y-.976,.18*side],end=[x+.88,.783,side*.866]
    b.beam(0x896645,...start,...end,.012)
    for(const t of [.13,.88,.91])b.rock(oak,...join(start,end,t),.046,.079,.039)
  }
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    b.cyl(oak,x+.209*sin(a),y-.749,.209*cos(a),.015,.267,.015)
    b.beam(brass,x+.209*sin(a),y-.621,.209*cos(a),x+.209*sin(a+TAU/8),y-.621,.209*cos(a+TAU/8),.018)
  }
  const stern=cog?1.22:barque?1.1:.85
  b.beam(oak,2.447,stern+.236,0,2.727,stern+1.651,0,.025)
  b.dot(brass,2.729,stern+1.678,0,.05)
  sheet([[2.638,stern+1.014,0],[3.636,stern+.996,.16],[2.72,stern+1.59,0],[3.732,stern+1.54,.15]],.066,2)

  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('sheet',new T.Float32BufferAttribute(sheets,4))
  geo.setIndex(indices);geo.computeVertexNormals()
  const material=new T.MeshLambertMaterial({side:T.DoubleSide})
  material.userData.worn=true
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{windTime:clock,reef,shipDye:{value:new T.Color(flag)},seal:{value:seal}})
    shader.vertexShader=`attribute vec4 sheet; varying vec3 sail; uniform float windTime,reef;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      sail=vec3(uv,sheet.x);
      bool pennant=sheet.x>1.5 && sheet.x<2.5;
      float loose=sin(uv.x*3.141593)*sin(uv.y*3.141593);
      float flutter=sin(windTime*3.8+position.x*4.4+position.y*2.3);
      transformed.xz+=sheet.yz*(pennant?uv.x*(flutter*.114+.024*sin(windTime*7.-uv.x*13.)):loose*(.033*flutter+.042*sin(windTime*1.22)));
      float gather=smoothstep(0.,.165,min(uv.x,1.-uv.x));
      if(!pennant)transformed.xz+=sheet.yz*.029*sin(uv.x*31.+position.y*.47+flutter*.27)*loose;
      transformed.y+=pennant?uv.x*.04*sin(uv.x*6.-windTime*4.):reef*sheet.w*gather*(.26+.023*flutter);
    `)
    shader.fragmentShader=`varying vec3 sail; uniform vec3 shipDye;uniform float seal;
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 st=sail.xy;
      float edge=min(st.x,1.-st.x);
      float band=min(edge,min(st.y,1.-st.y));
      float seam=abs(fract(st.x*8.)-.5);
      vec3 linen=mix(vec3(.829,.684,.424),vec3(.998,.901,.676),.66+.28*cos(st.x*50.27));
      linen*=1.-.105*smoothstep(.43,.499,seam);
      vec3 gilt=vec3(.932,.513,.115);
      vec3 paint=mix(shipDye*.36,shipDye, .72+.25*cos(st.x*50.27));
      if(sail.z>1.5 && sail.z<2.5){
        linen=mix(paint,gilt,step(band,.065));
        if(abs(st.x-.27)+abs(st.y-.5)*.38<.112)linen=vec3(1.,.881,.535);
        if(abs(st.x-.27)+abs(st.y-.5)*.38<.05)linen=paint*.48;
        if(abs(st.x-.108)<.012)linen=gilt;
      }else{
        if(st.y<.131&&st.y>.048 || edge<.034)linen=paint;
        if(st.y<.041 || abs(st.y-.151)<.009 || edge<.013)linen=gilt;
        if(sail.z>3.5&&mod(floor(st.x*7.),2.)<.5)linen=mix(linen,paint,.76);
        if(sail.z>.5&&sail.z<1.5){
          vec2 q=(st-vec2(.5,.529))*vec2(1.,1.115);
          float r=length(q),a=atan(q.y,q.x);
          float aa=max(.002,fwidth(r)*.42);
          float tips=seal<.5?8.:(seal<1.5?6.:(seal<2.5?5.:(seal<3.5?4.:(seal<4.5?7.:9.))));
          float star=.106+.195*pow(.5+.5*cos(a*tips),2.7);
          if(seal>1.5&&seal<3.5)star=.173+.064*cos(a*tips);
          float ink=max(1.-smoothstep(star-aa,star+aa,r),1.-smoothstep(.014,.014+aa,abs(r-.241)));
          linen=mix(linen,paint,ink);
          linen=mix(linen,gilt,1.-smoothstep(.092-aa,.092+aa,r));
          if((seal<1.5||seal>3.5)&&r<.055)linen=paint*.63;
          if(seal>1.5&&abs(r-.151)<.009)linen=gilt;
          float beads=abs(fract(a*5.093+.5)-.5);
          if(abs(r-.276)<.009&&beads<.24)linen=gilt;
          if(abs(r-.264)<.003||abs(r-.287)<.003)linen=paint*.86;
          if(abs(r-.071)<.006)linen=vec3(.761,.289,.056);
        }
        float stitch=step(.49,fract(st.y*61.))*(1.-smoothstep(.002,.005,abs(edge-.042)));
        linen*=1.-.21*stitch;
        if(st.y>.081&&st.y<.103&&abs(fract(st.x*29.)-.5)<.21)linen=gilt;
      }
      float nap=sin(st.x*204.+4.*sin(st.y*12.))*sin(st.y*251.);
      linen*=.971+.041*nap+.033*cos(st.x*81.+sin(st.y*9.));
      diffuseColor.rgb*=linen;
    `)
  }
  const mesh=new T.Mesh(geo,material)
  mesh.name='Embroidered sails and pennants'
  mesh.castShadow=mesh.receiveShadow=true
  return {mesh,clock,reef}
}

// Broad broken foam fans, followed by the fine converging lines of the
// stern wave. Bend with the turn, lying flat even as the hull rolls.
function bowWave(random) {
  const b=new Batch()
  for(const side of portAndStarboard){
    for(let row=0;row<5;row++){
      const end=5+random()*3
      const point=(f,s)=>{
        const thickness=(.026+.019*(row===0))*sin(PI*f)**.52*(1+.28*cos(f*48+row))
        const x=-2.53+row*.411+f*end
        const w=.061+1.032*(1-Math.exp(-max(0,x+2.53)*1.192))+.14*f+.97*f*f+row*.086
        return [x,.022+row*.0008,side*(w+s*thickness+.043*sin(f*25+row))]
      }
      for(let j=0;j<33;j++){
        if(j>6&&random()<.11+row*.067)continue
        const u=j/33,v=(j+1)/33
        panel(b,row===0?0xf5fff8:0xbfe2da,point(u,-1),point(v,-1),point(v,1),point(u,1))
      }
    }
    for(let i=0;i<91;i++){
      const f=random(),x=-2.243+f*7.3
      const z=side*(.16+1.032*(1-Math.exp(-max(0,x+2.53)*1.19))+.71*f*f+(random()-.47)*(.154+f*.72))
      const w=.012+random()*.041
      panel(b,0xfffbe6,[x-w,.026,z-w*.72],[x+w*1.84,.026,z],[x+w,.026,z+w*.71],[x-w*1.32,.026,z])
    }
  }
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.67})
  mat.forceSinglePass=true
  const bend={value:0},time={value:0}
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{turn:bend,tide:time})
    shader.vertexShader='uniform float turn,tide; varying vec2 wakeCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      wakeCoord=position.xz;
      transformed.z+=turn*pow(max(position.x,0.),2.)+.039*sin(4.1*position.x-3.4*tide+2.*position.z);
      transformed.y+=.004*sin(3.8*position.x-tide*3.);
    `)
    shader.fragmentShader='uniform float tide; varying vec2 wakeCoord;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float water=wakeCoord.x-tide*1.67;
      float chop=sin(11.7*water+sin(wakeCoord.y*15.)*1.37);
      float beads=sin(32.6*water+20.*wakeCoord.y+chop);
      float breaking=smoothstep(-.85,.24,chop*.64+beads*.36);
      diffuseColor.a*=.54+.46*breaking;
      diffuseColor.rgb+=vec3(.18,.21,.23)*breaking;
    `)
  }
  const mesh=b.mesh(mat,false)
  mesh.receiveShadow=false
  mesh.name='Turning wake'
  mesh.raycast=()=>{}
  return {mesh,bend,time}
}

// Ripples break up the reflection of the mahogany hull and the linen above
// it. Compute in ship space so the colour trail follows a rotating camera.
function waterline(clock,flag) {
  const g=new T.PlaneGeometry(9.8,8.6)
  g.rotateX(-PI/2)
  const material=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
  material.onBeforeCompile=shader=>{
    shader.uniforms.reflectionClock=clock
    shader.uniforms.pigment={value:new T.Color(flag)}
    shader.vertexShader='varying vec2 seaPos; varying vec3 sight;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      seaPos=position.xz;
      sight=normalize(vec3(modelViewMatrix[0].z,modelViewMatrix[1].z,modelViewMatrix[2].z));
    `)
    shader.fragmentShader='varying vec2 seaPos; varying vec3 sight; uniform float reflectionClock; uniform vec3 pigment;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=seaPos;
      float chop=sin(6.42*p.x+3.4*p.y+reflectionClock*.79);
      float ripple=sin(44.*p.y+chop*1.51+1.7*reflectionClock);
      float n=.55*ripple+.45*sin(64.*p.y+16.2*p.x+2.4*reflectionClock+chop);
      float edge=length(vec2((p.x+.064)*.371,p.y*.89))+.061*n;
      float shade=1.-smoothstep(.64,1.23,edge);
      float ray=p.y*sign(sight.z)/max(.25,abs(sight.z));
      vec2 hit=vec2(p.x-ray*sight.x,ray*sight.y)+vec2(.54*n,.18*chop);
      float linen=(1.-smoothstep(1.39,1.92,abs(hit.x-.05)))*smoothstep(.91,1.83,hit.y)*(1.-smoothstep(3.6,4.83,hit.y));
      linen*=smoothstep(.12,.62,abs(sight.z))*(1.-smoothstep(2.42,4.28,length(p)));
      float reflection=linen*(.12+.07*n)*smoothstep(-.59,.28,n+.32*chop);
      diffuseColor.rgb=mix(vec3(.008,.019,.017),mix(vec3(.696,.513,.351),pigment,.45),reflection/max(.001,reflection+shade));
      diffuseColor.a=.51*shade+reflection;
    `)
  }
  const mesh=new T.Mesh(g,material)
  mesh.position.y=.013;mesh.name='Reflected canvas';mesh.renderOrder=-1;mesh.raycast=()=>{}
  return mesh
}

function moorings(size) {
  const b=new Batch()
  for(const [anchor,post] of [[-1.35,-.894],[1.45,1.38]]){
    const rope=t=>[mix(anchor*size,post,t),mix(.76*size,1.204,t)-.143*sin(t*PI),mix(.819*size,1.346,t)]
    for(let i=0;i<8;i++)b.beam(0xce9c57,...rope(i/8),...rope((i+1)/8),.021)
  }
  const start=.68*size
  for(let i=0;i<8;i++){
    const f=(i+.5)/8
    b.box(i%2?pine:0xac693c,-.294,mix(.754*size,.908,f),mix(start,1.678,f),.506,.058,(1.678-start)/8-.007,0,-.174)
  }
  for(const x of [-.52,-.069])b.beam(oak,x,.746*size,start,x,.902,1.68,.041)
  const mesh=b.mesh()
  mesh.name='Mooring lines and gangplank'
  return mesh
}

function vessel(ship,town) {
  const random=rng(town.seed+'-ship-'+ship.captain.id),flag=ship.flag
  const structure=new Batch(),lights=new Batch(),cargo=new Batch(),lookout=new Batch()
  const deck=carveHull(structure,lights,ship.kind,flag,random)
  outfit(structure,deck,ship)
  const seal=Number(ship.captain.id.split('-').at(-1))
  const rig=rigging(structure,ship.kind,flag,Number.isFinite(seal)?seal:Math.floor(random()*6),random)
  if(ship.home==='Amber Keys'){
    // The ship's bell from the captain's first wreck hangs at the bow.
    structure.beam(oak,-2.24,.76,.272,-2.24,1.367,.272,.031)
    structure.beam(oak,-2.24,1.356,.272,-2.016,1.356,.272,.028)
    structure.pole(brass,-2.074,1.235,.272,.091,.156,.091)
    structure.cyl(brass,-2.074,1.161,.272,.107,.029,.107)
    structure.rock(tar,-2.074,1.109,.272,.035)
  }
  stores(cargo,ship.cargo?.good,flag,random)
  const skin=[0xebac7a,0x925540,0xb97049,0xf3c290]
  const officer=new Batch()
  sailor(officer,0,0,0,flag,true,skin[Math.floor(random()*4)])
  const captain=officer.mesh()
  captain.name='Captain '+ship.captain.name
  captain.position.set(2.005,deck+.053,.033)
  sailor(structure,-.672,.528,.356,0x284859,false,skin[2],-.64)
  sailor(lookout,0,0,0,0xb94930,false,skin[1],.24)
  const body=new T.Group()
  body.name=ship.name+' of '+ship.home
  const mast=structure.mesh(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  mast.material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 timber;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntimber=position;')
    s.fragmentShader='varying vec3 timber;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float knot=sin(timber.x*5.4+timber.z*4.6);
      float plank=timber.y*137.+timber.z*12.72+knot*1.94;
      float rings=.55*cos(plank)+.45*sin(plank*2.1+timber.x*2.);
      diffuseColor.rgb*=.944+.117*rings;
      diffuseColor.rgb*=.61+.39*smoothstep(-.05,.32,timber.y);
    `)
  }
  mast.name='Painted hull, standing rigging and crew'
  const glass=lights.mesh(new T.MeshBasicMaterial({vertexColors:true}),false)
  glass.name='Stern lights'
  const lad=lookout.mesh(),storesMesh=cargo.mesh()
  lad.name='Deckhand';storesMesh.name='Cases and stores'
  body.add(mast,glass,lad,storesMesh,rig.mesh,captain)
  const gulls=shearwaters(town.seed+ship.id,rig.clock,rig.reef)
  const wake=bowWave(random)
  const size=(ship.kind==='sloop'?.805:ship.kind==='cog'?.904:1)*(.976+.039*random())
  body.scale.setScalar(size);wake.mesh.scale.setScalar(size)
  const reflection=waterline(rig.clock,flag)
  reflection.scale.setScalar(size)
  return {body,rig,lad,wake,captain,gulls,reflection,lines:moorings(size),storesMesh,size,roll:random()*TAU}
}

function clear(root){
  root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  root.clear()
}

// Inbound pilots round the end of the jetty and turn up the narrow berth.
// On departure the crew warp stern-first past the piles before setting sail.
function passage(landing){
  const {x,z}=landing
  const inbound=[[-34,40],[-23,32],[-11,25.4],[.36,21.05],[6.65,18.22],[10.23,17.26],
    [12.96,17.74],[x-5.17,z+3.32],[x-2.67,z+4.85],[x-.58,z+4.26],[x,z+2.64],[x,z]]
  const outbound=[[x,z],[x,z+3.27],[x+.64,z+5.35],[x+3.85,z+7.53],[x+10,z+9.53],[x+21,z+17],[x+31,z+28]]
  const curve=points=>new T.CatmullRomCurve3(points.map(([a,b])=>vec(a,landing.y,b)))
  const entry=curve(inbound),exit=curve(outbound)
  entry.arcLengthDivisions=exit.arcLengthDivisions=660
  const lengths=entry.getLengths()
  const opening=lengths[5*60]/lengths[660]
  const point=vec(),tangent=vec(),aft=vec()
  return (root,p,leaving,state)=>{
    const route=leaving?exit:entry
    const u=leaving?p:p<.65?p/.65*opening:mix(opening,1,(p-.65)/.35)
    route.getPointAt(u,point);route.getTangentAt(u,tangent)
    route.getTangentAt(max(0,u-.046),aft)
    root.position.copy(point)
    let yaw=Math.atan2(tangent.z,-tangent.x)
    if(leaving)yaw=mix(-PI/2,yaw-TAU,smooth(.078,.223,p))
    root.rotation.y=yaw
    state.wake.bend.value=.085*(aft.z*tangent.x-aft.x*tangent.z)
  }
}

export class Fleet {
  constructor(scene,map,town,harbour){
    this.scene=scene
    this.entries=new Map()
    this.models=new Map()
    this.sail=passage(harbour?.landing||harbourLanding(map))
    this.update(0,0,town)
  }
  update(time,dt,town){
    const ships=town.harbour?.ships||[]
    const part=clamp((town.time||0)*12-(town.tick||0))
    const storm=town.weather==='Storm'
    const light=town.harbour?.buildings?.some(b=>b.id==='lighthouse'&&b.phase==='open')
    const slow=storm||town.war||(!light&&['Mist','Snow'].includes(town.weather))
    for(const ship of ships){
      let group=this.entries.get(ship.id)
      if(!group){
        group=new T.Group()
        group.name=ship.name
        group.userData={key:'ship:'+ship.id,kind:'ship',id:ship.id,dynamic:true}
        this.scene.add(group);this.entries.set(ship.id,group)
      }
      group.visible=ship.phase!=='away'
      if(!group.visible){
        if(this.models.delete(ship.id))clear(group)
        continue
      }
      let state=this.models.get(ship.id)
      if(!state){
        state=vessel(ship,town)
        group.add(state.body,state.wake.mesh,state.reflection,state.lines,state.gulls)
        this.models.set(ship.id,state)
      }
      const docked=ship.phase==='docked', leaving=ship.phase==='outbound'
      const waiting=!!ship.waiting||ship.phase==='delayed'
      const progress=ship.progress||0
      const target=docked?1:progress+min(1-progress,slow?.1:.2)*(waiting?0:part)
      // Weather may close the channel between ticks. Hold course while the
      // pilot waits, then take up any difference without jumping backward.
      const days=(town.time||0)-(state.lastTime??0)
      if(state.leaving!==leaving||!dt||abs(target-state.p)>.28||docked)state.p=target
      else state.p=max(state.p,min(target,state.p+max(dt,48*days)*.094))
      state.lastTime=town.time||0
      state.leaving=leaving
      this.sail(group,state.p,leaving,state)
      const sway=state.roll+1.21*time
      const running=waiting||docked?0:leaving?smooth(.147,.269,state.p):1-smooth(.878,1,state.p)
      const roll=(storm?1.76:1)*(.46+.54*running)
      state.body.position.y=(.031*sin(sway)+.012*sin(2.37*sway))*roll
      state.body.rotation.set(.042*roll*sin(sway*.77),.016*cos(.433*sway),.023*roll*cos(sway*1.244))
      state.lad.position.set(-1.891+.17*sin(sway*.7),.531,-.235)
      state.lad.rotation.y=.45+.51*sin(sway*.711)
      state.captain.rotation.y=.086*sin(sway*.64)+(docked?.77:0)
      state.captain.rotation.z=.047*sin(sway*1.92)
      state.gulls.visible=!storm
      state.rig.clock.value=time
      state.rig.reef.value=1-running
      state.lines.visible=docked
      state.wake.mesh.visible=running>.014
      state.wake.time.value=time
      state.wake.mesh.material.opacity=running*(.63+.052*sin(3.1*sway))
      state.wake.mesh.scale.x=state.size*(.993+.018*cos(sway))
      state.storesMesh.visible=!ship.settled||ship.cargo?.direction==='export'
    }
  }
  dispose(){
    for(const group of this.entries.values()){clear(group);group.removeFromParent()}
    this.entries.clear();this.models.clear()
  }
}
