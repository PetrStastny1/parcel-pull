# Parcel Pull: neon sorting hall

The game is always dark: an industrial sorting hall with blackened steel, cyan and amber neon. The rules for the backdrops, pieces, layout, motion and contrast are in [BRIEF §8–§9](../game/BRIEF.md). This design replaces the earlier light, Apple-inspired screens.

Screenshots of the approved state, in Czech with reduced motion, saved progress of 9 levels and a win streak of 4:

| Screen | Files |
|---|---|
| Title | `approved/title-{1920x1080,1366x768,390x844,844x390}.jpg` |
| Level picker | `approved/levels-…` |
| Board, level 10 | `approved/game-…` |
| Board with every element, level 92 | `approved/game92-…` |
| Result of level 10 with the first chest | `approved/result-…` |

Binding on these screens:

- The backdrop always spans the window height; the landscape art is used from an aspect ratio of 1.2, the portrait art below it. Wider windows show a blurred continuation at the sides.
- The board with its magnets is centered on the dark panel of the backdrop and fills it as far as the cell limit of 192 px (the size of the piece artwork) allows. Cells never shrink below 44 px; then the board may reach over the panel frame, but never under the controls.
- Landscape keeps the name, level, moves and actions in a glass column in the quiet left part; portrait keeps the name on top and the moves and actions in the band below the panel.
- Pieces come from `src/assets/pieces/`. Magnets turn to face the grid; symbols stay upright and white. The toggle magnet is the white magnet with a solid cyan ring while pulling and a dashed amber ring while pushing.
- Text has at least 4.5:1 contrast against its surface; the focus ring is white, the next level in the picker is filled cyan without a glow.
