// The Tide Vault at Highkeep. A setting belongs to its island, while the
// actual artefact arrives only after the crew finishes the return journey.
import * as T from 'three'
import {Interior} from './inside.js'
import {seaPlan,islands} from './soundings.js'
import {Mason,PI,TAU,brass,gold,bronze,ink,hoop,tip,disk,shaft,facet,tint,sphere,ring,sin,cos} from './insideKit.js'

export const treasures={
  palace:['Regent’s signet','Crown',0xc83955],
  bell:['Bronze bell tongue','Music',0xffad4f],
  bloom:['Sprig of living silver','Flower2',0x65dfc0],
  gaze:['Smoked lens','Eye',0x937ae7],
  whale:['Chart of the leviathan','Map',0x7dbbe8],
  choir:['Lapis tuning key','WandSparkles',0x4a9efa],
}
export const delivered=(town,id)=>town.soundings.sites[id]?.treasure?.deliveredAt!=null

export class TideVault extends Interior{
  place(){return {id:'vault',name:'The Tide Vault',type:'vault',level:1}}
  evolution(town){
    const sites=seaPlan(town.seed).sites
    return {sites,key:sites.map(s=>Number(delivered(town,s.id))+Number(town.soundings.sites[s.id].stage===4)).join('')}
  }
  layout(m,era){
    this.exhibits=new Map()
    chamber(m,era)
  }
  update(time,dt,town){
    const changed=super.update(time,dt,town)
    this.day.value=0
    this.key.color.set(0xffe6c0);this.key.intensity=1.73
    this.hemi.color.set(0xb7dafe);this.hemi.intensity=1.3
    this.flame.position.set(0,2.6,-1.4);this.flame.color.set(0x84ddff);this.flame.intensity=3.4
    this.luminous.color.set(0xfff9ee).multiplyScalar(1.25)
    return changed
  }
}

const marine=0x143751,jet=0x0b222c,red=0x9b2445,ivory=0xffe4ad,silver=0xc8e1e4,aqua=0x81f2ed
const stone=[0x193849,0x194051,0x244456,0x39535e,0x385265]
const marble=[0xb9a582,0xb4aaa0,0xcbba9f,0xcebea4]
const sides=[-1,1]
function stage(m,width,depth,y,z,top){
  const {b}=m
  for(const [c,h,d,e] of [[jet,.22,-.32,.13],[brass,.065,-.22,.14],[marine,.19,-.135,.05],[gold,.027,-.071,.12]])b.box(c,0,y+d,z,width+e,h,depth+e)
  const n=Math.round(width/.439),w=width/n,k=Math.round(depth/.442),len=depth/k
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const rim=i===0||i===n-1||j===0||j===k-1
    const x=w*(i+.5-n/2),Z=z+len*(j+.5-k/2)
    b.box(rim?m.pick(stone):m.pick((i+j)%2?stone:marble),x,y-.03,Z,w-.009,.06,len-.009)
    if(rim)b.box(brass,x,y+.006,Z,.137,.014,.137,PI*.25)
  }
  for(const s of sides)b.box(brass,s*(width*.5-w),y+.007,z,.024,.015,depth-len*2)
  for(const s of sides)b.box(brass,0,y+.007,z+s*(depth*.5-len),width-2*w,.015,.024)
  for(let j=0;j<36;j++)b.dot(j%4?brass:top?ivory:aqua,(j/35-.5)*(width-.16),y-.155,z+depth*.5+.034,.048,.049,.032)
}

