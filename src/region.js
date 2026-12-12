import * as T from 'three'
import { Batch, TAU, clamp, rng, vec } from './geometry.js'

const woods=['#533c2a','#69472f','#856042','#6f5338','#795736','#94704d']
const rocks=['#766958','#95846f','#b19f8a','#a8967c','#9e8f7e','#c4b095']
const chalk=['#d2c2a2','#e2ccaa','#c7b898','#c9ad89']
const clays=['#89402c','#a75231','#bc6744','#924c2e','#b15b37']
const slates=['#3b4855','#526372','#657581','#465462','#586b79']
const reed=['#996138','#bb8b47','#b77b43','#b68548','#a16c3c']
const copper=['#754637','#965836','#a16b48','#995834','#ad6c48']
const oak='#463223', iron='#383331', gold='#cb9a51', vellum='#e3cfac', patina='#435f59'
const warm='#f0a639'
const {sin,cos,hypot,atan2,PI}=Math
const select=(a,r)=>a[Math.floor(a.length*r())]
const paint=new Map()
function colored(hex){
  if(!paint.has(hex))paint.set(hex,new T.Color(hex))
  return paint.get(hex)
}

// A local drafting frame puts a whole street of buildings into one indexed
// mesh. Glass is collected separately so it can brighten when dusk falls.
class Draft {
  constructor(main=new Batch(),lit=new Batch(),x=0,y=0,z=0,angle=0) {
    Object.assign(this,{main,lit,x,y,z,angle,c:cos(angle),s:sin(angle)})
  }
  point(x,y,z) {return [this.x+this.c*x+this.s*z,this.y+y,this.z+this.c*z-this.s*x]}
  at(x,y,z,a=0){return new Draft(this.main,this.lit,...this.point(x,y,z),this.angle+a)}
  box(c,x,y,z,w,h,d,a=0,b=0,r=0) {
    this.main.box(c,...this.point(x,y,z),w,h,d,this.angle+a,b,r)
  }
  rock(c,x,y,z,w,h=w,d=w){this.main.rock(c,...this.point(x,y,z),w,h,d,this.angle)}
  dot(c,x,y,z,w,h=w,d=w){this.main.dot(c,...this.point(x,y,z),w,h,d,this.angle)}
  pole(c,x,y,z,w,h,d=w,a=0,b=0,r=0){this.main.cyl(c,...this.point(x,y,z),w,h,d,this.angle+a,b,r)}
  beam(c,a,b,w=.046){
    const u=vec(...this.point(...a)),v=vec(...this.point(...b))
    const axis=v.clone().sub(u), len=axis.length()
    if(len<.00001)return
    const q=new T.Quaternion().setFromUnitVectors(vec(0,1,0),axis.normalize())
    const m=new T.Matrix4().compose(u.lerp(v,.5),q,vec(w,len,w))
    this.main.add(boxGeo,c,m)
  }
  face(color,a,b,c,d,light=false,shade=.92) {
    const batch=light?this.lit:this.main, base=batch.p.length/3
    const A=vec(...this.point(...a)),B=vec(...this.point(...b)),C=vec(...this.point(...c))
    const normal=B.clone().sub(A).cross(C.clone().sub(A)).normalize()
    const tone=colored(color), pts=d?[A,B,C,vec(...this.point(...d))]:[A,B,C]
    for(let i=0;i<pts.length;i++) {
      const k=(i===0?.89:i===1?1.07:i===2?1:.88)*shade
      batch.p.push(pts[i].x,pts[i].y,pts[i].z)
      batch.n.push(normal.x,normal.y,normal.z)
      batch.c.push(tone.r*k,tone.g*k,tone.b*k)
    }
    batch.i.push(base,base+1,base+2)
    if(d)batch.i.push(base,base+2,base+3)
  }
  profile(r,y,h,lo,hi,swatches,n=12,rows=1) {
    const p=(a,radius,u)=>[sin(a)*radius,u,cos(a)*radius]
    for(let j=0;j<rows;j++){
      const h0=y+j*h/rows,h1=h0+h/rows
      const radius0=lo+(hi-lo)*j/rows,radius1=lo+(hi-lo)*(j+1)/rows
      for(let i=0;i<n;i++){
        const a=i*TAU/n,b=(i+1)*TAU/n
        this.face(select(swatches,r),p(a,radius0,h0),p(b,radius0,h0),p(b,radius1,h1),p(a,radius1,h1),false,.82+r()*.28)
      }
    }
  }
  build(parent,animate=false) {
    const g=new T.Group()
    if(this.main.p.length)g.add(this.main.mesh())
    if(this.lit.p.length)g.add(this.lit.mesh(new T.MeshLambertMaterial({vertexColors:true,emissive:'#e67818',emissiveIntensity:.63}),false))
    if(animate)g.userData.dynamic=true
    if(parent)parent.add(g)
    return g
  }
}
const boxGeo=new T.BoxGeometry()
function pane(b,x,y,z,w=.364,h=.44){
  b.box(oak,x,y,z,w+.092,h+.08,.061)
  const f=z+.034
  b.face(warm,[x-w/2,y-h/2,f],[x+w/2,y-h/2,f],[x+w/2,y+h/2,f],[x-w/2,y+h/2,f],true)
  for(const t of [-1,1]){
    const a=x+t*w*.161
    b.face(oak,[a-.009,y-h/2,f+.004],[a+.009,y-h/2,f+.004],[a+.009,y+h/2,f+.004],[a-.009,y+h/2,f+.004])
    const k=y+t*h*.161
    b.face(oak,[x-w/2,k-.008,f+.006],[x+w/2,k-.008,f+.006],[x+w/2,k+.008,f+.006],[x-w/2,k+.008,f+.006])
  }
  b.box(woods[4],x,y-h/2-.052,z+.024,w+.117,.037,.113)
}
function door(b,x,z,h,c=woods[2]){
  b.box(oak,x,h/2,z,.633,h,.068)
  const half=.254
  for(let j=0;j<6;j++){
    const u=x-half+j*half/3,w=half/3-.009
    b.face(c,[u,.057,z+.041],[u+w,.057,z+.041],[u+w,h-.085,z+.041],[u,h-.085,z+.041],false,.81+j%3*.09)
  }
  for(const y of [.338,h*.78])b.box(iron,x-.128,y,z+.046,.252,.031,.019)
  b.dot(gold,x+.164,.548,z+.07,.032)
  b.box(rocks[3],x,.054,z+.145,.827,.1,.321)
}
function roof(b,r,w,d,eave,rise,palette,tile=.22){
  const length=w+.358,f=(d+.397)/2,half=length*.5
  for(const sign of [-1,1]){
    const p=b.at(0,eave,0,sign<0?PI:0)
    const row=Math.max(4,Math.round(hypot(rise,f)/tile)),cols=Math.round(length/tile)
    const at=(x,k,off=0)=>[x,rise*(1-k)+off,f*k]
    p.face('#2c241c',at(-half,1,-.014),at(half,1,-.014),at(half,0,-.014),at(-half,0,-.014))
    p.face('#423223',at(-half,0,-.047),at(half,0,-.047),at(half,1,-.047),at(-half,1,-.047))
    for(let j=0;j<row;j++){
      const t=j/row,k=(j+1)/row
      for(let i=0;i<cols+j%2;i++){
        const x0=Math.max(-half,-half+length*(i-.5*(j%2))/cols)+.004
        const x1=Math.min(half,-half+length*(i+1-.5*(j%2))/cols)-.004
        const lip=.014+r()*.009, u=k+.004*r()
        p.face(select(palette,r),at(x0,u,lip),at(x1,u,lip),at(x1,t),at(x0,t),false,.79+r()*.297)
      }
    }
    p.box(oak,0,-.027,f,length+.064,.081,.061)
    for(const a of [-half,half])p.beam(woods[1],at(a,1,-.027),at(a,0,-.032),.067)
  }
  b.box(palette[1],0,eave+rise+.021,0,length+.039,.079,.106)
}
const copperGreen=['#2c5149','#3a6150','#35645a','#4f7765','#375949']
const firedBrick=['#92462d','#a05639','#87482f','#ac674a','#87432a','#9c5134']
const granite=['#827969','#938e82','#8f8575','#746b5c','#877e72','#a59883']
const ferns=['#3e572a','#6c7e31','#516027','#4a652c','#789046']
const houseStyles={
  forester: {size:[2.16,1.83,1.94,1.39],roof:slates,finish:'logs',coat:'#8c5830',trim:'#577555',front:true},
  sawyer:   {size:[2.31,1.66,1.42,.76], roof:reed,finish:'boards',coat:'#825838',trim:'#af7743'},
  cooper:   {size:[2.12,2.12,2.12,1.19],roof:copperGreen,coat:'#856246',trim:'#4d8176',round:true},
  wheel:    {size:[2.08,1.77,1.54,1.06],roof:clays,finish:'boards',coat:'#a76d45',trim:'#9e4431',hip:true},
  baker:    {size:[2.08,1.78,1.62,.91],roof:clays,finish:'plaster',coat:'#ebca92',trim:'#285956',front:true},
  granary:  {size:[1.88,1.88,2.42,.93],roof:clays,coat:'#c5ad85',trim:'#a85133',round:true},
  beekeeper:{size:[2.09,1.84,1.38,1.19],roof:reed,finish:'plaster',coat:'#d1a260',trim:'#445e4e',hip:true},
  orchard:  {size:[2.31,1.77,1.74,.96],roof:copperGreen,finish:'plaster',coat:'#ded0ab',trim:'#854232'},
  guild:    {size:[1.93,1.84,2.03,1.42],roof:slates,finish:'stone',coat:'#897c69',trim:'#264962',front:true},
  kiln:     {size:[2.32,1.69,1.53,.77],roof:slates,finish:'brick',coat:'#7d4b34',trim:'#574039',hip:true},
  assayer:  {size:[2.17,1.82,1.70,1.13],roof:copper,finish:'stone',coat:'#8a7e6b',trim:'#396054'},
  lodge:    {size:[2.17,1.75,2.29,.81],roof:slates,finish:'plaster',coat:'#c6b495',trim:'#80513f'}
}
function ashlar(b,r,x,y,z,w,h,palette=granite,tile=.181) {
  const rows=Math.max(1,Math.round(h/tile)), count=Math.ceil(w/tile*.53)
  for(let j=0;j<rows;j++){
    const bottom=y+j*h/rows, top=bottom+h/rows-.01
    for(let i=0;i<count+j%2;i++){
      const left=x+Math.max(0,(i-.5*(j%2))/count)*w+.005
      const right=x+Math.min(1,(i+1-.5*(j%2))/count)*w-.005
      const depth=z+r()*.006
      b.face(select(palette,r),[left,bottom,depth],[right,bottom,depth],[right,top,depth],[left,top,depth],false,.86+r()*.242)
    }
  }
}
function ivy(b,r,x,y,z,drop){
  const leaves=10+Math.round(10*drop)
  for(let j=0;j<leaves;j++){
    const v=j/leaves, dx=(r()-.5)*.215*(1-.57*v)
    const u=x+dx+.054*sin(10*v+x), h=y-v*drop, d=z+r()*.04
    const size=.048+r()*.055
    const a=[u-size,h,d],c=[u+size,h+.02,d+.03]
    b.face(select(ferns,r),a,[u+dx*.4,h-size*1.287,d+.031],c,[u,h+size*.732,d-.019])
    if(j%6===2)b.dot('#879640',u+.01,h+.014,d-.018,.078,.099,.073)
  }
}
function bracketLight(b,x,y,z) {
  b.beam(iron,[x,y+.12,z],[x,y+.12,z+.179],.026)
  b.box(iron,x,y+.061,z+.151,.136,.053,.138)
  b.box(woods[0],x,y-.139,z+.151,.127,.06,.132)
  for(let j=0;j<4;j++){
    const lamp=b.at(x,y-.039,z+.152,j*PI/2)
    lamp.face('#ffcf6f',[-.051,-.073,.052],[.051,-.073,.052],[.051,.073,.052],[-.051,.073,.052],true)
  }
  b.dot(gold,x,y-.197,z+.151,.027,.042,.027)
}
function herbBox(b,r,x,y,z,w,kind=0) {
  b.box(woods[2],x,y,z,w,.104,.168)
  const flowers=[['#ecc094','#d9674e','#d88c51'],['#e37284','#faacb1','#c25166'],['#fff0b6','#f7cb63','#e5aa5b']][kind]
  for(let i=0;i<7;i++){
    const u=x+w*(i-3)/7
    b.dot(select(ferns,r),u,y+.071,z+r()*.057,.065,.066+r()*.046,.079)
    if(i%2===0||r()>.63)b.dot(select(flowers,r),u,y+.151+r()*.039,z+.036,.036,.038,.037)
  }
}
function fittedPane(b,r,x,y,z,w,h,trim,accent=true) {
  pane(b,x,y,z,w,h)
  if(accent) {
    for(const s of [-1,1]){
      const u=x+s*(w*.5+.115)
      b.box(trim,u,y,z+.009,.116,h+.036,.036)
      for(const k of [-1,1])b.face(woods[1],[u-.063,y+h*.295*k,z+.032],[u+.063,y+h*.295*k,z+.032],
        [u+.063,y+h*.295*k+.029,z+.032],[u-.063,y+h*.295*k+.029,z+.032])
    }
    b.box(trim,x,y+h*.5+.071,z+.031,w+.164,.061,.108)
  }
}
function flue(b,r,x,z,base,h,tone,style=0) {
  const stack=b.at(x,base,z), width=style===2 ? .306 : .232
  stack.box('#64483a',0,h*.5,0,width,h,width)
  for(let side=0;side<4;side++) {
    const face=stack.at(0,0,0,side*PI/2)
    ashlar(face,r,-width*.5,0,width*.502,width,h,tone,.112)
  }
  stack.box(rocks[1],0,h-.064,0,width+.081,.087,width+.081)
  stack.box(woods[0],0,h+.023,0,width+.112,.082,width+.104)
  if(style===0)stack.box('#211c18',0,h+.068,0,width*.765,.015,width*.776)
  else for(let j=0;j<style;j++){
    const u=style===2?(j-.5)*.192:0, v=style===2 ? .073 : .096
    stack.pole('#91442d',u,h+.142,0,v,.168)
    stack.pole('#bc6a41',u,h+.211,0,v+.019,.059)
    stack.pole('#2c211c',u,h+.243,0,v*.773,.014)
  }
}
function hip(b,r,w,d,h,rise,palette,peak=.35) {
  const rx=w*.5+.194,rz=d*.5+.199
  for(let k=0;k<4;k++){
    const plane=b.at(0,h,0,k*PI/2)
    const half=k%2?rz:rx,f=k%2?rx:rz,ridge=k%2?0:peak*rx, end=k%2?rx*peak:0
    const point=(u,v,lip=0)=>[u*(half+(ridge-half)*v),rise*v+lip,f+(end-f)*v]
    // The underlay prevents the sky from showing between raised tile lips.
    plane.face('#3b3027',point(-1,0,-.009),point(1,0,-.009),point(1,1,-.009),point(-1,1,-.009))
    const rows=Math.ceil(hypot(f-end,rise)/.229)
    for(let j=0;j<rows;j++){
      const v=j/rows,v1=(j+1)/rows,cols=Math.max(1,Math.round((half+(ridge-half)*v)*8))
      for(let i=0;i<cols;i++) {
        const a=i/cols*2-1,c=(i+1)/cols*2-1
        plane.face(select(palette,r),point(a,v,.022),point(c,v,.022),point(c,v1),point(a,v1),false,.841+r()*.271)
      }
    }
    plane.box(oak,0,-.055,f,half*2+.04,.104,.087)
    plane.beam(palette[0],point(-1,0,.024),point(-1,1,.024),.056)
    for(let j=0;j<4;j++)plane.box(woods[0],(j-1.5)*half*.52,-.096,f-.121,.068,.093,.241)
  }
  b.box(palette[1],0,h+rise+.028,0,rx*peak*2+.113,.098,.108)
}
function awning(b,r,w,y,palette,striped=false) {
  const n=striped?9:7
  b.box(oak,0,y,-.016,w+.14,.083,.124)
  for(let i=0;i<n;i++){
    const a=w*(i/n-.5),c=a+w/n-.003,tone=striped?(i%2===0?palette[0]:vellum):select(palette,r)
    b.face(tone,[a,y-.198,.527],[c,y-.198,.527],[c,y,.016],[a,y,.016])
    b.face(tone,[a,y-.284,.528],[c,y-.284,.528],[c,y-.197,.528],[a,y-.197,.528])
  }
  for(const a of [-1,1]){
    b.box(woods[1],a*w*.461,(y-.188)*.5,.481,.057,y-.185,.061)
    b.beam(woods[3],[a*w*.461,y-.45,.483],[a*w*.461,y-.09,.101],.041)
  }
}
function crest(b,paint,mark) {
  // Painted trade plaques face the road. Each shop carries its own device.
  b.box(woods[1],0,0,0,.463,.381,.076)
  b.box(paint,0,0,.04,.413,.334,.014)
  if(mark===0) {
    for(let j=0;j<3;j++) {
      const y=.12-j*.069, w=.074+j*.027
      b.face('#efe1ad',[-w,y-.115,.055],[w,y-.115,.055],[0,y,.055])
    }
  } else if(mark===1) {
    for(const s of [-1,1])for(const t of [-1,1])b.beam(gold,[0,s*.125,.061],[t*.094,0,.061],.023)
    b.dot(vellum,0,0,.064,.032,.045,.019)
  } else {
    for(let j=0;j<3;j++)b.box('#e4ae55',(j-1)*.078,0,.058,.042,.177,.027,0,0,(1-j)*.227)
    b.box(vellum,0,-.039,.075,.219,.029,.018)
  }
}
function dormer(b,r,y,z,trim,tiles) {
  const t=b.at(0,y,z)
  t.box(vellum,0,.22,-.301,.626,.453,.632)
  t.face(vellum,[-.313,.44,.016],[.313,.44,.016],[0,.791,.016])
  pane(t,0,.218,.036,.307,.271)
  for(const s of [-1,1])t.beam(trim,[0,.787,.045],[s*.329,.428,.045],.058)
  roof(t.at(0,0,-.31,PI/2),r,.552,.549,.431,.392,tiles,.176)
}
function balcony(b,w,y,trim) {
  b.box(woods[3],0,y,.176,w,.084,.444)
  b.box(trim,0,y+.364,.375,w,.055,.072)
  for(let i=0;i<7;i++){
    const x=w*(i/6-.5)
    b.box(i%2?woods[1]:trim,x,y+.184,.379,.033,.341,.044)
    if(i%3===0)b.beam(woods[0],[x,y-.322,.009],[x,y-.023,.37],.076)
  }
}
function bellCap(b,r,y,w,h,palette){
  b.profile(r,y,.085,w*1.06,w,palette,12,1)
  b.profile(r,y+.081,h*.64,w,w*.367,palette,12,4)
  b.profile(r,y+.081+h*.64,h*.36,w*.373,.034,palette,12,3)
  b.pole(gold,0,y+h+.136,0,.027,.191)
  b.dot(gold,0,y+h+.256,0,.057,.081,.057)
}
function modelRoundHome(b,r,s,role,u) {
  const cooper=role==='cooper', eave=s.size[2]+u, radius=.922+u*.24
  const trim=s.trim, palette=s.roof
  b.profile(r,0,.334,radius*1.09,radius,granite,16,2)
  b.pole(woods[0],0,.321,0,radius*1.049,.095)
  if(cooper){
    b.profile(r,.341,eave-.342,radius,radius*.936,woods,20,2)
    for(const y of [.568,1.349,eave-.117])b.pole(iron,0,y,0,radius+.067-y*.024,.081)
  } else {
    b.profile(r,.342,eave-.332,radius,radius*.885,chalk,18,7)
    b.pole(woods[0],0,1.686,0,radius+.055,.148)
    b.pole(woods[2],0,1.797,0,radius+.118,.078)
  }
  for(let i=0;i<8;i++){
    const q=b.at(0,0,0,PI*i/4)
    if(i===0){
      door(q,0,radius+.032,1.247,trim)
      bracketLight(q,.413,1.109,radius-.026)
      if(cooper)awning(q.at(0,0,radius+.084),r,.916,1.45,reed)
      else crest(q.at(0,1.431,radius-.008),trim,2)
    }else if(i%2===0 || i===3) {
      fittedPane(q,r,0,.911,radius,.331,.513,trim,true)
    } else {
      q.box(woods[1],0,1.06,radius-.021,.074,1.799,.082)
    }
    if(!cooper||i%2===1)pane(q,0,eave-.364,radius*(cooper ? .961 : .916),.224,.292)
  }
  b.pole(woods[0],0,eave-.041,0,radius*1.105,.143)
  if(cooper)bellCap(b,r,eave,radius*1.244,1.059,palette)
  else{
    b.profile(r,eave,.471,radius*1.241,radius*.899,palette,18,3)
    b.profile(r,eave+.47,.301,radius*.899,.213,palette,18,2)
    b.pole('#603f2b',0,eave+.949,0,.212,.349)
    bellCap(b,r,eave+1.11,.294,.364,copperGreen)
    for(const side of [-1,1]){
      const q=b.at(0,0,0,side*PI*.33)
      q.beam(woods[0],[0,.048,radius+.202],[0,1.738,radius+.15],.058)
    }
  }
  if(cooper){
    for(let j=0;j<3;j++){
      const end=b.at(-.708-.19*(j%2),0,.993-.419*j)
      end.profile(r,0,.219,.154,.187,woods,10,2)
      end.profile(r,.219,.226,.187,.155,woods,10,2)
      end.pole(iron,0,.101,0,.182,.036)
      end.pole(iron,0,.348,0,.183,.036)
      end.pole(woods[3],0,.441,0,.163,.028)
    }
  }
}
function cottage(b,r,role) {
  const original=houseStyles[role],variation=r()*.152-.076
  const altRoof={forester:copperGreen,sawyer:clays,cooper:slates,wheel:slates,baker:reed,granary:copper,
    beekeeper:clays,orchard:slates,guild:copperGreen,kiln:copper,assayer:slates,lodge:clays}
  const style={...original,roof:r()>.72 ? altRoof[role]:original.roof,
    trim:r()>.71 ? select(['#6a3035','#906541','#234a55','#465d38','#ad663c'],r):original.trim}
  if(style.round){modelRoundHome(b,r,style,role,variation);return}
  const [width,depth,eaves,height]=style.size
  const w=width+variation,d=depth+.13*r()-.065,h=eaves+.12*r()-.06,u=height+variation
  const z=d*.5,x=w*.5, trim=style.trim, palette=style.roof, front=!!style.front
  const tall=role==='lodge', stone=style.finish==='stone', industrial=style.finish==='brick'
  const color=style.finish==='plaster' && r()>.51?select(chalk,r):style.coat, stain=select(woods,r)
  b.box(rocks[0],0,.139,0,w+.066,.284,d+.063)
  b.box(color,0,(h+.193)*.5,0,w,h-.194,d)
  for(let k=0;k<4;k++) {
    const a=b.at(0,0,0,k*PI/2), f=k%2?x:z, side=k%2?z:x, gable=!style.hip&&(k%2===0)===front
    const wall=a.at(0,0,f)
    ashlar(wall,r,-side,0,.037,side*2,.274,granite,.139)
    if(stone||industrial)ashlar(wall,r,-side,.271,.009,side*2,h-.27,stone?granite:firedBrick,.204)
    else if(style.finish==='logs') {
      for(let j=0;j<10;j++){
        const dh=(h-.268)/10
        wall.box(select(woods,r),0,.266+(j+.5)*dh,.011,side*2+.09,dh-.008,.091)
      }
    } else if(style.finish==='boards'){
      for(let j=0;j<12;j++){
        const l=(j/6-1)*side
        wall.face(j%3===0?stain:color,[l,.261,.013],[l+side/6-.009,.261,.013],[l+side/6-.009,h,.013],[l,h,.013],false,.857+r()*.269)
      }
    }
    wall.box(oak,0,.274,.031,side*2+.079,.084,.092)
    wall.box(oak,0,h-.041,.01,side*2+.128,.107,.134)
    wall.box(woods[0],-side,h*.5,.015,.087,h,.105)
    if(gable) {
      const inset=style.finish==='logs'?stain:color
      wall.face(inset,[-side,h-.01,.006],[side,h-.01,.006],[0,h+u,.006])
      for(const s of [-1,1]) {
        wall.beam(woods[0],[s*side,h+.012,.047],[0,h+u-.007,.047],.067)
        wall.beam(woods[1],[s*(side-.099),h+.046,.021],[s*.218,h+u*.52,.021],.043)
      }
      if(u>.95)pane(wall,0,h+u*.358,.047,.283,.339)
      else wall.box(trim,0,h+.273,.033,.058,.589,.076)
    }
    if(k!==0){
      const elevation=tall?1.083:.831
      fittedPane(wall,r,k===2&&role==='baker'?-.242:0,elevation,.068,industrial ? .463 : .358,stone ? .588 : .473,trim,k!==2)
      if(tall) {
        wall.box(woods[0],0,1.561,.073,side*2+.213,.132,.201)
        for(const q of [-1,1])pane(wall,q*.395,1.917,.078,.308,.341)
      }
      if(!industrial)for(const q of [-1,1])wall.beam(stain,[q*(side-.053),h-.089,.063],[q*(side-.345),h-.46,.063],.062)
      if(k===2){
        const rack=wall.at(.59,0,.141)
        if(tall||stone||style.finish==='boards'){
          for(let j=0;j<4;j++)rack.box(select(woods,r),0,.136+j*.098,.031,.62-r()*.109,.091,.178)
          rack.box(woods[0],0,.524,.039,.663,.043,.238,0,.117)
        }else{
          ivy(wall,r,-side+.162,h-.09,.083,.753+r()*.535)
          herbBox(wall,r,role==='baker'?-.242:0,elevation-.349,.114,.623,2)
        }
        if(role==='lodge'||role==='orchard') {
          wall.beam(woods[0],[side-.054,.293,.078],[side-.538,.816,.078],.069)
          wall.beam(woods[2],[-side+.054,.293,.078],[-side+.538,.816,.078],.071)
        }
      }
      if(k===1||k===3) {
        ivy(wall,r,side-.139,h-.083,.078,.681+.637*r())
        if(!industrial&&role!=='sawyer')herbBox(wall,r,0,elevation-.349,.12,.593,k===1?1:0)
      }
    }
  }
  const entrance=b.at(0,0,z+.041), sign=role==='kiln'||role==='baker'?1:-1
  door(entrance,sign*x*.419,.044,1.252,trim)
  fittedPane(entrance,r,-sign*x*.451,.873,.032,.381,.483,trim,role!=='wheel')
  if(!industrial)herbBox(entrance,r,-sign*x*.46,.532,.109,.596,role==='beekeeper'?2:1)
  bracketLight(entrance,sign*x*.823,1.132,.064)
  ivy(entrance,r,-sign*(x-.079),h-.067,.078,.69+r()*.599)
  for(const side of [-1,1]) {
    entrance.box(oak,side*x,.859,.004,.081,1.266,.117)
    for(let j=0;j<5;j++){
      const u=side*(x-.129+.183*r()), v=z-r()*.531
      b.dot(select(ferns,r),u,.129,v,.125,.139+r()*.208,.151)
    }
  }
  if(style.hip)hip(b,r,w,d,h,u,palette,role==='beekeeper' ? .134 : .429)
  else if(front)roof(b.at(0,0,0,PI/2),r,d,w,h,u,palette,.213)
  else roof(b,r,w,d,h,u,palette,.226)
  if(!['guild','beekeeper','kiln'].includes(role)){
    const stack=front?-.379:.583, v=front?-.237:-.309
    flue(b,r,stack,v,h+u*.352,u*.675+.204+r()*.168,stone?granite:firedBrick,role==='lodge'?2:role==='baker'?1:0)
  }
  switch(role) {
    case 'forester': {
      balcony(entrance,1.517,1.703,trim)
      crest(entrance.at(0,1.476,.051),trim,0)
      for(const side of [-1,1])entrance.box(stain,side*.694,.871,.372,.078,1.74,.08)
      break
    }
    case 'sawyer': {
      awning(entrance,r,1.823,1.351,slates)
      const rack=b.at(.114,0,-z-.17)
      for(let j=0;j<4;j++)rack.box(select(woods,r),0,.071+j*.113,.01,1.646+r()*.231,.102,.292)
      for(const s of [-1,1])rack.box(woods[0],s*.613,.261,.003,.058,.544,.353)
      break
    }
    case 'wheel': {
      const cap=b.at(0,h+u-.063,0)
      cap.box(stain,0,.219,0,.494,.471,.509)
      for(let j=0;j<4;j++)pane(cap.at(0,0,0,j*PI/2),0,.216,.261,.199,.212)
      hip(cap,r,.352,.36,.447,.397,copperGreen,.079)
      const wheel=b.at(-x-.07,.464,.022,-PI/2)
      for(let j=0;j<12;j++){
        const edge=a=>[.403*cos(a),.403*sin(a),.067]
        wheel.beam(woods[3],edge(j*TAU/12),edge((j+1)*TAU/12),.053)
        if(j%2===0)wheel.beam(woods[0],[0,0,.068],edge(j*TAU/12),.032)
      }
      wheel.dot(gold,0,0,.091,.068,.068,.056)
      break
    }
    case 'baker': {
      awning(entrance,r,1.697,1.429,['#963c24'],true)
      const oven=b.at(-x+.049,0,-.457)
      oven.profile(r,.055,.752,.475,.48,firedBrick,12,5)
      oven.profile(r,.803,.503,.478,.148,clays,12,4)
      oven.pole(iron,0,1.358,0,.151,.224)
      oven.pole(woods[0],0,1.496,0,.18,.058)
      break
    }
    case 'beekeeper': {
      awning(entrance.at(-x*.412,0,0),r,.874,1.303,reed)
      for(let j=0;j<2;j++){
        const skep=b.at(x+.126,0,.511-j*.549)
        skep.box(woods[2],0,.086,0,.438,.152,.425)
        skep.profile(r,.152,.487,.204,.093,reed,9,6)
        skep.pole(woods[3],0,.637,0,.111,.049)
        skep.box(oak,.179,.231,0,.026,.078,.083)
      }
      break
    }
    case 'orchard': {
      for(const s of [-1,1])dormer(b.at(s*.493,0,0),r,h+.071,z-.058,trim,palette)
      awning(entrance,r,1.809,1.471,clays)
      break
    }
    case 'guild': {
      const spire=b.at(.634,0,-.327)
      spire.profile(r,.168,2.811,.378,.294,granite,10,10)
      spire.pole(woods[0],0,2.955,0,.354,.102)
      for(let j=0;j<4;j++)pane(spire.at(0,0,0,j*PI/2),0,2.677,.316,.156,.315)
      bellCap(spire,r,3.006,.437,1.071,copper)
      crest(entrance.at(0,1.541,.063),trim,1)
      break
    }
    case 'kiln': {
      for(const s of [-1,1])flue(b,r,s*.452,-.32,h+.182,1.209+s*.149,firedBrick,1)
      awning(entrance,r,1.392,1.382,copper)
      break
    }
    case 'assayer': {
      const bay=b.at(-x*.83,0,z*.618)
      bay.profile(r,.139,1.863,.536,.452,granite,12,8)
      bay.pole(woods[0],0,1.963,0,.523,.101)
      for(let j=0;j<8;j++)if(j===0||j>=5)pane(bay.at(0,0,0,j*PI/4),0,1.321,.48,.217,.449)
      bellCap(bay,r,2.021,.608,1.112,copperGreen)
      break
    }
    case 'lodge': {
      for(const s of [-1,1])pane(entrance,s*.468,1.889,.081,.359,.456)
      balcony(entrance,w*.857,1.514,trim)
      for(const s of [-1,1])entrance.box(woods[0],s*x*.816,.766,.371,.087,1.53,.087)
      break
    }
  }
}
// The western trade hall has an open loading dock and a timber derrick.
function exchange(b,r) {
  b.box(rocks[1],0,.138,0,3.513,.291,2.42)
  b.box('#927154',0,1.272,-.469,3.34,2.147,1.294)
  for(let i=-8;i<=8;i++){
    const x=i*.191
    b.face(woods[1+(i+8)%4],[x-.093,.296,.19],[x+.093,.296,.19],[x+.093,2.256,.19],[x-.093,2.256,.19])
  }
  for(const s of [-1,1]){
    const side=b.at(s*1.67,0,0,s*PI/2)
    side.face('#947355',[-1.132,2.331,.017],[1.132,2.331,.017],[0,3.499,.017])
    side.beam(oak,[0,2.292,.044],[0,3.487,.044],.092)
    pane(side,.433,1.458,.051,.484,.489)
    for(let j=-1;j<=1;j++)b.box(woods[1],s*1.636,1.223,j*1.123,.148,2.347,.154)
    b.box(oak,s*1.644,2.268,0,.202,.16,2.522)
    b.beam(oak,[s*1.626,1.71,1.082],[s*1.188,2.264,1.082],.116)
  }
  for(const k of [-1,1])b.box(woods[1],0,2.302,k*1.136,3.637,.161,.141)
  door(b,-.452,.218,1.765)
  pane(b,.623,1.343,.211,.563,.661)
  const rear=b.at(0,0,-1.119,PI)
  for(let j=0;j<14;j++){
    const x=(j-7)*.237
    rear.face(select(woods,r),[x,.25,.008],[x+.229,.25,.008],[x+.229,2.329,.008],[x,2.329,.008])
  }
  rear.box(woods[0],0,.275,.022,3.463,.133,.142)
  rear.box(woods[0],0,1.993,.035,3.488,.11,.134)
  for(const s of [-1,1]){
    fittedPane(rear,r,s*.965,1.335,.069,.482,.657,patina)
    rear.beam(oak,[s*1.603,.309,.046],[s*.36,1.027,.046],.081)
    rear.beam(oak,[s*.247,1.058,.042],[s*.247,2.258,.042],.071)
    ivy(rear,r,s*1.56,2.217,.088,1.136)
    const bay=b.at(s*1.68,0,-.347,s*PI/2)
    bay.box(woods[0],0,1.903,.02,1.493,.089,.083)
    bay.box(woods[1],0,.374,.022,1.493,.108,.104)
    for(let j=0;j<7;j++)bay.box(select(woods,r),s*.374,.481+j*.148,.043,.492,.124,.071)
    bracketLight(bay,-s*.534,1.492,.071)
  }
  crest(rear.at(0,1.71,.072),patina,0)
  door(rear,0,.047,1.411,'#765438')
  roof(b,r,3.511,2.337,2.367,1.225,slates,.232)
  const loft=b.at(-.329,2.513,.798)
  loft.box(woods[2],0,.437,-.335,1.079,.911,.81)
  loft.face(woods[2],[-.539,.892,.077],[.539,.892,.077],[0,1.411,.077])
  pane(loft,0,.469,.104,.62,.614)
  roof(loft.at(0,0,-.305,PI/2),r,.985,1.04,.894,.584,slates,.189)
  for(const x of [-1.234,.996]){
    const c=b.at(x,.331,.722)
    c.box(woods[4],0,.221,0,.534,.429,.489)
    for(const t of [-1,1])c.box(iron,t*.178,.226,0,.041,.463,.508)
    c.beam(woods[1],[-.227,.069,.248],[.228,.398,.248],.067)
  }
  const crane=b.at(1.613,0,1.673,-.61)
  crane.box(woods[1],0,1.154,0,.206,2.345,.214)
  crane.beam(woods[3],[0,1.841,-.507],[0,2.64,1.17],.152)
  crane.beam(oak,[0,1.07,0],[0,2.304,.632],.115)
  crane.pole(iron,0,2.614,1.169,.143,.196,.14,0,0,PI/2)
  crane.beam(oak,[0,2.614,1.17],[0,.786,1.17],.019)
  crane.box(woods[2],0,.567,1.17,.49,.497,.504)
  for(const x of [-.151,.151])crane.box(iron,x,.56,1.166,.035,.535,.527)
}
function timberStack(b,r,rows=3){
  for(let k=0;k<rows;k++)for(let j=0;j<rows+1-k;j++){
    const x=(j-(rows-k)/2)*.239,y=.131+k*.21, z=(r()-.5)*.241
    b.pole(select(woods,r),x,y,z,.121,1.711,.121,0,PI/2)
    b.pole('#c29966',x,y,z+.86,.101,.017,.101,0,PI/2)
  }
}
function windmill(b,r,parent) {
  b.profile(r,0,3.592,1.097,.723,rocks,18,13)
  b.pole(oak,0,.218,0,1.12,.164,1.116)
  b.pole('#5d4736',0,3.436,0,.827,.183,.829)
  for(let i=0;i<9;i++){
    const q=b.at(0,0,0,i*TAU/9)
    q.beam(woods[0],[0,3.539,1.022],[0,4.693,.12],.029)
    q.box(woods[1],0,3.411,.82,.104,.212,.231)
  }
  b.profile(r,3.52,1.164,1.048,.132,clays,20,9)
  b.pole('#75422b',0,3.514,0,1.061,.08)
  b.pole('#5f432d',0,4.666,0,.154,.135)
  for(const s of [-1,1]) {
    const wheel=b.at(0,0,0,s*PI*.706)
    herbBox(wheel,r,0,.716,1.121,.554,2)
    ivy(wheel,r,.353,1.625,.947,.871)
  }
  b.pole(gold,0,4.807,0,.029,.371,.029)
  b.dot(gold,0,5.017,0,.075,.105,.075)
  for(let i=0;i<8;i++){
    const p=b.at(0,0,0,i*PI/4)
    if(i)pane(p,0,1.023,.999,.369,.49)
    else door(p,0,1.097,1.31,patina)
    pane(p,0,2.67,.839,.282,.411)
    p.beam(woods[2],[0,1.238,.926],[0,1.763,1.322],.079)
    p.box(oak,0,1.991,1.264,.058,.516,.058)
    p.beam(oak,[0,2.247,1.264],[.894,2.247,.894],.046)
    for(const f of [.25,.5,.75])p.box(woods[2],.894*f,2.032,1.264-.37*f,.034,.446,.038)
  }
  b.pole(woods[2],0,1.77,0,1.363,.14,1.363)
  b.pole(woods[1],0,3.646,.846,.116,1.611,.116,0,PI/2)
  const sails=new Draft()
  for(let i=0;i<7;i++){
    const a=i*TAU/7, xy=(x,y,z=0)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z]
    sails.beam(woods[0],xy(0,.06),xy(0,2.157),.052)
    sails.beam(woods[3],xy(0,.526),xy(.488,2.076),.023)
    for(let j=0;j<5;j++){
      const u=j/5, v=(j+1)/5
      const p=xy(0,.573+u*1.501),q=xy(.486*u,.573+u*1.501,.012)
      const t=xy(.486*v,.573+v*1.501,.017),e=xy(0,.573+v*1.501)
      const c=j===3?'#ab5c39':vellum
      sails.face(c,p,q,t,e);sails.face(c,e,t,q,p)
      sails.beam(woods[3],e,t,.016)
    }
  }
  sails.pole(woods[0],0,0,.043,.178,.176,.178,0,PI/2)
  sails.pole(gold,0,0,.159,.087,.073,.091,0,PI/2)
  const spin=sails.build(parent,true)
  spin.position.set(...b.point(0,3.646,1.647))
  spin.rotation.y=b.angle
  return spin
}
function grain(b,r){
  b.box('#875d32',0,.047,0,1.973,.087,2.132)
  for(const s of [-1,1]) {
    for(const k of [-1,0,1])b.box(woods[2],s*.988,.274,k*1.025,.054,.547,.069)
    for(const y of [.177,.371])b.box(woods[3],s*.986,y,0,.049,.049,2.124)
  }
  for(let j=0;j<8;j++){
    const x=(j-3.5)*.221
    b.box(select(reed,r),x,.144,0,.147,.162,1.962)
    for(let i=0;i<14;i++){
      const z=(i-6.5)*.138, h=.274+r()*.174
      const c=select(['#d6a347','#c69b48','#bd8c34','#e2b35c'],r)
      b.face(c,[x-.073,.169,z],[x+.093,.169,z+.047],[x+.032,h,z])
      b.face(c,[x+.024,.169,z+.079],[x-.019,.169,z-.078],[x+.072,h+.042,z-.039])
    }
  }
}
function foundry(b,r){
  b.box('#80756b',0,1.081,0,3.226,2.161,2.37)
  const rear=b.at(0,0,-1.19,PI)
  ashlar(rear,r,-1.594,.012,.006,3.188,2.118,granite,.191)
  for(const s of [-1,1]){
    fittedPane(rear,r,s*.867,1.114,.031,.474,.845,'#634a3c',true)
    rear.box(rocks[1],s*1.472,1.071,.083,.183,2.183,.223)
    rear.box(rocks[3],s*1.472,.353,.107,.249,.691,.292)
    rear.box(oak,s*.63,.344,.201,.79,.652,.331)
    for(let j=0;j<4;j++)rear.box(woods[2],s*.63,.137+j*.136,.381,.703,.084,.026)
    ivy(rear,r,s*1.415,2.035,.249,.864)
  }
  rear.box(oak,0,2.034,.06,3.227,.101,.173)
  crest(rear.at(0,1.567,.036),'#7c3c36',1)
  bracketLight(rear,0,1.023,.074)
  for(const s of [-1,1]){
    const g=b.at(s*1.604,0,0,s*PI/2)
    g.face('#6a6158',[-1.173,2.159,.013],[1.173,2.159,.013],[0,3.191,.013])
    pane(g,.552,.888,.036,.448,.731)
    pane(g,-.552,.888,.036,.449,.726)
    b.box(rocks[0],s*1.561,1.101,1.147,.231,2.212,.219)
  }
  roof(b,r,3.238,2.39,2.146,1.121,slates,.224)
  for(const x of [-1.112,-.473]){
    const h=x<-.9?4.725:4.086
    const q=b.at(x,0,-.36)
    q.profile(r,2.082,h-2.082,.373,.248,['#765347','#966854','#805041','#694838'],10,13)
    q.pole('#4a382f',0,h-.145,0,.325,.123,.325)
    q.pole('#382d25',0,h-.036,0,.267,.131,.271)
    q.pole('#171511',0,h+.034,0,.184,.034,.182)
  }
  const tower=b.at(.853,0,.799)
  tower.box('#af9271',0,1.776,0,1.28,3.556,1.474)
  tower.box(oak,0,3.522,0,1.478,.139,1.617)
  tower.box(oak,0,4.616,0,1.54,.136,1.664)
  for(const x of [-.596,.596])for(const z of [-.695,.695]){
    tower.box(woods[1],x,4.071,z,.091,1.197,.097)
    tower.box(rocks[0],x,1.751,z,.161,3.489,.164)
  }
  for(let k=0;k<4;k++){
    const side=tower.at(0,0,0,k*PI/2)
    pane(side,0,2.778,k%2?.651:.742,.408,.697)
    side.face(copper[k],[-.954,4.656,.954],[.954,4.656,.954],[0,5.699,0])
    const lip=(x,t,dy=0)=>[x*.954*(1-t),4.656+1.043*t+dy,.954*(1-t)]
    for(let j=0;j<5;j++){
      const n=7-j
      for(let i=0;i<n;i++) {
        const l=2*i/n-1,h=2*(i+1)/n-1
        side.face(select(copper,r),lip(l,j/5,.031),lip(h,j/5,.031),lip(h,(j+1)/5,.006),lip(l,(j+1)/5,.006))
      }
    }
    side.box(woods[0],0,4.642,.938,1.907,.108,.081)
    for(const s of [-1,1])side.beam(woods[2],[s*.561,4.319,.687],[s*.344,4.596,.688],.061)
    side.beam('#89462d',[-.954,4.656,.954],[0,5.699,0],.04)
  }
  tower.dot(gold,0,5.753,0,.083,.199,.083)
  tower.profile(r,3.703,.594,.435,.221,['#bb8545','#d49a55','#a36f3d'],16,3)
  tower.pole('#bb8348',0,3.733,0,.477,.084,.477)
  tower.pole(iron,0,4.432,0,.049,.351,.049)
  tower.rock('#83562d',0,3.632,0,.091)
  ashlar(tower,r,-.543,0,.749,1.086,3.49,rocks,.191)
  for(const s of [-1,1]){
    const f=tower.at(0,0,0,s*PI/2)
    ashlar(f,r,-.602,.044,.647,1.203,3.424,rocks,.192)
    f.box(rocks[0],0,2.167,.678,1.363,.079,.088)
  }
  door(tower,0,.785,1.489,woods[2])
  b.box('#40342c',-.73,.899,1.224,1.071,1.402,.163)
  b.face('#eb6323',[-1.132,.398,1.321],[-.33,.398,1.321],[-.33,.949,1.321],[-1.132,.949,1.321],true)
  for(let i=0;i<7;i++)b.box(iron,-1.116+i*.128,.719,1.335,.034,.741,.037)
  b.box(rocks[2],-.739,.246,1.443,1.409,.36,.75)
  for(let s of [-1,1]){
    const flank=b.at(s*1.621,0,0,s*PI/2)
    for(let k=0;k<11;k++)for(let j=0;j<7;j++){
      const w=.331,x=-1.14+j*w+.05*(k%2),y=.021+k*.188
      flank.face(select(rocks.slice(0,4),r),[x,y,.002],[x+w-.007,y,.002],[x+w-.007,y+.178,.002],[x,y+.178,.002])
    }
  }
  for(let i=0;i<5;i++){
    for(const s of [-1,1])b.box(select(rocks,r),-.733+s*.499,.505+i*.241,1.318,.192,.224,.204)
  }
}
function signpost(b,r,id) {
  b.box(woods[1],0,.811,0,.079,1.623,.079)
  b.box(woods[3],0,1.354,0,1.071,.207,.067)
  b.box(woods[2],.066,1.072,0,.858,.154,.065,.249)
  const c=id==='west'?patina:id==='east'?'#b58036':'#8a3325'
  b.box(c,0,1.348,.039,.929,.164,.029)
  b.dot(gold,0,1.673,0,.057,.083,.054)
  for(let i=-2;i<=2;i++)b.box(vellum,i*.118,1.352,.057,.029,.048+r()*.055,.014,0,0,r()*.428)
}
function garden(b,r,x,z) {
  for(let i=0;i<7;i++){
    const u=x+(r()-.5)*.654, v=z+(r()-.5)*.442, h=.178+r()*.178
    b.dot(select(['#4a5f29','#6f8038','#344124'],r),u,.121,v,.188,h,.15)
    b.dot(select(['#efe3c7','#c97679','#b04333','#deab42'],r),u,h+.081,v,.048,.047,.049)
  }
}
function person(b,color,r,legs=true) {
  const skin=select(['#a06749','#d7a97b','#885335','#c1845a'],r)
  b.rock(color,0,.514,0,.155,.208,.119)
  b.rock(skin,0,.762,.017,.116,.136,.105)
  b.rock(select(woods,r),0,.844,.003,.13,.08,.119)
  b.pole(woods[1],0,.427,0,.148,.06,.12)
  b.box(gold,0,.419,.115,.054,.051,.011)
  for(const a of [-1,1]){
    if(legs)b.beam('#342c28',[a*.066,.401,0],[a*.063,.024,a*.071],.087)
    b.beam(color,[a*.122,.638,.021],[a*.182,.396,.069],.078)
    b.dot(skin,a*.179,.388,.073,.048,.059,.045)
  }
}
// Road-facing layout keeps the central yard clear for arrivals. The small
// radial offsets are deterministic, including after save/restore.
function shadeYard(parent,plots){
  const pos=[],rgb=[]
  for(const [x,z,rx,rz] of plots)for(let i=0;i<20;i++){
    for(const [theta,f,a] of [[0,0,.64],[i*TAU/20,1,0],[(i+1)*TAU/20,1,0]]){
      pos.push(x+rx*f*sin(theta),.029,z+rz*f*cos(theta))
      rgb.push(.021,.012,.009,a)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,4))
  const shade=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}))
  shade.raycast=()=>{}
  parent.add(shade)
}
function settlement(n,map,parent,animate){
  const r=rng(n.seed+'-hamlet'), b=new Draft()
  const xz=map.outposts[n.id], route=map.routes[n.id], a=route[Math.max(0,route.length-8)]
  const angle=atan2(a[0]-xz[0],a[1]-xz[1])
  const profile = {
    west:{
      hub:[.017,-2.623,.096],
      homes:[['forester',-3.567,-2.021,.559],['cooper',-3.492,1.108,1.396],['sawyer',3.488,-2.057,-.442],['wheel',3.607,.702,-1.168]],
      yard:[[-2.703,3.799,.033],[2.832,3.376,-.278]]
    },
    east:{
      hub:[-.188,-2.471,-.131],
      homes:[['granary',-3.372,-1.783,.356],['baker',-3.472,1.252,1.588],['beekeeper',2.999,-2.665,-.734],['orchard',3.623,.324,-1.362]],
      yard:[[-2.456,3.77,.18],[2.716,3.499,-.228]]
    },
    north:{
      hub:[.119,-2.817,-.094],
      homes:[['guild',-3.412,-2.461,.207],['kiln',-3.661,.582,1.241],['assayer',3.642,-1.826,-.602],['lodge',3.246,1.163,-1.394]],
      yard:[[-2.956,3.341,.277],[2.316,3.742,-.152]]
    }
  }[n.id]
  const [mx,mz,ma]=profile.hub
  const mark=b.at(mx+(r()-.5)*.193,0,mz,ma+(r()-.5)*.176)
  if(n.id==='west'){
    exchange(mark,r)
    bracketLight(mark,-1.648,1.845,1.21)
    bracketLight(mark,1.648,1.845,1.21)
    crest(mark.at(0,2.365,1.264),'#395949',0)
    ivy(mark,r,-1.592,2.287,1.216,1.278)
  }else if(n.id==='east'){
    const spin=windmill(mark,r,parent)
    animate.push(t=>{spin.rotation.z=.259+t*.283})
    bracketLight(mark,-.416,1.254,.992)
    for(const side of [-1,1])ivy(mark,r,.624*side,1.741,.845,.942)
  }else{
    foundry(mark,r)
    bracketLight(mark,1.322,1.572,1.639)
    crest(mark.at(.848,2.042,1.571),'#783925',1)
    ashlar(mark,r,-1.552,1.706,1.199,1.773,.443,granite,.156)
  }
  const shade=[[mx,mz,3.018,2.481]]
  // The outlying homes have fixed trades and individual foundations.
  // A separate seed stream keeps the street stable as details evolve.
  for(const [role,x0,z0,turn] of profile.homes){
    const homeRand=rng(n.seed+'-house-'+role)
    const x=x0+(homeRand()-.5)*.154,z=z0+(homeRand()-.5)*.183
    const frame=b.at(x,0,z,turn+(homeRand()-.5)*.202)
    cottage(frame,homeRand,role)
    shade.push([x,z,1.932,1.986])
    if(homeRand()>.5)garden(frame,homeRand,-.736,1.039)
  }
  for(let index=0;index<2;index++) {
    const side=index===0?-1:1
    const [x,z,yaw]=profile.yard[index],yard=b.at(x,0,z,yaw)
    shade.push([x,z,1.563,1.389])
    if(n.id==='west'){
      timberStack(yard.at(0,0,0,PI/2),r,side===1?3:2)
      const brace=yard.at(0,0,.729)
      for(const a of [-1,1])brace.box(woods[1],a*.795,.316,0,.079,.674,.081)
      brace.box(woods[3],0,.439,0,1.703,.081,.081)
      if(side===-1){
        garden(yard,r,1.011,.015)
        for(let j=0;j<3;j++){
          const h=.186+j*.059
          const post=yard.at(-.965,0,.591-j*.315)
          post.pole(woods[0],0,h*.5,0,.142,h)
          post.pole('#c39864',0,h,0,.123,.019)
        }
      }else{
        for(const k of [-1,1]){
          yard.box(woods[1],k*.967,.742,-.446,.094,1.497,.093)
          yard.box(woods[1],k*.967,.742,.376,.094,1.497,.093)
          yard.beam(woods[0],[k*.967,1.038,.376],[k*.547,1.45,.376],.067)
        }
        roof(yard,r,1.948,.946,1.456,.414,reed,.207)
      }
    }else if(n.id==='east'){
      if(side===1)grain(yard,r)
      else{
        awning(yard.at(0,0,-.296),r,1.628,1.573,['#ac5b32'],true)
        yard.box(woods[0],0,.298,.019,1.573,.593,.581)
        yard.box(woods[3],0,.591,.011,1.721,.076,.728)
        for(const a of [-1,1])yard.box(woods[1],a*.736,.734,-.279,.063,1.506,.067)
        for(let j=0;j<22;j++){
          const fruit=select(['#a12e22','#d9922f','#8a9b35','#ae4430','#d66237'],r)
          const p=(j%7-3)*.196+.04*r(),v=.217-.178*Math.floor(j/7)
          yard.rock(fruit,p,.728,v,.107,.112,.117)
          yard.dot(select(ferns,r),p+.031,.827,v,.038,.033,.043)
        }
      }
      garden(yard,r,side*1.046,.154)
    }else{
      for(let i=0;i<14;i++)yard.rock(select(['#645754','#584c48','#716760','#864d3a'],r),(r()-.5)*1.256,.108+r()*.173,(r()-.5)*.846,.173+r()*.209,.194+r()*.113,.258)
      for(let i=0;i<6;i++)yard.box('#95633a',-.419+i%3*.301,.503+.122*Math.floor(i/3),.206,.27,.114,.19)
      if(side===-1){
        for(const k of [-1,1]){
          yard.box(woods[1],k*.797,.721,-.291,.122,1.471,.126)
          yard.beam(iron,[k*.791,1.057,-.289],[k*.528,1.472,-.289],.052)
        }
        yard.box(woods[2],0,1.472,-.291,1.874,.132,.137)
        bracketLight(yard,0,1.353,-.221)
      }else{
        for(const a of [-1,1])yard.box(woods[1],a*.811,.261,.438,.158,.551,.173)
        yard.box(woods[1],0,.178,.427,1.651,.171,.163)
      }
    }
  }
  // Thin paved crossings in the earth of the market yard.
  for(let i=0;i<130;i++){
    const x=(r()-.5)*4.163, u=(r()-.5)*4.129+1.42, w=.071+r()*.128,d=.062+r()*.062
    b.face(select(['#af9779','#9e8566','#baa485','#c3ac8f'],r),[x,.019,u],[x+w,.019,u],[x+w-.01,.019,u-d],[x+.01,.019,u-d*.94])
  }
  signpost(b.at(-1.071,0,3.818,-.255),r,n.id)
  shadeYard(parent,shade)
  const built=b.build(parent)
  built.name=n.landmark
  parent.position.set(xz[0],map.height(...xz)-.007,xz[1])
  parent.rotation.y=angle
  for(const side of [-1,1]){
    const walk=new Draft()
    person(walk,select(['#483a35','#34575c','#8b442d','#927139'],r),r)
    const pedestrian=walk.build(parent,true), ph=r()*TAU
    animate.push(t=>{
      const w=side*t*.438+ph
      pedestrian.position.set(side*1.448+.338*cos(w),Math.abs(sin(t*4.593+ph))*.031,1.014+sin(w)*1.676)
      pedestrian.rotation.y=atan2(-side*.338*sin(w),side*1.676*cos(w))
    })
  }
  parent.name=n.name
  parent.userData={kind:'neighbor',id:n.id,key:'neighbor:'+n.id,landmark:n.landmark}
  parent.updateWorldMatrix(true,true)
  parent.traverse(o=>{if(o.geometry)o.geometry.computeBoundingSphere()})
}

