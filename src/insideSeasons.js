import {calendar} from './sim.js'
import {rng,tint,TAU} from './geometry.js'
import {sin,cos,facet,shaft,leaf,PI} from './insideKit.js'

const palette={
  Spring:[0x5b8948,0x9fc65a,0xffbdcf,0xfff5db],
  Summer:[0x327450,0x679738,0xd33f47,0xffc947],
  Autumn:[0x8e4622,0xd27528,0xffb438,0x9d3024],
  Winter:[0x17483a,0x2e6d5e,0xe43631,0xe7f6ff]
}
// A single indexed garland batch. Repaint the foliage just at the turn of a
// season, independently of trades and renovations. No geometry churn.
export function greenery(m){
  const {world:w}=m,{stage}=w.era
  if(!stage)return
  const r=rng(w.seed+'/wreaths'),parts=[]
  let last
  const sprigs=m.mobile(0,0,0,b=>{
    function sprig(x,y,z,type,scale){
      const start=b.p.length/3,kind=type?r()>.63?3:2:r()>.473?1:0
      if(type){
        for(let i=0;i<4;i++)facet(b,leaf,x+cos(i*PI/2)*.032*scale,y+sin(i*PI/2)*.032*scale,z+.043,.041*scale)
      }else{
        b.rock(leaf,x,y,z,.048*scale,.104*scale,.047*scale,r()*TAU,.699,(r()-.5)*2.838)
      }
      parts.push([start,b.p.length/3,kind,.788+r()*.477])
    }
    function drape(x,y,z,len,dip){
      const n=Math.ceil(len/.079)
      let a=[x,y,z]
      for(let j=0;j<=n;j++){
        const v=j/n,X=x+len*v,Y=y-sin(v*PI)*dip
        const next=[X,Y,z]
        if(j)shaft(b,0x4a502c,a,next,.012)
        a=next
        for(const q of [-1,1])sprig(X+.027*q,Y+.044*q,z+r()*.077,false,.838+r()*.618)
        if(r()>.64)sprig(X,Y,z+.076,true,.774+r()*.354)
      }
    }
    for(const q of [-1,1]){
      const x=2.642*q
      drape(x-.967,w.eaves-.301,-2.423,1.937,.318)
      if(stage>=2)for(let i=0;i<12;i++){
        const X=x+q*(.971+.039*cos(i*1.182)),Y=w.eaves-.294-i*.094
        sprig(X,Y,-2.389,false,1.143)
        if(i%3===0)sprig(X,Y,-2.363,true,.933)
      }
    }
    if(stage===3&&w.id==='inn')drape(-2.988,2.516,-1.399,1.726,.232)
  },o=>{
    const season=calendar(w.town).season
    if(last===season)return
    last=season
    const color=o.children[0].geometry.attributes.color
    for(const [start,end,k,s] of parts){
      const c=tint(palette[season][k],s)
      for(let j=start;j<end;j++)color.setXYZ(j,c.r,c.g,c.b)
    }
    color.needsUpdate=true
  })
  sprigs.name='seasonal garlands'
}
