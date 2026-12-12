// The pair must belong to the recorded event. A link can choose a date
// and lens, but cannot cast arbitrary people in a wedding.
export const recollections={
 'Wedding bells':'vows',
 'A love that lasts':'orchard',
 'Old rivals make peace':'bread',
 'The song of the mill':'verse',
 'A budding romance':'ribbons',
 'A first spell':'wave'
}
export function setFor(row){
 if(!row?.personId||!row.otherId||row.personId===row.otherId||!Object.hasOwn(recollections,row.title))return null
 if(row.title==='A love that lasts')return /apple tree/.test(row.text)?'orchard':/danced/.test(row.text)?'dance':'vows'
 if(row.title==='Old rivals make peace'&&!/loaf/.test(row.text))return null
 if(row.title==='A first spell'&&!/wave rose from a cup/.test(row.text))return null
 return recollections[row.title]
}
export function castFor(t,treeId){
 if(treeId){
  const tree=t.orchard?.trees.find(b=>b.id===treeId)
  const row=tree?.history.find(e=>e.kind==='gift'&&t.time>=e.time-1e-8&&t.time-e.time<1/12)
  if(!row)return null
  const cast=[row.personId,row.otherId].map(id=>t.people.find(p=>p.id===id))
  return cast.every(Boolean)?{row,cast,kind:'basket',species:tree.species}:null
 }
 const row=t.events.find(e=>t.time>=e.time-1e-8&&t.time-e.time<1/12&&setFor(e))
 if(!row)return null
 const cast=[row.personId,row.otherId].map(id=>t.people.find(p=>p.id===id))
 if(cast.some(p=>!p))return null
 return {row,cast,kind:setFor(row)}
}
