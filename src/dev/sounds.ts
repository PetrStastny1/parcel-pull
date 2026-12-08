// Development-only sound board: Petr listens to the candidate effects here and picks which ones the game will use.
type Voice = { source: AudioScheduledSourceNode; gain: GainNode }
type Kind = 'motion' | 'accent'
type Variant = { name: string; note: string; play: (at: number) => Voice[] }
type Group = { title: string; event: string; kind: Kind; variants: Variant[] }

const context = new AudioContext()
const master = context.createGain()
master.gain.value = 0.8
master.connect(context.destination)
// Motion sits about 6 dB under the delivery and the win, so a run of moves never drowns the reward.
const levels: Record<Kind, number> = { motion: 0.5, accent: 1 }
const buses = Object.fromEntries((Object.keys(levels) as Kind[]).map((kind) => {
  const bus = context.createGain()
  bus.gain.value = levels[kind]
  bus.connect(master)
  return [kind, bus]
})) as Record<Kind, GainNode>
let output = buses.accent
let motionVoices: Voice[] = []

const files = ['magnet', 'slide', 'bump', 'deliver', 'invalid', 'win', 'star', 'chest', 'toggle', 'click'] as const
type Sample = typeof files[number]
const buffers = new Map<Sample, { buffer: AudioBuffer; onset: number }>()

// The Suno files start with a little silence; a trimmed cue starts where the sound does.
function onsetOf(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0)
  const index = data.findIndex((value) => Math.abs(value) > 0.02)
  return index < 0 ? 0 : index / buffer.sampleRate
}

async function load() {
  await Promise.all(files.map(async (name) => {
    const response = await fetch(`${import.meta.env.BASE_URL}audio/${name}.m4a`)
    const buffer = await context.decodeAudioData(await response.arrayBuffer())
    buffers.set(name, { buffer, onset: onsetOf(buffer) })
  }))
}

function envelope(at: number, attack: number, duration: number, peak: number) {
  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  gain.connect(output)
  return gain
}

function tone(at: number, { type = 'sine', from, to = from, duration, attack = 0.004, peak = 0.5 }:
  { type?: OscillatorType; from: number; to?: number; duration: number; attack?: number; peak?: number }): Voice {
  const source = context.createOscillator()
  source.type = type
  source.frequency.setValueAtTime(from, at)
  if (to !== from) source.frequency.exponentialRampToValueAtTime(to, at + duration)
  const gain = envelope(at, attack, duration, peak)
  source.connect(gain)
  source.start(at)
  source.stop(at + duration + 0.02)
  return { source, gain }
}

function noise(at: number, { frequency, q, duration, peak = 0.6 }: { frequency: number; q: number; duration: number; peak?: number }): Voice {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1
  const source = context.createBufferSource()
  source.buffer = buffer
  const filter = context.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = frequency
  filter.Q.value = q
  const gain = envelope(at, 0.002, duration, peak)
  source.connect(filter).connect(gain)
  source.start(at)
  return { source, gain }
}

// A trimmed sample fades out over its last 40 ms, so nothing rings past its length.
function sample(name: Sample, at: number, length?: number): Voice[] {
  const loaded = buffers.get(name)
  if (!loaded) return []
  const source = context.createBufferSource()
  source.buffer = loaded.buffer
  const gain = context.createGain()
  gain.connect(output)
  source.connect(gain)
  if (length === undefined) {
    source.start(at)
    return [{ source, gain }]
  }
  const fade = Math.min(0.04, length / 3)
  gain.gain.setValueAtTime(1, at + length - fade)
  gain.gain.linearRampToValueAtTime(0, at + length)
  source.start(at, loaded.onset, length)
  return [{ source, gain }]
}

function notes(at: number, pitches: readonly number[], step: number, last: number, type: OscillatorType = 'triangle', peak = 0.35) {
  return pitches.map((pitch, index) => tone(at + index * step, {
    type, from: pitch, duration: index === pitches.length - 1 ? last : step * 1.6, peak,
  }))
}

