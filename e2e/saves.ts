import type { Page } from '@playwright/test'
import { levels } from '../src/levels/index.ts'

const key = 'parcel-pull.save'

export function completed(count: number) {
  return Object.fromEntries(levels.slice(0, count).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
}

// Seeds the save once, so a reload keeps what the game wrote since.
export function seed(page: Page, saved: object) {
  return page.addInitScript(({ key, saved }) => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem(key, JSON.stringify(saved))
  }, { key, saved: { version: 5, sound: false, hints: 0, results: {}, streak: 0, coins: 0, ...saved } })
}

export function stored(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), key)
}
