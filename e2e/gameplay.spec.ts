import type { Page } from '@playwright/test'
import type { AdKind, AdOutcome, GameEvent } from '../src/platform/contract.ts'
import { legacyLevelIds, levels } from '../src/levels/index.ts'
import { shortestRoute } from '../tools/solver/solve.ts'
import cs from '../src/i18n/cs.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }
import { expect, test } from './fixtures.ts'

type Signal = 'loadingStart' | 'loadingStop' | 'gameplayStart' | 'gameplayStop'
type Trace = {
  signals: Signal[]
  events: GameEvent[]
  requests: AdKind[]
  completion: number[]
}
type Controls = {
  trace: Trace
  setHidden(hidden: boolean): void
  finishAd(outcome: AdOutcome): void
  setMuted(muted: boolean): void
  masterGain(): number | undefined
  effectsGain(): number | undefined
  musicGain(): number | undefined
  releaseLock?: () => void
}

declare global {
  interface Window {
    __parcelScenario: Controls
  }
}

const progressKey = 'parcel-pull.profile'
// Seeds go to the 100-level build's key, so every seeded test also covers the one-time import.
const importedKey = 'parcel-pull.campaign'
const legacyProgressKey = 'parcel-pull.progress'
const recommendation = '.magnet.hint-magnet'
const firstSix = [
  'W1A W1A',
  'W1 S1A S1A',
  'E3B N3A N3A N3A E3B E3B',
  'W1 S2A E1 S2A S2A E3B E3B',
  'W2 N1A W2 N1A E1B E1B E1B E1B',
  'E1B W3 N1 N1 E1B N3A E1B E1B E1B',
]

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

async function installPlatform(page: Page, supportedAds: AdKind[] = [], initiallyMuted = false) {
  await page.addInitScript(({ supportedAds, initiallyMuted }) => {
    const trace: Trace = { signals: [], events: [], requests: [], completion: [] }
    let muted = initiallyMuted
    let mutedListener: ((muted: boolean) => void) | undefined
    let hidden = false
    let resolveAd: ((outcome: AdOutcome) => void) | undefined
    // The game creates its master, effects and music gains in this order.
    const gains: GainNode[] = []
    const createGain = AudioContext.prototype.createGain
    AudioContext.prototype.createGain = function () {
      const gain = createGain.call(this)
      gains.push(gain)
      return gain
    }
    Object.defineProperty(document, 'hidden', { get: () => hidden })
    window.__parcelScenario = {
      trace,
      masterGain: () => gains[0]?.gain.value,
      effectsGain: () => gains[1]?.gain.value,
      musicGain: () => gains[2]?.gain.value,
      setHidden: (value) => {
        hidden = value
        document.dispatchEvent(new Event('visibilitychange'))
      },
      setMuted: (value) => {
        muted = value
        mutedListener?.(muted)
      },
      finishAd: (outcome) => {
        if (!resolveAd) throw new Error('No ad is pending')
        const finish = resolveAd
        resolveAd = undefined
        finish(outcome)
      },
    }
    window.__parcelTestPlatform = {
      supportsAd: (kind) => supportedAds.includes(kind),
      requestAd: (kind) => {
        trace.requests.push(kind)
        return new Promise<AdOutcome>((resolve) => { resolveAd = resolve })
      },
      loadingStart: () => { trace.signals.push('loadingStart') },
      loadingStop: () => { trace.signals.push('loadingStop') },
      gameplayStart: () => { trace.signals.push('gameplayStart') },
      gameplayStop: () => { trace.signals.push('gameplayStop') },
      record: (event) => { trace.events.push(event) },
      recordCompletion: (percentage) => { trace.completion.push(percentage) },
      watchMuted: (listener) => {
        mutedListener = listener
        listener(muted)
      },
    }
  }, { supportedAds, initiallyMuted })
}

function action(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true })
}

async function pull(page: Page, route: string) {
  for (const id of route.split(' ')) {
    await page.locator(`button[data-magnet="${id}"]`).click()
  }
}

async function playThrough(page: Page, number: number) {
  await page.goto('/')
  await action(page, en.play).click()
  for (const [index, route] of firstSix.slice(0, number).entries()) {
    await pull(page, route)
    await expect(page.getByRole('heading', { name: en.levelWon.replace('{count}', String(index + 1)) })).toBeVisible()
    await action(page, en.next).click()
  }
}

function collected(page: Page) {
  return page.evaluate(() => window.__parcelScenario.trace)
}

async function setHidden(page: Page, hidden: boolean) {
  await page.evaluate((hidden) => window.__parcelScenario.setHidden(hidden), hidden)
}

async function finishAd(page: Page, outcome: AdOutcome) {
  await page.evaluate((outcome) => window.__parcelScenario.finishAd(outcome), outcome)
}

function progressAfter(wins: number) {
  return Object.fromEntries(levels.slice(0, wins).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
}

function seedProgress(page: Page, progress: object, key = importedKey) {
  return page.addInitScript(({ key, saved }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(saved))
  }, { key, saved: progress })
}

