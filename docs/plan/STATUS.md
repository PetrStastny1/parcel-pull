# Stav projektu: předělávka vzhledu, pocitu a odměn

Předchozí stav (100 úrovní) je v historii gitu. Plán: [PLAN.md](PLAN.md), rozhodnutí: [LOG.md](../decisions/LOG.md).

Integrační větev `release/redesign` (`.worktrees/release`). Vzhled: **Sklo** (Petr, 10. 12.). Varianty zůstávají na `design/redesign-variants`, do `main` nejdou.
Oprávnění: push, PR a `gh pr merge` po zeleném CI a kontrole celku bez blockeru a majoru; bez force.

## Hotovo
- WP-R (pravidla jízdy, 100 úrovní, 0 z 92 triviálních) a WP-S (uložení v5, odměny v logice) zkontrolované a sloučené. WP-F (průběh hry, rozdělení obrazovek) zkontrolovaný a sloučený; placená nápověda v návodu (major) a měření výkonu se opravuje ve V1. CI na Linuxu zelené (3 min).
- Design Skla: STYLE, FEEL, approved/, deska a dílky. Schválil manažer.

## Běží (11. 12., 9:40)
Nové zadání Petra (LOG 11. 12.): herní HUD místo bočního panelu a prostředí skladu v pozadí, vzor `pruzkum/parcel-pull-napady/kuba-game-ui-ux.png`.
Integrační větev vzhledu je `wp/look` (`.worktrees/look`): V0–V3, návrh D3 a nová deska jsou v ní sloučené. Agenti (pokračovat přes SendMessage, nespouštět nové):
- V1 `a1be41c047f22f136` (sonnet) ve `wp/look`: e2e po předělávce, krátké telefony. CI celé sady běží pushem do `backup/look`.
- Opravy z review `a6e3547b846fadf3e` (opus) ve `wp/look-fix`: 2 majory + 3 související (zadání `.handoff/TASK.md`).
- Dotažení na konečný návrh `a73c221ab1ee24bd3` (sonnet) ve `wp/look-d3`.
- D2 obrázky `a7258e1e32b49f2e3` (opus) ve `wp/design`: zbývá board-3, zásilky 2–5, náhledy obchodu, pak komprese.
- D3 návrh `ae4e6568c40e0097b` (opus) hotový, `wp/design-hud` 355e224 (sloučeno ve `wp/look-d3`).
- Review vzhledu c2e082a (sonnet): 2 majory (opravují se), minory níže.

- Varianty podle `kuba-vzor-parcel-pull.jpg` (souběžně, stavbu nemění): `design/variants-v3`, `.worktrees/variants3/docs/design/variants4/{usvit,pristav}`, zadání `.handoff/TASK2.md` tamtéž. První pokus (terminal, potrubi) Petr odmítl. Po kontrole proti předloze poslat řediteli na „main“.
- Agenti variant: usvit `a7aa5c9b2374a7318`, pristav `a0f77c6c59b5c599a` (opus). Hra na desktopu u obou schválená proti předloze.

## Pro Petrův souhrn
- Zastavení limitem: 1 (11. 12. asi 0:03–0:40, navázáno 7:52).
- Co změnily herní skilly (game-ui-ux, game-feel, create-game-assets, puzzle): doplnit podle hlášení agentů.
- Kde najít varianty: `.worktrees/variants3/docs/design/variants4/` (větev `design/variants-v3`).

## Potom
1. Do `wp/look` sloučit `wp/look-fix`, `wp/look-d3` a `wp/design`; zelené CI na `backup/look`; vizuální kontrola (sonnet).
2. `wp/look` do `release/redesign`, odstranit worktree.
3. Kontrola celku (reviewer opus, QA, Codex, designér, výkon), PR s tabulkou `docs/game/DIFFICULTY.md`, CI, merge, Pages.
4. Balíček pro CrazyGames do `../parcel-pull-balicky/`, `REPORT.md`.

## Otevřené body
- Vzhled „Noční sklad“ (tmavá varianta Bonbon) jako nejdražší položka obchodu v první aktualizaci; „vláček“ (víc zásilek od barvy) později.
- Minor WP-S: pauza 60 s mezi videi běží od žádosti o video, ne od jeho konce.
- Minor WP-R: test prvků světa 61–80 je méně přesný, než by mohl být.
- Přiměřenost úrovní 6–10 pro lidi a plynulost na slabém Chromebooku nejsou ověřené.
- Minor z review vzhledu: předčítání pozadí jiného světa a náhledu v obchodě, mrtvý kód (`returnTo` game, `loadFailed`, `data-parcel`/`data-board`, nepoužité prvky v `dialog.ts` a `base.css`), duplicitní `countedKey` v `chestCard`, ikona hlasitosti v pauze, pozadí kreslené vícekrát, jedna barva mimo tokeny.
