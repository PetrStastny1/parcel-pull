# Stav projektu: předělávka vzhledu, pocitu a odměn

Předchozí stav (100 úrovní) je v historii gitu. Plán: [PLAN.md](PLAN.md), rozhodnutí: [LOG.md](../decisions/LOG.md).

Integrační větev `release/redesign` (`.worktrees/release`). Vzhled: **Sklo** (Petr, 10. 12.). Varianty zůstávají na `design/redesign-variants`, do `main` nejdou.
Oprávnění: push, PR a `gh pr merge` po zeleném CI a kontrole celku bez blockeru a majoru; bez force.

## Hotovo
- WP-R (pravidla jízdy, 100 úrovní, 0 z 92 triviálních) a WP-S (uložení v5, odměny v logice) zkontrolované a sloučené. WP-F (průběh hry, rozdělení obrazovek) zkontrolovaný a sloučený; placená nápověda v návodu (major) a měření výkonu se opravuje ve V1. CI na Linuxu zelené (3 min).
- Design Skla: STYLE, FEEL, approved/, deska a dílky. Schválil manažer.

## Běží (11. 12., 8:00)
Nové zadání Petra (LOG 11. 12.): herní HUD místo bočního panelu a prostředí skladu v pozadí, vzor `pruzkum/parcel-pull-napady/kuba-game-ui-ux.png`.
Společné zadání vzhledu: `.worktrees/look/.handoff/TASK.md`. Agenti (pokračovat přes SendMessage, nespouštět nové):
- V0 základ a okna: `wp/look`, agent `af5503bfb6b8b2ac3` (sonnet).
- V1 hra: `wp/look-game`, agent `a1be41c047f22f136` (sonnet).
- V2 výsledek a obchod: `wp/look-won`, agent `a39653fd2f09581dc` (sonnet).
- V3 úvod a úrovně: `wp/look-title`, agent `a2f00edd047788533` (sonnet).
- D2 obrázky: `wp/design`, agent `a7258e1e32b49f2e3` (opus): prostředí skladu, výraznější deska a kostky, hvězda, truhla, vzhledy obchodu. Obaly hotové (`docs/design/covers/`).
- D3 HUD bez panelu: `wp/design-hud` (opus), nový designér.

- Varianty (souběžně, stavbu nemění, výběr Petra dnes nebo v pondělí): `design/variants-v3` (`.worktrees/variants3/docs/design/variants3/`), `potrubi` agent `a06e18705c84f245c`, `terminal` agent `ae59cfdf835b3335b` (opus). Po dokončení: kontrola, snímky hra/výsledek/obchod řediteli přes SendMessage na „main“.
- D3 agent `ae4e6568c40e0097b`.

## Pro Petrův souhrn
- Zastavení limitem: 1 (11. 12. asi 0:03–0:40, navázáno 7:52).
- Co změnily herní skilly (game-ui-ux, game-feel, create-game-assets, puzzle): doplnit podle hlášení agentů.
- Kde najít varianty: `.worktrees/variants3/docs/design/variants3/` (větev `design/variants-v3`).

## Potom
1. Sloučit V0–V3 (pořadí V0, V1, V2, V3), smazat staré tokeny a texty, celá e2e, reviewer a vizuální kontrola.
2. D3 přefotí approved/ s hotovými obrázky.
3. Kontrola celku (reviewer opus, QA, Codex, designér, výkon), PR s tabulkou `docs/game/DIFFICULTY.md`, CI, merge, Pages.
4. Balíček pro CrazyGames do `../parcel-pull-balicky/`, `REPORT.md`.

## Otevřené body
- Vzhled „Noční sklad“ (tmavá varianta Bonbon) jako nejdražší položka obchodu v první aktualizaci; „vláček“ (víc zásilek od barvy) později.
- Minor WP-S: pauza 60 s mezi videi běží od žádosti o video, ne od jeho konce.
- Minor WP-R: test prvků světa 61–80 je méně přesný, než by mohl být.
- Přiměřenost úrovní 6–10 pro lidi a plynulost na slabém Chromebooku nejsou ověřené.
