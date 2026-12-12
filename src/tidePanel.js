import {treasures,delivered} from './tideVault.js'
import {seaPlan,stageNames,islands} from './soundings.js'

const inventory=t=>seaPlan(t.seed).sites.filter(s=>delivered(t,s.id)).sort((a,b)=>t.soundings.sites[b.id].treasure.deliveredAt-t.soundings.sites[a.id].treasure.deliveredAt)

export function vaultHeading({icon}){
  return `<button class="outside" data-act="surface">${icon('ArrowLeft',17)}Town</button>
    <button data-act="collection" class="choose-room">${icon('Gem',19)}<span>The Tide Vault</span>${icon('ChevronDown',14)}</button>
    <button data-act="dive" data-tip="Sail the Sunless Sea" aria-label="Sail the Sunless Sea">${icon('Ship',18)}</button>`
}
export function vaultLife(t,{icon,escape}){
  const list=inventory(t)
  return `<button class="room-title" data-act="collection">${icon('BookOpen',17)}<span>Keeper’s ledger</span>${icon('ChevronRight',14)}<i>${list.length} / ${seaPlan(t.seed).sites.length}</i></button>
  <div class="room-names">${list.slice(0,3).map(s=>`<button data-act="treasure:${s.id}">${icon(treasures[s.id][1],17)}<span><b>${treasures[s.id][0]}</b><small>${escape(s.name)}</small></span>${icon('ChevronRight',14)}</button>`).join('')||'<p>Empty plinths await the ferry.</p>'}</div>
  <button class="floor-switch" data-act="dive">${icon('Ship',16)}Sail the Sunless Sea</button>`
}
export function vaultPanel(t,id,h,view){
  const {item,titleLine,escape,date,calendar,stat}=h
  const {sites}=seaPlan(t.seed),d=t.soundings,record=d.sites[id],list=inventory(t)
  const site=sites.find(s=>s.id===id)
  const journal=item('collection','BookOpen','Keeper’s ledger',list.length+' of '+sites.length+' settings filled')
  let title='The Tide Vault',sub='Highkeep · Keeper’s ledger',html=''
  if(view==='treasure'&&site){
    const find=record.treasure
    title=delivered(t,id)?treasures[id][0]:'The empty setting'
    sub=escape(site.name)+' · '+stageNames[record.stage]
    if(find){
      const who=d.crew[find.who]
      html=stat('Raised',date(calendar(t,find.time)))+stat('Delivered',delivered(t,id)?date(calendar(t,find.deliveredAt)):'On board')
      html+='<p>'+escape(who.name)+' recovered '+escape(find.name)+' on a voyage to '+escape(site.name)+'.</p>'
      html+=item('soundings:hand-'+who.id,'UsersRound',escape(who.name),'Read the finder’s story')
    }else html='<p>The keeper has left this setting bare. The crew must '+escape(islands[id].task)+' before the treasure can be brought home.</p>'
    html+=item('isle:'+id,'MapPinned',escape(site.name),'Visit the island')+journal
  }else{
    const row=s=>item('treasure:'+s.id,treasures[s.id][1],delivered(t,s.id)?treasures[s.id][0]:escape(s.name),delivered(t,s.id)?escape(s.name):d.sites[s.id].treasure?'Aboard '+escape(d.ship):stageNames[d.sites[s.id].stage])
    html=stat('Settings filled',list.length+' / '+sites.length)+item('vault','Gem','View the gallery','Inspect the collection in 3D')
    if(list.length)html+=titleLine('Home from the deep')+list.map(row).join('')
    if(list.length<sites.length)html+=titleLine('Awaiting the ferry')+sites.filter(s=>!delivered(t,s.id)).map(row).join('')
  }
  html+=item('soundings','Map','Chart of the sea',escape(d.ship))+item('timelapse:vault','Hourglass','Watch the collection grow')
  return {title,sub,html}
}
