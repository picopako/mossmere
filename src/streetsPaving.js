// Individually cut stones, fitted to the village lanes. The top rings share
// neither the hue nor the normal of their worn edges. No texture repetition.
import * as T from 'three'
import {rng,TAU,clamp,smooth} from './geometry.js'

const {sin,cos,abs,hypot,max,min,floor}=Math
const street=[0xbea588,0xbfa987,0xc4ad91,0xaa9076,0xae9881,0xccb292,0xc6a888,0xa69278,0xaf9884]
const edge=[0x836e5a,0x97826c,0x9a866c,0x836a56]
const pale=[0xe3cca1,0xd2b690,0xd6b686,0xe4be92]
const slate=[0x576965,0x556666,0x6b736e,0x606a66]
const rust=[0xb86b4b,0xa86547,0xa35b40,0xb96d4b]
const choose=(r,list)=>list[floor(r()*list.length)]

// A piece includes its own beveled, weather-darkened rim. The terrain grid
// is sampled below each vertex, including the new pads cut by the masons.
class Setts{
  constructor(map,r){
    this.map=map;this.r=r
    this.pos=[];this.col=[];this.index=[]
    this.count=0
  }
  stone(points,colors,shallow=false,even=false){
    const {r,pos,col,index}=this,n=points.length,i=pos.length/3
    const tint=new T.Color(choose(r,colors)).multiplyScalar(.92+r()*.119)
    let centerX=0,centerZ=0
    for(const [x,z] of points){centerX+=x/n;centerZ+=z/n}
    let area=0
    for(let k=0;k<n;k++){
      const [x,z]=points[k],[u,v]=points[(k+1)%n]
      area+=x*v-u*z
    }
    if(abs(area)<.003)return
    if(area>0)points.reverse()
    const bevel=shallow?.009:even?.012:.015+r()*.009
    const lift=(shallow?.012:even?.028:.018)+r()*(even?.003:.012)
    const jitter=even?.002:.009
    const gap=even?.0025:.004+r()*.004
    for(const [x,z] of points){
      const px=x+jitter*(r()-.5),pz=z+jitter*(r()-.5)
      const a=px-centerX,b=pz-centerZ,f=1/max(.03,hypot(a,b))
      const y=this.map.height(px,pz)
      pos.push(px-a*f*gap,y-.011,pz-b*f*gap)
      pos.push(px-a*f*(gap+bevel),y+lift,pz-b*f*(gap+bevel))
      const v=.47+.24*r()
      col.push(tint.r*v,tint.g*v,tint.b*v,tint.r,tint.g,tint.b)
    }
    for(let k=0;k<n;k++){
      const a=i+2*k,b=i+2*((k+1)%n)
      index.push(a,b,b+1,b+1,a+1,a)
      if(k>0&&k<n-1)index.push(i+1,a+1,b+1)
    }
    this.count++
  }
  build(materials){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.col,3))
    g.setIndex(this.index);g.computeVertexNormals()
    const m=new T.MeshLambertMaterial({vertexColors:true})
    materials?.apply(m,'stone')
    const mesh=new T.Mesh(g,m)
    mesh.receiveShadow=true
    mesh.name='The masons’ way'
    mesh.userData.restY=Float32Array.from({length:this.pos.length/3},(_,i)=>this.pos[i*3+1])
    mesh.userData.stones=this.count
    return mesh
  }
}

function newCentre(map){
  // The fountain occupies the front half of the market lot.
  const [x,z,a]=map.slots.market
  return [x+.696*sin(a),z+.696*cos(a)]
}

function compass(tiles,x,z,phase){
  const point=(a,r)=>[x+sin(a)*r,z+cos(a)*r]
  function arc(n,a,b,palette,offset=0,mark=null){
    for(let k=0;k<n;k++){
      const s=(k+offset)*TAU/n,t=s+TAU/n
      tiles.stone([point(s,a),point(t,a),point(t,b),point(s,b)],mark?.(k)||palette,false,true)
    }
  }
  arc(37,1.08,1.222,slate)
  if(!phase)return
  arc(40,1.222,1.304,pale)
  const n=24
  // A terracotta wind rose surrounded by ashlar and a ribbon of river slate.
  for(let k=0;k<n;k++){
    const s=k*TAU/n,t=s+TAU/n,w=(s+t)*.5
    const a=point(s,1.304),b=point(t,1.304),c=point(s,1.695),d=point(t,1.695)
    const e=point(w,1.695)
    if(k%3===0){
      tiles.stone([a,b,e],rust,false,true)
      tiles.stone([a,c,e],pale,false,true)
      tiles.stone([b,d,e],pale,false,true)
    }else tiles.stone([a,b,d,c],street,false,true)
  }
  arc(48,1.695,1.793,slate,.1)
  arc(48,1.793,1.924,pale,0,k=>(k%6===0)?rust:null)
  if(phase===1)return
  arc(40,1.924,2.207,street,.5)
  arc(46,2.207,2.506,street)
  if(phase===2)return
  arc(53,2.506,2.818,street,.5)
  arc(61,2.818,3.017,edge)
}

