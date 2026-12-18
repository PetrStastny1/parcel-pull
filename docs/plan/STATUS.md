# Stav projektu: předělávka vzhledu, pocitu a odměn

Předchozí stav (100 úrovní) je v historii gitu. Plán: [PLAN.md](PLAN.md), rozhodnutí: [LOG.md](../decisions/LOG.md).

Integrační větev `release/redesign` (`.worktrees/release`). Vzhled: **Sklo** (Petr, 10. 12.). Varianty zůstávají na `design/redesign-variants`, do `main` nejdou.
Oprávnění: push, PR a `gh pr merge` po zeleném CI a kontrole celku bez blockeru a majoru; bez force.

## Poki (18. 12. 2026)
Větev `release/poki`, PR #32: jen barvy bez symbolů, čitelnější deska, jiskry při doručení, ochrana proti posouvání stránky, Poki SDK jen s vlastní adresou a 6 s na start. Podklady v `submission-poki/` (FORM, CHECKLIST, CRITIC, snímky, miniatury). Verdikt kontroly: NEODESÍLAT zatím (chybí přístup do Poki for Developers, major v jádru). Nic neodesláno, nemergováno.

## Hotovo
- WP-R (pravidla jízdy, 100 úrovní, 0 z 92 triviálních) a WP-S (uložení v5, odměny v logice) zkontrolované a sloučené. WP-F (průběh hry, rozdělení obrazovek) zkontrolovaný a sloučený; placená nápověda v návodu (major) a měření výkonu se opravuje ve V1. CI na Linuxu zelené (3 min).
- Design Skla: STYLE, FEEL, approved/, deska a dílky. Schválil manažer.

## Běží (11. 12., 12:50)
Kontrola celku je hotová, bez blockeru a majoru v kódu (reviewer, QA, Codex, designér). Zbývá padlý e2e test `board-elements:527` na CI: opravuje `ae6de67d71a2d4cd7` (opus) v `wp/release-review`. Videa pro CrazyGames dělá `a23384f3b6a9ad3cd` (sonnet).

## Pro Petrův souhrn
- Zastavení limitem: 2 (11. 12. asi 0:03–0:40, navázáno 7:52; 11. 12. asi 10:16–11:20, navázáno 11:41).
- Co změnily herní skilly (game-ui-ux, game-feel, create-game-assets, puzzle): doplnit podle hlášení agentů.
- Varianty (obě odeslané řediteli 11. 12. 11:45, čekají na Petrův výběr): `.worktrees/variants3/docs/design/variants4/` (větev `design/variants-v3`).

## Potom
1. Sloučit `wp/release-review`, zelené CI na `backup/release-redesign`.
2. PR do `main` (popis s tabulkou DIFFICULTY), zelené CI, `gh pr merge`, ověřit Pages.
3. Z `main` balíček pro CrazyGames do `../parcel-pull-balicky/` (videa nad finálním buildem).
4. Odstranit hotové worktree.

## Otevřené body
- Vzhled „Noční sklad“ (tmavá varianta Bonbon) jako nejdražší položka obchodu v první aktualizaci; „vláček“ (víc zásilek od barvy) později.
- Minor WP-S: pauza 60 s mezi videi běží od žádosti o video, ne od jeho konce.
- Minor WP-R: test prvků světa 61–80 je méně přesný, než by mohl být.
- Přiměřenost úrovní 6–10 pro lidi a plynulost na slabém Chromebooku nejsou ověřené.
- Minor z review vzhledu: předčítání pozadí jiného světa a náhledu v obchodě, mrtvý kód (`returnTo` game, `loadFailed`, `data-parcel`/`data-board`, nepoužité prvky v `dialog.ts` a `base.css`), duplicitní `countedKey` v `chestCard`, ikona hlasitosti v pauze, pozadí kreslené vícekrát, jedna barva mimo tokeny.
