// An outdoor layer for the lives of the people of Mossmere. A household
// plants its own flowers, hangs linen for each generation and tends the lane.
// The tradespeople bring a sample of the day's production out to their stalls.
import * as T from 'three'
import {Batch,TAU,clamp,rng,tint} from './geometry.js'
import {makePaving,pavingPhase,settlePaving} from './streetsPaving.js'

const {sin,cos,abs,max,min,floor,atan2}=Math
const pick=(r,list)=>list[floor(r()*list.length)]
const limestone=[0xc4af8c,0xab9679,0xae9078,0xdbc9a8,0xbf9f7f]
const leaf=[0x466b32,0x42602a,0x67832b,0x7f953c,0x43663c,0x717f32]
const oak=[0x6b442c,0x76432c,0x8d5838,0x895635,0xa37049],iron=0x393632,brass=0xd49940
const petals={
  Spring:[[0xfcdbc2,0xef7393,0xffbbad],[0x868ee1,0xe1c8f3,0xe6ddf1],[0xf89f2b,0xffd466,0xfff3d1],[0xe6546c,0xffe7d3,0xdb4884]],
  Summer:[[0xcd3344,0xfc5840,0xc73d3e],[0xaa78cf,0xffdcb7,0xd5a9ea],[0xffd14b,0xf6912b,0xffeda5],[0xfb4361,0xf9a8bb,0xffd4bd]],
  Autumn:[[0xb83927,0xe65d34,0xe48c37],[0x9c647f,0xe6a7a3,0xe6ad69],[0xd97632,0xd69a29,0xe7ca65],[0xd46634,0xdca152,0xc83938]]
}
const artisanSites={
  mill:['flour','bread'],market:['yarn','cloth'],farm:['barley','flax'],smithy:['tools'],chapel:['herbs'],wizard:['elixir']
}
const cap=new T.CylinderGeometry(.14,1,1,6)
const pot=new T.CylinderGeometry(1,.64,1,9)
function remove(mesh){
  if(!mesh)return
  mesh.removeFromParent()
  mesh.geometry.dispose()
  mesh.material.dispose()
}
const local=([x,z,a],u,v)=>[x+u*cos(a)+v*sin(a),z-u*sin(a)+v*cos(a)]
// A rough broad-leaved plant. Each leaf is creased down the midrib and tipped
// toward light. This keeps the flowers readable from a low camera angle.
function blade(b,x,y,z,a,w,h,l,c){
  const i=b.p.length/3,dx=cos(a)*l,dz=sin(a)*l,vx=-sin(a)*w,vz=cos(a)*w
  const color=new T.Color(c)
  const mid=y+h*.72,u=x+dx*.57,v=z+dz*.57
  b.p.push(x,y,z,u+vx,mid,v+vz,x+dx,y+h,z+dz,u-vx,mid,v-vz,u,mid-w*.43,v)
  for(const k of [.59,.95,1.27,1.12,.75]){
    b.c.push(color.r*k,color.g*k,color.b*k)
    b.n.push(-.28*cos(a),.94,-.28*sin(a))
  }
  b.i.push(i,i+1,i+4,i+4,i+1,i+2,i+2,i+3,i+4,i+4,i+3,i)
}
// Fold a rosette out of a single scalloped fan. The raised outer petals are
// lighter at their tips and the central florets are warm even in the shade.
function bloom(b,x,y,z,radius,a,c,tilt){
  const i=b.p.length/3,hue=new T.Color(c)
  b.p.push(x,y,z);b.c.push(1,.47,.048);b.n.push(0,1,0)
  const u=cos(a)*tilt,v=sin(a)*tilt
  for(let j=0;j<10;j++){
    const t=a+TAU*j/10,h=j%2?.177:.35,r=radius*(j%2?.71:1)
    const dx=r*cos(t),dz=r*sin(t),light=j%2?.78:1.23
    b.p.push(x+dx,y+radius*h+u*dx+v*dz,z+dz)
    b.c.push(hue.r*light,hue.g*light,hue.b*light)
    b.n.push(-u*.56-.2*cos(t),.87,-v*.56-.2*sin(t))
    b.i.push(i,i+1+(j+1)%10,i+1+j)
  }
}
function bunch(b,x,y,z,r,col,season,size=1){
  const winter=season==='Winter'
  const tall=(.16+r()*.23)*size*(winter?.62:1)
  for(let i=0;i<8;i++)blade(b,x,y,z,i*2.4+r()*.45,(.034+.03*r())*size,tall*(.46+.53*r()),(.12+.07*r())*size,pick(r,leaf))
  if(winter)return
  const count=season==='Autumn'?2:4
  for(let i=0;i<count;i++){
    const a=TAU*i/count+r()*.427,u=x+.091*size*sin(a),v=z+.091*size*cos(a)
    const c=pick(r,col),w=(.044+.014*r())*size,H=tall*(.78+r()*.35),Y=y+H
    blade(b,x,y,z,atan2(v-z,u-x),.013,H,.091*size,0x638030)
    bloom(b,u,Y,v,w*(i===0?1.51:1.18),a,c,.42+.19*i)
    if(i===0)b.dot(0xf5b942,u,Y+w*.34,v,w*.39,w*.34,w*.39)
  }
}
function course(b,x,y,z,a,length,w,r){
  const n=max(2,Math.round(length/.313)),step=length/n
  for(let j=0;j<n;j++){
    const d=(j+.5)*step-length*.5,u=x+cos(a)*d,v=z-sin(a)*d
    b.box(pick(r,limestone),u,y+.067,v,step-.018,.18+r()*.025,w,a,r()*.025,r()*.062-.031)
  }
}
function bed(b,site,r,season,style,level=1){
  const {x,y,z,a,length}=site,depth=.446,c=petals[season]?.[style]
  b.box(0x543928,x,y+.066,z,length,.178,depth,a)
  for(const f of [-1,1]){
    const u=sin(a)*f*depth*.5,v=cos(a)*f*depth*.5
    if(level===0)b.box(0x845033,x+u,y+.039,z+v,length,.209,.064,a)
    else course(b,x+u,y,z+v,a,length,.107,r)
    course(b,x+f*cos(a)*length*.5,y,z-f*sin(a)*length*.5,a+Math.PI*.5,depth,.087,r)
  }
  const n=max(3,Math.round(length/.186))
  for(let j=0;j<n;j++){
    const d=((j+.5)/n-.5)*length,offset=(r()-.5)*.232
    bunch(b,x+cos(a)*d+sin(a)*offset,y+.14,z-sin(a)*d+cos(a)*offset,r,c,season,.75+r()*.37)
  }
  if(level>1){
    // Espalier apple branch. Blossoms turn to leaves, then russet fruit.
    const picket=length*.39,pal=pick(r,oak)
    const point=(dx,h,u=-.188)=>[x+dx*cos(a)+u*sin(a),y+h,z-dx*sin(a)+u*cos(a)]
    for(const f of [-1,1])b.box(pal,...point(picket*f,.571),.062,1.19,.061,a)
    for(const h of [.571,.932])b.box(pal,...point(0,h),length-.057,.05,.048,a)
    for(let j=0;j<11;j++){
      const dx=(j/10-.5)*length*.68,h=.644+.377*sin(j*.315)
      b.beam(0x674631,...point(dx,h-.237),...point(dx+.062,h),.026)
      if(season==='Winter')continue
      const p=point(dx,h,-.132)
      for(let i=0;i<3;i++)blade(b,...p,a+i*2.15,.057,.066+r()*.073,.151,pick(r,leaf))
      if(j%2===0){
        if(season==='Autumn')b.rock(0xbf432a,p[0],p[1]-.061,p[2]+.033,.073,.084,.074,a)
        if(season==='Spring')bloom(b,...p,.09,-a-1.62,0xffd4de,1.12)
      }
    }
  }
}

