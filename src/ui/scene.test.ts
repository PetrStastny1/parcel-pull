import assert from 'node:assert/strict'
import { test } from 'node:test'
import { gameLayout, panelRect, sceneRect } from './scene.ts'
import type { Rect } from './scene.ts'

const viewports = [[1920, 1080], [1366, 768], [390, 844], [844, 390], [320, 480], [568, 320], [640, 360], [1024, 768], [800, 800]]
const bar = { width: 190, height: 52 }
const overlaps = (first: Rect, second: Rect) => first.x < second.x + second.width && second.x < first.x + first.width &&
  first.y < second.y + second.height && second.y < first.y + first.height
const inside = (rect: Rect, width: number, height: number) =>
  rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= width && rect.y + rect.height <= height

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

test('fits the largest board with touch-sized cells and keeps it clear of the controls', () => {
  for (const [width, height] of viewports) {
    const layout = gameLayout(width, height, 7, 6, 44, width / height >= 1.2 ? 230 : 104, bar)
    const where = `${width}×${height}`
    assert.ok(layout.cell >= 44, where)
    for (const rect of [layout.board, layout.header, layout.controls, layout.toolbar]) assert.ok(inside(rect, width, height), where)
    assert.ok(!overlaps(layout.board, layout.controls), where)
    assert.ok(!overlaps(layout.board, layout.header), where)
    for (const rect of [layout.board, layout.header, layout.controls]) assert.ok(!overlaps(layout.toolbar, rect), where)
    // Top right: the window's corner on landscape, the end of the top row on portrait.
    const right = layout.kind === 'landscape' ? width - 6 : layout.controls.x + layout.controls.width
    assert.ok(Math.abs(layout.toolbar.x + layout.toolbar.width - right) <= 1 && layout.toolbar.y <= 6 + 4, where)
    if (layout.kind === 'landscape') assert.ok(layout.controls.x + layout.controls.width <= layout.board.x, where)
    else assert.ok(layout.controls.y >= layout.board.y + layout.board.height, where)
  }
})

test('centers the board in the artwork panel and fills it on large screens', () => {
  for (const [width, height] of [[1920, 1080], [1366, 768]]) {
    const panel = panelRect(width, height)
    const { board } = gameLayout(width, height, 7, 6, 44, 230, bar)
    assert.ok(Math.abs(board.x + board.width / 2 - (panel.x + panel.width / 2)) <= 1)
    assert.ok(Math.abs(board.y + board.height / 2 - (panel.y + panel.height / 2)) <= 1)
    assert.ok(board.width > panel.width * 0.85 || board.height > panel.height * 0.85)
    assert.ok(board.width <= panel.width && board.height <= panel.height)
  }
})

test('lets small and large boards fill a large panel without growing past the 192 px artwork', () => {
  // 5 × 4 is the ring around the smallest board (3 × 2), 7 × 6 around the largest (5 × 4).
  for (const [columns, rows] of [[5, 4], [7, 6]]) {
    for (const [width, height] of [[1920, 1080], [1366, 768], [1080, 1620], [2560, 1440]]) {
      const panel = panelRect(width, height)
      const { board, cell } = gameLayout(width, height, columns, rows, 44, width / height >= 1.2 ? 230 : 104, bar)
      const where = `${columns}×${rows} on ${width}×${height}`
      assert.ok(cell <= 192, where)
      if (cell < 192) assert.ok(board.width > panel.width * 0.9 || board.height > panel.height * 0.9, where)
      else assert.ok(board.width > panel.width * 0.4 && board.height > panel.height * 0.4, where)
    }
  }
})

test('moves the controls aside so the board stays centered on a small landscape panel', () => {
  for (const [width, height] of [[844, 390], [1024, 768]]) {
    const panel = panelRect(width, height)
    const { board, controls } = gameLayout(width, height, 7, 6, 44, 230, bar)
    assert.ok(Math.abs(board.x + board.width / 2 - (panel.x + panel.width / 2)) <= 1, `${width}×${height}`)
    assert.ok(controls.x + controls.width <= board.x, `${width}×${height}`)
  }
})
