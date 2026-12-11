export type SoundEvent = 'move' | 'delivery' | 'blocked' | 'undo' | 'win' | 'star' | 'chest' | 'daily' | 'toggle' | 'click'
export type Track = 'menu' | 'gameplay'

const tracks: Record<Track, string> = { menu: 'menu-loop', gameplay: 'gameplay-loop' }

const masterVolume = 0.8
// The loops are the one prominent sound; the effects sit 8 dB down and lose everything above 2.5 kHz.
const musicVolume = 0.45
const effectsVolume = 0.4
const effectsCutoff = 2500
// Motion sounds sit about 6 dB under the delivery and the win, so a run of moves never drowns the reward.
const motionVolume = 0.5
// The dock thunk lands when the sliding parcel arrives.
const arrival = 0.12

type Voice = { source: AudioScheduledSourceNode; gain: GainNode }

type Output = {
  context: AudioContext
  master: GainNode
  effects: GainNode
  music: GainNode
  // Quiet sounds go to motion, the rest to accent; both feed the effects gain through the muffling filter.
  motion: GainNode
  accent: GainNode
  // A short dark room tail for the unlock sounds.
  room: ConvolverNode
  noise: AudioBuffer
  // A loop's element exists only once it first plays: some engines fetch the file as soon as the element is made.
  players: Partial<Record<Track, HTMLAudioElement>>
}

// The effects are muted industrial sounds made on the spot: relay clicks, magnet thunks, pneumatic hisses and a low hum.
class Synth {
  readonly voices: Voice[] = []
  private readonly output: Output
  private readonly target: GainNode

  constructor(output: Output, quiet: boolean) {
    this.output = output
    this.target = quiet ? output.motion : output.accent
  }

  private envelope(at: number, attack: number, duration: number, peak: number) {
    const gain = this.output.context.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(peak, at + attack)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
    gain.connect(this.target)
    return gain
  }

  tone(at: number, from: number, to: number, duration: number, peak: number, cutoff: number) {
    const { context } = this.output
    const source = context.createOscillator()
    source.frequency.setValueAtTime(from, at)
    if (to !== from) source.frequency.exponentialRampToValueAtTime(to, at + duration)
    this.play(source, at, duration, 0.004, peak, 'lowpass', cutoff)
    return this
  }

  noise(at: number, type: BiquadFilterType, frequency: number, duration: number, peak: number, { q = 1, attack = 0.001, room = false } = {}) {
    const source = this.output.context.createBufferSource()
    source.buffer = this.output.noise
    const gain = this.play(source, at, duration, attack, peak, type, frequency, q)
    if (room) gain.connect(this.output.room)
    return this
  }

  // A relay or a switch: a very short muffled band of noise.
  click(at: number, frequency: number, peak: number, room = false) {
    return this.noise(at, 'bandpass', frequency, 0.018, peak, { q: 1.2, room })
  }

  // A magnet seating: a falling low sine with a soft knock on top.
  thunk(at: number, from: number, to: number, duration: number, peak: number) {
    this.tone(at, from, to, duration, peak, 600)
    return this.noise(at, 'lowpass', 500, 0.03, 0.5)
  }

  // A pneumatic puff: soft noise with a slow attack.
  hiss(at: number, duration: number, peak: number) {
    return this.noise(at, 'bandpass', 1800, duration, peak, { q: 0.7, attack: 0.02 })
  }

  // A mains hum that swells and fades.
  hum(at: number, duration: number, frequency: number, peak: number) {
    const source = this.output.context.createOscillator()
    source.type = 'sawtooth'
    source.frequency.value = frequency
    this.play(source, at, duration, duration * 0.4, peak, 'lowpass', 450)
    return this
  }

