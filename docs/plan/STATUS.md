# Stav projektu: předělávka vzhledu, pocitu a odměn

Předchozí stav (100 úrovní) je v historii gitu. Plán: [PLAN.md](PLAN.md), rozhodnutí: [LOG.md](../decisions/LOG.md).

Integrační větev `release/redesign` (`.worktrees/release`). Vzhled: **Sklo** (Petr, 10. 12.). Varianty zůstávají na `design/redesign-variants`, do `main` nejdou.
Oprávnění: push, PR a `gh pr merge` po zeleném CI a kontrole celku bez blockeru a majoru; bez force.

## Hotovo
- WP-R (pravidla jízdy, 100 úrovní, 0 z 92 triviálních) a WP-S (uložení v5, odměny v logice) zkontrolované a sloučené. WP-F (průběh hry, rozdělení obrazovek) zkontrolovaný a sloučený; placená nápověda v návodu (major) a měření výkonu se opravuje ve V1. CI na Linuxu zelené (3 min).
- Design Skla: STYLE, FEEL, approved/, deska a dílky. Schválil manažer.

## Běží (11. 12., 10:10)
Vzhled Skla s herním HUD je celý sloučený v `release/redesign` (7ad64a4): hra, výsledek, obchod, úvod, úrovně, opravy z review a dotažení na konečný návrh. Běží kontrola celku nad 7ad64a4 (pokračovat přes SendMessage, nespouštět nové):
- reviewer celku `a50f42371e5c53c30` (opus), QA `af2b8ba0796633be8` (sonnet), designér buildu `a9eae701888b349fa` (opus), Codex (`.handoff/codex-review.md`; spouštět přes `bash -f`, jinak shell rozbalí CODEX_EXCLUDE).
- Opravy `a6e3547b846fadf3e` (opus) ve `wp/look-fix`: e2e dvou karet a desky ve slepé cestě (CI na `backup/look`: 248 prošlo, 2 padly).
- D2 obrázky `a7258e1e32b49f2e3` (opus) ve `wp/design`: zásilky 2–5, náhledy obchodu, komprese; pak `cp docs/design/assets/game/*.webp public/img/`.

- Varianty podle `kuba-vzor-parcel-pull.jpg` (souběžně, stavbu nemění): `design/variants-v3`, `.worktrees/variants3/docs/design/variants4/{usvit,pristav}`, zadání `.handoff/TASK2.md` tamtéž. První pokus (terminal, potrubi) Petr odmítl. Po kontrole proti předloze poslat řediteli na „main“.
- Agenti variant: usvit `a7aa5c9b2374a7318`, pristav `a0f77c6c59b5c599a` (opus). Hra na desktopu u obou schválená proti předloze.

## Pro Petrův souhrn
- Zastavení limitem: 2 (11. 12. asi 0:03–0:40, navázáno 7:52; 11. 12. asi 10:16–11:20, navázáno 11:41).
- Co změnily herní skilly (game-ui-ux, game-feel, create-game-assets, puzzle): doplnit podle hlášení agentů.
- Varianty (obě odeslané řediteli 11. 12. 11:45, čekají na Petrův výběr): `.worktrees/variants3/docs/design/variants4/` (větev `design/variants-v3`).

## Potom
1. Opravy z kontroly celku a obrázky D2 do `release/redesign`, zelené CI na `backup/release-redesign`.
2. Odstranit hotové worktree.
3. Kontrola celku (reviewer opus, QA, Codex, designér, výkon), PR s tabulkou `docs/game/DIFFICULTY.md`, CI, merge, Pages.
4. Balíček pro CrazyGames do `../parcel-pull-balicky/`, `REPORT.md`.

## Otevřené body
- Vzhled „Noční sklad“ (tmavá varianta Bonbon) jako nejdražší položka obchodu v první aktualizaci; „vláček“ (víc zásilek od barvy) později.
- Minor WP-S: pauza 60 s mezi videi běží od žádosti o video, ne od jeho konce.
- Minor WP-R: test prvků světa 61–80 je méně přesný, než by mohl být.
- Přiměřenost úrovní 6–10 pro lidi a plynulost na slabém Chromebooku nejsou ověřené.
- Minor z review vzhledu: předčítání pozadí jiného světa a náhledu v obchodě, mrtvý kód (`returnTo` game, `loadFailed`, `data-parcel`/`data-board`, nepoužité prvky v `dialog.ts` a `base.css`), duplicitní `countedKey` v `chestCard`, ikona hlasitosti v pauze, pozadí kreslené vícekrát, jedna barva mimo tokeny.