function laundry(b,site,r,count){
  const {x,y,z,a,length}=site,point=(u,h,v=0)=>[x+cos(a)*u+sin(a)*v,y+h,z-sin(a)*u+cos(a)*v]
  const span=length*.92
  for(const s of [-1,1]){
    b.pole(0x865032,...point(s*span*.5,.62),.047,1.35,.047)
    b.cyl(0xbc9167,...point(s*span*.5,1.214),.071,.073,.071)
  }
  const clothes=min(4,max(2,min(count,floor(length/.308))))
  const rope=t=>point(span*(t-.5),1.23-.111*sin(t*Math.PI),.016*sin(t*Math.PI))
  for(let j=0;j<10;j++)b.beam(0x705039,...rope(j/10),...rope((j+1)/10),.013)
  const hue=pick(r,[0x98514b,0x657979,0xb28053,0x658482,0x626682])
  for(let i=0;i<clothes;i++){
    const t=(i+.5)/clothes,w=span/clothes*.812,h=.354+r()*.307
    const c=i===1?hue:pick(r,[0xddc8a6,0xe5d5be,0xc5b999,0xffe8bf,0xdcd7b6])
    for(let k=0;k<4;k++){
      const q=t+(k-1.5)*w/(span*4)
      const [u,Y,v]=rope(q),p=.021*sin(k*3.3+i)
      b.box(tint(c,.82+r()*.248),u+p*sin(a),Y-h*.49,v+p*cos(a),w*.293,h,.024,a+.154*sin(k*3.12+i),.056,.015)
      if(i===1)b.box(0xf2cb8b,u+(p+.031)*sin(a),Y-h+.071,v+(p+.031)*cos(a),w*.288,.022,.022,a)
      if(k===0||k===3)b.box(0xc29265,u,Y,v,.039,.112,.041,a)
    }
  }
}
// A freestanding, double-sided pictorial sign. The shape on each face
// identifies a local trade even when the viewer rotates around the model.
function tradeSign(b,site,good){
  const {x,y,z,a}=site
  const pos=(s,h,d=0)=>[x+cos(a)*s+sin(a)*d,y+h,z-sin(a)*s+cos(a)*d]
  const wood=0x543325
  b.cyl(0x857058,...pos(-.35,.13),.128,.32,.128)
  b.pole(wood,...pos(-.35,.941),.064,1.872,.064)
  b.box(wood,...pos(0,1.68),.995,.081,.084,a)
  b.beam(iron,...pos(-.35,1.36),...pos(-.115,1.682),.029)
  b.dot(brass,...pos(-.35,1.92),.079,.111,.079)
  b.dot(brass,...pos(.543,1.682),.078,.075,.076)
  for(const s of [-.09,.259])b.cyl(iron,...pos(s,1.552),.016,.226,.016)
  const col=good==='tools'?0x793829:good==='elixir'?0x544466:good==='herbs'?0x445d47:0x315554
  b.box(wood,...pos(.087,1.219),.625,.511,.09,a)
  b.box(brass,...pos(.087,1.219),.569,.468,.108,a)
  b.box(col,...pos(.087,1.219),.52,.425,.129,a)
  for(const s of [-1,1]){
    const d=.068*s
    const bar=(u,h,v,j,w=.017)=>b.beam(0xe5bd79,...pos(u,h,d),...pos(v,j,d),w)
    if(good==='tools'){
      bar(.025,1.079,.139,1.324,.024)
      bar(.043,1.362,.227,1.277,.043)
    }else if(good==='elixir'){
      b.pole(0x8cceae,...pos(.087,1.171,d),.094,.123,.094)
      b.pole(0xedd898,...pos(.087,1.28,d),.043,.108,.043)
      bar(.032,1.351,.139,1.351,.019)
    }else if(good==='cloth'){
      for(let i=-1;i<=1;i++){
        bar(-.049,1.225+.073*i,.094,1.291+.073*i,.022)
        bar(.094,1.291+.073*i,.233,1.225+.073*i,.022)
      }
    }else{
      bar(.087,1.06,.087,1.369)
      for(const f of [-1,1])for(let j=0;j<3;j++){
        const v=1.129+j*.071
        bar(.087,v,.087+f*(.111-.016*j),v+.082,.024)
      }
    }
  }
}
function wares(b,site,good,n,r){
  const {x,y,z,a}=site
  function point(u,h,v){return [x+u*cos(a)+v*sin(a),y+h,z-u*sin(a)+v*cos(a)]}
  const w=.708,depth=.483
  const base=good==='elixir'||good==='tools'||good==='cloth'?.405:.093
  b.box(0x644332,...point(0,base-.061,0),w,.115,depth,a)
  for(const s of [-1,1]){
    for(const i of [-1,1])b.box(oak[1],...point(s*.322,base*.5+.064,i*.203),.066,base+.25,.066,a)
    for(const h of [.037,.143]){
      b.box(oak[4],...point(0,base+h,s*.225),w,.092,.052,a)
      b.box(oak[2],...point(s*.333,base+h,0),.054,.092,depth,a)
    }
  }
  const j=max(1,min(3,n))
  if(good==='elixir'){
    for(let k=0;k<j*2;k++){
      const u=(k%3-1)*.201,v=k<3?-.096:.09,c=pick(r,[0x468776,0x75538c,0x34899c,0xa63d70])
      b.cyl(c,...point(u,base+.169,v),.081,.231,.081)
      b.pole(0xb3c5b9,...point(u,base+.303,v),.039,.105,.039)
      b.cyl(brass,...point(u,base+.366,v),.042,.04,.042)
    }
  }else if(good==='cloth'){
    for(let i=0;i<j;i++){
      const h=base+.105*i+.083,c=[0x376965,0x993f31,0xe4bb76][i]
      b.box(c,...point(0,h,-.013),.54,.106,.317,a)
      for(const s of [-1,1])b.box(0xf0d394,...point(s*.18,h,-.013),.021,.109,.323,a)
    }
  }else if(good==='yarn'){
    for(let i=0;i<j;i++){
      const u=(i-1)*.193,c=[0xa76d4a,0xd6b989,0x417b7b][i]
      b.pole(0x604329,...point(u,base+.155,0),.041,.318,.041)
      for(let k=0;k<4;k++)b.cyl(tint(c,1-.036*k),...point(u,base+.077+k*.057,0),.091,.064,.091)
    }
  }else if(good==='flax'){
    for(let i=0;i<j;i++){
      const u=(i-1)*.186,h=base+.38+r()*.128
      for(let k=0;k<7;k++){
        const t=TAU*k/7,v=u+.103*sin(t),w=.093*cos(t)
        b.beam(k%2?0xb19853:0xc2a762,...point(u,base+.041,0),...point(v,h,w),.018)
        if(k%2)bloom(b,...point(v,h,w),.063,t,0x9396de,.4)
      }
      b.cyl(0x946043,...point(u,base+.217,0),.069,.051,.069)
    }
  }else if(good==='tools'){
    for(let i=0;i<j;i++){
      const u=(i-1)*.168
      b.pole(0xaa713f,...point(u,base+.235,.01),.024,.435,.024,a,.079)
      b.box(0x777b75,...point(u,base+.438,.031),.159,.081,.091,a,0,.06)
    }
  }else if(good==='barley'||good==='flour'){
    for(let i=0;i<j;i++){
      const u=i===1?.18:-.149,v=i===2?.093:-.05
      b.rock(0xdbc198,...point(u,base+.173,v),.163,.259,.148,a)
      b.cyl(0x83613c,...point(u,base+.391,v),.091,.024,.088)
      b.shape(pot,0xe4c799,...point(u,base+.435,v),.113,.061,.108,a)
      b.cyl(0xca9644,...point(u,base+.466,v),.093,.015,.093)
    }
  }else{
    for(let k=0;k<j*2;k++){
      const u=(k%3-1)*.182,v=k<3?-.083:.077
      if(good==='herbs'){
        for(let i=0;i<6;i++)blade(b,...point(u,base+.124,v),r()*TAU,.048,.17+r()*.118,.128,pick(r,leaf))
      }else b.rock(0xdb953a,...point(u,base+.188,v),.078,.086,.129,a)
    }
  }
}

