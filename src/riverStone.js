// The two large lanterns on the upstream face also carry the garlands.
// Their apexes, the walkway and the abutments share the road graph's span.
import * as T from 'three'
import {Batch,rng,tint,TAU,PI} from './geometry.js'

const {sin,cos,abs,sqrt,max,min,atan}=Math
const iron=0x343432, green=0x235857, brass=0xc48b45, bright=0xf4cd7c
const stone=[0x9c8d79,0xaa9980,0xbdab8e,0xb19a79,0x9f917b,0x998a77,0x90826e]
const trim=[0xe4c596,0xc9b087,0xb49b7b,0xd7c3a1,0xcfb391]
const paving=[0x8c8277,0xa49882,0xb7a78f,0xb2a28e,0xa69177,0x938674,0x988e80]
const blue=0x3a655f
const cap=new T.CylinderGeometry(.135,1,1,6)
const taper=new T.CylinderGeometry(.74,1,1,6)
const torus=new T.TorusGeometry(1,.132,4,10)
const cross=[-1,1]
const top=x=>.62-.43*(x/3.56)**2
const yaw=x=>-atan(.86*x/(3.56**2))

// Extrude a run of masonry in the X-Y plane. Each block has a separate
// chisel bevel on its two dressed faces. Inner vaults stay in deep shade.
function block(b,colour,points,z,thickness,bevel=.009){
  const color=new T.Color(colour)
  const x=points.reduce((s,p)=>s+p[0],0)/points.length
  const y=points.reduce((s,p)=>s+p[1],0)/points.length
  const scale=1-min(.15,bevel/max(.001,abs(points[0][0]-x),abs(points[0][1]-y)))*1.5
  const outline=points.map(([u,v])=>[x+(u-x)*scale,y+(v-y)*scale])
  function poly(ps,value){
    const base=b.p.length/3
    const normal=new T.Vector3(...ps[0]).sub(new T.Vector3(...ps[1]))
      .cross(new T.Vector3(...ps[1]).sub(new T.Vector3(...ps[2]))).normalize()
    for(const p of ps){ b.p.push(...p);b.n.push(...normal.toArray());b.c.push(value*color.r,value*color.g,value*color.b) }
    for(let i=2;i<ps.length;i++)b.i.push(base,base+i-1,base+i)
  }
  const near=z+thickness/2,far=z-thickness/2
  const lo=points.map(p=>[...p,far+bevel]),hi=points.map(p=>[...p,near-bevel])
  const inside=outline.map(p=>[...p,far]),outside=outline.map(p=>[...p,near])
  poly(outside,1);poly([...inside].reverse(),1)
  for(let i=0;i<points.length;i++){
    const j=(i+1)%points.length
    poly([hi[i],lo[i],lo[j],hi[j]],.74)
    if(bevel>0){
      poly([outside[i],hi[i],hi[j],outside[j]],.84)
      poly([inside[j],lo[j],lo[i],inside[i]],.84)
    }
  }
}

