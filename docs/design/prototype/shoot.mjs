// Pictures for ../approved. Needs no server: node shoot.mjs <folder with playwright> [name ...]
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
const [from, ...only] = process.argv.slice(2)
const { chromium } = createRequire(path.join(from, 'package.json'))('playwright')
const root = path.join(import.meta.dirname, '..'), out = path.join(root, 'approved')
mkdirSync(out, { recursive: true })
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp' }
const P = 'phone', D = 'desktop', L = 'low'
const size = { phone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 }, low: { width: 821, height: 462 } }
const shots = [
  ['home', 'home', P, D], ['game', 'game&level=98', P, D, L], ['game-path', 'pull&level=33', P], ['lesson', 'game&level=3', P], ['deadend', 'deadend&level=8', P],
  ['result', 'result', P, D], ['chest', 'chest&level=40', P], ['levels', 'levels', P, D], ['shop', 'shop', P, D],
  ['daily', 'daily', P], ['pause', 'pause', P], ['settings', 'settings', P],
]
const browser = await chromium.launch()
for (const [name, state, ...kinds] of shots) for (const kind of kinds) {
  if (only.length && !only.includes(name)) continue
  const page = await browser.newPage({ viewport: size[kind], deviceScaleFactor: kind === D ? 1 : 2 })
  await page.route('**/*', (route) => {
    const file = path.join(root, new URL(route.request().url()).pathname)
    return existsSync(file) ? route.fulfill({ body: readFileSync(file), contentType: types[file.split('.').pop()] }) : route.fulfill({ status: 404, body: '' })
  })
  await page.goto(`http://design.local/prototype/index.html?state=${state}`)
  await page.waitForFunction(() => document.body.dataset.screen && [...document.images].every((i) => i.complete))
  await page.waitForTimeout(name === 'home' ? 900 : 1900)
  const png = (await page.screenshot()).toString('base64')
  const webp = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode()
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0)
    return c.toDataURL('image/webp', 0.86).split(',')[1]
  }, png)
  writeFileSync(path.join(out, `${name}-${kind}.webp`), Buffer.from(webp, 'base64'))
  await page.close()
}
await browser.close()