function lamps(b,glazing,light,site,style){
  const {x,y,z,a}=site
  const point=(u,h,v=0)=>[x+u*cos(a)+v*sin(a),y+h,z-u*sin(a)+v*cos(a)]
  const h=1.69+style*.105,metal=style===1?0x4e5142:0x373536
  const w=style===0?.354:.411
  b.cyl(0x786a5a,x,y+.11,z,.178,.32,.178)
  b.cyl(0xb6a48d,x,y+.282,z,.204,.067,.204)
  b.pole(metal,x,y+h*.518,z,.063,h*1.073,.063)
  b.cyl(metal,x,y+.474,z,.091,.33,.091)
  for(const j of [.356,.631,h-.326,h-.162,h+.071])b.cyl(brass,x,y+j,z,.083,.041,.083)
  b.dot(brass,x,y+h+.178,z,.059,.112,.059)
  for(const side of style===2?[-1,1]:[1]){
    const tip=w*side
    b.beam(metal,...point(0,h),...point(1.22*tip,h),.027)
    b.dot(brass,...point(1.26*tip,h),.047,.048,.047)
    for(let k=0;k<7;k++){
      const q=t=>point(tip*.88*(1-cos(t*Math.PI*.5)),h-.298*(1-sin(t*Math.PI*.5)))
      b.beam(metal,...q(k/7),...q((k+1)/7),.018)
    }
    b.cyl(metal,...point(tip,h-.099),.018,.209,.018)
    b.shape(cap,metal,...point(tip,h-.217),.196,.154,.196,a)
    b.cyl(brass,...point(tip,h-.296),.172,.027,.172)
    glazing.cyl(0xf3ae4f,...point(tip,h-.442),.134,.271,.134)
    b.cyl(metal,...point(tip,h-.585),.152,.038,.152)
    b.dot(brass,...point(tip,h-.66),.054,.096,.054)
    for(let j=0;j<6;j++){
      const k=TAU*j/6
      b.cyl(metal,...point(tip+.129*sin(k),h-.444,.129*cos(k)),.013,.309,.013)
    }
    light.push(point(tip,h-.442))
  }
}