function storedProgress(page: Page) {
  return page.evaluate((key) => {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) as { version: number; hints: number; results: Record<number, { moves: number; stars: number }>; run: { level: number } } : undefined
  }, progressKey)
}

test('earns and uses a local hint without allowing a second claim on replay', async ({ page }) => {
  await playThrough(page, 3)
  await action(page, en.hint).click()
  await expect(page.getByText('Hints available: 1')).toBeVisible()
  await expect(action(page, en.watchAd)).toHaveCount(0)
  await action(page, en.useHint).click()
  await expect(page.locator(recommendation)).toHaveAttribute('data-magnet', 'W1')
  await expect(page.getByRole('status')).toContainText('Suggested magnet')
  await pull(page, 'W1')
  await expect(page.locator(recommendation)).toHaveCount(0)
  await action(page, en.restart).click()
  await expect(action(page, en.hint)).toBeDisabled()
  await pull(page, firstSix[3])
  await action(page, en.replay).click()
  await expect(action(page, en.hint)).toBeDisabled()
  await pull(page, firstSix[3])
  await expect.poll(async () => (await storedProgress(page))?.hints).toBe(0)

  await action(page, en.next).click()
  await pull(page, firstSix[4])
  await action(page, en.next).click()
  await pull(page, firstSix[5])
  await action(page, en.replay).click()
  await action(page, en.hint).click()
  await expect(page.getByText('Hints available: 1')).toBeVisible()
  await expect(action(page, en.useHint)).toBeVisible()
  await expect(action(page, en.watchAd)).toHaveCount(0)
})

test('hides a free recommendation after three active seconds', async ({ page }) => {
  await seedProgress(page, { version: 3, sound: true, hints: 1, results: progressAfter(4) })
  await page.clock.install()
  await page.goto('/')
  await action(page, en.continue).click()
  await action(page, en.hint).click()
  await action(page, en.useHint).click()
  await expect(page.locator(recommendation)).toHaveCount(1)
  await page.clock.runFor(2500)
  await expect(page.locator(recommendation)).toHaveCount(1)
  await page.clock.runFor(600)
  await expect(page.locator(recommendation)).toHaveCount(0)
})

test('pairs gameplay lifecycle and emits level events through blocking, undo and leaving', async ({ page }) => {
  await installPlatform(page)
  await page.clock.install()
  await page.goto('/')
  await expect(action(page, en.play)).toBeVisible()
  expect((await collected(page)).signals).toEqual(['loadingStart'])
  expect((await collected(page)).completion).toEqual([0])
  await action(page, en.play).click()
  await expect.poll(async () => (await collected(page)).signals).toEqual([
    'loadingStart', 'loadingStop', 'gameplayStart',
  ])
  await page.evaluate(() => {
    window.dispatchEvent(new Event('blur'))
    window.dispatchEvent(new Event('focus'))
  })
  await page.clock.runFor(200)
  await action(page, en.pause).click()
  await page.clock.runFor(4000)
  await action(page, en.resume).click()
  await expect.poll(async () => (await collected(page)).signals).toEqual([
    'loadingStart', 'loadingStop', 'gameplayStart', 'gameplayStop', 'gameplayStart',
  ])
  await page.clock.runFor(200)
  await pull(page, firstSix[0])
  await expect(page.getByRole('heading', { name: 'Level 1 complete' })).toBeVisible()
  expect((await collected(page)).signals).toEqual([
    'loadingStart', 'loadingStop', 'gameplayStart', 'gameplayStop', 'gameplayStart', 'gameplayStop',
  ])
  expect((await collected(page)).events).toEqual([
    { type: 'level_start', level: 1, moves: 0 },
    { type: 'level_win', level: 1, moves: 2, durationMs: expect.any(Number) },
  ])
  const firstWin = (await collected(page)).events.find((event) => event.type === 'level_win')
  if (firstWin?.type !== 'level_win') throw new Error('Expected a win event')
  expect(firstWin.durationMs).toBeGreaterThanOrEqual(400)
  expect(firstWin.durationMs).toBeLessThan(4000)
  expect((await collected(page)).completion).toEqual([0, 100 / levels.length])
  await action(page, en.replay).click()
  await pull(page, firstSix[0])
  await expect(page.getByRole('heading', { name: 'Level 1 complete' })).toBeVisible()
  expect((await collected(page)).completion).toEqual([0, 100 / levels.length])
  await action(page, en.next).click()
  await pull(page, firstSix[1])
  await action(page, en.next).click()
  await pull(page, 'E3B N2')
  await expect(page.getByRole('heading', { name: en.routeBlocked })).toBeVisible()
  expect((await collected(page)).events).toContainEqual({ type: 'level_blocked', level: 3, moves: 2 })
  const signalsBeforeUndo = (await collected(page)).signals
  await page.getByRole('dialog', { name: en.routeBlocked }).getByRole('button', { name: en.undo, exact: true }).click()
  await expect(page.getByRole('heading', { name: en.routeBlocked })).toHaveCount(0)
  expect((await collected(page)).signals).toEqual([...signalsBeforeUndo, 'gameplayStart'])
  await setHidden(page, true)
  await expect(page.getByRole('heading', { name: en.pause })).toBeVisible()
  expect((await collected(page)).signals.at(-1)).toBe('gameplayStop')
  await setHidden(page, false)
  await action(page, en.levels).click()
  await action(page, 'Level 1, stars: 3').click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect((await collected(page)).events).toContainEqual({ type: 'level_exit', level: 3, moves: 1 })
  expect((await collected(page)).requests).toEqual([])
})

