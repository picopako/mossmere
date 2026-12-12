import {skyStatus,cityNames,calfNames} from './skyLife.js'
import {rng} from './geometry.js'

const icons={sphere:'Orbit',organ:'Music',voices:'BookOpen',atlas:'Map'}
export function instrumentPanel(t,id,h,world){
  const {item,stat,titleLine,escape}=h
  const s=t.sky,room=world.room
  const list=room?.id==='sanctum'?room.exhibits:null
  const inst=list?.get(id)?.userData
  const status=skyStatus(t)
  const songs=s.songs.map((song,i)=>item('hearCall:'+i,'Music',escape(song),'Hear the harp and whale answer')).join('')
  const sub=escape(s.cityName)+' · '+(list?room.era.name:cityNames[s.city])
  let title='Choir of Tides',html=''
  if(inst){
    title=inst.name
    const k=s.keepers[inst.keeper]
    html='<p>'+escape(inst.description)+'</p>'
    html+=item('sky:keeper-'+inst.keeper,icons[id],escape(k.name),escape(k.role))
    if(id==='voices'||id==='organ'){
      if(s.calf)html+=item('calf','Wind',escape(s.childName),calfNames[s.calfStage])
      html+=titleLine('Songs learned on the crossing')
      html+=songs||'<p>The book is blank. Listen for the first melody when the ferry reaches the garden pier.</p>'
    }else if(id==='atlas'){
      const correspondents=Object.values(s.people).filter(p=>p.letters).sort((a,b)=>b.letters-a.letters)
      if(correspondents.length){
        html+=titleLine('Letters from the valley')
        for(const p of correspondents.slice(0,5))html+=item('sky:friend-'+p.id,'Feather',escape(p.name),p.letters+(p.letters===1?' letter':' letters'))
      }else html+='<p>The scribe has yet to receive a letter from the valley.</p>'
    }else{
      html+=stat('Visits to the valley',s.visits)+stat('Trust',s.trust+'%')
      html+=item('skycity','Landmark',escape(s.cityName),cityNames[s.city])
    }
    const note=s.history.find(e=>e.type==='letter'&&e.keeper===inst.keeper)
    if(note)html+=titleLine('Latest reply')+'<p class="quote">'+escape(note.text)+'</p>'
    html+=item('instrument','BookOpen','All four stations')
  }else{
    html='<p>Over a reflecting pool, the star cradle turns in a brass frame. The keepers use it to chart the way home.</p>'
    if(list){
      for(const {userData:data} of list.values()){
        const k=s.keepers[data.keeper]
        html+=item('instrument:'+data.id,icons[data.id],data.name,escape(k.name)+' · '+escape(k.role))
      }
    }
    if(songs)html+=titleLine('The most recent melody')+item('hearCall:'+(s.songs.length-1),'Music',escape(s.songs.at(-1)),'Listen to the call')
  }
  html+=item('enterSanctum','Focus','View the whole sanctuary')
  if(status.active)html+=item('vista:skygarden','Telescope','Outside on the terraces')
  html+=item('sky','Wind','The migration',escape(s.name))
  return {title,sub,html}
}

// Each glass note on the railing remembers a different phrase in G pentatonic.
// The singer bends through its opening interval one octave below the harp,
// with a filtered breath before the first pitch and a trailing harmonic.
const scale=[55,57,59,62,64,67,69,71,74,76,79]
const frequency=n=>440*Math.pow(2,(n-69)/12)
const channels=new WeakMap()
export function playCall(sound,song,room){
  if(!song||!sound.enabled||!sound.ctx)return
  const ctx=sound.ctx,at=ctx.currentTime+.025,rand=rng('choir:'+song)
  const old=channels.get(ctx)
  if(old){
    old.gain.cancelScheduledValues(at)
    old.gain.setTargetAtTime(0,at,.026)
  }
  const bus=ctx.createGain()
  bus.connect(sound.bus);bus.connect(sound.send)
  channels.set(ctx,bus)
  const motif=[3,5,6,8,7,5].map((v,i)=>scale[i===5?5:v+Math.floor(rand()*3)-1])
  const pace=.194+rand()*.062
  const beats=[0,1,2.5,4,5,7]
  function envelope(t,d,peak,attack){
    const v=ctx.createGain()
    v.connect(bus)
    v.gain.setValueAtTime(0,t)
    v.gain.linearRampToValueAtTime(peak,t+attack)
    v.gain.exponentialRampToValueAtTime(.00001,t+d)
    return v
  }
  const pulses=[]
  for(const [i,n] of motif.entries()){
    const t=at+pace*beats[i]
    pulses.push(t)
    sound.oscillator(envelope(t,1.276,.075,.008),i%2?'silk':'chime',frequency(n+12),t,t+1.28)
    sound.oscillator(envelope(t,.924,.035,.006),'harp',frequency(n),t,t+.93)
  }
  const start=at+pace*4.37
  const air=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
  air.buffer=sound.noise
  filter.type='bandpass'
  filter.frequency.setValueAtTime(177,start)
  filter.frequency.exponentialRampToValueAtTime(913,start+.49)
  filter.frequency.exponentialRampToValueAtTime(241,start+2.12)
  filter.Q.value=1.8
  air.connect(filter).connect(envelope(start,2.7,.132,.412))
  air.start(start,0,2.71)
  for(const [partial,amp] of [[1,.137],[2,.036],[3.013,.014]]){
    const t=start+.112,d=2.87
    const v=envelope(t,d,amp,.61)
    const hz=frequency(motif[0]-18)*partial
    const call=sound.oscillator(v,'sine',hz,t,t+d)
    for(let i=1;i<=84;i++){
      const f=i/84
      const bend=-5.3*Math.exp(-22*f)+9.1*Math.sin(f*3.83)+.443*Math.sin(f*13.4)+.118*Math.sin(f*67)
      call.frequency.exponentialRampToValueAtTime(hz*Math.pow(2,bend/12),t+d*f)
    }
  }
  if(room?.id==='sanctum')room.call={ctx,pulses,start}
}
