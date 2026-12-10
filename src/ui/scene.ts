export type SceneKind = 'landscape' | 'portrait'
export type Rect = { x: number; y: number; width: number; height: number }
type Span = { start: number; end: number }

// Fractions of the backdrop artwork: the panel is measured from the inside of the cyan frame of its empty panel,
// the frame around its outer neon edge, which must stay whole on screen.
const artwork: Record<SceneKind, { aspect: number; panelX: Span; panelY: Span; frameX: Span; frameY: Span }> = {
  landscape: {
    aspect: 1536 / 1024,
    panelX: { start: 0.249, end: 0.751 }, panelY: { start: 0.194, end: 0.806 },
    frameX: { start: 0.25, end: 0.75 }, frameY: { start: 0.14, end: 0.86 },
  },
  portrait: {
    aspect: 1024 / 1536,
    panelX: { start: 0.124, end: 0.875 }, panelY: { start: 0.236, end: 0.693 },
    frameX: { start: 0.12, end: 0.88 }, frameY: { start: 0.22, end: 0.70 },
  },
}
// Up to 16:9 the landscape artwork covers the window and loses only some of its top and bottom; wider windows
// show it at the 16:9 size between blurred sides. 1.78 also takes in 1366 × 768, a hair wider than 16:9.
const widestCover = 1.78
// The quiet steel wall left of the landscape panel holds the controls.
const landscapeControls: Span = { start: 0.03, end: 0.232 }
const minimumCell = 44
const maximumCell = 192
const edge = 6
const gap = 8
const minimumControlsWidth = 168
const maximumControlsWidth = 300
const maximumPortraitWidth = 480

export function sceneKind(width: number, height: number): SceneKind {
  return width / height >= 1.2 ? 'landscape' : 'portrait'
}

// The artwork covers the window, centered, but never grows so far that its frame is cut; where it then falls short,
// the blurred copy behind it fills the rest.
export function sceneRect(width: number, height: number) {
  const kind = sceneKind(width, height)
  const { aspect, frameX, frameY } = artwork[kind]
  const reach = (half: number, { start, end }: Span) => half / Math.max(0.5 - start, end - 0.5)
  const limits = [reach(width / 2, frameX), reach(height / 2, frameY) * aspect]
  // Portrait artwork crops only at the sides: the band below its panel holds the controls.
  limits.push(kind === 'landscape' ? height * widestCover : height * aspect)
  const sceneWidth = Math.min(Math.max(width, height * aspect), ...limits)
  const sceneHeight = sceneWidth / aspect
  return { kind, x: (width - sceneWidth) / 2, y: (height - sceneHeight) / 2, width: sceneWidth, height: sceneHeight }
}

export function panelRect(width: number, height: number): Rect {
  const scene = sceneRect(width, height)
  const { panelX, panelY, frameX, frameY } = artwork[scene.kind]
  // The inside of the landscape frame is measured a hair wider than its outer edge; a board that fills it stays within both.
  const x = { start: Math.max(panelX.start, frameX.start), end: Math.min(panelX.end, frameX.end) }
  const y = { start: Math.max(panelY.start, frameY.start), end: Math.min(panelY.end, frameY.end) }
  return {
    x: scene.x + scene.width * x.start,
    y: scene.y + scene.height * y.start,
    width: scene.width * (x.end - x.start),
    height: scene.height * (y.end - y.start),
  }
}

export type Size = { width: number; height: number }
export type GameLayout = {
  kind: SceneKind
  cell: number
  board: Rect
  header: Rect
  controls: Rect
  toolbar: Rect & { vertical: boolean }
}

const overlaps = (first: Rect, second: Rect) => first.x < second.x + second.width && second.x < first.x + first.width &&
  first.y < second.y + second.height && second.y < first.y + first.height

const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), Math.max(low, high))

// Centers the board on the artwork panel at the largest cell that fits it, keeps every cell a touch target
// and, when the panel is too small for that, lets the board reach over the frame but never under the controls.
function placeBoard(panel: Rect, free: Rect, columns: number, rows: number) {
  const inside = { x: Math.max(panel.x, free.x), width: 0 }
  inside.width = Math.min(panel.x + panel.width, free.x + free.width) - inside.x
  const fitted = Math.floor(Math.min(inside.width / columns, panel.height / rows))
  const cell = clamp(fitted, minimumCell, maximumCell)
  const width = cell * columns
  const height = cell * rows
  return {
    cell,
    board: {
      // On the panel's middle when the free part of the panel allows it, otherwise moved just enough into that part.
      x: Math.round(clamp(clamp(panel.x + (panel.width - width) / 2, inside.x, inside.x + inside.width - width),
        free.x, free.x + free.width - width)),
      y: Math.round(clamp(panel.y + (panel.height - height) / 2, free.y, free.y + free.height - height)),
      width,
      height,
    },
  }
}

