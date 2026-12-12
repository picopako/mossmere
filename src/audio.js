// An original tune in 6/8. Each row gives the harp voicing, then the
// woodwind part as [eighth-note offset, MIDI pitch, length in eighth notes].
const music = [
  [[43,50,59,62,67], [[2.5,67,.5],[3,71,2],[5,69,1]]],
  [[42,50,57,62,66], [[0,66,3.5],[4,62,1],[5,64,1]]],
  [[40,47,55,59,64], [[0,67,2],[2,69,1],[3,71,2.5]]],
  [[36,48,55,60,64], [[0,72,3],[3.5,71,.5],[4,67,2]]],
  [[45,52,57,60,64], [[0,69,2.5],[3,64,2],[5,67,1]]],
  [[38,45,54,57,62], [[0,66,2],[2,64,1],[3,62,2.5]]],
  [[43,50,59,62,67], [[0,59,1.5],[1.5,62,1.5],[3,67,3.5]]],
  [[38,50,57,62,66], [[4,62,1],[5,66,1]]],
  [[43,50,59,62,67], [[0,67,2.5],[3,71,2],[5,69,1]]],
  [[47,54,59,62,66], [[0,74,4.25],[4.5,71,.5],[5,69,1]]],
  [[36,48,55,60,64], [[0,67,2],[2,64,1],[3,67,2],[5,69,1]]],
  [[35,47,55,59,62], [[0,71,4.5]]],
  [[45,52,57,60,64], [[0,72,1.5],[1.5,71,1.5],[3,69,2],[5,67,1]]],
  [[38,45,55,57,62], [[0,69,2],[2,67,1],[3,66,1.5],[4.5,62,1.5]]],
  [[43,50,59,62,67], [[0,67,6.6]]],
  [[43,50,57,62,67], []],
]
const harpPatterns = [
  [0,1,2,4,3,2], [0,1,3,2,-1,1], [0,2,3,4,-1,3], [0,1,2,3,1,-1],
]
const cues = {
  select: [67,74], close: [67,62], harvest: [55,62,67,71,74,79,83],
  ward: [47,54,62,66,71,78,83], growth: [60,64,67,72],
  heroes: [55,62,67,71,69,74], war: [35,42,47], monster: [40,47,54,52],
  magic: [64,71,78,83,86], trade: [74,79], society: [67,71], weather: [62,57],
}
const hz = midi => 440 * 2 ** ((midi - 69) / 12)
const between = (a, b) => a + Math.random() * (b - a)
const pi2 = Math.PI * 2

export class Soundscape {
  constructor() {
    this.enabled = false
    this.world = { hour: 9, weather: 'Clear', season: 'Spring' }
    this.lastEvent = -10
    this.lastClick = -10
    this.bar = 0
  }

  async setEnabled(enabled) {
    this.enabled = !!enabled
    clearInterval(this.clock)
    clearTimeout(this.stop)
    if (!enabled && !this.ctx) return false
    try {
      if (!this.ctx) this.init(new AudioContext({ latencyHint: 'playback' }))
      const c = this.ctx, t = c.currentTime
      this.output.gain.cancelScheduledValues(t)
      this.output.gain.setTargetAtTime(enabled ? .83 : 0, t, enabled ? .12 : .028)
      if (enabled) {
        // Resume synchronously within the original click gesture on mobile.
        const resume = c.resume()
        this.nextBar = Math.max(this.nextBar || 0, t + .06)
        this.nextBird = t + 1.5
        this.nextWater = t + .5
        this.update(this.world)
        this.pump()
        this.clock = setInterval(() => this.pump(), 240)
        await resume
      } else {
        this.stop = setTimeout(() => { if (!this.enabled) c.suspend().catch(() => {}) }, 190)
      }
    } catch {
      this.enabled = false
      clearInterval(this.clock)
    }
    return this.enabled
  }

