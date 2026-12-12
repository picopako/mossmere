// The ships and dockyards of the high winds. Both miniatures have their own
// local coordinate system; only the crossing controls the vessel's pose.
import * as T from 'three'
import {shaft as line,stoneMaterial} from './underStone.js'
import {Batch,clamp,rng,tint,PI,TAU,vec} from './geometry.js'

const {abs,sin,cos,max,pow,floor}=Math
const sides=[-1,1],oak=0x8b4730,pine=0xb8774c,rosewood=0x452430,copper=0xb66432,brass=0xe7a549,gold=0xffda7c,linen=0xffebbd,ink=0x202637,teal=0x188d93,blue=0x294568,glass=0x7af7ff,amber=0xffb951
const mix=(a,b,u)=>a+(b-a)*u
const pick=(r,arr)=>arr[floor(r()*arr.length)]
const between=(a,b,u)=>a.map((x,i)=>mix(x,b[i],u))
const cylinder=new T.CylinderGeometry(1,1,1,16)
const disk=(b,c,x,y,z,r,h)=>b.shape(cylinder,c,x,y,z,r,h,r)
function span(b,c,n,path,r){
  let a=path(0)
  for(let i=1;i<=n;i++){
    const end=path(i/n)
    line(b,c,a,end,r)
    a=end
  }
}
// Flat facets for the little strips of silk, shingles and strata of rock.
function face(b,color,a,p,q,d){
  const i=b.p.length/3,c=tint(color)
  const n=vec(...p).sub(vec(...a)).cross(vec(...q).sub(vec(...a))).normalize()
  for(const v of [a,p,q,d]){
    b.p.push(...v)
    b.c.push(c.r,c.g,c.b)
    b.n.push(n.x,n.y,n.z)
  }
  b.i.push(i,i+1,i+2,i,i+2,i+3)
}
function cloth(b,color,n,m,path){
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const u=i/n,v=j/m,s=(i+1)/n,t=(j+1)/m
    face(b,typeof color==='function'?color(u,v,i,j):color,path(u,v),path(s,v),path(s,t),path(u,t))
  }
}
// The pigment is fixed to each miniature. World-space patina would slide
// over the vessel whenever it turns. Varnish picks up more sheen at dusk.
function copperwork(seed){
  const mat=stoneMaterial(seed)
  const wear=mat.onBeforeCompile
  mat.side=T.DoubleSide
  mat.customProgramCacheKey=()=>'high-winds'
  mat.onBeforeCompile=shader=>{
    wear(shader)
    shader.vertexShader=shader.vertexShader.replace('slab=(modelMatrix*vec4(position,1.)).xyz;', 'slab=position*2.4;')
    shader.fragmentShader=shader.fragmentShader.replace('mix(.31,1.,smoothstep(-4.,.6,slab.y))', 'mix(.69,1.,smoothstep(-6.,.8,slab.y))')
  }
  return mat
}
// The lanterns retain their hot cores in the viewing lens. A single
// additive pass makes each one bloom gently as the sun sets.
function lights(m){
  if(!m.wicks.length)return
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(m.wicks,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(m.colors,3))
  geometry.setAttribute('diameter',new T.Float32BufferAttribute(m.widths,1))
  const material=new T.ShaderMaterial({
    uniforms:{power:{value:.5}},blending:T.AdditiveBlending,depthWrite:false,transparent:true,
    vertexShader:`
      attribute vec3 color;
      attribute float diameter;
      varying vec3 flame;
      void main(){
        flame=color;
        vec4 p=modelViewMatrix*vec4(position,1.);
        float z=projectionMatrix[2][3]==0.?1.:1./max(.01,-p.z);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(projectionMatrix[1][1]*diameter*z,1.5,210.);
      }`,
    fragmentShader:`
      uniform float power;
      varying vec3 flame;
      void main(){
        vec2 v=gl_PointCoord*2.-1.;
        float q=dot(v,v);
        float a=max(0.,1.-q);
        gl_FragColor=vec4(flame,a*a*power/(1.+17.*q));
      }`
  })
  m.root.add(new T.Points(geometry,material))
  m.turns.push((t,n)=>{material.uniforms.power=(.291+n*.767)*(1.+.051*sin(t*7.1))})
}
class Yard {
  constructor(seed){
    this.root=new T.Group()
    this.b=new Batch()
    this.g=new Batch()
    this.l=new Batch()
    this.turns=[]
    this.paint=copperwork(seed)
    this.wicks=[]
    this.colors=[]
    this.widths=[]
    this.trim=new T.MeshPhongMaterial({vertexColors:true,shininess:35,specular:0xffe5a6,side:T.DoubleSide})
    this.light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  }
  axle(batch,x,y,z,animate,material=this.paint){
    const part=batch.mesh(material,false)
    part.position.set(x,y,z)
    this.root.add(part)
    this.turns.push((t,n)=>animate(part,t,n))
    return part
  }
  glow(c,x,y,z,d){
    this.wicks.push(x,y,z)
    this.colors.push(...tint(c).toArray())
    this.widths.push(d)
  }
  finish(){
    lights(this)
    this.root.add(this.b.mesh(this.paint),this.g.mesh(this.trim),this.l.mesh(this.light,false))
    this.update(0,0)
  }
  update(time,night=0){
    this.light.color.setScalar(1.26+2.02*night+.04*sin(6.75*time))
    for(const turn of this.turns)turn(time,night)
  }
  dispose(){
    const materials=new Set()
    this.root.traverse(o=>{
      if(o.geometry)o.geometry.dispose()
      if(o.material)materials.add(o.material)
    })
    for(const mat of materials)mat.dispose()
    this.turns.length=0
    this.root.removeFromParent()
    this.root.clear()
  }
}

