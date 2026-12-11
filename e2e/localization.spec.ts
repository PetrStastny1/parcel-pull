import cs from '../src/i18n/cs.json' with { type: 'json' }
import en from '../src/i18n/en.json' with { type: 'json' }
import { expect, test } from './fixtures.ts'
import { seed } from './saves.ts'

const samples = [
  { label: 'Czech locale', locale: 'cs-CZ', lang: 'cs', play: 'Hrát' },
  { label: 'English locale', locale: 'en-GB', lang: 'en', play: 'Play' },
  { label: 'unsupported locale', locale: 'fr-FR', lang: 'en', play: 'Play' },
] as const

for (const sample of samples) {
  test.describe(sample.label, () => {
    test.use({ locale: sample.locale })

    test(`selects the language for a ${sample.label}`, async ({ page }) => {
      await seed(page, {})
      await page.goto('/')
      await expect(page.locator('html')).toHaveAttribute('lang', sample.lang)
      await expect(page.getByRole('button', { name: sample.play })).toBeVisible()
    })
  })
}

test('skips unsupported preferences in order and applies a saved override', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'languages', { value: ['fr-FR', 'cs-CZ', 'en-US'] })
  })
  await seed(page, {})
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Hrát' })).toBeVisible()
  await page.getByRole('button', { name: 'Nastavení' }).click()
  await page.getByRole('button', { name: 'English', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.locator('.dialog-close').click()
  await page.getByRole('button', { name: 'Play' }).click()
  await page.locator('.game [data-magnet="W1A"]').click()
  await page.getByRole('button', { name: 'Next level' }).click()
  await page.locator('.game [data-magnet="W1"]').click()
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Čeština', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Nastavení' })).toBeVisible()
  await page.locator('.dialog-close').click()
  await page.getByRole('button', { name: 'Pokračovat', exact: true }).click()
  await expect(page.locator('.moves-count')).toHaveText('1')
  await page.getByRole('button', { name: 'Krok zpět' }).click()
  await expect(page.locator('.moves-count')).toHaveText('0')
  await page.getByRole('button', { name: 'Pauza' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Nastavení' }).click()
  await page.getByRole('button', { name: 'English', exact: true }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Continue' })).toBeVisible()
})

test('uses settings in memory when storage is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Storage is blocked', 'SecurityError') } })
  })
  await page.goto('/')
  await expect(page.getByText(en.progressUnavailable)).toBeVisible()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Čeština', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'cs')
  await page.locator('.dialog-close').click()
  await expect(page.getByText(cs.progressUnavailable)).toBeVisible()
  await page.getByRole('button', { name: 'Hrát' }).click()
  await page.locator('.game [data-magnet="W1A"]').click()
  await expect(page.locator('.moves-count')).toHaveText('1')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible()
})

test('a setting changed in another tab preserves completed levels', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const settingsTab = await context.newPage()
  await seed(settingsTab, {})
  await settingsTab.goto('/')
  await page.bringToFront()
  await page.goto('/')
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  const dock = page.locator('.game [data-magnet="W1A"]')
  await dock.click()
  await expect(page.getByRole('heading', { name: 'Level 1 done' })).toBeVisible()
  await settingsTab.bringToFront()
  await settingsTab.getByRole('button', { name: 'Settings' }).click()
  await settingsTab.getByRole('button', { name: 'Čeština', exact: true }).click()
  await settingsTab.reload()
  await settingsTab.getByRole('button', { name: 'Úrovně' }).click()
  await expect(settingsTab.getByRole('button', { name: 'Úroveň 1, počet hvězd: 3' })).toBeEnabled()
  await expect(settingsTab.getByRole('button', { name: 'Úroveň 2, počet hvězd: 0' })).toBeEnabled()
})

test('warns at startup when storage is readable but writes exceed its quota', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage is full', 'QuotaExceededError') }
  })
  await page.goto('/')
  await expect(page.getByText(en.progressUnavailable)).toBeVisible()
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  const dock = page.locator('.game [data-magnet="W1A"]')
  await dock.click()
  await expect(page.getByRole('heading', { name: 'Level 1 done' })).toBeVisible()
  await page.getByRole('button', { name: 'Next level' }).click()
  await expect(page.locator('.level-label')).toHaveText('Level 2')
  expect(await page.evaluate(() => localStorage.getItem('parcel-pull.save'))).toBeNull()
})