  init(c) {
    this.ctx = c
    this.output = c.createGain()
    this.output.gain.value = 0
    this.output.connect(c.destination)
    this.bus = c.createDynamicsCompressor()
    this.bus.threshold.value = -14
    this.bus.ratio.value = 3
    this.bus.knee.value = 9
    this.bus.attack.value = .004
    this.bus.release.value = .27
    this.bus.connect(this.output)

    // A short diffuse stereo room gives all instruments the same acoustic space.
    const room = c.createConvolver()
    const impulse = c.createBuffer(2, Math.round(c.sampleRate * 1.9), c.sampleRate)
    const stream = c.createBuffer(2, c.sampleRate * 4, c.sampleRate)
    for (let ch = 0; ch < 2; ch++) {
      const ir = impulse.getChannelData(ch), noise = stream.getChannelData(ch)
      let smooth = 0
      for (let i = 0; i < noise.length; i++) {
        noise[i] = Math.random() * 2 - 1
        smooth += (noise[i] - smooth) * .48
        if (i < ir.length && i > .023 * c.sampleRate) ir[i] = smooth * (1 - i / ir.length) ** 4
      }
    }
    room.buffer = impulse
    this.send = c.createGain()
    this.send.gain.value = .33
    this.send.connect(room).connect(this.bus)
    this.noise = stream
    this.brook = this.layer(980, -0.47, 1.1)
    this.sky = this.layer(4500, .19, .7)
    this.wind = this.layer(275, .33, 1.6)
    this.fire = this.layer(163, -.08, 1.65)
    // The extra high partials in a pluck decay faster than its body resonance.
    const timbre = amplitudes => c.createPeriodicWave(
      new Float32Array(amplitudes.length + 1), Float32Array.from([0, ...amplitudes])
    )
    this.waves = {
      harp: timbre([1,.42,.23,.12,.07,.055,.025,.038,.025,.018,.016,.01]),
      silk: timbre([1,.32,.07,.02,.018]),
      flute: timbre([1,.22,.083,.034,.019,.021,.013]),
      bow: timbre([1,.47,.29,.26,.12,.11,.08,.06,.035,.038,.02,.025]),
      chime: timbre([1,.09,.14,.016,.04]),
    }
  }

  layer(freq, pan, q) {
    const c = this.ctx, source = c.createBufferSource()
    const filter = c.createBiquadFilter(), volume = c.createGain(), place = c.createStereoPanner()
    source.buffer = this.noise
    source.loop = true
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = q
    volume.gain.value = 0
    place.pan.value = pan
    source.connect(filter).connect(volume).connect(place).connect(this.bus)
    source.start(0, between(0, 3))
    return volume.gain
  }

  update(world) {
    Object.assign(this.world, world)
    if (!this.enabled || !this.ctx) return
    const { weather, season, hour, room, below, hearth } = this.world
    const night = hour >= 20 || hour < 6
    const wet = weather === 'Storm' ? 1.5 : weather === 'Rain' ? 1 : 0
    const winter = season === 'Winter' || weather === 'Snow'
    const {vista,play,sea}=this.world
    const key = [night, wet, winter, weather, room, below, hearth,vista,play,sea].join()
    if (key === this.ambience) return
    this.ambience = key
    const t = this.ctx.currentTime
    const outside = sea ? .68 : below ? .045 : room ? .21 : 1
    const brook=({falls:3.27,crossing:2.81,glass:1.48,quay:1.87,shore:1.23})[vista]||1
    const air=vista?.startsWith('flight-')?3.6:vista==='spire'||vista==='aerie'?1.94:1
    this.brook.setTargetAtTime(sea ? .098 : (winter ? .018 : night ? .035 : .044)*outside*brook, t, .64)
    this.sky.setTargetAtTime(sea ? .002 : (.0025 + wet * .023)*outside, t, .66)
    this.wind.setTargetAtTime(sea ? .008 : ((winter ? .046 : .025) + wet * .068)*outside*air, t, .91)
    this.fire.setTargetAtTime(hearth ? .079 : 0,t,.56)
    this.nextRoom=t+.68
  }

