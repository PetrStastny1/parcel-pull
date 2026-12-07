export type SoundEvent = 'move' | 'delivery' | 'blocked' | 'undo' | 'win' | 'star' | 'chest' | 'toggle' | 'click'
export type Track = 'menu' | 'gameplay'

const samples = ['magnet', 'slide', 'bump', 'deliver', 'invalid', 'win', 'star', 'chest', 'toggle', 'click'] as const
type Sample = typeof samples[number]
const tracks: Record<Track, string> = { menu: 'menu-loop', gameplay: 'gameplay-loop' }

const masterVolume = 0.8
// The loops sit under the effects, which carry the feedback for each move.
const musicVolume = 0.45
// The magnet clicks at once; the bump and the dock tone land when the sliding parcel arrives.
const arrival = 0.12
const events: Record<SoundEvent, readonly { sample: Sample; offset: number }[]> = {
  move: [{ sample: 'magnet', offset: 0 }, { sample: 'slide', offset: 0 }, { sample: 'bump', offset: arrival }],
  delivery: [{ sample: 'magnet', offset: 0 }, { sample: 'slide', offset: 0 }, { sample: 'deliver', offset: arrival }],
  blocked: [{ sample: 'invalid', offset: 0 }],
  undo: [{ sample: 'slide', offset: 0 }],
  win: [{ sample: 'win', offset: 0 }],
  star: [{ sample: 'star', offset: 0 }],
  chest: [{ sample: 'chest', offset: 0 }],
  toggle: [{ sample: 'toggle', offset: 0 }],
  click: [{ sample: 'click', offset: 0 }],
}

type Output = {
  context: AudioContext
  master: GainNode
  effects: GainNode
  music: GainNode
  // A loop's element exists only once it first plays: some engines fetch the file as soon as the element is made.
  players: Partial<Record<Track, HTMLAudioElement>>
}

export class GameAudio {
  private output: Output | undefined
  private readonly buffers = new Map<Sample, AudioBuffer>()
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

    const { context, effects } = this.output
    const now = context.currentTime + delay
    for (const note of events[event]) {
      // Until its file arrives, an effect is simply not heard.
      const buffer = this.buffers.get(note.sample)
      if (!buffer) continue
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(effects)
      source.start(now + note.offset)
      source.onended = () => source.disconnect()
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
    effects.connect(master)
    music.connect(master)
    return { context, master, effects, music, players: {} }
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
        .then((buffer) => this.buffers.set(sample, buffer))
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
