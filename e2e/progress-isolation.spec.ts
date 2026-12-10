import type { Page } from '@playwright/test'
import { levels } from '../src/levels/index.ts'
import { shortestRoute } from '../tools/solver/solve.ts'
import { expect, test } from './fixtures.ts'

test.use({ locale: 'en-US', reducedMotion: 'reduce' })

const campaignKey = 'parcel-pull.campaign'
const profileKey = 'parcel-pull.profile'
const legacyKey = 'parcel-pull.progress'

function routeOf(levelId: number) {
  const route = shortestRoute(levels[levelId - 1])
  if (!route || route.moves.length < 2) throw new Error(`Expected a route of at least two moves for level ${levelId}`)
  return route.moves.map(({ magnet }) => magnet.id)
}

function pull(page: Page, magnets: string[]) {
  return magnets.reduce((previous, id) => previous.then(() => page.locator(`button[data-magnet="${id}"]`).click()), Promise.resolve())
}

function stored(page: Page, key: string) {
  return page.evaluate((key) => localStorage.getItem(key), key)
}

test('an older tab writing the legacy key never touches levels 41+ or the current run', async ({ page }) => {
  const legacyResults = Object.fromEntries(levels.slice(0, 40).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
  const seeded = JSON.stringify({ version: 2, sound: true, hints: 0, results: legacyResults })
  await page.addInitScript(({ campaign, legacy, saved }) => {
    if (localStorage.getItem(campaign) === null && localStorage.getItem(legacy) === null) localStorage.setItem(legacy, saved)
  }, { campaign: campaignKey, legacy: legacyKey, saved: seeded })

  await page.goto('/')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.locator('.level-label')).toHaveText('Level 41')
  await pull(page, routeOf(41))
  await expect(page.getByRole('heading', { name: 'Level 41 complete' })).toBeVisible()
  await page.getByRole('button', { name: 'Next level' }).click()
  await expect(page.locator('.level-label')).toHaveText('Level 42')
  const route = routeOf(42)
  await pull(page, route.slice(0, 1))
  await expect(page.locator('.moves')).toHaveText('Moves: 1')

  const converted = JSON.parse((await stored(page, profileKey)) ?? 'null')
  expect(await stored(page, campaignKey)).toBeNull()
  expect(converted.version).toBe(5)
  expect(Object.keys(converted.results)).toHaveLength(41)
  expect(converted.run.level).toBe(42)
  expect(await stored(page, legacyKey)).toBe(seeded)

  // What the 40-level build writes: only levels 1-40 and its own run.
  const oldCard = JSON.stringify({
    version: 2, sound: true, hints: 0, results: legacyResults,
    run: { level: 1, positions: levels[0].initial, history: [], won: false },
  })
  await page.evaluate(({ key, saved }) => localStorage.setItem(key, saved), { key: legacyKey, saved: oldCard })

  await page.reload()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.locator('.level-label')).toHaveText('Level 42')
  await expect(page.locator('.moves')).toHaveText('Moves: 1')
  await pull(page, route.slice(1, 2))
  await expect(page.locator('.moves')).toHaveText('Moves: 2')

  const latest = JSON.parse((await stored(page, profileKey)) ?? 'null')
  expect(Object.keys(latest.results)).toHaveLength(41)
  expect(latest.results[41]).toEqual(converted.results[41])
  expect(latest.run.level).toBe(42)
  expect(latest.run.history).toHaveLength(2)
  expect(await stored(page, legacyKey)).toBe(oldCard)
})

test('a tab of the previous 100-level build writing version 3 never touches the imported profile', async ({ page }) => {
  const results = Object.fromEntries(levels.slice(0, 12).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
  const seeded = JSON.stringify({ version: 3, sound: true, hints: 1, results })
  await page.addInitScript(({ key, saved }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, saved)
  }, { key: campaignKey, saved: seeded })

  await page.goto('/')
  await expect(page.locator('.title-coins dd')).toHaveText('100')
  const imported = JSON.parse((await stored(page, profileKey)) ?? 'null')
  expect(imported).toMatchObject({ version: 5, coins: 100, streak: 0, hints: 1 })
  expect(Object.keys(imported.results)).toHaveLength(12)
  expect(await stored(page, campaignKey)).toBe(seeded)

  // What the previous build writes after reading an empty or different campaign: only its own state.
  await page.evaluate(({ key }) => localStorage.setItem(key, JSON.stringify({ version: 3, sound: true, hints: 0, results: {} })),
    { key: campaignKey })
  await page.reload()
  await expect(page.locator('.title-coins dd')).toHaveText('100')
  expect(JSON.parse((await stored(page, profileKey)) ?? 'null')).toEqual(imported)
})