function sanctuary(m){
  const {b,g}=m
  stage(m,10.2,6.38,0,0,false)
  stage(m,10.06,3.09,.41,-1.61,true)
  stage(m,9.99,2.69,.84,-1.84,true)
  // Dark blue silk, brass embroidery and salt-white inlaid rays
  b.box(jet,0,2.673,-3.024,9.933,4.135,.24)
  b.box(brass,0,4.71,-3.024,10.125,.11,.402)
  b.box(marine,0,4.597,-2.991,10.204,.19,.443)
  for(let j=-15;j<=15;j++){
    const x=j*.311
    b.box(m.tone(marine),x,2.73,-2.866,.307,3.52,.09)
    b.dot(gold,x,4.6,-2.76,.057,.066,.047)
    for(let i=0;i<5;i++)g.dot(m.pick([ivory,aqua,silver]),x+.18*m.r(),1.285+m.r()*3.15,-2.794,.012,.023,.012)
  }
  for(let j=0;j<3;j++){
    const x=(j-1)*3.16
    for(let i=0;i<22;i++){
      const a=(i+.5)*PI/22
      b.box(m.pick(marble),x+1.43*cos(a),2.824+1.43*sin(a),-2.588,.21,.303,.443,0,0,a-PI*.5)
      g.dot(i%2?gold:ivory,x+1.23*cos(a),2.824+1.23*sin(a),-2.55,.038,.038,.038)
    }
    for(let i=-5;i<=5;i++){
      const a=i*.133
      shaft(b,brass,[x+sin(a)*.69,2.94+cos(a)*.51,-2.75],[x+sin(a)*1.245,2.94+cos(a)*1.112,-2.75],.023)
    }
    const y=3.31
    for(const r of [.49,.65])hoop(b,gold,x,y,-2.739,r,.021)
    for(let i=0;i<8;i++){
      const a=i*PI*.25
      b.dot(i%2?brass:gold,x+cos(a)*.273,y+sin(a)*.273,-2.705,.145,.145,.066)
    }
    facet(g,j===1?aqua:gold,x,y,-2.701,.215,.215,.103)
  }
  for(const x of [-4.76,-1.58,1.58,4.76]){
    for(const [y,r,h,c] of [[1,.351,.3,marine],[1.18,.329,.096,brass],[1.988,.205,1.596,marble[0]],[2.83,.263,.15,bronze],[2.976,.32,.12,gold],[3.733,.134,1.39,marine],[4.42,.245,.19,brass]]){
      disk(b,c,x,y,-2.457,r,h)
    }
    for(let j=0;j<12;j++)disk(b,marble[1],x+.184*cos(TAU*j/12),1.98,-2.457+.184*sin(TAU*j/12),.038,1.41)
    for(const y of [1.39,2.64])disk(b,gold,x,y,-2.457,.238,.085)
    for(const y of [3.25,4.09])disk(b,brass,x,y,-2.457,.168,.036)
    m.lamp(x,4.507,-2.457,.69,true)
  }
  for(const s of sides){
    for(let j=0;j<10;j++){
      const x=s*(4.772-.08*cos(j*.7)),z=-2.12+j*.189
      const h=2.627+1.04*cos(j*.229)
      b.cyl(m.pick([0x832945,0xac3a55,0x601836]),x,4.34-h*.5,z,.143,h,.142)
      b.cyl(brass,x,4.33-h,z,.149,.085,.144)
      b.dot(gold,x,4.182-h,z,.078,.138,.078)
    }
    shaft(b,brass,[4.762*s,4.404,-2.442],[4.762*s,4.404,-.15],.064)
    for(let j=0;j<4;j++)b.box(m.pick(marble),4.63*s,j*.212+.097,.757-j*.324,.748,.21,.312)
    for(let j=0;j<3;j++)m.lamp(s*4.633,0,2.65-j*.65,.8)
  }
  // An inlaid tide scale runs from the doors to the upper shelves.
  b.box(0x154354,0,.021,1.728,7.694,.038,2.192)
  for(const z of [.681,.762,2.681,2.751])b.box(brass,0,.044,z,7.512,.013,.023)
  for(let i=-13;i<=13;i++)b.box(gold,i*.263,.057,2.677,.025,.027,i%3===0?.133:.077)
}

