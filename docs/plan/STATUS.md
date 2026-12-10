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

## Čeká
- Brána vzhledu: výběr varianty. Do té doby žádný balíček, který mění vzhled.

## Potom
1. Designér: `approved/`, dočištěná bible, `FEEL.md`, zbylé obrazovky (schvaluje manažer).
2. `PLAN.md` a arbitr. Známé body pro plán: načítání profilu dnes zahazuje výsledek s méně tahy, než je minimum desky, takže změna desek by zamkla úrovně (nutná migrace); reklama „+5 tahů“ závisí na limitu tahů; desku na výšku překlopit podle úhlopříčky.
3. Vlny balíčků podle plánu, kontrola celku, PR, CI.
