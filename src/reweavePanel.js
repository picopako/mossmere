import {memoryCode} from './memories.js'
import {repairStages,ornamentTitle} from './reweave.js'

const symbols=['Flame','Hammer','House','Crown']
const label=r=>r.stage===3?ornamentTitle(r.mark):repairStages[r.stage]
export function repairLink(t,b,h){
  const r=t.repairs?.sites[b?.id]
  return r?h.item('repairs:'+r.id,symbols[r.stage],repairStages[r.stage],r.stage===3?'The builders left '+ornamentTitle(r.mark):h.escape(r.masterName)+' · '+Math.floor(100*r.work/r.goal)+'%'):''
}
export function repairsPanel(t,id,h){
  const {item,titleLine,stat,escape,locate,date,calendar,personLink}=h,d=t.repairs
  const r=d.sites[id]
  const list=Object.values(d.sites).sort((a,b)=>Number(a.stage===3)-Number(b.stage===3)||b.struck-a.struck)
  const active=list.filter(row=>row.stage<3)
  const building=key=>t.buildings.find(b=>b.id===key)
  const link=row=>item('repairs:'+row.id,symbols[row.stage],escape(building(row.id).name),escape(row.source)+' · '+label(row))
  const watch=['See the damage','Watch the hoist','Watch the tilers','See the new roof']
  const parts=entries=>entries.map(row=>{
    const play=memoryCode(t,row.time)?item('roofMemory:'+row.buildingId+':'+row.id,'Hourglass',watch[row.stage]):''
    return '<article class="d-note gl-note"><small>'+date(calendar(t,row.time))+'</small><b>'+escape(row.title)+'</b><p>'+escape(row.text)+'</p>'+play+'</article>'
  }).join('')
  if(!r){
    let html=stat('Roofs under repair',active.length)+stat('Buildings struck',list.length)+stat('Repairs completed',d.finished)
    if(active.length)html+=titleLine('The builders at work')+active.map(link).join('')
    if(list.length>active.length)html+=titleLine('Marks on the skyline')+list.filter(row=>row.stage===3).map(link).join('')
    if(!list.length)html+='<p>No roofs have been hit. After a raid or a siege, look for a plume of smoke and a carpenter’s hoist. The household will keep a memento of the attack.</p>'
    html+=item('saga:rebuild','BookOpen','The roof builders','Watch a raid and its aftermath in Mossmere')
    return {title:'The roof builders',sub:escape(t.name)+' · Raids and sieges',html}
  }
  const b=building(id)
  let html=locate('building:'+id,r.stage===3?'See the new roof':'Find the work site')+stat('Last attack',escape(r.source))+stat('Times struck',r.hits)
  if(r.stage!==3){
    const pct=Math.floor(100*r.work/r.goal)
    html+=stat('Work completed',pct+'%')+'<progress aria-label="Repairs" max="100" value="'+pct+'"></progress><p>'+r.hold+'. After the rafters are secure the crew will raise '+ornamentTitle(r.mark)+'.</p>'
    html+='<p>Storms halt the work. When timber or ore runs low, the crew must salvage wood or straighten old nails.</p>'
  }else html+=stat('New addition',ornamentTitle(r.mark))+stat('Repairs completed',r.finished)
  for(const [pid,role] of [[r.master,'Master builder'],[r.owner,'Commissioned the work']]){
    const p=t.people.find(row=>row.id===pid)
    if(p)html+=personLink(p,role)
  }
  html+=titleLine('The work book')+parts(r.notes)
  if(r.patches.length>(r.stage===3?1:0))html+=titleLine('Previous dedications')+r.patches.slice(0,r.stage===3?-1:undefined).reverse().map(q=>stat(date(calendar(t,q.time)),escape(q.masterName)+' · '+ornamentTitle(q.mark))).join('')
  html+=item('building:'+id,'House',escape(b.name),'Building history')+item('repairs','Hammer','All repairs')
  return {title:escape(b.name),sub:'Roof builders · '+repairStages[r.stage],html}
}