  // All short-lived nodes are owned by scheduled sources and automatically
  // collected when those sources finish. The JS timer never drives note timing.
  voice(at, pan, wet = true) {
    const c = this.ctx, volume = c.createGain(), place = c.createStereoPanner()
    place.pan.value = pan
    volume.gain.setValueAtTime(0, at)
    volume.connect(place).connect(this.bus)
    if (wet) place.connect(this.send)
    return volume
  }

  oscillator(voice, kind, frequency, at, end) {
    const osc = this.ctx.createOscillator()
    if (kind !== 'sine') osc.setPeriodicWave(this.waves[kind])
    osc.frequency.value = frequency
    osc.connect(voice)
    osc.start(at)
    osc.stop(end)
    return osc
  }

  pluck(note, at, amp, pan, glass = false) {
    const freq = hz(note)
    const tail = (glass ? 1.85 : 2.6) * Math.min(1.22, (360 / freq) ** .25)
    const body = this.voice(at, pan)
    body.gain.linearRampToValueAtTime(amp, at + .009)
    body.gain.exponentialRampToValueAtTime(amp * .25, at + tail * .17)
    body.gain.exponentialRampToValueAtTime(.00001, at + tail)
    this.oscillator(body, glass ? 'chime' : 'silk', freq, at, at + tail)
    const shimmer = this.voice(at, pan)
    shimmer.gain.linearRampToValueAtTime(amp * (glass ? .22 : .44), at + .004)
    shimmer.gain.exponentialRampToValueAtTime(.00001, at + (glass ? 1.2 : .43))
    this.oscillator(shimmer, glass ? 'sine' : 'harp', freq * (glass ? 2.008 : 1.004), at, at + 1.2)
  }

  sustain(note, at, duration, amp, pan, flute) {
    const v = this.voice(at, pan), release = flute ? .23 : .86
    const attack = Math.min(duration * .4, flute ? .088 : .75)
    const end = at + duration + release
    v.gain.linearRampToValueAtTime(amp, at + attack)
    v.gain.linearRampToValueAtTime(amp * .78, at + duration)
    v.gain.exponentialRampToValueAtTime(.00001, end)
    const osc = this.oscillator(v, flute ? 'flute' : 'bow', hz(note), at, end)
    if (!flute) {
      const pair = this.oscillator(v, 'bow', hz(note) * 1.0038, at, end)
      pair.detune.setValueAtTime(-2, at)
      pair.detune.linearRampToValueAtTime(1.7, end)
    } else {
      const pitch = osc.detune
      pitch.setValueAtTime(-21, at)
      pitch.linearRampToValueAtTime(1, at + attack)
      for (let i = .12; i < duration + release; i += .027) {
        pitch.linearRampToValueAtTime(Math.sin(i * pi2 * 4.7) * Math.min(i * 13, 8), at + i)
      }
      // A breath of filtered air at each woodwind attack.
      const air = this.ctx.createBufferSource(), filter = this.ctx.createBiquadFilter()
      const gain = this.ctx.createGain()
      air.buffer = this.noise
      filter.type = 'bandpass'
      filter.frequency.value = hz(note) * 2.1
      filter.Q.value = 1.8
      gain.gain.setValueAtTime(.91, at)
      gain.gain.setTargetAtTime(.24, at + attack, .054)
      air.connect(filter).connect(gain).connect(v)
      air.start(at, 0, duration + release)
    }
  }

  // A wooden principal pipe with a softly voiced octave and a brief
  // chiff. The manual and pedal share the bar of the valley theme.
  pipe(note,at,length,amp,pan){
    const voice=this.voice(at,pan),freq=hz(note)
    const end=at+length+.19,g=voice.gain
    g.linearRampToValueAtTime(amp,at+.041)
    g.linearRampToValueAtTime(amp*.87,at+length)
    g.exponentialRampToValueAtTime(.00001,end)
    for(const [ratio,power] of [[1,1],[2.002,.34],[3,.105],[4.008,.07]]){
      const stop=this.ctx.createGain()
      stop.gain.value=power
      stop.connect(voice)
      const pipe=this.oscillator(stop,'sine',freq*ratio,at,end)
      pipe.detune.setValueAtTime(15,at)
      pipe.detune.linearRampToValueAtTime(0,at+.034)
    }
  }

