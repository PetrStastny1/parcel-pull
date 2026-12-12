import type { Page } from '@playwright/test'
import type { AdKind, AdOutcome, GameEvent } from '../src/platform/contract.ts'
import { pull as pullMagnet } from '../src/game/logic/game.ts'
import { levels } from '../src/levels/index.ts'
import { shortestRoute } from '../tools/solver/solve.ts'
import cs from '../src/i18n/cs.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }
import { expect, test } from './fixtures.ts'
import { blockingRoute, hintedMagnet, solution } from './routes.ts'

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
  startAd(): void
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

const progressKey = 'parcel-pull.save'
// Seeds go to the 100-level build's key, so every seeded test also covers the one-time import.
const importedKey = 'parcel-pull.campaign'
const legacyProgressKey = 'parcel-pull.progress'
const recommendation = '.game .magnet.hint-magnet'
const firstSix = [1, 2, 3, 4, 5, 6].map(solution)
// Level 5 has a trap: the shortest way into a dead end takes `trapMoves` pulls.
const trapLevel = levels[4]
const trap = blockingRoute(trapLevel).map(({ id }) => id).join(' ')
const trapMoves = blockingRoute(trapLevel).length

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

async function installPlatform(page: Page, supportedAds: AdKind[] = [], initiallyMuted = false) {
  await page.addInitScript(({ supportedAds, initiallyMuted }) => {
    const trace: Trace = { signals: [], events: [], requests: [], completion: [] }
    let muted = initiallyMuted
    let mutedListener: ((muted: boolean) => void) | undefined
    let hidden = false
    let resolveAd: ((outcome: AdOutcome) => void) | undefined
    let beginAd: (() => void) | undefined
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
      startAd: () => {
        if (!beginAd) throw new Error('No ad is pending')
        beginAd()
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
      requestAd: (kind, onStarted) => {
        trace.requests.push(kind)
        beginAd = onStarted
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

function action(page: Page, name: string | RegExp) {
  return page.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name })
}

function useHint(copy: { hintUse: string }) {
  return new RegExp(`^${copy.hintUse.split(',')[0]}`)
}

function closeDialog(page: Page) {
  return page.locator('.game-dialog .dialog-close')
}

async function pull(page: Page, route: string) {
  for (const id of route.split(' ')) {
    await page.locator(`.game button[data-magnet="${id}"]`).click()
  }
}

async function playThrough(page: Page, number: number) {
  await page.goto('/')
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
  await playThrough(page, 4)
  await page.locator('.act-hint').click()
  await expect(action(page, en.hintForVideo)).toHaveCount(0)
  await action(page, useHint(en)).click()
  await expect(page.locator(recommendation)).toHaveAttribute('data-magnet', hintedMagnet(levels[4]).id)
  await expect(page.getByRole('status')).toContainText('Suggested magnet')
  await pull(page, hintedMagnet(levels[4]).id)
  await expect(page.locator(recommendation)).toHaveCount(0)
  await action(page, en.restart).click()
  await expect(page.locator('.act-hint')).toBeDisabled()
  await pull(page, firstSix[4])
  await action(page, en.replay).click()
  await expect(page.locator('.act-hint')).toBeDisabled()
  await pull(page, firstSix[4])
  await expect.poll(async () => (await storedProgress(page))?.hints).toBe(0)

  await action(page, en.next).click()
  await pull(page, firstSix[5])
  await action(page, en.replay).click()
  await page.locator('.act-hint').click()
  await expect(action(page, useHint(en))).toBeVisible()
  await expect(action(page, en.hintForVideo)).toHaveCount(0)
})

test('keeps a free recommendation through a move that does nothing until one that does', async ({ page }) => {
  const level = levels[5]
  const idle = level.magnets.find((magnet) => pullMagnet(level, level.initial, magnet) === level.initial)!
  await seedProgress(page, { version: 3, sound: true, hints: 1, results: progressAfter(5) })
  await page.clock.install()
  await page.goto('/')
  await action(page, en.continue).click()
  await page.locator('.act-hint').click()
  await action(page, useHint(en)).click()
  await expect(page.locator(recommendation)).toHaveCount(1)
  await page.clock.runFor(60_000)
  await pull(page, idle.id)
  await page.clock.runFor(500)
  await expect(page.locator(recommendation)).toHaveCount(1)
  await pull(page, hintedMagnet(level).id)
  await expect(page.locator('.moves-count')).toHaveText('1')
  await expect(page.locator(recommendation)).toHaveCount(0)
})

test('pairs gameplay lifecycle and emits level events through blocking, undo and leaving', async ({ page }) => {
  await installPlatform(page)
  await page.clock.install()
  await page.goto('/')
  expect((await collected(page)).completion).toEqual([0])
  await expect.poll(async () => (await collected(page)).signals).toEqual(['loadingStart', 'loadingStop'])
  // The first touch anywhere starts the play.
  await page.mouse.click(5, 5)
  expect((await collected(page)).signals).toEqual(['loadingStart', 'loadingStop', 'gameplayStart'])
  await page.evaluate(() => {
    window.dispatchEvent(new Event('blur'))
    window.dispatchEvent(new Event('focus'))
  })
  await page.clock.runFor(200)
  await action(page, en.pause).click()
  await page.clock.runFor(4000)
  await action(page, en.continue).click()
  await expect.poll(async () => (await collected(page)).signals).toEqual([
    'loadingStart', 'loadingStop', 'gameplayStart', 'gameplayStop', 'gameplayStart',
  ])
  await page.clock.runFor(200)
  await pull(page, firstSix[0])
  await expect(page.getByRole('heading', { name: 'Level 1 done' })).toBeVisible()
  expect((await collected(page)).signals).toEqual([
    'loadingStart', 'loadingStop', 'gameplayStart', 'gameplayStop', 'gameplayStart', 'gameplayStop',
  ])
  expect((await collected(page)).events).toEqual([
    { type: 'level_start', level: 1, moves: 0 },
    { type: 'level_win', level: 1, moves: 1, durationMs: expect.any(Number) },
  ])
  const firstWin = (await collected(page)).events.find((event) => event.type === 'level_win')
  if (firstWin?.type !== 'level_win') throw new Error('Expected a win event')
  expect(firstWin.durationMs).toBeGreaterThanOrEqual(400)
  expect(firstWin.durationMs).toBeLessThan(4000)
  expect((await collected(page)).completion).toEqual([0, 100 / levels.length])
  await action(page, en.replay).click()
  await pull(page, firstSix[0])
  await expect(page.getByRole('heading', { name: 'Level 1 done' })).toBeVisible()
  expect((await collected(page)).completion).toEqual([0, 100 / levels.length])
  await action(page, en.next).click()
  for (const route of firstSix.slice(1, 4)) {
    await pull(page, route)
    await action(page, en.next).click()
  }
  await pull(page, trap)
  await expect(page.getByRole('status')).toContainText(en.deadEnd)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(action(page, en.undo)).toHaveAttribute('data-suggested', '')
  expect((await collected(page)).events).toContainEqual({ type: 'level_blocked', level: 5, moves: trapMoves })
  const signalsBeforeUndo = (await collected(page)).signals
  await action(page, en.undo).click()
  await expect(action(page, en.undo)).not.toHaveAttribute('data-suggested')
  expect((await collected(page)).signals).toEqual(signalsBeforeUndo)
  await setHidden(page, true)
  await expect(page.getByRole('heading', { name: en.pause })).toBeVisible()
  expect((await collected(page)).signals.at(-1)).toBe('gameplayStop')
  await setHidden(page, false)
  await action(page, en.levels).click()
  await action(page, 'Level 1, stars: 3').click()
  await expect(page.locator('.level-label')).toHaveText('Level 1')
  expect((await collected(page)).events).toContainEqual({ type: 'level_exit', level: 5, moves: trapMoves - 1 })
  expect((await collected(page)).requests).toEqual([])
})

test('requests interstitials once on Next and waits for visible Resume after an ad', async ({ page }) => {
  await installPlatform(page, ['interstitial'])
  await page.goto('/')
  await pull(page, firstSix[0])
  await action(page, en.replay).click()
  await pull(page, firstSix[0])
  await expect(page.getByRole('heading', { name: 'Level 1 done' })).toBeVisible()
  expect((await collected(page)).requests).toEqual([])
  const beforeAd = (await collected(page)).signals
  await action(page, en.next).click()
  await expect(page.getByRole('heading', { name: en.adWaiting })).toBeVisible()
  // The request alone keeps the sound; only an ad that begins mutes the game.
  await page.waitForTimeout(200)
  expect(await page.evaluate(() => window.__parcelScenario.masterGain())).toBeCloseTo(0.8)
  await page.evaluate(() => window.__parcelScenario.startAd())
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.masterGain())).toBe(0)
  await page.keyboard.press('Escape')
  await page.keyboard.press('z')
  await page.keyboard.press('r')
  await expect(page.getByRole('heading', { name: en.adWaiting })).toBeVisible()
  await expect(page.locator('.moves-count')).toHaveText('1')
  await setHidden(page, true)
  expect((await collected(page)).signals).toEqual(beforeAd)
  expect((await collected(page)).requests).toEqual(['interstitial'])
  await finishAd(page, 'error')
  await expect(page.getByRole('heading', { name: en.pause })).toBeVisible()
  await expect(page.locator('.level-label')).toHaveText('Level 2')
  expect((await collected(page)).signals).toEqual(beforeAd)
  await setHidden(page, false)
  await action(page, en.continue).click()
  expect((await collected(page)).signals).toEqual([...beforeAd, 'gameplayStart'])
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.masterGain())).toBeCloseTo(0.8)
  await pull(page, firstSix[1])
  await action(page, en.next).click()
  await expect(page.getByRole('heading', { name: en.adWaiting })).toBeVisible()
  await finishAd(page, 'cancelled')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.level-label')).toHaveText('Level 3')
  expect((await collected(page)).events.filter(({ type }) => type === 'ad_request' || type === 'ad_outcome')).toEqual([
    { type: 'ad_request', placement: 'interstitial', level: 1, moves: 1 },
    { type: 'ad_outcome', placement: 'interstitial', outcome: 'error', level: 1, moves: 1 },
    { type: 'ad_request', placement: 'interstitial', level: 2, moves: 3 },
    { type: 'ad_outcome', placement: 'interstitial', outcome: 'cancelled', level: 2, moves: 3 },
  ])
})

