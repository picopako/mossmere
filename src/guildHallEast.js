import {PI,TAU,tint,shaft,hoop,tip,disk,facet,brass,ink,bronze,gold,sin,cos,walnut,oak,tea,ebony,honey,flax,ivory,wine,teal,iron,sphere,jar,tapestry,flowers,barrel,basket,cup} from './insideKit.js'
import {sides,gear,desk,station,lantern,foundation,wheel,fanlight,dark,jade} from './guildHallKit.js'

const marble=0xe8d4b7,stone=0xa6856b,green=0x13484a,sea=0x277577
function chest(b,x,y,z,w,c=oak){
  const h=w*.661,d=w*.781
  b.box(c,x,y+h*.5,z,w,h,d)
  for(const a of sides){
    b.box(tea,x,y+h*.831,z+a*d*.508,w*.997,h*.024,d*.019)
    b.box(tea,x,y+h*.122,z+a*d*.508,w*.997,h*.024,d*.019)
    b.box(brass,x+w*.34*a,y+h*.5,z,w*.066,h*1.068,d*1.058)
    b.box(bronze,x,y+h*(a===1?.941:.051),z,w*1.056,h*.115,d*1.101)
  }
  b.box(gold,x,y+h*.693,z+d*.519,.159*w,h*.341,.056*w)
  b.dot(ebony,x,y+h*.693,z+d*.556,.026*w,.044*w,.019*w)
}
function cargo(m,x,z,f){
  const {b}=m
  m.at(x,0,z,f,()=>{
    chest(b,0,.026,0,1.107,tea)
    chest(b,0,.784,0,.897,honey)
    barrel(m,.854,.129,.809)
    jar(m,-.803,.003,.207,1.561)
  })
}
function sample(m,x,z,c,s){
  const {b,r}=m
  basket(m,x,.004,z,1.26*s)
  for(let i=0;i<67;i++){
    const a=i*2.396,k=.297*Math.sqrt(i/67)
    facet(b,m.tone(c),x+s*k*cos(a),(.543-k*.56+r()*.067)*s,z+k*s*sin(a),s*.052)
  }
}
function scale(m,x,z,stage){
  const {b}=m
  for(const [c,h,r,d] of [[ink,.085,.532,.17],[brass,.183,.497,.051],[bronze,.24,.394,.071],[green,.458,.326,.412],[brass,.711,.41,.095],[jade,.931,.259,.378],[gold,1.138,.259,.079],[bronze,1.681,.141,1.083],[brass,2.177,.263,.139],[green,2.304,.195,.189]]){
    disk(b,c,x,h,z,r,d)
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12
    disk(b,gold,x+.151*cos(a),1.685,z+.151*sin(a),.019,.779)
  }
  const h=2.427
  sphere(b,brass,x,h,z,.199)
  wheel(b,ink,x,h,z+.174,.205,.066)
  wheel(b,gold,x,h,z+.218,.117,.029)
  for(const q of sides){
    shaft(b,bronze,[x,h,z-.046],[x+q*.824,h+.744,z-.067],.061)
    shaft(b,gold,[x+q*.521,h+.486,z-.044],[x+q*.491,h+.12,z-.042],.027)
  }
  for(let j=0;j<18;j++){
    const a=j/18*1.712-.856,a1=a+1.712/18
    shaft(b,brass,[x+1.134*sin(a),h+1.134*cos(a),z],[x+1.134*sin(a1),h+1.134*cos(a1),z],.06)
    shaft(b,gold,[x+1.072*sin(a),h+1.072*cos(a),z],[x+(.943+.069*(j%3!==0))*sin(a),h+(.943+.069*(j%3!==0))*cos(a),z],.032)
  }
  const tilt=()=>.142*sin(m.world.motion*1.796)+.064*(m.world.progress-.5)
  const beam=m.mobile(x,h,z+.016,b=>{
    b.box(brass,0,0,0,2.946,.104,.134)
    b.box(gold,0,.478,0,.048,1.094,.053)
    b.dot(gold,0,1.019,0,.073,.115,.037)
    for(const q of sides){
      shaft(b,bronze,[q*.071,.23,0],[q*1.386,.047,0],.034)
      hoop(b,gold,q*1.391,0,0,.102,.025,16)
      sphere(b,gold,q*1.492,0,0,.074)
    }
  },o=>o.rotation.z=tilt())
  beam.name='Balance beam'
  for(const q of sides){
    m.mobile(x+q*1.391,h,z+.016,b=>{
      for(let i=0;i<3;i++){
        const a=i*TAU/3
        shaft(b,gold,[0,0,0],[cos(a)*.456,-1.101,sin(a)*.456],.019)
      }
      disk(b,bronze,0,-1.197,0,.307,.066)
      b.pole(brass,0,-1.142,0,.483,.134,.483,0,PI)
      hoop(b,gold,0,-1.083,0,.441,.024,34,true)
      if(q===1)chest(b,0,-1.084,0,.494,m.world.era.thread)
      else{
        for(const [x,z,s] of [[-.158,.077,1.126],[.069,-.117,.776],[.169,.159,.561]]){
          disk(b,ink,x,-1.076+.111*s,z,.148*s,.224*s)
          disk(b,brass,x,-1.076+.236*s,z,.146*s,.033*s)
          sphere(b,gold,x,-1.076+.289*s,z,.053*s)
        }
      }
    },o=>{
      o.position.x=x+q*1.391*cos(tilt())
      o.position.y=h+q*1.391*sin(tilt())
    })
  }
  if(stage>1)for(const q of sides){
    const X=x+q*1.379
    disk(b,green,X,.084,z,.483,.158)
    disk(b,brass,X,.192,z,.477,.064)
    disk(b,ink,X,.232,z,.409,.027)
  }
}
function crane(m,x,z,stage){
  const {b}=m
  for(const q of sides){
    for(const p of sides){
      const X=x+.557*q,Z=z+p*.343
      b.box(tea,X,1.784,Z,.171,3.568,.162)
      for(let i=0;i<4;i++){
        const off=i*.823+.204
        b.box(iron,X,off,Z,.203,.095,.194)
        b.dot(brass,X,off,Z+.106,.051,.043,.02)
        shaft(b,oak,[X,off,Z],[x-q*.559,off+.806,Z],.051)
      }
    }
    shaft(b,walnut,[x-.643,1.892,z+.21*q],[x-.957,3.457,z+2.247+.211*q],.144)
    b.box(oak,x-.631+.183*q,3.491,z+1.131,.14,.184,3.671,-.196)
  }
  const u=x-.961,v=z+2.766
  b.box(ebony,x-.931,3.446,z+2.731,.894,.178,.239)
  b.box(tea,x,3.538,z,1.911,.237,1.186)
  for(let j=0;j<3;j++)b.box(brass,x-.217*j,3.696,z,.147,.126,.91)
  wheel(b,brass,u,3.433,v,.196,.257)
  gear(m,x,2.028,z+.561,.446,22,1.424)
  gear(m,x,1.377,z+.561,.219,11,-2.848,.166)
  const drop=()=>1.166+.751*cos(m.world.motion*1.19)
  m.mobile(u,3.43,v,b=>{
    for(const q of sides)disk(b,iron,.093*q,-.5,0,.026,1.016)
  },o=>o.scale.y=drop())
  const load=m.mobile(u,3.43,v,b=>{
    hoop(b,bronze,0,0,0,.1,.029,18)
    chest(b,0,-1.039,0,.824,m.world.era.thread)
    for(const q of sides)for(const p of sides)shaft(b,tea,[0,-.029,0],[.354*q,-.529,p*.274],.022)
  },o=>{o.position.y=3.43-drop();o.rotation.y=.172*sin(m.world.motion*.987)})
  load.name='Suspended cargo'
  if(stage>=2){
    b.box(green,x,3.737,z,1.788,.168,1.284)
    b.box(brass,x,3.84,z,1.903,.063,1.349)
    for(const q of sides){
      b.box(tea,x+q*.734,4.039,z,.131,.426,.136)
      sphere(b,gold,x+q*.734,4.283,z,.138)
    }
  }
}
export function exchange(m,{stage,exhibits}){
  const {b}=m
  foundation(m,9.186,6.32,true)
  for(const x of [-3.901,-1.752,.393,2.545,4.699]){
    m.pillar(x,0,-2.768,3.087,.211)
    for(const h of [.128,.407,2.662,2.877])disk(b,brass,x,h,-2.768,.275,.042)
  }
  for(let i=0;i<4;i++){
    const x=-2.827+2.15*i
    b.box(green,x,1.968,-3.117,2.199,3.936,.135)
    fanlight(m,x,.408,-3.033,1.554,2.524,0xffca79)
    m.arch(x,2.819,-2.807,2.144,1.039,.248,.511,marble)
    if(i===0||i===3)tapestry(m,x,2.434,-2.399,1.067,2.547,i===0?0x97322c:jade,i)
  }
  for(const [c,y,h,d] of [[stone,3.988,.125,.41],[marble,4.079,.097,.531],[brass,4.136,.063,.567],[green,4.235,.165,.544],[brass,4.359,.083,.622]])b.box(c,.421,y,-2.892,9.039,h,d)
  for(let i=0;i<32;i++){
    const x=.407+(i-15.5)*.277
    b.box(gold,x,4.237,-2.602,.079,.079,.074,0,0,PI/4)
  }
  for(const q of sides){
    const x=.473+q*4.489
    b.box(green,x,.231,0,.222,.471,6.127)
    b.box(marble,x,.493,0,.279,.076,6.195)
    b.box(brass,x,.541,0,.272,.037,6.185)
    for(let j=0;j<=5;j++){
      const X=x,z=j*1.141-2.728
      b.box(marble,X,.432,z,.285,.865,.267)
      disk(b,brass,X,.908,z,.203,.136)
      sphere(b,marble,X,1.073,z,.144)
    }
  }
  scale(m,-.413,-1.71,stage)
  crane(m,3.785,-1.112,stage)
  cargo(m,-2.946,-1.528,.136)
  cargo(m,2.068,-1.966,-.258)
  desk(m,-2.947,.588,1.159)
  sample(m,-3.022,2.069,0xe7ac30,1.257)
  sample(m,-2.015,2.382,0xa62f1a,1.362)
  for(let j=0;j<6;j++){
    const x=.537+j*.352
    b.box(j%2?marble:stone,x,.244,2.879,.35,.489,.427)
    b.box(brass,x,.497,2.879,.35,.033,.454)
    const e=exhibits[j]
    if(e)chest(b,x,.525,2.879,.246+.033*e.grade,e.color)
  }
  if(stage>0){
    for(const q of sides){
      const x=.429+q*2.111
      shaft(b,brass,[x,4.297,-2.829],[x,4.297,-1.596],.067)
      shaft(b,bronze,[x,4.297,-1.596],[x,3.629,-1.596],.024)
      lantern(m,x,3.308,-1.596,.827)
    }
  }
  if(stage>=2){
    for(let j=0;j<4;j++){
      const x=-3.104+j*.44
      flowers(m,x,.01,2.912,.753,ivory)
    }
    barrel(m,3.931,1.589)
    barrel(m,4.073,2.421,.927)
  }
  if(stage===3){
    for(const q of sides){
      shaft(b,brass,[.442,4.827,-2.917],[.442+q*1.926,4.362,-2.917],.076)
      for(let i=0;i<9;i++){
        const x=.442+q*i*.196,h=.434-i*.046
        b.box(green,x,4.362+h*.5,-2.928,.201,h,.136)
      }
    }
    wheel(b,brass,.442,4.454,-2.744,.36,.148)
    wheel(b,ink,.442,4.454,-2.656,.292,.072)
    for(const q of sides)shaft(b,gold,[.442,4.454+q*.251,-2.581],[.442,4.454,-2.581],.036)
    hoop(b,gold,.442,4.477,-2.592,.16,.026)
  }
  station(m,-.678,-.762,-2.946,'Master','Judging the balance','judge')
  station(m,-2.201,.71,-1.664,'Journeyman','Entering a shipment','write')
  station(m,1.017,2.377,0,'Apprentice','Recording the tally','write',[.959,1.367])
  station(m,2.944,.019,2.338,'Journeyman','Watching the hoist','listen',[1.683,.142])
  station(m,-1.54,1.815,-.79,'Apprentice','Weighing the spices','lift')
}