  // Whale calls are quiet glissandi with independent upper partials. The
  // family name sets the interval. A calf answers after the long phrase.
  crossingCall(note,at,young){
    const key=Array.from(this.world.voice||'').reduce((h,c)=>(h*31+c.codePointAt(0))&65535,0)
    const root=hz(note+(young?12:0))
    const span=young?1.19:2.43,pan=young?.44:-.35
    for(let i=1;i<=4;i++){
      const start=at+i*.012
      const voice=this.voice(start,pan)
      const a=(young?.018:.024)/i**1.6
      const g=voice.gain
      g.linearRampToValueAtTime(a,start+span*.23)
      g.linearRampToValueAtTime(a*.62,start+span*.54)
      g.exponentialRampToValueAtTime(.00001,start+span)
      const osc=this.oscillator(voice,'sine',root*i*.76,start,start+span)
      osc.frequency.exponentialRampToValueAtTime(root*i,start+span*.18)
      osc.frequency.exponentialRampToValueAtTime(root*i*(1.14+(key%6)*.032),start+span*.53)
      osc.frequency.exponentialRampToValueAtTime(root*i*(young?.98:.65),start+span*.92)
      for(let j=0;j<27;j++)osc.detune.linearRampToValueAtTime(sinCall(j,i),start+span*j/27)
    }
    function sinCall(j,i){return (4+i)*Math.sin(j*1.91)+13*Math.sin(.78*j)}
  }

  phrase(at) {
    const { hour, weather, war, monster, season } = this.world
    const night = hour >= 20 || hour < 6
    const tense = war || monster || weather === 'Storm'
    const index = this.bar % 16, verse = Math.floor(this.bar / 16) % 4
    const [chord, melody] = music[index]
    const beat = (night ? .414 : .382) + (index === 15 ? .035 : 0)
    const winter = season === 'Winter'
    const pattern = harpPatterns[(index + verse) % 4]
    if(this.world.whale&&index%4===0){
      this.crossingCall(chord[0],at,false)
      if(this.world.calf)this.crossingCall(chord[1],at+1.77,true)
    }
    if(this.world.organ){
      this.pipe(chord[0],at,beat*5.8,.039,.26)
      for(const i of [0,3]){
        this.pipe(chord[1],at+i*beat,beat*2.8,.018,.27)
        this.pipe(chord[i===0?2:3],at+i*beat,beat*2.8,.014,.32)
      }
      for(const [offset,note,n] of melody)this.pipe(note,at+beat*offset,beat*n*.94,.049,.42)
      this.bar++;this.nextBar=at+beat*6
      return
    }
    if(this.world.sea){
      // A submerged bass and a bell returning from the other shore. On
      // pilgrimage days a second boat joins in on the answering phrase.
      this.sustain(chord[0]-5,at,beat*5.92,.015,-.19,false)
      for(const i of this.world.pilgrims?[0,2,3,5]:[0,3]){
        const note=chord[[2,0,4,3,0,4][i]]+12,when=at+i*beat
        this.pluck(note,when,.022,-.61,true)
        this.pluck(note,when+.278,.007,.72,true)
      }
    }
    // Each commissioned play has its own little refrain. Repeat it against
    // the score's changing chords so a returning patron can recognise it.
    if(this.world.play){
      const score=Array.from(this.world.play,x=>x.codePointAt(0))
      const rhythm=.229,beatPattern=[0,2,3,4,6,7]
      for(const b of beatPattern){
        const step=score[(b+8*(index%2))%score.length]%3+2
        const pitch=chord[step]+(index%4===3?0:12)
        this.pluck(pitch,at+rhythm*b,.034,-.26,true)
        if(b===0||b===4)this.sustain(chord[0],at+rhythm*b,rhythm*3.8,.022,.23,false)
        if(b%2===0)this.sustain(pitch-12,at+rhythm*b+.026,rhythm*1.6,.028,.17,true)
      }
      this.bar++;this.nextBar=at+rhythm*8
      return
    }
    if(this.world.vista==='glass')for(const i of [2,3,4])this.pluck(chord[i]+12,at+.19*i,.012,.46,true)
    const quiet = night || weather === 'Mist' || this.world.below
    if(this.world.celebrating&&!this.world.room&&!this.world.below){
      for(const offset of [0,3])this.pluck(chord[3]+12,at+offset*beat,.019,.6,true)
    }
    const accompaniment = quiet ? .034 : .044
    pattern.forEach((step, i) => {
      if (step < 0 || (quiet && i === 4)) return
      const accent = i === 0 ? 1.38 : i === 3 ? 1 : .7
      this.pluck(chord[step], at + i * beat + between(0, .014), accompaniment * accent, -.3 + i * .055)
    })
    for (let i = 0; i <= 2; i++) {
      this.sustain(chord[i], at + i * .055, beat * 5.85, (tense ? .015 : .009) * (i ? .73 : 1), (i - 1) * .48, false)
    }
    // Alternate the lead between a breathy pipe, an answering harp and
    // instrumental rests. Keep phrase boundaries intact as the world changes.
    for (const [offset, pitch, length] of melody) {
      const start = at + offset * beat
      if (verse === 2 && index < 8) continue
      if ((verse === 1 && index < 8) || (verse === 3 && index >= 8) || (winter && index < 4)) {
        this.pluck(pitch, start, .052, .4, winter)
      } else {
        this.sustain(pitch - (verse === 3 ? 12 : 0), start, length * beat * .92, quiet ? .032 : .044, .19, true)
      }
    }
    this.bar++
    this.nextBar = at + beat * 6
  }