test('offers video from level six and delays the only rewarded hint until visible play', async ({ page }) => {
  await installPlatform(page, ['rewarded'])
  await playThrough(page, 4)
  // The stored hint comes first, and then no video is offered before level six.
  await page.locator('.act-hint').click()
  await expect(action(page, en.hintForVideo)).toHaveCount(0)
  await action(page, useHint(en)).click()
  await pull(page, firstSix[4])
  await action(page, en.next).click()
  await page.locator('.act-hint').click()
  await action(page, en.hintForVideo).click()
  await expect(page.getByRole('heading', { name: en.adWaiting })).toBeVisible()
  const beforeReward = (await collected(page)).signals
  await setHidden(page, true)
  await finishAd(page, 'completed')
  await expect(page.getByRole('heading', { name: en.pause })).toBeVisible()
  await expect(page.locator(recommendation)).toHaveCount(0)
  expect((await collected(page)).signals).toEqual(beforeReward)
  await setHidden(page, false)
  await action(page, en.continue).click()
  await expect(page.locator(recommendation)).toHaveAttribute('data-magnet', hintedMagnet(levels[5]).id)
  expect((await collected(page)).signals).toEqual([...beforeReward, 'gameplayStart'])
  expect((await collected(page)).events.filter(({ type }) => type === 'hint_use')).toEqual([
    { type: 'hint_use', source: 'free', level: 5, moves: 0 },
    { type: 'hint_use', source: 'rewarded', level: 6, moves: 0 },
  ])
  expect((await storedProgress(page))?.hints).toBe(0)
  await action(page, en.restart).click()
  await expect(page.locator('.act-hint')).toBeDisabled()
  await pull(page, firstSix[5])
  await action(page, en.replay).click()
  await expect(page.locator('.act-hint')).toBeDisabled()
  expect((await collected(page)).requests).toEqual(['rewarded'])
})

