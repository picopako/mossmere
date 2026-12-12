import {sagaURL,otherFate} from './sagaIndex.js'
import {storySheet,sagaAction,markPage} from './sagaSheet.js'
import {collection,categories,match,historyOf,illustration,stamp,unique,momentURL} from './momentIndex.js'
import {memoryCode} from './memories.js'
import './moments.css'

const local='mossmere.keepsakes.v1',session='mossmere.screening.v1'
function read(key,alt,tab=false){try{return JSON.parse((tab?sessionStorage:localStorage).getItem(key))??alt}catch{return alt}}
function write(key,value,tab=false){try{(tab?sessionStorage:localStorage).setItem(key,JSON.stringify(value));return true}catch{return false}}
const categoryIcon={Townsfolk:'UsersRound',Adventures:'Swords',Magic:'Sparkles',Wilds:'Feather',Seasons:'Leaf',Personal:'Camera'}
const featureIds=['whalesong','ivorybell','derrick','petals','solo','choirhall']
const features=featureIds.map(id=>collection.find(m=>m.id===id))
const find=(arr,m)=>arr.findIndex(b=>unique(b)===unique(m))
const hiddenPhoto=m=>{const {photo,...rest}=m;return rest}
const $=s=>document.getElementById(s)
const formatSeconds=n=>'0:'+String(Math.max(0,Math.ceil(n))).padStart(2,'0')
function shot(w){
  // Capture the current view directly, without pointer hints or game controls.
  const surface=w.renderer.domElement
  const image=document.createElement('canvas'),ctx=image.getContext('2d')
  image.width=480;image.height=292
  w.changed=true;w.frame(0,0)
  const scale=Math.max(image.width/surface.width,image.height/surface.height)
  const W=surface.width*scale,H=surface.height*scale
  ctx.drawImage(surface,(image.width-W)/2,(image.height-H)/2,W,H)
  return image.toDataURL('image/webp',.74)
}
export class Moments {
  constructor(game,scene,{icon,escape},saga=null){
    this.game=game;this.scene=scene;this.icon=icon;this.esc=escape
    this.saved=read(local,[])
    this.tab='Discover';this.genre='All';this.search='';this.index=0
    const prior=read(session,{},true)
    const q=new URLSearchParams(location.search)
    this.selectedId=q.get('story')
    if(q.get('moments')==='sagas')this.tab='Sagas'
    if(saga){
      this.story=saga.story;this.selectedId=this.story.id;this.tab='Sagas'
      this.sequence=this.story.chapters;this.place=saga.index;this.tour=saga.tour
      this.loading(this.scene)
    }else if(scene){
      const program=Array.isArray(prior.rows)?prior.rows:[]
      this.sequence=find(program,scene)>=0?program:collection
      this.place=find(this.sequence,scene)
      if(this.place>=0){
        const chosen=this.sequence[this.place]
        this.scene={...chosen,photo:this.saved[find(this.saved,chosen)]?.photo};game.speed=this.scene.pace
        this.tab=prior.tab||this.tab;this.genre=prior.genre||this.genre;this.search=prior.search||''
        this.index=prior.index||0;this.scroll=prior.scroll
      }
      this.tour=new URLSearchParams(location.search).get('tour')==='1'
      this.loading(this.scene)
    }
    const dialog=this.dialog=document.createElement('dialog')
    dialog.id='moments';dialog.setAttribute('aria-label','Moments')
    document.body.append(dialog)
    dialog.addEventListener('cancel',e=>{e.preventDefault();this.dismiss()})
    dialog.addEventListener('click',e=>this.dispatch(e))
    dialog.addEventListener('input',e=>{
      if(e.target.id==='years-range'){
        this.split=Number(e.target.value)
        e.target.parentElement.style.setProperty('--split',this.split+'%')
      }
      if(e.target.id==='moment-search'){this.search=e.target.value;this.cards()}
    })
    dialog.addEventListener('submit',e=>{
      e.preventDefault()
      if(e.target.id==='keep-form')this.keep()
    })
    document.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea'))return
      if(this.active){
        if(!this.draft&&this.featured()&&['ArrowRight','ArrowLeft'].includes(e.code)){
          e.preventDefault();this.changeFeature(this.index+(e.code==='ArrowRight'?1:-1))
        }
        return
      }
      if(!this.playing)return
      const a={Escape:'library',KeyO:'library',KeyM:'audio',ArrowLeft:'prev',ArrowRight:'next',KeyR:'rewind',Space:'toggle',KeyH:'film',KeyK:'photo'}[e.code]
      if(a){e.preventDefault();this.control(a)}
    })
  }
  get active(){return this.dialog.open}
  loading(m){
    const l=$('loading')||document.body.appendChild(document.createElement('div'))
    l.id='loading';l.style.opacity='1'
    l.className='unrolling'
    l.style.backgroundImage='linear-gradient(0deg,#081310ef,transparent 95%),url("'+illustration(m)+'")'
    l.innerHTML='<div></div><h1>'+this.esc(m.title)+'</h1><small>Opening the moment</small>'
  }
  mount(ui){
    this.ui=ui
    if(this.scene)this.player()
  }
  dispatch(e){
    const b=e.target.closest('[data-book]')
    if(!b||b.disabled)return
    const a=b.dataset.book
    if(this.tab==='Sagas'&&sagaAction(this,a,b))return
    const row=b.dataset.row==='hero'?features[this.index]:this.filtered?.[+b.dataset.row]
    if(a==='exit')this.dismiss()
    else if(a==='feature')this.changeFeature(+b.dataset.n)
    else if(a==='play')this.navigate(row)
    else if(a==='watch')this.navigate(this.filtered[0],true)
    else if(a==='random')this.navigate(this.filtered[Math.floor(Math.random()*this.filtered.length)])
    else if(a==='save')this.bookmark(row)
    else if(a==='copy')this.share(row)
    else if(a==='capture')this.compose()
    else if(a==='clear'){this.search='';this.genre='All';this.paint()}
    else if(a==='leave')this.game.returnTown()
    else if(a==='tab'){
      this.tab=b.dataset.tab;this.search='';this.genre='All'
      const u=new URL(location.href)
      if(u.searchParams.has('moments')){
        u.searchParams.set('moments',this.tab==='Sagas'?'sagas':'1')
        u.searchParams.delete('story');history.replaceState(null,'',u)
      }
      this.paint()
    }
    else if(a==='genre'){
      this.genre=b.dataset.genre
      this.dialog.querySelectorAll('[data-genre]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.genre===this.genre)))
      this.cards()
    }
  }
  open(){
    if(this.active)return
    this.ui?.tip()
    const g=this.game
    if(this.ui?.watch.live)this.ui.watch.stop()
    if(!g.visiting)g.save()
    const home=g.visiting?g.homeTown():g.town
    this.home=home||g.town
    this.history=historyOf(this.home);this.volumes=null
    this.saved=read(local,[])
    this.paint()
    this.dialog.showModal()
    this.dialog.scrollTop=this.scroll||0
    this.dialog.focus({preventScroll:true})
    document.title='Moments · '+this.home.name
    if(g.visiting&&!this.playing)this.ui?.show(true)
  }
  dismiss(){
    if(this.draft){this.draft=null;this.paint();return}
    this.scroll=this.dialog.scrollTop;this.dialog.close()
    document.title=this.game.town.name+' · A Living Miniature'
    if(!this.ui)this.game.launch()
  }
  featured(){return this.tab==='Discover'}
  savedIcon(m,row){
    const selected=find(this.saved,m)>=0
    return '<button class="bm-keep" data-book="save" data-row="'+row+'" aria-label="'+(selected?'Remove from saved':'Save moment')+'" aria-pressed="'+selected+'" title="'+(selected?'Remove from saved':'Save moment')+'">'+this.icon('Bookmark',18)+'</button>'
  }
  changeFeature(index){
    this.index=(index+features.length)%features.length
    const m=features[this.index],icon=this.icon
    $('book-cover').innerHTML=`<img class="cover-plate art-${m.art}" src="${illustration(m)}" fetchpriority="high" alt="">
    <section class="cover-story">
      <div class="book-kicker"><i></i>${icon('Sparkle',13)} Featured moment</div>
      <h2>${this.esc(m.title)}</h2>
      <p>${this.esc(m.text)}</p>
      <div class="cover-act">
       <button data-book="play" data-row="hero" class="m-gold">${icon('Play',16)}Play moment</button>
       ${this.savedIcon(m,'hero')}
       <button data-book="copy" data-row="hero" class="bm-keep" title="Copy link" aria-label="Copy moment link">${icon('Link2',18)}</button>
      </div>
    </section>
    <div class="cover-browse"><button aria-label="Previous featured moment" data-book="feature" data-n="${this.index-1}">${icon('ChevronLeft',18)}</button>
     ${features.map((x,i)=>'<button data-book="feature" data-n="'+i+'" aria-label="'+this.esc(x.title)+'" aria-pressed="'+(i===this.index)+'"><span></span></button>').join('')}
     <button aria-label="Next featured moment" data-book="feature" data-n="${this.index+1}">${icon('ChevronRight',18)}</button>
    </div>`
  }
  paint(){
    const {icon,esc,game:g}=this,tab=this.tab
    const tabs=[['Discover','Compass'],['Sagas','BookOpen'],['Town history','Hourglass'],['Saved','Bookmark']]
    const title=tab==='Saved'?'Your keepsakes':tab==='Town history'?esc(this.home.name)+'’s story':'All moments'
    const sub=tab==='Saved'?'Your bookmarks and camera views are stored in this browser.':tab==='Town history'?'Revisit the people and events that shaped this town. Each replay leaves your saved world untouched.':''
    this.dialog.innerHTML=`<div class="book-top">
     <div class="book-brand"><img src="/crest.svg" alt=""><h1>Moments</h1></div>
     <nav class="book-nav" aria-label="Moments">
      ${tabs.map(([name,s])=>'<button data-book="tab" data-tab="'+name+'" aria-pressed="'+(tab===name)+'">'+icon(s,17)+name+(name==='Saved'&&this.saved.length?'<em>'+this.saved.length+'</em>':'')+'</button>').join('')}
     </nav>
     <div class="book-end">${this.ui&&memoryCode(g.town)?'<button class="book-capture" data-book="capture" title="Keep this view" aria-label="Keep this view">'+icon('Camera',18)+'<span>Keep this view</span></button>':''}
      ${this.playing?'<button class="bm-town" data-book="leave">'+icon('Castle',16)+'Town</button>':''}
      <button data-book="exit" class="book-exit" aria-label="Close Moments" title="Close Moments">${icon('X',23)}</button>
     </div>
    </div>
    ${tab==='Sagas'?storySheet(this):`
    ${this.featured()?'<div id="book-cover"></div>':''}
    <section class="book-shelf">
      <div class="shelf-head"><div><h2>${title}</h2><span id="book-count"></span></div>
       <div class="shelf-actions">
        <label>${icon('Search',17)}<input type="search" id="moment-search" aria-label="Search moments" placeholder="Search moments" value="${esc(this.search)}"></label>
        <button data-book="random" aria-label="Surprise me" title="Surprise me">${icon('Shuffle',17)}<span>Surprise me</span></button>
        <button data-book="watch" aria-label="Play all" title="Play this collection">${icon('ListVideo',19)}<span>Play all</span></button>
       </div>
      </div>
      ${sub?'<p class="shelf-sub">'+sub+'</p>':''}
      <div class="book-genres">${categories.map(s=>'<button data-book="genre" data-genre="'+s+'" aria-pressed="'+(s===this.genre)+'">'+(s==='All'?'':icon(categoryIcon[s],14))+s+'</button>').join('')}</div>
      <div id="book-cards"></div>
    </section>`}
    <div id="book-toast" role="status"></div>`
    this.dialog.scrollTop=0
    if(tab==='Sagas')return
    if(this.featured())this.changeFeature(this.index)
    this.cards()
  }
  cards(){
    const {icon,esc}=this
    const all=this.tab==='Saved'?this.saved:this.tab==='Town history'?this.history:collection
    const rows=this.filtered=match(all,this.genre,this.search)
    $('book-count').textContent=rows.length
    this.dialog.querySelectorAll('[data-book=watch],[data-book=random]').forEach(b=>b.disabled=!rows.length)
    const empty=!all.length?(this.tab==='Saved'?'Use the bookmark on any moment to keep it here.':'Your town’s first stories will appear as it grows.'):'No moments match that search.'
    $('book-cards').innerHTML=rows.map((m,i)=>`<article class="bm-card">
      <button class="bm-open" data-book="play" data-row="${i}" aria-label="Play ${esc(m.title)}">
       <div class="bm-scene"><img loading="${i<6?'eager':'lazy'}" alt="" src="${illustration(m)}"><span class="bm-category">${icon(categoryIcon[m.category],13)}${esc(m.category)}</span><i>${icon('Play',15)}</i></div>
       <div class="bm-note"><strong>${esc(m.title)}</strong><small>${esc(stamp(m))}</small>
       ${this.featured()?'':'<p>'+esc(m.text)+'</p>'}</div>
      </button>
      ${this.savedIcon(m,i)}
      <button data-book="copy" data-row="${i}" aria-label="Copy link to ${esc(m.title)}" title="Copy moment link" class="bm-link">${icon('Link2',17)}</button>
    </article>`).join('')||`<div class="book-empty">${icon('BookOpen',32)}<p>${empty}</p>
     ${all.length?'<button data-book="clear">Clear filters</button>':'<button data-book="tab" data-tab="Discover">Discover moments</button>'}</div>`
  }
  toast(msg){
    if(!this.active){this.ui?.notify(msg);return}
    const el=$('book-toast');el.textContent=msg;el.classList.add('visible')
    clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>el.classList.remove('visible'),2400)
  }
  async share(m){
    return this.copyLink(momentURL(m,location.href),'Moment link copied')
  }
  async copyLink(link,label){
    try{await navigator.clipboard.writeText(link);this.toast(label)}catch{window.prompt('Copy this replay link',link)}
  }
  compose(){
    const w=this.ui.world,t=this.game.town
    const v=w.vistas,code=memoryCode(t)
    if(!code){this.toast('This date is outside the replay window.');return}
    const name=w.room?.building.name||v.active&&v.title||(w.atSea?'The Sunless Sea':w.below?'Below '+t.name:t.name)
    const row=this.draft={title:name,seed:t.seed,time:t.time,code,town:t.name,category:'Personal',text:stamp(t)+' in '+t.name,art:w.room?'inn':w.below?'ruins':'dawn',seconds:15,pace:.4}
    if(w.room){row.room=w.room.id;if(w.room.loft)row.floor='loft'}
    else if(v.active){
      row.view=v.id;row.lens=[v.azimuth,v.elevation,v.magnitude,v.fov,v.distance].map(x=>Number(x.toFixed(4))).join(',')
    }else if(w.below)row.view=w.atSea?'sea':'depths'
    if(!v.active)row.orbit=w.orbit.snapshot()
    try{row.photo=shot(w)}catch{}
    this.dialog.insertAdjacentHTML('beforeend',`<div class="keep-screen"><form id="keep-form">
      <img src="${illustration(row)}" alt="Your current camera view">
      <label for="keep-name">Keep this moment</label><small>${stamp(t)}</small>
      <input id="keep-name" value="${this.esc(name)}" maxlength="52" required>
      <div><button type="button" data-book="exit">Cancel</button><button class="m-gold">${this.icon('Bookmark',16)}Save moment</button></div>
    </form></div>`)
    $('keep-name').select()
  }
  keep(){
    const name=$('keep-name').value.trim()
    if(!name)return
    this.draft.title=name
    if(!this.updateSaved(this.draft,true))return
    this.draft=null;this.genre='All';this.tab='Saved';this.search='';this.paint()
    this.toast('Saved to your keepsakes')
  }
  updateSaved(m,keep){
    const next=this.saved.filter(e=>unique(e)!==unique(m))
    if(keep)next.unshift(m)
    if(!write(local,next)){
      this.toast('Storage is full. Remove a saved moment to make room.');return false
    }
    this.saved=next
    return true
  }
  bookmark(m){
    const keep=find(this.saved,m)<0
    if(!this.updateSaved(m,keep))return
    if(this.active){
      const scroll=this.dialog.scrollTop
      this.paint();this.dialog.scrollTop=scroll
    }
    if(this.playing)this.paintPlayer()
    this.toast(keep?'Saved to your keepsakes':'Removed from saved moments')
  }
  navigate(m,tour=false,advance=false,single=false){
    if(!m)return
    const rows=single?[m]:advance?this.sequence:this.filtered
    const items=find(rows,m)<0?[m,...rows]:rows
    const sequence={rows:items.map(hiddenPhoto),tab:this.tab,genre:this.genre,search:this.search,index:this.index,scroll:this.active?this.dialog.scrollTop:this.scroll}
    write(session,sequence,true)
    this.game.save()
    const story=single?null:advance?this.story:this.tab==='Sagas'?this.selected:null
    const url=story?sagaURL(story,location.href,Math.max(0,find(story.chapters,m)),tour):momentURL(m,location.href,tour)
    const oldURL=new URL(location.href)
    if(this.active)this.dialog.close()
    this.loading(m)
    if(!this.loadingPage){
      this.loadingPage=true
      if(url.split('#')[0]===oldURL.href.split('#')[0]){
        history.replaceState(null,'',url);location.reload()
      }else if(advance)location.replace(url)
      else location.assign(url)
    }
  }
  player(){
    this.playing=true;this.rate=1;this.done=false
    if(this.story)markPage(this.story,this.place)
    const p=this.panel=document.createElement('section')
    p.id='screening';p.setAttribute('aria-label','Moment player')
    document.body.classList.add('screening')
    document.body.append(p)
    p.addEventListener('click',e=>{
      const b=e.target.closest('[data-film]')
      if(b)this.control(b.dataset.film)
    })
    this.paintPlayer()
  }
  get end(){return this.scene.time+this.scene.seconds*this.scene.pace/48}
  delta(days){return this.playing?Math.max(0,Math.min(days,this.end-this.game.town.time)):days}
  paintPlayer(){
    const {scene:m,icon,esc,game:g}=this
    const saved=find(this.saved,m)>=0,sound=g.sound.enabled
    const action=(key,symbol,label,caption='',extra='')=>'<button type="button" data-film="'+key+'" aria-label="'+label+'" title="'+label+'" '+extra+'>'+icon(symbol,19)+(caption?'<span>'+caption+'</span>':'')+'</button>'
    const many=this.sequence.length>1
    const after=this.sequence[(this.place+1)%this.sequence.length]
    const atEnd=this.story&&this.place===this.sequence.length-1
    const next=this.done&&atEnd?`<button class="film-next" data-film="library"><img alt="" src="${illustration(this.story)}"><span><small>The end</small><strong>More sagas</strong></span>${icon('ChevronRight',18)}</button>`:this.done&&many&&after?`<button class="film-next" data-film="next" aria-label="Play next moment, ${esc(after.title)}">
      <img src="${illustration(this.saved[find(this.saved,after)]||after)}" alt=""><span><small>Up next</small><strong>${esc(after.title)}</strong></span>${icon('ChevronRight',18)}</button>`:''
    const choice=this.story?.id==='rebuild'?
     `<div class="film-fate"><button data-film="fate">${icon(this.story.warded?'RotateCcw':'Shield',16)}${this.story.warded?'Without the ward':'Raise the ward'}</button>
       <span>${g.town.population} people · ${Math.floor(g.town.gold)} gold · ${g.town.repairs.hits} ${g.town.repairs.hits===1?'strike':'strikes'}</span></div>`:''
    const status=this.done?'Replay':g.speed?'Pause':'Play'
    const pos=this.place>=0&&this.sequence.length>1?(this.place+1)+' / '+this.sequence.length+' · ':''
    this.panel.innerHTML=`<header>
      ${action('library','ArrowLeft','Back to Moments','Moments')}
      <div>
       ${action('save','Bookmark',saved?'Remove from saved':'Save moment','','aria-pressed="'+saved+'"')}
       ${action('share','Link2','Copy moment link')}
       ${action('audio',sound?'Volume2':'VolumeX',sound?'Mute sound':'Turn on sound')}
       ${action('film','EyeOff','Hide controls','')}
       ${action('explore','Compass','Explore this moment','Explore')}
      </div>
    </header>
    <footer>
      ${choice}
      <div class="film-details"><section class="film-story">
       <small>${this.story?esc(this.story.title)+' · '+(this.place+1)+' / '+this.sequence.length:pos+esc(m.town||g.town.name)} &nbsp;·&nbsp; ${esc(stamp(m))}</small>
       <h1>${esc(m.title)}</h1>${m.text?'<p>'+esc(m.text)+'</p>':''}
      </section>${next}</div>
      <div class="film-track"><i id="film-progress"></i></div>
      <nav aria-label="Playback">
        ${many?action('prev','SkipBack','Previous moment'):''}
        ${action('rewind','RotateCcw','Restart moment')}
        ${action('toggle',this.done?'RotateCcw':g.speed?'Pause':'Play',status)}
        ${many?action('next','SkipForward','Next moment'):''}
        <time id="film-time"></time>
        <div></div>
        <button data-film="rate" aria-label="Playback speed" title="Change playback speed">${this.rate===.5?'½':this.rate}×</button>
        <button ${many?'':'hidden'} data-film="tour" aria-label="Autoplay next moment" aria-pressed="${!!this.tour}" title="Autoplay next moment">${icon('ListVideo',18)}<span>Autoplay</span><i></i></button>
      </nav>
    </footer>
    ${action('film','Eye','Show controls','','class="film-reveal"')}`
    this.progress()
  }
  progress(){
    const elapsed=Math.max(0,Math.min(this.scene.seconds,(this.game.town.time-this.scene.time)*48/this.scene.pace))
    $('film-progress').style.transform='scaleX('+elapsed/this.scene.seconds+')'
    const label=formatSeconds(Math.floor(elapsed+1e-6))+' / '+formatSeconds(this.scene.seconds)
    if($('film-time').textContent!==label)$('film-time').textContent=label
  }
  tick(){
    if(!this.playing||this.done||this.loadingPage)return
    this.progress()
    if(this.end-this.game.town.time>1e-8)return
    this.done=true;this.game.speed=0
    if(this.story&&this.place===this.sequence.length-1)markPage(this.story,0)
    if(this.tour&&this.place+1<this.sequence.length)this.control('next')
    else this.paintPlayer()
  }
  async control(key){
    const {game:g,scene:m,sequence:rows}=this
    if(key==='fate'&&this.story?.id==='rebuild'){
      const alt=otherFate(this.story)
      this.story=alt;this.sequence=alt.chapters
      this.navigate(this.sequence[this.place],this.tour,true)
      return
    }
    if(key==='library'){this.open();return}
    if(key==='save'){this.bookmark(m);return}
    if(key==='share'){if(this.story)await this.copyLink(sagaURL(this.story,location.href,this.place,this.tour),'Chapter link copied');else await this.share(m);return}
    if(key==='photo'){this.open();this.compose();return}
    if(key==='film'){document.body.classList.toggle('screening-clean');return}
    if(key==='explore'){
      this.playing=false
      this.panel.remove();document.body.classList.remove('screening','screening-clean')
      g.setSpeed(0);g.lastSpeed=1;this.ui.show(true);this.ui.updateClock();this.ui.project()
      this.ui.notify('Replay paused · Explore freely or press O for Moments')
      return
    }
    if(key==='prev'||key==='next'){
      if(rows.length<2)return
      const index=this.place<0?(key==='next'?0:rows.length-1):(this.place+rows.length+(key==='next'?1:-1))%rows.length
      this.navigate(rows[index],this.tour,true);return
    }
    if(key==='rewind'||key==='toggle'&&this.done){this.navigate(m,this.tour,true);return}
    if(key==='audio')await this.ui.action('audio')
    if(key==='rate'){this.rate=this.rate===.5?1:this.rate===1?2:.5;if(g.speed)g.speed=m.pace*this.rate}
    if(key==='tour')this.tour=!this.tour
    if(key==='toggle')g.speed=g.speed?0:m.pace*this.rate
    this.paintPlayer()
  }
}
