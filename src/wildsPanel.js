import {ensureWilds,wetlands} from './wilds.js'
import './wilds.css'

const count=(n,label)=>n+' '+label+(n===1?'':'s')
const phase=(f,b)=>b.id===f.leadId?'Flock leader':b.age<3?'Hatchling':b.age<9?'Nestling':b.age<17?'Fledgling':'Adult'
const present=(t,id)=>t.people.find(p=>p.id===id)
const site=(f)=>wetlands[f.site].name
const stamp=(t,h,time)=>h.date(h.calendar(t,time))
const chickHabits=[
  ['Sleeps with one foot tucked under a wing.','Practises wingbeats on the rim of the nest.'],
  ['Pipes twice at the first hint of a shadow.','Stalks little wavelets as if they were minnows.'],
  ['Tucks its head beneath the nearest warm wing.','Tries to balance on a floating lily pad.'],
  ['Nibbles the loose ends of the nest lining.','Brings small shells back to the nest.'],
  ['Falls quiet at the sound of a familiar call.','Follows the adults through ankle-deep water.']
]

// A narrow field-journal illustration. Wing tones, crest, size and the clutch
// reflect the named individuals in the miniature, including newly hatched birds.
function vignette(f,solo=null){
  const crane=f.id==='reeds',tone=crane?'#eabe79':'#8bd0d2'
  const birds=solo?[solo]:f.members
  function profile(b,i){
    const young=b.age<9,body=young?'#c9aa71':crane?'#ffeed1':'#95c1c5',under=young?'#836746':crane?'#4b4245':'#33586b'
    const dx=solo?145:[89,211,147,174,121][i],dy=solo?94:[88,96,97,93,88][i]
    const k=(solo?1.11:young?.43:i<2?i?.76:.96:.53)*b.scale,mark=b.pigment
    const crown=crane?'M14-62q-10-18-8-18q4 12 10 17M16-61q1-17 3-19v18M19-62l8-15-5 16Z':'M16-60Q-9-69-26-58Q-8-64 14-57M18-59Q-9-57-18-51Q1-56 18-55'
    return `<g transform="translate(${dx} ${dy}) scale(${i===1?-k:k} ${k})" stroke-linecap="round" stroke-linejoin="round">
      <path fill="none" d="M-4-22l3 12-4 9h6m2-20L7-11 10 0h4" stroke="#c59d62" stroke-width="1.2"/>
      <path d="M-32-29Q-9-38 10-31L16-22Q0-12-14-21Z" fill="${under}"/>
      <path d="M10-22C37-33-4-54 17-59" fill="none" stroke="${crane&&!young?'#283943':body}" stroke-width="5.3"/>
      <path d="M9-22C30-33-7-56 18-60" fill="none" stroke="${body}" stroke-width="1.1"/>
      <path d="M4-22Q6-17 13-21C26-33-3-39-20-29Q-7-19 4-22" fill="${body}"/>
      <path d="M8-32q-8-6-37 2q14-1 22 2L-24-27Q-9-17 3-23L-7-22Q8-18 11-26" fill="${body}"/>
      <path d="M5-30Q-11-25-32-29M8-28Q-10-23-26-25M8-26Q-7-21-19-22" stroke="${under}" stroke-width="1" fill="none"/>
      <path d="M5-33Q-9-34-34-28Q-10-33 4-31M2-32Q-22-35-37-26" fill="${mark}" stroke="${mark}" stroke-width=".9"/>
      <path d="M19-58L39-54 20-56Z" fill="#efba5e"/>
      ${young?'':'<path d="'+crown+'" fill="'+mark+'" stroke="'+mark+'" stroke-width=".9"/>'}
      <ellipse cx="18" cy="-59" rx="5.5" ry="3.9" fill="${body}"/><path d="M13-61q4-6 10 0" fill="${mark}"/>
      <circle cx="20" cy="-59" r="1.3" fill="#122733"/>
    </g>`
  }
  let reeds=''
  for(const side of [0,1]){
    reeds+='<g transform="translate('+(side?300:0)+' 0) scale('+(side?-1:1)+' 1)">'
    for(let i=0;i<17;i++){
      const x=i*3.1,y=42+Math.round(34*(.5+.5*Math.cos(i*5.71)))+i*1.1,dx=Math.round(7*Math.sin(i*3.72))
      reeds+='<path stroke="'+(i%3===0?'#8ba07b':'#4c786b')+'" stroke-width="1" fill="none" d="M'+x+' 104Q'+(x+dx-3)+' '+(y+14)+' '+(x+dx)+' '+y+'"/>'
      if(i%3===0)reeds+='<rect x="'+(x+dx-1.5)+'" y="'+(y-8)+'" width="3" height="10" rx="2" fill="#bd955c"/>'
    }
    reeds+='</g>'
  }
  return `<svg class="marsh-art" viewBox="0 0 300 111" aria-hidden="true">
    <rect width="300" height="111" fill="${crane?'#303b39':'#1c3540'}"/>
    <circle cx="150" cy="47" r="43" fill="${tone}" opacity=".055"/><circle cx="150" cy="47" r="30" fill="${tone}" opacity=".08"/>
    <circle cx="150" cy="47" r="20" fill="${tone}" opacity=".83"/>
    <path d="M0 52Q23 38 57 49Q90 64 115 55T161 55T220 49T300 41V104H0Z" fill="#395454"/>
    <path d="M0 73L25 61L59 65Q89 73 120 67Q151 58 205 69Q268 63 300 52V109H0Z" fill="#253f40"/>
    <path d="M0 76Q81 82 151 73T300 72V111H0Z" fill="#163339"/>
    <path d="M19 84h42m22 0h39m10-4h28m25 1h44m12 5h46M28 96h30m61 0h53m24 7h39M98 105h62m-11-21h15m56 8h39" fill="none" stroke="#87b5ab" stroke-width=".7" opacity=".71"/>
    <path d="M136 74h22m-17 4h27m-35 4h21m-12 3h15" stroke="${tone}" opacity=".73"/>
    ${!solo&&f.eggs?`<g transform="translate(${birds.length>2?170:148} 90)">
      <ellipse cx="${f.eggs===2?-3:0}" cy="-3" rx="3.1" ry="4.4" fill="#b2d7d1"/>
      ${f.eggs===2?'<ellipse cx="4" cy="-3" rx="3" ry="4" fill="#ebdebc"/>':''}
      <path d="M-15-3Q-1 0 15-3Q11 4 0 4Q-10 4-15-3" fill="#955d34"/>
      <path d="M-16-4Q-1 2 15-3M-13-2L7 4M-4 4L13-3" fill="none" stroke="#e3bd75" stroke-width="1.1"/>
    </g>`:''}
    ${birds.map(profile).join('')}${reeds}
    <path d="M40 99h72m-26 3h38m45-2h64m-68 7h43" stroke="${tone}" stroke-width=".8" opacity=".62"/>
    </svg>`
}
function histories(t,rows,h){
  return rows.map(e=>'<div class="marsh-entry"><small>'+stamp(t,h,e.time)+'</small><strong>'+h.escape(e.title)+'</strong><p>'+h.escape(e.text)+'</p>'+
    (e.wildMonster?h.item('beast:'+e.wildMonster,'PawPrint',h.escape(e.wildName),'Encountered at '+wetlands[e.site].name):'')+'</div>').join('')
}
function measure(label,v,color){
  return '<div class="marsh-level"><span>'+label+'</span><meter min="0" max="100" style="--tone:'+color+'" value="'+v+'"></meter><b>'+Math.round(v)+'%</b></div>'
}
function chart(f){
  if(f.trace.length<3)return ''
  return '<div class="marsh-spark">'+f.trace.map(p=>'<span style="height:'+Math.max(4,p.condition)+'%;--tone:'+(p.condition>55?'#8bbdb1':'#d3a86b')+'" data-tip="'+p.condition+'% condition · '+count(p.n,'bird')+' at '+wetlands[p.site].name+'"></span>').join('')+'</div><div class="marsh-span"><small>'+f.trace.length+' dawns ago</small><small>Most recent</small></div>'
}
const state=f=>f.eggs?count(f.eggs,'egg')+' in the nest':f.members.some(b=>b.age<9)?'Raising chicks':'All flying'
const route=f=>'herd:'+f.id
function memberCard(t,f,b,h){
  const keeper=present(t,f.keeperId)
  const habit=b.age<9?chickHabits[b.markings][b.age<3?0:1]:b.habit
  let html=vignette(f,b)+'<p class="quote">'+h.escape(habit)+'</p>'
  html+=h.locate(route(f),'Find '+h.escape(b.name))+
    h.stat('Age',b.age===0?'Hatched today':count(b.age,'day'))+h.stat('Family',h.escape(f.name))
  if(b.parents.length)html+=h.stat('Parents',b.parents.map(h.escape).join(' &amp; '))
  else html+=h.stat('Origin',h.escape(b.source))
  html+=h.stat('Plumage','<span class="marsh-feather" style="--tone:'+b.pigment+'"></span>'+['Mottled','Speckled','Flecked','Spotted','Dappled'][b.markings])
  if(keeper)html+=h.titleLine('A familiar face')+h.personLink(keeper,b.trust>=70?'Trusted keeper':b.trust>40?'Recognises the sound of their steps':'Keeps a little distance')+measure('Trust',b.trust,'#b6c995')
  html+=h.item(route(f),'Bird',h.escape(f.name),site(f))+h.item('wilds','Leaf','All wetland families')
  return {title:h.escape(b.name),sub:f.species+' · '+phase(f,b),html}
}
export function wildsPanel(t,id,h,view='wilds'){
  const w=ensureWilds(t),{titleLine,item,stat,escape,icon,locate,personLink}=h
  const f=w.families.find(g=>g.id===id||g.members.some(b=>b.id===id))
  if(view!=='herd'||!f){
    let html=w.families.map(g=>'<button class="marsh-card" data-act="'+route(g)+'">'+vignette(g)+
      '<span class="marsh-title"><span>'+escape(g.name)+'<small>'+g.species+' · '+count(g.members.length,'bird')+'</small></span>'+icon('ChevronRight',17)+'</span>'+
      '<span class="marsh-detail">'+escape(g.activity)+'<small>'+site(g)+' · '+state(g)+'</small></span></button>').join('')
    html+=titleLine('Across the valley')+stat('Birds hatched',w.families.reduce((n,g)=>n+g.hatched,0))+stat('Reached flight age',w.families.reduce((n,g)=>n+g.fledged,0))
    html+=item('environment','Leaf','River &amp; woodland','Fish stocks, water quality and the weir')+item('port','Anchor','Harbour','Fishing grounds and ships')
    html+=titleLine('Recent sightings')+histories(t,w.history.slice(0,5),h)
    return {title:'Wetland families',sub:count(w.families.reduce((n,g)=>n+g.members.length,0),'bird')+' · Two nesting grounds',html}
  }
  const bird=f.members.find(b=>b.id===id)
  if(bird)return memberCard(t,f,bird,h)
  const keeper=present(t,f.keeperId)
  let html=vignette(f)+'<div class="activity">'+icon('Bird',16)+escape(f.activity)+'</div>'+locate(route(f),'Follow the flock')
  html+=stat('Nesting ground',site(f))+stat('Young',state(f))
  if(f.eggs)html+=stat('Expected to hatch',stamp(t,h,Math.ceil(f.due+1/12-1e-7)-1/12))
  html+=titleLine('In this family')
  for(const m of f.members)html+=item('herd:'+m.id,'Bird','<i class="marsh-feather" style="--tone:'+m.pigment+'"></i>'+escape(m.name),phase(f,m)+' · '+(m.age?count(m.age,'day'):'Hatched today'))
  html+=titleLine('Life on the water')+measure('Condition',f.condition,'#aacc95')+measure('Food supply',f.food,'#e1bc72')+measure('Shelter',f.shore,'#89bbca')+chart(f)
  html+='<p>'+(f.id==='reeds'?'Cranes glean snails and seeds along wooded banks. They scatter seeds in their droppings, helping the woodland grow.':'Herons compete with fishers for shoals. When they come to trust their keeper, their calls can guide the fishing boats to a catch.')+'</p>'
  html+=stat('Nestlings hatched',f.hatched)+stat('Taken by predators',f.lost)+stat('Pollution filtered',f.cleaned.toFixed(1)+' points')+stat('Migrations',f.journeys)
  if(f.journeys)html+='<p>'+escape(f.reason)+'</p>'
  if(keeper)html+=titleLine('Keeper of the reeds')+personLink(keeper,keeper.job+' · '+count(f.sightings,'visit'))+measure('Flock trust',f.trust,'#b6c995')+stat('Nests defended',f.protections)
  html+=titleLine('Field notes')+histories(t,f.log.slice(0,7),h)
  html+=item('wilds','Leaf','All wetland families')+item('environment','Droplets','River &amp; woodland')
  return {title:escape(f.name),sub:f.species+' · '+count(f.members.length,'bird'),html}
}