test('requests interstitials once on Next and waits for visible Resume after an ad', async ({ page }) => {
  await installPlatform(page, ['interstitial'])
  await page.goto('/')
  await action(page, en.play).click()
  await pull(page, firstSix[0])
  await action(page, en.replay).click()
  await pull(page, firstSix[0])
  await expect(page.getByRole('heading', { name: 'Level 1 complete' })).toBeVisible()
  expect((await collected(page)).requests).toEqual([])
  const beforeAd = (await collected(page)).signals
  await action(page, en.next).click()
  await expect(page.getByRole('heading', { name: en.adWaiting })).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.masterGain())).toBe(0)
  await page.keyboard.press('Escape')
  await page.keyboard.press('z')
  await page.keyboard.press('r')
  await expect(page.getByRole('heading', { name: en.adWaiting })).toBeVisible()
  await expect(page.locator('.moves')).toHaveText('Moves: 2')
  await setHidden(page, true)
  expect((await collected(page)).signals).toEqual(beforeAd)
  expect((await collected(page)).requests).toEqual(['interstitial'])
  await finishAd(page, 'error')
  await expect(page.getByRole('heading', { name: en.pause })).toBeVisible()
  await expect(page.locator('.level-label')).toHaveText('Level 2')
  expect((await collected(page)).signals).toEqual(beforeAd)
  await setHidden(page, false)
  await action(page, en.resume).click()
  expect((await collected(page)).signals).toEqual([...beforeAd, 'gameplayStart'])
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.masterGain())).toBeCloseTo(0.8)
  await pull(page, firstSix[1])
  await action(page, en.next).click()
  await expect(page.getByRole('heading', { name: en.adWaiting })).toBeVisible()
  await finishAd(page, 'cancelled')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.level-label')).toHaveText('Level 3')
  expect((await collected(page)).events.filter(({ type }) => type === 'ad_request' || type === 'ad_outcome')).toEqual([
    { type: 'ad_request', placement: 'interstitial', level: 1, moves: 2 },
    { type: 'ad_outcome', placement: 'interstitial', outcome: 'error', level: 1, moves: 2 },
    { type: 'ad_request', placement: 'interstitial', level: 2, moves: 3 },
    { type: 'ad_outcome', placement: 'interstitial', outcome: 'cancelled', level: 2, moves: 3 },
  ])
})

test('offers video from level six and delays the only rewarded hint until visible play', async ({ page }) => {
  await installPlatform(page, ['rewarded'])
  await playThrough(page, 3)
  for (const index of [3, 4]) {
    await action(page, en.hint).click()
    await expect(action(page, en.watchAd)).toHaveCount(0)
    await action(page, en.resume).click()
    await pull(page, firstSix[index])
    await action(page, en.next).click()
  }
  await action(page, en.hint).click()
  await action(page, en.watchAd).click()
  await expect(page.getByRole('heading', { name: en.adWaiting })).toBeVisible()
  const beforeReward = (await collected(page)).signals
  await setHidden(page, true)
  await finishAd(page, 'completed')
  await expect(page.getByRole('heading', { name: en.pause })).toBeVisible()
  await expect(page.locator(recommendation)).toHaveCount(0)
  expect((await collected(page)).signals).toEqual(beforeReward)
  await setHidden(page, false)
  await action(page, en.resume).click()
  await expect(page.locator(recommendation)).toHaveAttribute('data-magnet', 'E1B')
  expect((await collected(page)).signals).toEqual([...beforeReward, 'gameplayStart'])
  expect((await collected(page)).events.filter(({ type }) => type === 'hint_use')).toEqual([
    { type: 'hint_use', source: 'rewarded', level: 6, moves: 0 },
  ])
  expect((await storedProgress(page))?.hints).toBe(1)
  await action(page, en.restart).click()
  await expect(action(page, en.hint)).toBeDisabled()
  await pull(page, firstSix[5])
  await action(page, en.replay).click()
  await expect(action(page, en.hint)).toBeDisabled()
  expect((await collected(page)).requests).toEqual(['rewarded'])
})

