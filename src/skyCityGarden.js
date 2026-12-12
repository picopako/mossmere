import * as T from 'three'
import {TAU,rng,tint,clamp,PI,Batch} from './geometry.js'
import {Foliage} from './botany.js'

const {sin,cos,floor,sqrt}=Math
// Speckled clusters printed in four varieties for the crossed boughs of
// the plum trees. A small data texture keeps the city renderable in Node.
export function orchard(seed){
 const size=256,data=new Uint8Array(size*size*4)
 const r=rng('plum blossom '+seed)
 const sprig=(x,y,rx,ry,shade)=>{
   const xi=floor(x-rx),yi=floor(y-ry)
   for(let a=xi;a<x+rx;a++)for(let b=yi;b<y+ry;b++){
     if(a>=size||a<0||b<0||b>=size)continue
     const d=((a-x)/rx)**2+((b-y)/ry)**2
     if(d>=1)continue
     const k=4*(a+b*size),l=clamp(shade*(.81+.39*(1-d)))
     data[k]=data[k+1]=data[k+2]=floor(l*255)
     data[k+3]=255
   }
 }
 for(let n=0;n<4;n++){
   const u=n%2*128+64,v=(n>>1)*128+64
   for(let j=0;j<39;j++){
     const a=2.4*j+r()*.68,d=(41+r()*9)*sqrt(1-j/40)
     const x=u+d*sin(a),y=v+d*cos(a)
     for(let t=0;t<=16;t++){
       const b=t/16
       sprig(u+(x-u)*b,v-49+(y-v+49)*b,1.23,2.88,.17)
     }
     for(let k=0;k<33;k++){
       const l=r()*12,b=r()*TAU,h=.63+r()*.71
       const shade=(.648+(y-v)*.003+r()*.352)*(.49+.39*k/21)
       sprig(x+sin(b)*l,y+cos(b)*l,2.21*h,2.85*h,shade)
     }
   }
 }
 const texture=new T.DataTexture(data,size,size)
 texture.generateMipmaps=true
 texture.minFilter=T.LinearMipmapLinearFilter
 texture.magFilter=T.LinearFilter
 texture.needsUpdate=true
 const tree=new Foliage(seed,true)
 tree.texture=texture
 tree.leaf=(x,y,z,s,tone,large=false)=>{
   const k=r()*TAU
   const count=large?13:5
   // Smaller sprays overlap the outside of each bough in different
   // directions. This keeps the silhouette soft even seen from above.
   for(let i=0;i<count;i++){
     const a=k+i*2.39+.35*r(),h=s*(1.24+r()*.44)
     const dx=.42*s*sin(i*3.67),dz=.47*s*cos(i*5.37)
     const lean=(i%3===0?1.3:.15)+r()*.711
     tree.branch(i%3===2?3:i%3,x+dx,y-(.26+.548*r())*s,z+dz,h,h*.967,a,lean,tint(tone,1.078+r()*.813))
   }
 }
 return tree
}

export function spill(m){
 // A single batch of soft, camera-facing light blooms casts a halo around
 // the glass pendants. Occlusion is resolved against the actual deck.
 const attr=[],col=[],q=[],indices=[]
 function bead(x,y,z,size,teal){
   const n=attr.length/3
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
     attr.push(x,y,z)
     q.push(a,b,size)
     if(teal)col.push(.22,1,.98)
     else col.push(1,.607,.217)
   }
   indices.push(n,n+1,n+2,n,n+2,n+3)
 }
 for(const y of m.level===1?[.36]:m.level>=3?[.49,1.017]:[.49]){
   for(let n=0;n<12;n++){
     const r=y>1?.361:.44,a=(n+.5)*TAU/12
     bead(r*sin(a),y,-.55+r*cos(a),.247,n%4===0)
   }
 }
 if(m.level>2){
   for(const s of [-1,1])bead(s*1.027,s<0?.968:1.122,-.92,.335)
 }
 if(m.level>=4)bead(0,2.1,-.55,.482,true)
 for(const z of [.232,.568])for(const x of [1.337,1.887])bead(x,.397,z,.214)
 bead(0,.415,1.232,.335,true)
 for(const p of m.lights)bead(...p)
 const g=new T.BufferGeometry()
 g.setIndex(indices)
 g.setAttribute('position',new T.Float32BufferAttribute(attr,3))
 g.setAttribute('flame',new T.Float32BufferAttribute(col,3))
 g.setAttribute('corner',new T.Float32BufferAttribute(q,3))
 const material=new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   uniforms:{brightness:{value:0}},
   vertexShader:`
     attribute vec3 flame;
     attribute vec3 corner;
     varying vec2 p;
     varying vec3 lamp;
     void main(){
       vec4 v=modelViewMatrix*vec4(position,1.);
       v.xy+=corner.xy*corner.z;v.z+=corner.z*.29;
       p=corner.xy;lamp=flame;
       gl_Position=projectionMatrix*v;
     }
   `,
   fragmentShader:`
     varying vec2 p;
     varying vec3 lamp;
     uniform float brightness;
     void main(){
       float s=1.-smoothstep(.0,1.,length(p));
       gl_FragColor=vec4(lamp,brightness*pow(s,3.67));
       #include <colorspace_fragment>
     }
   `
 })
 m.root.add(new T.Mesh(g,material))
 m.moves.push((t,night)=>{material.uniforms.brightness.value=(.126+.361*night)*(.95+.034*cos(4.92*t))})
}

