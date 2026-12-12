// Homes share a finite town bed allowance. The founding houses are larger
// than the cottages built later. Friends can tip a close choice of lodging.
const homes=t=>t.buildings.filter(b=>b.id==='cottages'||b.type==='cottage')
const beds=b=>b.id.startsWith('cottage-')?4:7
const vacancy=(t,b)=>beds(b)-t.people.filter(p=>p.homeId===b.id).length
export function lodging(t,friend,exclude){
  const available=homes(t).filter(b=>b.id!==exclude)
  const value=b=>vacancy(t,b)+(friend?.homeId===b.id?1.15:0)
  return available.sort((a,b)=>value(b)-value(a))[0]
}

// If several families share an overfull house, take the first voluntary
// move that fits a vacant room. Partners and dependent children move together.
export function rehouse(t,record){
  const homesById=new Map(homes(t).map(b=>[b.id,{b,people:[]}]))
  for(const p of t.people)homesById.get(p.homeId)?.people.push(p)
  const from=[...homesById.values()].sort((a,b)=>b.people.length-a.people.length)[0]
  if(!from||from.people.length<=8)return
  const link=(a,b,kind)=>a.relations.some(r=>r.id===b.id&&r.type===kind)
  const grown=from.people.filter(p=>p.age>=18).sort((a,b)=>b.id-a.id)
  for(const p of grown){
    const pair=grown.filter(q=>q===p||link(p,q,'Spouse')||link(p,q,'Sweetheart'))
    const dependents=from.people.filter(q=>q.age<18&&pair.some(a=>link(q,a,'Parent')))
    const group=pair.concat(dependents)
    if(grown.length===pair.length&&group.length<from.people.length)continue
    const friend=t.people.find(q=>q.homeId!==p.homeId&&link(p,q,'Friend'))
    const dest=lodging(t,friend,p.homeId)
    if(!dest||vacancy(t,dest)<group.length)continue
    for(const member of group)member.homeId=dest.id
    const text=p.name+(group.length>1?' and family':'')+' moved from '+from.b.name+' to '+dest.name+'. '+
      (friend?.homeId===dest.id?friend.name+' made room for them.':'There is room at the old kitchen table again.')
    record(t,'society','Room to move',text,dest.id,p.id,{otherId:pair[1]?.id??null,oldHome:from.b.id})
    return group
  }
}
