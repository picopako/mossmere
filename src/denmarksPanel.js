const place={river:'Riverbank',forest:'Deep woods',streets:'Lower lanes',ruins:'Fallen arches',quarry:'Stone terraces',orchard:'Old orchard'}
const icon={friendly:'Heart',active:'PawPrint',raided:'ShieldAlert',quiet:'Leaf'}
export function denLinks(t,h,world){
  const list=world.denmarks.records
  const living=list.filter(r=>r.stage<3)
  return h.item('dens','PawPrint','Lairs & clearings',living.length?living.length+' recent · '+h.escape(living[0].title):list.length?list.length+(list.length===1?' enchanted clearing':' enchanted clearings'):'Waiting for the first creature')
}
export function denPanel(t,id,h,view,world){
  const {item,stat,escape,locate,titleLine,personLink}=h
  const records=world.denmarks.records
  const row=records.find(v=>v.id===id)
  const link=r=>item('den:'+r.id,r.stage>1?'Flower2':icon[r.state],escape(r.title),place[r.id]+' · '+r.phase)
  if(!row||view==='dens'){
    const html='<p>Each creature leaves a shelter shaped by its own habits. A truce brings flowers sooner. After a raid, the watch fences off the damage.</p>'+
      records.map(link).join('')+(records.length?'':'<p>There are no tracks yet. Watch for the first creature at the edge of the valley.</p>')+
      item('legends','BookOpen','The bestiary')+item('environment','Leaf','River and woodland')
    return {title:'Lairs &amp; clearings',sub:escape(t.name)+' · Field notes',html}
  }
  const {c,creature,phase,stage,age,current}=row
  let html='<p>'+escape(row.detail)+'</p>'+locate('den:'+id,'Find the clearing')
  html+=stat('Visitor',escape(creature.speciesName))+stat('Visits',c.visits)+stat('Truces',c.peace)+stat('Raids',c.raids)
  if(!current){
    const days=Math.floor(age)
    html+=stat('Since departure',days===0?'Today':days===1?'1 day':days+' days')
    if(stage<3){
      const wait=Math.ceil((stage===1?row.rest:row.recovery)-age)
      html+=stat(stage===1?'First wildflowers':'Full regrowth',wait===1?'Within a day':'In about '+wait+' days')
    }
  }
  const friend=t.people.find(p=>p.id===c.friendId)
  const witnesses=[...new Set(c.history.map(r=>r.id))].map(n=>t.people.find(p=>p.id===n)).filter(p=>p&&p!==friend)
  if(friend||witnesses.length){
    html+=titleLine('People who remember')
    if(friend)html+=personLink(friend,'Made peace with '+escape(c.name))
    for(const p of witnesses.slice(0,3)){
      const bond=p.lore?.bonds?.[c.kind]
      html+=personLink(p,bond?.score<0?'Distrusts this species':bond?.score>0?'Fond of this species':'A witness')
    }
  }
  if(c.history.length)html+=titleLine('Field notes')+c.history.slice(0,3).map(e=>'<p class="quote">'+escape(e.text)+'</p>').join('')
  if(current)html+=item('monster','LocateFixed','Follow '+escape(c.name),escape(t.monster.activity))
  html+=item('beast:'+c.kind,'BookOpen',escape(creature.speciesName),'Bestiary')+item('dens','Leaf','Other clearings')
  return {title:escape(row.title),sub:place[id]+' · '+phase,html}
}
