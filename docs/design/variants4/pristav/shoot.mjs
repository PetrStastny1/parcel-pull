// The six pictures, opened straight from disk: node shoot.mjs <file:// address of this folder> <folder with playwright>
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import path from 'node:path'
const [base, from] = process.argv.slice(2)
const { chromium } = createRequire(path.join(from, 'package.json'))('playwright')
const size = { phone: { width: 390, height: 844 }, desktop: { width: 1440, height: 900 } }
const browser = await chromium.launch()
for (const s of (process.argv[4] || 'game,result,shop').split(',')) for (const kind of (process.argv[5] || 'phone,desktop').split(',')) {
  const page = await browser.newPage({ viewport: size[kind], deviceScaleFactor: kind === 'phone' ? 2 : 1 })
  page.on('requestfailed', (r) => console.log('missing', r.url()))
  page.on('response', (r) => r.status() > 399 && console.log(r.status(), r.url()))
  await page.goto(`${base}/index.html?s=${s}`)
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => console.log(i.src)))))
  const bad = await page.evaluate(() => [...document.querySelectorAll('button')].map((b) => [b.ariaLabel || b.innerText, b.getBoundingClientRect()]).filter(([, r]) => r.width < 44 || r.height < 44 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight).map(([n, r]) => `${n} ${r.width}x${r.height}`))
  if (bad.length) console.log(s, kind, bad)
  const png = (await page.screenshot()).toString('base64')
  const webp = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode()
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').drawImage(img, 0, 0)
    return c.toDataURL('image/webp', 0.94).split(',')[1]
  }, png)
  writeFileSync(path.join(import.meta.dirname, `${s}-${kind}.webp`), Buffer.from(webp, 'base64'))
  writeFileSync(path.join(import.meta.dirname, `${s}-${kind}.png`), Buffer.from(png, 'base64'))
  await page.close()
}
await browser.close()
