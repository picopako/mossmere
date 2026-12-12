import './troupe.css'
import {ensureTroupe} from './troupe.js'

function bill(s,h){
  const a=s.play
  if(!a)return ''
  const stars=Array.from({length:33},(_,i)=>'<circle cx="'+(15+i*171%280)+'" cy="'+(17+i*41%74)+'" r="'+(.45+i%5*.19)+'" fill="#ecd293"/>').join('')
  const drape='<path d="M0 0H117Q96 44 36 59L47 112H0Z" fill="#622034"/><path d="M0 0H95Q73 41 29 56L37 112H14L20 56Q49 37 59 0Z" fill="#a43444"/><path d="M0 0H49Q38 34 15 54L22 112H0Z" fill="#bc4e49"/><path d="M0 6H116Q90 47 36 59L47 112M11 56L34 63" stroke="#daa65a" stroke-width="3" fill="none"/>'
  return '<div class="stage-bill"><svg viewBox="0 0 310 111" aria-hidden="true"><rect width="310" height="111" fill="#153249"/>'+stars+
    '<circle cx="154" cy="49" r="32" fill="#e9ac52" opacity=".15"/><circle cx="154" cy="49" r="26" stroke="#f3c979" fill="none"/><circle cx="154" cy="48" r="22" fill="#ffe1a2"/><path d="M0 90L52 80L111 94L153 72L178 88L218 60L259 89L310 94V111H0Z" fill="#376073"/><path d="M0 109L84 90L144 102L200 85L265 94V112H0Z" fill="#0c222d"/>'+
    '<path d="M105 54Q122 31 147 38L157 22L161 38L179 37L186 27L197 38L188 41L179 40L168 46Q163 56 145 49Q131 54 122 69Q125 54 138 46Q116 40 105 54" fill="#162535"/><path d="M118 58L122 47L137 40L144 42L127 49" fill="#b56b42"/>'+
    drape+'<g transform="translate(310 0) scale(-1 1)">'+drape+'</g></svg><div><small>'+h.escape(s.present?s.status:'Last performance')+'</small><b>'+h.escape(a.title)+'</b></div></div>'
}
export function troupePanel(t,id,h){
  const s=ensureTroupe(t),a=s.play
  const {titleLine,item,stat,escape,personLink,locate}=h
  const p=id=>t.people.find(q=>q.id===id)
  const actor=s.company.find(q=>String(q.id)===id)
  if(actor){
    let html='<p>'+escape(actor.habit)+'</p>'+stat('Applause',actor.applause)+stat('Stagecraft',actor.skill+'/100')
    const fans=actor.fans.map(p).filter(Boolean)
    if(fans.length)html+=titleLine('Familiar faces')+fans.map(q=>personLink(q,'An admirer in town')).join('')
    html+=titleLine('From the road')
    html+=actor.memories.map(m=>'<article class="d-note"><small>'+h.date(h.calendar(t,m.time))+' · '+m.votes+(m.votes===1?' vote':' votes')+'</small><b>'+escape(m.title)+'</b><p>Commissioned by '+escape(m.patronName)+'</p></article>').join('')||'<p>The company keeps a book of every performance.</p>'
    html+=item('troupe','Drama','Back to the company')
    return {title:escape(actor.name),sub:actor.role,html}
  }
  let html=bill(s,h)
  if(s.present)html+=locate('troupe',s.performing?'Watch the show':'Follow the wagon')
  else html+=stat('Expected back',h.date(h.calendar(t,s.next)))+stat('Travelling',s.status)
  if(a){
    html+='<p>'+escape(a.text)+'</p>'
    if(a.notes.length)html+='<div class="stage-notes">'+a.notes.map(n=>'<p>'+escape(n)+'</p>').join('')+'</div>'
    if(p(a.patronId))html+=personLink(p(a.patronId),'Patron of the play')
    if(a.eventId&&t.events.some(e=>e.id===a.eventId))html+=item('event:'+a.eventId,'BookOpen',escape(a.source),'From the chronicle')
    if(a.kind)html+=item('beast:'+a.kind,'PawPrint',escape(a.beast),'From the bestiary')
    if(!a.settled&&s.present)html+=stat('Overture · Last bow','16:00 · 20:00')
  }
  html+=titleLine('Behind the curtain')+s.company.map(b=>item('troupe:'+b.id,b.id===1?'Music':'Drama',escape(b.name),b.role+' · '+b.applause+(b.applause===1?' cheer':' cheers'))).join('')
  html+=stat('Carriage horse',escape(s.horse))+stat('Shows played',s.shows)+stat('Hat money',s.earnings+' gold')
  if(s.present&&a?.guests?.length)html+=titleLine('In the audience')+a.guests.map(i=>personLink(p(i),'At the market square')).join('')
  const past=s.history.filter(q=>q!==s.play&&q.performance!==s.play?.performance)
  if(past.length)html+=titleLine('Other playbills')+past.map(q=>'<article class="d-note"><small>'+h.date(h.calendar(t,q.day))+' · '+q.audience+' watched</small><b>'+escape(q.title)+'</b><p>'+escape(q.notes.at(-1)||q.text)+'</p></article>').join('')
  return {title:escape(s.name),sub:'Travelling theatre · '+s.status,html}
}
