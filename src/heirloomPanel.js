import './heirloomPanel.css'

const stages={sapling:'Sapling',blossom:'In blossom',green:'In leaf',fruit:'In fruit',bare:'Bare branches',lost:'Tree lost'}
const marks={plant:'Sprout',blossom:'Flower2',harvest:'Leaf',gift:'Heart',inherit:'House',damage:'ShieldAlert',lost:'Trees'}
const kind=tree=>tree.species==='pear'?'Pear':'Apple'
const plural=(n,word)=>n+' '+word+(n===1?'':'s')
const count=(n,h)=>h.format(n||0)
const stamp=(t,when,h)=>h.date(h.calendar(t,when))

// A small botanical engraving identifies the cultivar, including in winter
// when its branches outside the cottage no longer carry fruit.
function specimen(pear,index){
  const id='pomum-'+index
  const [light,mid,shade]=pear?['#fff5ab','#dbaf43','#9c542e']:['#ffbd79','#d65e43','#7a2828']
  const shape=pear?'M1-14C10-13 6-4 12 3C23 17 7 23 0 20C-10 23-20 16-12 3C-5-5-9-14 1-14Z':
    'M0-10C13-18 23-5 16 9Q10 23 0 18Q-10 23-16 9C-23-5-13-18 0-10Z'
  let spots=''
  for(let i=1;i<=17;i++)spots+='<circle cx="'+(Math.sin(i*2.4)*8.2).toFixed(1)+'" cy="'+(i*.97-2.5).toFixed(1)+'" r=".45" fill="#f9de8d" opacity=".59"/>'
  return `<svg class="pomum" viewBox="-29 -31 58 60" aria-hidden="true">
    <defs><radialGradient id="${id}" cx=".3" cy=".27" r=".8"><stop stop-color="${light}"/><stop offset=".52" stop-color="${mid}"/><stop offset="1" stop-color="${shade}"/></radialGradient></defs>
    <circle r="26" fill="#102723" stroke="#c5a064" stroke-opacity=".55"/>
    <circle r="23.5" stroke="#e0c17d" opacity=".44" stroke-dasharray="1 4" fill="none"/>
    <path d="M0-7Q-1-17 5-24" stroke="#ad7948" stroke-width="2.5" fill="none"/>
    <path d="M1-16Q10-29 23-23Q15-11 1-16Z" fill="#91ae65"/>
    <path d="M0-16Q-14-33-23-17Q-10-14 0-16Z" fill="#517f56"/>
    <path d="M-18-19L0-16 20-22" fill="none" stroke="#d0d58f" stroke-width=".9"/>
    <path d="${shape}" fill="url(#${id})" stroke="#ebac6d" stroke-width=".55"/>${spots}
    <path d="M-10 6Q-9 13 -4 15" fill="none" stroke="#ffdd98" stroke-opacity=".65" stroke-width="1.4"/>
  </svg>`
}

function harvest(totals,h){
  const picked=totals.picked||0,gifts=totals.gifts||0
  return '<div class="orchard-yield">'+[[picked,'Picked'],[Math.max(0,picked-gifts),'Kept'],[gifts,'Given away']].map(([n,label])=>
    '<div><strong>'+count(n,h)+'</strong><small>'+label+'</small></div>').join('')+'</div>'
}

function history(t,rows,h,trees=[]){
  if(!rows?.length)return ''
  const entries=rows.slice(0,8).map(e=>{
    const tree=trees.find(tree=>tree.id===e.treeId)
    const source=tree?`<button type="button" data-act="orchard:${h.escape(tree.id)}">${h.escape(tree.name)}${h.icon('ChevronRight',13)}</button>`:''
    return `<article class="fruit-memory"><span>${h.icon(marks[e.kind]||'BookOpen',15)}</span>
      <div><small>${stamp(t,e.time,h)}</small><b>${h.escape(e.title)}</b><p>${h.escape(e.text)}</p>${source}</div></article>`
  })
  return h.titleLine('Orchard journal')+'<div class="fruit-notes">'+entries.join('')+'</div>'
}