for (const { locale, copy, outcome, viewport } of [
  { locale: 'en-US', copy: en, outcome: 'error', viewport: { width: 568, height: 320 } },
  { locale: 'cs-CZ', copy: cs, outcome: 'cancelled', viewport: { width: 320, height: 480 } },
] as const) {
  test.describe(locale, () => {
    test.use({ locale, viewport })

    test(`keeps the dialog accessible and offers no video again when rewarded returns ${outcome}`, async ({ page }) => {
      await installPlatform(page, ['rewarded'])
      await seedProgress(page, { version: 3, sound: true, hints: 0, results: progressAfter(5) })
      await page.goto('/')
      await action(page, copy.continue).click()
      await page.locator('.act-hint').click()
      await expect(page.getByRole('dialog', { name: copy.hint })).toBeVisible()
      const video = action(page, copy.hintForVideo)
      const resume = action(page, copy.resume)
      await expect(resume).toBeFocused()
      await expect(resume).toHaveClass(/primary/)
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
      await expect(page.locator('.toast')).toHaveText(copy.videoUnavailable)
      await expect(page.locator(recommendation)).toHaveCount(0)
      await expect(video).toHaveCount(0)
      await expect(closeDialog(page)).toBeVisible()
      expect((await collected(page)).events.filter(({ type }) => type === 'hint_use')).toEqual([])
      await resume.click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      expect((await collected(page)).signals.at(-1)).toBe('gameplayStart')
      expect((await collected(page)).requests).toEqual(['rewarded'])
    })
  })
}