  nature(at, bird) {
    const pan = bird ? between(-.91, .91) : between(-.76, -.18)
    const base = bird ? between(1530, 2380) : between(450, 920)
    const count = bird ? 3 : 2
    for (let i = 0; i < count; i++) {
      const t = at + i * (bird ? .174 : .097)
      const len = bird ? between(.094, .16) : .072
      const v = this.voice(t, pan, bird)
      const amp = (bird ? .008 : .004) * between(.45, 1)
      v.gain.linearRampToValueAtTime(amp, t + .017)
      v.gain.exponentialRampToValueAtTime(.00001, t + len)
      const osc = this.oscillator(v, 'sine', base, t, t + len)
      osc.frequency.setValueAtTime(base * (i % 2 ? 1.19 : .92), t)
      osc.frequency.exponentialRampToValueAtTime(base * (bird ? 1.38 : 1.95), t + .55 * len)
      osc.frequency.exponentialRampToValueAtTime(base * (bird ? .9 : 2.1), t + len)
    }
  }

  indoorSound(at) {
    const {room,below,busy,hearth}=this.world
    if(below){
      this.nature(at,false)
      this.pluck(72+([0,7,12][this.bar%3]),at+.11,.004,.62,true)
      return
    }
    if(hearth){
      // Short irregular attacks from the log fire, with a quieter second pop.
      for(let i=0;i<2;i++){
        const start=at+i*between(.085,.23),node=this.ctx.createBufferSource()
        const v=this.voice(start,between(-.18,.08),false)
        v.gain.linearRampToValueAtTime(i?.006:.011,start+.003)
        v.gain.exponentialRampToValueAtTime(.00001,start+.073)
        node.buffer=this.noise;node.connect(v);node.start(start,between(0,3),.08)
      }
    }
    if(busy&&room?.startsWith('guild-')){
      const chord=music[(this.bar+15)%16][0]
      if(room==='guild-west'){
        // The shuttle knocks, then the beater taps twice on the warp.
        for(const d of [0,.33,.41]){
          const t=at+d,v=this.voice(t,d?.38:-.38)
          v.gain.linearRampToValueAtTime(.013,t+.003)
          v.gain.exponentialRampToValueAtTime(.00001,t+.071)
          this.oscillator(v,'silk',d?331:224,t,t+.078)
        }
      }else{
        this.pluck(chord[2]+12,at,.012,.22,true)
        this.pluck(chord[room==='guild-ridge'?4:3]+12,at+.21,.008,-.42,true)
      }
    }
    if(room==='wizard'||room==='chapel'||room==='vault'){
      const chord=music[(this.bar+15)%16][0]
      this.pluck(chord[3]+(room==='wizard'?12:0),at,.023,.23,true)
      this.pluck(chord[4]+12,at+.39,.011,-.4,true)
    }
    if(busy&&(room==='smithy'||room==='inn')){
      const smithy=room==='smithy'
      for(const offset of smithy?[0,.48,.99]:[0,.12]){
        this.pluck(smithy?76:91,at+offset,smithy?.014:.006,.52,true)
        this.pluck(smithy?89:96,at+offset+.008,.004,.53,true)
      }
    }
  }