function houseLedger(orchard,h){
  const rows=Object.values(orchard.households||{}).filter(row=>row.given||row.received||row.kept)
  if(!rows.length)return ''
  rows.sort((a,b)=>b.given-a.given||b.received-a.received)
  return h.titleLine('Fruit by household')+`<table class="fruit-ledger">
    <thead><tr><th scope="col">Household</th><th scope="col">Kept</th><th scope="col">Given</th><th scope="col">Received</th></tr></thead>
    <tbody>${rows.map(row=>{
      const b=h.building(row.homeId)
      const home=b?`<button type="button" data-act="room:${h.escape(b.id)}">${h.escape(b.name)}${h.icon('ChevronRight',13)}</button>`:'Former home'
      return '<tr><th scope="row">'+home+'</th><td>'+count(row.kept,h)+'</td><td>'+count(row.given,h)+'</td><td>'+count(row.received,h)+'</td></tr>'
    }).join('')}</tbody></table><p class="fruit-caption">Each piece counts once at harvest. Gifts also appear in the receiving household’s column.</p>`
}

function treePanel(t,h,tree){
  const {escape,item,stat,personLink,titleLine}=h
  const living=tree.stage!=='lost'
  const age=Math.max(0,Math.floor(tree.age))
  const person=id=>t.people.find(p=>p.id===id)
  const keeper=person(tree.keeperId)
  const home=h.building(tree.homeId)
  const founders=tree.names||[]
  const owner=keeper?.name||tree.keeperName
  const maturity=age<5?'Young tree':age<20?'Maturing':'Full grown'
  let html=`<div class="fruit-profile">
    ${specimen(tree.species==='pear','main')}
    <div><strong>${stages[tree.stage]||kind(tree)}</strong>
    <small>${living?maturity+' · '+plural(age,'day')+' old':'Planted '+stamp(t,tree.planted,h)}</small></div>
    ${living?`<b>${Math.round(tree.health)}%<small>Health</small></b>`:''}
  </div>`
  if(living){
    html+=h.locate('fruit:'+escape(tree.id),'Find tree')
    html+=item('vista:fruit-'+escape(tree.id),'Telescope','Beneath the branches','Look closely at '+escape(tree.name))
    html+=tree.stage==='blossom'?stat('Spring buds',count(tree.buds,h)):stat('Fruit on the branches',count(tree.fruit,h))
    html+='<p class="fruit-caption">'+(age<20?'Trees can bear fruit from day five and reach full size at twenty days. ':'')+'Families gather the harvest on Autumn 8.</p>'
    if(tree.damage)html+=stat('Raids that broke branches',count(tree.damage,h))
  }
  html+=titleLine('Household')
  if(home)html+=item('room:'+escape(home.id),'House',escape(home.name),'Open the household journal')
  const role=living?'Current keeper':'Last keeper'
  if(keeper)html+=personLink(keeper,role)
  else if(owner)html+=stat(role,escape(owner))
  if(tree.inheritances)html+=stat('Changes of keeper',count(tree.inheritances,h))
  const heirs=(tree.heirs||[]).map(person).filter(p=>p&&p!==keeper)
  if(living&&heirs.length)html+=heirs.map(p=>personLink(p,'Possible heir')).join('')
  html+=titleLine('Planting day')+'<div class="fruit-date">'+h.icon('Sprout',15)+stamp(t,tree.planted,h)+'</div>'
  for(const [i,name] of founders.entries()){
    const p=person(tree.ids?.[i])
    html+=p&&p.id!==keeper?.id?personLink(p,'Helped plant this tree'):stat('Planted by',escape(name))
  }
  const promise=tree.storyId&&t.lives?.history?.find(s=>s.id===tree.storyId)
  if(promise)html+=item('lives:'+escape(promise.id),'BookHeart',escape(promise.title),'The promise behind this pear tree')
  html+=titleLine('Lifetime harvest')+harvest(tree,h)
  if(tree.recipientName){
    const guest=person(tree.recipientId)
    if(guest){
      const host=h.building(guest.homeId)
      const bond=keeper?.relations?.find(r=>r.id===guest.id)?.type
      html+=personLink(guest,[living?'Receives fruit':'Received fruit',bond,host?.name].filter(Boolean).map(escape).join(' · '))
    }else html+=stat('Gift recipient',escape(tree.recipientName))
  }
  html+=history(t,tree.history,h)
  html+=item('orchard','Trees','All heirloom trees','Compare harvests and gifts')
  return {title:escape(tree.name),sub:kind(tree)+' · '+(home?escape(home.name):'Family orchard'),html}
}