const masterGain = (page: Page) => page.evaluate(() => window.__parcelScenario.masterGain())

test('brings the sound back after every ad and never mutes for one that does not begin', async ({ page }) => {
  await installPlatform(page, ['interstitial'])
  await page.goto('/')
  const mutes = () => page.evaluate(() => document.documentElement.dataset.mutes ?? '0')
  for (const [index, { begins, outcome }] of ([
    { begins: false, outcome: 'unavailable' }, { begins: false, outcome: 'error' }, { begins: true, outcome: 'completed' },
    { begins: true, outcome: 'error' }, { begins: true, outcome: 'cancelled' },
  ] as const).entries()) {
    await expect(page.locator('.level-label')).toHaveText(`Level ${index + 1}`)
    await pull(page, firstSix[index])
    await expect(action(page, en.next)).toBeVisible()
    await expect.poll(() => masterGain(page)).toBeCloseTo(0.8)
    // Notes every frame in which the game is silent.
    await page.evaluate(() => {
      document.documentElement.dataset.mutes = '0'
      const watch = () => {
        const gain = window.__parcelScenario.masterGain()
        if (gain !== undefined && gain < 0.7) document.documentElement.dataset.mutes = '1'
        else requestAnimationFrame(watch)
      }
      watch()
    })
    await action(page, en.next).click()
    await expect(page.getByRole('heading', { name: en.adWaiting })).toBeVisible()
    if (begins) {
      await page.evaluate(() => window.__parcelScenario.startAd())
      await expect.poll(() => masterGain(page)).toBe(0)
    }
    // Long enough for the watch above to see a few frames of the request.
    await page.waitForTimeout(200)
    await finishAd(page, outcome)
    await expect(page.locator('.level-label')).toHaveText(`Level ${index + 2}`)
    await expect.poll(() => masterGain(page)).toBeCloseTo(0.8)
    expect(await mutes()).toBe(begins ? '1' : '0')
    // A start reported after the end changes nothing.
    await page.evaluate(() => window.__parcelScenario.startAd())
    await page.waitForTimeout(100)
    expect(await masterGain(page)).toBeCloseTo(0.8)
  }
})

test.describe('the first play of a new player', () => {
  const loaded = ['loadingStart', 'loadingStop']
  const signals = async (page: Page) => (await collected(page)).signals

  async function openFirstLevel(page: Page) {
    await installPlatform(page)
    await page.goto('/')
    await expect(page.locator('.game .board :focus')).toHaveCount(1)
    await page.waitForTimeout(200)
    expect(await signals(page)).toEqual(loaded)
  }

  test('starts with the first pull', async ({ page }) => {
    await openFirstLevel(page)
    await pull(page, firstSix[0])
    await expect(page.getByRole('heading', { name: 'Level 1 done' })).toBeVisible()
    expect(await signals(page)).toEqual([...loaded, 'gameplayStart', 'gameplayStop'])
  })

  test('starts with the first key', async ({ page }) => {
    await openFirstLevel(page)
    await page.keyboard.press('Tab')
    expect(await signals(page)).toEqual([...loaded, 'gameplayStart'])
    await page.keyboard.press('Tab')
    expect(await signals(page)).toEqual([...loaded, 'gameplayStart'])
  })

  for (const { name, open } of [
    { name: 'the pause button', open: (page: Page) => action(page, en.pause).click() },
    { name: 'the key P', open: (page: Page) => page.keyboard.press('p') },
    { name: 'Escape', open: (page: Page) => page.keyboard.press('Escape') },
    { name: 'a hidden tab', open: (page: Page) => setHidden(page, true) },
  ]) {
    test(`waits for Continue when the first input is ${name}`, async ({ page }) => {
      await openFirstLevel(page)
      await open(page)
      await expect(page.getByRole('heading', { name: en.pause })).toBeVisible()
      expect(await signals(page)).toEqual(loaded)
      await setHidden(page, false)
      await action(page, en.continue).click()
      expect(await signals(page)).toEqual([...loaded, 'gameplayStart'])
    })
  }

  test('does not start on the way to the title', async ({ page }) => {
    await openFirstLevel(page)
    await action(page, en.home).click()
    await expect(page.locator('.title-screen')).toBeVisible()
    expect(await signals(page)).toEqual(loaded)
    await page.getByRole('button', { name: /^(Play|Continue)$/ }).click()
    await expect.poll(() => signals(page)).toEqual([...loaded, 'gameplayStart'])
  })

  test('starts at once when the player touched the screen while it was loading', async ({ page }) => {
    await installPlatform(page)
    let release: () => void = () => {}
    const held = new Promise<void>((resolve) => { release = resolve })
    await page.route(/\/levels\/distances\/1\.json(\?|$)/, async (route) => {
      await held
      await route.continue()
    })
    await page.goto('/')
    await expect.poll(() => signals(page)).toEqual(['loadingStart'])
    await page.mouse.click(5, 5)
    release()
    await expect.poll(() => signals(page)).toEqual([...loaded, 'gameplayStart'])
  })
})

