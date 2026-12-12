import {ambitions,ensureLives} from './lives.js'
import './lives.css'

const first = s => s.split(' ')[0]
const day = t => Math.floor(t.time+1/3+1e-7)
const actor = (t,id) => t.people.find(p=>p.id===id)
const involved = (s,id) => s.personId===id||s.otherId===id
const subject = s => first(s.names[0])+' & '+first(s.names[1])
const state = (s,t) => {
  if(s.status==='broken')return 'Unfulfilled'
  if(s.status==='kept')return 'Kept'
  if(s.blocked)return 'At risk'
  const remaining=s.deadline-day(t)
  return remaining<=0?'Due today':remaining===1?'1 day left':remaining+' days left'
}
const shade = s => s.status==='broken'||s.blocked?'risk':s.status==='kept'?'kept':s.kind
const status = (s,t,h) => '<span class="life-status">'+h.icon(s.status==='kept'?'Check':s.blocked?'CloudRain':'Hourglass',13)+state(s,t)+'</span>'

function crest(h,kind) {
  // The seal and fine botanical ornaments use the same ink as the chapter.
  return '<span class="life-seal">'+h.icon(ambitions[kind].icon,21)+
    '<svg aria-hidden="true" viewBox="0 0 52 52" fill="none" stroke="currentColor" stroke-width=".8"><circle cx="26" cy="26" r="19.4"/><path d="M15 5a23 23 0 0 0 0 42m22 0a23 23 0 0 0 0-42M19 4l-1 5-5-1m20-4 1 5 5-1M19 48l-1-5-5 1m20 4 1-5 5 1"/><path d="m26 1 2.5 3-2.5 3-2.5-3zm0 44 2.5 3-2.5 3-2.5-3z" fill="currentColor"/></svg></span>'
}

function progress(s,h) {
  const a=ambitions[s.kind]
  return '<span class="life-path" aria-label="'+s.stage+' of 3 steps finished">'+
    a.steps.map((label,i)=>'<i data-tip="'+label+'" class="'+(i<s.stage?'done':i===s.stage?'current':'')+'"></i>').join('')+'</span>'
}
function needs(x,h) {
  return '<div class="life-needs">'+[['food','Meals','Wheat'],['security','Security','House'],['company','Company','Heart']].map(([key,name,icon])=>{
    const v=x[key],tone=v<30?'low':v<60?'fair':'full'
    return '<span class="life-need '+tone+'" data-tip="'+name+' · '+v+' out of 100">'+h.icon(icon,13)+name+
      '<span role="meter" aria-label="'+name+'" aria-valuenow="'+v+'" aria-valuemin="0" aria-valuemax="100"><i style="width:'+v+'%"></i></span></span>'
  }).join('')+'</div>'
}
function heirloom(x,h) {
  const m=x.heirloom
  if(!m)return ''
  const source=m.from?'Inherited '+m.token+' from '+m.from+'.':'Keeps '+m.token+'.'
  return '<div class="life-keepsake">'+h.icon('Gem',14)+'<span>'+h.escape(source)+(m.generation>2?' '+m.generation+' generations have kept it.':'')+'</span></div>'
}

export function lifeSummary(t,p,h) {
  const l=t.lives||ensureLives(t),x=l.people[p.id]
  if(!x)return ''
  const active=l.active.find(s=>involved(s,p.id)), recent=l.history.find(s=>involved(s,p.id))
  const s=active||recent, goal=ambitions[x.goal]
  return h.titleLine('Hopes &amp; needs')+'<section class="life-summary">'+
    '<div class="life-wish">'+h.icon(goal.icon,17)+'<span>'+goal.wish+'</span></div>'+needs(x,h)+heirloom(x,h)+'</section>'+
    (s?h.item('lives:'+s.id,ambitions[s.kind].icon,h.escape(s.title),active?'In progress · '+h.escape(ambitions[s.kind].steps[s.stage]):'Last promise · '+state(s,t)):
       h.item('lives','ScrollText','Town stories','Promises around the valley'))
}

