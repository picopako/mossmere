import * as T from 'three'
import {Batch, rng, tint, TAU, smooth, clamp} from './geometry.js'

const Z=-2.6, gate=.52, iron=0x393c38, brass=0xc89045, oak=0x92532d, heart=0xd29759
const {sin,cos}=Math

// Both shores are staked first. Build inward, then install the rack and sluice.
// Recording index offsets lets the entire permanent structure share one draw.
function carpentry(map,x0){
  const b=new Batch(), stages=[], r=rng(map.seed+'-lockkeeper')
  const tone=(c,k=.78)=>tint(c,k+r()*.35)
  const stage=at=>stages.push([at,b.i.length])
  const spans=[-1,1].map(side=>{
    let edge=map.rWidth(Z)
    while(edge<3.2 && map.height(x0+side*edge,Z)<-.056)edge+=.05
    return {side,edge,bay:(edge-gate)/3}
  })
  function pile(x,z,top,radius=.105){
    const h=top+1.62
    b.cyl(tone(0x673d25),x,top-h/2,z,radius,h,radius,.18)
    b.cyl(tone(heart),x,top+.004,z,radius*.94,.013,radius*.94,.18)
    b.cyl(tone(0x955e31),x+.009,top+.012,z,radius*.62,.005,radius*.62)
    for(const y of [top-.083,top-.42]){
      b.cyl(iron,x,y,z,radius*1.06,.068,radius*1.06,.18)
      b.dot(brass,x,y,z+radius*1.03,.023,.023,.018)
    }
    for(let k=0;k<3;k++)b.cyl(tone(0xc39c6b),x,top-.232+.032*k,z,radius*1.095,.028,radius*1.095,.18)
  }
  for(const {side:s,edge:e} of spans){
    const x=s*e
    for(let row=0;row<6;row++)for(let j=0;j<3;j++){
      const z=(j-1)*.389, w=.73-.046*row+.06*r()
      b.box(tone([0x706b57,0x897e69,0x988a71,0x746f61,0xa0947b,0xb39d7e][row]),x+.047*s*(row%2),-1.0+row*.214,z,w,.213,.384,(r()-.5)*.095)
    }
    for(let j=0;j<16;j++){
      const a=r()*TAU,dx=x+.42*sin(a),z=.64*cos(a),y=map.height(x0+dx,Z+z)
      b.rock(tone(0x8c8068),dx,y-.014,z,.14+r()*.1,.113+r()*.1,.16,r()*TAU)
      if(j%3===1)b.rock(tone(0x69733b),dx,y+.093,z,.17,.066,.15,r()*TAU)
    }
    pile(x,.19,.43)
    pile(x,-.19,.42)
  }
  stage(0)
  for(let i=0;i<3;i++){
    for(const {side:s,edge:e,bay:w} of spans){
      const x=s*(e-w*(i+1)),c=x+s*w/2
      pile(x,.24,(i===2?.49:.31)+r()*.055)
      pile(x,-.205,.245+r()*.061,.084)
      b.beam(tone(0x764325),x,-.04,.281,x,-1.18,.89,.091)
      b.cyl(tone(0x57341f),x,-1.14,.837,.098,.83,.098)
      b.cyl(heart,x,-.721,.837,.086,.018,.086)
      stage(.035+i*.215+(s===1?.102:0))
      // Lapped boards with wet, dark lower courses, flanked by driven piles.
      for(let j=0;j<10;j++){
        const y=-1.494+j*.154
        b.box(tone(j<5?0x583a29:oak),c,y,.007,w+.025,.153,.395)
        if(j>=4){
          for(let n=0;n<2;n++)b.box(tone(0x6b3b24),c+(r()-.5)*.19,y+(r()-.5)*.09,.206,w*(.21+r()*.48),.008,.006,0,0,(r()-.5)*.047)
          for(const d of [-1,1])b.dot(iron,c+d*(w/2-.139),y,.211,.019,.019,.014)
        }
      }
      for(let j=0;j<5;j++){
        b.box(tone(0xae723f),c,.016,(j-2)*.114,w+.002,.108,.111)
      }
      b.box(tone(0x753e26),c,-.495,.224,w,.087,.069)
      b.beam(tone(0x845232),x,-.418,.238,x+s*w,-.045,.238,.052)
      b.beam(0x684328,x,.146,-.204,x+s*w,.184,-.204,.038)
      stage(.095+i*.215+(s===1?.102:0))
    }
  }
  for(const s of [-1,1]){
    b.box(0x553420,s*gate,.027,.061,.166,2.53,.201)
    b.box(0xa36232,s*gate,.38,.175,.097,1.57,.041)
    for(const y of [.043,.895,1.149]){
      b.box(iron,s*gate,y,.061,.186,.084,.248)
      b.dot(brass,s*gate,y,.198,.036,.036,.024)
    }
    b.beam(oak,s*gate,.68,.136,s*.211,1.12,.136,.057)
    b.beam(oak,s*.53,.59,.062,s*.955,.065,.04,.069)
    b.box(iron,s*.405,-.551,.105,.064,1.49,.087)
  }
  b.box(0x63391f,0,1.16,.058,1.41,.135,.29)
  b.box(0x53311b,0,-1.079,-.013,1.035,.61,.476)
  stage(.667)
  b.cyl(0x4a3926,0,.759,.031,.088,1.485,.088,0,0,Math.PI/2)
  for(const s of [-1,1]){
    for(let j=-2;j<=2;j++)b.cyl(tone(0xbd8f56),s*.243+j*.035,.759,.031,.106,.032,.106,0,0,Math.PI/2)
    b.cyl(iron,.243*s,.325,.012,.019,.84,.019)
    b.box(brass,s*.565,1.164,.212,.08,.08,.023,0,0,Math.PI/4)
  }
  // Iron-rimmed handwheel mounted on the right cheek of the gate.
  for(let j=0;j<12;j++){
    const a=j*TAU/12, y=.759+.296*cos(a), z=.031+.296*sin(a)
    b.box(tone(0x93592e),.719,y,z,.078,.067,.169,0,a)
    b.box(iron,.767,y,z,.021,.071,.165,0,a)
    if(j%2===0)b.beam(brass,.724,.759,.031,.724,y,z,.025)
  }
  b.cyl(brass,.775,.759,.031,.057,.13,.057,0,0,Math.PI/2)
  b.cyl(0x744524,.838,.759,.33,.035,.243,.035,0,0,Math.PI/2)
  stage(.795)
  // Small, steep copper hood keeps rain off the rope drum.
  const patina=r()>.42?0x377368:0x416277
  for(const s of [-1,1]){
    b.box(0x6a4226,0,1.335,.06+s*.186,1.51,.081,.474,0,s*.583)
    for(let row=0;row<3;row++)for(let j=-4;j<=4;j++){
      b.box(tone(patina),j*.17,1.305+row*.092,.06+s*(.337-.132*row),.167,.033,.194,0,s*.603)
    }
    b.box(brass,0,1.239,.059+s*.41,1.575,.043,.042)
    b.cyl(brass,s*.773,1.517,.057,.034,.194,.034)
    b.dot(brass,s*.773,1.641,.057,.06,.1,.06)
  }
  b.cyl(brass,0,1.555,.056,.043,1.56,.043,0,0,Math.PI/2)
  b.box(iron,0,1.151,.23,.25,.25,.056,0,0,Math.PI/4)
  b.box(brass,0,1.151,.264,.178,.178,.023,0,0,Math.PI/4)
  b.dot(patina,0,1.151,.297,.067,.093,.028)
  stage(.88)
  const edge=spans[0].edge
  b.box(0x5a361e,-edge,.481,-.201,.085,1.309,.082)
  b.box(oak,-edge+.14,1.043,-.201,.46,.069,.093)
  b.beam(iron,-edge+.288,.91,-.201,-edge+.288,1.058,-.201,.016)
  for(const y of [.687,.91])b.box(iron,-edge+.288,y,-.2,.187,.044,.187)
  b.box(0xffca6a,-edge+.288,.797,-.2,.144,.195,.144)
  for(const x of [-.074,.074])for(const z of [-.074,.074])b.box(iron,-edge+.288+x,.797,-.201+z,.019,.205,.019)
  for(let j=0;j<8;j++)b.box(j%2?0xdcc391:0x97412d,spans[1].edge-.174,-.549+j*.106,.312,.082,.107,.046)
  stage(.952)
  return {frame:b.mesh(),stages}
}