test('P pauses the game and Space stays with the buttons', async ({ page }) => {
  await installPlatform(page)
  await page.goto('/')
  await expect(page.locator('.game .board :focus')).toHaveCount(1)
  await page.keyboard.press('p')
  await expect(page.getByRole('heading', { name: en.pause })).toBeVisible()
  await action(page, en.continue).click()
  await page.locator('[data-magnet="W1A"]').focus()
  await page.keyboard.press('Space')
  await expect(page.getByRole('heading', { name: 'Level 1 done' })).toBeVisible()
})

test('combines real audio gain with portal mute, the music and sound settings and visibility', async ({ page }) => {
  await installPlatform(page, [], true)
  await page.goto('/')
  const gain = () => page.evaluate(() => window.__parcelScenario.masterGain())
  const effects = () => page.evaluate(() => window.__parcelScenario.effectsGain())
  const music = () => page.evaluate(() => window.__parcelScenario.musicGain())
  await expect.poll(gain).toBe(0)
  await page.evaluate(() => window.__parcelScenario.setMuted(false))
  await expect.poll(gain).toBeCloseTo(0.8)
  await action(page, en.pause).click()
  await page.getByRole('dialog').getByRole('button', { name: en.settings, exact: true }).click()
  const sound = page.getByRole('switch', { name: en.sounds })
  const tune = page.getByRole('switch', { name: en.music })
  await expect(sound).toBeChecked()
  await expect(tune).toBeChecked()
  await sound.click()
  await expect.poll(effects).toBe(0)
  await expect.poll(music).toBeCloseTo(0.45)
  await expect.poll(gain).toBeCloseTo(0.8)
  await tune.click()
  await page.evaluate(() => {
    window.__parcelScenario.setMuted(true)
    window.__parcelScenario.setMuted(false)
  })
  await expect.poll(gain).toBe(0)
  await expect(sound).not.toBeChecked()
  await sound.click()
  await tune.click()
  await expect.poll(effects).toBe(1)
  await closeDialog(page).click()
  await action(page, en.continue).click()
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
  await expect(page.locator('.game .board')).toBeVisible()
  await page.waitForLoadState('networkidle')
  expect(requested).toEqual([])
  // A new player is already on the board; the first tap anywhere unlocks the sound.
  await page.mouse.click(5, 5)
  await expect.poll(music).toMatch(/^gameplay-loop\.(ogg|m4a)$/)
  // The effects are synthesised, so the loop is the only file the game asks for.
  expect(requested.filter((name) => !name.includes('-loop'))).toEqual([])
  expect(requested.filter((name) => name.startsWith('menu-loop'))).toEqual([])
  await action(page, en.home).click()
  await expect.poll(music).toMatch(/^menu-loop\.(ogg|m4a)$/)
  await action(page, en.continue).click()
  await expect.poll(music).toMatch(/^gameplay-loop\./)
  // Hiding the tab only pauses a board that is in play, so the entry must have finished first.
  await expect(page.locator('.game .board :focus')).toHaveCount(1)
  await setHidden(page, true)
  await expect.poll(music).toBe('')
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.masterGain())).toBe(0)
  await setHidden(page, false)
  await expect.poll(music).toMatch(/^gameplay-loop\./)
  await action(page, en.continue).click()
  await pull(page, firstSix[0])
  await action(page, en.replay).click()
  await pull(page, firstSix[0])
  await action(page, en.next).click()
  await expect(page.getByRole('heading', { name: en.adWaiting })).toBeVisible()
  await page.evaluate(() => window.__parcelScenario.startAd())
  await expect.poll(music).toBe('')
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.masterGain())).toBe(0)
  await finishAd(page, 'cancelled')
  await expect(page.locator('.level-label')).toHaveText('Level 2')
  await expect.poll(music).toMatch(/^gameplay-loop\./)
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.masterGain())).toBeCloseTo(0.8)
  await action(page, en.pause).click()
  await page.getByRole('dialog').getByRole('button', { name: en.settings, exact: true }).click()
  await page.getByRole('switch', { name: en.music }).click()
  expect(await page.evaluate(() => localStorage.getItem('parcel-pull.progress.music'))).toBe('false')
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.musicGain())).toBe(0)
  await expect.poll(music).toBe('')
  await page.reload()
  await action(page, en.continue).click()
  await expect(page.locator('.level-label')).toHaveText('Level 2')
  await expect.poll(music).toBe('')
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.musicGain())).toBe(0)
})