// Each axle is a single mesh. Rotation follows distance along the road, so
// speeding up, pausing or loading mid-journey never desynchronises the wheels.
function axle(){
  const b=new Draft()
  b.pole(iron,0,0,0,.032,.977,.032,0,0,PI/2)
  for(const s of [-1,1]){
    const p=b.at(s*.438,0,0)
    p.pole(woods[1],0,0,0,.072,.126,.072,0,0,PI/2)
    for(let i=0;i<12;i++){
      const a=TAU*i/12,k=a+TAU/12
      p.beam(iron,[0,.252*cos(a),.252*sin(a)],[0,.252*cos(k),.252*sin(k)],.041)
      if(i%2===0)p.beam(woods[3],[0,0,0],[0,.243*cos(a),.243*sin(a)],.023)
    }
  }
  return b
}
function wagon(trip,seed) {
  const r=rng(seed+'-'+trip.id), root=new T.Group(), b=new Draft()
  const envoy=trip.kind==='envoy'
  const tint=/blue/i.test(trip.name)?'#345571':/juniper|green/i.test(trip.name)?'#40563f':envoy?'#734863':'#833e30'
  const coat=select(['#67402d','#714530','#817365','#483a30','#9c694a'],r)
  const horse=new Draft()
  horse.rock(coat,0,.723,0,.242,.244,.473)
  horse.rock(coat,0,.75,-.281,.231,.243,.279)
  horse.rock(coat,0,.752,.236,.228,.233,.241)
  horse.beam(coat,[0,.723,.211],[0,1.143,.49],.232)
  horse.beam('#382c24',[0,.963,.159],[0,1.26,.431],.095)
  horse.rock(coat,0,1.17,.478,.142,.154,.207)
  horse.rock(coat,0,1.106,.615,.126,.113,.138)
  horse.rock('#392b24',0,1.053,.709,.112,.081,.079)
  horse.beam('#352b23',[0,.801,-.464],[.017,.329,-.614],.088)
  horse.box(iron,0,1.103,.617,.251,.028,.041)
  for(const s of [-1,1]){
    horse.dot(coat,s*.073,1.312,.453,.046,.101,.036)
    horse.dot(iron,s*.127,1.205,.551,.024)
    horse.beam(woods[0],[s*.213,.713,.19],[s*.117,1.103,.617],.019)
    if(!envoy)b.beam(woods[1],[s*.248,.462,.237],[s*.239,.719,1.369],.043)
  }
  const driver=b.at(0,envoy?.834:.532,envoy?0:.306)
  person(driver,tint,r,false)
  for(const side of [-1,1])driver.beam('#43352a',[side*.077,.471,.019],[side*.189,.079,.211],.089)
  if(envoy) {
    driver.box(gold,0,.556,-.126,.314,.371,.039)
    driver.pole('#633e29',.186,.762,.041,.021,1.258,.021)
    driver.box(tint,.354,1.217,.041,.34,.206,.027)
  }else{
    b.box(woods[1],0,.361,-.118,.813,.133,1.206)
    for(const s of [-1,1]){
      b.box(tint,s*.397,.54,-.139,.061,.297,1.102)
      for(let i=0;i<4;i++)b.box(woods[1],s*.423,.526,-.626+.324*i,.031,.331,.035)
      b.box(woods[3],s*.409,.704,-.137,.061,.045,1.116)
      b.box(woods[2],0,.521,s*.523-.149,.754,.218,.047)
    }
    if(trip.kind==='migrants'){
      for(let i=0;i<9;i++){
        const a=i*PI/9,k=a+PI/9
        const pt=(u,z)=>[.417*cos(u),.66+.447*sin(u),z]
        b.face(i%2?'#c7b59c':'#dfcaaa',pt(a,-.751),pt(k,-.751),pt(k,.181),pt(a,.181))
        b.face('#ac9878',pt(a,.181),pt(k,.181),pt(k,-.751),pt(a,-.751))
        for(const z of [-.761,.186])b.beam(woods[2],pt(a,z),pt(k,z),.026)
      }
    }else if(trip.good==='wood'){
      for(let i=-1;i<=1;i++) {
        b.pole(woods[1],i*.211,.723,-.312,.111,.967,.111,0,PI/2)
        b.pole('#bea270',i*.211,.723,-.799,.092,.018,.092,0,PI/2)
      }
      for(let i of [-1,1])b.pole(woods[3],i*.109,.897,-.319,.109,.918,.109,0,PI/2)
    }else if(trip.good==='ore'){
      for(let i=0;i<13;i++)b.rock(select(['#685643','#766257','#533f38'],r),(r()-.5)*.542,.683+r()*.146,-.337+(r()-.5)*.564,.146,.131,.132)
    }else{
      for(const x of [-.174,.174])for(const z of [-.473,-.101]){
        b.rock('#c6a77a',x,.69,z,.175,.232,.182)
        b.dot('#96764f',x,.918,z,.067,.076,.066)
      }
    }
  }
  b.build(root,true)
  const team=horse.build(root,true)
  team.position.z=envoy?0:1.158
  const wheels=[]
  if(!envoy)for(const z of [-.499,.209]){
    const spin=axle().build(root,true)
    spin.position.set(0,.265,z); wheels.push(spin)
  }
  const legs=[]
  for(const s of [-1,1]){
    const pair=new Draft()
    for(const end of [-1,1]){
      const x=s*end*.146,z=end*.265
      pair.beam(coat,[x,0,z],[x,-.278,z-.052],.098)
      pair.beam(coat,[x,-.278,z-.052],[x,-.557,z+.017],.067)
      pair.box('#28251f',x,-.568,z+.019,.09,.071,.121)
    }
    const limb=pair.build(team,true)
    limb.position.set(0,.616,0)
    legs.push(limb)
  }
  root.userData={kind:'traveler',id:trip.id,key:'traveler:'+trip.id,dynamic:true,trip}
  root.name=trip.name
  const zTurn=(distance,slope,level)=>{
    if(!envoy){
      const pitch=atan2(level(1.434)-level(.89),.544)
      const step=level(1.158)-root.position.y+.012
      team.position.y=cos(slope)*step-sin(slope)*1.158
      team.position.z=sin(slope)*step+cos(slope)*1.158
      team.rotation.x=slope-pitch
    }
    const phase=distance*5.323
    for(const spin of wheels)spin.rotation.x=distance/.264
    for(let i=0;i<legs.length;i++){
      legs[i].rotation.x=sin(phase+i*PI)*.192
      legs[i].position.y=.621+.029*Math.abs(sin(phase+i*PI))
    }
  }
  root.userData.travel=zTurn
  return root
}