function deckhand(b,r,x,y,z,coat,hat=false,h=1){
  const skin=pick(r,[0xf2b688,0xc7845d,0x99533c,0x7e4131]),hair=pick(r,[ink,oak,rosewood,0x9e4c2e])
  for(const s of sides){
    b.box(ink,x+s*.017*h,y+.038*h,z,.024*h,.076*h,.026*h)
    line(b,coat,[x+s*.025*h,y+.135*h,z],[x+s*.048*h,y+.093*h,z+.025*h],.013*h)
    b.dot(skin,x+s*.048*h,y+.093*h,z+.028*h,.013*h)
  }
  b.pole(coat,x,y+.103*h,z,.043*h,.078*h,.035*h)
  b.cyl(brass,x,y+.098*h,z,.043*h,.011*h,.034*h)
  b.rock(skin,x,y+.171*h,z,.034*h,.038*h,.035*h)
  b.rock(hair,x,y+.188*h,z-.009*h,.036*h,.026*h,.035*h)
  if(hat){
    b.cyl(ink,x,y+.193*h,z,.051*h,.012*h,.048*h)
    b.cyl(brass,x,y+.208*h,z,.033*h,.02*h,.033*h)
  }
}
function bladeWheel(m,s){
  const {b,g}=m,x=.512*s
  line(g,brass,[.32*s,-.086,-.757],[x,-.084,-.946],.05)
  b.shape(cylinder,blue,x,-.084,-.95,.1,.319,.1,0,PI/2)
  for(const z of [-.811,-.925,-1.028,-1.11])g.shape(cylinder,brass,x,-.084,z,.104,.027,.104,0,PI/2)
  const fans=new Batch()
  for(let j=0;j<3;j++){
    const a=TAU*j/3
    fans.rock(brass,sin(a)*.148,cos(a)*.148,0,.052,.149,.024,.12,.02,-a-.166)
    fans.dot(linen,sin(a)*.246,cos(a)*.246,0,.034,.027,.025,0,0,-a)
  }
  fans.rock(copper,0,0,-.021,.054,.054,.064)
  m.axle(fans,x,-.084,-1.148,(o,t)=>o.rotation.z=14*t*s,m.trim)
}

function gondola(m,r){
  const {b,g,l,paintColor}=m
  // Flared bow and stern; each plank follows the changing sheer exactly.
  const station=u=>{
    const z=-1.174+2.4*u
    return [.443*pow(max(.0001,sin(.18+u*(PI-.153))),.69),.065*pow(2*u-1,4)+.133*pow(u,8),z]
  }
  const frame=(s,u,v)=>{
    const [x,y,z]=station(u)
    return [s*(x*pow(.009+v,.41)+.003),y-.385*(1-v),z*(.792+.208*v)]
  }
  for(const s of sides){
    cloth(b,(u,v,i,j)=>tint([ink,rosewood,oak,pine,paintColor,blue][j],.83+.24*r()),26,6,(u,v)=>frame(s,u,v))
    for(const v of [.14,.38,.65,.945,1.03])span(g,v>.55?brass:copper,24,u=>frame(s,u,v),v===.945?.021:.012)
    span(b,rosewood,18,u=>frame(s,u,0),.024)
    span(g,gold,21,u=>frame(s,u,1.26),.009)
    for(let j=0;j<=16;j++){
      const u=j/16
      line(g,brass,frame(s,u,1),frame(s,u,1.26),.012)
      if(j%2===0)span(g,copper,4,v=>frame(s,u,v),.009)
      if(j%2&&u>.17&&u<.83){
        const [x,y,z]=frame(s,u,.789)
        g.cyl(gold,x,y,z,.039,.02,.039,0,0,PI/2)
        l.cyl(amber,x+.012*s,y,z,.029,.016,.029,0,0,PI/2)
      }
    }
    for(let j=0;j<3;j++){
      const a=frame(s,.1+j*.027,1),c=[s*(.256+.058*j),.257+.029*j,-1.162]
      line(g,brass,a,c,.019)
    }
    // Join both signal streamers to their stern supports.
    const staff=[s*.238,.292,-1.069]
    line(g,brass,[s*.268,.198,-1.162],staff,.017)
    line(g,brass,frame(s,.084,1),staff,.016)
    g.rock(gold,...staff,.029,.029,.029)
    bladeWheel(m,s)
  }
  cloth(b,()=>tint(pine,.79+.42*r()),28,1,(u,v)=>between(frame(-1,u,1),frame(1,u,1),v))
  cloth(b,paintColor,5,5,(u,v)=>between(frame(-1,0,v),frame(1,0,v),u))
  // Forecastle lantern and gilded bird figurehead.
  line(g,brass,[0,.033,1.046],[0,.356,1.35],.031)
  g.rock(gold,0,.31,1.318,.048,.07,.091)
  for(const s of sides)for(let j=0;j<4;j++)
    line(g,j===3?gold:brass,[0,.307,1.29],[s*(.24-j*.03),.466-j*.025,1.205-j*.047],.019)
  l.dot(amber,0,.43,1.294,.041,.065,.041)
  b.box(rosewood,0,.14,-.536,.505,.237,.457)
  for(const s of sides){
    b.box(paintColor,s*.261,.147,-.539,.025,.19,.475)
    for(let j=0;j<4;j++)l.box(amber,s*.275,.163,-.7+.109*j,.013,.098,.076)
    l.box(amber,s*.159,.164,-.302,.118,.1,.026)
  }
  for(let j=0;j<4;j++){
    const w=.61-.114*j
    b.box(j===3?brass:paintColor,0,.28+j*.041,-.525,w,.056,.545-j*.067)
    g.box(brass,0,.257+j*.041,-.525,w+.013,.012,.562-j*.067)
  }
  g.cyl(brass,0,.5,-.537,.073,.19,.073)
  b.cyl(ink,0,.597,-.537,.059,.014,.059)
  for(const s of sides){
    b.cyl(oak,s*.308,.084,-.071,.081,.165,.081)
    for(const h of [.021,.116])g.cyl(copper,s*.308,h,-.071,.084,.019,.084)
  }
  deckhand(b,r,.192,.009,.435,0xaa2638,true)
  deckhand(b,r,-.234,.005,.294,teal)
  // A lookout steps between the two rails at the bow.
  const lookout=new Batch()
  deckhand(lookout,r,0,0,0,ink,true)
  m.axle(lookout,0,.016,.718,(o,t)=>{
    o.position.x=.128*sin(t*1.123)
    o.rotation.y=.91*cos(t*1.123)
    o.position.y=.016+.006*abs(sin(t*4.082))
  })
  deckhand(b,r,.093,.003,-.098,0x985e91)
}

