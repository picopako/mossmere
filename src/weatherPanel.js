import {skyAlmanac} from './horizonAlmanac.js'
import {eclipseReadout} from './horizonWatch.js'
import {auroraReadout} from './horizonAurora.js'
export {updateEclipseWatch} from './horizonWatch.js'
import './weather.css'
const glyph={Rain:'CloudRain',Storm:'CloudLightning',Mist:'CloudFog',Snow:'Snowflake',Clear:'Sun'}
const hh=n=>String(Math.floor(n)).padStart(2,'0')+':'+String(Math.floor(n%1*60)).padStart(2,'0')
const degrees=n=>Math.round(n)+'°'
export function climatePanel(t,h){
  const {icon,calendar,titleLine,stat}=h,c=t.climate,f=c.today
  const items=[f,...c.forecast]
  const forecasts=items.map((day,index)=>{
    const {season,day:ordinal}=calendar(t,day.day)
    return `<div class="forecast-day" data-tip="${day.weather} · ${day.rain} mm precipitation · Wind ${day.wind} km/h"><small>${index?season.slice(0,3)+' '+ordinal:'Today'}</small>${icon(glyph[day.weather],21)}<span>${day.weather}</span><b>${degrees(day.high)} <i>${degrees(day.low)}</i></b></div>`
  }).join('')
  const trends=c.history.slice(0,13).reverse().concat({...f,moisture:c.moisture})
  const graph=trends.length<2?'':`<figure class="water-history"><figcaption>Soil moisture <b>${Math.round(c.moisture)}%</b></figcaption><svg viewBox="0 0 300 44" aria-hidden="true"><path d="M0 33H300M0 22H300M0 11H300" stroke="#bda57225"/><path d="M0 32H300" stroke="#d8997066" stroke-dasharray="3 4"/><polyline fill="none" stroke="#8bc8c2" stroke-linejoin="round" stroke-width="2" points="${trends.map((s,i)=>(i*298/(trends.length-1)+1)+','+(42-s.moisture*.4)).join(' ')}"/></svg><small>${trends.length} days to today</small></figure>`
  return `<div class="weather-panel">
    <div class="weather-head">${icon(glyph[t.weather],31)}<b>${degrees(c.temperature)}C</b><div>${t.weather} · ${f.wind} km/h<small>${f.pressure} hPa · ${f.rain} mm today</small></div></div>
    <div class="sun-hours">${icon('Sunrise',16)} ${hh(f.sunrise)}<span></span>${icon('Sunset',16)} ${hh(f.sunset)}</div>
    <div class="five-days">${forecasts}</div></div>`+graph+
    (!graph?stat('Soil moisture',Math.round(c.moisture)+'%'):'')+
    (c.snow||c.ice?stat('Snow cover · River ice',Math.round(c.snow)+' cm · '+Math.round(c.ice*100)+'%'):'')+
    (c.thaw>.1?stat('Snow melted today',c.thaw.toFixed(1)+' cm'):'')+
    skyRecord(t,h)+
    (c.dry?'<p>The roots are drying out. Today’s harvest is down '+Math.round((1-c.yield)*100)+'% before irrigation.</p>':'')
}