function sluice(){
  const b=new Batch()
  for(let i=0;i<6;i++)b.box(i%2?0x804425:0x965931,0,-.712+.132*i,-.017,.888,.129,.252)
  for(const s of [-1,1]){
    b.box(iron,s*.248,-.379,.124,.071,.795,.045)
    for(let j=0;j<4;j++)b.dot(brass,s*.248,-.683+j*.202,.15,.024,.024,.018)
  }
  b.box(iron,0,-.784,.003,.863,.078,.312)
  b.box(heart,0,.014,-.01,.926,.071,.282)
  return b.mesh()
}

// A narrow sheet at the sluice and two separate overtopping sheets in floods.
// Position and foam are evaluated on the GPU so flow costs no geometry uploads.
function spillway(width){
  const geo=new T.PlaneGeometry(1,1,22,12)
  const m=new T.MeshLambertMaterial({color:0x70c1bd,transparent:true,opacity:.84,depthWrite:false,side:T.DoubleSide})
  m.forceSinglePass=true
  const uniforms={ticker:{value:0},head:{value:0},tail:{value:0},spread:{value:0},span:{value:width},crest:{value:width>1?1:0}}
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms)
    s.vertexShader='uniform float ticker,head,tail,spread,span,crest; varying vec2 run;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      float u=uv.x-.5, v=1.-uv.y;
      float bend=min(1.,v*1.24), curl=max(0.,v-.799)*4.97;
      float f=sin(u*42.+ticker*2.)*.5+sin(u*61.-ticker*3.1)*.5;
      float drop=pow(bend,2.5)*(head-tail);
      float y=head-drop+.026+f*(.019+.024*curl);
      float z=mix(.125,-.22,crest)+bend*(.36+spread*.42+crest*.31)+curl*(.46+.097*f);
      float x=u*span*(1.+.13*bend+.04*f+.34*curl);
      vec3 transformed=vec3(x,y,z);
      run=vec2(u,v);
      `)
    s.fragmentShader='uniform float ticker; varying vec2 run;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      float u=run.x,v=run.y;
      float s=v*26.-ticker*12.;
      float whirl=sin(54.*u+s*.34)+sin(105.*u+sin(s*.57))+sin(s+sin(37.*u));
      float lace=smoothstep(.46,2.4,whirl);
      float foam=smoothstep(.59,.84,v+whirl*.052);
      float eddy=sin(85.*v+sin(48.*u+ticker*3.)*2.-ticker*6.)*.06;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.992,1.),.68*lace+.47*foam);
      diffuseColor.a*=smoothstep(0.,.095,.5-abs(u)+whirl*.012)*(1.-smoothstep(.805,1.,v+.019*whirl+eddy));
      `)
  }
  const mesh=new T.Mesh(geo,m)
  mesh.frustumCulled=false
  mesh.userData.water=uniforms
  mesh.renderOrder=2
  return mesh
}

