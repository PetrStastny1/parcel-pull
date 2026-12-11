// Where the board goes on the game screen.
export type Layout = 'portrait' | 'land' | 'low'
export type BoardFit = {
  layout: Layout
  // The wings are narrow: the keys stack in a column of two.
  snug: boolean
  // A portrait window under 640 px high: the pills and the number share one row and the keys get lower.
  short: boolean
  cell: number
  x: number
  y: number
  width: number
  height: number
  // Free width on each side of the board in landscape.
  wing: number
  // Size of the move number.
  big: number
  lesson: { top: number; height: number }
}

const frameShare = 0.72
const holderOverhang = 0.1
// Cells of height the board needs beyond its rows: 0.84 above the first row (frame and holders), the rest below the last
// (frame, lit front edge and feet; STYLE "Deska").
const above = 0.84
const extraHeight = 1.98
const largestCell = 190
const between = (low: number, value: number, high: number) => Math.max(low, Math.min(value, high))

// Where the board goes and how big its cell is (STYLE "Deska", "HUD ve hře"). `columns` and `rows` are the displayed
// ones, already mirrored on a portrait screen. The board's origin is the top left corner of its first cell.
export function boardFit(width: number, height: number, columns: number, rows: number, lesson: boolean): BoardFit {
  const portrait = height > width * 1.05
  const low = !portrait && height < 560
  const short = portrait && height < 640
  const layout: Layout = portrait ? 'portrait' : low ? 'low' : 'land'
  // On a short phone the lesson takes the place of the stars and goals row, so the board loses no room to it.
  const lessonHeight = lesson && !short ? (portrait ? 60 : low ? 40 : 64) : 0
  const big = short ? 38 : portrait ? Math.round(between(66, height * 0.125, width < 600 ? 112 : 136)) : 0
  // What the HUD takes above and below the board.
  const top = short ? 90 : portrait ? 12 + (width < 600 ? 68 : 86) + big * 0.72 + (width < 600 ? 38 : 48) : low ? 6 : 14
  const foot = short ? 68 : portrait ? (width < 600 ? 102 : 124) : low ? 6 : 14
  const minimumWing = portrait ? 0 : low ? 108 : 196
  const roomWidth = width - 2 * Math.max(minimumWing, 2)
  const roomHeight = height - top - lessonHeight - foot
  const cell = Math.max(1, Math.min(
    Math.floor(Math.min(roomWidth / (columns + 2 * frameShare + 2 * holderOverhang), roomHeight / (rows + extraHeight))),
    largestCell,
  ))
  const boardWidth = cell * columns
  const x = Math.round((width - boardWidth) / 2)
  const wing = Math.round(x - (frameShare + holderOverhang) * cell)
  return {
    layout,
    short,
    snug: !portrait && wing < (low ? 190 : 210),
    cell,
    x,
    y: Math.round(top + lessonHeight + (roomHeight - cell * (rows + extraHeight)) / 2 + above * cell),
    width: boardWidth,
    height: cell * rows,
    wing,
    big: portrait ? big : Math.round(between(58, Math.min(height * (low ? 0.21 : 0.18), wing * 0.64), 210)),
    lesson: short ? { top: 52, height: lesson ? 34 : 0 } : { top: portrait ? top + 2 : low ? 4 : 12, height: lessonHeight },
  }
}