  private play(source: AudioScheduledSourceNode, at: number, duration: number, attack: number, peak: number,
    type: BiquadFilterType, frequency: number, q = 1) {
    const filter = this.output.context.createBiquadFilter()
    filter.type = type
    filter.frequency.value = frequency
    filter.Q.value = q
    const gain = this.envelope(at, attack, duration, peak)
    source.connect(filter).connect(gain)
    if (source instanceof AudioBufferSourceNode) source.start(at, Math.random() * 0.5, duration)
    else source.start(at)
    source.stop(at + duration + 0.02)
    source.onended = () => {
      source.disconnect()
      filter.disconnect()
      gain.disconnect()
    }
    this.voices.push({ source, gain })
    return gain
  }
}

// Petr's picks from the sound board, 8 December 2026.
const sounds: Record<SoundEvent, { quiet: boolean; make: (synth: Synth, at: number) => void }> = {
  move: { quiet: true, make: (synth, at) => synth.click(at, 700, 0.8).tone(at, 220, 120, 0.03, 0.4, 500) },
  delivery: {
    quiet: false,
    make: (synth, at) => synth.thunk(at + arrival, 140, 55, 0.13, 0.9),
  },
  blocked: { quiet: true, make: (synth, at) => synth.noise(at, 'lowpass', 350, 0.04, 0.6).tone(at, 90, 50, 0.09, 0.9, 300) },
  undo: { quiet: true, make: (synth, at) => synth.hiss(at, 0.09, 0.25) },
  win: { quiet: false, make: (synth, at) => synth.click(at, 1000, 0.7).hum(at + 0.02, 0.48, 100, 0.22).hum(at + 0.02, 0.48, 150, 0.08) },
  star: { quiet: false, make: (synth, at) => synth.click(at, 1000, 0.5).thunk(at + 0.03, 180, 90, 0.08, 0.5) },
  chest: {
    quiet: false,
    make: (synth, at) => synth.click(at, 1100, 0.6, true).click(at + 0.09, 800, 0.6, true).thunk(at + 0.2, 100, 45, 0.2, 0.8),
  },
  daily: { quiet: false, make: (synth, at) => synth.hiss(at, 0.15, 0.3).click(at + 0.14, 1000, 0.6, true) },
  toggle: { quiet: false, make: (synth, at) => synth.click(at, 1200, 0.45).click(at + 0.04, 900, 0.35) },
  click: { quiet: false, make: (synth, at) => synth.tone(at, 600, 600, 0.03, 0.2, 1500) },
}
// Every sound of these events stops when the next of them starts, so nothing rings across moves.
const moveEvents: ReadonlySet<SoundEvent> = new Set(['move', 'delivery', 'blocked', 'undo'])

export class GameAudio {
  private output: Output | undefined
  private heardInput = false
  private motionVoices: Voice[] = []
  private effectsOn = true
  private musicOn = true
  private audible = true
  private track: Track | undefined

  private readonly base: string

  // Files are served next to the page; portal builds use a relative base.
  constructor(base: string) {
    this.base = base
  }

  // Called from user input: the first call creates the context and only then fetches the music, so start-up stays light.
  unlock(fromInput = false): void {
    if (typeof AudioContext !== 'function') return
    if (fromInput) this.heardInput = true

    if (!this.output || this.output.context.state === 'closed') {
      this.output = this.connect(new AudioContext())
      this.update(this.effectsOn, this.musicOn, this.audible)
    }

    this.resume()
    this.syncMusic()
  }

  update(effects: boolean, music: boolean, audible: boolean): void {
    this.effectsOn = effects
    this.musicOn = music
    this.audible = audible
    if (this.output) {
      this.output.master.gain.value = audible && (effects || music) ? masterVolume : 0
      this.output.effects.gain.value = effects ? 1 : 0
      this.output.music.gain.value = music ? musicVolume : 0
      // iOS leaves the context interrupted after a hidden tab or an ad; coming back is worth a try before the next tap.
      if (audible) this.resume()
    }
    this.syncMusic()
  }

  setTrack(track: Track | undefined): void {
    if (this.track === track) return
    this.track = track
    this.syncMusic()
  }