test('imports wins of the first build under their own numbers and drops its partial board', async ({ page }) => {
  await installPlatform(page)
  await seedProgress(page, {
    version: 1,
    language: 'cs',
    sound: false,
    results: { ...progressAfter(12), 13: { moves: levels[12].minimum + 2, stars: 2 } },
    run: { level: 14, positions: levels[13].initial, history: [levels[13].initial], won: false },
  }, legacyProgressKey)
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'cs')
  await expect(action(page, cs.continue)).toBeVisible()
  expect((await collected(page)).completion).toEqual([1300 / levels.length])
  const saved = await storedProgress(page)
  expect(saved?.version).toBe(5)
  expect(saved?.run).toBeUndefined()
  expect(saved?.results[13]).toEqual({ moves: levels[12].minimum + 2, stars: 2 })
  expect(saved?.hints).toBe(3)
  await action(page, cs.continue).click()
  const frontier = 14
  await expect(page.locator('.level-label')).toHaveText(cs.level.replace('{count}', String(frontier)))
  await expect(page.locator('.moves-count')).toHaveText('0')
  await expect.poll(() => page.evaluate(() => window.__parcelScenario.effectsGain())).toBe(0)
  await action(page, cs.pause).click()
  await action(page, cs.levels).click()
  await expect(page.locator('button[data-level="13"]')).toBeEnabled()
  await expect(page.locator(`button[data-level="${frontier}"]`)).toBeEnabled()
  await expect(page.locator(`button[data-level="${frontier + 1}"]`)).toBeDisabled()
  await action(page, cs.back).click()
  await action(page, cs.continue).click()
  await page.locator('.act-hint').click()
  await action(page, useHint(cs)).click()
  await expect(page.locator(recommendation)).toHaveCount(1)
  await page.reload()
  await expect(action(page, cs.continue)).toBeVisible()
  expect((await storedProgress(page))?.hints).toBe(2)
})

test('keeps the dead end marked while Undo waits for its storage lock', async ({ page }) => {
  await installPlatform(page)
  await seedProgress(page, { version: 3, sound: true, hints: 0, results: progressAfter(4) })
  await page.goto('/')
  await action(page, en.continue).click()
  await pull(page, trap)
  await expect(action(page, en.undo)).toHaveAttribute('data-suggested', '')
  await page.evaluate((key) => new Promise<void>((locked) => {
    void navigator.locks.request(key, () => new Promise<void>((release) => {
      window.__parcelScenario.releaseLock = release
      locked()
    }))
  }), progressKey)
  try {
    await action(page, en.undo).click()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('.moves-count')).toHaveText(String(trapMoves))
    await expect(action(page, en.undo)).toHaveAttribute('data-suggested', '')
  } finally {
    await page.evaluate(() => window.__parcelScenario.releaseLock?.())
  }
  await expect(page.locator('.moves-count')).toHaveText(String(trapMoves - 1))
  await expect(action(page, en.undo)).not.toHaveAttribute('data-suggested')
})

for (const { locale, copy } of [{ locale: 'en-US', copy: en }, { locale: 'cs-CZ', copy: cs }] as const) {
  test.describe(`${locale} accessible states`, () => {
    test.use({ locale })

    test('renders localized loading and dead end states', async ({ page }) => {
      await installPlatform(page)
      await seedProgress(page, { version: 1, sound: true, results: progressAfter(4) }, legacyProgressKey)
      await page.addInitScript((key) => {
        void navigator.locks.request(key, () => new Promise<void>((release) => {
          window.__parcelScenario.releaseLock = release
        }))
      }, progressKey)
      await page.goto('/', { waitUntil: 'commit' })
      try {
        const title = page.getByRole('region', { name: copy.title })
        await expect(title).toBeVisible()
        await expect(title.getByRole('progressbar', { name: copy.loading })).toBeVisible()
        await expect(title.getByRole('button')).toHaveCount(0)
      } finally {
        await page.evaluate(() => window.__parcelScenario.releaseLock?.())
      }
      await action(page, copy.continue).click()
      await pull(page, trap)
      await expect(page.getByRole('status')).toContainText(copy.deadEnd)
      await expect(page.getByRole('dialog')).toHaveCount(0)
    })
  })
}