for (const { locale, copy, outcome, viewport } of [
  { locale: 'en-US', copy: en, outcome: 'error', viewport: { width: 568, height: 320 } },
  { locale: 'cs-CZ', copy: cs, outcome: 'cancelled', viewport: { width: 320, height: 480 } },
] as const) {
  test.describe(locale, () => {
    test.use({ locale, viewport })

    test(`keeps the free action and accessible dialog when rewarded returns ${outcome}`, async ({ page }) => {
      await installPlatform(page, ['rewarded'])
      await seedProgress(page, { version: 3, sound: true, hints: 1, results: progressAfter(5) })
      await page.goto('/')
      await action(page, copy.continue).click()
      await action(page, copy.hint).click()
      await expect(page.getByRole('dialog', { name: copy.hint })).toBeVisible()
      const video = action(page, copy.watchAd)
      const resume = action(page, copy.resume)
      const videoSize = await video.boundingBox()
      const resumeSize = await resume.boundingBox()
      expect(videoSize?.width).toBeGreaterThanOrEqual(44)
      expect(videoSize?.height).toBeGreaterThanOrEqual(44)
      expect(videoSize?.width).toBe(resumeSize?.width)
      expect(videoSize?.height).toBe(resumeSize?.height)
      expect(await page.evaluate(() => ({
        horizontal: document.documentElement.scrollWidth > innerWidth,
        vertical: document.documentElement.scrollHeight > innerHeight,
      }))).toEqual({ horizontal: false, vertical: false })
      await video.click()
      await expect(page.getByRole('dialog', { name: copy.adWaiting })).toBeVisible()
      await finishAd(page, outcome)
      await expect(page.getByRole('alert')).toHaveText(copy.videoUnavailable)
      await expect(page.locator(recommendation)).toHaveCount(0)
      await expect(video).toHaveCount(0)
      await expect(resume).toBeVisible()
      expect((await collected(page)).events.filter(({ type }) => type === 'hint_use')).toEqual([])
      await resume.click()
      await action(page, copy.restart).click()
      await action(page, copy.hint).click()
      await expect(video).toHaveCount(0)
      await expect(action(page, copy.useHint)).toBeVisible()

      await resume.click()
      await pull(page, firstSix[5])
      await action(page, copy.replay).click()
      await action(page, copy.hint).click()
      await expect(video).toHaveCount(0)
      await expect(action(page, copy.useHint)).toBeVisible()
      await action(page, copy.useHint).click()
      await expect(page.locator(recommendation)).toHaveCount(1)
      expect((await collected(page)).events.filter(({ type }) => type === 'hint_use')).toEqual([
        { type: 'hint_use', source: 'free', level: 6, moves: 0 },
      ])
      expect((await collected(page)).requests).toEqual(['rewarded'])
    })
  })
}

test('combines real audio gain with portal mute, the music and sound settings and visibility', async ({ page }) => {
  await installPlatform(page, [], true)
  await page.goto('/')
  await action(page, en.play).click()
  const gain = () => page.evaluate(() => window.__parcelScenario.masterGain())
  const effects = () => page.evaluate(() => window.__parcelScenario.effectsGain())
  const music = () => page.evaluate(() => window.__parcelScenario.musicGain())
  await expect.poll(gain).toBe(0)
  await page.evaluate(() => window.__parcelScenario.setMuted(false))
  await expect.poll(gain).toBeCloseTo(0.8)
  await action(page, en.pause).click()
  await page.getByRole('dialog').getByRole('button', { name: en.settings, exact: true }).click()
  const sound = page.getByRole('checkbox', { name: en.sounds })
  const tune = page.getByRole('checkbox', { name: en.music })
  await expect(sound).toBeChecked()
  await expect(tune).toBeChecked()
  await sound.uncheck()
  await expect.poll(effects).toBe(0)
  await expect.poll(music).toBeCloseTo(0.45)
  await expect.poll(gain).toBeCloseTo(0.8)
  await tune.uncheck()
  await page.evaluate(() => {
    window.__parcelScenario.setMuted(true)
    window.__parcelScenario.setMuted(false)
  })
  await expect.poll(gain).toBe(0)
  await expect(sound).not.toBeChecked()
  await sound.check()
  await tune.check()
  await expect.poll(effects).toBe(1)
  await action(page, en.back).click()
  await action(page, en.resume).click()
  await setHidden(page, true)
  await expect.poll(gain).toBe(0)
  await setHidden(page, false)
  await expect.poll(gain).toBeCloseTo(0.8)
  await page.getByRole('dialog').getByRole('button', { name: en.settings, exact: true }).click()
  await expect(sound).toBeChecked()
  await expect(tune).toBeChecked()
})