export class Weir{
  constructor(scene,map,town){
    this.map=map
    const root=this.root=new T.Group()
    root.name='The millwrights’ weir'
    root.position.set(map.riverX(Z),0,Z)
    const {frame,stages}=carpentry(map,root.position.x)
    this.frame=frame;this.stages=stages
    this.gate=sluice()
    this.falls=[spillway(.743),spillway(1.34),spillway(1.34)]
    this.falls[1].position.x=-1.38;this.falls[2].position.x=1.38
    root.add(frame,this.gate,...this.falls)
    scene.add(root)
    this.update(0,0,town)
  }
  update(time,dt,town){
    const state=town.ecology,dam=clamp(state?.dam||0)
    this.root.visible=dam>0
    if(!dam)return
    const flow=clamp((state.flow??100)/100),flood=!!state.flooded
    let len=0
    for(const [at,n] of this.stages)if(dam>=at)len=n
    this.frame.geometry.setDrawRange(0,len)
    this.gate.visible=dam>=.73
    this.gate.position.y=flow*.584
    const x=this.root.position.x
    const upstream=this.map.waterLevel?.(x,Z-.38)??(-.68+.63*dam+(flood?.28:0))
    const tail=this.map.waterLevel?.(x,Z+.98)??(-.68-.37*dam*(1-.4*flow))
    for(let i=0;i<this.falls.length;i++){
      const f=this.falls[i]
      f.visible=i===0?dam>.22&&flow>.012:flood&&upstream>.072&&dam>.52
      if(!f.visible)continue
      const u=f.userData.water
      u.ticker.value=time
      u.tail.value=tail
      u.head.value=i?upstream:Math.min(upstream-.018,this.gate.visible?this.gate.position.y-.848:upstream-.024)
      u.crest.value=i||!this.gate.visible?1:0
      u.spread.value=i?.7:flow
      if(!i)f.scale.x=(.22+.78*smooth(.01,.64,flow))*smooth(.22,.55,dam)
    }
  }
  dispose(){
    this.root.removeFromParent()
    for(const m of this.root.children){m.geometry.dispose();m.material.dispose()}
  }
}