function savedRun(level: number, positions: object, used: number, won = false) {
  return { level, positions, history: Array.from({ length: used }, () => positions), won }
}

const levelOneStart = levels[0].initial

function seedRun(page: Page, run: object, results: object = {}) {
  return seedProgress(page, { version: 5, sound: true, hints: 0, results, run }, progressKey)
}

test('has no move limit: a long run goes on without a dialog and still wins', async ({ page }) => {
  await installPlatform(page)
  await seedRun(page, savedRun(1, levelOneStart, 40))
  await page.goto('/')
  await action(page, en.continue).click()
  await expect(page.locator('.moves-count')).toHaveText('40')
  await expect(page.locator('.moves-left')).toHaveCount(0)
  await expect.poll(async () => (await collected(page)).signals.at(-1)).toBe('gameplayStart')
  await pull(page, firstSix[0])
  await expect(page.getByRole('heading', { name: 'Level 1 done' })).toBeVisible()
  expect((await storedProgress(page))?.results[1]).toEqual({ moves: 41, stars: 1 })
})

test('Undo and Restart work in a dead end and never open a window or an ad', async ({ page }) => {
  await installPlatform(page, ['rewarded'])
  await seedRun(page, savedRun(5, trapLevel.initial, 8), progressAfter(4))
  await page.goto('/')
  await action(page, en.continue).click()
  await pull(page, trap)
  await expect(page.locator('.moves-count')).toHaveText(String(8 + trapMoves))
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await action(page, en.undo).click()
  await expect(page.locator('.moves-count')).toHaveText(String(7 + trapMoves))
  await action(page, en.restart).click()
  await pull(page, trap)
  await action(page, en.restart).click()
  await expect(page.locator('.moves-count')).toHaveText('0')
  await expect(action(page, en.undo)).not.toHaveAttribute('data-suggested')
  expect((await collected(page)).requests).toEqual([])
})

test('a run saved by an older version is dropped once and the completed levels stay', async ({ page }) => {
  await seedProgress(page, {
    version: 4, sound: true, hints: 0, results: progressAfter(1), streak: 0, coins: 0,
    run: { ...savedRun(1, levelOneStart, 3), bonus: true, bonusRequested: true },
  }, 'parcel-pull.profile')
  await page.goto('/')
  await action(page, en.continue).click()
  await expect(page.locator('.level-label')).toHaveText('Level 2')
  await expect(page.locator('.moves-count')).toHaveText('0')
  expect((await storedProgress(page))?.results).toEqual(progressAfter(1))
  expect((await storedProgress(page))?.version).toBe(5)
})

for (const { locale, copy } of [{ locale: 'en-US', copy: en }, { locale: 'cs-CZ', copy: cs }] as const) {
  test.describe(`${locale} dead end`, () => {
    test.use({ locale, viewport: { width: 320, height: 480 } })

    test('marks Undo and tells a screen reader instead of covering the board', async ({ page }) => {
      await installPlatform(page, ['rewarded'])
      await seedRun(page, savedRun(5, trapLevel.initial, 0), progressAfter(4))
      await page.goto('/')
      await action(page, copy.continue).click()
      await pull(page, trap)
      await expect(page.getByRole('status')).toContainText(copy.deadEnd)
      await expect(page.getByRole('dialog')).toHaveCount(0)
      const undo = action(page, copy.undo)
      await expect(undo).toHaveAttribute('data-suggested', '')
      const size = await undo.boundingBox()
      expect(size?.height).toBeGreaterThanOrEqual(44)
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
      expect((await collected(page)).requests).toEqual([])
    })
  })
}

