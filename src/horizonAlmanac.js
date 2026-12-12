import {rng,TAU,smooth} from './geometry.js'
import {auroraState} from './horizonAurora.js'

const phases=['Full moon','Waning gibbous','Last quarter','Waning crescent','New moon','Waxing crescent','First quarter','Waxing gibbous']
const showers=['The Golden Sheaf','The Rook’s Flight','The Seven Forges','The River of Glass','The Stag’s Crown','The Spinner’s Thread','The Silver Lance','The Swan’s Feathers']
const skies={Clear:'Clear skies',Mist:'Veiled by mist',Snow:'Snow clouds',Rain:'Rain clouds',Storm:'Storm clouds'}

// One of the year's four new moons crosses the sun. All orbital elements
// are drawn from independent seeds so opening the sky cannot change a save.
const lunarOffset=seed=>(rng(seed+'-firmament')()-.5)*.65
const orbits=[]
function conjunction(seed,year){
  const orbit=orbits[year%2]
  if(orbit?.seed===seed&&orbit.year===year)return orbit
  const draw=rng(seed+':eclipse:'+year)
  const hour=9.25+Math.round(draw()*6)/4
  const newMoon=year*48+Math.floor(draw()*4)*12+6-lunarOffset(seed)*12/TAU
  const peak=Math.round(newMoon)+(hour-8)/24
  const radius=1.059+draw()*.033,impact=(draw()-.5)*.076,inclination=(draw()-.5)*.68
  const duration=(158+Math.floor(draw()*37))/1440
  return orbits[year%2]={seed,year,peak,newMoon,hour,impact,inclination,radius,duration}
}

// Intersection of two circular discs in units of the sun's apparent radius.
// The lens lingers over second and third contact so totality can be seen
// even at the usual rate of one simulated day every 48 seconds.
function obscured(r,d){
  if(d>=1+r-1e-7)return 0
  if(d<=r-1+1e-7)return 1
  const a=Math.acos((d*d+1-r*r)/(2*d))
  const b=Math.acos((d*d+r*r-1)/(2*d*r))
  return (a+r*r*b-d*Math.sin(a))/Math.PI
}
export function solarEclipse({seed,time}){
  const year=Math.floor((time+1/3)/48)
  let c=conjunction(seed,year)
  if(time>c.peak+c.duration*.5)c=conjunction(seed,year+1)
  const u=2*(time-c.peak)/c.duration
  const active=Math.abs(u)<1
  const path=active?Math.sqrt((1+c.radius)**2-c.impact**2)*u*(.16+.84*Math.abs(u)):0
  const distance=Math.hypot(path,c.impact)
  const coverage=active?obscured(c.radius,distance):0
  const darkness=.38*coverage+.62*coverage**8
  return {peak:c.peak,hour:c.hour,duration:c.duration,active,total:coverage===1,coverage,darkness,
    x:path*Math.cos(c.inclination)-c.impact*Math.sin(c.inclination),
    y:path*Math.sin(c.inclination)+c.impact*Math.cos(c.inclination),radius:c.radius}
}

// A 12-night lunar cycle, one seeded shower in every six-night interval.
// A shower that began yesterday evening is still visible after midnight.
export function skyAlmanac(town){
  const {seed,time}=town
  const hour=(time*24+8)%24
  const {sunrise=6,sunset=18}=town.climate?.today||{}
  const day=Math.floor(time+1/3+1e-7)
  const night=hour<sunrise?day-1:day
  const c=conjunction(seed,Math.floor(day/48))
  // Let this month's orbit pass exactly through new moon at conjunction.
  const shift=(c.newMoon-c.peak)*(1-smooth(0,1,Math.abs(time-c.peak)))
  const angle=TAU*(((time+shift)/12)%1)+lunarOffset(seed)
  const phase=phases[(Math.round(angle*8/TAU)+8)%8]
  const light=Math.round(50+50*Math.cos(angle))
  const index=Math.floor(night/6)
  const choose=slot=>slot*6+Math.floor(6*rng(seed+':meteors:'+slot)())
  let when=choose(index)
  if(when<night)when=choose(index+1)
  const active=when===night&&(hour>=sunset||hour<sunrise)
  const name=showers[Math.floor(rng(seed+':meteors-name:'+when)()*showers.length)]
  return {phase,light,angle,when,active,name,night,day,eclipse:solarEclipse(town),
    aurora:auroraState(town),sky:skies[town.weather]||'Clear skies'}
}
