import type { Page } from '@playwright/test'
import en from '../src/i18n/en.json' with { type: 'json' }
import { expect, test } from './fixtures.ts'
import { seed } from './saves.ts'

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
