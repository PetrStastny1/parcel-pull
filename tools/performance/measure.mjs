import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium } from '@playwright/test'
import { levels } from '../../src/levels/index.ts'
import { shortestRoute } from '../solver/solve.ts'

const baseURL = process.env.PARCEL_PREVIEW_URL ?? 'http://127.0.0.1:4240/parcel-pull/'
const measuredId = Number(process.argv[2] ?? 12)
const measured = levels[measuredId - 1]
if (!measured) throw new Error(`Unknown level ${process.argv[2]}`)
const browser = await chromium.launch({
  args: process.env.PARCEL_TEST_SINGLE_PROCESS ? ['--single-process'] : [],
})

try {
  const page = await browser.newPage({ locale: 'en-US', viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 100, downloadThroughput: 625000, uploadThroughput: 625000,
  })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const ownResponses = new Set()
  const externalResponses = new Set()
  const firstOrigin = new URL(baseURL).origin
  page.on('response', (response) => {
    const address = new URL(response.url())
    if (address.origin === firstOrigin) ownResponses.add(address.pathname)
    else externalResponses.add(address.href)
  })
  await page.goto(baseURL, { waitUntil: 'commit' })
  // A new player may land on level 1 at once; otherwise the title offers Play.
  const play = page.getByRole('button', { name: 'Play', exact: true })
  const firstMagnet = page.locator('.game button[data-magnet="W1A"]')
  await Promise.race([play.waitFor(), firstMagnet.waitFor()])
  if (await play.isVisible()) {
    if (!(await play.isEnabled())) throw new Error('Play is not enabled')
    await play.click()
  }
  // Level 1 is controllable once its table has loaded: the board is shown and no dialog covers it.
  await firstMagnet.waitFor()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  const playableMs = await page.evaluate(() => Math.round(performance.now()))
  // What came by now is the first download; the pictures and sounds fetched afterwards are not part of it.
  const requested = [...ownResponses]
  const files = new Set(readdirSync('dist', { recursive: true }).map((name) => String(name)))
  const tables = [...files].filter((name) => /^assets\/\d+-[\w-]+\.js$/.test(name))
  if (tables.length !== levels.length) throw new Error(`Expected ${levels.length} table chunks, found ${tables.length}`)
  const tableGzipBytes = Math.max(...tables.map((name) => gzipSync(readFileSync(resolve('dist', name))).byteLength))
  let gzipBytes = 0
  for (const resource of requested) {
    const prefix = new URL(baseURL).pathname
    const asset = decodeURIComponent(resource.slice(prefix.length)) || 'index.html'
    if (!resource.startsWith(prefix) || !files.has(asset)) throw new Error(`Unexpected initial asset ${resource}`)
    gzipBytes += gzipSync(readFileSync(resolve('dist', asset))).byteLength
  }

  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1,
  })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  const results = Object.fromEntries(levels.slice(0, measured.id - 1).map(({ id, minimum }) => [id, { moves: minimum, stars: 3 }]))
  await page.evaluate((results) => {
    localStorage.setItem('parcel-pull.save', JSON.stringify({ version: 5, sound: true, hints: 0, results, streak: 0, coins: 0 }))
  }, results)
  await page.reload()
  // The production build offers the day's reward on the first visit of a day; it covers the title until it is claimed.
  const claim = page.getByRole('button', { name: 'Claim', exact: true })
  const levelsButton = page.getByRole('button', { name: 'Levels', exact: true })
  await Promise.race([claim.waitFor(), levelsButton.waitFor()])
  if (await claim.isVisible()) {
    await claim.click()
    await page.getByRole('dialog').waitFor({ state: 'hidden' })
  }
  await levelsButton.click()
  await page.locator(`[data-level="${measured.id}"]`).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  await page.getByText(`Level ${measured.id}`, { exact: true }).waitFor()
  const route = shortestRoute(measured)
  if (!route) throw new Error(`Level ${measured.id} has no solution to measure`)
  // A board shorter than ten moves is measured over its whole solution.
  const measuredMoves = Math.min(10, route.minimum)
  const magnets = route.moves.slice(0, measuredMoves).map(({ magnet }) => magnet.id)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const animation = await page.evaluate(async (magnets) => {
    const intervals = []
    const longTasks = []
    const observer = new PerformanceObserver((list) => longTasks.push(...list.getEntries().map(({ duration }) => duration)))
    observer.observe({ entryTypes: ['longtask'] })
    // A move may shift only the crate, so its animation completes a move just like a parcel's.
    const pieces = [...document.querySelectorAll('.parcel, .crate')]
    for (const magnet of magnets) {
      await new Promise((finish, reject) => requestAnimationFrame((start) => {
        document.querySelector(`button[data-magnet="${magnet}"]`).click()
        let previous
        function frame(now) {
          // A ride lasts 140 ms plus 70 ms a cell, so a move is moving while any piece animation runs.
          const moving = pieces.some((piece) => piece.getAnimations().some((animation) => animation.playState === 'running'))
          if (previous !== undefined) intervals.push(now - previous)
          if (moving) {
            previous = now
          } else if (previous !== undefined) {
            finish()
            return
          }
          if (now - start >= 2000) reject(new Error(`No complete movement animation for ${magnet}`))
          else requestAnimationFrame(frame)
        }
        requestAnimationFrame(frame)
      }))
      await new Promise((resolve) => setTimeout(resolve, 25))
    }
    const moves = document.querySelector('.moves-count').textContent
    observer.disconnect()
    return {
      moves,
      frames: intervals.length,
      within17: intervals.filter((interval) => interval <= 17).length,
      maximumIntervalMs: Math.max(...intervals),
      longTasks,
    }
  }, magnets)
  const result = {
    playableMs, gzipBytes, tableGzipBytes, requested, externalResponses: [...externalResponses], level: measured.id, animation,
  }
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
  if (playableMs > 2000 || gzipBytes > 500_000 || tableGzipBytes > 100_000 || externalResponses.size ||
      animation.moves !== String(measuredMoves) || animation.within17 / animation.frames < 0.95 ||
      animation.longTasks.some((duration) => duration > 50)) process.exitCode = 1
} finally {
  await browser.close()
}
