import type { Page } from '@playwright/test'
import type { AdOutcome } from '../src/platform/contract.ts'

declare global {
  interface Window {
    __portal: { requests: string[]; finishAd: (outcome: AdOutcome) => void }
  }
}

// A portal with rewarded videos that wait until the test ends them.
export async function installPortal(page: Page) {
  await page.addInitScript(() => {
    let resolveAd: (outcome: AdOutcome) => void = () => undefined
    const requests: string[] = []
    window.__portal = { requests, finishAd: (outcome) => resolveAd(outcome) }
    window.__parcelTestPlatform = {
      supportsAd: (kind) => kind === 'rewarded',
      requestAd: (kind) => {
        requests.push(kind)
        return new Promise((resolve) => { resolveAd = resolve })
      },
      loadingStart() {},
      loadingStop() {},
      gameplayStart() {},
      gameplayStop() {},
      record() {},
    }
  })
}

export function finishAd(page: Page, outcome: AdOutcome) {
  return page.evaluate((outcome) => window.__portal.finishAd(outcome), outcome)
}

export function adRequests(page: Page) {
  return page.evaluate(() => window.__portal.requests)
}