export function orchardPanel(t,h,id){
  const orchard=t.orchard||{},trees=orchard.trees||[]
  const chosen=id&&trees.find(tree=>tree.id===id)
  if(chosen)return treePanel(t,h,chosen)
  const living=trees.filter(tree=>tree.stage!=='lost')
  const {titleLine,escape,item,icon}=h
  const title='Heirloom trees'
  if(!trees.length){
    const html=`<div class="orchard-pair">${specimen(false,'red')}${specimen(true,'gold')}</div>`
      +titleLine('The first planting')
      +'<p>A couple may plant an apple tree to celebrate a lasting marriage. A neighbour who keeps an orchard promise can leave a pear tree to the next generation.</p>'
      +'<p>When the first tree takes root, its keepers, harvests and gifts will appear here.</p>'
      +item('saga:pippin','BookOpen','Saffron Pippin','Follow an apple tree through the years')
      +item('lives','BookHeart','Town stories','Follow a promise')
      +item('relationships','Heart','Bonds','Meet the families')
    return {title,sub:'Household orchards',html}
  }
  let html=harvest(orchard,h)
  html+='<p class="fruit-caption">Lifetime harvests across the town. Keepers often send fruit to relatives or to a neighbour with a lean pantry.</p>'
  const row=(tree,i)=>{
    const home=h.building(tree.homeId),lost=tree.stage==='lost'
    const where=[tree.keeperName,home?.name].filter(Boolean).join(' · ')
    const label=tree.fruit>0&&!lost?plural(tree.fruit,kind(tree).toLowerCase()):stages[tree.stage]
    return `<button type="button" class="fruit-row${lost?' fruit-past':''}" data-act="orchard:${escape(tree.id)}">
      ${specimen(tree.species==='pear',i)}<span><b>${escape(tree.name)}</b><small>${escape(where||kind(tree))}</small>
      <em>${escape(label||kind(tree))}${lost?'':' · '+Math.round(tree.health)+'% health'}</em></span>${icon('ChevronRight',15)}</button>`
  }
  if(living.length){
    const last=tree=>tree.history?.find(e=>e.kind!=='blossom')?.time??tree.planted
    living.sort((a,b)=>last(b)-last(a)||b.planted-a.planted)
    html+=titleLine('By the cottages')+living.slice(0,4).map(row).join('')
    if(living.length>4){
      // Keep the list unfolded when the live inspector refreshes at dusk.
      const open=typeof document!=='undefined'&&document.querySelector('#panel .orchard-more[open]')
      html+='<details class="orchard-more"'+(open?' open':'')+'><summary>'+plural(living.length-4,'more tree')+'</summary>'+
        living.slice(4).map((tree,i)=>row(tree,i+4)).join('')+'</details>'
    }
  }
  if(orchard.inheritances)html+=h.stat('Changes of keeper',count(orchard.inheritances,h))
  if(orchard.lost)html+=h.stat('Trees lost over the years',count(orchard.lost,h))
  html+=houseLedger(orchard,h)
  html+=history(t,orchard.history,h,trees)
  const lost=trees.filter(tree=>tree.stage==='lost')
  if(lost.length)html+=titleLine('Trees remembered')+lost.map((tree,i)=>row(tree,i+living.length)).join('')
  html+=item('economy:households','HandCoins','Household accounts','See family savings and expenses')
  const homes=new Set(living.map(tree=>tree.homeId))
  const sub=living.length?plural(living.length,'living tree')+' · '+plural(homes.size,'household'):'Household planting records'
  return {title,sub,html}
}
