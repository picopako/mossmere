import {TAU, tint, rng} from './geometry.js'

const {sin,cos}=Math
const gilt=0xe1a64c,ivory=0xffe4a3,oak=0x613522,iron=0x3a3331,rope=0xd1a366

// Fit the stern gallery and hanging gear into the same geometry batch as
// the hull. No per-object scene traversal or additional shadow pass.
export function outfit(b,deck,ship){
  const base=tint(ship.flag,.31),r=rng(ship.id+':stern')
  const cog=ship.kind==='cog',sloop=ship.kind==='sloop',w=cog?1.09:sloop?.88:1
  for(const side of [-1,1]){
    const z=side*.674
    // Handrail spindles, brass cap moulding and pierced quarter brackets.
    b.box(gilt,1.93,deck+.315,z,1.24,.022,.064)
    b.box(base,1.921,deck+.112,z,1.19,.092,.052)
    for(let j=0;j<9;j++){
      const u=1.399+j*.132
      b.pole(j%2?oak:gilt,u,deck+.19,z,.023,.158,.023)
      b.rock(gilt,u,deck+.09,z+side*.029,.022,.027,.016)
      if(j%2===0)b.dot(ivory,u,deck+.331,z,.032,.045,.032)
    }
    // Deadeyes and the iron shank of the kedge under the forward rail.
    const p=(x,y)=>[x,y,w*side*(.71+.36*(x+1.85))]
    b.beam(iron,...p(-1.98,.832),...p(-1.811,.224),.037)
    b.beam(oak,...p(-2.093,.634),...p(-1.752,.735),.032)
    b.beam(gilt,...p(-1.982,.848),...p(-1.927,.735),.043)
    for(const d of [-1,1]){
      b.beam(iron,...p(-1.811,.224),...p(-1.811+d*.152,.303),.028)
      b.rock(iron,...p(-1.811+d*.152,.319),.056,.086,.027,0,0,d*.26)
    }
    // Fenders bound in cord with soft honey-coloured cork between the rings.
    for(const [x,k] of [[-.83,.963],[.86,.955]]){
      const u=side*(w*k+.082)
      b.beam(rope,x,.743,u*.904,x,.505,u,.018)
      b.rock(0xb67946,x,.391,u,.086,.168,.083)
      for(const y of [.287,.388,.485])b.cyl(rope,x,y,u,.087,.027,.085)
    }
    for(let j=0;j<3;j++){
      const u=side*(.351+.098*j)
      b.box(oak,2.49,deck+.168,u,.068,.226,.065)
      b.dot(gilt,2.536,deck+.176,u,.033,.045,.024)
    }
    // Struts bracing the two stern lights and their tiny cage bars.
    const q=side*.586
    b.beam(iron,2.494,deck+.086,q,2.451,deck+.449,q,.022)
    for(let j=0;j<5;j++){
      const a=j*TAU/5
      b.cyl(iron,2.442+.092*cos(a),deck+.6,q+.092*sin(a),.009,.223,.009)
    }
  }
  // The painted eight-point compass over the transom is legible astern.
  b.box(base,2.496,deck+.213,0,.073,.233,1.34)
  for(const h of [.102,.336])b.box(gilt,2.537,deck+h,0,.036,.024,1.36)
  for(let j=-2;j<=2;j++){
    const z=j*.233
    b.box(gilt,2.491,deck-.217,z,.019,.215,.021)
    for(const d of [-1,1])b.box(0x8d512e,2.484,deck-.22,z+.086*d,.028,.224,.019)
  }
  for(const [c,radius,x] of [[gilt,.197,2.536],[base,.165,2.568]])b.cyl(c,x,deck+.218,0,radius,.052,radius,0,0,Math.PI/2)
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    b.rock(i%2?gilt:ivory,2.603,deck+.219+.077*sin(a),.077*cos(a),.018,.027,.074,0,-a)
  }
  // Sheaves and braided line between the shrouds.
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      const x=-1.06+.6*i,z=s*(.91+.043*r())*w
      b.cyl(oak,x,.751,z,.041,.119,.041)
      b.cyl(gilt,x,.811,z,.057,.024,.057)
      if(!i)continue
      const point=u=>[x-.6+u*.6,.788-.131*sin(Math.PI*u),z]
      for(let j=0;j<7;j++)b.beam(rope,...point(j/7),...point((j+1)/7),.012)
    }
  }
}
