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

export type Layout = 'portrait' | 'land' | 'low'
export type BoardFit = {
  layout: Layout
  margin: number
  panel: number
  cell: number
  x: number
  y: number
  width: number
  height: number
  lesson: Rect
}

const frameShare = 0.72
const holderOverhang = 0.1
const largestCell = 190

// Where the board goes and how big its cell is (STYLE "Deska"). `columns` and `rows` are the displayed ones, already
// mirrored on a portrait screen. The board's origin is the top left corner of its first cell.
export function boardFit(width: number, height: number, columns: number, rows: number, guided: boolean): BoardFit {
  const portrait = height > width * 1.05
  const low = !portrait && height < 560
  const layout: Layout = portrait ? 'portrait' : low ? 'low' : 'land'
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
    layout,
    margin,
    panel,
    lesson: { x: left + 12, y: portrait ? 180 : low ? 6 : 10, width: width - left - 24, height: guide },
    cell,
    width: boardWidth,
    height: boardHeight,
    x: Math.round(left + (width - left - boardWidth) / 2),
    y: Math.round(top + (height - top - (portrait ? bottom : 0) - cell * (rows + 2 * frameShare + 0.46)) / 2 + (frameShare + 0.18) * cell),
  }
}