function specimen(m,id){
  const {b,g}=m
  const color=treasures[id][2]
  if(id==='palace'){
    for(const z of [-.075,0,.075])hoop(b,z?brass:gold,0,.432,z,.373,.069,36)
    b.box(brass,0,.777,.062,.473,.182,.39)
    facet(b,red,0,.886,.087,.282,.14,.218)
    for(const s of sides)b.rock(gold,.185*s,.855,.204,.036,.102,.04)
    g.dot(color,0,.932,.167,.118,.067,.113)
    for(let i=0;i<8;i++)b.dot(ivory,.37*cos(i*PI/4),.432+.37*sin(i*PI/4),.131,.052,.052,.052)
  }else if(id==='bell'){
    for(const [h,r,w,c] of [[.182,.195,.136,bronze],[.257,.212,.052,gold],[.387,.108,.22,bronze],[.663,.063,.421,brass],[.863,.102,.093,gold]])disk(b,c,0,h,0,r,w)
    sphere(b,brass,0,.18,0,.201,.194,.201)
    hoop(b,bronze,0,1.012,0,.118,.035)
    for(let i=0;i<12;i++)b.dot(gold,.12*cos(i*PI/6),.372,.12*sin(i*PI/6),.034,.06,.034)
  }else if(id==='bloom'){
    const vine=t=>[.13*sin(t*6.7),t*1.16,.065*sin(t*11)]
    for(let i=0;i<16;i++)shaft(b,silver,vine(i/16),vine((i+1)/16),.029)
    for(let j=2;j<15;j++){
      const [x,y,z]=vine(j/16),s=j%2?1:-1
      b.rock(m.pick([silver,0x77b4b8,0xb8ecec]),x+s*.132,y+.086,z,.084,.219,.048,0,-.215,-s*1.02)
      if(j%3===0){
        for(let i=0;i<5;i++)b.rock(ivory,x+s*.284+.082*sin(i*TAU/5),y+.124+.082*cos(i*TAU/5),z+.067,.061,.071,.035)
        g.dot(color,x+s*.284,y+.124,z+.106,.063,.063,.04)
      }
    }
  }else if(id==='whale'){
    for(let i=0;i<26;i++){
      const t=i/25,r=.25*(1-t)**.68+.016,x=.59*t*t-.209
      disk(b,[0,1,5].includes(i)?brass:i%5===0?0xe0c293:ivory,x,.035+t,0,r,.057)
      if(i>1&&i<22){
        const a=.45*sin(t*15),X=x+sin(a)*r,Z=cos(a)*r
        b.dot(ink,X,t+.034,Z,.019,.034,.019)
        if(i%5===0)b.dot(bronze,X,t+.042,Z,.043,.043,.029)
      }
    }
  }else if(id==='gaze'){
    sphere(b,0x19344f,0,.565,0,.386,.386,.102)
    for(const r of [.278,.397,.464])hoop(b,r===.397?gold:brass,0,.565,.065,r,.031)
    ring(g,color,0,.565,.106,.119)
    for(let i=0;i<16;i++)b.box(gold,.451*cos(i*PI/8),.565+.451*sin(i*PI/8),.102,.055,.112,.033,0,0,i*PI/8+PI/2)
    g.dot(aqua,.108,.694,.114,.054,.058,.026)
  }else{
    disk(b,gold,0,.236,0,.048,.467)
    for(let j=0;j<3;j++)b.box(brass,.067,.042+j*.092,0,.197,.034,.072)
    const c=0x174986
    b.box(gold,0,.481,0,.476,.078,.107)
    for(const s of sides){
      b.box(c,.2*s,.78,0,.113,.568,.113)
      for(const y of [.526,.92])b.box(brass,.2*s,y,0,.136,.063,.136)
      facet(g,color,.2*s,1.065,0,.112,.132,.112)
    }
    hoop(b,brass,0,.737,0,.125,.025,16)
  }
}
function casework(m,site,x,y,z,awake){
  const {world:w}=m,{id}=site,[name,,color]=treasures[id]
  const full=delivered(w.town,id)
  const o=new T.Group()
  o.name=full?name:site.name+' · Empty setting'
  o.position.set(x,y,z);o.userData={id,kind:'treasure',key:'treasure:'+id}
  w.root.add(o);w.exhibits.set(id,o)
  const part=new Mason(w,o,'stand-'+id),b=part.b
  for(const [H,r,len,c] of [[.048,.741,.097,ink],[.124,.695,.089,brass],[.304,.578,.332,marine],[.489,.638,.078,gold],[.55,.677,.093,bronze],[.597,.633,.053,brass],[.645,.573,.067,full?red:ink]])disk(b,c,0,H,0,r,len)
  for(let i=0;i<16;i++){
    const a=i*PI/8
    b.box(brass,sin(a)*.582,.308,cos(a)*.582,.035,.298,.035,a)
    if(i%2===0)b.dot(full?color:ink,sin(a+.196)*.567,.311,cos(a+.196)*.567,.071,.09,.07)
  }
  b.box(gold,0,.312,.602,.39,.183,.047)
  for(const h of [.278,.33])b.box(bronze,0,h,.631,.255,.014,.02)
  hoop(b,gold,0,.688,0,.53,.019,40,true)
  if(full){
    const spin=part.mobile(0,.782,0,()=>{},(o,t)=>{o.rotation.y=.43*sin(t*.692+x);o.position.y=.782+.046*cos(t*1.537+z+x)})
    const moving=new Mason(w,spin,'objet-'+id)
    specimen(moving,id);moving.finish()
    if(awake){
      for(let i=0;i<17;i++)part.g.dot(color,.474*sin(TAU*i/17),.699,.474*cos(TAU*i/17),.028,.035,.028)
    }
    m.light(x,y+1.132,z,color,1.93,.99,.479)
  }else{
    for(const s of sides)shaft(b,bronze,[-.243,.694,s*.243],[.243,.694,-s*.243],.022)
  }
  part.finish()
}
function chamber(m,era){
  sanctuary(m)
  const sites=[...era.sites].sort((a,b)=>['bell','bloom','choir','whale','palace','gaze'].indexOf(a.id)-['bell','bloom','choir','whale','palace','gaze'].indexOf(b.id))
  sites.forEach((site,i)=>{
    const front=i>=3,x=front?(i-3-(sites.length-4)/2)*2.971:(i-1)*3.17
    casework(m,site,x,front?.037:.85,front?1.652:-1.566,m.world.town.soundings.sites[site.id].stage===4)
  })
}