  pump() {
    if (!this.enabled) return
    const now = this.ctx.currentTime
    const { weather, season, hour } = this.world
    if (this.nextBar < now + .65) this.phrase(Math.max(now + .04, this.nextBar))
    if(this.world.room||this.world.below){
      if(this.nextRoom<now+.4){
        this.indoorSound(Math.max(now+.04,this.nextRoom))
        this.nextRoom=now+between(2.4,5.3)
      }
      return
    }
    if (this.nextBird < now + .4) {
      if (hour >= 5 && hour <= 18 && weather === 'Clear' && season !== 'Winter') {
        this.nature(Math.max(now + .04, this.nextBird), true)
      }
      this.nextBird = now + between(6, 13)
    }
    if (this.nextWater < now + .4) {
      if (season !== 'Winter') this.nature(Math.max(now + .04, this.nextWater), false)
      this.nextWater = now + between(1.2, 4.2)
    }
  }

  footsteps(seconds){
    if(!this.enabled||!this.ctx||seconds<.04)return
    const c=this.ctx
    for(let i=0;i<Math.ceil(seconds/.36);i++){
      const at=c.currentTime+.055+i*.34,node=c.createBufferSource()
      const foot=this.voice(at,i%2?.12:-.12,false)
      const filter=c.createBiquadFilter()
      filter.type='lowpass';filter.frequency.value=between(470,780)
      foot.gain.linearRampToValueAtTime(.097,at+.014)
      foot.gain.exponentialRampToValueAtTime(.0001,at+.135)
      node.buffer=this.noise;node.connect(filter).connect(foot)
      node.start(at,between(0,3),.14)
    }
  }
  clockChime(strike) {
    if(!this.enabled||!this.ctx)return
    const at=this.ctx.currentTime+.015, note=[62,57,55][strike]
    this.pluck(note,at,.078,-.08,true)
    this.pluck(note+12,at+.006,.029,.06,true)
    this.pluck(note+19,at+.012,.016,.11,true)
  }
  cue(type) {
    const notes = cues[type]
    if (!notes || !this.enabled || !this.ctx) return
    const t = this.ctx.currentTime + .012
    const click = type === 'select' || type === 'close'
    const boon = type === 'harvest' || type === 'ward'
    const danger = type === 'monster' || type === 'war'
    if (click) {
      if (t - this.lastClick < .1) return
      this.lastClick = t
    } else {
      if (t - this.lastEvent < 3.5 && !boon) return
      this.lastEvent = t
    }
    const spacing = click ? .045 : danger ? .17 : .096
    notes.forEach((note, i) => {
      const at = t + i * spacing, pan = (i / notes.length - .45) * .57
      this.pluck(note, at, (boon ? .081 : click ? .042 : .053) * .93 ** i, pan, !danger)
      if (danger) this.sustain(note - 12, at, .75, .023, pan, false)
    })
  }
}