function lamplight(points){
  const p=[],uv=[],indices=[]
  for(const [x,y,z] of points){
    const i=p.length/3
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      p.push(x,y,z);uv.push(u,v)
    }
    indices.push(i,i+1,i+2,i+2,i+3,i)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  const m=new T.ShaderMaterial({
    uniforms:{night:{value:0},clock:{value:0}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`
      varying vec2 disc;
      varying float phase;
      void main(){
        vec4 q=modelViewMatrix*vec4(position,1.);
        phase=position.x*3.22+position.z*5.2;
        disc=uv;
        q.xy+=disc*.98;
        q.z+=.18;
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`
      varying vec2 disc;
      varying float phase;
      uniform float night,clock;
      void main(){
        float r=dot(disc,disc);
        float glow=(exp(-r*5.)*.27+exp(-r*38.)*.65)*night*(.91+.062*sin(clock*5.+phase)+.022*sin(clock*21.+phase));
        gl_FragColor=vec4(1.,.505,.12,glow);
        #include <colorspace_fragment>
      }`
  })
  const o=new T.Mesh(g,m)
  o.frustumCulled=false;o.renderOrder=3;o.name='Reflected lamplight'
  return o
}
// Choose clear, reasonably flat sites beside an actual building, away from
// crops, bridges, paths and the residents’ own walkable graph.
function lots(map,town,roads){
  const blocked=[]
  const known=[[3.88,4.2],[-1.95,1.65],[-3.12,-2.46],[8.93,1.34],[4.66,-5.82],[1.21,7.62],[-3.36,9.76],[7.64,10.94],[-14.89,-1.1]]
  for(const [x,z] of known)blocked.push([x,z,.28])
  const edges=[]
  for(const p of roads?.nodes||[])for(const q of p.edges)if(q.i>p.i){
    const a=q.x-p.x,b=q.z-p.z
    edges.push([p.x,p.z,a,b,1/(a*a+b*b||1)])
  }
  const active=town.buildings.filter(b=>map.slots[b.id])
  const dims={castle:[4.56,3.71],market:[2.86,1.88],wizard:[1.508,1.46],inn:[2.274,1.876],smithy:[2.11,1.644],ruins:[2.83,2.51],farm:[1.811,1.438],chapel:[1.88,1.78],mill:[1.711,1.428]}
  const clear=(x,z,radius)=>{
    if(map.distance(x,z)<radius+.74||map.onBridge(x,z)||map.track(x,z)<.663+radius||map.height(x,z)<-.024)return false
    // The gap between the roadside barley and the barn is a real threshing
    // yard. Follow the three fenced rectangles so its merchants can use it.
    if(x+radius>9.18&&x-radius<13.71&&z+radius>1.22&&z-radius<4.72)return false
    if(x+radius>8.81&&x-radius<16.21&&z+radius>5.95&&z-radius<9.05)return false
    if(x>-11&&x<-8&&z<-3.2)return false
    for(const [u,v,s] of blocked)if((u-x)**2+(v-z)**2<(s+radius+.02)**2)return false
    for(const [u,v,a,b,k] of edges){
      const r=clamp(((x-u)*a+(z-v)*b)*k)
      if((x-u-a*r)**2+(z-v-b*r)**2<(radius+.394)**2)return false
    }
    for(const {id} of active){
      const [u,v,a]=map.slots[id],d=x-u,e=z-v
      if(abs(d)>5.1||abs(e)>4.2)continue
      const [w,h]=dims[id]||[1.623,1.338]
      if(abs(cos(a)*d-sin(a)*e)<w+radius&&abs(sin(a)*d+cos(a)*e)<h+radius)return false
    }
    return true
  }
  const choose=(plot,length,depth,front=true,start=0)=>{
    const [x0,z0,angle]=map.slots[plot]
    const [w,h]=dims[plot]||[1.623,1.338]
    const sites=[]
    for(const side of [-1,1]){
      for(const d of [.436,.9]){
        const k=side*(w-.381)
        sites.push([k,h+d,0],[side*(w+d),h-.353,Math.PI*.5],[side*(w+d),.21,Math.PI*.5])
        if(!front)sites.push([k,-h-d,0],[side*(w+d),-.864,Math.PI*.5])
      }
    }
    if(front)sites.sort((a,b)=>b[1]-a[1])
    if(plot==='farm'){
      // Use the corners beside the barley fence if the barn doors have
      // already been claimed by hay bales or the road to the fishery.
      for(const [dx,dz,a] of [[-1.98,-1.33,0],[-2.2,-.48,Math.PI*.5],[-1.98,.98,0]]){
        sites.push([dx*cos(angle)-dz*sin(angle),dx*sin(angle)+dz*cos(angle),a-angle])
      }
    }
    const q=length>.75?4:2
    for(let i=0;i<sites.length;i++){
      const [u,v,t]=sites[(i+start)%sites.length]
      const [x,z]=local([x0,z0,angle],u,v)
      const a=angle+t,rad=depth*.49
      if(!clear(x,z,rad))continue
      const samples=[],heights=[]
      for(let j=0;j<=q;j++){
        const d=(length*.5-rad)*(j/q*2-1)
        const x1=x+cos(a)*d,z1=z-sin(a)*d
        if(!clear(x1,z1,rad))break
        samples.push([x1,z1,rad])
        for(const e of [-1,1])heights.push(map.height(x1+sin(a)*rad*e,z1+cos(a)*rad*e))
      }
      if(samples.length<=q||max(...heights)-min(...heights)>.124)continue
      blocked.push(...samples)
      return {x,y:.5*(min(...heights)+max(...heights)),z,a,length}
    }
    return null
  }
  const beds=[],shops=[],lights=[],lines=[]
  const homes=active.filter(b=>b.id==='cottages'||b.type==='cottage')
  for(const {id} of active.filter(b=>artisanSites[b.id])){
    const good=artisanSites[id].at(-1)
    const stock=choose(id,.769,.487)||choose(id,.769,.487,false)
    const sign=choose(id,.919,.25)||choose(id,.919,.25,false)
    shops.push({id,good,stock,sign})
  }
  for(const {id} of homes){
    const r=rng(map.seed+':allotment:'+id)
    const n=floor(r()*3)
    const front=choose(id,1.79,.524,true,n)||choose(id,1.19,.506,true,n)||choose(id,.833,.481,false,n)
    if(front)beds.push({...front,id,style:floor(r()*4)})
    const rear=choose(id,1.654,.357,false,4)
    if(rear)lines.push({...rear,id})
  }
  for(const id of ['inn','smithy','chapel','mill','market','wizard','farm','ruins',...homes.map(b=>b.id)]){
    const r=rng(map.seed+':edge:'+id)
    const lamp=choose(id,.729,.342,true,floor(r()*5))
    if(lamp&&(lights.length<6||r()>.535))lights.push({...lamp,id})
    const garden=choose(id,1.421,.486,false,2)
    if(garden)beds.push({...garden,id,style:floor(4*r())})
  }
  return {beds,lines,shops,lights}
}

function stockOf(t,id){
  const goods=artisanSites[id],stock=t.workshops?.stock,activity=t.workshops?.today
  if(!stock)return [goods.at(-1),2]
  const present=goods.find(k=>activity?.[k]>0&&stock[k]>0)||goods.find(k=>stock[k]>0)||goods[0]
  return [present,min(3,Math.ceil((stock[present]||0)/3))]
}
function household(t,id){
  const people=t.people.filter(p=>p.homeId===id),purse=people.reduce((sum,p)=>sum+(p.wallet?.coins||0),0)
  return [people.length,purse<5?0:purse>=55||people.some(p=>t.lives?.people?.[p.id]?.heirloom)?2:1]
}
export class Streets{
  constructor(scene,map,town,materials,damage,roads){
    this.map=map;this.damage=damage;this.materials=materials;this.roads=roads
    this.root=new T.Group();this.root.name='The four quarters';scene.add(this.root)
    this.frame=-1;this.buildings='';this.plan=null
    this.update(0,0,town,0,['Spring','Summer','Autumn','Winter'][floor((town.time+1/3)/12)%4])
  }
  place(name,mesh,materialMode){
    remove(this[name]);this[name]=mesh
    if(mesh){
      this.root.add(mesh)
      if(materialMode)this.materials?.apply(mesh.material,materialMode)
    }
  }
  rebuild(town){
    const {map,materials}=this
    this.plan=lots(map,town,this.roads)
    this.place('paving',makePaving(map,town,materials))
    const metal=new Batch(),glass=new Batch(),spots=[]
    for(const s of this.plan.shops)if(s.sign)tradeSign(metal,s.sign,s.good)
    const phase=pavingPhase(town)
    for(const [index,site] of this.plan.lights.entries()){
      if(index%4>phase)continue
      const r=rng('coppersmith:'+map.seed+':'+site.id)
      lamps(metal,glass,spots,site,floor(r()*3))
    }
    this.place('iron',metal.p.length?metal.mesh():null,'stone')
    this.place('glass',glass.p.length?glass.mesh(new T.MeshLambertMaterial({vertexColors:true,emissive:0xffa442}),false):null)
    this.place('shine',spots.length?lamplight(spots):null)
    this.goodKey=this.gardenKey=null
    this.lastScar=undefined
  }
  tend(town,season){
    const {beds,shops,lines}=this.plan
    const stock=shops.map(s=>stockOf(town,s.id)),key=stock.join('|')
    if(this.goodKey!==key){
      const b=new Batch()
      shops.forEach(({id,stock:s},i)=>{
        const [good,n]=stock[i]
        if(s&&n)wares(b,s,good,n,rng(town.seed+':wares:'+id))
      })
      this.place('wares',b.p.length?b.mesh():null,'walls')
      this.goodKey=key
    }
    const clear=season!=='Winter'&&!['Rain','Storm','Snow'].includes(town.weather)
    const gardens=beds.map(s=>household(town,s.id)),homes=lines.map(s=>household(town,s.id))
    const state=[season,clear,gardens,homes].join('|')
    if(this.gardenKey!==state){
      const b=new Batch()
      beds.forEach((site,i)=>{
        const r=rng(town.seed+':garden:'+site.id+':'+site.x)
        bed(b,site,r,season,site.style,gardens[i][1])
      })
      if(clear)lines.forEach((site,i)=>{
        if(homes[i][0]>0)laundry(b,site,rng(town.seed+':linen:'+site.id),homes[i][0])
      })
      this.place('gardens',b.p.length?b.mesh():null,'leaf')
      this.gardenKey=state
    }
  }
  update(time,dt,town,night,season){
    if(this.frame!==town.tick||season!==this.season){
      const v=pavingPhase(town)+'/'+town.buildings.length+'/'+town.buildings.find(b=>b.id==='market')?.level
      if(this.buildings!==v){
        this.buildings=v
        this.rebuild(town)
      }
      this.tend(town,season)
      this.frame=town.tick;this.season=season
    }
    if(this.damage&&this.lastScar!==this.damage.last){
      if(this.damage.changed.size||this.scarred)settlePaving(this.paving,this.damage)
      this.lastScar=this.damage.last
      this.scarred=this.damage.changed.size
    }
    if(this.glass)this.glass.material.emissiveIntensity=.048+night*1.25
    if(this.shine){
      this.shine.visible=night>.034
      this.shine.material.uniforms.clock.value=time
      this.shine.material.uniforms.night.value=night
    }
  }
  dispose(){
    this.root.removeFromParent()
    for(const m of this.root.children.slice())remove(m)
  }
}