export function oldBridge(b,map,lamps) {
  const {bx,bridgeZ:bz}=map,glazing=new Batch(),r=rng(map.seed+':silver-arch')
  const pick=list=>list[Math.floor(r()*list.length)]
  const stoneColor=()=>tint(pick(stone),.83+r()*.32)
  const capColor=()=>tint(pick(trim),.91+r()*.20)
  const oval=(a,w,h)=>[bx+w*sin(a),-1.06+h*cos(a)]
  const archY=(x,w,h)=>-1.06+h*sqrt(max(0,1-(x/w)**2))
  const low=x=>archY(x,2.05,1.362)
  const high=x=>archY(x,2.292,1.552)
  const middle=x=>top(x)-.096
  const strip=(a,c,f,g)=>[[bx+a,f(a)],[bx+c,f(c)],[bx+c,g(c)],[bx+a,g(a)]]
  for(let j=0;j<68;j++){
    const a=(j-34)*.105,c=a+.105
    block(b,0x625645,strip(a,c,low,middle),bz,2.012,0)
  }
  // Ring of limestone voussoirs. The tails are buried in the abutments.
  for(let j=0;j<31;j++){
    const a=(j/31-.5)*PI+.0018,c=((j+1)/31-.5)*PI-.0018
    const keystone=j===15
    const points=[oval(a,2.02,1.342),oval(c,2.02,1.342),oval(c,2.29,1.552),oval(a,2.29,1.552)]
    block(b,tint(pick(stone),.68),points,bz,2.055,.008)
    for(const side of cross){
      const d=keystone?.215:.14
      block(b,keystone?0xf4d49d:capColor(),points,bz+side*1.023,d,.012)
      const line=[oval(a,2.29,1.552),oval(c,2.29,1.552),oval(c,2.338,1.590),oval(a,2.338,1.590)]
      block(b,0x987f60,line,bz+side*1.05,.071,.004)
    }
  }
  // Ashlar courses are cut around the curved springers and road camber.
  for(const side of cross)for(const face of cross){
    const direction=face<0?-1:1
    for(let i=0;i<9;i++){
      const ceiling=-.953+i*.17,base=ceiling-.166
      const left=2.296*sqrt(max(0,1-((ceiling+1.06)/1.56)**2))
      const right=min(3.51,3.56*sqrt(max(0,(.622-ceiling-.1)/.43)))
      if(right<=left+.05)continue
      for(let a=left;a<right-.04;){
        const c=min(right,a+(a===left&&i%2?.204:.375)+r()*.115)
        const x0=side*a,x1=side*c
        const points=strip(min(x0,x1)+.005,max(x0,x1)-.005,x=>max(base,min(ceiling-.021,high(x))),()=>ceiling)
        block(b,stoneColor(),points,bz+direction*1.024,.104,.008)
        a=c
      }
    }
    const x=bx+2.72*side,z=bz+face*1.023
    // Pointed icebreakers. Dark lower courses show past high water.
    for(let i=0;i<9;i++){
      const h=-1.26+i*.18,rad=.365-.009*i
      const color=i===8?capColor():tint(stoneColor(),i<5?.41:.87)
      b.box(color,x,h,z,.612,.172,.59)
      b.box(color,x,h,z+face*.284,rad*1.15,.173,rad*1.15,PI*.25)
      if(i<6) b.box(tint(0x69674c,.63),x,h+.069,z+face*.28,rad*1.168,.024,rad*1.168,PI*.25)
    }
    b.shape(cap,0xaf9672,x,.225,z+face*.199,.403,.404,.469,PI/6)
    b.box(0xd6bb91,x,.077,z,.66,.104,.71)
  }
  // Slate setts with two thin buff bands winding up onto the crest.
  const n=25
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*.286,y=top(x),angle=yaw(x)
    b.box(0x675542,bx+x,y-.096,bz,.304,.135,2.106,0,0,angle)
    for(const s of cross){
      b.box(capColor(),bx+x,y-.073,bz+1.058*s,.282,.126,.138,0,0,angle)
      b.box(0x7d6245,bx+x,y-.14,bz+1.043*s,.291,.028,.119,0,0,angle)
      b.box(0x664f37,bx+x,y-.012,bz+s*.669,.286,.042,.061,0,0,angle)
      b.box(i%3===1?0xf2d692:0xb99760,bx+x,y+.001,bz+s*.669,.27,.022,.032,0,0,angle)
      b.box(pick(paving),bx+x,y-.017,bz+s*.799,.28,.05,.185,0,0,angle)
      b.box(stoneColor(),bx+x,y+.054,bz+.994*s,.282,.13,.212,0,0,angle)
      b.box(capColor(),bx+x,y+.135,bz+.994*s,.284,.036,.228,0,0,angle)
    }
    const size=1.276/5
    for(let j=0;j<5+(i%2);j++){
      const a=max(-.636,-.636+(j-.5*(i%2))*size),c=min(.636,-.636+(j+1-.5*(i%2))*size)
      const t=abs(x)<1.23&&j===2?0xb99d71:pick(paving)
      b.box(tint(t,.92+.17*r()),bx+x,y-.017+r()*.007,bz+(a+c)*.5,.278,.038,c-a-.009,0,0,angle)
    }
  }
  function lamp(x,y,z,tall){
    const middle=tall?2.012:1.666
    b.cyl(iron,x,y+.06,z,.134,.116,.134)
    b.cyl(brass,x,y+.125,z,.128,.032,.128)
    const length=middle-y-.34
    b.cyl(iron,x,y+.14+length*.5,z,.054,length,.054)
    for(const h of [y+.154,middle-.288,middle-.243])b.cyl(brass,x,h,z,.085,.034,.085)
    b.shape(taper,iron,x,middle-.217,z,.156,.125,.156,PI/6,0,PI)
    b.cyl(brass,x,middle-.164,z,.183,.04,.183)
    glazing.cyl(0xffca69,x,middle,z,.135,.332,.135,PI/6)
    for(let j=0;j<6;j++){
      const a=j*TAU/6+PI/6
      b.cyl(iron,x+.14*cos(a),middle,z+.14*sin(a),.014,.362,.014)
    }
    b.cyl(iron,x,middle+.154,z,.151,.032,.151)
    b.cyl(brass,x,middle+.192,z,.196,.045,.196)
    b.shape(cap,green,x,middle+.338,z,.242,.285,.242,PI/6)
    b.cyl(brass,x,middle+.48,z,.047,.056,.047)
    b.dot(bright,x,middle+.554,z,.037,.091,.037)
    lamps.push([x,middle,z])
  }
  // Wrought-iron diamonds echo the eight-petalled enamel crest.
  for(const s of cross){
    const z=bz+s*.993
    for(let bay=-3;bay<=3;bay++){
      const x=bay*.99,base=top(x),end=abs(bay)===3
      const width=end?.37:bay===0?.286:.214
      const tall=end?.63:.58
      for(let j=0;j<3;j++){
        const h=tall/3
        b.box(stoneColor(),bx+x,base+h*(j+.5),z,width,h-.007,width)
      }
      b.box(0x8e7152,bx+x,base+tall-.042,z,width+.067,.09,width+.068)
      b.box(capColor(),bx+x,base+tall+.024,z,width+.119,.075,width+.108)
      b.box(iron,bx+x,base+tall+.068,z,width*.83,.026,width*.83)
      if(end)lamp(bx+x,base+tall+.068,z,s<0)
      else{
        b.cyl(brass,bx+x,base+tall+.089,z,.057,.053,.057)
        b.dot(0x37685a,bx+x,base+tall+.166,z,.085,.11,.085)
        b.dot(bright,bx+x,base+tall+.281,z,.028,.05,.028)
      }
      if(!bay){
        const y=base+.012,face=z+s*.187
        b.cyl(iron,bx,y,face,.262,.054,.262,0,PI/2)
        b.cyl(brass,bx,y,face+s*.031,.23,.033,.23,0,PI/2)
        b.cyl(blue,bx,y,face+s*.052,.197,.033,.197,0,PI/2)
        for(let j=0;j<8;j++){
          const a=PI*j*.25
          b.dot(bright,bx+cos(a)*.104,y+sin(a)*.104,face+s*.078,.083,.025,.023,0,0,a)
        }
        b.rock(0xeca75c,bx,y,face+s*.084,.056,.056,.033)
      }
      if(bay===3)continue
      const u=x+.494,v=top(u),angle=yaw(u)
      for(const [yy,rad,tone] of [[.222,.041,iron],[.546,.054,iron],[.597,.029,brass]]){
        b.box(tone,bx+u,v+yy,z,.983,rad,rad*1.49,0,0,angle)
      }
      for(const d of [-1,0,1]){
        const xx=u+d*.213,yy=top(xx)
        b.shape(torus,iron,bx+xx,yy+.383,z,.101,.139,.104,0,0,yaw(xx))
        if(!d)b.dot(brass,bx+xx,yy+.383,z,.051,.087,.032,0,0,angle)
      }
      for(const d of [1,-1])b.cyl(iron,bx+u+d*.107,top(u+d*.107)+.375,z,.014,.314,.014)
    }
  }
  // Wild trailing saxifrage grows just beneath the string course.
  for(const face of cross)for(const s of cross){
    for(let k=0;k<4;k++){
      const x=bx+s*(1.954+r()*.769),y=top(x-bx)+.147,z=bz+face*(1.13+r()*.057)
      const len=3+Math.floor(r()*9)
      for(let i=0;i<len;i++){
        const u=x+.053*sin(i*.67+k*4),v=y-i*.058
        b.dot(tint(pick([0x43602f,0x71913b,0x84943c]),.65+.52*r()),u,v,z,.06,.078,.026,.11,0,(i%2?1:-1)*.68)
        if(i===1||r()<.19)b.rock(k%2?0xf4c6a8:0xe98871,u+.013,v+.023,z+face*.035,.038,.034,.027)
      }
    }
  }
  const glass=glazing.mesh(new T.MeshLambertMaterial({vertexColors:true,emissive:0xff9c38,emissiveIntensity:1.05}),false)
  glass.name='Glass lanterns on the Silver Arch'
  return glass
}
