import {memoryCode,replay} from './memories.js'
import {calendar} from './sim.js'
import {readSaga} from './sagaIndex.js'
import {fromURL} from './momentIndex.js'

const format='Mossmere town 1'
const prefix='mossmere.v1.'
const maxBytes=32768
const invalid='Choose a Mossmere town file or paste a complete replay link.'
const unavailable='This town needs a recorded history within the replay window of 25 years and 900 blessings.'
const storageError='The town could not be saved. Check browser storage permissions and available space.'

// A numeric seed in an older town must stay numeric during reconstruction.
// The URL and localStorage always address the seed by its string spelling.
function validSeed(seed){
  if(Number.isSafeInteger(seed))return true
  return typeof seed==='string'&&seed.length>0&&seed.length<=32&&seed===seed.trim()
    &&!/[\u0000-\u001f\u007f-\u009f\ud800-\udfff\ufffd]/u.test(seed)
}

// Detect accidental edits before running a long replay. The checksum is
// not a trust boundary. The simulator validates and applies every action.
function checksum(fields){
  const text=JSON.stringify(fields)
  let hash=2166136261
  for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619)
  return (hash>>>0).toString(16).padStart(8,'0')
}

function history(town){
  if(!town||!validSeed(town.seed)||!Array.isArray(town.chronicle?.choices))return ''
  const code=memoryCode(town)
  return code.length<=24000?code:''
}
export function canExportTown(town){return !!history(town)}

export function townArchive(town){
  const code=history(town)
  if(!code)throw new Error(unavailable)
  const fields=[format,town.seed,code]
  return JSON.stringify([...fields,checksum(fields)])
}

export function downloadTown(town,browser=window){
  const data=townArchive(town)
  const date=calendar(town)
  const name=String(town.name).replace(/[^a-zA-Z0-9-]/g,'').slice(0,40)||'Mossmere'
  const a=browser.document.createElement('a')
  a.download=name+'-Y'+date.year+'-'+date.season+'-'+date.day+'.json'
  a.href=browser.URL.createObjectURL(new Blob([data],{type:'application/json'}))
  try{
    browser.document.body.append(a)
    a.click()
    return a.download
  }finally{
    a.remove()
    browser.setTimeout(()=>browser.URL.revokeObjectURL(a.href),30000)
  }
}

function decode(text,nameFor){
  if(typeof text!=='string'||text.length>maxBytes)throw new Error(invalid)
  text=text.trim()
  if(text.startsWith('[')){
    let fields
    try{fields=JSON.parse(text)}catch{throw new Error('The Mossmere save file is incomplete.')}
    if(!Array.isArray(fields)||fields.length!==4||fields[0]!==format
      ||!validSeed(fields[1])||typeof fields[2]!=='string'||typeof fields[3]!=='string')throw new Error(invalid)
    if(checksum(fields.slice(0,3))!==fields[3])throw new Error('This save file has changed or is damaged. Export a fresh copy.')
    return {seed:fields[1],code:fields[2],link:false}
  }

  // Treat a link only as a source of seed and history. No remote request,
  // script, camera setting or destination from the link is ever used.
  let url
  try{url=new URL(text)}catch{throw new Error(invalid)}
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw new Error(invalid)
  const query=url.searchParams,scene=query.get('scene')
  if(query.getAll('scene').length>1||query.getAll('seed').length>1)throw new Error(invalid)
  if(query.has('saga')){
    const s=readSaga(url.href,nameFor)
    if(!s||scene||!validSeed(s.chapter.seed))throw new Error(invalid)
    return {seed:s.chapter.seed,code:s.chapter.code,link:true}
  }
  if(scene&&scene!=='visit'){
    const row=fromURL(url.href)
    if(!row||query.has('seed')||url.hash)throw new Error(invalid)
    return {seed:row.seed,code:row.code,link:true}
  }
  const seed=query.get('seed')
  if(!validSeed(seed)||!url.hash.startsWith('#moment='))throw new Error(invalid)
  return {seed,code:url.hash.slice(8),link:true}
}

export function readTownArchive(text,nameFor){
  const {seed,code,link}=decode(text,nameFor)
  const name=nameFor(String(seed))
  const town=replay(seed,name,code)
  if(!town||!town.buildings?.length||!town.people?.length||town.seed!==seed||
    !Number.isFinite(town.time)||Math.abs(town.time-Number(code.split('~')[1]))>1e-8||
    town.chronicle?.version!==4||!memoryCode(town)){
    throw new Error('This replay is invalid or outside the supported history window.')
  }
  return {town,link}
}

function stamp(town){
  const {year,season,day,hour,minute}=calendar(town)
  const pad=n=>String(n).padStart(2,'0')
  return season+' '+day+', Year '+year+' at '+pad(hour)+':'+pad(minute)
}
function conflict(existing,live){
  if(!live&&existing===null)return ''
  let old=live
  if(!old){try{old=JSON.parse(existing)}catch{}}
  const when=Number.isFinite(old?.time)&&old.time>=0?' from '+stamp(old):''
  return '\n\nThis replaces the town already saved under this seed'+when+'. Its previous history will be lost. Cancel to export it first.'
}

// Each localStorage write is atomic. Change the active seed first and
// restore it on failure so the only destructive write is the final one.
function commit(storage,key,seed,town,game){
  if(!game.visiting&&String(game.town.seed)!==seed){
    storage.setItem(prefix+game.town.seed,JSON.stringify(game.town))
  }
  const previous=storage.getItem('currentTown')
  if(previous!==seed)storage.setItem('currentTown',seed)
  try{storage.setItem(key,JSON.stringify(town))}
  catch(error){
    if(previous!==seed){
      if(previous===null)storage.removeItem('currentTown')
      else storage.setItem('currentTown',previous)
    }
    throw error
  }
}

export async function importTown(game,source,browser=window){
  let text=source
  if(source instanceof Blob){
    if(!source.size||source.size>maxBytes)throw new Error('Choose a Mossmere save file of 32 KB or less.')
    try{text=await source.text()}catch{throw new Error('Could not read this save file. Please select it again.')}
  }
  const {town,link}=readTownArchive(text,game.nameFor)
  const seed=String(town.seed),key=prefix+seed
  let storage,existing
  try{storage=browser.localStorage;existing=storage.getItem(key)}catch{throw new Error(storageError)}
  const live=!game.visiting&&String(game.town.seed)===seed?game.town:null
  const question=(link?'Continue from this replay as a saved town?':'Import this town and continue playing?')
    +'\n\n'+town.name+' · Seed '+JSON.stringify(seed)+'\n'+stamp(town)+' · '+town.population+' residents'
    +conflict(existing,live)+'\n\nOther towns will be kept.'
  if(!browser.confirm(question))return false

  const destination=new URL(browser.location.href)
  destination.search='';destination.hash=''
  destination.searchParams.set('seed',seed)
  let unchanged
  try{unchanged=storage.getItem(key)===existing}catch{throw new Error(storageError)}
  if(!unchanged)throw new Error('This save changed in another tab. Review it before importing again.')
  try{commit(storage,key,seed,town,game)}catch{throw new Error(storageError)}

  // main.js also checks this flag on visibilitychange and pagehide. Without
  // it the departing tab could immediately overwrite a restored town.
  game.importing=true
  browser.history.replaceState(null,'',destination.href)
  browser.location.reload()
  return true
}
