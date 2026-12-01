# Parcel Pull

The [approved board](approved/desktop.png) uses the brief's blue, ochre and purple parcel colors with circle, triangle and square symbols. Docks display the same symbols. The board and controls use the same tiles, system typography and focus ring in both color schemes. The moves panel sits beside the board on desktop and underneath it in portrait.

- [Desktop light](approved/desktop.png)
- [Desktop dark](approved/desktop-dark.png)
- [Mobile light](approved/mobile.png)
- [Mobile dark](approved/mobile-dark.png)

## New board elements (levels 41–100)

Submitted for approval in WP3 `presentation`. Each scene exists for desktop 1440 × 900, 320 × 480 and 568 × 320, in light and dark mode (`-dark` suffix). Screenshots are taken in English after entering with the mouse. Board scenes use reduced motion and are captured after the introduction highlight has ended; introduction scenes are captured while it is on, with its pulse at rest.

| Scene | Board | Files |
|---|---|---|
| Crate | 41 at start | `approved/board-41-crate-{desktop,320x480,568x320}[-dark].png` |
| Toggle magnet pulling | 53 at start | `approved/board-53-toggle-pull-…` |
| Toggle magnet pushing | 53 after `E1T` | `approved/board-53-toggle-push-…` |
| Gate closed | 65 at start | `approved/board-65-gate-closed-…` |
| Gate open | 65 after `W1` (parcel on the switch) | `approved/board-65-gate-open-…` |
| All elements | 92 at start | `approved/board-92-all-…` |
| Crate introduction | 41 at start, highlight on | `approved/board-41-intro-…` |
| Toggle magnet introduction | 53 at start, highlight on | `approved/board-53-intro-…` |
| Switch and gate introduction | 65 at start, highlight on | `approved/board-65-intro-…` |

Binding on these screens:

- New elements use only existing neutral tokens: `--label-secondary` for frames, bars, rings and the push ring, `--magnet-bg` for the crate face, `--cell-bg` for floor cells. The accent appears only in focus rings and the introduction outline. No new color tokens.
- Every element differs by shape and pattern, not only by color, so it reads in grayscale. The crate is a square box with nearly sharp corners, a heavy frame and a diagonal cross, the same size as a parcel; parcels stay fully colored and rounded with a white symbol; walls keep the dark diagonal stripes over the whole cell.
- The toggle magnet is a circle with a 2px `--label-secondary` ring in both polarities; neutral magnets and docks stay rounded squares with the faint `--separator` edge. Its arrow shows the current direction: toward the magnet while pulling, into the board while pushing. Pulling draws the ring solid, pushing dashed.
- The switch is a floor cell with a ring and a centre dot. The gate is a floor cell with vertical bars under a top rail: closed bars cover the cell, open bars retract into the top band. The vertical light and dark bars keep the closed gate apart from the wall.
- Pieces sit above the switch and gate, so a parcel or crate on the switch hides the ring; the gate shows whether the switch is held.
- The introduction is the strongest mark on the board while it lasts: a 3px `--accent` ring with a clear gap outside the element's own frame (wider on the crate) and an `--accent-tint` face. Entering a board with the mouse or touch leaves the first magnet focused without a focus ring; the ring appears for keyboard entry.
- The level picker opens scrolled to the next level to play, focuses it and marks it with an `--accent` fill and `--accent-contrast` text, because every level button is already `--accent-tint`. Only keyboard focus draws a ring; on the marked button it is drawn in `--accent-contrast`. Locked levels show a line lock icon (Lucide `lock`, see `THIRD_PARTY_NOTICES.md`) at `--text-callout` size in `--label-secondary` instead of empty stars.
- The layout, typography, panel and controls are unchanged from the approved level 3 board.
