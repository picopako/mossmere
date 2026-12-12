import {rng,clamp,smooth,TAU} from './geometry.js'

// A stable magnetic latitude for each valley. Increased particle flux can
// push the auroral oval far south, especially near the winter solstice.
function magneticNight(seed,evening){
  const random=rng(seed+':aurora:'+evening)
  const wind=random(),phase=random()*TAU
  const latitude=49+19*rng(seed+':magnetic-pole')()
  const winter=.5+.5*Math.cos((evening-41)*TAU/48)
  const storm=smooth(.784,.963,wind)**2
  const flux=clamp((.023+.1*wind**2+.905*storm)*(.68+.016*(latitude-49)+.32*winter))
  return {latitude,winter,flux,phase,evening,tilt:(random()-.5)*.34}
}

// The night belongs to the date of its dusk, including the hours after
// midnight. Reading the spell history never touches the simulation RNG.
export function auroraState(town){
  const {time,seed,weather}=town
  const {sunrise=6,sunset=18}=town.climate?.today||{}
  const hour=(time*24+8)%24
  const day=Math.floor(time+1/3+1e-7)
  const evening=hour<sunrise?day-1:day
  const base=magneticNight(seed,evening)
  const darkness=Math.max(smooth(sunset+.35,sunset+1.86,hour),1-smooth(sunrise-1.6,sunrise-.14,hour))
  const transmission=({Mist:.32,Rain:.074,Storm:.008,Snow:.092})[weather]??1
  let magic=0
  for(const e of town.events||[]){
    if(e.time<time-.48)break
    if(e.time>time)continue
    const force=e.spell==='aurora'?1:e.spell==='rift'?.29:e.spell==='ward'?.185:0
    if(force)magic=Math.max(magic,force*(1-smooth(.065,.46,time-e.time)))
  }
  const power=clamp(base.flux+magic)
  const strength=power*darkness*transmission
  return {...base,day,magic,power,darkness,strength,transmission}
}

export function auroraReadout(town,calendar,current=auroraState(town)){
  const {day,power,magic,darkness,strength,transmission}=current
  const visible=strength>.15
  let detail
  if(visible){
    detail=magic>.55?'Violet fire · Starfall Tower':power>.72?'Brilliant curtains · North':power>.4?'Active ribbons · North':'Faint glow · North'
  }else if(power>.44&&darkness>.32&&transmission<.5){
    detail='Active behind the clouds'
  }else{
    // At first light the overnight display belongs to yesterday, but the
    // first upcoming opportunity is this evening, even before sunrise.
    let next=day
    while(next<=day+48&&magneticNight(town.seed,next).flux<.6)next++
    const d=calendar(town,next)
    const year=d.year!==calendar(town).year?' · Year '+d.year:''
    detail=next>day+48?'Quiet skies':next===day?'Strong activity tonight':'Strong activity · '+d.season+' '+d.day+year
  }
  const title='Northern lights'
  return {title,detail,visible,description:'View the northern lights · '+detail}
}
