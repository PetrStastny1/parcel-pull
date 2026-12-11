// The six pictures, opened straight from disk: node shoot.mjs <folder with playwright> [screen] [kind]
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
const [from, only, onlyKind] = process.argv.slice(2)
const { chromium } = createRequire(path.join(from, 'package.json'))('playwright')
const size = { phone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } }
const browser = await chromium.launch()
for (const s of ['game', 'result', 'shop']) for (const kind of ['desktop', 'phone']) {
  if ((only && only !== s) || (onlyKind && onlyKind !== kind)) continue
  const page = await browser.newPage({ viewport: size[kind], deviceScaleFactor: kind === 'phone' ? 2 : 1 })
  page.on('requestfailed', (r) => console.log('missing', r.url()))
  page.on('pageerror', (e) => console.log(e.message))
  await page.goto(`${pathToFileURL(import.meta.dirname)}/index.html?s=${s}`)
  await page.waitForFunction(() => document.body.dataset.ready)
  await page.waitForLoadState('networkidle')
  const bad = await page.evaluate(() => [...document.querySelectorAll('button')].map((b) => [b.ariaLabel || b.innerText, b.getBoundingClientRect()]).filter(([, r]) => r.width < 44 || r.height < 44 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight).map(([n, r]) => `${n} ${r.width}x${r.height}`))
  if (bad.length) console.log(s, kind, bad)
  const shot = await page.screenshot(), png = shot.toString('base64')
  writeFileSync(path.join(import.meta.dirname, `${s}-${kind}.png`), shot)
  const webp = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode()
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0)
    return c.toDataURL('image/webp', 0.95).split(',')[1]
  }, png)
  writeFileSync(path.join(import.meta.dirname, `${s}-${kind}.webp`), Buffer.from(webp, 'base64'))
  await page.close()
}
await browser.close()
