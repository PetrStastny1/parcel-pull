// Lays the rim, the wells and the shadow over a 3x3 board from finish.py (glass-<skin>.png) and keeps them in one picture.
// node bake.mjs <dir> <skin> [skin ...]     then: python slice.py <dir> <out.webp> for the nine slices
import { readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import path from 'node:path'

const { chromium } = createRequire(path.resolve('package.json'))('playwright')
const [dir, ...skins] = process.argv.slice(2)
const look = {
  clear: {},
  rose: { neon: '#ff7ac8', band: '#ffe3f09e', face: ['#ffd3e8cc', '#f08fc4b3', '#ffc0e2d9'], well: ['#fff3f9cc', '#fff5fabf', '#fffafdcc'], wellShade: '#a83a72', outline: '#c0507f4d', shadow: '#7a2a5a80', rings: [['#fff5f9', 0.028], ['#ffffff80', 0.05]] },
  smoke: { neon: '#55c8ff', band: '#8d97c84d', face: ['#5b659ccc', '#2c3568cc', '#5aa0e0d9'], well: ['#1b1e4a4d', '#1b1e4a2e', '#2a2e5a2a'], wellShade: '#0d0f2e', outline: '#2a2e5a66', shadow: '#1a1d4599', rings: [['#ffffffd9', 0.024], ['#ffffff4d', 0.04]], glow: '#ffffff59' },
  gold: { from: 'clear', neon: '#ffc53d', outline: '#8a5600', line: '#e9ab2ecc', rings: [['#b87408', 0.01], ['#e8a823', 0.022], ['#ffd65c', 0.034], ['#fff3c4', 0.044], ['#ffd65c', 0.056], ['#dc991a', 0.07], ['#a66a05', 0.08]] },
}
const s = 200
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1208, height: 1208 } })
for (const skin of skins) {
  const v = { well: ['#e6f0ffb8', '#ecf4ffa8', '#f2f8ffb8'], wellShade: '#1f3fc0', outline: '#5468d94d', shadow: '#2f3da880', glow: '#ffffffb3', neon: '#36d6ff', band: '#d3efff8c', face: ['#b9e4ffcc', '#5fb4ffb3', '#8fe6ffd9'], line: '#5577dfcc', from: skin, rings: [['#fff', 0.028], ['#ffffff80', 0.05]], ...look[skin] }
  const png = (await readFile(`${dir}/glass-${v.from}.png`)).toString('base64')
  const well = `background:linear-gradient(155deg,${v.well[0]},${v.well[1]} 55%,${v.well[2]});box-shadow:inset 0 ${s * 0.035}px ${s * 0.07}px ${v.wellShade}73,inset ${s * 0.015}px 0 ${s * 0.04}px ${v.wellShade}29,inset 0 ${-s * 0.015}px ${s * 0.02}px #ffffff8c,0 ${s * 0.015}px 0 #ffffffd9,0 0 0 ${s * 0.009}px ${v.line}`
  const rings = v.rings.map(([color, width]) => `inset 0 0 0 ${s * width}px ${color}`).join()
  const round = (x, y, w, h, q) => `M${x + q} ${y}h${w - 2 * q}a${q} ${q} 0 0 1 ${q} ${q}v${h - 2 * q}a${q} ${q} 0 0 1 ${-q} ${q}h${2 * q - w}a${q} ${q} 0 0 1 ${-q} ${-q}v${2 * q - h}a${q} ${q} 0 0 1 ${q} ${-q}z`
  const top = round(160, 160, 888, 888, 100)
  const glass = `<svg width="1208" height="1208"><linearGradient id="face" x1="0" y1="985" x2="0" y2="1111" gradientUnits="userSpaceOnUse"><stop stop-color="${v.face[0]}" offset=".4"/><stop stop-color="${v.face[1]}" offset=".75"/><stop stop-color="${v.face[2]}" offset="1"/></linearGradient>
  <path fill-rule="evenodd" fill="url(#face)" d="${round(160, 160, 888, 951, 100)}${top}"/><path fill-rule="evenodd" fill="${v.band}" d="${top}${round(192, 192, 824, 824, 72)}"/></svg>`
  let cells = ''
  const foot = (i) => `<b style="left:${304 + i * s + s * 0.26}px"></b>`
  for (let i = 0; i < 9; i++) cells += `<i style="left:${304 + (i % 3) * s + s * 0.04}px;top:${304 + Math.floor(i / 3) * s + s * 0.04}px"></i>`
  await page.setContent(`<style>body{margin:0}img,svg{position:absolute;left:0;top:0}
  #rim{position:absolute;inset:${0.8 * s}px;border-radius:${s * 0.5}px;box-shadow:${rings},inset 0 ${-s * 0.05}px ${s * 0.12}px #5a6fe02e,inset 0 0 ${s * 0.24}px ${v.glow},0 0 0 ${s * 0.009}px ${v.outline},0 0 ${s * 0.1}px ${s * 0.01}px #dcf2ffb3}
  #shade{position:absolute;inset:${0.8 * s}px ${0.8 * s}px ${0.8 * s - 63}px;border-radius:${s * 0.5}px;box-shadow:0 ${s * 0.14}px ${s * 0.1}px ${-s * 0.06}px #14226ecc,${s * 0.03}px ${s * 0.22}px ${s * 0.26}px ${-s * 0.04}px ${v.shadow.slice(0, 7)}a6}
  #neon{position:absolute;inset:${0.8 * s}px ${0.8 * s}px ${0.8 * s - 63}px;border-radius:${s * 0.5}px;box-shadow:0 0 ${s * 0.02}px ${s * 0.006}px #e6fbff,0 0 ${s * 0.09}px ${s * 0.02}px ${v.neon}b3,0 0 ${s * 0.26}px ${s * 0.03}px ${v.neon}66}
  #inner{position:absolute;inset:${0.96 * s}px;border-radius:${s * 0.36}px;box-shadow:0 0 0 ${s * 0.012}px #ffffff8c,0 0 0 ${s * 0.13}px ${v.neon}1f,0 0 ${s * 0.07}px ${s * 0.02}px ${v.neon}4d,inset 0 ${s * 0.012}px ${s * 0.05}px ${v.wellShade}24}
  #front{position:absolute;inset:${0.8 * s}px ${0.8 * s}px ${0.8 * s - 63}px;border-radius:${s * 0.5}px;-webkit-mask:linear-gradient(#0000 calc(100% - 130px),#000 calc(100% - 60px));box-shadow:inset 0 -3px 0 #e9fcff,inset 0 ${-s * 0.04}px ${s * 0.08}px ${v.neon}cc,inset 0 ${-s * 0.1}px ${s * 0.16}px ${v.neon}73}
  b{position:absolute;top:${1208 - 0.8 * s + 63 - 8}px;width:${s * 0.48}px;height:${s * 0.1}px;border-radius:3px 3px ${s * 0.05}px ${s * 0.05}px;background:linear-gradient(90deg,#7f94b8,#e8f1fb 18%,#b4c4dc 50%,#e8f1fb 82%,#7f94b8);box-shadow:inset 0 -4px 5px #33508080,inset 0 3px 0 ${v.neon},0 7px 12px #1b2a7866}
  i{position:absolute;width:${s * 0.92}px;height:${s * 0.92}px;border-radius:${s * 0.19}px;${well}}</style><div id="shade"></div><div id="neon"></div>${[0, 1, 2].map(foot).join('')}<img src="data:image/png;base64,${png}">${glass}<div id="front"></div><div id="rim"></div><div id="inner"></div>${cells}`)
  await page.waitForFunction(() => document.images[0].complete)
  await writeFile(`${dir}/baked-${skin}.png`, await page.screenshot({ omitBackground: true }))
}
await browser.close()
