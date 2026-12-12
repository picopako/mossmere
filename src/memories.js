import {advance,bless,createTown,ensureRegion} from './sim.js'
// Rebuild a moment from the seed and a short list of inputs. No characters,
// markup, money, arbitrary state or code are accepted from another player.
const maxDays=1200
const maxChoices=900
export const canRevisit=(t,when=t.time)=>t.chronicle?.version===4&&when>=0&&when<=maxDays&&when<=t.time
export function memoryCode(t,when=t.time){
  if(!canRevisit(t,when))return ''
  const inputs=t.chronicle.choices.filter(([at])=>at<=when)
  if(inputs.length>maxChoices)return ''
  const {upgradedAt,earlierInputs,fourthAt,thirdInputs}=t.chronicle
  const events=inputs.map(([time,power])=>(power==='ward'?'w':'h')+time)
  if(upgradedAt!=null&&when<upgradedAt)return ['v2',when,...events].join('~')
  const third=fourthAt!=null&&when<fourthAt
  // Insert the most recent change first so the older input indices remain
  // valid. Equal times are legal, including a spell on either side of a move.
  if(fourthAt!=null&&!third)events.splice(thirdInputs,0,'n'+fourthAt)
  if(upgradedAt!=null)events.splice(earlierInputs,0,'m'+upgradedAt)
  return [third?'v3':'v4',when,...events].join('~')
}
export function replay(seed,name,code){
  if(!code||code.length>24000)return null
  const [version,at,...tokens]=code.split('~')
  const validNumber=n=>/^(?:0|[1-9]\d*)(?:\.\d+)?(?:e-\d+)?$/.test(n)&&Number.isFinite(+n)
  if(!['v2','v3','v4'].includes(version)||!validNumber(at)||+at>maxDays||tokens.length>maxChoices+2)return null
  const inputs=[]
  let prev=0,third=false,fourth=false,choices=0
  for(const token of tokens){
    const t=token.slice(1),k=token[0]
    if(!/^[hwmn]/.test(token)||!validNumber(t)||+t<prev||+t>+at)return null
    prev=+t
    if(k==='m'){
      if(third||fourth||version==='v2')return null
      third=true
    }else if(k==='n'){
      if(fourth||version!=='v4')return null
      fourth=true
    }else if(++choices>maxChoices)return null
    inputs.push([+t,k])
  }
  if(version==='v4'&&third&&!fourth)return null
  const generation=version==='v2'||third?2:version==='v3'||fourth?3:4
  const town=createTown(seed,name,generation)
  function to(time){
    advance(town,time-town.time)
    town.time=Math.max(time,town.tick/12)
  }
  for(const [time,k] of inputs){
    to(time)
    if(k==='m'){delete town.rebuilding;ensureRegion(town)}
    else if(k==='n'){delete town.beforeFourth;ensureRegion(town)}
    else if(!bless(town,k==='w'?'ward':'harvest'))return null
  }
  to(+at)
  if(town.beforeFourth){delete town.rebuilding;delete town.beforeFourth;ensureRegion(town)}
  return town
}

export function historyPanel(t,h,visiting){
  const {calendar,date,escape,item,titleLine,icon,format}=h
  const glyph={Spring:'Sprout',Summer:'Sun',Autumn:'Leaf',Winter:'Snowflake'}
  let html=visiting?item('returnTown','ArrowLeft','Return to the saved town','Replay changes stay in this visit'):''
  if(canRevisit(t))html+=item('shareMoment','MapPinned','Copy this moment','Recreate this date with your blessings')
  if(!t.chronicle)return html+'<p>The town predates the seasonal archive. The chronicle still holds its recent events.</p>'
  html+='<p>Select a season to revisit its opening morning. Time starts paused. You can let that version of the valley unfold without changing your saved town.</p>'
  const marks=t.chronicle.seasons
  let year
  for(const mark of marks){
    const c=calendar(t,mark.time)
    if(year!==c.year){year=c.year;html+=titleLine('Year '+year)}
    const open=canRevisit(t,mark.time)
    html+=`<button class="season-mark" ${open?'data-act="revisit:'+mark.time+'"':'disabled'}>
      ${icon(glyph[c.season],20)}<span><strong>${c.season}</strong> · ${escape(mark.title)}
      <small>${format(mark.people)} people · ${format(mark.places)} places · ${format(mark.gold)} gold</small>
      <small>${mark.forest}% woodland · ${mark.relics} of 7 relics</small></span>${open?icon('ChevronRight',15):''}</button>`
  }
  if(t.time>maxDays)html+='<p>Replay links cover the first 25 years of town history.</p>'
  return html
}