test('loads audio after the first click and plays the menu or gameplay loop only while the game is heard', async ({ page }) => {
  await installPlatform(page, ['interstitial'])
  await page.addInitScript(() => {
    // Tracks which loops the game asked to play, since the audio elements live outside the DOM.
    const playing = new Set<string>()
    const show = () => { document.documentElement.dataset.music = [...playing].sort().join(' ') }
    const play = HTMLMediaElement.prototype.play
    const pause = HTMLMediaElement.prototype.pause
    HTMLMediaElement.prototype.play = function () {
      playing.add(this.src.split('/').pop() ?? '')
      show()
      return play.call(this)
    }
    HTMLMediaElement.prototype.pause = function () {
      playing.delete(this.src.split('/').pop() ?? '')
      show()
      pause.call(this)
    }
  })
  const requested: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (path.includes('/audio/')) requested.push(path.split('/').pop() ?? '')
  })
  const music = () => page.evaluate(() => document.documentElement.dataset.music ?? '')
  await page.goto('/')
  await expect(action(page, en.play)).toBeVisible()
  await page.waitForLoadState('networkidle')
  expect(requested).toEqual([])
  await action(page, en.play).click()
  await expect.poll(music).toMatch(/^gameplay-loop\.(ogg|m4a)$/)
  // The effects are synthesised, so the loop is the only file the game asks for.
  expect(requested.filter((name) => !name.includes('-loop'))).toEqual([])
  expect(requested.filter((name) => name.startsWith('menu-loop'))).toEqual([])
  await action(page, en.home).click()
  await expect.poll(music).toMatch(/^menu-loop\.(ogg|m4a)$/)
  await action(page, en.continue).click()
  await expect.poll(music).toMatch(/^gameplay-loop\./)
  // Hiding the tab only pauses a board that is in play, so the entry must have finished first.
  await expect(page.locator('.board :focus')).toHaveCount(1)
  await setHidden(page, true)
  await expect.poll(music).toBe('')
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.masterGain())).toBe(0)
  await setHidden(page, false)
  await expect.poll(music).toMatch(/^gameplay-loop\./)
  await action(page, en.resume).click()
  await pull(page, firstSix[0])
  await action(page, en.replay).click()
  await pull(page, firstSix[0])
  await action(page, en.next).click()
  await expect(page.getByRole('heading', { name: en.adWaiting })).toBeVisible()
  await expect.poll(music).toBe('')
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.masterGain())).toBe(0)
  await finishAd(page, 'cancelled')
  await expect(page.locator('.level-label')).toHaveText('Level 2')
  await expect.poll(music).toMatch(/^gameplay-loop\./)
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.masterGain())).toBeCloseTo(0.8)
  await action(page, en.pause).click()
  await page.getByRole('dialog').getByRole('button', { name: en.settings, exact: true }).click()
  await page.getByRole('checkbox', { name: en.music }).uncheck()
  expect(await page.evaluate(() => localStorage.getItem('parcel-pull.progress.music'))).toBe('false')
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.musicGain())).toBe(0)
  await expect.poll(music).toBe('')
  await page.reload()
  await action(page, en.continue).click()
  await expect(page.locator('.level-label')).toHaveText('Level 2')
  await expect.poll(music).toBe('')
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.musicGain())).toBe(0)
})

test('migrates legacy wins and the real partial board without granting adjacent levels', async ({ page }) => {
  const previousWin = legacyLevelIds[13]
  const previousRun = legacyLevelIds[14]
  const winLevel = levels[previousWin - 1]
  const runLevel = levels[previousRun - 1]
  const route = shortestRoute(runLevel)
  if (!route?.moves.length) throw new Error('Expected a route for the migrated board')
  await installPlatform(page)
  await seedProgress(page, {
    version: 1,
    language: 'cs',
    sound: false,
    results: { ...progressAfter(12), 13: { moves: winLevel.minimum + 2, stars: 2 } },
    run: { level: 14, positions: route.moves[0].after, history: [runLevel.initial], won: false },
  }, legacyProgressKey)
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'cs')
  await expect(action(page, cs.continue)).toBeVisible()
  expect((await collected(page)).completion).toEqual([1300 / levels.length])
  const saved = await storedProgress(page)
  expect(saved?.version).toBe(4)
  expect(saved?.run.level).toBe(previousRun)
  expect(saved?.results[previousWin]).toEqual({ moves: winLevel.minimum + 2, stars: 2 })
  expect(saved?.hints).toBe(3)
  await action(page, cs.continue).click()
  await expect(page.locator('.level-label')).toHaveText(cs.level.replace('{count}', String(previousRun)))
  await expect(page.locator('.moves')).toHaveText(cs.moves.replace('{count}', '1'))
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.effectsGain())).toBe(0)
  await action(page, cs.pause).click()
  await action(page, cs.levels).click()
  await expect(page.locator(`button[data-level="${previousWin}"]`)).toBeEnabled()
  const frontier = previousWin === 13 ? 14 : 13
  await expect(page.locator(`button[data-level="${frontier}"]`)).toBeEnabled()
  await expect(page.locator(`button[data-level="${frontier + 1}"]`)).toBeDisabled()
  await action(page, cs.back).click()
  await action(page, cs.resume).click()
  await action(page, cs.hint).click()
  await action(page, cs.useHint).click()
  await expect(page.locator(recommendation)).toHaveCount(1)
  await page.reload()
  await expect(action(page, cs.continue)).toBeVisible()
  expect((await storedProgress(page))?.hints).toBe(2)
})

