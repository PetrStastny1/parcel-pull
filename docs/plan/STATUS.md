# Stav projektu: předělávka vzhledu, pocitu a odměn

Předchozí stav (100 úrovní) je v historii gitu a v [REPORT.md](REPORT.md).

Větev návrhu: `design/redesign-variants` (varianty, do `main` se nemerguje celá). Stavba půjde z `main` do `release/redesign`, z variant se přenese jen vybraná do `docs/design/approved/`.

## Hotovo (10. 12. 2026)
- Průzkum žánru `docs/design/RESEARCH.md`, bible `docs/design/STYLE.md` (návrh pro všechny varianty).
- Varianty A (hračkové překladiště), B (městečko), C (dřevěná magnetická hra) v `docs/design/variants/`, zadání `SPEC.md`.
- Kritik navrhl 3 úpravy hratelnosti: 1. jedno klepnutí = celá jízda, 2. víc zásilek od barvy (vyžaduje 1), 3. konec skryté prohry (tahy jen pro hvězdy). Manažer ověřil řešičem: při celé jízdě zůstane řešitelných 45 ze 100 desek, průměrné minimum 9,1 tahu (dnes 18,6 na všech 100).

## Rozhodnuto a běží
- První tři varianty odmítnuté (dětské). Nové tři (Sklo, Bonbon, Kraft) v `docs/design/variants2/`.
- Hratelnost: 1 ano, 2 později, 3 ano. Plán schválil arbitr (PLAN.md).
- Vlna 1: `wp/rules` (.worktrees/rules), `wp/save` (.worktrees/save). Zadání v `.handoff/TASK.md` worktree.

## Vzhled
- Vybrané **Sklo** (10. 12., 23:10). Předloha: `docs/design/prototype/` (z `variants2/sklo` na větvi `design/redesign-variants`).
- Otevřený bod na první aktualizaci: vzhled „Noční sklad“ (tmavá varianta Bonbon z téže větve) jako nejdražší položka obchodu.

## Potom
1. Designér: `approved/`, dočištěná bible, `FEEL.md`, zbylé obrazovky (schvaluje manažer).
2. `PLAN.md` a arbitr. Známé body pro plán: načítání profilu dnes zahazuje výsledek s méně tahy, než je minimum desky, takže změna desek by zamkla úrovně (nutná migrace); reklama „+5 tahů“ závisí na limitu tahů; desku na výšku překlopit podle úhlopříčky.
3. Vlny balíčků podle plánu, kontrola celku, PR, CI.

## Průběh (10. 12., 23:05)
- WP-R hotový na `wp/rules` (a59d5b7): 100 úrovní, 0 z 92 triviálních. Běží review. 5 testů v `src/game/run.test.ts` čeká na sloučení s WP-S.
- WP-S na `wp/save` (6af139d): review Opus + Codex našlo blocker (nový klíč uložení) a 4 majory, opravuje vývojář na Opusu (pojistka). Pak sloučit oba balíčky do `release/redesign` najednou (release se pushem nasazuje jen po sloučení obou).
- Další: WP-F (README ř. 29 odkazuje na zrušený `--selection`, BRIEF §6 a §15 mluví o starých návodech 41/53/65, `moveLimit` smazat, e2e na nové úrovně).
- Brána vzhledu 2. kolo odeslaná (Sklo doporučené). Čeká se na výběr.
