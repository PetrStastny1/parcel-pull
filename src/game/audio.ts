type SoundEvent = 'move' | 'delivery' | 'blocked' | 'undo' | 'win' | 'chest'

interface Note {
  offset: number
  duration: number
  pitch: number
  endPitch?: number
  type: OscillatorType
  level?: number
}

const masterVolume = 0.2
// The magnet clicks at once; the thud and the dock tone land when the sliding parcel arrives.
const arrival = 0.12
const magnetClick: Note = { offset: 0, duration: 0.03, pitch: 1400, endPitch: 900, type: 'square', level: 0.18 }
const events: Record<SoundEvent, readonly Note[]> = {
  move: [magnetClick, { offset: arrival, duration: 0.09, pitch: 150, endPitch: 62, type: 'sine', level: 0.95 }],
  delivery: [
    magnetClick,
    { offset: arrival, duration: 0.14, pitch: 660, type: 'sine' },
    { offset: arrival + 0.05, duration: 0.12, pitch: 1320, endPitch: 1760, type: 'triangle', level: 0.3 },
  ],
  blocked: [
    { offset: 0, duration: 0.07, pitch: 120, endPitch: 80, type: 'square', level: 0.25 },
    { offset: 0.06, duration: 0.07, pitch: 110, endPitch: 70, type: 'square', level: 0.2 },
  ],
  undo: [{ offset: 0, duration: 0.09, pitch: 310, endPitch: 170, type: 'triangle' }],
  win: [
    { offset: 0, duration: 0.12, pitch: 523, type: 'triangle' },
    { offset: 0.1, duration: 0.12, pitch: 659, type: 'triangle' },
    { offset: 0.2, duration: 0.12, pitch: 784, type: 'triangle' },
    { offset: 0.3, duration: 0.34, pitch: 1047, type: 'triangle' },
    { offset: 0.3, duration: 0.34, pitch: 523, type: 'sine', level: 0.5 },
  ],
  chest: [
    { offset: 0, duration: 0.08, pitch: 1568, type: 'sine', level: 0.4 },
    { offset: 0.07, duration: 0.08, pitch: 2093, type: 'sine', level: 0.4 },
    { offset: 0.14, duration: 0.16, pitch: 2637, type: 'sine', level: 0.35 },
  ],
}

export class GameAudio {
  private output: { context: AudioContext; gain: GainNode } | undefined
  private enabled = true
  private visible = true

  unlock(): void {
    if (typeof AudioContext !== 'function') return

    if (!this.output || this.output.context.state === 'closed') {
      const context = new AudioContext()
      const gain = context.createGain()
      gain.connect(context.destination)
      this.output = { context, gain }
      this.update(this.enabled, this.visible)
    }

    const output = this.output
    if (output.context.state !== 'running') {
      void output.context.resume().catch((error: unknown) => {
        if (!(error instanceof DOMException) || error.name !== 'InvalidStateError') throw error
        if (this.output === output) this.output = undefined
      })
    }
  }

  update(enabled: boolean, visible: boolean): void {
    this.enabled = enabled
    this.visible = visible
    if (this.output) this.output.gain.gain.value = enabled && visible ? masterVolume : 0
  }

  play(event: SoundEvent, delay = 0): void {
    if (!this.output || !this.enabled || !this.visible) return

    const { context, gain } = this.output
    const now = context.currentTime + delay

    for (const note of events[event]) {
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      const start = now + note.offset
      const end = start + note.duration

      oscillator.type = note.type
      oscillator.frequency.setValueAtTime(note.pitch, start)
      if (note.endPitch) oscillator.frequency.exponentialRampToValueAtTime(note.endPitch, end)
      envelope.gain.setValueAtTime(0, start)
      envelope.gain.linearRampToValueAtTime(0.75 * (note.level ?? 1), start + 0.004)
      envelope.gain.exponentialRampToValueAtTime(0.001, end)

      oscillator.connect(envelope).connect(gain)
      oscillator.start(start)
      oscillator.stop(end)
      oscillator.onended = () => {
        oscillator.disconnect()
        envelope.disconnect()
      }
    }
  }
}