function envelope(m,r){
  const {b,g,l,paintColor}=m
  const flutes=16,depth=1.29,puff=.54+r()*.056
  const silk=(u,v,extra=0)=>{
    const a=v*TAU,p=(u-.5)*PI
    const f=cos(p)*(.938+.073*sin(p))*puff*(.978-.025*cos(a*flutes))+extra
    return [f*cos(a),1.254+f*sin(a)+.068*sin(p),sin(p)*depth]
  }
  // Silk gores tightened along longitudinal seams. Tint the folds by
  // distance to the stitched edge, then bind them with light-catching ribs.
  for(let j=0;j<flutes;j++){
    const c=pick(r,[0xffdf9a,0xffefc5,0xffe8b2])
    const pigment=(u,v,i,k)=>{
      if(i<5||i>=25)return tint(i<2||i>27?blue:paintColor,k===1?1:.83)
      if(i===5||i===24)return brass
      if(i===6||i===23)return ink
      if((i===7||i===22)&&j%2===0)return paintColor
      return tint(j%4===0?0xffc778:c,k===1?1:.85)
    }
    cloth(b,pigment,30,3,(u,v)=>silk(u,(v+j)/flutes))
    span(g,copper,22,u=>silk(u,j/flutes,.002),.006)
  }
  for(const i of [5,7,11,19,23,25]){
    span(g,i===11||i===19?brass:gold,48,v=>silk(i/30,v,.013),.012)
  }
  for(const s of sides){
    const side=s===1?0:.5
    // Inlaid compass rose on the broadside.
    const emblem=(a,q,d)=>silk(.5+q*sin(a)*.126,side+q*cos(a)*.095,d)
    cloth(b,ink,48,1,(u,v)=>emblem(u*TAU,v*.928,.014))
    span(g,brass,48,u=>emblem(u*TAU,.931,.023),.017)
    span(g,gold,36,u=>emblem(u*TAU,.77,.024),.008)
    for(let j=0;j<16;j++){
      const tip=j%4===0?.935:j%2===0?.66:.356
      const a=TAU*j/16
      for(const side of sides){
        face(g,side>0?gold:copper,emblem(a,0,.036),emblem(a+side*.18,.206,.036),emblem(a,tip,.034),emblem(a,tip,.034))
      }
    }
    l.dot(glass,...emblem(0,0,.067),.035)
    m.glow(glass,...emblem(0,0,.109),98)
    for(const u of [11/30,19/30]){
      const p=silk(u,side-.104*s,.014)
      g.rock(brass,...p,.042,.039,.039)
      const z=u<.5?-.676:.637
      for(const offset of [-.277,.277]){
        line(g,copper,p,[s*.352,.057,z+offset],.008)
      }
      line(g,brass,p,[s*.461,.05,z],.016)
      line(b,ink,[s*.461,.05,z],[s*.347,-.166,z],.026)
      l.rock(amber,s*.462,.189,z,.038,.061,.038)
      m.glow(amber,s*.511,.183,z+.03,172)
      g.cyl(brass,s*.46,.236,z,.042,.02,.042)
    }
    g.shape(cylinder,brass,0,1.254+.068*s,1.253*s,.147,.057,.147,0,PI/2)
    g.rock(gold,0,1.254+.068*s,1.288*s,.084,.084,.12)
    // Tensioned tail fins, with staggered battens.
    for(const vertical of [true,false]){
      const foil=(u,v)=>{
        const a=mix(-.614,-1.259,u)-(.465-.172*u)*v
        const h=mix((1-u)*.38,(.74-.186*u),v)
        return vertical?[.036*sin(u*PI)*v,1.2+s*h,a]:[h*s,1.2+.076*v+.074*sin(u*PI),a]
      }
      cloth(b,(u,v,i,j)=>j===4?brass:!j||i===3?blue:paintColor,5,5,foil)
      for(let i=0;i<=5;i++)span(g,brass,4,v=>foil(i/5,v),.011)
      span(g,gold,5,u=>foil(u,1),.012)
    }
    // Wind vanes stretch back from the handrails.
    const ribbon=new Batch()
    const pennant=(u,v)=>[u*.239*s,sin(u*7.8)*.051+.092*v*(1-u*.5),-.93*u+.12*v*u]
    cloth(ribbon,(u,v,i,j)=>j===2?brass:0xb82e3e,12,3,pennant)
    m.axle(ribbon,s*.238,.248,-1.069,(o,t)=>{o.rotation.x=.081*sin(t*2.94+s);o.rotation.y=.136*cos(2*t+s)})
  }
}
export class CloudFerry extends Yard{
  constructor(seed){
    super(seed)
    this.root.name='Wind ferry'
    const random=rng(seed+'-windsilk')
    this.paintColor=pick(random,[teal,0x187678,0x0b6385,0x9a2842,0x584484])
    gondola(this,random)
    envelope(this,random)
    this.finish()
  }
}

