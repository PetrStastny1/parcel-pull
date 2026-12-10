# Stav projektu: předělávka vzhledu, pocitu a odměn

Předchozí stav (100 úrovní) je v historii gitu. Plán: [PLAN.md](PLAN.md), rozhodnutí: [LOG.md](../decisions/LOG.md).

Integrační větev `release/redesign` (`.worktrees/release`). Vzhled: **Sklo** (Petr, 10. 12.). Varianty zůstávají na `design/redesign-variants`, do `main` nejdou.
Oprávnění: push, PR a `gh pr merge` po zeleném CI a kontrole celku bez blockeru a majoru; bez force.

## Hotovo
- WP-R (pravidla jízdy, 100 úrovní, 0 z 92 triviálních) a WP-S (uložení v5, odměny v logice) zkontrolované a sloučené. WP-F (průběh hry, rozdělení obrazovek) zkontrolovaný a sloučený; placená nápověda v návodu (major) a měření výkonu se opravuje ve V1. CI na Linuxu zelené (3 min).
- Design Skla: STYLE, FEEL, approved/, deska a dílky. Schválil manažer.

## Běží
Společné zadání vzhledu: `.worktrees/look/.handoff/TASK.md`.
- V0 základ a okna: `wp/look` (`.worktrees/look`). První commit 62ca45f (tokeny, obrázky, komponenty, texty) hotový.
- V1 hra: `wp/look-game`, V2 výsledek a obchod: `wp/look-won`, V3 úvod a úrovně: `wp/look-title` (worktree stejného jména).
- D2 na `wp/design`: obaly, vzhledy obchodu, hvězda, truhla.

## Potom
1. Sloučit V0–V3 (pořadí V0, V1, V2, V3), smazat staré tokeny a texty, celá e2e, reviewer a vizuální kontrola.
2. D1 (ad3b2d172705eb8dd) přefotí approved/ s hotovými obrázky (`FINAL=true`, `prototype/shoot.mjs`).
3. Kontrola celku (reviewer opus, QA, Codex, designér, výkon), PR s tabulkou `docs/game/DIFFICULTY.md`, CI, merge, Pages.
4. Balíček pro CrazyGames do `../parcel-pull-balicky/`, `REPORT.md`.

## Otevřené body
- Vzhled „Noční sklad“ (tmavá varianta Bonbon) jako nejdražší položka obchodu v první aktualizaci; „vláček“ (víc zásilek od barvy) později.
- Minor WP-S: pauza 60 s mezi videi běží od žádosti o video, ne od jeho konce.
- Minor WP-R: test prvků světa 61–80 je méně přesný, než by mohl být.
- Přiměřenost úrovní 6–10 pro lidi a plynulost na slabém Chromebooku nejsou ověřené.
