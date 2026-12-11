import assert from 'node:assert/strict'
import { test } from 'node:test'
import { boardFit } from './scene.ts'

// Board sizes of the campaign as columns × rows on a landscape screen; a portrait screen mirrors them.
const boardSizes = [[3, 2], [4, 3], [4, 4], [5, 3], [5, 4]]
const windows = [[390, 844], [360, 740], [844, 390], [821, 462], [568, 320], [1366, 768], [1440, 900], [1920, 1080], [320, 480], [320, 568], [375, 553]]

test('fits every board on every required window, whole, in the free space and clear of the panel', () => {
  for (const [width, height] of windows) {
    for (const [columns, rows] of boardSizes) {
      for (const guided of [false, true]) {
        const portrait = height > width * 1.05
        const fit = boardFit(width, height, portrait ? rows : columns, portrait ? columns : rows, guided)
        const where = `${columns}×${rows} on ${width}×${height}${guided ? ' with a lesson' : ''}`
        assert.equal(fit.layout, portrait ? 'portrait' : height < 560 ? 'low' : 'land', where)
        assert.ok(Number.isInteger(fit.cell) && fit.cell <= 190, where)
        // The frame (0.72) and the holders (0.1 more) stay on the screen at the sides; the board adds 0.84 above its first
        // row and 1.14 below its last (frame, front edge, feet).
        const reach = 0.82 * fit.cell
        assert.ok(fit.x - reach >= -0.5 && fit.x + fit.width + reach <= width + 0.5, where)
        assert.ok(fit.y - 0.84 * fit.cell >= -0.5 && fit.y + fit.height + 1.14 * fit.cell <= height + 0.5, where)
        if (portrait) {
          assert.ok(fit.y + fit.height + 1.14 * fit.cell <= height - (fit.short ? 68 : width < 600 ? 102 : 124) + 0.5, where)
        } else {
          // The HUD stands in the wings, which stay at least 108 px (low window) or 196 px wide.
          assert.ok(fit.wing >= (fit.layout === 'low' ? 108 : 196) - 1, where)
        }
      }
    }
  }
})

// The teaching boards are the small ones, so only they carry a lesson line.
const lessonSizes = [[3, 2], [4, 3]]

test('keeps every cell a 44 px touch target on the phones, short ones included', () => {
  for (const [width, height] of [[360, 740], [320, 480], [320, 568], [375, 553], [390, 844]]) {
    for (const [columns, rows] of boardSizes) {
      const fit = boardFit(width, height, rows, columns, false)
      assert.ok(fit.cell >= 44, `${columns}×${rows} on ${width}×${height}: ${fit.cell}`)
      assert.equal(fit.short, height < 640)
    }
    for (const [columns, rows] of lessonSizes) {
      const fit = boardFit(width, height, rows, columns, true)
      assert.ok(fit.cell >= 44, `${columns}×${rows} with a lesson on ${width}×${height}: ${fit.cell}`)
    }
  }
})

test('grows the cell as far as the free space allows, up to 190 px', () => {
  assert.equal(boardFit(2560, 1440, 3, 2, false).cell, 190)
  const small = boardFit(390, 844, 5, 4, false).cell
  const large = boardFit(390, 844, 4, 3, false).cell
  assert.ok(large > small)
})