const current = 'současný stav ve hře (pro srovnání)'
const groups: Group[] = [
  {
    title: 'Tah / pohyb balíku', event: 'move', kind: 'motion', variants: [
      { name: 'A – měkký tik', note: 'sinus 1,2 → 0,6 kHz, 45 ms', play: (at) => [tone(at, { from: 1200, to: 600, duration: 0.045, peak: 0.45 })] },
      { name: 'B – suchý klap', note: 'filtrovaný šum kolem 2,2 kHz, 35 ms', play: (at) => [noise(at, { frequency: 2200, q: 4, duration: 0.035 })] },
      { name: 'C – kulatý pop', note: 'trojúhelník 420 → 680 Hz, 70 ms', play: (at) => [tone(at, { type: 'triangle', from: 420, to: 680, duration: 0.07, peak: 0.4 })] },
      { name: 'Současný', note: `${current}: magnet + posun + náraz, každý 1–1,5 s`, play: (at) => [...sample('magnet', at), ...sample('slide', at), ...sample('bump', at + 0.12)] },
    ],
  },
  {
    title: 'Doručení do doku', event: 'delivery', kind: 'accent', variants: [
      { name: 'A – čistý dvojtón', note: 'sinus 880 a 1320 Hz, 260 ms', play: (at) => [tone(at, { from: 880, duration: 0.09, peak: 0.4 }), tone(at + 0.06, { from: 1320, duration: 0.2, peak: 0.45 })] },
      { name: 'B – Suno oříznutý', note: 'stávající „deliver“, 300 ms', play: (at) => sample('deliver', at, 0.3) },
      { name: 'Současný', note: `${current}: magnet + posun + doručení`, play: (at) => [...sample('magnet', at), ...sample('slide', at), ...sample('deliver', at + 0.12)] },
    ],
  },
  {
    title: 'Neplatný tah', event: 'blocked', kind: 'motion', variants: [
      { name: 'A – tichý nízký blip', note: 'sinus 190 → 130 Hz, 110 ms', play: (at) => [tone(at, { from: 190, to: 130, duration: 0.11, peak: 0.55 })] },
      { name: 'B – Suno oříznutý', note: 'stávající „invalid“, 150 ms', play: (at) => sample('invalid', at, 0.15) },
      { name: 'Současný', note: `${current}: „invalid“ celý`, play: (at) => sample('invalid', at) },
    ],
  },
  {
    title: 'Zpět o tah', event: 'undo', kind: 'motion', variants: [
      { name: 'A – tik dolů', note: 'sinus 700 → 450 Hz, 50 ms', play: (at) => [tone(at, { from: 700, to: 450, duration: 0.05, peak: 0.4 })] },
      { name: 'Současný', note: `${current}: posun celý`, play: (at) => sample('slide', at) },
    ],
  },
  {
    title: 'Výhra', event: 'win', kind: 'accent', variants: [
      { name: 'A – Suno oříznutý', note: 'stávající „win“, 1,0 s', play: (at) => sample('win', at, 1) },
      { name: 'B – syntetický', note: 'arpeggio C–E–G–C, 600 ms', play: (at) => notes(at, [523, 659, 784, 1047], 0.09, 0.33) },
      { name: 'Současný', note: `${current}: „win“ celý`, play: (at) => sample('win', at) },
    ],
  },
  {
    title: 'Hvězda', event: 'star', kind: 'accent', variants: [
      { name: 'A – Suno oříznutý', note: 'stávající „star“, 500 ms', play: (at) => sample('star', at, 0.5) },
      { name: 'B – syntetický', note: 'dva vysoké tóny, 250 ms', play: (at) => notes(at, [1568, 2093], 0.07, 0.18, 'sine', 0.3) },
    ],
  },
  {
    title: 'Truhla', event: 'chest', kind: 'accent', variants: [
      { name: 'A – Suno oříznutý', note: 'stávající „chest“, 900 ms', play: (at) => sample('chest', at, 0.9) },
      { name: 'B – syntetický', note: 'arpeggio s třpytem, 550 ms', play: (at) => [...notes(at, [392, 523, 659, 784], 0.07, 0.3), ...notes(at + 0.3, [2093, 2637], 0.05, 0.2, 'sine', 0.15)] },
    ],
  },
  {
    title: 'Denní odměna', event: 'daily', kind: 'accent', variants: [
      { name: 'A – Suno oříznutý', note: 'stávající „chest“ (ve hře teď zní i u denní odměny), 700 ms', play: (at) => sample('chest', at, 0.7) },
      { name: 'B – syntetický', note: 'cinknutí mincí, 300 ms', play: (at) => notes(at, [1319, 1760], 0.08, 0.2, 'sine', 0.35) },
    ],
  },
  {
    title: 'Přepnutí (nastavení)', event: 'toggle', kind: 'accent', variants: [
      { name: 'A – Suno oříznutý', note: 'stávající „toggle“, 200 ms', play: (at) => sample('toggle', at, 0.2) },
      { name: 'B – syntetický', note: 'sinus 900 Hz, 50 ms', play: (at) => [tone(at, { from: 900, duration: 0.05, peak: 0.3 })] },
    ],
  },
  {
    title: 'Klik (tlačítka)', event: 'click', kind: 'accent', variants: [
      { name: 'A – Suno oříznutý', note: 'stávající „click“, 100 ms', play: (at) => sample('click', at, 0.1) },
      { name: 'B – syntetický', note: 'krátký šum kolem 3 kHz, 25 ms', play: (at) => [noise(at, { frequency: 3000, q: 5, duration: 0.025, peak: 0.4 })] },
    ],
  },
]

