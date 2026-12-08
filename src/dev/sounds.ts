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

const files = ['slide', 'deliver', 'invalid', 'win', 'star', 'chest', 'toggle', 'click'] as const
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

// A trimmed sample starts where its sound does (or at an explicit point) and fades out, so nothing rings past its length.
function sample(name: Sample, at: number, length?: number, { start, fade }: { start?: number; fade?: number } = {}): Voice[] {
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
  const fadeOut = fade ?? Math.min(0.04, length / 3)
  gain.gain.setValueAtTime(1, at + length - fadeOut)
  gain.gain.linearRampToValueAtTime(0, at + length)
  source.start(at, start ?? loaded.onset, length)
  return [{ source, gain }]
}

const tick = (at: number) => [tone(at, { from: 1200, to: 600, duration: 0.045, peak: 0.45 })]
const groups: Group[] = [
  { title: 'Vybráno: tah', event: 'move', kind: 'motion', variants: [{ name: 'A – měkký tik', note: 'sinus 1,2 → 0,6 kHz, 45 ms', play: tick }] },
  { title: 'Vybráno: doručení', event: 'delivery', kind: 'accent', variants: [{ name: 'B – Suno oříznutý', note: '„deliver“ 300 ms', play: (at) => sample('deliver', at, 0.3) }] },
  { title: 'Vybráno: neplatný tah', event: 'blocked', kind: 'motion', variants: [{ name: 'B – Suno oříznutý', note: '„invalid“ 150 ms', play: (at) => sample('invalid', at, 0.15) }] },
  { title: 'Vybráno: zpět o tah', event: 'undo', kind: 'motion', variants: [{ name: 'Suno oříznutý', note: '„slide“ 175 ms, fade-out 60 ms', play: (at) => sample('slide', at, 0.175, { fade: 0.06 }) }] },
  { title: 'Vybráno: výhra', event: 'win', kind: 'accent', variants: [{ name: 'A – Suno', note: '„win“ 1,4 s, fade-out 400 ms', play: (at) => sample('win', at, 1.4, { fade: 0.4 }) }] },
  { title: 'Vybráno: hvězda', event: 'star', kind: 'accent', variants: [{ name: 'A – Suno', note: '„star“ 0,8 s, fade-out 250 ms', play: (at) => sample('star', at, 0.8, { fade: 0.25 }) }] },
  { title: 'Vybráno: přepnutí', event: 'toggle', kind: 'accent', variants: [{ name: 'A – Suno', note: '„toggle“ 200 ms', play: (at) => sample('toggle', at, 0.2) }] },
  { title: 'Vybráno: klik', event: 'click', kind: 'accent', variants: [{ name: 'A – Suno', note: '„click“ 100 ms', play: (at) => sample('click', at, 0.1) }] },
  {
    title: 'Truhla – vyber', event: 'chest', kind: 'accent', variants: [
      { name: 'D – začátek truhly', note: '„chest“ 0,10–0,90 s, fade-out 300 ms', play: (at) => sample('chest', at, 0.8, { start: 0.1, fade: 0.3 }) },
      { name: 'E – střed truhly', note: '„chest“ 0,45–1,45 s, fade-out 350 ms', play: (at) => sample('chest', at, 1, { start: 0.45, fade: 0.35 }) },
      { name: 'F – část výhry', note: '„win“ 0,50–1,60 s, fade-out 400 ms', play: (at) => sample('win', at, 1.1, { start: 0.5, fade: 0.4 }) },
      { name: 'Současný', note: '„chest“ celý 1,5 s (pro srovnání)', play: (at) => sample('chest', at) },
    ],
  },
  {
    title: 'Denní odměna – vyber', event: 'daily', kind: 'accent', variants: [
      { name: 'D – začátek hvězdy', note: '„star“ 0,10–0,80 s, fade-out 250 ms', play: (at) => sample('star', at, 0.7, { start: 0.1, fade: 0.25 }) },
      { name: 'E – delší hvězda', note: '„star“ 0,60–1,50 s, fade-out 300 ms', play: (at) => sample('star', at, 0.9, { start: 0.6, fade: 0.3 }) },
      { name: 'F – konec výhry', note: '„win“ 0,80–1,40 s, fade-out 200 ms', play: (at) => sample('win', at, 0.6, { start: 0.8, fade: 0.2 }) },
      { name: 'Současný', note: '„chest“ 700 ms (pro srovnání)', play: (at) => sample('chest', at, 0.7) },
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
    „Rychle 5×“ pustí pět tahů po 160 ms. Nahoře jsou zvuky, které už hra používá. Dole vyber písmeno pro truhlu a pro denní odměnu.</p>`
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