test('keeps the blocked screen intact while Undo waits for its storage lock', async ({ page }) => {
  await installPlatform(page)
  await playThrough(page, 2)
  await pull(page, 'E3B N2')
  await expect(page.getByRole('heading', { name: en.routeBlocked })).toBeVisible()
  await page.evaluate((key) => new Promise<void>((locked) => {
    void navigator.locks.request(key, () => new Promise<void>((release) => {
      window.__parcelScenario.releaseLock = release
      locked()
    }))
  }), progressKey)
  try {
    await page.getByRole('dialog', { name: en.routeBlocked }).getByRole('button', { name: en.undo, exact: true }).click()
    const levelsButton = action(page, en.levels)
    if (await levelsButton.isEnabled()) await levelsButton.click()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('heading', { name: en.routeBlocked })).toBeVisible()
  } finally {
    await page.evaluate(() => window.__parcelScenario.releaseLock?.())
  }
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.moves')).toHaveText('Moves: 1')
})

for (const { locale, copy } of [{ locale: 'en-US', copy: en }, { locale: 'cs-CZ', copy: cs }] as const) {
  test.describe(`${locale} accessible states`, () => {
    test.use({ locale })

    test('renders localized loading and blocked states', async ({ page }) => {
      await installPlatform(page)
      await seedProgress(page, { version: 1, sound: true, results: progressAfter(2) }, legacyProgressKey)
      await page.addInitScript((key) => {
        void navigator.locks.request(key, () => new Promise<void>((release) => {
          window.__parcelScenario.releaseLock = release
        }))
      }, progressKey)
      await page.goto('/', { waitUntil: 'commit' })
      try {
        const title = page.getByRole('region', { name: copy.title })
        await expect(title).toBeVisible()
        await expect(title.getByRole('status')).toHaveText(copy.loading)
        await expect(title.getByRole('button')).toHaveCount(0)
      } finally {
        await page.evaluate(() => window.__parcelScenario.releaseLock?.())
      }
      await action(page, copy.continue).click()
      await pull(page, 'E3B N2')
      await expect(page.getByRole('dialog', { name: copy.routeBlocked })).toBeVisible()
    })
  })
}

function runNearLimit(level: number, positions: object, used: number) {
  return { level, positions, history: Array.from({ length: used }, () => positions), won: false }
}

const levelOneStart = { A: 1, B: -1, C: -1 }

test('counts down moves left, stops at the limit and recovers through Undo and Restart', async ({ page }) => {
  await installPlatform(page)
  await page.goto('/')
  await action(page, en.play).click()
  await expect(page.locator('.moves-left')).toHaveText('6 left')
  await pull(page, 'W1A')
  await expect(page.locator('.moves')).toHaveText('Moves: 1')
  await expect(page.locator('.moves-left')).toHaveText('5 left')
  await expect(page.getByRole('status')).toContainText('Moves left: 5')

  await seedProgress(page, { version: 3, sound: true, hints: 0, results: {}, run: runNearLimit(1, levelOneStart, 5) })
  await page.evaluate((key) => localStorage.removeItem(key), progressKey)
  await page.reload()
  await action(page, en.continue).click()
  await expect(page.locator('.moves-left')).toHaveText('1 left')
  await expect.poll(async () => (await collected(page)).signals.at(-1)).toBe('gameplayStart')
  const before = (await collected(page)).signals.length
  await pull(page, 'W1A')
  const dialog = page.getByRole('dialog', { name: en.outOfMoves })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('All 6 moves are used. Undo a move or start over.')
  await expect(dialog.getByRole('button', { name: en.undo })).toBeFocused()
  await expect(dialog.getByRole('button', { name: en.restart })).toBeVisible()
  await expect(dialog.getByRole('button', { name: en.extraMovesLabel })).toHaveCount(0)
  expect((await collected(page)).signals.slice(before)).toEqual(['gameplayStop'])

  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  await page.reload()
  await action(page, en.continue).click()
  await expect(page.getByRole('dialog', { name: en.outOfMoves })).toBeVisible()
  expect((await collected(page)).signals.at(-1)).toBe('loadingStop')

  await dialog.getByRole('button', { name: en.undo }).click()
  await expect(dialog).toBeHidden()
  await expect(page.locator('.moves')).toHaveText('Moves: 5')
  await expect(page.locator('.moves-left')).toHaveText('1 left')
  await expect.poll(async () => (await collected(page)).signals.slice(2)).toEqual(['gameplayStart'])
  await pull(page, 'W1A')
  await dialog.getByRole('button', { name: en.restart }).click()
  await expect(dialog).toBeHidden()
  await expect.poll(async () => (await collected(page)).signals.slice(2)).toEqual([
    'gameplayStart', 'gameplayStop', 'gameplayStart',
  ])
  await expect(page.locator('.moves')).toHaveText('Moves: 0')
  await expect(page.locator('.moves-left')).toHaveText('6 left')
  await pull(page, 'W1A W1A')
  await expect(page.getByRole('heading', { name: 'Level 1 complete' })).toBeVisible()
})

