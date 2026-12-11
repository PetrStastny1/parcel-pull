# Stav projektu: předělávka vzhledu, pocitu a odměn

Předchozí stav (100 úrovní) je v historii gitu. Plán: [PLAN.md](PLAN.md), rozhodnutí: [LOG.md](../decisions/LOG.md).

Integrační větev `release/redesign` (`.worktrees/release`). Vzhled: **Sklo** (Petr, 10. 12.). Varianty zůstávají na `design/redesign-variants`, do `main` nejdou.
Oprávnění: push, PR a `gh pr merge` po zeleném CI a kontrole celku bez blockeru a majoru; bez force.

## Hotovo
- WP-R (pravidla jízdy, 100 úrovní, 0 z 92 triviálních) a WP-S (uložení v5, odměny v logice) zkontrolované a sloučené. WP-F (průběh hry, rozdělení obrazovek) zkontrolovaný a sloučený; placená nápověda v návodu (major) a měření výkonu se opravuje ve V1. CI na Linuxu zelené (3 min).
- Design Skla: STYLE, FEEL, approved/, deska a dílky. Schválil manažer.

## Běží (11. 12., 12:00)
Vzhled Skla i opravy první části kontroly celku jsou v `release/redesign` (CI nad 89578b8 zelené, 2,8 min). Agenti (pokračovat přes SendMessage, nespouštět nové):
- Opravy 2. část `ae6de67d71a2d4cd7` (opus), `wp/release-review` (`.worktrees/review-fix/.handoff/TASK.md`): okno nápovědy, gameplayStart, ztlumení reklam, klávesa P, úklid.
- QA `af2b8ba0796633be8` (sonnet) nad 7da3b02 ve `.worktrees/qa`; Codex nad 89578b8...7da3b02 tamtéž.
- Designér buildu `a9eae701888b349fa` (opus): zbývající obrazovky. Reviewer `a50f42371e5c53c30` (opus): zbývá ověřit opravy.
- D2 `a7258e1e32b49f2e3` (opus), `wp/design`: komprese obrázků; pak `cp docs/design/assets/game/*.webp public/img/`.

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