// Each exchange of four letters earns a planted bed. Keep the beds in
// dedication order, so future correspondence never moves an earlier tree.
// The two little gold kingfishers look across the lamp at one another.
export function dedications(city,town){
 const s=town.sky,records=[]
 if(s)for(const p of Object.values(s.people)){
   for(const [index,k] of s.keepers.entries()){
     const note=p.replies?.[k.id]
     if(note?.garden)records.push({index,who:p.id,keeper:k.id,name:note.garden,dated:note.dedication})
   }
 }
 records.sort((a,b)=>a.dated-b.dated||a.who-b.who||a.index-b.index)
 const stamp=JSON.stringify(records)
 if(city.book===stamp)return
 city.book=stamp
 if(city.shrine){
   city.shrine.removeFromParent()
   city.shrine.children.forEach(o=>o.geometry.dispose())
   city.shrine=null
 }
 if(!records.length)return
 const b=new Batch(),f=new Batch(),g=new Batch()
 const amber=0xfabb4f,brass=0xc57822,ivory=0xffe1ad
 const plots=[[.707,.803],[-.707,.803],[.728,-.121],[-.748,-.811],[.716,-.833],[-.549,1.873],
    [.533,1.871],[-.74,-1.202],[.785,-1.25],[-1.024,.131],[-.734,1.252],[.738,1.253]]
 const lanterns=[0xfe88ab,0x58feef,0xadfa63,0xe5adff]
 records.slice(0,plots.length).forEach(({index,who,name},i)=>{
   const [x,z]=plots[i],r=rng(name+who),c=lanterns[index]
   const jasmine=name.includes('jasmine'),pear=name.includes('pear'),birch=name.includes('birch')
   const h=.436+r()*.043+(birch?.137:0)
   b.cyl(0x087176,x,.086,z,.119,.149,.119)
   f.cyl(amber,x,.155,z,.14,.034,.14)
   f.cyl(amber,x,.044,z,.121,.026,.121)
   b.pole(0x923d21,x,.124,z+.127,.069,.092,.016)
   for(const dx of [-.03,.03])f.box(amber,x+dx,.124,z+.147,.04,.021,.023,PI/5)
   for(const sign of [-1,1]){
     const u=x+sign*.126
     f.cyl(brass,u,h*.5,z,.011,h,.011)
     b.cyl(birch?ivory:0x255837,x+sign*.046,h*.562,z,.021,h*.654,.024)
     // Gold leaf picks out the breast, long beak and tail.
     f.rock(amber,u,h+.054,z,.044,.063,.038,0,0,.36*sign)
     f.rock(amber,u-sign*.024,h+.108,z,.037,.037,.037)
     f.dot(brass,u-sign*.069,h+.109,z,.042,.012,.008)
     f.dot(amber,u+sign*.057,h+.009,z,.016,.067,.025,0,0,sign*.711)
     for(const face of [-1,1])b.dot(0x1c3149,u-sign*.036,h+.114,z+face*.033,.0085,.0085,.0085)
     b.dot(0x128598,u,h+.051,z+.033,.025,.061,.011,0,0,.392*sign)
   }
   f.box(amber,x,h,z,.353,.033,.033)
   f.cyl(brass,x,h-.048,z,.007,.102,.007)
   g.rock(c,x,h-.119,z,.048,.068,.048)
   for(const u of [-.06,.06])f.cyl(amber,x,h-.119+u,z,.036,.014,.036)
   for(let k=0;k<22;k++){
     const angle=k*2.39
     const w=.065+.05*r()
     const o=x+sin(angle)*w,y=.18+(h-.292)*r(),v=z+cos(angle)*w
     b.dot(tint(birch?0x87ab37:0x348657,r()*.73+.596),o,y,v,.042,.076,.04,angle,.864)
     if(k%2===0){
       if(pear)g.rock(0xffdf83,o,y,v+.026,.024,.031,.024)
       else if(!birch)b.dot(jasmine?0xfffbec:0xef8bb1,o,y+.025,v,.037,.029,.036)
       else b.dot(0xb1c333,o,y+.036,v,.031,.043,.036)
     }
   }
 })
 const group=city.shrine=new T.Group()
 group.name='Two names in the garden'
 group.userData.dedications=records
 group.add(b.mesh(city.wall,false),f.mesh(city.metal,false),g.mesh(city.light,false))
 city.root.add(group)
}
