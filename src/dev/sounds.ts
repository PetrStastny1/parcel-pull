// Development-only sound board: Petr listens to candidate effects under the gameplay music and picks the ones the game will use.
type Voice = { source: AudioScheduledSourceNode; gain: GainNode }
type Kind = 'motion' | 'accent'
type Variant = { name: string; note: string; play: (at: number) => Voice[] }
type Group = { title: string; event: string; kind: Kind; variants: Variant[] }

const context = new AudioContext()
const master = context.createGain()
master.gain.value = 0.8
master.connect(context.destination)
// Every effect sits about 8 dB under today's level and above 2.5 kHz nothing gets through, so the music stays in front.
const effects = context.createGain()
effects.gain.value = 0.4
const soften = context.createBiquadFilter()
soften.type = 'lowpass'
soften.frequency.value = 2500
soften.Q.value = 0.5
effects.connect(soften).connect(master)
const music = context.createGain()
music.gain.value = 0.45
music.connect(master)
// Motion sits another 6 dB under the delivery and the win.
const levels: Record<Kind, number> = { motion: 0.5, accent: 1 }
const buses = Object.fromEntries((Object.keys(levels) as Kind[]).map((kind) => {
  const bus = context.createGain()
  bus.gain.value = levels[kind]
  bus.connect(effects)
  return [kind, bus]
})) as Record<Kind, GainNode>
let output = buses.accent
let motionVoices: Voice[] = []

// A short dark room tail for the unlock sounds, made from decaying noise.
const room = context.createConvolver()
const tail = context.createBuffer(2, Math.ceil(context.sampleRate * 0.35), context.sampleRate)
for (let channel = 0; channel < 2; channel++) {
  const data = tail.getChannelData(channel)
  for (let index = 0; index < data.length; index++) data[index] = (Math.random() * 2 - 1) * (1 - index / data.length) ** 3
}
room.buffer = tail
const roomLevel = context.createGain()
roomLevel.gain.value = 0.35
room.connect(roomLevel).connect(buses.accent)

function envelope(at: number, attack: number, duration: number, peak: number, target: AudioNode = output) {
  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, at)
  gain.gain.exponentialRampToValueAtTime(peak, at + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, at + duration)
  gain.connect(target)
  return gain
}

function tone(at: number, { type = 'sine', from, to = from, duration, attack = 0.004, peak = 0.5, cutoff = 1500 }:
  { type?: OscillatorType; from: number; to?: number; duration: number; attack?: number; peak?: number; cutoff?: number }): Voice {
  const source = context.createOscillator()
  source.type = type
  source.frequency.setValueAtTime(from, at)
  if (to !== from) source.frequency.exponentialRampToValueAtTime(to, at + duration)
  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = cutoff
  const gain = envelope(at, attack, duration, peak)
  source.connect(filter).connect(gain)
  source.start(at)
  source.stop(at + duration + 0.02)
  return { source, gain }
}

function noise(at: number, { type = 'bandpass', frequency, q = 1, duration, attack = 0.001, peak = 0.6, reverb = false }:
  { type?: BiquadFilterType; frequency: number; q?: number; duration: number; attack?: number; peak?: number; reverb?: boolean }): Voice {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate)
  const data = buffer.getChannelData(0)
  for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1
  const source = context.createBufferSource()
  source.buffer = buffer
  const filter = context.createBiquadFilter()
  filter.type = type
  filter.frequency.value = frequency
  filter.Q.value = q
  const gain = envelope(at, attack, duration, peak)
  if (reverb) gain.connect(room)
  source.connect(filter).connect(gain)
  source.start(at)
  return { source, gain }
}

