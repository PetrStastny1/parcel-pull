import type { Page } from '@playwright/test'
import { isGateOpen, isRepelling } from '../src/game/logic/game.ts'
import type { Level, State } from '../src/game/logic/game.ts'
import en from '../src/i18n/en.json' with { type: 'json' }
import { levels } from '../src/levels/index.ts'
import { expect, test } from './fixtures.ts'
import { shortestRouteTo } from './routes.ts'
import { completed, seed } from './saves.ts'

test.use({ locale: 'en-US' })

const result = (page: Page) => page.getByRole('dialog', { name: 'Level 1 done' })
const shop = (page: Page) => page.getByRole('dialog', { name: en.shop })

async function winLevelOne(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: en.levels, exact: true }).click()
  await page.locator('[data-level="1"]').click()
  await page.locator('.game [data-magnet="W1A"]').click()
  await expect(result(page)).toBeVisible()
}

// Presses a button and reads the fading copy of the window in the same frame: what it and its veil run and show.
function closeWindow(page: Page, selector: string) {
  return page.evaluate((selector) => {
    const dialog = document.querySelector<HTMLDialogElement>('dialog')!
    const backdrop = getComputedStyle(dialog, '::backdrop').backgroundImage
    dialog.querySelector<HTMLElement>(selector)!.click()
    const names = (element: Element) => element.getAnimations({ subtree: true })
      .map((animation) => animation instanceof CSSAnimation ? animation.animationName : 'transition')
    const veil = document.querySelector('.veil-ghost')!
    return {
      window: names(document.querySelector('.dialog-ghost')!), veil: names(veil),
      sameBackdrop: getComputedStyle(veil).backgroundImage === backdrop,
    }
  }, selector)
}

// The arrival animations of the open window, its content and its backdrop.
function arrivals(page: Page) {
  return page.evaluate(() => {
    const dialog = document.querySelector('dialog')!
    return [
      getComputedStyle(dialog).animationName, getComputedStyle(dialog, '::backdrop').animationName,
      ...Array.from(dialog.querySelectorAll('.won-trophy-box img'), (star) => getComputedStyle(star).animationName),
    ]
  })
}

test.describe('with motion', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('a closing result only fades away, without celebrating again', async ({ page }) => {
    await seed(page, {})
    await winLevelOne(page)
    expect(await closeWindow(page, '.dialog-close')).toEqual({ window: ['dialog-out'], veil: ['veil-out'], sameBackdrop: true })
    await expect(page.locator('.dialog-ghost, .veil-ghost')).toHaveCount(0)
  })

  test('a closing shop only fades away', async ({ page }) => {
    await seed(page, { results: { 1: { moves: 1, stars: 3 } }, coins: 120 })
    await page.goto('/')
    await page.locator('[data-action="shop"]').first().click()
    await expect(shop(page)).toBeVisible()
    await page.locator('.shop-tile[data-action="parcel-2"]').click()
    expect(await closeWindow(page, '.dialog-back')).toEqual({ window: ['dialog-out'], veil: ['veil-out'], sameBackdrop: true })
  })

  test('the Reduce motion switch stills the background, the result, its backdrop and the shop', async ({ page }) => {
    await seed(page, {})
    await page.goto('/')
    const hall = page.locator('#hall')
    await page.mouse.move(5, 5)
    await expect(hall).toHaveAttribute('style', /translate/)
    await page.locator('[data-action="settings"]').first().click()
    await page.getByRole('switch', { name: en.reduceMotion }).click()
    await expect(hall).not.toHaveAttribute('style', /translate/)
    await page.mouse.move(300, 300)
    await expect(hall).not.toHaveAttribute('style', /translate/)

    await winLevelOne(page)
    expect(await arrivals(page)).toEqual(['none', 'none', 'none', 'none', 'none'])
    await result(page).getByRole('button', { name: /look/ }).click()
    await expect(shop(page)).toBeVisible()
    expect(await arrivals(page)).toEqual(['none', 'none'])
  })
})

type Motion = { part: string; keyframes: Keyframe[]; start: number; end: number }

// Writes down every scripted animation of the board and every switch of a gate or a rocker, with its time.
function logMotion(page: Page) {
  return page.addInitScript(() => {
    const motions: Motion[] = []
    const switches: { value: string; time: number }[] = []
    Object.assign(window, { __motions: motions, __switches: switches })
    const animate = Element.prototype.animate
    Element.prototype.animate = function (keyframes, options) {
      const { delay = 0, duration = 0 } = typeof options === 'object' ? options : { duration: options }
      const start = performance.now() + delay
      motions.push({ part: this.classList[0], keyframes: keyframes as Keyframe[], start, end: start + Number(duration) })
      return animate.call(this, keyframes, options)
    }
    new MutationObserver((records) => {
      for (const { target, attributeName, oldValue } of records) {
        const value = (target as Element).getAttribute(attributeName!)!
        if (oldValue !== null && oldValue !== value) switches.push({ value, time: performance.now() })
      }
    }).observe(document, { subtree: true, attributeOldValue: true, attributeFilter: ['data-open', 'data-polarity'] })
  })
}