const shale=[0x3f3d53,0x514953,0x352f44,0x675d63,0x327075]
const moss=0x567839
function escarpment(m,r){
  const {b,g,l}=m
  const rim=(a,d,y=0)=>[2.411*sin(a)*d,y,1.98*cos(a)*d]
  const strata=[[.01,-2.377],[.42,-1.872],[.629,-1.353],[.754,-1.017],[.981,-.611],[1,-.213],[.898,-.018]]
  const profile=strata.map(([d,y],j)=>Array.from({length:27},(_,i)=>rim(i*TAU/27,d*(.93+.143*r()),y+(j===6?0:.192*r()))))
  for(let i=0;i<27;i++){
    const k=(i+1)%27
    for(let j=1;j<profile.length;j++){
      const a=profile[j-1][i],c=profile[j-1][k],d=profile[j][i],e=profile[j][k]
      face(b,tint(pick(r,shale),.7+.068*j),a,c,e,d)
    }
    const v=(i+.5)*TAU/27,w=r(),h=.22+.292*r()
    const stone=pick(r,shale)
    b.rock(stone,...rim(v,.872,-.428),.481,h,.368,v)
    b.rock(tint(moss,.72+.422*r()),...rim(v,.881,-.124),.39,.177+.062*r(),.299,v)
    if(i%2){
      // Fractured hanging basalt columns taper away from the floating turf.
      const a=rim(v,.601,-1.127),z=rim(v,.511,-1.46-w*.81)
      line(b,tint(stone,.69),a,z,.283)
      b.dot(stone,...z,.281,.202,.27,v)
    }
    if(i%3!==1){
      const x=rim(v,.369,-1.545-r()*.52)
      b.dot(i%2?0x2e899c:0x81b9b9,...x,.207,.688,.158,v,-.28)
      const y=rim(v-.125,.381,-1.691-r()*.46)
      l.dot(0x4cdeee,...y,.057,.479,.047,v,-.261)
    }
    // Stray stones under the island are shards of the lift crystal.
    if(i%11===3){
      const stone=rim(v,.62,-1.629-r()*.9)
      const chip=new Batch()
      chip.dot(teal,0,0,0,.072,.141,.082,v)
      chip.dot(gold,0,.045,0,.081,.03,.091,v)
      m.axle(chip,...stone,(o,t)=>{o.rotation.y=t*.528+v;o.position.y=stone[1]+.079*sin(v+t)})
    }
  }
  b.cyl(tint(moss,.82),0,-.112,0,2.323,.25,1.947)
  // Ore-bearing splinters grow out of the rough stone faces.
  for(let j=0;j<56;j++){
    const u=TAU*r(),y=r()*.775,h=.063+r()*.265
    const p=rim(u,.806-.295*y,-.936-y)
    b.dot(tint(j%4===0?0x5bc5c7:pick(r,shale),.75+.37*r()),...p,h*.36,h,h*.49,u,-.48)
    if(j%5===0)g.dot(brass,...p,.023,h*1.22,.026,u-.07,-.655)
  }
  b.dot(0x3ccfd2,0,-2.297,0,.448,.613,.464,.5)
  l.dot(glass,0,-2.378,0,.302,.629,.408,.326)
  m.glow(glass,0,-2.863,.167,550)
  for(const [d,h] of [[.677,-1.254],[.397,-1.866],[.186,-2.292]]){
    span(g,brass,40,u=>rim(u*TAU,d,h),.047)
    span(b,ink,40,u=>rim(u*TAU,d-.017,h-.082),.061)
  }
  for(let j=0;j<12;j++){
    const a=TAU*(j+.5)/12
    const high=rim(a,.94,-.506),mid=rim(a,.68,-1.226),lo=rim(a,.403,-1.85),toe=rim(a,.183,-2.272)
    for(const [q,p] of [[high,mid],[mid,lo],[lo,toe]])line(g,copper,q,p,.051)
    g.rock(gold,...mid,.081,.098,.086)
    l.dot(amber,...rim(a,.696,-1.205),.059,.107,.076)
  }
}

