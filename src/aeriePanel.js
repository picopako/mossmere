import {ensureAerie} from './aerie.js'
import './aerie.css'
const hex=n=>'#'+n.toString(16).padStart(6,'0')
const age=d=>d.age<0?'Hatches in '+Math.abs(d.age)+(d.age===-1?' day':' days'):d.age===0?'Hatched today':d.age+(d.age===1?' day old':' days old')
function plate(d){
  const [,dark,mid,tip,pale,ink]=d.palette.map(hex)
  const ribs='M-10-2Q-26-13-63-27Q-88-46-130-21M-63-27L-97-2M-63-27L-66 14M-63-27L-41 13M-63-27L-13 21'
  const wing='<path d="M-8 1Q-23-11-37-9L-61-30Q-95-46-132-21Q-107-23-97-2Q-78-9-66 14Q-54 3-41 13Q-20 4-13 21Z" fill="'+mid+'" stroke="'+tip+'" stroke-width=".9"/><path d="'+ribs+'" stroke="'+ink+'" fill="none" stroke-width="2"/><path d="M-18 10L-41 3L-57 4L-66 1L-76-2L-95-12L-110-20" fill="none" stroke="'+pale+'" stroke-width="1.4"/><path d="M-37-9L-61-30Q-93-43-129-22" stroke="'+pale+'" stroke-width="1.8" fill="none"/>'
  let stars=''
  for(let i=0;i<34;i++)stars+='<circle cx="'+(13*i*i%315)+'" cy="'+((73*i)%97)+'" r="'+(i%3*.37+.23)+'"/>'
  return '<svg class="aerie-art" viewBox="0 0 320 105" aria-hidden="true"><path d="M0 0H320V105H0Z" fill="#1b2931"/><circle fill="'+tip+'" opacity=".11" cx="158" cy="54" r="51"/><circle fill="none" stroke="'+pale+'" opacity=".44" cx="158" cy="54" r="44"/><g fill="'+pale+'">'+stars+'</g><g transform="translate(159 49) rotate(-8)">'+wing+'<g transform="scale(-1 1)">'+wing+'</g><path d="M-4-16 L-10-28L-3-23L0-35L3-23L10-28L4-16C13-3 9 12 3 21Q-2 36 24 42C-9 40-5 24-8 12Q-13-6-4-16Z" stroke="'+pale+'" stroke-width="1.2" fill="'+dark+'"/><path d="M0-16L-5 -4L0 5L5-4Z" fill="'+pale+'"/></g></svg>'
}
function history(t,rows,h){
  return rows.slice(0,7).map(row=>'<article class="d-note"><small>'+h.date(h.calendar(t,row.time))+'</small><b>'+h.escape(row.title)+'</b><p>'+h.escape(row.text)+'</p></article>').join('')
}
const bar=(label,n,color)=>'<div class="aerie-stat"><span>'+label+'</span><span>'+Math.round(n)+'</span></div><div class="aerie-bar"><i style="width:'+n+'%;background:'+color+'"></i></div>'
export function aeriePanel(t,id,h){
  const a=ensureAerie(t),d=a.drakes.find(o=>o.id===id)
  const {escape,stat,titleLine,item,personLink,locate}=h
  if(!d){
    const lead=a.drakes.find(x=>x.airborne)||a.drakes[0]
    let html=plate(lead)+locate('aerie:spire','Visit the spire')+titleLine('The brood')
    for(const x of a.drakes){
      const color=hex(x.palette[3])
      html+=item('aerie:'+x.id,x.age<0?'Gem':'Wind','<span class="aerie-ring" style="border-color:'+color+'"></span>'+escape(x.age<0?'A mottled egg':x.name),escape(x.activity)+(x.mounted?' · '+escape(x.riderName):''))
    }
    html+=titleLine('On the eastern ridge')+stat('Patrol hours',a.patrols*2)+stat('Threats intercepted',a.defences)+stat('Visitors escorted',a.escorts||0)+stat('Rescues at sea',a.rescues)+stat('Hatched · Fledged',a.hatches+' · '+a.fledged)
    if(a.partings.length)html+=titleLine('Beyond the pass')+a.partings.slice(0,4).map(row=>stat(escape(row.name),h.date(h.calendar(t,row.time)))).join('')
    html+=titleLine('Flight journal')+history(t,a.history,h)
    return {title:escape(a.name),sub:escape(a.family)+' · The high aerie',html}
  }
  const rider=t.people.find(p=>p.id===d.riderId)
  let html=(d.age>=0?plate(d):'')+'<div class="activity">'+h.icon('Wind',16)+escape(d.activity)+'</div>'+locate('aerie:'+d.id,d.age<0?'Visit the egg':(d.airborne?'Fly with ':'Find ')+escape(d.name))
  if(d.age>=0)html+='<p>'+escape(d.trait)+'</p>'+stat('Temperament',d.temperament)+stat('Wing colour',d.palette[0])+stat('Adult wingspan',d.span.toFixed(2)+' m')
  if(d.parents.length)html+=stat('Parents',d.parents.map(escape).join(' &amp; '))
  if(rider){
    html+=titleLine(d.mounted?'In the saddle':'Bonded rider')+personLink(rider,rider.job+' · '+rider.trait)+bar('Trust',d.bond,'#dda870')+bar('Flying skill',d.skill,'#9ac89d')+bar('Stamina',d.energy,'#75c9ce')
    html+=stat('Flights · Interceptions',d.flights+' · '+d.defences)
  }
  html+=item('aerie','Tower',escape(a.name),'Return to the family')
  const recent=a.history.filter(e=>e.aerieId===id&&(!e.drakeName||e.drakeName===d.name))
  if(recent.length)html+=titleLine('Flight journal')+history(t,recent,h)
  return {title:d.age<0?'A mottled egg':escape(d.name),sub:escape(a.family)+' · '+age(d),html}
}
