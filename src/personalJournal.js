// A single resident's recent history, assembled from the public chronicle,
// attributed commissions, living memory, witnesses and private room journals.
// Keep the original records as the source of truth when names or jobs change.
export function entriesFor(t,id){
  const rows=[],seen=new Set()
  const involved=e=>e.personId===id||e.otherId===id
  function add(time,icon,title,text,route,label,room){
    if(time<0||time>t.time||!text||seen.has(text))return
    seen.add(text)
    rows.push({time,icon,title,text,route,label,room})
  }
  for(const e of t.indoors.history.filter(involved)){
    const b=t.buildings.find(b=>b.id===e.buildingId)
    if(b)add(e.time,'House',e.title,e.text,'room:'+b.id,b.name,b.id)
  }
  for(const s of [...t.lives.active,...t.lives.history].filter(involved)){
    for(const line of s.log)add(line.time,'BookHeart',s.title,line.text,'lives:'+s.id,'Read this story')
  }
  for(const d of t.workshops.delivery){
    const maker=d.makerId===id
    if(!maker&&d.personId!==id)continue
    const whom=maker?'For '+d.customer:'Made by '+d.makerName
    const pay=maker&&d.wage?' Earned '+d.wage+' gold.':''
    add(d.time,'Hammer',d.title,whom+'. '+d.detail+pay,'good:'+d.good,'Workshop ledger')
  }
  for(const f of t.festivals.past){
    const prize=f.prize?.makerId===id
    if(!prize&&!f.hosts.includes(id)&&!f.witnesses?.includes(id))continue
    const text=prize?'Won the guild ribbon for “'+f.prize.title+'”, made for '+f.prize.customer+'.':f.outcome||f.notes[0]||f.text
    add(f.day+.5,'Flower2',f.name,text,'festivals:'+f.id,prize?'Guild ribbon':f.hosts.includes(id)?'Hosted this celebration':'Attended this celebration')
  }
  for(const e of (t.garden?.stories||[]).filter(involved)){
    add(e.time,'Flower2',e.title,e.text,'garden:'+e.bed,'Garden journal')
  }
  for(const e of (t.aerie?.history||[]).filter(involved)){
    const current=t.aerie.drakes.find(d=>d.id===e.aerieId)
    add(e.time,'Feather',e.title,e.text,current?.name===e.drakeName?'aerie:'+e.aerieId:'aerie','Flight journal')
  }
  for(const play of [t.troupe?.play,...(t.troupe?.history||[])]){
    if(!play?.settled||play.cancelled||!play.guests.includes(id)||!play.notes.length)continue
    const author=play.patronId===id
    const note=author?'Commissioned a play for the square. ':'Went to see the travelling players. '
    add(play.day+.5,'Drama',play.title,note+play.notes[0],'troupe','Travelling theatre')
  }
  for(const e of t.events.filter(involved)){
    add(e.time,'BookOpen',e.title,e.text,'event:'+e.id,'Town chronicle')
  }
  const p=t.people.find(p=>p.id===id)
  for(const m of p?.lore?.memories||[]){
    add(m.time,'Sparkles','A personal memory',m.text,m.kind?'beast:'+m.kind:'legends:magic',m.kind?'Bestiary':'Magic in town')
  }
  return rows.sort((a,b)=>b.time-a.time).slice(0,24)
}