  play(event: SoundEvent, delay = 0): void {
    if (!this.output || !this.effectsOn || !this.audible) return

    const now = this.output.context.currentTime + delay
    const sound = sounds[event]
    const synth = new Synth(this.output, sound.quiet)
    if (moveEvents.has(event)) this.cutMotion(now)
    sound.make(synth, now)
    if (moveEvents.has(event)) this.motionVoices = synth.voices
  }

  private cutMotion(at: number) {
    for (const { source, gain } of this.motionVoices) {
      // Holding the current level before the short ramp keeps the cut from clicking.
      gain.gain.cancelScheduledValues(at)
      gain.gain.setValueAtTime(gain.gain.value, at)
      gain.gain.setTargetAtTime(0, at, 0.002)
      source.stop(at + 0.01)
    }
  }

  private resume() {
    const output = this.output
    if (!output || output.context.state === 'running') return
    void output.context.resume().catch((error: unknown) => {
      if (!(error instanceof DOMException)) throw error
      // Outside a gesture the browser may refuse; the next tap resumes it.
      if (error.name === 'NotAllowedError') return
      if (error.name !== 'InvalidStateError') throw error
      if (this.output === output) this.output = undefined
    })
  }

  private connect(context: AudioContext): Output {
    // The master gain is created first: portal tests read it as the overall volume.
    const master = context.createGain()
    const effects = context.createGain()
    const music = context.createGain()
    master.connect(context.destination)
    music.connect(master)
    const level = context.createGain()
    level.gain.value = effectsVolume
    const muffle = context.createBiquadFilter()
    muffle.type = 'lowpass'
    muffle.frequency.value = effectsCutoff
    muffle.Q.value = 0.5
    effects.connect(level).connect(muffle).connect(master)
    const motion = context.createGain()
    motion.gain.value = motionVolume
    motion.connect(effects)
    const accent = context.createGain()
    accent.connect(effects)

    const noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
    const samples = noise.getChannelData(0)
    for (let index = 0; index < samples.length; index++) samples[index] = Math.random() * 2 - 1
    const room = context.createConvolver()
    const tail = context.createBuffer(2, Math.ceil(context.sampleRate * 0.35), context.sampleRate)
    for (let channel = 0; channel < 2; channel++) {
      const decay = tail.getChannelData(channel)
      for (let index = 0; index < decay.length; index++) decay[index] = (Math.random() * 2 - 1) * (1 - index / decay.length) ** 3
    }
    room.buffer = tail
    const roomLevel = context.createGain()
    roomLevel.gain.value = 0.35
    room.connect(roomLevel).connect(accent)
    return { context, master, effects, music, motion, accent, room, noise, players: {} }
  }

  private player(output: Output, track: Track) {
    const existing = output.players[track]
    if (existing) return existing
    const element = new Audio(`${this.base}audio/${tracks[track]}.${this.extension()}`)
    element.loop = true
    element.preload = 'none'
    // Routing the element through the graph lets one gain mute it, which iOS ignores on element.volume.
    output.context.createMediaElementSource(element).connect(output.music)
    output.players[track] = element
    return element
  }

  private extension() {
    return new Audio().canPlayType('audio/ogg; codecs="opus"') ? 'ogg' : 'm4a'
  }

  // Only the current loop plays, and only while music is on and the game is heard; a muted tab or an ad pauses it.
  private syncMusic() {
    const output = this.output
    // The first board of a new player opens without a tap; the music files wait for one.
    if (!output || !this.heardInput) return
    const current = this.musicOn && this.audible ? this.track : undefined
    for (const [track, element] of Object.entries(output.players)) {
      if (track !== current) element.pause()
    }
    if (!current) return
    const element = this.player(output, current)
    if (!element.paused) return
    element.play().catch((error: unknown) => {
      // Without a fresh gesture the browser may refuse; the next unlock from input tries again.
      // A pause that lands before playback starts aborts the request, which is the intended outcome.
      if (!(error instanceof DOMException) || (error.name !== 'NotAllowedError' && error.name !== 'AbortError')) throw error
    })
  }
}