function spring(m,x,z,n,wide,r){
  const {b,l}=m
  const right=[cos(n),0,-sin(n)],dir=[sin(n),0,cos(n)]
  const fall=(w,h,d)=>[x+w*right[0]+d*dir[0],h,z+w*right[2]+d*dir[2]]
  for(const s of sides){
    const j=wide*.64
    b.rock(0x6c6b6f,...fall(s*j,-.024,0),.203,.206,.341,n)
    b.rock(moss,...fall(s*j,.117,-.113),.174,.092,.286,n)
  }
  b.box(teal,...fall(0,.035,-.21),wide,.061,.625,n)
  for(let j=0;j<9;j++)b.box(j%2?0x46aeac:0x308b8d,...fall((j/8-.5)*wide,.068,-.22),wide*.089,.009,.554,n)
  for(let i=0;i<17;i++){
    const p=fall((r()-.5)*wide,.044+r()*.074,.083*r())
    l.dot(pick(r,[0x7ee4e9,0xc4ffed,0x6bcddf]),...p,.022,.023,.059,n)
  }
  // Individual strands curl with the wind and dissolve into vapour.
  const strands=new Batch()
  const len=2.23+.43*r()
  for(let j=0;j<13;j++){
    const offset=(j/12-.5)*wide,d=.383+r()*.21,height=len*(.524+.469*r())
    const breadth=.061+.062*r()
    const path=(u,v)=>fall(offset*(1-.137*u)+wide*(v-.5)*breadth*(1-.616*u)+.051*sin(7.87*u),.063-height*u*u,d*u+.07)
    cloth(strands,()=>pick(r,[0x7cd5dd,0x83cfdd,0x5dd0df,0xf1ffef]),13,1,path)
  }
  const vapor=new T.ShaderMaterial({
    uniforms:{clock:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      attribute vec3 color;
      varying vec4 veil;
      uniform float clock;
      void main(){
        vec3 p=position;
        float a=max(0.,-p.y);
        p.x+=a*.041*sin(clock*1.82-3.61*a);
        p.z+=a*.024*cos(clock*2.1-4.*a);
        float f=.61+.32*sin(a*14.-clock*9.+position.x*26.);
        veil=vec4(color,f*(1.-smoothstep(.37,2.,a)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec4 veil;
      void main(){
        gl_FragColor=veil;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const veil=strands.mesh(vapor,false)
  m.root.add(veil)
  m.turns.push(t=>{vapor.uniforms.clock.value=t})
  const mist=new Batch()
  for(let i=0;i<69;i++){
    const u=r(),w=(r()-.5)*wide*(1+u),s=.008+r()*.019
    mist.dot(i%2?linen:glass,...fall(w,.046-len*u*u,.056+.52*u+r()*.22),s,s*1.36,s)
  }
  m.axle(mist,0,0,0,(o,t)=>{o.position.y=.079*sin(4.4*t+x);o.position.x=.083*sin(x+2.22*t)},m.light)
}

function flora(m,r){
  const {b}=m,palette=pick(r,[
    [0xb94b64,0xff9483,0xffbfa8],[0x944267,0xff91ad,0xffd1e0],[0x824a9b,0xe28bce,0xf7c3f2],[0xe0892d,0xffcb62,0xffeb94]])
  const trees=[[-1.781,-.531,.768],[-.727,-1.432,.792],[.025,1.283,.542],[1.462,-.836,.51],[1.384,1.109,.522]]
  for(const [x,z,h] of trees){
    line(b,rosewood,[x,.005,z],[x,h*.855,z],.072)
    for(const s of sides){
      const ax=x+s*r()*.26,az=z+(r()-.5)*.32,ay=h*(.923+r()*.33)
      line(b,oak,[x,h*.526,z],[ax,ay,az],.037)
      for(let j=0;j<5;j++){
        const a=TAU*j/5,size=.123+.084*r()
        const px=ax+.139*sin(a),pz=az+.147*cos(a),py=ay+r()*.147
        b.rock(palette[0],px,py,pz,size,.134,size,a)
        b.rock(pick(r,palette.slice(1)),px,py+.099,pz,.887*size,.121,.887*size,a)
        for(let i=0;i<6;i++){
          b.dot(pick(r,palette),px+(r()-.5)*size*1.86,py+.112+r()*.101,pz+(r()-.5)*size*1.89,.039,.036,.047,a)
        }
      }
    }
  }
  for(let j=0;j<42;j++){
    const n=TAU*(j+r())/42,a=1.93*sin(n),z=1.593*cos(n)
    if((z<-1.09&&abs(a+.248)<.499)||(a>0&&abs(z-.3)<.523)||(z>.974&&abs(a+.66)<.52)||(a<-1.16&&abs(z-.315)<.43))continue
    const h=.41+r()*.61
    if(j%3!==2){
      line(b,oak,[a,0,z],[a,h*.85,z],.027)
      for(let k=0;k<4;k++){
        const radius=(.158-.026*k)*(.863+r()*.324)
        b.rock(tint(0x216447,.67+k*.19),a,(.29+k*.193)*h,z,radius,h*.293,radius,n)
      }
    }
    for(let i=0;i<4;i++){
      const x=a+.421*(r()-.5),tz=z+.362*(r()-.5)
      b.rock(tint(moss,.8+r()*.57),x,.041,tz,.139,.119,.149,n)
      b.dot(pick(r,[linen,0xffc84b,0xe26c69]),x,.161,tz,.029,.027,.034)
    }
    if(j%2){
      const u=2.235*sin(n),v=1.869*cos(n)
      for(let k=0;k<7;k++){
        const f=1+.018*sin(k+.1*n),d=.13-.012*k
        b.rock(tint(0x6e8430,1.02-.064*k),u*f,-.169*k,v*f,d,d*1.42,d,n)
      }
    }
  }
}

function lantern(m,x,y,z,s=1){
  const {b,g,l}=m
  b.cyl(ink,x,y,z,.047*s,.411*s,.047*s)
  g.cyl(brass,x,y+.179*s,z,.104*s,.027*s,.104*s)
  l.cyl(amber,x,y+.26*s,z,.074*s,.151*s,.074*s)
  m.glow(amber,x,y+.263*s,z+.088*s,263*s)
  g.pole(brass,x,y+.345*s,z,.109*s,.057*s,.109*s)
  g.dot(gold,x,y+.395*s,z,.039*s,.083*s,.039*s)
}
function dome(m,x,z,h,d,rise,paint,round,facets=12){
  const {b,g}=m
  const curve=round?[[1.09,0],[.961,.124],[.902,.366],[.725,.655],[.451,.876],[.112,1]]:
    [[1.135,0],[.856,.078],[.706,.162],[.458,.397],[.286,.645],[.109,1]]
  for(let j=0;j<curve.length-1;j++){
    const [r0,h0]=curve[j],[r1,h1]=curve[j+1]
    const path=(u,v)=>[x+d*mix(r0,r1,v)*sin(u*TAU),h+rise*mix(h0,h1,v),z+d*mix(r0,r1,v)*cos(u*TAU)]
    cloth(b,(u,v,i)=>tint(paint,(i%2?.954:1.12)*(1+j*.042)),facets,1,path)
    for(let k=0;k<facets;k++){
      const u=k/facets
      line(g,j===0?gold:brass,path(u,0),path(u,1),.016)
    }
    if(!round&&j===2)span(g,brass,facets,u=>path(u,.993),.016)
  }
  disk(g,brass,x,h-.018,z,d*1.127,.044)
  disk(b,ink,x,h-.051,z,d*1.019,.036)
  g.rock(gold,x,h+rise,z,d*.146,.086,d*.146)
}
function promenade(m,x,z,y,d,n=12){
  const {b,g}=m
  disk(b,ink,x,y-.064,z,d+.026,.095)
  disk(g,brass,x,y-.027,z,d+.047,.03)
  disk(b,pine,x,y,z,d+.032,.039)
  const mark=(u,h)=>[x+d*sin(u*TAU),y+h,z+d*cos(u*TAU)]
  for(let i=0;i<n;i++){
    line(g,copper,mark(i/n,.001),mark(i/n,.194),.016)
    g.dot(gold,...mark(i/n,.199),.026)
  }
  for(const h of [.075,.175])span(g,h>.1?brass:copper,n,u=>mark(u,h),.01)
}
function atrium(m,x,z,y,d,h,n,paint,lit=true){
  const {b,l,g}=m
  disk(b,paint,x,y+h*.47,z,d,h)
  disk(b,blue,x,y+.069,z,d*1.061,.106)
  disk(g,brass,x,y+.122,z,d*1.07,.023)
  disk(g,brass,x,y+h-.034,z,d*1.082,.06)
  for(let i=0;i<n;i++){
    const a=i*TAU/n
    const point=(u,h,offset=0)=>[x+(d+offset)*sin(u),y+h,z+(d+offset)*cos(u)]
    const w=d*PI/n*.914
    b.box(rosewood,...point(a,h*.536,.018),w*1.61,h*.674,.043,a)
    const window=lit?l:b
    if(lit&&i%2===0)m.glow(amber,...point(a,h*.611,.095),241)
    const c=lit?amber:0x438d9a
    window.box(c,...point(a,h*.511,.043),w*1.28,h*.441,.023,a)
    window.cyl(c,...point(a,h*.729,.043),w*.638,.022,w*.638,a,PI/2)
    b.box(copper,...point(a,h*.551,.056),.018,h*.546,.016,a)
    g.box(gold,...point(a,h*.724,.055),w*1.48,.022,.029,a)
    const mid=a+PI/n
    const col=point(mid,h*.501,.024)
    b.cyl(linen,...col,.041,h,.041)
    g.cyl(brass,...point(mid,h*.87,.024),.059,.083,.059)
  }
}
function station(m,x,z,spire){
  const {l,g,b}=m
  const d=spire?.42:.347,y=spire?.88:.64
  disk(b,0x93704f,x,.046,z,d*1.228,.22)
  atrium(m,x,z,.119,d,y,8,spire?linen:0xd5ab76)
  const h=.129+y
  if(spire){
    promenade(m,x,z,h,d*1.17,10)
    atrium(m,x,z,h,.315,.601,7,teal)
  }
  const p=h+(spire?.602:0)
  dome(m,x,z,p,d,spire?.749:.425,spire?blue:teal,!spire,10)
  const top=p+(spire?.747:.423)
  line(g,brass,[x,top,z],[x,top+.286,z],.018)
  l.dot(amber,x,top+.178,z,.062,.092,.062)
  if(!spire){
    for(const s of sides) b.box(ink,x+s*.324,.647,z,.205,.334,.205)
  }
}
// The gilt tide indicator faces the town. Two moving pointers show
// the slow precession and the quick turn of the signal mechanism.
function indicator(m,x,y,z){
  const {b,g,l}=m
  for(const [c,d,h] of [[brass,.323,.086],[blue,.292,.051],[gold,.216,.031],[ink,.197,.021]]){
    const mat=c===brass||c===gold?g:b
    mat.shape(cylinder,c,x,y,z+h,d,h*1.79,d,0,PI*.5)
  }
  for(let i=0;i<16;i++){
    const a=i*TAU/16
    const r=i%4?.014:.029
    const mat=i%4?g:l
    mat.dot(i%4?gold:amber,x+.252*sin(a),y+.252*cos(a),z-.012,r,r*1.318,r,0,0,-a)
  }
  const hand=new Batch()
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    hand.dot(brass,.106*sin(a),.106*cos(a),0,.031,.072,.018,0,0,-a)
  }
  hand.rock(gold,0,0,0,.067,.067,.046)
  m.axle(hand,x,y,z-.037,(o,t)=>o.rotation.z=.112*t,m.trim)
  const signal=new Batch()
  signal.box(gold,0,.109,0,.017,.228,.022)
  signal.dot(brass,0,.223,0,.031,.052,.017)
  signal.dot(amber,0,-.036,0,.029,.047,.026)
  m.axle(signal,x,y,z-.079,(o,t)=>o.rotation.z=.514*t,m.trim)
}
function crown(m,r){
  const {b,g,l,level}=m
  const x=-.403,z=-.128,y=level===1?.571:.829
  disk(b,0xa17b58,x,.042,z,1.013,.145)
  disk(b,pine,x,.123,z,.91,.06)
  atrium(m,x,z,.159,.741,y,12,linen)
  const h=.15+y
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    line(b,ink,[x+.961*sin(a),.036,z+.961*cos(a)],[x+.789*sin(a),h,z+.789*cos(a)],.048)
  }
  promenade(m,x,z,h,.962,16)
  let floor=h+.031
  if(level>1){
    atrium(m,x,z,floor,.543,.591,10,blue,false)
    indicator(m,x,floor+.316,z-.746)
    dome(m,x,z,floor+.59,.625,.071,teal,true,10)
    floor+=.664
    if(level===4){
      atrium(m,x,z,floor,.445,.536,9,linen)
      floor+=.56
      promenade(m,x,z,floor,.659,12)
    }
  }
  // The signal fire turns inside an open eight-sided lantern house.
  const radius=level<3?.451:.511,cap=floor+.592
  disk(b,blue,x,floor+.011,z,radius+.075,.169)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    const x1=x+sin(a)*radius,z1=z+cos(a)*radius
    b.cyl(teal,x1,floor+.31,z1,.034,.614,.034)
    for(const y of [floor+.101,cap-.082])g.cyl(brass,x1,y,z1,.051,.067,.051)
  }
  for(const s of sides)m.glow(amber,x+s*.348,floor+.322,z+.171,444)
  const fire=new Batch()
  fire.puff(amber,0,0,0,.245,.217,.245)
  for(let i=0;i<3;i++)fire.dot(glass,.26*sin(TAU*i/3),0,.26*cos(TAU*i/3),.066,.148,.066)
  m.axle(fire,x,floor+.327,z,(o,t)=>o.rotation.y=t*.912,m.light)
  const cage=new Batch()
  for(const tilt of [-.441,.441]){
    span(cage,gold,24,u=>[.313*cos(u*TAU),.265*sin(u*TAU),tilt*.48*cos(u*TAU)],.017)
  }
  m.axle(cage,x,floor+.327,z,(o,t)=>o.rotation.y=-t*.686,m.trim)
  const rise=.547+.136*r(),top=cap+rise
  dome(m,x,z,cap,radius+.123,rise,level===4?brass:m.roof,true,16)
  if(level>=3){
    const trim=radius+.123
    for(let j=0;j<16;j++){
      const a=TAU*(j+.5)/16
      b.rock(level===4?teal:brass,x+.903*trim*sin(a),cap+.162,z+.903*trim*cos(a),.049,.118,.035,a,-.362)
    }
    const rail=u=>[x+.926*trim*sin(TAU*u),cap+.11,z+.926*trim*cos(TAU*u)]
    span(g,gold,32,rail,.022)
  }
  g.pole(brass,x,top+.269,z,.026,.561,.026)
  b.rock(teal,x,top+.216,z,.109,.135,.109)
  l.dot(amber,x,top+.512,z,.048,.087,.048)
  m.glow(amber,x,top+.529,z+.048,265)
  // Split swallowtails of the guild. Seed determines cut and livery.
  const tails=new Batch()
  for(const s of sides){
    cloth(tails,(u,v,i,j)=>j===0?gold:m.cloth,9,4,(u,v)=>[
      .019+u*(.725+.108*v),s*(.041+.122*v+.086*sin(u*4)*u),.092*sin(6*u)])
  }
  m.axle(tails,x,top+.374,z,(o,t)=>{o.rotation.z=.105*sin(1.45*t);o.rotation.y=.396*cos(t*.712)})
  for(const side of sides){
    const v=new Batch()
    deckhand(v,r,0,0,0,side===1?blue:m.cloth,true,.876)
    m.axle(v,x,h+.02,z,(o,t)=>{
      const turn=side*(1.042+.92*sin(t*.54))
      o.position.x=x+.817*sin(turn)
      o.position.z=z+.817*cos(turn)
      o.rotation.y=turn+side*1.571*Math.tanh(cos(t*.54)*9)
      o.position.y=h+.02+.015*abs(sin(7.1*t))
    })
  }
}
function pennons(m,a,z,r){
  const {g,b,l}=m
  const shape=u=>{
    const p=between(a,z,u)
    p[1]-=.304*sin(u*PI)
    return p
  }
  span(b,rosewood,18,shape,.013)
  for(let k=1;k<13;k++){
    const u=k/13,w=shape(u)
    if(k%3===1){
      g.pole(brass,w[0],w[1]-.04,w[2],.053,.055,.053)
      l.rock(amber,w[0],w[1]-.106,w[2],.06,.081,.06)
    }else{
      const [x,y,f]=w
      const c=pick(r,[teal,m.cloth,brass,linen])
      const end=[x+.048,y-.164-r()*.057,f-.018]
      face(b,c,shape(u-.027),shape(u+.027),end,end)
    }
  }
}
function anchorage(m,r){
  const {b,g,l,level}=m
  for(let j=0;j<19;j++){
    const x=.677+j*.12
    b.box(tint(pine,.715+r()*.432),x,.31,.3,.115,.062,.911)
  }
  // A fan of short stairs connects the delivery bridge to the market yard.
  for(const side of sides){
    for(let i=0;i<5;i++){
      b.box(i%2?0x917258:0xb59273,1.334,.244-i*.053,.3+side*(.477+i*.089),.395,.117,.104)
    }
  }
  for(const s of sides){
    const z=.3+s*.449
    b.box(rosewood,1.747,.227,z,2.294,.129,.101)
    g.box(brass,1.762,.248,z+s*.066,2.31,.034,.037)
    line(b,oak,[1.597,-.434,z],[2.783,.204,z],.074)
    line(g,copper,[1.78,.901,z],[2.675,.269,z],.024)
    for(let i=0;i<7;i++){
      const x=.719+i*.352
      b.pole(rosewood,x,.394,z,.033,.309,.033)
      g.cyl(brass,x,.553,z,.038,.038,.038)
    }
    for(const h of [.403,.526])line(g,brass,[.712,h,z],[2.862,h,z],.015)
    lantern(m,2.762,.435,z,.611)
    // Double kingposts support the hoist drum.
    const H=1.138+.145*level
    b.pole(rosewood,1.769,H*.5,z,.077,H,.077)
    for(let j=0;j<4;j++)g.cyl(brass,1.769,H*(.37+j*.197),z,.081,.061,.081)
    g.dot(gold,1.769,H+.075,z,.075,.128,.075)
    if(s===-1){
      line(b,oak,[1.775,.762,z],[2.441,H,z],.058)
      line(b,oak,[1.718,H-.065,z],[2.499,H,z],.068)
      const load=new Batch()
      load.box(oak,0,-.081,0,.25,.22,.213)
      for(const side of sides)load.box(brass,.085*side,-.08,0,.027,.229,.22)
      const chain=new Batch()
      chain.cyl(ink,0,-.489,0,.012,1,.012)
      const swing=t=>.226+.26*(1+.934*sin(t*.777))
      m.axle(load,2.468,H,z,(o,t)=>o.position.y=H-swing(t))
      m.axle(chain,2.468,H,z,(o,t)=>o.scale.y=swing(t))
      const wheel=new Batch()
      wheel.shape(cylinder,teal,0,0,0,.134,.184,.136,0,PI/2)
      for(let j=0;j<8;j++)wheel.box(brass,.119*sin(j*PI/4),.119*cos(j*PI/4),0,.046,.053,.21,0,0,-j*PI/4)
      m.axle(wheel,2.46,H,z,(o,t)=>o.rotation.z=-swing(t)*8)
    }
    if(level>=2)pennons(m,[-.342,1.567+.21*level,s*.457-.104],[1.769,H-.047,z],r)
  }
  for(let j=0;j<=level;j++){
    const x=1.052+.245*j
    b.box(oak,x,.114,-.526,.205,.205,.227)
    for(const s of sides)b.box(brass,x+s*.07,.111,-.526,.017,.217,.232)
  }
  deckhand(b,r,2.579,.341,.59,teal,true)
  deckhand(b,r,1.497,.341,-.016,m.cloth)
  const worker=new Batch()
  deckhand(worker,r,0,0,0,0x463c61,true)
  worker.box(copper,0,.136,.082,.091,.086,.083)
  m.axle(worker,1.74,.341,.221,(o,t)=>{
    o.position.x=1.733+.752*sin(t*.64)
    o.rotation.y=PI*.5*Math.tanh(8*cos(t*.64))
    o.position.y=.342+.017*abs(sin(6.36*t))
  })
}

function belfry(m,x,z,height,r){
  // Small watch shacks on the far ridge, raised on trestles.
  const {b,g,l}=m
  const h=height-.652
  for(let j=0;j<6;j++){
    const a=j*TAU/6
    const col=[x+.169*sin(a),0,z+.169*cos(a)]
    line(b,rosewood,col,[x+.136*sin(a),h,z+.136*cos(a)],.039)
  }
  disk(g,brass,x,h,z,.246,.061)
  disk(b,0xa0523c,x,h+.188,z,.187,.334)
  for(let j=0;j<6;j++){
    const a=j*TAU/6
    l.box(amber,x+.187*sin(a),h+.183,z+.187*cos(a),.081,.174,.021,a)
  }
  dome(m,x,z,h+.369,.257,.309+r()*.193,teal,false,8)
}
export class SkyHarbor extends Yard{
  constructor(seed,level=1){
    super(seed)
    this.level=clamp(level,1,4)
    this.root.name='High anchorage'
    const colors=rng(seed+'-shipyard')
    this.cloth=pick(colors,[0xa92637,0x9a2d59,0xca5440,0x764a94])
    this.roof=pick(colors,[blue,teal,0x2c5771,0x286966])
    escarpment(this,rng(seed+'-cliffs'))
    flora(this,rng(seed+'-birds'))
    anchorage(this,rng(seed+'-dock'))
    crown(this,rng(seed+'-bell'))
    const r=rng(seed+'-arches')
    if(level>=2)station(this,-1.331,.921,level>=3)
    if(level>=3)station(this,.615,-1.189,level===4)
    for(let j=0;j<7;j++){
      const a=TAU*(j-3)/13,x=-.409+1.4*sin(a),z=1.304*cos(a)
      if(x>0&&z<.93)continue
      lantern(this,x,.132,z,.681)
    }
    spring(this,-.637,1.836,-.294,.535,r)
    spring(this,-2.068,.295,-1.473,.348,r)
    if(level>=2){
      spring(this,-.277,-1.903,PI+.106,.529,r)
      for(const side of sides){
        lantern(this,-.277+.414*side,.121,-1.69,.778)
        if(level===4){
          const x=side<0?-1.517:1.66,z=side<0?-.806:-.531
          belfry(this,x,z,side<0?1.537:1.262,r)
        }
      }
    }
    this.finish()
  }
}
