import {rng,clamp} from './geometry.js'
import {scenes} from './vistas.js'

// One plate per town. Roads, hatching, shoreline and the little roofs follow
// the same world coordinates as the meshes. The pins stay real HTML buttons.
const plates=new WeakMap()
const X=x=>x*12+300,Z=z=>z*11+206
const ink='#61452e',ochre='#a26740',gold='#f4de9c',pine='#3e5943'
function plate(t,w){
 const m=w.map
 const stamp=t.buildings.map(b=>b.id+b.level).join('.')+'-'+t.harbour.buildings.map(b=>b.phase).join('.')
 if(plates.get(m)?.stamp===stamp)return plates.get(m).url
 const r=rng(t.seed+'-atlas'),c=document.createElement('canvas')
 const W=c.width=1200,H=c.height=980
 const p=c.getContext('2d')
 const pix=p.createImageData(W,H),a=pix.data
 // Bathe the relief in a raking light and ink its elevation contours.
 for(let j=0;j<H;j+=2)for(let i=0;i<W;i+=2){
   const x=(i-600)/24,z=(j-412)/22
   const d=m.distance(x,z),h=m.height(x,z),q=m.height(x-.22,z-.26)
   const wave=Math.sin(x*1.9+z*.41)*Math.cos(z*2.1+x*.32)*3
   const vignette=10*((i/600-1)**4+(j/490-1)**4)
   const water=d<0,shore=Math.abs(d)
   const shadow=clamp((h-q)*47,-39,36)+wave-vignette
   const contour=h>.6&&h%1<.07?-23:0
   const rim=shore<.11?-57:shore<.23?11:shore<.36?-16:shore<.57?12:0
   const forest=clamp((Math.hypot(x,z)-10)/5)*clamp(d*.55)
   const tint=water?[105+clamp(3-shore,0,3)*18,152+clamp(3-shore,0,3)*9,149+clamp(3-shore,0,3)*6]:[227-forest*42,203-forest*21,152-forest*27]
   const v=shadow+rim+contour
   for(let k=0;k<4;k++){
    const n=((j+(k>>1))*W+i+(k&1))*4,l=v+(r()-.5)*19
    a[n]=tint[0]+l;a[n+1]=tint[1]+l;a[n+2]=tint[2]+l;a[n+3]=255
   }
 }
 p.putImageData(pix,0,0);p.scale(2,2);p.lineJoin='round';p.lineCap='round'
 function stroke(points,color,width,fill){
   p.beginPath();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y))
   if(fill){p.closePath();p.fillStyle=fill;p.fill()}
   if(color){p.strokeStyle=color;p.lineWidth=width;p.stroke()}
 }
 function ellipse(x,y,rx,ry,fill,color,n=1){
   p.beginPath();p.ellipse(x,y,rx,ry,0,0,Math.PI*2)
   if(fill){p.fillStyle=fill;p.fill()}
   if(color){p.lineWidth=n;p.strokeStyle=color;p.stroke()}
 }
 for(let i=0;i<800;i++){
   const x=r()*50-25,z=r()*45-19,u=X(x),v=Z(z)
   if(m.distance(x,z)<-1){
     stroke([[u-6,v],[u-3,v-1.2],[u,v],[u+4,v-1],[u+8,v]],'#fff2b587',1.1)
   }else if(m.distance(x,z)>.7&&Math.hypot(x,z)>13.4&&z<11.4&&m.track(x,z)>1.36){
     const h=5+r()*11
     stroke([[u,v],[u,v-h*.7]],ink,1.2)
     stroke([[u,v-h],[u-h*.36,v-3],[u-h*.06,v-4],[u+h*.36,v-3]],'#425434',1,r()>.57?'#758553':'#63744e')
     stroke([[u,v-h],[u-2,v-5]],'#d4c283',1)
   }
 }
 for(const line of m.lines){
   const route=line.map(([x,z])=>[X(x),Z(z)])
   stroke(route,'#764626b3',4.6);stroke(route,'#f6dba0',2.7)
 }
 for(let i=0;i<19;i++){
   const u=X(m.bx)+4*i-36
   stroke([[u,Z(m.bridgeZ)-6],[u,Z(m.bridgeZ)+6]],ink,4)
   stroke([[u,Z(m.bridgeZ)-5],[u,Z(m.bridgeZ)+5]],gold,2.7)
 }
 // Island, stone arcade, glass dome and landing.
 const gx=X(-16.9),gz=Z(18.25)
 ellipse(gx,gz,54,36,'#e6ce97',ink,1.8)
 ellipse(gx,gz,48,31,'#829066',ink)
 for(const side of [-1,1])for(const end of [-1,1])ellipse(gx+side*29,gz+end*13,10,6,'#a65746','#ecd691',2)
 ellipse(gx,gz-6,17,14,'#b5d2bd',ink,2);ellipse(gx,gz-6,10,14,null,ink)
 const sorted=t.buildings.filter(b=>m.slots[b.id]).sort((a,b)=>m.slots[a.id][1]-m.slots[b.id][1])
 function house(x,z,s,col,tower){
   p.save();p.translate(X(x),Z(z));p.scale(s,s)
   ellipse(3,3,12,3,'#59422256')
   stroke([[-9,2],[-9,-9],[9,-9],[9,2]],ink,1.3,'#f4daaa')
   stroke([[4,2],[4,-9],[9,-9],[9,2]],ink,.8,'#c09265')
   stroke([[-12,-8],[-4,-15],[6,-15],[12,-8]],ink,1.4,col)
   stroke([[-12,-8],[-4,-15],[2,-8]],ink,1,'#f3d79e')
   stroke([[-6,2],[-6,-4],[-3,-4],[-3,2]],ink,.9,ink)
   if(tower){
    stroke([[-5,-12],[-5,-24],[4,-24],[4,-12]],ink,1.2,'#f8dc98')
    stroke([[-8,-22],[0,-35],[7,-22]],ink,1.4,col)
    stroke([[0,-34],[0,-41],[7,-39],[0,-37]],ink,.8,'#a43429')
    stroke([[0,-19],[0,-16]],ink,2)
   }
   p.restore()
 }
 for(const b of sorted){
   const [x,z]=m.slots[b.id],castle=b.id==='castle'
   if(castle)for(const j of [-1,1])house(x+j*1.47,z+.2,1,'#43546a',true)
   house(x,z,(castle?1.38:.86)+b.level*.065,['castle','chapel','inn'].includes(b.id)?'#4c5b66':r()>.47?'#b35c36':'#a47841',castle||['chapel','wizard'].includes(b.id))
 }
 house(14.65,-13.05,1.05,'#5a765f',true)
 for(const b of t.harbour.buildings)if(b.phase==='open'){
   const at=w.harbour.entries.get(b.id)?.position
   if(at)house(at.x,at.z,.91,'#9c532d',false)
 }
 // Compass rose in the lower right corner.
 p.save();p.translate(550,437)
 ellipse(0,0,33,'#e8d6a7d9',ink,1.7);ellipse(0,0,28,null,ink)
 for(let i=0;i<8;i++){
  p.rotate(Math.PI/4);const h=i%2?36:21
  stroke([[0,-h],[6,0],[0,0]],ink,1,pine);stroke([[0,-h],[-6,0],[0,0]],ink,.86,gold)
 }
 ellipse(0,0,5,ochre,ink);p.font='bold 17px Georgia';p.fillStyle=ink;p.textAlign='center';p.fillText('N',0,-38);p.restore()
 for(const ofst of [5,9]){p.lineWidth=ofst===5?3:1;p.strokeStyle=ink;p.strokeRect(ofst,ofst,600-2*ofst,490-2*ofst)}
 const url=c.toDataURL('image/webp',.9)
 plates.set(m,{url,stamp})
 return url
}
export function valleyMap(t,w){
 const {bx,bridgeZ,slots}=w.map
 const pins=[[1,20],[.6,3.9],[bx,bridgeZ],[-13.7,-13],slots.inn,[.4,-6.2],slots.mill,[-6.8,-11],[-16.9,18.25],[16,14.5],slots.ruins,[15,-13]]
 const make=(s,i,onMap)=>{
   const [x,z]=pins[i],active=w.vistas.active&&w.vistas.id===s.id
   const style=onMap?'style="left:'+X(x)/6+'%;top:'+Z(z)/4.9+'%"':''
   return '<button data-act="vista:'+s.id+'" aria-label="'+s.name+'" '+(active?'aria-current="location" ':'')+style+'><i>'+String(i+1).padStart(2,'0')+'</i>'+(onMap?'':'<span>'+s.name+'</span>')+'</button>'
 }
 return '<div class="valley-chart"><img alt="Relief map of the valley" src="'+plate(t,w)+'"/>'+scenes.map((s,i)=>make(s,i,true)).join('')+'</div><div class="valley-stops">'+scenes.map((s,i)=>make(s,i,false)).join('')+'</div>'
}
