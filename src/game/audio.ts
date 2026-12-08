export type SoundEvent = 'move' | 'delivery' | 'blocked' | 'undo' | 'win' | 'star' | 'chest' | 'daily' | 'toggle' | 'click'
export type Track = 'menu' | 'gameplay'

const samples = ['slide', 'deliver', 'invalid', 'win', 'star', 'chest', 'toggle', 'click'] as const
type Sample = typeof samples[number]
const tracks: Record<Track, string> = { menu: 'menu-loop', gameplay: 'gameplay-loop' }

const masterVolume = 0.8
// The loops sit under the effects, which carry the feedback for each move.
const musicVolume = 0.45
// Motion sounds sit about 6 dB under the delivery and the win, so a run of moves never drowns the reward.
const motionVolume = 0.5
// The dock tone lands when the sliding parcel arrives.
const arrival = 0.12

// A cue plays a sample from `start` when given, otherwise from where the sound begins in the file, cut to its length with a fade-out, or the synthetic move tick.
// Quiet cues run through the motion gain, 6 dB under the rest.
type Cue = { sample: Sample; start?: number; length?: number; fade?: number; offset?: number; quiet?: boolean } | { tick: true }
// Every sound of these events stops when the next of them starts, so nothing rings across moves.
const moveEvents: ReadonlySet<SoundEvent> = new Set(['move', 'delivery', 'blocked', 'undo'])
const events: Record<SoundEvent, readonly Cue[]> = {
  move: [{ tick: true }],
  delivery: [{ tick: true }, { sample: 'deliver', length: 0.3, offset: arrival }],
  blocked: [{ sample: 'invalid', length: 0.15, quiet: true }],
  undo: [{ sample: 'slide', length: 0.175, fade: 0.06, quiet: true }],
  win: [{ sample: 'win', length: 1.4, fade: 0.4 }],
  star: [{ sample: 'star', length: 0.8, fade: 0.25 }],
  chest: [{ sample: 'chest', start: 0.45, length: 1, fade: 0.35 }],
  daily: [{ sample: 'star', start: 0.1, length: 0.7, fade: 0.25 }],
  toggle: [{ sample: 'toggle', length: 0.2 }],
  click: [{ sample: 'click', length: 0.1 }],
}

// The Suno files open with a little near-silence; a trimmed cue starts where the sound does.
function onsetOf(buffer: AudioBuffer) {
  const index = buffer.getChannelData(0).findIndex((value) => Math.abs(value) > 0.02)
  return index < 0 ? 0 : index / buffer.sampleRate
}

type Voice = { source: AudioScheduledSourceNode; gain: GainNode }

type Output = {
  context: AudioContext
  master: GainNode
  effects: GainNode
  motion: GainNode
  music: GainNode
  // A loop's element exists only once it first plays: some engines fetch the file as soon as the element is made.
  players: Partial<Record<Track, HTMLAudioElement>>
}

export class GameAudio {
  private output: Output | undefined
  private readonly buffers = new Map<Sample, { buffer: AudioBuffer; onset: number }>()
  private motionVoices: Voice[] = []
  private readonly requested = new Set<Sample>()
  private effectsOn = true
  private musicOn = true
  private audible = true
  private track: Track | undefined

  private readonly base: string

  // Files are served next to the page; portal builds use a relative base.
  constructor(base: string) {
    this.base = base
  }

  // Called from user input: the first call creates the context and only then fetches the files, so start-up stays light.
  unlock(): void {
    if (typeof AudioContext !== 'function') return

    if (!this.output || this.output.context.state === 'closed') {
      this.output = this.connect(new AudioContext())
      this.update(this.effectsOn, this.musicOn, this.audible)
    }

    this.resume()
    this.load(this.output.context)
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

    const output = this.output
    const now = output.context.currentTime + delay
    const move = moveEvents.has(event)
    if (move) {
      this.cutMotion(now)
      this.motionVoices = []
    }
    for (const cue of events[event]) {
      const voice = 'tick' in cue ? this.tick(output, now) : this.sample(output, cue, now + (cue.offset ?? 0))
      // Until its file arrives, an effect is simply not heard.
      if (!voice) continue
      if (move) this.motionVoices.push(voice)
      voice.source.onended = () => {
        voice.source.disconnect()
        voice.gain.disconnect()
      }
    }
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

  // A soft sine tick, 1.2 to 0.6 kHz in 45 ms, for each move.
  private tick({ context, motion }: Output, at: number): Voice {
    const source = context.createOscillator()
    source.frequency.setValueAtTime(1200, at)
    source.frequency.exponentialRampToValueAtTime(600, at + 0.045)
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(0.45, at + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.045)
    source.connect(gain).connect(motion)
    source.start(at)
    source.stop(at + 0.065)
    return { source, gain }
  }

  private sample({ context, effects, motion }: Output, cue: Exclude<Cue, { tick: true }>, at: number): Voice | undefined {
    const loaded = this.buffers.get(cue.sample)
    if (!loaded) return undefined
    const source = context.createBufferSource()
    source.buffer = loaded.buffer
    const gain = context.createGain()
    source.connect(gain).connect(cue.quiet ? motion : effects)
    if (cue.length === undefined) {
      source.start(at)
      return { source, gain }
    }
    const fade = cue.fade ?? Math.min(0.04, cue.length / 3)
    gain.gain.setValueAtTime(1, at + cue.length - fade)
    gain.gain.linearRampToValueAtTime(0, at + cue.length)
    source.start(at, cue.start ?? loaded.onset, cue.length)
    return { source, gain }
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
    const motion = context.createGain()
    master.connect(context.destination)
    effects.connect(master)
    motion.gain.value = motionVolume
    motion.connect(effects)
    music.connect(master)
    return { context, master, effects, motion, music, players: {} }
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

  private load(context: AudioContext) {
    const extension = this.extension()
    for (const sample of samples) {
      if (this.requested.has(sample)) continue
      this.requested.add(sample)
      void fetch(`${this.base}audio/${sample}.${extension}`)
        .then((response) => {
          if (!response.ok) throw new Error(`Sound ${sample} failed to load: ${response.status}`)
          return response.arrayBuffer()
        })
        .then((data) => context.decodeAudioData(data))
        .then((buffer) => this.buffers.set(sample, { buffer, onset: onsetOf(buffer) }))
        .catch((error: unknown) => {
          // The next tap asks for the missing effect again.
          this.requested.delete(sample)
          reportError(error)
        })
    }
  }

  // Only the current loop plays, and only while music is on and the game is heard; a muted tab or an ad pauses it.
  private syncMusic() {
    const output = this.output
    if (!output) return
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