test('a win on the last allowed move beats the move limit', async ({ page }) => {
  await seedProgress(page, { version: 3, sound: true, hints: 0, results: {}, run: runNearLimit(1, levelOneStart, 4) })
  await page.goto('/')
  await action(page, en.continue).click()
  await expect(page.locator('.moves-left')).toHaveText('2 left')
  await pull(page, 'W1A W1A')
  await expect(page.getByRole('heading', { name: 'Level 1 complete' })).toBeVisible()
  await expect(page.getByRole('dialog', { name: en.outOfMoves })).toHaveCount(0)
})

test('a blocked route on the last allowed move shows Route blocked', async ({ page }) => {
  await installPlatform(page, ['rewarded'])
  const start = levels[2].initial
  await seedProgress(page, { version: 3, sound: true, hints: 0, results: progressAfter(2), run: runNearLimit(3, start, 8) })
  await page.goto('/')
  await action(page, en.continue).click()
  await pull(page, 'E3B N2')
  await expect(page.getByRole('dialog', { name: en.routeBlocked })).toBeVisible()
  await expect(page.locator('.moves-left')).toHaveText('0 left')
  await page.getByRole('dialog').getByRole('button', { name: en.undo }).click()
  await expect(page.getByRole('dialog', { name: en.routeBlocked })).toBeHidden()
  await expect(page.locator('.moves-left')).toHaveText('1 left')
  expect((await collected(page)).requests).toEqual([])
})

test('grants five extra moves once per attempt after a completed rewarded ad', async ({ page }) => {
  await installPlatform(page, ['rewarded'])
  await seedProgress(page, { version: 3, sound: true, hints: 0, results: progressAfter(2), run: runNearLimit(3, levels[2].initial, 9) })
  await page.goto('/')
  await action(page, en.continue).click()
  await pull(page, 'E3B')
  const offer = page.getByRole('button', { name: en.extraMovesLabel, exact: true })
  await expect(offer).toContainText(en.extraMoves)
  const beforeAd = (await collected(page)).signals
  await offer.click()
  await expect(page.getByRole('dialog', { name: en.adWaiting })).toBeVisible()
  await finishAd(page, 'completed')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.locator('.moves')).toHaveText('Moves: 10')
  await expect(page.locator('.moves-left')).toHaveText('5 left')
  await expect(page.getByRole('status')).toContainText('+5 moves')
  expect((await collected(page)).signals).toEqual([...beforeAd, 'gameplayStart'])
  expect((await collected(page)).events.filter(({ type }) => type.startsWith('ad_'))).toEqual([
    { type: 'ad_request', placement: 'rewarded', level: 3, moves: 10 },
    { type: 'ad_outcome', placement: 'rewarded', outcome: 'completed', level: 3, moves: 10 },
  ])

  await action(page, en.undo).click()
  await expect(page.locator('.moves-left')).toHaveText('6 left')
  await page.reload()
  await action(page, en.continue).click()
  await expect(page.locator('.moves-left')).toHaveText('6 left')
  await action(page, en.restart).click()
  await expect(page.locator('.moves-left')).toHaveText('10 left')
})

test('starts afresh when a run saved before the limit is already past it', async ({ page }) => {
  await seedProgress(page, { version: 3, sound: true, hints: 0, results: progressAfter(1), run: runNearLimit(1, levelOneStart, 8) })
  await page.goto('/')
  await action(page, en.continue).click()
  await expect(page.locator('.level-label')).toHaveText('Level 2')
  await expect(page.locator('.moves')).toHaveText('Moves: 0')
  expect((await storedProgress(page))?.results).toEqual(progressAfter(1))
})

test('announces a bonus earned behind a hidden tab once play resumes', async ({ page }) => {
  await installPlatform(page, ['rewarded'])
  await seedProgress(page, { version: 3, sound: true, hints: 0, results: {}, run: runNearLimit(1, levelOneStart, 5) })
  await page.goto('/')
  await action(page, en.continue).click()
  await pull(page, 'W1A')
  await page.getByRole('button', { name: en.extraMovesLabel, exact: true }).click()
  await expect(page.getByRole('dialog', { name: en.adWaiting })).toBeVisible()
  const beforeAd = (await collected(page)).signals
  await setHidden(page, true)
  await finishAd(page, 'completed')
  await expect(page.getByRole('dialog', { name: en.pause })).toBeVisible()
  await expect(page.getByRole('status')).not.toContainText(en.extraMoves)
  await setHidden(page, false)
  expect((await collected(page)).signals).toEqual(beforeAd)
  await action(page, en.resume).click()
  await expect(page.getByRole('status')).toContainText(`${en.extraMoves} Parcels left: 1 Moves left: 5`)
  expect((await collected(page)).signals).toEqual([...beforeAd, 'gameplayStart'])
})

test('does not offer a second bonus after the attempt already received one', async ({ page }) => {
  await installPlatform(page, ['rewarded'])
  const run = { ...runNearLimit(1, levelOneStart, 10), bonus: true, bonusRequested: true }
  await seedProgress(page, { version: 3, sound: true, hints: 0, results: {}, run })
  await page.goto('/')
  await action(page, en.continue).click()
  await expect(page.locator('.moves-left')).toHaveText('1 left')
  await pull(page, 'W1A')
  const dialog = page.getByRole('dialog', { name: en.outOfMoves })
  await expect(dialog).toContainText('All 11 moves are used.')
  await expect(dialog.getByRole('button', { name: en.extraMovesLabel })).toHaveCount(0)
  await dialog.getByRole('button', { name: en.restart }).click()
  await expect(page.locator('.moves-left')).toHaveText('6 left')
  expect((await collected(page)).requests).toEqual([])
})

