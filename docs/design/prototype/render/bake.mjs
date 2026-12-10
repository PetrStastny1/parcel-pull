// Lays the rim, the wells and the shadow over a 3x3 board from finish.py (glass-<skin>.png) and keeps them in one picture.
// node bake.mjs <dir> <skin> [skin ...]     then: python slice.py <dir> <out.webp> for the nine slices
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'

const { chromium } = createRequire(path.resolve('package.json'))('playwright')
const [dir, ...skins] = process.argv.slice(2)
const look = {
  clear: {},
  rose: { well: ['#b0386a38', '#b0386a1c', '#d05a8a1c'], wellShade: '#8a1f4f', outline: '#c0507f4d', shadow: '#7a2a5a80', edge: '#fff5f9' },
  smoke: { well: ['#1b1e4a4d', '#1b1e4a2e', '#2a2e5a2a'], wellShade: '#0d0f2e', outline: '#2a2e5a66', shadow: '#1a1d4599', edge: '#ffffffd9', glow: '#ffffff59' },
  gold: { edge: '#f2b53a', edge2: '#ffe6a366', outline: '#8a5a00a6' },
}
const s = 200
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1208, height: 1208 } })
for (const skin of skins) {
  const v = { well: ['#4a63d63d', '#4a63d61f', '#6f8ff01f'], wellShade: '#2438a3', outline: '#5468d94d', shadow: '#2f3da880', edge: '#fff', edge2: '#ffffff4d', glow: '#ffffffb3', ...look[skin] }
  const png = (await readFile(`${dir}/glass-${skin}.png`)).toString('base64')
  const well = `background:linear-gradient(155deg,${v.well[0]},${v.well[1]} 55%,${v.well[2]});box-shadow:inset 0 ${s * 0.035}px ${s * 0.07}px ${v.wellShade}52,inset ${s * 0.015}px 0 ${s * 0.04}px ${v.wellShade}29,inset 0 ${-s * 0.015}px ${s * 0.02}px #ffffff8c,0 ${s * 0.015}px 0 #ffffffd9,0 0 0 ${s * 0.009}px #ffffff66`
  let cells = ''
  for (let i = 0; i < 9; i++) cells += `<i style="left:${304 + (i % 3) * s + s * 0.04}px;top:${304 + Math.floor(i / 3) * s + s * 0.04}px"></i>`
  await page.setContent(`<style>body{margin:0}img{position:absolute;left:0;top:0}
  #rim{position:absolute;inset:${0.8 * s}px;border-radius:${s * 0.5}px;box-shadow:inset 0 0 0 ${s * 0.018}px ${v.edge},inset 0 0 0 ${s * 0.036}px ${v.edge2},inset 0 ${-s * 0.05}px ${s * 0.12}px #5a6fe02e,inset 0 0 ${s * 0.24}px ${v.glow},0 0 0 ${s * 0.009}px ${v.outline},${s * 0.06}px ${s * 0.28}px ${s * 0.46}px ${-s * 0.1}px ${v.shadow}}
  i{position:absolute;width:${s * 0.92}px;height:${s * 0.92}px;border-radius:${s * 0.19}px;${well}}</style><img src="data:image/png;base64,${png}"><div id="rim"></div>${cells}`)
  await page.waitForFunction(() => document.images[0].complete)
  await writeFile(`${dir}/baked-${skin}.png`, await page.screenshot({ omitBackground: true }))
}
await browser.close()