const motionsOf = (page: Page, part: string) =>
  page.evaluate((part) => (window as unknown as { __motions: Motion[] }).__motions.filter((motion) => motion.part === part), part)

async function openLevel(page: Page, level: Level) {
  await seed(page, { results: completed(level.id - 1) })
  await page.goto('/')
  await page.getByRole('button', { name: en.continue, exact: true }).click()
  await expect(page.locator('.game .board')).toBeVisible()
}

test.describe('the board in motion', () => {
  test.use({ reducedMotion: 'no-preference' })

  test('stands still under the white flash of the win, and only the light behind the dock grows', async ({ page }) => {
    await logMotion(page)
    await page.goto('/')
    const goal = page.locator('.goal-mark')
    const lit = goal.evaluate((mark) => new Promise<number>((resolve) => {
      new MutationObserver(() => resolve(performance.now())).observe(mark, { attributeFilter: ['class'] })
    }))
    // Runs after the observer above is in place.
    await goal.evaluate(() => undefined)
    await page.locator('.game [data-magnet="W1A"]').click()
    await expect(result(page)).toBeVisible()
    expect(await motionsOf(page, 'board-glass')).toEqual([])
    expect((await motionsOf(page, 'board-flash')).map(({ keyframes }) => keyframes.map(({ opacity }) => opacity))).toEqual([[0, 0.55, 0]])
    expect(await motionsOf(page, 'magnet')).toEqual([])
    expect(await motionsOf(page, 'spark')).toEqual([])
    expect((await motionsOf(page, 'dock-glow')).map(({ keyframes }) => keyframes.map(({ transform }) => transform))).toEqual([['scale(1.5)', 'scale(1)']])
    await expect(goal).toHaveClass(/delivered/)
    // The goal lights up as the parcel enters the dock, not at the start of its ride.
    const [glow] = await motionsOf(page, 'dock-glow')
    expect(await lit).toBeGreaterThanOrEqual(glow.start - 5)
  })

  const switching = {
    'the gate': levels[60], 'the rocker': levels[20],
  }
  for (const [name, level] of Object.entries(switching)) {
    test(`${name} switches once the pieces stand`, async ({ page }) => {
      const switched = (next: State, previous: State) => level.gate
        ? isGateOpen(level, next) !== isGateOpen(level, previous)
        : level.magnets.some((magnet) => magnet.toggle !== undefined && isRepelling(next, magnet) !== isRepelling(previous, magnet))
      await logMotion(page)
      await openLevel(page, level)
      const route = shortestRouteTo(level, switched)
      for (const [index, { id }] of route.entries()) {
        await page.locator(`.game [data-magnet="${id}"]`).click()
        await expect(page.locator('.moves-count')).toHaveText(String(index + 1))
        await page.waitForTimeout(900)
      }
      const switches = await page.evaluate(() => (window as unknown as { __switches: { time: number }[] }).__switches)
      expect(switches).toHaveLength(1)
      const rides = [...await motionsOf(page, 'parcel'), ...await motionsOf(page, 'crate')]
      const lastRide = Math.max(...rides.map(({ start }) => start))
      const end = Math.max(...rides.filter(({ start }) => start > lastRide - 100).map(({ end }) => end))
      expect(switches[0].time).toBeGreaterThanOrEqual(end - 5)
    })
  }

  test('a new level arrives from slightly smaller, also after the result', async ({ page }) => {
    await logMotion(page)
    await page.goto('/')
    const arrivals = async () => (await motionsOf(page, 'board')).filter(({ keyframes }) => keyframes[0].transform === 'scale(.97)').length
    await expect.poll(arrivals).toBe(1)
    await page.locator('.game [data-magnet="W1A"]').click()
    await result(page).getByRole('button', { name: en.next, exact: true }).click()
    await expect.poll(arrivals).toBe(2)
    // A plain ride knocks the board once, by 2 px.
    await page.locator('.game [data-magnet="W1"]').click()
    await expect.poll(async () => (await motionsOf(page, 'board')).filter(({ keyframes }) => /2px/.test(String(keyframes[1].transform))).length).toBe(1)
  })
})

test('with reduced motion nothing on the board is animated', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await logMotion(page)
  await page.goto('/')
  await page.locator('.game [data-magnet="W1A"]').click()
  await result(page).getByRole('button', { name: en.next, exact: true }).click()
  await page.locator('.game [data-magnet="W1"]').click()
  await expect(page.locator('.moves-count')).toHaveText('1')
  for (const part of ['board', 'board-flash', 'dock-glow', 'parcel']) expect(await motionsOf(page, part)).toEqual([])
})

test.describe('on a system that reduces motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('the switch turned off brings the motion of the result and the shop back', async ({ page }) => {
    await seed(page, {})
    await page.goto('/')
    await page.locator('[data-action="settings"]').first().click()
    await page.getByRole('switch', { name: en.reduceMotion }).click()
    await winLevelOne(page)
    expect(await arrivals(page)).toEqual(['won-in', 'veil-in', 'won-pop', 'won-pop', 'won-pop'])
    await result(page).getByRole('button', { name: /look/ }).click()
    await expect(shop(page)).toBeVisible()
    expect(await arrivals(page)).toEqual(['shop-in', 'veil-in'])
  })
})