function cover(t,s,h) {
  const a=ambitions[s.kind]
  return '<button type="button" class="life-cover life-'+shade(s)+'" data-act="lives:'+s.id+'">'+
    crest(h,s.kind)+'<span class="life-body"><span class="life-kicker"><span>'+h.escape(subject(s))+'</span>'+status(s,t,h)+'</span>'+
    '<strong>'+h.escape(s.title)+'</strong><span class="life-step">'+progress(s,h)+'<span>'+h.escape(a.steps[s.stage])+
    '</span></span></span>'+h.icon('ChevronRight',15)+'</button>'
}

function book(t,l,h) {
  const {titleLine,item,icon,escape}=h
  const running=[...l.active].sort((a,b)=>Number(!!b.blocked)-Number(!!a.blocked)||a.deadline-b.deadline)
  const headline=l.kept+l.broken
  let html='<section class="life-book">'+
    '<div class="life-intro">'+icon('ScrollText',18)+'<span>'+(headline?
    '<b>'+l.kept+'</b> kept &nbsp;·&nbsp; <b>'+l.broken+'</b> broken &nbsp;·&nbsp; <b>'+l.passed+'</b> passed down':
    'Neighbours make plans in the afternoon and meet at dusk to see them through.')+'</span></div>'+
    running.map(s=>cover(t,s,h)).join('')
  const handovers=t.people.filter(p=>l.people[p.id]?.heirloom?.generation>1)
    .sort((a,b)=>l.people[b.id].heirloom.generation-l.people[a.id].heirloom.generation)
  if(handovers.length)html+=titleLine('In the family')+handovers.slice(0,3).map(p=>{
    const m=l.people[p.id].heirloom
    return item('person:'+p.id,'Gem',escape(p.name),escape(m.token+' from '+m.from))
  }).join('')
  if(l.history.length){
    html+=titleLine('Past promises')
    html+=l.history.map(s=>'<button type="button" class="life-past life-'+shade(s)+'" data-act="lives:'+s.id+'">'+icon(s.status==='kept'?'BadgeCheck':'Moon',17)+
      '<span><strong>'+escape(s.title)+'</strong><small>'+escape(subject(s))+' · '+state(s,t)+'</small></span>'+icon('ChevronRight',14)+'</button>').join('')
  }else{
    html+=titleLine('At home')
    const residents=t.people.filter(p=>!running.some(s=>involved(s,p.id))).sort((a,b)=>l.people[a.id].security-l.people[b.id].security)
    html+=residents.slice(0,3).map(p=>item('person:'+p.id,ambitions[l.people[p.id].goal].icon,escape(p.name),ambitions[l.people[p.id].goal].wish)).join('')
  }
  html+=item('relationships','Heart','Explore relationships','Friends, rivals and family')+item('economy:households','House','Household accounts')+'</section>'
  return {title:'Town stories',sub:running.length+' promises in progress · '+escape(t.name),html}
}

function conditions(t,s,a,b,h) {
  if(!a||!b||s.status!=='open')return ''
  const money=(a.wallet?.coins||0)+(b.wallet?.coins||0),grain=t.ledger?.price||1
  const spare=Math.max(0,(a.wallet?.coins||0)-grain)+Math.max(0,(b.wallet?.coins||0)-grain)
  const link=a.relations.find(r=>r.id===b.id)?.type||'Neighbours'
  const toll={roof:2,orchard:1,ferry:2,table:grain*2,wild:1,craft:3}[s.kind]
  const detail={
    orchard:'A hard frost or dry earth can ruin the crop. A harvest blessing protects the fruit.',
    ferry:'The crossing needs fair weather and peace with '+s.port+'.',
    table:'A meal for the house takes two measures of grain. The mill keeps a reserve for lean days.',
    craft:'Both workers need to be well fed before the guild trial. Passing means exchanging jobs.',
    duet:'The inn stays quiet in wartime. At peace, a shared song may end the quarrel.',
    wild:'Storms and raids can close the ford. A marked path helps both neighbours trust the visitors.',
    roof:'The repairs take two lengths of timber. The shingles can only go on in dry weather.'
  }[s.kind]
  let body=h.titleLine('What matters')+'<div class="life-conditions">'+h.escape(detail)+'</div>'
  if(toll&&s.stage<2)body+=h.stat('Combined savings',money+' gold')+h.stat('Free after breakfast',spare+' gold')+h.stat('Cost of the plan',toll+' gold')
  else if(s.paid)body+=h.stat('Paid from savings',s.paid+' gold')
  if(s.kind==='table')body+=h.stat('Grain price',grain+' gold')
  if(s.kind==='orchard'&&s.blocked&&t.harvestUntil<=t.time)body+=h.item('blessings','Wheat','Harvest blessing','Protect the fruit from frost and drought')
  return body+h.stat('Their bond',h.escape(link))
}

