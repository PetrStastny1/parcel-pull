import { test as base } from '@playwright/test'

export { expect } from '@playwright/test'

const singleProcess = process.env.PARCEL_TEST_SINGLE_PROCESS
  ? base.extend({
    context: async ({
      playwright, baseURL, viewport, locale, colorScheme, reducedMotion, hasTouch,
      isMobile, deviceScaleFactor, userAgent, contextOptions,
    }, use) => {
      const browser = await playwright.chromium.launch({ args: ['--single-process'] })
      try {
        const context = await browser.newContext({
          ...contextOptions, baseURL, viewport, locale, colorScheme, reducedMotion,
          hasTouch, isMobile, deviceScaleFactor, userAgent,
        })
        await use(context)
      } finally {
        await browser.close()
      }
    },
  })
  : base

// The day's reward window opens over the title on every first visit of a day; only the tests about it turn it on.
export const test = singleProcess.extend<{ dailyReward: boolean }>({
  dailyReward: [false, { option: true }],
  context: async ({ context, dailyReward }, use) => {
    if (!dailyReward) await context.addInitScript(() => Object.assign(window, { __parcelNoDailyReward: true }))
    await use(context)
  },
})