// A relay or switch: a very short band of noise, muffled.
const click = (at: number, frequency = 1200, peak = 0.7, reverb = false) => noise(at, { frequency, q: 1.2, duration: 0.018, peak, reverb })
// A magnet seating: a falling low sine with a soft noise knock on top.
const thunk = (at: number, from = 140, to = 55, duration = 0.13, peak = 0.9) => [
  tone(at, { from, to, duration, peak, cutoff: 600 }),
  noise(at, { type: 'lowpass', frequency: 500, duration: 0.03, peak: 0.5 }),
]
// A pneumatic puff: soft noise with a slow attack.
const hiss = (at: number, duration = 0.12, peak = 0.25) => noise(at, { frequency: 1800, q: 0.7, duration, attack: 0.02, peak })
// A neon or mains hum: a low buzz that swells and fades.
const hum = (at: number, duration: number, frequency = 100, peak = 0.18) =>
  tone(at, { type: 'sawtooth', from: frequency, duration, attack: duration * 0.4, peak, cutoff: 450 })

const groups: Group[] = [
  {
    title: 'Tah', event: 'move', kind: 'motion', variants: [
      { name: 'A – relé', note: 'tlumené cvaknutí relé, 18 ms', play: (at) => [click(at, 1200)] },
      { name: 'B – mechanický tik', note: 'nižší cvak s náznakem dorazu, 30 ms', play: (at) => [click(at, 700, 0.8), tone(at, { from: 220, to: 120, duration: 0.03, peak: 0.4, cutoff: 500 })] },
      { name: 'H – hudební', note: 'současný sinusový tik, ztlumený', play: (at) => [tone(at, { from: 1200, to: 600, duration: 0.045, peak: 0.45 })] },
    ],
  },
  {
    title: 'Doručení do doku', event: 'delivery', kind: 'accent', variants: [
      { name: 'A – thunk', note: 'měkké zapadnutí magnetu, 130 ms', play: (at) => thunk(at) },
      { name: 'B – thunk + bzuk', note: 'zapadnutí a krátké tiché bzuknutí, 200 ms', play: (at) => [...thunk(at), hum(at + 0.05, 0.15)] },
      { name: 'H – hudební', note: 'tlumený dvojtón 520 a 780 Hz', play: (at) => [tone(at, { from: 520, duration: 0.1, peak: 0.3, cutoff: 1200 }), tone(at + 0.07, { from: 780, duration: 0.18, peak: 0.3, cutoff: 1200 })] },
    ],
  },
  {
    title: 'Neplatný tah', event: 'blocked', kind: 'motion', variants: [
      { name: 'A – tlumený doraz', note: 'tupý nízký náraz, 90 ms', play: (at) => [tone(at, { from: 90, to: 50, duration: 0.09, peak: 0.9, cutoff: 300 }), noise(at, { type: 'lowpass', frequency: 350, duration: 0.04, peak: 0.6 })] },
      { name: 'H – hudební', note: 'nízký sinusový blip, ztlumený', play: (at) => [tone(at, { from: 190, to: 130, duration: 0.11, peak: 0.55, cutoff: 800 })] },
    ],
  },
  {
    title: 'Zpět o tah', event: 'undo', kind: 'motion', variants: [
      { name: 'A – cvaknutí', note: 'tiché krátké cvaknutí, 15 ms', play: (at) => [click(at, 900, 0.5)] },
      { name: 'B – syknutí', note: 'krátké syknutí pneumatiky, 90 ms', play: (at) => [hiss(at, 0.09)] },
      { name: 'H – hudební', note: 'sinusový tik dolů, ztlumený', play: (at) => [tone(at, { from: 700, to: 450, duration: 0.05, peak: 0.4 })] },
    ],
  },
  {
    title: 'Výhra (konec úrovně)', event: 'win', kind: 'accent', variants: [
      { name: 'A – zapnutí linky', note: 'relé a nabíhající bzukot, 500 ms', play: (at) => [click(at, 1000), hum(at + 0.02, 0.48, 100, 0.22), hum(at + 0.02, 0.48, 150, 0.08)] },
      { name: 'B – dvě relé a dosednutí', note: 'cvak, cvak a měkký thunk, 350 ms', play: (at) => [click(at, 1100), click(at + 0.12, 900), ...thunk(at + 0.2, 120, 50, 0.15, 0.7)] },
      { name: 'C – uvolnění tlaku', note: 'syknutí pneumatiky a dosednutí, 450 ms', play: (at) => [hiss(at, 0.3, 0.3), ...thunk(at + 0.28, 110, 50, 0.16, 0.7)] },
      { name: 'H – hudební', note: 'tlumený dvoutón 392 → 523 Hz, 500 ms', play: (at) => [tone(at, { from: 392, duration: 0.2, peak: 0.3, cutoff: 1000 }), tone(at + 0.15, { from: 523, duration: 0.35, peak: 0.3, cutoff: 1000 })] },
    ],
  },
  {
    title: 'Hvězda', event: 'star', kind: 'accent', variants: [
      { name: 'A – západka', note: 'měkké cvaknutí s jemným dozvukem', play: (at) => [click(at, 1400, 0.6, true)] },
      { name: 'B – malý thunk', note: 'cvak a drobné dosednutí', play: (at) => [click(at, 1000, 0.5), ...thunk(at + 0.03, 180, 90, 0.08, 0.5)] },
      { name: 'H – hudební', note: 'tlumený tón 660 Hz, 300 ms', play: (at) => [tone(at, { from: 660, duration: 0.3, peak: 0.25, cutoff: 1200 })] },
    ],
  },
  {
    title: 'Truhla', event: 'chest', kind: 'accent', variants: [
      { name: 'A – odemčení zámku', note: 'dvě západky a dosednutí víka s dozvukem, 400 ms', play: (at) => [click(at, 1100, 0.6, true), click(at + 0.09, 800, 0.6, true), ...thunk(at + 0.2, 100, 45, 0.2, 0.8)] },
      { name: 'B – těžké víko', note: 'thunk a vypuštění vzduchu, 350 ms', play: (at) => [...thunk(at, 90, 40, 0.18, 0.9), hiss(at + 0.12, 0.22, 0.2)] },
      { name: 'H – hudební', note: 'tlumený akord, 450 ms', play: (at) => [330, 415, 494].map((pitch, index) => tone(at + index * 0.05, { from: pitch, duration: 0.4, peak: 0.18, cutoff: 900 })) },
    ],
  },
  {
    title: 'Denní odměna', event: 'daily', kind: 'accent', variants: [
      { name: 'A – zapnutí napájení', note: 'spínač a krátký vyšší bzukot, 250 ms', play: (at) => [click(at, 1300, 0.6, true), hum(at + 0.02, 0.22, 150, 0.16)] },
      { name: 'B – pneumatický výdej', note: 'puf vzduchu a cvaknutí, asi 160 ms', play: (at) => [hiss(at, 0.15, 0.3), click(at + 0.14, 1000, 0.6, true)] },
      { name: 'H – hudební', note: 'dva tlumené tóny 587 a 880 Hz', play: (at) => [tone(at, { from: 587, duration: 0.15, peak: 0.25, cutoff: 1200 }), tone(at + 0.1, { from: 880, duration: 0.2, peak: 0.22, cutoff: 1200 })] },
    ],
  },
  {
    title: 'Klik (tlačítka)', event: 'click', kind: 'accent', variants: [
      { name: 'A – tichý spínač', note: 'krátký cvak, 12 ms', play: (at) => [noise(at, { frequency: 1500, q: 1.5, duration: 0.012, peak: 0.35 })] },
      { name: 'H – hudební', note: 'sinus 600 Hz, 30 ms', play: (at) => [tone(at, { from: 600, duration: 0.03, peak: 0.2 })] },
    ],
  },
  {
    title: 'Přepnutí (nastavení, přepínací magnet)', event: 'toggle', kind: 'accent', variants: [
      { name: 'A – kolébkový spínač', note: 'dva tiché cvaky po 40 ms', play: (at) => [click(at, 1200, 0.45), click(at + 0.04, 900, 0.35)] },
      { name: 'H – hudební', note: 'sinus 500 Hz, 40 ms', play: (at) => [tone(at, { from: 500, duration: 0.04, peak: 0.25 })] },
    ],
  },
]