function laneMap(line){
  const points=[{x:line[0][0],z:line[0][1],d:0}]
  let length=0
  for(const [x,z] of line.slice(1)){
    const p=points.at(-1),l=hypot(x-p.x,z-p.z)
    if(l<.021)continue
    length+=l;points.push({x,z,d:length})
  }
  for(let i=0;i<points.length;i++){
    const a=points[max(0,i-1)],b=points[min(i+1,points.length-1)],l=hypot(a.x-b.x,a.z-b.z)||1
    points[i].nx=(b.z-a.z)/l;points[i].nz=(a.x-b.x)/l
  }
  function at(d,offset){
    let lo=0,hi=points.length-1
    while(hi-lo>1){
      const a=(hi+lo)>>1
      if(points[a].d>d)hi=a
      else lo=a
    }
    const a=points[lo],b=points[hi],t=clamp((d-a.d)/(b.d-a.d))
    return [a.x+(b.x-a.x)*t+(a.nx+t*(b.nx-a.nx))*offset,a.z+(b.z-a.z)*t+(a.nz+t*(b.nz-a.nz))*offset]
  }
  return {at,length,points}
}
function crosses(lines,x,z){
  for(const line of lines){
    let a=line.points[0]
    for(let i=1;i<line.points.length;i++){
      const b=line.points[i],u=b.x-a.x,v=b.z-a.z
      if(abs(x-a.x)<line.radius+abs(u)&&abs(z-a.z)<line.radius+abs(v)){
        const p=clamp(((x-a.x)*u+(z-a.z)*v)/(u*u+v*v))
        if((x-a.x-p*u)**2+(z-a.z-p*v)**2<line.radius*line.radius)return true
      }
      a=b
    }
  }
  return false
}

export function pavingPhase(town){
  const lots=Math.max(0,town.buildings.length-15)
  const score=Math.floor(town.time)+lots*3
  return Number(score>=10)+Number(score>=29)+Number(score>=62)
}
export function makePaving(map,town,materials){
  const random=rng(map.seed+':masons')
  const [x0,z0]=newCentre(map)
  const tiles=new Setts(map,random)
  const phase=pavingPhase(town)
  compass(tiles,x0,z0,phase)
  const lines=[]
  const status=town.buildings.find(b=>b.id==='market')?.level||1
  for(let i=0;i<8;i++){
    const lane=laneMap(map.lines[i]),{at,length}=lane
    const width=[1.78,1.58,1.23,.89,.78,.92,.87,.82][i],number=[7,6,5,3,3,4,3,3][i]
    const built=i<3||phase>=2&&status>1+(i%3)
    const row=width/number
    for(let k=0;k<number;k++){
      const kerb=(k===0||k===number-1)&&i<3
      const edgeA=-width*.5+row*k,edgeB=edgeA+row
      // A road has its own survey, independent of how many stones the
      // masons can afford. Better paving fills gaps in the existing layout.
      const survey=rng(map.seed+':lane:'+i+':'+k)
      let start=survey()*.311,ordinal=0
      while(start<length-.14){
        const end=min(length,start+(kerb?.52:.37)+survey()*.213)
        const cost=survey()
        ordinal++
        const [x,z]=at((start+end)*.5,(edgeA+edgeB)*.5)
        const toSquare=hypot(x-x0,z-z0)
        const worn=1-smooth(7+status,15+status*1.65,toSquare)
        const cover=i<3?(kerb?.99:.28+worn*.73):built?.8:.17+worn*.405
        if(toSquare>3.105&&map.distance(x,z)>.41&&!map.onBridge(x,z)&&abs(x)<19.9&&
           !(z<-3.03&&abs(x+1.3)<1.57)&&z<=13.64&&!crosses(lines,x,z)&&cost<cover*(.19+phase*.27)){
          const a=at(start,edgeA),b=at(start,edgeB),c=at(end,edgeB),d=at(end,edgeA)
          // Tight turns have a compressed inside edge, especially when the
          // seed pushes a lane close to a river bend. Leave those corners bare.
          if(hypot(c[0]-b[0],c[1]-b[1])>.143&&hypot(a[0]-d[0],a[1]-d[1])>.143){
            const heights=[a,b,c,d].map(([u,v])=>map.height(u,v))
            if(max(...heights)-min(...heights)<.18){
              tiles.r=rng(map.seed+':sett:'+i+':'+k+':'+ordinal)
              tiles.stone([a,b,c,d],kerb?edge:street,i>2&&!built)
            }
          }
        }
        start=end
      }
    }
    lines.push({...lane,radius:width*.5+.142})
  }
  return tiles.build(materials)
}

export function settlePaving(mesh,damage){
  if(!damage)return
  const {restY}=mesh.userData
  const p=mesh.geometry.attributes.position
  let changed=false
  for(let i=0;i<p.count;i+=2){
    const dy=damage.offset(p.getX(i),p.getZ(i))
    if(abs(p.getY(i)-restY[i]-dy)<.00065)continue
    changed=true
    p.setY(i,restY[i]+dy)
    p.setY(i+1,restY[i+1]+dy)
  }
  if(changed)p.needsUpdate=true
}
