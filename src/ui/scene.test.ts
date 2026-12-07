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

test('keeps the artwork at full height and picks it by the window shape', () => {
  for (const [width, height] of viewports) {
    const scene = sceneRect(width, height)
    assert.equal(scene.y, 0)
    assert.equal(scene.height, height)
  }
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

test('moves the controls aside so the board stays centered on a small landscape panel', () => {
  for (const [width, height] of [[844, 390], [1024, 768]]) {
    const panel = panelRect(width, height)
    const { board, controls } = gameLayout(width, height, 7, 6, 44, 230, bar)
    assert.ok(Math.abs(board.x + board.width / 2 - (panel.x + panel.width / 2)) <= 1, `${width}×${height}`)
    assert.ok(controls.x + controls.width <= board.x, `${width}×${height}`)
  }
})
