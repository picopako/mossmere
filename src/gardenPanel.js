import {ensureGarden,roseTraits,roseNotes} from './garden.js'
import './garden.css'
function bloom(b,x,y,s=1){
 let petals=''
 for(let j=0;j<17;j++){
  const d=(j*137.508)%360,a=1-j*.034
  petals+='<path transform="rotate('+d+') scale('+a+')" d="M0 5C-20 -4 -18 -19 -11 -21Q-4 -22 1 -25Q12 -23 13 -16Q15 -4 0 5Z" fill="'+(j%3===2?b.edge:b.hue)+'" stroke="#623037" stroke-opacity=".45" stroke-width="1.3"/>'
 }
 return '<g transform="translate('+x+' '+y+') scale('+s+')">'+petals+'<circle cy="-.8" r="3.2" fill="#8c512d"/><circle cy="-1" r="1.9" fill="#ffcd6e"/></g>'
}
function herbarium(b){
 let twigs=''
 for(const q of [-1,1]){
  twigs+='<g transform="translate(150 2) scale('+q+' 1)"><path stroke="#849365" fill="none" d="M1 91Q68 85 124 38M46 81Q60 76 70 43M95 64Q87 41 102 16"/>'
  for(let j=0;j<9;j++){
   const x=j*13+6,y=87-j*j*.611
   twigs+='<g transform="translate('+x+' '+y+') rotate('+(j%2?-54:39)+')"><path d="M0 0Q6 -14 26 -9Q22 8 0 0" fill="'+(j%2?'#799555':'#4c764b')+'"/><path stroke="#aec484" stroke-width=".7" d="M0 0L22 -8"/></g>'
  }
  twigs+=bloom(b,71,42,.524)+bloom(b,102,17,.286)+bloom(b,122,39,.332)+'</g>'
 }
 return '<svg class="rose-specimen" viewBox="0 0 300 105" aria-hidden="true"><circle cx="150" cy="51" r="46" opacity=".42" fill="#153336" stroke="#edc882"/><circle cx="150" cy="51" r="42" fill="none" stroke="#b49a5b" opacity=".52" stroke-dasharray="1 4"/>'+twigs+bloom(b,150,49,1.47)+'</svg>'
}
function log(t,rows,h){
 if(!rows.length)return ''
 return h.titleLine('Garden journal')+rows.slice(0,7).map(e=>{
  const stamp=h.date(h.calendar(t,e.time))
  const link=e.kind?h.item('beast:'+e.kind,'PawPrint',h.escape(e.creature),'View species'):''
  const author=t.people.find(p=>p.id===e.personId)
  return '<article class="d-note"><small>'+stamp+(author?' · '+h.escape(author.name):'')+'</small><b>'+h.escape(e.title)+'</b><p>'+h.escape(e.text)+'</p>'+link+'</article>'
 }).join('')
}
export function gardenPanel(t,id,h){
 const g=ensureGarden(t),b=g.beds.find(b=>b.id===id)
 const {icon,item,personLink,stat,titleLine,escape,locate}=h
 const keeper=b=>t.people.find(p=>p.id===b.keeper)
 if(b){
  const p=keeper(b),days=Math.floor(t.time-b.born)
  let html=herbarium(b)+titleLine(roseTraits[b.trait])+'<p>'+roseNotes[b.trait]+'</p>'
  html+=stat('Health · In flower',b.health+'% · '+b.bloom+'%')+stat('Age of this planting',days===0?'Planted today':days+' day'+(days===1?'':'s'))+
   stat('Seed in storage',b.seed)+stat('Cuttings for the chapel',b.cuts)
  html+=personLink(p,'Keeper of '+b.site.toLowerCase())
  if(b.gift)html+='<p>These petals carry the luminous pollen left by '+escape(b.gift)+'.</p>'
  if(b.pollen)html+='<p>The keeper has a vial of pollen from '+escape(b.pollen)+' for the next crossing.</p>'
  if(b.parents.length)html+=titleLine('Parents')+b.parents.map(name=>{
   const found=g.beds.find(v=>v.name===name)
   return found?item('garden:'+found.id,'Flower2',escape(name),'Still growing'):stat(escape(name),'Archive')
  }).join('')
  html+=item('garden','Flower2','All rose beds')+log(t,g.stories.filter(e=>e.bed===b.id),h)
  return {title:escape(b.name),sub:b.site+' · Generation '+b.generation,html}
 }
 const display=g.beds.slice().sort((a,b)=>b.bloom-a.bloom)[0]
 let html=locate('garden','Visit the island')+titleLine('The four walks')
 html+='<div class="rose-cards">'+g.beds.map(b=>{
  const p=keeper(b)
  return '<button data-act="garden:'+b.id+'"><svg viewBox="0 0 52 52" aria-hidden="true">'+bloom(b,26,26,.904)+'</svg><span><b>'+escape(b.name)+'</b><small>'+escape(p?.name||b.site)+'</small></span><i>'+b.bloom+'%</i>'+icon('ChevronRight',14)+'</button>'
 }).join('')+'</div>'
 html+='<p>'+(display.bloom>70?escape(display.name)+' is in full flower. ':display.bloom>30?'A few petals are opening along the walks. ':'The keepers have banked the seed under glass. ')+'Bees bring pollen between the walks. The keepers cross two healthy roses when both have set seed.</p>'
 html+=titleLine('Under glass')+stat('Cistern',g.water+'%')+stat('Seeds stored',g.beds.reduce((s,b)=>s+b.seed,0))+stat('New varieties',g.crosses)+stat('Cuttings for the chapel',g.cuttings)+stat('Creature visits',g.visits)
 if(g.lost)html+=stat('Failed plantings',g.lost)
 html+=item('good:herbs','Leaf','Cloister garden','Moonleaf for starlight elixir')+item('environment','Droplets','River and weather','Rain, drought and pollution')
 html+=log(t,g.stories,h)
 if(g.archive.length)html+=titleLine('The seed archive')+g.archive.slice(0,6).map(b=>stat(escape(b.name),b.seed+' seeds')).join('')
 return {title:escape(g.name),sub:'Island conservatory · Rose collection',html}
}