function release(root){
  root.removeFromParent()
  root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
}
export class Region {
  constructor(scene,map,town) {
    this.scene=scene
    this.map=map
    this.entries=new Map()
    this.travelers=new Map()
    this.updates=[]
    this.paths={}
    for(const n of town.region?.neighbors||[]){
      if(!map.outposts?.[n.id]||!map.routes?.[n.id]?.length)continue
      const group=new T.Group()
      settlement(n,map,group,this.updates)
      scene.add(group)
      this.entries.set(group.userData.key,group)
      this.paths[n.id]=new T.CatmullRomCurve3(map.routes[n.id].map(([x,z])=>vec(x,0,z)))
    }
    this.update(0,0,town)
  }
  update(t,dt,town) {
    for(const fn of this.updates)fn(t)
    const active=town.region?.travelers||[]
    for(const [id,model] of this.travelers){
      if(!active.some(v=>v.id===id)){release(model);this.travelers.delete(id)}
    }
    for(const trip of active){
      const inbound=trip.to==='town'
      const path=this.paths[inbound?trip.from:trip.to]
      if(!path)continue
      let model=this.travelers.get(trip.id)
      if(!model){
        model=wagon(trip,town.seed)
        this.scene.add(model)
        this.travelers.set(trip.id,model)
      }
      const progress=clamp((town.time-trip.started)/Math.max(.00001,trip.arrives-trip.started))
      const pos=inbound?1-progress:progress, dir=inbound?-1:1
      const a=path.getPointAt(clamp(pos-dir*.016)),b=path.getPointAt(clamp(pos+dir*.016)),p=path.getPointAt(pos)
      const dx=b.x-a.x,dz=b.z-a.z, dist=hypot(dx,dz)||1
      const slide=.155+.053*sin(progress*28+trip.id)
      const x=p.x+slide*dz/dist,z=p.z-slide*dx/dist
      const y=this.map.walkY||this.map.height
      const level=k=>y(x+k*dx/dist,z+k*dz/dist)
      const fore=trip.kind==='envoy'?.271:.209,rear=trip.kind==='envoy'?-.271:-.499
      const h0=level(rear),h1=level(fore), grade=atan2(h1-h0,fore-rear)
      model.position.set(x,(fore*h0-rear*h1)/(fore-rear)+.012,z)
      model.rotation.set(-grade,atan2(dx,dz),.017*sin(progress*67),'YXZ')
      model.userData.travel(progress*path.getLength(),grade,level)
    }
  }
  dispose(){
    for(const model of this.entries.values())release(model)
    for(const model of this.travelers.values())release(model)
    this.entries.clear();this.travelers.clear();this.updates.length=0
  }
}
