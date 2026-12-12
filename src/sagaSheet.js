import {illustration,stamp} from './momentIndex.js'
import {volumes,localVolumes,sagaURL,otherFate} from './sagaIndex.js'
import './sagaSheet.css'

const key='mossmere.sagas.read.v1'
function progress(){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
const code=s=>JSON.stringify([s.id,s.seed,s.chapters[0].code])
export function markPage(s,i){
 const pages=progress()
 pages[code(s)]=i
 try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(Object.entries(pages).slice(-75))))}catch{}
}
const shortDate=m=>stamp(m).split(' · ').slice(0,2).join(' · ')
function compare(book,s){
 const {icon}=book,paired=s.compare==='fates'
 const p=Math.min(book.season??(paired?1:3),s.chapters.length-1)
 const first=s.chapters[paired?p:0],last=(paired?otherFate(s):s).chapters[p]
 const left=paired?'Without a ward':shortDate(first),right=paired?'With a ward':shortDate(last)
 const metrics=s.metrics||[['UsersRound','people'],['House','cottages']]
 const numbers=m=>metrics.map(([symbol,unit],i)=>{
   const value=(m.counts||[m.people,m.houses])[i]
   return `<span>${icon(symbol,17)}${unit==='level'?'level <b>'+value+'</b>':'<b>'+value+'</b> '+unit}</span>`
 }).join('')
 return `<div class="year-glass" style="--split:${book.split??47}%">
   <img src="${illustration(last)}" alt="${right} in Mossmere" fetchpriority="high">
   <img class="earlier" src="${illustration(first)}" alt="${left} in Mossmere" fetchpriority="high">
   <div class="years-tags"><span>${left}</span><span id="later-year">${right}</span></div>
   <div class="years-needle"><span>${icon('ChevronLeft',17)}${icon('ChevronRight',17)}</span></div>
   <input aria-label="${paired?'Compare both histories at '+shortDate(first):'Compare spring with the selected date'}" id="years-range" type="range" value="${book.split??47}" min="2" max="98">
   <div class="years-stats">
     ${numbers(first)}${numbers(last)}
   </div>
  </div>
  <nav aria-label="${paired?'Choose a date in both histories':'Compare with spring'}" class="years-picker">
    ${paired?s.chapters.map((m,i)=>`<button data-book="year" data-n="${i}" aria-pressed="${p===i}" title="${shortDate(m)}">${m.label}</button>`).join(''):s.chapters.slice(1).map((m,i)=>`<button data-book="year" data-n="${i+1}" aria-pressed="${p===i+1}" title="${shortDate(m)}">
      ${icon(({Spring:'Sprout',Summer:'Sun',Autumn:'Leaf',Winter:'Snowflake'})[shortDate(m).split(' ')[0]],15)}${shortDate(m).split(' ')[0]} <small>Y${Math.floor((m.time+1/3)/48)+1}</small>
    </button>`).join('')}
  </nav>`
}
function shelf(book,rows,title,empty){
 const {esc,icon}=book
 return `<section class="saga-shelf">
   <h3>${esc(title)}</h3>
   ${rows.length?`<div class="saga-row">${rows.map(s=>`<button data-book="saga" data-id="${esc(s.id)}" aria-pressed="${s.id===book.selected.id}">
     <img src="${illustration(s)}" alt="" loading="lazy">
     <span>${icon('BookOpen',14)}${s.chapters.length} chapters</span>
     <strong>${esc(s.title)}</strong></button>`).join('')}</div>`:'<div class="saga-new">'+icon('Feather',21)+esc(empty)+'</div>'}
  </section>`
}
export function storySheet(book){
 const {icon,esc}=book
 if(!book.volumes){
   const sources=localVolumes(book.home)
   if(book.story?.source&&!sources.some(s=>s.id===book.story.id))sources.unshift(book.story)
   book.volumes=[...volumes,...sources]
 }
 const s=book.selected=book.volumes.find(s=>s.id===book.selectedId)||volumes[0]
 book.filtered=s.chapters
 const count=s.chapters.length,seconds=s.chapters.reduce((total,m)=>total+m.seconds,0)
 const last=progress()[code(s)]??0
 const resume=last>0&&last<count?last:0
 const image=illustration(s)
 return `<section class="saga-home">
   <div class="saga-lede">
    <section class="saga-hero ${s.compare?'has-glass':''}">
     ${s.compare?compare(book,s):'<img class="saga-scene" src="'+image+'" alt="" fetchpriority="high">'}
     <div class="saga-story">
      <div class="book-kicker"><i></i>${icon('Sparkle',13)}${s.source?esc(s.chapters[0].town)+' · Town saga':'Mossmere · '+esc(s.category)}</div>
      <h2>${esc(s.title)}</h2>
      <p>${esc(s.text)}</p>
      <div class="cover-act">
        <button data-book="begin" data-n="${resume}" class="m-gold">${icon('Play',16)}${resume?'Resume saga':'Play saga'}</button>
        ${resume?'<button data-book="begin" data-n="0" class="bm-keep" title="Start over" aria-label="Start saga over">'+icon('RotateCcw',17)+'</button>':''}
        ${s.compare?'<button class="bm-keep" data-book="timelapse" title="Watch a time-lapse of your seed" aria-label="Watch a time-lapse of your seed">'+icon('Hourglass',18)+'</button>':''}
        <button class="bm-keep" data-book="shareSaga" title="Copy a playable link to this saga" aria-label="Copy saga link">${icon('Link2',18)}</button>
        <small>${count} chapters &nbsp;·&nbsp; ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}</small>
      </div>
     </div>
    </section>
    <section class="saga-parts">
     <header><h3>Chapters</h3>${s.compare?'<span>Drag the divider to compare</span>':icon('BookOpen',20)}</header>
     <ol>${s.chapters.map((m,i)=>`<li>
       <button class="saga-chapter" data-book="begin" data-n="${i}" title="${esc(m.text)}">
        <em>${String(i+1).padStart(2,'0')}</em>
        <div><img alt="" src="${illustration(m)}"><i>${icon('Play',16)}</i></div>
        <span><strong>${esc(m.title)}</strong><small>${esc(shortDate(m))}</small></span>
       </button>
       ${book.savedIcon(m,i)}
      </li>`).join('')}</ol>
    </section>
   </div>
   ${shelf(book,volumes,'Mossmere sagas')}
   ${shelf(book,book.volumes.slice(volumes.length),'From your town','As your town grows, the lives of neighbours, creatures and adventurers will come together here.')}
  </section>`
}
export function sagaAction(book,action,b){
 switch(action){
  case 'timelapse':book.game.timeLapse(book.selected.compare==='fates'?'roof':book.selected.place);return true
  case 'begin':
   book.navigate(book.selected.chapters[+b.dataset.n],true)
   return true
  case 'shareSaga':
   book.copyLink(sagaURL(book.selected,location.href),'Saga link copied')
   return true
  case 'saga':{
   book.season=undefined
   book.selectedId=b.dataset.id
   const u=new URL(location.href)
   if(u.searchParams.has('moments')){
     u.searchParams.set('moments','sagas');u.searchParams.set('story',book.selectedId)
     history.replaceState(null,'',u)
   }
   book.paint()
   return true
  }
  case 'year':{
   const pos=book.dialog.scrollTop,scroll=b.parentElement.scrollLeft
   book.season=+b.dataset.n
   book.paint();book.dialog.scrollTop=pos
   book.dialog.querySelector('.years-picker').scrollLeft=scroll
   book.dialog.querySelector('[data-book=year][aria-pressed=true]')?.focus({preventScroll:true})
   return true
  }
 }
 return false
}
