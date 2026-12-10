# Stav projektu: předělávka vzhledu, pocitu a odměn

Předchozí stav (100 úrovní) je v historii gitu. Plán: [PLAN.md](PLAN.md), rozhodnutí: [LOG.md](../decisions/LOG.md).

Integrační větev `release/redesign` (`.worktrees/release`). Vzhled: **Sklo** (Petr, 10. 12.). Varianty zůstávají na `design/redesign-variants`, do `main` nejdou.
Oprávnění: push, PR a `gh pr merge` po zeleném CI a kontrole celku bez blockeru a majoru; bez force.

## Hotovo
- WP-R (pravidla jízdy, 100 úrovní, 0 z 92 triviálních) a WP-S (uložení v5, odměny v logice) zkontrolované a sloučené. 6 unit testů a e2e čeká na WP-F.

## Běží
- WP-F `wp/flow` (`.worktrees/flow`, opus): průběh hry, rozdělení obrazovek do `src/ui/screens/`, e2e. Zadání v jeho `.handoff/TASK.md`.
- Design `wp/design` (`.worktrees/design`): D1 obrazovky, bible, FEEL; D2 obrázky, vzhledy obchodu, obaly. Zadání v jeho `.handoff/TASK.md`.

## Potom
1. Kontrola WP-F (reviewer opus + Codex, týká se odměn), schválení designu, sloučení obou.
2. WP-V1–V4 souběžně podle souborů obrazovek: herní obrazovka a pohyb; výsledek, obchod, denní odměna, nápověda; úvod, úrovně, okna.
3. Kontrola celku (reviewer opus, QA, Codex, designér, výkon), PR s tabulkou `docs/game/DIFFICULTY.md`, CI, merge, Pages.
4. Balíček pro CrazyGames do `../parcel-pull-balicky/`, `REPORT.md`.

## Otevřené body
- Vzhled „Noční sklad“ (tmavá varianta Bonbon) jako nejdražší položka obchodu v první aktualizaci; „vláček“ (víc zásilek od barvy) později.
- Minor WP-S: pauza 60 s mezi videi běží od žádosti o video, ne od jeho konce.
- Minor WP-R: test prvků světa 61–80 je méně přesný, než by mohl být.
- Přiměřenost úrovní 6–10 pro lidi a plynulost na slabém Chromebooku nejsou ověřené.
