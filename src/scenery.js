import {valleyMap} from './atlas.js'
import './scenery.css'

export function vistaControls({icon,button}){
 return `<nav class="plaque field" id="vistaHead" aria-label="Scenic viewpoints">
  <button data-act="surface" class="to-table" data-tip="Return to the diorama · V">${icon('Castle',17)}Town</button>
  ${button('viewStep:prev','ChevronLeft','Previous view · [')}
  <button data-act="atlas" data-tip="Open the illustrated atlas" id="where"><small>Valley atlas</small><strong></strong></button>
  ${button('viewStep:next','ChevronRight','Next view · ]')}
 </nav>
 <nav class="plaque field" id="vistaNav" aria-label="Explore on foot">
  <button data-act="atlas" data-tip="Choose a view" aria-label="Open the atlas"><span id="dial">${icon('Compass',24)}</span>Atlas</button>
  <button data-act="vista:square" id="goWalk" data-tip="Walk through the market · W">${icon('Footprints',18)}Walk</button>
  <button data-act="ride" id="ride" data-tip="Follow the wyvern patrol">${icon('Feather',17)}Fly</button>
  <button data-act="sky" id="skyNav">${icon('Wind',18)}Sky</button>
  <button data-act="enterSanctum" id="choirNav">${icon('Music',18)}Choir</button>
  <div id="walkSteps">${button('walk:left','ChevronLeft','Take the left road · A')}${button('walk:ahead','ChevronUp','Walk ahead · W')}${button('walk:back','ChevronDown','Walk back · S')}${button('walk:right','ChevronRight','Take the right road · D')}</div>
 </nav>
 <div class="plaque field" id="post"><button data-act="postcard" data-tip="Save a framed PNG · K" aria-label="Save postcard">${icon('Camera',19)}<span>Postcard</span></button>${button('shareMoment','Link2','Copy a replay of this view')}${button('moments','Sparkles','Moments · O')}</div>`
}
export function vistaStatus(v){
 const h=document.querySelector('#where strong')
 if(h.textContent!==v.title)h.textContent=v.title
 document.getElementById('walkSteps').hidden=!v.node
 document.getElementById('skyNav').hidden=!v.site.sky
 document.getElementById('choirNav').hidden=!v.site.sky
 document.getElementById('goWalk').hidden=!!v.node||!!v.site.sky
 document.getElementById('ride').hidden=!!v.site.sky||!!v.node||!!v.flight||!v.world.town.aerie.drakes.some(d=>d.airborne)
 document.getElementById('dial').style.transform='rotate('+(-v.yaw-Math.PI/4)+'rad)'
}
export function directory(t,h){
 const {item,escape}=h
 const scout=t.aerie.drakes.find(d=>d.airborne)
 return item('sky','Wind','The sky post',escape(t.sky.active?t.sky.name:t.sky.portName))+(scout?item('vista:flight-'+scout.id,'Wind','Fly alongside '+escape(scout.name),escape(scout.activity)):'')+
   item('aerie','Feather',escape(t.aerie.name),'Wyverns, riders and patrols')+
   item('garden','Flower2',escape(t.garden.name),'Rose keepers and new varieties')+
   item('troupe','Drama',escape(t.troupe.name),escape(t.troupe.status))
}
export function atlasPanel(t,w,h){
 return {title:'Valley atlas',sub:'Twelve viewpoints · '+h.escape(t.name),html:valleyMap(t,w)+h.titleLine('Life in the valley')+directory(t,h)+h.item('environment','MoonStar','Weather and the night sky','Seasons, moonlight and meteor showers')}
}
export async function postcard(w,c){
 const source=w.renderer.domElement,out=document.createElement('canvas')
 const W=out.width=source.width,H=out.height=source.height
 const ctx=out.getContext('2d')
 w.changed=true;w.frame(0,0)
 ctx.drawImage(source,0,0)
 const u=Math.max(1,Math.min(W,H)/700)
 const fade=ctx.createLinearGradient(0,H-174*u,0,H)
 fade.addColorStop(0,'#0e1f2100');fade.addColorStop(.68,'#0e1c20ba');fade.addColorStop(1,'#0e1c20f5')
 ctx.fillStyle=fade;ctx.fillRect(0,0,W,H)
 ctx.lineWidth=u;ctx.strokeStyle='#ffe6abcf'
 for(const i of [10,14])ctx.strokeRect(i*u,i*u,W-i*2*u,H-i*2*u)
 for(const x of [1,-1])for(const y of [1,-1]){
  ctx.save();ctx.translate(x<0?W:0,y<0?H:0);ctx.scale(x*u,y*u)
  ctx.fillStyle='#ffe6b1';ctx.beginPath();ctx.moveTo(14,21);ctx.lineTo(21,14);ctx.lineTo(14,7);ctx.lineTo(7,14);ctx.closePath();ctx.fill()
  ctx.beginPath();ctx.moveTo(14,46);ctx.quadraticCurveTo(19,19,46,14);ctx.stroke();ctx.restore()
 }
 const location=w.room?.building.name||(w.below?'Beneath the valley':w.vistas.active?w.vistas.title:'The valley')
 ctx.textAlign='center';ctx.shadowColor='#011b1b';ctx.shadowBlur=u*4
 ctx.fillStyle='#fff4da';ctx.font='540 '+35*u+'px Alegreya,Georgia,serif'
 ctx.fillText(location,W/2,H-56*u,W*.88)
 ctx.font='680 '+14*u+'px Nunito,sans-serif';ctx.fillStyle='#f2d8a1'
 const clock=[c.hour,c.minute].map(n=>String(n).padStart(2,'0')).join(':')
 ctx.fillText(w.town.name+'    ✦    '+c.season+' '+c.day+', Year '+c.year+'    ✦    '+clock,W/2,H-31*u,W*.85)
 const blob=await new Promise(r=>out.toBlob(r,'image/png'))
 if(!blob)throw Error('Unable to encode the scene')
 const a=document.createElement('a')
 a.download=w.town.name+' - '+location+' - '+c.season+' '+c.day+'.png'
 a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