// A new move cuts every sound of the previous move off within 8 ms, so nothing rings across moves.
function trigger(group: Group, variant: Variant) {
  void context.resume()
  const at = context.currentTime + 0.01
  if (group.kind === 'motion' || group.event === 'delivery') {
    for (const voice of motionVoices) {
      voice.gain.gain.cancelScheduledValues(at)
      voice.gain.gain.setValueAtTime(voice.gain.gain.value, at)
      voice.gain.gain.setTargetAtTime(0, at, 0.002)
      voice.source.stop(at + 0.01)
    }
  }
  output = buses[group.kind]
  const voices = variant.play(at)
  if (group.kind === 'motion' || group.event === 'delivery') motionVoices = voices
}

const loop = new Audio(`${import.meta.env.BASE_URL}audio/gameplay-loop.m4a`)
loop.loop = true
context.createMediaElementSource(loop).connect(music)

// Vibration is a separate question: iPhones have no vibrate() at all, Android Chrome allows it after a tap, also in a game's iframe.
const buzzes = [
  { name: 'Doručení', pattern: [15] },
  { name: 'Výhra', pattern: [15, 60, 15] },
  { name: 'Neplatný tah', pattern: [8, 40, 8] },
]

function render(root: HTMLElement) {
  document.head.insertAdjacentHTML('beforeend', `<style>
    body { margin: 0; font: 16px/1.4 system-ui, sans-serif; background: #0b1724; color: #e8f6ff; }
    main { max-width: 760px; margin: 0 auto; padding: 24px 16px 48px; }
    h1 { font-size: 24px; margin: 0 0 4px; }
    section { margin-top: 20px; padding: 12px 16px; border: 1px solid #22394f; border-radius: 12px; background: #0f2131; }
    h2 { font-size: 17px; margin: 0 0 8px; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; padding: 6px 0; border-top: 1px solid #1a2e42; }
    .row:first-of-type { border-top: 0; }
    .name { flex: 0 0 190px; font-weight: 600; }
    .note { flex: 1 1 200px; color: #9fb7c9; font-size: 14px; }
    button { min-height: 40px; padding: 0 14px; border: 0; border-radius: 8px; background: #2ee6ff; color: #04121c; font-weight: 700; cursor: pointer; }
    button.secondary { background: #1d3a52; color: #e8f6ff; }
    .music { position: sticky; top: 0; z-index: 1; padding: 10px 0; background: #0b1724; }
    code { color: #ffb627; }
  </style>`)
  root.innerHTML = `<h1>Parcel Pull – tlumené industriální zvuky</h1>
    <p>Všechny efekty jsou o 8 dB tišší než ve hře teď a jdou přes low-pass 2,5 kHz. Pohybové zvuky (tah, neplatný tah, zpět) jsou o dalších 6 dB tišší
    a další tah utne zvuky předchozího tahu. U každé události je industriální varianta a jedna tlumená hudební (H) pro srovnání.
    Hra používá: tah B, doručení A, neplatný tah A, zpět B, výhra A, hvězda B, truhla A, denní odměna B, klik H, přepnutí A.</p>
    <div class="music"><button id="music">Přehrát s hudbou</button></div>`
  const musicButton = root.querySelector<HTMLButtonElement>('#music')!
  musicButton.addEventListener('click', () => {
    void context.resume()
    if (loop.paused) {
      void loop.play()
      musicButton.textContent = 'Zastavit hudbu'
    } else {
      loop.pause()
      musicButton.textContent = 'Přehrát s hudbou'
    }
  })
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
  const vibration = document.createElement('section')
  const supported = typeof navigator.vibrate === 'function'
  vibration.innerHTML = `<h2>Vibrace (ukázka, jen Android)</h2>
    <p class="note">${supported ? 'Tento prohlížeč vibrace podporuje.' : 'Tento prohlížeč vibrace nepodporuje (iPhone je nemá vůbec).'}</p>`
  for (const buzz of buzzes) {
    const row = document.createElement('div')
    row.className = 'row'
    row.innerHTML = `<span class="name">${buzz.name}</span><span class="note">${buzz.pattern.join(' – ')} ms</span>`
    const play = document.createElement('button')
    play.textContent = 'Zavibrovat'
    play.disabled = !supported
    play.addEventListener('click', () => navigator.vibrate(buzz.pattern))
    row.append(play)
    vibration.append(row)
  }
  root.append(vibration)
}

render(document.querySelector<HTMLElement>('#sounds')!)