test('reports the dead end once on the way in, not on every move inside it', async ({ page }) => {
  await installPlatform(page)
  await seedRun(page, savedRun(5, trapLevel.initial, 0), progressAfter(4))
  await page.goto('/')
  await action(page, en.continue).click()
  await pull(page, trap)
  await expect(page.locator('.moves-count')).toHaveText(String(trapMoves))
  const trapped = blockingRoute(trapLevel).reduce((state, magnet) => pullMagnet(trapLevel, state, magnet), trapLevel.initial)
  await pull(page, trapLevel.magnets.find((magnet) => pullMagnet(trapLevel, trapped, magnet) !== trapped)!.id)
  await expect(page.locator('.moves-count')).toHaveText(String(trapMoves + 1))
  await expect(action(page, en.undo)).toHaveAttribute('data-suggested', '')
  expect((await collected(page)).events.filter(({ type }) => type === 'level_blocked')).toEqual([
    { type: 'level_blocked', level: 5, moves: trapMoves },
  ])
})

test('continues a run on a completed level beyond the unbroken row after a reload', async ({ page }) => {
  await seedProgress(page, {
    version: 5, sound: true, hints: 0, results: { ...progressAfter(2), 40: { moves: levels[39].minimum, stars: 3 } },
  }, progressKey)
  await page.goto('/')
  await action(page, en.levels).click()
  await page.getByRole('tab').nth(1).click()
  await page.locator('button[data-level="40"]').click()
  await expect(page.locator('.level-label')).toHaveText('Level 40')
  const route = shortestRoute(levels[39])!
  await pull(page, route.moves[0].magnet.id)
  await expect(page.locator('.moves-count')).toHaveText('1')
  await page.reload()
  await action(page, en.continue).click()
  await expect(page.locator('.level-label')).toHaveText('Level 40')
  await expect(page.locator('.moves-count')).toHaveText('1')
})

test('offers the hint video again by itself once its pause ends', async ({ page }) => {
  await installPlatform(page, ['rewarded'])
  await seedProgress(page, { version: 5, sound: true, hints: 0, results: progressAfter(6) }, progressKey)
  await page.clock.install()
  await page.goto('/')
  await action(page, en.continue).click()
  await expect(page.locator('.level-label')).toHaveText('Level 7')

  // The button on the board: the failed video leaves nothing to offer until the pause ends.
  await page.locator('.act-hint').click()
  await action(page, en.hintForVideo).click()
  await finishAd(page, 'unavailable')
  await expect(page.locator('.toast')).toHaveText(en.videoUnavailable)
  await expect(action(page, en.hintForVideo)).toHaveCount(0)
  await closeDialog(page).click()
  await expect(page.locator('.act-hint')).toBeDisabled()
  await page.clock.fastForward(50_000)
  await expect(page.locator('.act-hint')).toBeDisabled()
  await page.clock.fastForward(10_000)
  await expect(page.locator('.act-hint')).toBeEnabled()

  // The window left open over the pause keeps its focus and gets the offer back.
  await page.locator('.act-hint').click()
  await action(page, en.hintForVideo).click()
  await finishAd(page, 'unavailable')
  await closeDialog(page).focus()
  await page.clock.fastForward(50_000)
  await expect(action(page, en.hintForVideo)).toHaveCount(0)
  await page.clock.fastForward(10_000)
  await expect(action(page, en.hintForVideo)).toBeVisible()
  await expect(closeDialog(page)).toBeFocused()
})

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
  await seedProgress(page, { version: 3, sound: true, hints: 0, results: progressAfter(1) })
  await page.goto('/')
  await action(page, en.continue).click()
  await expect(page.locator('.game .board :focus')).toHaveCount(1)
  const ticks = () => page.evaluate(() => (window as unknown as { ticks: { start: number; stops: number[] }[] }).ticks)
  // The Continue button's own click sound comes first; the move's tick follows it.
  const before = (await ticks()).length
  await pull(page, firstSix[1].split(' ')[0])
  await expect.poll(async () => (await ticks()).length).toBe(before + 1)
  await page.waitForTimeout(300)
  await pull(page, firstSix[1].split(' ')[1])
  await expect.poll(async () => (await ticks()).length).toBeGreaterThan(before + 1)
  const [move, delivery] = (await ticks()).slice(before)
  expect(move.stops[0] - move.start).toBeLessThanOrEqual(0.1)
  // The next tap cuts the move's sound off before the delivery's thunk starts.
  expect(move.stops.length).toBe(2)
  expect(move.stops[1]).toBeLessThanOrEqual(delivery.start + 0.011)
  // Motion runs through a gain at half the effects level, about 6 dB quieter than the delivery and the win.
  expect(await page.evaluate(() => (window as unknown as { gains: GainNode[] }).gains.some((gain) => gain.gain.value === 0.5))).toBe(true)
})
