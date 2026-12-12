// No new simulation clock or save fields. Construction draws only on
// irreversible town milestones and the people who have used a particular lot.
// A newly settled house begins at its own first hearth, even in an old town.
const rank=(score,a,b,c)=>Number(score>=a)+Number(score>=b)+Number(score>=c)
function lot(seed,id){
  let h=2166136261
  for(const c of seed+'|craft|'+id)h=Math.imul(h^c.charCodeAt(0),16777619)
  return h>>>0
}
export function architectureStage(t,b){
  const h=lot(t.seed,b.id)
  if(b.type==='cottage'||b.type==='cottages'){
    const r=t.indoors?.rooms?.[b.id]
    if(!r)return 0
    const use=(r.meals||0)+2*(r.guests||0)+3*(r.lessons||0)+4*(r.stories||0)+3*(r.friendships||0)
    return rank(use,4+h%6,15+(h>>>5)%8,35+(h>>>10)%19)
  }
  if(b.type==='ruins')return rank(t.depths?.visits||0,9,46,124)
  const lots=Math.max(0,t.buildings.length-15)
  const work=Math.floor(t.time)*.72+3*lots+(b.level-1)*7
  return Math.max(Math.min(3,b.level-1),rank(work,7+h%9,25+(h>>>6)%14,68+(h>>>11)%24))
}
