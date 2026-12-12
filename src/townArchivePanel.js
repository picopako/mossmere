import {canExportTown,downloadTown,importTown} from './townArchive.js'
import './townArchive.css'

export function archivePanel(game,{icon,escape}){
  const {town:t,visiting}=game,ready=canExportTown(t)
  const html=`<div class="town-transfer">
    <div class="archive-town">
      <span class="archive-mark">${icon('Castle',24)}</span>
      <div><strong>${escape(t.name)}</strong><small>Seed <bdi>${escape(t.seed)}</bdi></small></div>
      <span class="archive-type">${visiting?'Replay':'Current town'}</span>
    </div>
    <p>Take your town’s people, buildings and history to another browser or address. Bookmarks and saved views stay here.</p>
    <button type="button" class="primary" id="archive-download" ${ready?'':'disabled'}>${icon('ArrowDownToLine',18)}Save to file</button>
    ${ready?'':'<small class="archive-warning">Only towns with a recorded history of up to 25 years and 900 blessings can be exported.</small>'}
    <button type="button" class="archive-outline" id="archive-upload">${icon('ArrowUpToLine',18)}Restore from file</button>
    <input hidden type="file" id="archive-file" accept=".json,application/json" aria-label="Town save file">
    <div id="archive-files-status" role="status"></div>
    <form id="archive-form">
      <h3>From a previous address</h3>
      <p>In your old town, choose <b>Settings → Copy this moment</b>. Paste the replay link here to continue from that date.</p>
      <label for="archive-link">Replay link</label>
      <input type="url" id="archive-link" placeholder="https://…" required autocomplete="off" autocapitalize="none" spellcheck="false">
      <button class="archive-outline" type="submit">${icon('Link2',17)}Restore from link</button>
      <div id="archive-link-status" role="status"></div>
    </form>
    <small class="archive-note">${icon('ShieldCheck',16)}<span>You’ll see the town and date before confirming. Other saved towns stay in place.</span></small>
  </div>`
  return {title:'Move a town',sub:'Transfer by file or replay link',html}
}

export function bindArchive(panel,game){
  const root=panel.querySelector('.town-transfer')
  const file=root.querySelector('#archive-file'),form=root.querySelector('#archive-form')
  const link=root.querySelector('#archive-link'),save=root.querySelector('#archive-download')
  const filesStatus=root.querySelector('#archive-files-status'),linkStatus=root.querySelector('#archive-link-status')
  function message(target,text,error=false){
    filesStatus.textContent='';linkStatus.textContent=''
    target.classList.toggle('archive-warning',error)
    target.textContent=text
    target.scrollIntoView({block:'nearest'})
  }
  async function restore(source,status){
    if(root.ariaBusy==='true'||game.importing)return
    root.ariaBusy='true'
    const actions=root.querySelectorAll('button:enabled,input:enabled')
    for(const action of actions)action.disabled=true
    message(status,'Rebuilding the town…')
    try{
      // Give the progress text a frame before simulating a long history.
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      if(!root.isConnected||panel.hidden)return
      const ok=await importTown(game,source)
      if(!ok)message(status,'Cancelled. Your saves are unchanged.')
    }catch(error){
      message(status,error.message,true)
    }finally{
      root.ariaBusy='false'
      for(const action of actions)action.disabled=false
    }
  }
  save.onclick=()=>{
    try{message(filesStatus,'Download started · '+downloadTown(game.town))}
    catch(error){message(filesStatus,error.message,true)}
  }
  root.querySelector('#archive-upload').onclick=()=>file.click()
  file.onchange=()=>{
    const selected=file.files[0]
    file.value=''
    if(selected)restore(selected,filesStatus)
  }
  form.onsubmit=e=>{
    e.preventDefault()
    restore(link.value.trim(),linkStatus)
  }
}