export function gameLayout(
  width: number,
  height: number,
  columns: number,
  rows: number,
  headerHeight: number,
  controlsHeight: number,
  toolbar: Size,
): GameLayout {
  const scene = sceneRect(width, height)
  const panel = panelRect(width, height)

  if (scene.kind === 'landscape') {
    const zoneLeft = Math.max(edge + gap, scene.x + scene.width * landscapeControls.start)
    const columnWidth = clamp(scene.x + scene.width * landscapeControls.end - zoneLeft, minimumControlsWidth, maximumControlsWidth)
    // On small windows the column steps left into the margin, so it does not push the board off the panel's center.
    const cell = clamp(Math.floor(Math.min(panel.width / columns, panel.height / rows)), minimumCell, maximumCell)
    const centeredBoardX = panel.x + (panel.width - cell * columns) / 2
    const left = clamp(Math.min(zoneLeft, centeredBoardX - gap - columnWidth), edge, zoneLeft)
    const stack = headerHeight + gap + controlsHeight
    const top = clamp((height - stack) / 2, edge, height - stack - edge)
    const header = { x: left, y: top, width: columnWidth, height: headerHeight }
    const controls = { x: left, y: top + headerHeight + gap, width: columnWidth, height: controlsHeight }
    const freeX = left + columnWidth + gap
    const free = { x: freeX, y: edge, width: width - edge - freeX, height: height - 2 * edge }
    const placed = placeBoard(panel, free, columns, rows)
    // The bar runs along the top right corner; where a short window brings the board up to it, it stands on end instead.
    const across = { x: width - edge - toolbar.width, y: edge, width: toolbar.width, height: toolbar.height, vertical: false }
    const upright = { x: width - edge - toolbar.height, y: edge, width: toolbar.height, height: toolbar.width, vertical: true }
    return { kind: scene.kind, header, controls, ...placed, toolbar: overlaps(across, placed.board) ? upright : across }
  }

  const barWidth = Math.min(width - 2 * edge, maximumPortraitWidth)
  const barX = (width - barWidth) / 2
  // The bar shares the top row with the level label, on its right.
  const rowHeight = Math.max(headerHeight, toolbar.height)
  const header = { x: barX, y: edge + (rowHeight - headerHeight) / 2, width: barWidth - toolbar.width - gap, height: headerHeight }
  const bar = { x: barX + barWidth - toolbar.width, y: edge + (rowHeight - toolbar.height) / 2, ...toolbar, vertical: false }
  // The controls sit in the band below the panel, as low as the screen allows on short phones.
  const bandTop = panel.y + panel.height
  const controlsY = clamp(bandTop + (height - bandTop - controlsHeight) / 2, edge, height - controlsHeight - edge)
  const controls = { x: barX, y: controlsY, width: barWidth, height: controlsHeight }
  const freeY = edge + rowHeight + gap
  const free = { x: edge, y: freeY, width: width - 2 * edge, height: controlsY - gap - freeY }
  return { kind: scene.kind, header, controls, toolbar: bar, ...placeBoard(panel, free, columns, rows) }
}

export type BoardFit = { portrait: boolean; low: boolean; cell: number; x: number; y: number; width: number; height: number }

const frameShare = 0.72
const holderOverhang = 0.1
const largestCell = 190

// Where the board goes and how big its cell is (STYLE "Deska"). `columns` and `rows` are the displayed ones, already
// mirrored on a portrait screen. The board's origin is the top left corner of its first cell.
export function boardFit(width: number, height: number, columns: number, rows: number, guided: boolean): BoardFit {
  const portrait = height > width * 1.05
  const low = !portrait && height < 560
  const margin = portrait ? 0 : low ? 8 : Math.round(Math.min(28, height * 0.032))
  const panel = portrait ? 0 : low ? 180 : Math.round(Math.max(236, Math.min(300, width * 0.2)))
  const left = margin + panel
  const guide = guided ? (low ? 42 : 64) : 0
  const top = (portrait ? 188 : 0) + guide
  const bottom = portrait ? 104 : low ? 6 : 16
  const roomWidth = width - left - (portrait ? 4 : low ? 8 : 16)
  const roomHeight = height - top - bottom
  const cell = Math.max(1, Math.min(
    Math.floor(Math.min(roomWidth / (columns + 2 * frameShare + 2 * holderOverhang), roomHeight / (rows + 2 * frameShare + 0.5))),
    largestCell,
  ))
  const boardWidth = cell * columns
  const boardHeight = cell * rows
  return {
    portrait,
    low,
    cell,
    width: boardWidth,
    height: boardHeight,
    x: Math.round(left + (width - left - boardWidth) / 2),
    y: Math.round(top + (height - top - (portrait ? bottom : 0) - cell * (rows + 2 * frameShare + 0.46)) / 2 + (frameShare + 0.18) * cell),
  }
}