for (const { locale, copy, outcome } of [
  { locale: 'en-US', copy: en, outcome: 'error' },
  { locale: 'cs-CZ', copy: cs, outcome: 'cancelled' },
] as const) {
  test.describe(`${locale} out of moves`, () => {
    test.use({ locale, viewport: { width: 320, height: 480 } })

    test(`keeps the limit and drops the offer when the rewarded ad returns ${outcome}`, async ({ page }) => {
      await installPlatform(page, ['rewarded'])
      await seedProgress(page, { version: 3, sound: true, hints: 0, results: {}, run: runNearLimit(1, levelOneStart, 5) })
      await page.goto('/')
      await action(page, copy.continue).click()
      await expect(page.locator('.moves-left')).toHaveText(copy.movesLeftShort.replace('{count}', '1'))
      await pull(page, 'W1A')
      const dialog = page.getByRole('dialog', { name: copy.outOfMoves })
      await expect(dialog).toBeVisible()
      const offer = dialog.getByRole('button', { name: copy.extraMovesLabel, exact: true })
      const size = await offer.boundingBox()
      expect(size?.width).toBeGreaterThanOrEqual(44)
      expect(size?.height).toBeGreaterThanOrEqual(44)
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
      const beforeAd = (await collected(page)).signals
      await offer.click()
      await expect(page.getByRole('dialog', { name: copy.adWaiting })).toBeVisible()
      await finishAd(page, outcome)
      await expect(dialog).toBeVisible()
      await expect(dialog.getByRole('alert')).toHaveText(copy.videoUnavailable)
      await expect(offer).toHaveCount(0)
      await expect(page.locator('.moves-left')).toHaveText(copy.movesLeftShort.replace('{count}', '0'))
      expect((await collected(page)).signals).toEqual(beforeAd)
      expect((await collected(page)).requests).toEqual(['rewarded'])

      await page.reload()
      await action(page, copy.continue).click()
      await expect(page.getByRole('dialog', { name: copy.outOfMoves })).toBeVisible()
      await expect(offer).toHaveCount(0)
      await page.getByRole('dialog').getByRole('button', { name: copy.restart }).click()
      await expect.poll(async () => (await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), progressKey)).run)
        .toMatchObject({ history: [], bonus: false, bonusRequested: false })
      expect((await collected(page)).requests).toEqual([])
    })
  })
}

test('a move plays a short quiet mechanical tick that the next move cuts off', async ({ page }) => {
  await page.addInitScript(() => {
    const ticks: { start: number; stops: number[] }[] = []
    const gains: GainNode[] = []
    Object.assign(window, { ticks, gains })
    const createGain = AudioContext.prototype.createGain
    AudioContext.prototype.createGain = function () {
      const gain = createGain.call(this)
      gains.push(gain)
      return gain
    }
    const createOscillator = AudioContext.prototype.createOscillator
    AudioContext.prototype.createOscillator = function () {
      const oscillator = createOscillator.call(this)
      const tick = { start: 0, stops: [] as number[] }
      ticks.push(tick)
      const start = oscillator.start.bind(oscillator)
      const stop = oscillator.stop.bind(oscillator)
      oscillator.start = (when = 0) => {
        tick.start = when
        start(when)
      }
      oscillator.stop = (when = 0) => {
        tick.stops.push(when)
        stop(when)
      }
      return oscillator
    }
  })
  await page.goto('/')
  await action(page, en.play).click()
  const ticks = () => page.evaluate(() => (window as unknown as { ticks: { start: number; stops: number[] }[] }).ticks)
  // The Play button's own click sound comes first; the move's tick follows it.
  const before = (await ticks()).length
  await page.locator('[data-magnet="W1A"]').click()
  await expect.poll(async () => (await ticks()).length).toBe(before + 1)
  await page.waitForTimeout(300)
  await page.locator('[data-magnet="W1A"]').click()
  await expect.poll(async () => (await ticks()).length).toBeGreaterThan(before + 1)
  const [move, delivery] = (await ticks()).slice(before)
  expect(move.stops[0] - move.start).toBeLessThanOrEqual(0.1)
  // The delivery's thunk lands 120 ms after the tap; the move's sound is stopped within 10 ms of that tap.
  expect(move.stops.length).toBe(2)
  expect(move.stops[1]).toBeLessThanOrEqual(delivery.start - 0.12 + 0.011)
  // Motion runs through a gain at half the effects level, about 6 dB quieter than the delivery and the win.
  expect(await page.evaluate(() => (window as unknown as { gains: GainNode[] }).gains.some((gain) => gain.gain.value === 0.5))).toBe(true)
})
