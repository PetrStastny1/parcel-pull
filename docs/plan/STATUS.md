# Stav projektu: předělávka vzhledu, pocitu a odměn

Předchozí stav (100 úrovní) je v historii gitu. Plán: [PLAN.md](PLAN.md), rozhodnutí: [LOG.md](../decisions/LOG.md).

Integrační větev `release/redesign` (`.worktrees/release`). Vzhled: **Sklo** (Petr, 10. 12.). Varianty zůstávají na `design/redesign-variants`, do `main` nejdou.
Oprávnění: push, PR a `gh pr merge` po zeleném CI a kontrole celku bez blockeru a majoru; bez force.

## Hotovo
- WP-R (pravidla jízdy, 100 úrovní, 0 z 92 triviálních) a WP-S (uložení v5, odměny v logice) zkontrolované a sloučené. WP-F (průběh hry, rozdělení obrazovek) zkontrolovaný a sloučený; placená nápověda v návodu (major) a měření výkonu se opravuje ve V1. CI na Linuxu zelené (3 min).
- Design Skla: STYLE, FEEL, approved/, deska a dílky. Schválil manažer.

## Vydáno (11. 12., 13:02)
PR #29 sloučený do `main` (00ce08d), CI zelené, GitHub Pages ověřené. Balíček pro CrazyGames v `../parcel-pull-balicky/` (stará verze v `starsi-e545276/`). Předání: [REPORT.md](REPORT.md).

## Pro Petrův souhrn
- Zastavení limitem: 2 (11. 12. asi 0:03–0:40, navázáno 7:52; 11. 12. asi 10:16–11:20, navázáno 11:41).
- Co změnily herní skilly (game-ui-ux, game-feel, create-game-assets, puzzle): doplnit podle hlášení agentů.
- Varianty (obě odeslané řediteli 11. 12. 11:45, čekají na Petrův výběr): `.worktrees/variants3/docs/design/variants4/` (větev `design/variants-v3`).

## Potom
1. Petr vybere variantu vzhledu podle předlohy, nebo nechá Sklo.
2. Petr nahraje balíček na CrazyGames.
3. Smazat worktree s nesledovanými kopiemi obrázků: `design-hud`, `look-d3`, `look-game`, `look-title`, `look-won`, `design` (všechny větve jsou v `main`).

## Otevřené body
- Vzhled „Noční sklad“ (tmavá varianta Bonbon) jako nejdražší položka obchodu v první aktualizaci; „vláček“ (víc zásilek od barvy) později.
- Minor WP-S: pauza 60 s mezi videi běží od žádosti o video, ne od jeho konce.
- Minor WP-R: test prvků světa 61–80 je méně přesný, než by mohl být.
- Přiměřenost úrovní 6–10 pro lidi a plynulost na slabém Chromebooku nejsou ověřené.
- Minor z review vzhledu: předčítání pozadí jiného světa a náhledu v obchodě, mrtvý kód (`returnTo` game, `loadFailed`, `data-parcel`/`data-board`, nepoužité prvky v `dialog.ts` a `base.css`), duplicitní `countedKey` v `chestCard`, ikona hlasitosti v pauze, pozadí kreslené vícekrát, jedna barva mimo tokeny.
