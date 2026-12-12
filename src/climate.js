// A deterministic front for each day lets the bell tower make a forecast
// without reading ahead in the simulation's random stream.
const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(max,x))
const fixed=n=>Math.round(n*100)/100||0
const dayOf=t=>Math.floor(t.tick/12+1/3+1e-7)
function draw(seed,day,what){
  let h=2166136261
  for(const c of seed+'#'+day+'#'+what)h=Math.imul(h^c.charCodeAt(0),16777619)
  h=Math.imul(h^h>>>16,0x7feb352d);h=Math.imul(h^h>>>15,0x846ca68b)
  return ((h^h>>>16)>>>0)/4294967296
}
export function forecast(t,day=dayOf(t)){
  const r=(key,offset=0)=>draw(t.seed,day+offset,key)
  const summer=Math.cos((day-17)*Math.PI/24)
  const front=r('barometer')*.67+r('barometer',-1)*.23+r('barometer',-2)*.1
  const wind=Math.round(4+Math.abs(front-.51)*23+13*r('gust'))
  const low=Math.round(5.9+summer*10.8+5*(r('night')-.5))||0
  const high=low+Math.round(5+5*front+3*r('noon'))
  const sunrise=fixed(6.36-summer*1.95),sunset=fixed(18.76+summer*1.95)
  const winter=day%48>=36
  const wet=front<.466-.074*summer
  const weather=!day?'Clear':wet&&(winter||high<3)?'Snow':wet?front<.226?'Storm':'Rain':front<.54-.05*summer?'Mist':'Clear'
  const rain=weather==='Storm'?21+Math.round(r('rain')*17):weather==='Rain'?6+Math.round(r('rain')*11):weather==='Snow'?4+Math.round(r('rain')*5):0
  return {day,high,low,weather,rain,wind:wind+(weather==='Storm'?24:0),sunrise,sunset,pressure:Math.round(989+44*front)}
}
const tempAt=(front,hour)=>fixed(front.low+(front.high-front.low)*(.5+.5*Math.cos((hour-15)*Math.PI/12)))
export function ensureClimate(t){
  if(t.climate)return t.climate
  const day=dayOf(t),today=forecast(t,day)
  // Keep the weather already visible in an older saved town through midnight.
  if(t.weather&&t.weather!==today.weather){
    today.weather=t.weather
    today.rain=({Storm:28,Rain:10,Snow:6})[t.weather]||0
  }
  return t.climate={today,temperature:tempAt(today,(8+t.tick*2)%24),moisture:66,wetness:.18,snow:0,ice:0,
    drought:0,runoff:0,thaw:0,yield:1,history:[],dry:false,lastFlood:-10,forecast:[1,2,3,4].map(n=>forecast(t,day+n))}
}
export function climateStep(t,hour,record){
  const s=ensureClimate(t),e=t.ecology
  if(hour===0){
    const day=dayOf(t)
    s.history.unshift({...s.today,moisture:s.moisture,snow:s.snow,harvest:s.yield})
    if(s.history.length>48)s.history.pop()
    s.today=forecast(t,day);s.forecast=[1,2,3,4].map(n=>forecast(t,day+n))
    s.runoff=0;s.thaw=0
  }
  const f=s.today,temp=s.temperature=tempAt(f,hour)
  const snowing=t.weather==='Snow',raining=t.weather==='Storm'||t.weather==='Rain'
  const rain=raining?(f.rain||8)/12:0
  const daylight=hour>f.sunrise&&hour<f.sunset
  const thaw=Math.min(s.snow,Math.max(0,temp-.6)*(daylight?.061:.018))
  const evap=(daylight?.41:.11)*(.59+Math.max(0,temp)*.058+f.wind*.014)*(raining?.23:1)
  const ground=s.moisture
  const water=rain+thaw*.7
  const retained=water*(.48+e.forest*.0042)
  s.snow=fixed(clamp(s.snow+(snowing?(f.rain||6)/12:0)-thaw,0,52))
  s.ice=fixed(clamp(s.ice+Math.max(-.23,Math.min(.091,(-temp-1)*.017))*(1-e.flow*.003)))
  s.wetness=fixed(clamp(s.wetness+water*.18+(t.weather==='Mist'?.03:0)-evap*.075))
  const irrigation=Math.min(.45,e.storage*.007)*clamp((60-ground)/25)
  s.moisture=fixed(clamp(ground+retained+irrigation-evap,0,100))
  s.runoff=fixed(s.runoff+water-retained+Math.max(0,ground+retained-100))
  s.thaw=fixed(s.thaw+thaw)
  if(hour===6){
    s.drought=s.moisture<30?s.drought+1:0
    s.yield=fixed(clamp(1-.012*Math.max(0,36-s.moisture)-.009*Math.max(0,s.moisture-90)-.067*s.ice,.64,1))
    if(s.drought===2){
      s.dry=true
      record(t,'weather','The lower fields go dry','The roots are short of water. The weir can release stored water into the barley furrows until rain returns.','farm',null,{landscape:true})
    }else if(s.dry&&s.moisture>=36){
      s.dry=false
      record(t,'weather','Water reaches the roots','Moisture has returned to the barley terraces. The dark earth holds a footprint again.','farm',null,{landscape:true})
    }
    if(s.thaw>1.4&&t.time-s.lastFlood>5){
      s.lastFlood=t.time
      record(t,'weather','A rush of meltwater','The ice in the hills has begun to break. The millpond is catching the runoff before it reaches the lower bank.','mill',null,{landscape:true})
    }
  }
}