// A new move cuts the previous motion sound off within 8 ms, so nothing rings across moves.
function trigger(group: Group, variant: Variant) {
  void context.resume()
  const at = context.currentTime + 0.01
  if (group.kind === 'motion') {
    for (const voice of motionVoices) {
      voice.gain.gain.cancelScheduledValues(at)
      voice.gain.gain.setTargetAtTime(0, at, 0.002)
      voice.source.stop(at + 0.008)
    }
  }
  output = buses[group.kind]
  const voices = variant.play(at)
  if (group.kind === 'motion') motionVoices = voices
}

function render(root: HTMLElement) {
  document.head.insertAdjacentHTML('beforeend', `<style>
    body { margin: 0; font: 16px/1.4 system-ui, sans-serif; background: #0b1724; color: #e8f6ff; }
    main { max-width: 760px; margin: 0 auto; padding: 24px 16px 48px; }
    h1 { font-size: 24px; margin: 0 0 4px; }
    section { margin-top: 20px; padding: 12px 16px; border: 1px solid #22394f; border-radius: 12px; background: #0f2131; }
    h2 { font-size: 17px; margin: 0 0 8px; }
    .row { display: flex; align-items: center; gap: 12px; padding: 6px 0; border-top: 1px solid #1a2e42; }
    .row:first-of-type { border-top: 0; }
    .name { flex: 0 0 170px; font-weight: 600; }
    .note { flex: 1; color: #9fb7c9; font-size: 14px; }
    button { min-height: 40px; padding: 0 14px; border: 0; border-radius: 8px; background: #2ee6ff; color: #04121c; font-weight: 700; cursor: pointer; }
    button.secondary { background: #1d3a52; color: #e8f6ff; }
    code { color: #ffb627; }
  </style>`)
  root.innerHTML = `<h1>Parcel Pull – zvukovka</h1>
    <p>Pohybové zvuky (tah, neplatný tah, zpět) hrají o 6 dB tišeji než doručení a výhra a další tah předchozí pohybový zvuk utne.
    „Rychle 5×“ pustí pět tahů po 160 ms. Napiš mi písmeno vybrané varianty u každé události.</p>`
  for (const group of groups) {
    const section = document.createElement('section')
    section.innerHTML = `<h2>${group.title} <code>${group.event}</code></h2>`
    for (const variant of group.variants) {
      const row = document.createElement('div')
      row.className = 'row'
      row.innerHTML = `<span class="name">${variant.name}</span><span class="note">${variant.note}</span>`
      const play = document.createElement('button')
      play.textContent = 'Přehrát'
      play.addEventListener('click', () => trigger(group, variant))
      row.append(play)
      if (group.kind === 'motion') {
        const burst = document.createElement('button')
        burst.className = 'secondary'
        burst.textContent = 'Rychle 5×'
        burst.addEventListener('click', () => {
          for (let index = 0; index < 5; index++) setTimeout(() => trigger(group, variant), index * 160)
        })
        row.append(burst)
      }
      section.append(row)
    }
    root.append(section)
  }
}

render(document.querySelector<HTMLElement>('#sounds')!)
await load()
