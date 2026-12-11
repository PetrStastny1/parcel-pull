import assert from 'node:assert/strict'
import { test } from 'node:test'
import { boardFit, sceneRect } from './scene.ts'

const viewports = [[1920, 1080], [1366, 768], [390, 844], [844, 390], [320, 480], [568, 320], [640, 360], [1024, 768], [800, 800]]
const frames = {
  landscape: { x: [0.25, 0.75], y: [0.14, 0.86] },
  portrait: { x: [0.12, 0.88], y: [0.22, 0.70] },
}
const wide = [[1920, 1080], [2560, 1440], [1366, 768], [2560, 1080], [3440, 1440], [390, 844], [360, 800], [1180, 820]]

test('covers the window with the artwork but never cuts its frame', () => {
  for (const [width, height] of [...viewports, ...wide]) {
    const scene = sceneRect(width, height)
    const where = `${width}×${height}`
    const frame = frames[scene.kind]
    assert.ok(scene.x + scene.width * frame.x[0] >= -0.5 && scene.x + scene.width * frame.x[1] <= width + 0.5, where)
    assert.ok(scene.y + scene.height * frame.y[0] >= -0.5 && scene.y + scene.height * frame.y[1] <= height + 0.5, where)
    assert.ok(Math.abs(scene.x + scene.width / 2 - width / 2) < 0.5 && Math.abs(scene.y + scene.height / 2 - height / 2) < 0.5, where)
    // Whatever the artwork leaves uncovered is a blurred side or band, never both at once.
    assert.ok(scene.width >= width - 0.5 || scene.height >= height - 0.5, where)
  }
})

test('crops a 16:9 window at the top and bottom only and leaves blurred sides to wider windows', () => {
  for (const [width, height] of [[1920, 1080], [2560, 1440], [1366, 768]]) {
    const scene = sceneRect(width, height)
    assert.ok(Math.abs(scene.width - width) <= 1)
    assert.ok(Math.abs(-scene.y / scene.height - 0.078) < 0.003, `${width}×${height}`)
  }
  const ultrawide = sceneRect(2560, 1080)
  assert.ok(Math.abs(ultrawide.width - 1080 * 1.78) < 1)
  assert.ok(ultrawide.x > 0)
  const between = sceneRect(1680, 1050)
  assert.equal(between.width, 1680)
  assert.ok(between.y < 0)
})

test('keeps portrait artwork at full height on squarish windows, with blurred sides', () => {
  const scene = sceneRect(800, 800)
  assert.ok(Math.abs(scene.y) < 0.01)
  assert.ok(Math.abs(scene.height - 800) < 0.01)
  assert.ok(scene.x > 0)
})

test('crops tall phone artwork at the sides and keeps the whole frame', () => {
  const scene = sceneRect(390, 844)
  assert.equal(scene.kind, 'portrait')
  assert.ok(scene.x < 0)
  assert.ok(Math.abs(scene.x + scene.width * 0.12) < 0.5)
})

test('picks the artwork by the window shape', () => {
  assert.equal(sceneRect(1920, 1080).kind, 'landscape')
  assert.equal(sceneRect(844, 390).kind, 'landscape')
  assert.equal(sceneRect(390, 844).kind, 'portrait')
  assert.equal(sceneRect(800, 800).kind, 'portrait')
})

// Board sizes of the campaign as columns × rows on a landscape screen; a portrait screen mirrors them.
const boardSizes = [[3, 2], [4, 3], [4, 4], [5, 3], [5, 4]]
const windows = [[390, 844], [360, 740], [844, 390], [821, 462], [568, 320], [1366, 768], [1440, 900], [1920, 1080]]

test('fits every board on every required window, whole, in the free space and clear of the panel', () => {
  for (const [width, height] of windows) {
    for (const [columns, rows] of boardSizes) {
      for (const guided of [false, true]) {
        const portrait = height > width * 1.05
        const fit = boardFit(width, height, portrait ? rows : columns, portrait ? columns : rows, guided)
        const where = `${columns}×${rows} on ${width}×${height}${guided ? ' with a lesson' : ''}`
        assert.equal(fit.layout, portrait ? 'portrait' : height < 560 ? 'low' : 'land', where)
        assert.ok(Number.isInteger(fit.cell) && fit.cell <= 190, where)
        // The frame (0.72) and the holders (0.1 more) stay on the screen.
        const reach = 0.82 * fit.cell
        assert.ok(fit.x - reach >= -0.5 && fit.x + fit.width + reach <= width + 0.5, where)
        assert.ok(fit.y - reach >= -0.5 && fit.y + fit.height + reach <= height + 0.5, where)
        if (portrait) {
          assert.ok(fit.y - 0.72 * fit.cell >= 188 + (guided ? 64 : 0) - 0.5, where)
          assert.ok(fit.y + fit.height + 0.72 * fit.cell <= height - 104 + 0.5, where)
        } else {
          assert.ok(fit.x - reach >= fit.margin + fit.panel - 0.5, where)
        }
      }
    }
  }
})

test('keeps every cell a 44 px touch target on a 360 × 740 phone', () => {
  for (const [columns, rows] of boardSizes) {
    const fit = boardFit(360, 740, rows, columns, true)
    assert.ok(fit.cell >= 44, `${columns}×${rows}: ${fit.cell}`)
  }
})

test('grows the cell as far as the free space allows, up to 190 px', () => {
  assert.equal(boardFit(2560, 1440, 3, 2, false).cell, 190)
  const small = boardFit(390, 844, 5, 4, false).cell
  const large = boardFit(390, 844, 4, 3, false).cell
  assert.ok(large > small)
})
