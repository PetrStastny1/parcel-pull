import { devices, type Page } from '@playwright/test'
import { expect, test } from './fixtures.ts'
import en from '../src/i18n/en.json' with { type: 'json' }

// Safari's engine on an iPhone profile: the closest check of the audio path that runs without a device.
test.use({ ...devices['iPhone 13'], browserName: 'webkit', locale: 'en-US' })

declare global {
  interface Window {
    __audioProbe: { played: string[] }
  }
}

async function probe(page: Page, withoutOgg: boolean) {
  await page.addInitScript((withoutOgg) => {
    const record = { played: [] as string[] }
    window.__audioProbe = record
    if (withoutOgg) {
      const canPlayType = HTMLMediaElement.prototype.canPlayType
      HTMLMediaElement.prototype.canPlayType = function (type) {
        return type.includes('ogg') ? '' : canPlayType.call(this, type)
      }
    }
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      const started = play.call(this)
      const name = this.src.split('/').pop() ?? ''
      void started.then(() => record.played.push(name), (error: unknown) => record.played.push(`${String(error)} ${name}`))
      return started
    }
  }, withoutOgg)
  const problems: string[] = []
  page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()) })
  page.on('pageerror', (error) => problems.push(String(error)))
  const requested: string[] = []
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (path.includes('/audio/')) requested.push(path.split('/').pop() ?? '')
  })
  return { problems, requested }
}

for (const withoutOgg of [false, true]) {
  test(`plays the gameplay loop and synthesised effects after a tap${withoutOgg ? ' with M4A when Ogg Opus is missing' : ''}`, async ({ page }) => {
    const { problems, requested } = await probe(page, withoutOgg)
    await page.goto('/')
    await expect(page.getByRole('button', { name: en.play, exact: true })).toBeVisible()
    await page.waitForLoadState('networkidle')
    expect(requested).toEqual([])
    const extension = withoutOgg
      ? 'm4a'
      : await page.evaluate(() => new Audio().canPlayType('audio/ogg; codecs="opus"') ? 'ogg' : 'm4a')
    await page.getByRole('button', { name: en.play, exact: true }).tap()
    await expect.poll(() => page.evaluate(() => window.__audioProbe.played)).toContain(`gameplay-loop.${extension}`)
    expect(requested.every((name) => name.endsWith(`.${extension}`))).toBe(true)
    expect(requested.every((name) => name.includes('-loop'))).toBe(true)
    expect(requested.filter((name) => name.startsWith('menu-loop'))).toEqual([])
    expect(problems).toEqual([])
  })
}