function moonplate(a){
  const outer=Math.sin(a)>=0?1:0,inner=Math.cos(a)>=0?outer:1-outer
  const terminator=(Math.abs(Math.cos(a))*21).toFixed(2)
  let stars=''
  for(let i=0;i<55;i++){
    const x=(109*i+157*i*i+41)%293,y=(i*i+7*i+17)%76
    stars+='<circle cx="'+x+'" cy="'+y+'" r="'+(.32+.53*(i%5)/5)+'" fill="#b6dbec" opacity="'+(.26+.13*(i%5))+'"/>'
  }
  return `<svg viewBox="0 0 304 83" preserveAspectRatio="xMinYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="mineralSky" x1="0" x2="1" y1=".22" y2=".39"><stop stop-color="#233657"/><stop offset=".55" stop-color="#192a3e"/><stop offset="1" stop-color="#13232d"/></linearGradient>
      <linearGradient id="distantBluffs" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#4a797e"/><stop offset="1" stop-color="#2b3f54"/></linearGradient>
      <radialGradient id="moonstone" cx=".31" cy=".2" r=".88"><stop stop-color="#fffbe2"/><stop offset="1" stop-color="#dbbd7e"/></radialGradient>
    </defs>
    <rect width="305" height="83" fill="url(#mineralSky)"/>${stars}
    <g transform="translate(45 36)">
      <circle r="27" stroke="#8badba" opacity=".69" stroke-width=".75" stroke-dasharray="1 3.20" fill="none"/>
      <circle r="29" stroke="#c0c9b5" opacity=".34" stroke-width=".5" fill="none"/>
      <circle r="24.7" fill="#e5d6a9" opacity=".055"/><circle r="21" stroke="#c7b994" stroke-width=".72" fill="#10192b"/>
      <path d="M0 -21A21 21 0 0 ${outer} 0 21A${terminator} 21 0 0 ${inner} 0 -21" fill="url(#moonstone)"/>
      <g fill="#465267" opacity=".23"><circle cx="-8" cy="8" r="5"/><circle cx="12" cy="3" r="3"/><circle cx="7" cy="-7" r="4"/><circle cx="-10" cy="-11" r="2.5"/><circle cx="5" cy="14" r="1.5"/></g>
      <path d="M0 -32v6m-32 26h6M26 0h6M0 26v6" stroke="#d3bd77"/>
    </g>
    <path d="M0 58L9 63 17 58 32 69 41 66 52 72 69 59 76 63 84 60 95 67 111 65 126 71 163 72 194 78 221 69 234 71 248 65 256 70 265 61 281 65 295 55 305 60V84H0" fill="url(#distantBluffs)"/>
    <path d="M0 64L15 72 30 68 45 78 60 73 66 75 80 67 106 76 132 74 155 78 182 81 203 78 226 80 237 76 264 72 269 74 289 67 304 65V84H0" fill="#152633"/>
    <path d="M248 21l18 7 11 -9 7 12 10 1" stroke="#d1c28c" opacity=".34" stroke-width=".6" fill="none"/>
    <g fill="#f6e0a7"><circle cx="248" cy="21" r=".96"/><circle cx="266" cy="28" r="1.42"/><circle cx="277" cy="19" r="1.65"/><circle cx="284" cy="31" r=".85"/><circle cx="294" cy="32" r="1.1"/></g>
  </svg>`
}

function skyRecord(t,h){
  const a=skyAlmanac(t),date=h.calendar(t,a.when)
  const {label,status,description}=eclipseReadout(t,h.calendar,a.eclipse)
  const lights=auroraReadout(t,h.calendar,a.aurora)
  const watch=a.active?'Tonight':a.day===a.when?'At dusk':date.season+' '+date.day
  return `<div class="sky-diary">
    <div class="moon-plate">${moonplate(a.angle)}<div class="moon-count"><b>${a.phase}</b>
      <small>${a.light}% lit · ${a.sky}</small></div></div>
    <div class="next-stars"><span>${h.icon('Sparkles',15)}Meteor shower</span><span>${watch}</span></div>
    <strong>${a.name}</strong>
    <button data-act="vista:shore">Look from the shore ${h.icon('ChevronRight',14)}</button>
    <button class="eclipse-watch" data-act="vista:eclipse" aria-label="${description}">
      <span class="eclipse-seal" aria-hidden="true"></span>
      <span><b>${status}</b><small>${label}</small></span>
      ${h.icon('ChevronRight',14)}
    </button>
    <button class="aurora-watch" data-act="vista:borealis" data-visible="${lights.visible}" aria-label="${lights.description}">
      <svg viewBox="0 0 44 44" width="38" height="38" aria-hidden="true">
        <defs>
          <linearGradient id="boreal-green" x1=".46" y1=".1" x2=".59" y2=".99">
            <stop stop-color="#b484ff" stop-opacity=".08"/><stop offset=".55" stop-color="#65dcc9" stop-opacity=".62"/>
            <stop offset=".9" stop-color="#bafabe"/>
          </linearGradient>
          <clipPath id="arctic-plate"><circle cx="22" cy="22" r="20.5"/></clipPath>
        </defs>
        <g clip-path="url(#arctic-plate)">
          <circle cx="22" cy="22" r="21" fill="#122440"/>
          <path d="M-3 9Q8 1 16 5T31 0L41 -2V16Q32 22 24 19C15 17 13 11 0 25Z" fill="url(#boreal-green)" opacity=".71"/>
          <path d="M1 11Q9 17 21 10T43 5V19C32 17 32 30 19 26Q10 22 1 29Z" fill="url(#boreal-green)"/>
          <path d="M-1 33L9 26 13 29 23 22 29 29 36 25 47 34V45H-1Z" fill="#284661"/>
          <path d="M-3 35L8 29 15 33 23 27 32 32 38 30 48 38V45H-3Z" fill="#0d1c2b"/>
          <path d="M10 9v5m-2.5-2.5h5m19 3v3m-1.5-1.5h3m-10-9v2.5" stroke="#e4ebd7" stroke-width=".88"/>
        </g>
        <circle cx="22" cy="22" r="20.5" fill="none" stroke="#96d4c6" stroke-width=".8"/>
      </svg>
      <span><b>${lights.title}</b><small>${lights.detail}</small></span>
      ${h.icon('ChevronRight',14)}
    </button>
  </div>`
}