export function livesPanel(t,id,h) {
  const l=t.lives||ensureLives(t),s=id&&[...l.active,...l.history].find(a=>a.id===Number(id))
  if(!s)return book(t,l,h)
  const {escape,icon,item,calendar,date,personLink,titleLine}=h
  const brief=time=>date(calendar(t,time)),arc=ambitions[s.kind]
  const a=actor(t,s.personId),b=actor(t,s.otherId),open=s.status==='open'
  let html='<section class="life-detail life-'+shade(s)+'">'+
    '<button type="button" class="life-back" data-act="lives">'+icon('ArrowLeft',15)+'All town stories</button>'+
    '<div class="life-page"><div class="life-front">'+crest(h,s.kind)+'<div><strong>'+escape(subject(s))+'</strong>'+
    '<small>'+brief(s.started)+'</small></div>'+status(s,t,h)+'</div>'+
    '<p>'+escape(s.log[0].text)+'</p>'
  if(s.legacy?.from)html+='<div class="life-keepsake">'+icon('Gem',15)+'<span>Carried on from '+escape(s.legacy.from)+'.</span></div>'
  html+='<ol class="life-checks">'+arc.steps.map((v,i)=>'<li class="'+(i<s.stage?'done':i===s.stage?'now':'')+'">'+
    (i<s.stage?icon('Check',13):'<span>'+(i+1)+'</span>')+v+'</li>').join('')+'</ol></div>'
  if(open&&s.blocked)html+='<div class="life-obstacle">'+icon('Hourglass',17)+'<span>'+escape(s.blocked)+'</span></div>'
  if(!open||s.log.length>1){
    const entries=s.log.slice(1).reverse()
    if(open&&entries[0]?.text===s.blocked)entries.shift()
    if(entries.length)html+=titleLine(open?'So far':'How it ended')+'<div class="life-log">'+entries.map(line=>'<article><time>'+brief(line.time)+'</time><p>'+escape(line.text)+'</p></article>').join('')+'</div>'
  }
  if(s.previous&&l.history.some(old=>old.id===s.previous))html+=item('lives:'+s.previous,'BookOpen',escape(s.prequel),'Their earlier promise')
  if(open&&a&&h.locate&&a.activity!=='Asleep at home')html+=h.locate('person:'+a.id,'Follow '+escape(first(a.name)))
  html+=conditions(t,s,a,b,h)+titleLine('In this story')
  for(const [i,p] of [a,b].entries())html+=p?personLink(p,escape(p.activity)):'<div class="life-conditions">'+escape(s.names[i])+' has left town.</div>'
  if(s.beast)html+=item('beast:'+s.beast,'PawPrint',escape(s.creature),'Open the bestiary')
  if(s.neighbor)html+=item('neighbor:'+s.neighbor,'Map',escape(s.port),'Across the valley')
  html+=h.bLink(h.building(s.buildingId))+item('lives','ScrollText','All town stories')+'</section>'
  return {title:escape(s.title),sub:open?'A promise in progress':'Town stories · '+state(s,t),html}
}
