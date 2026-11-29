# Stav projektu: 100 úrovní a nové překážky

Integrační větev: `release/hundred-levels` (z `main` 19caedf). Zatím bez commitu.

## Hotovo
- Průzkum kódu a podkladů (BRIEF, LOG, solver, uložení, layout).
- Arbitr rozhodl otázky 1–4 (bedna jako pohyblivá překážka, pole zůstává 5 × 4, úrovně 1–40 beze změny + 41–100 s rezervou 1, výuková deska s neverbálním zvýrazněním). Zapsáno v `docs/decisions/LOG.md` (otázka 1 zatím ne, protože ji Petrovo doplnění otevřelo znovu).

- Otázka 6 rozhodnuta: tabulky vzdáleností po deskách, dynamický import, minima v manifestu (LOG).
- Otázka 1 zapsána v LOG (bedna).
- Otázka 5, první kolo: arbitr zvolil A (bedna + přepínací magnet, nejvýše 2 na desku, polarita se mění jen po účinném tahu, odpuzování pruh vyhodnocuje od protějšího okraje, nic nevypadne; fáze 41–60 bedna, 61–80 přepínací magnet, 81–100 kombinace). Do LOG zatím nezapsáno, protože běží druhé kolo.

- Otázka 5 rozhodnuta (druhé kolo): bedna, přepínací magnet, spínač a brána. V LOG.
- PLAN.md schválen arbitrem (druhé kolo). V LOG.

- WP1 `engine` zkontrolován (PM kontroly, reviewer bez blocker/major) a mergnut do release (c499ac4). Codex nedostupný (limit do 3. 12. 2026) – druhý názor čeká.

- WP2 `campaign` zkontrolován (PM kontroly, reviewer 2 kola: major opraven, blocker měření desky 92 přesunut do WP3 podle LOG) a mergnut (a524131).

- WP3 `presentation` zkontrolován (PM kontroly, reviewer 3 kola, vizuální kontrola 2 kola, arbitr schválil obrazovky ve 2. kole) a mergnut (759b4f5). Na release: lint, typecheck, 63 unit, build, 95 e2e prošly.

## Běží
- Kontrola celku na `release/hundred-levels`: reviewer `main...release/hundred-levels`, QA napříč toky, vizuální kontrola. `.handoff/TASK.md` v hlavním worktree je z kritérií celku.

## Čeká
- Opravy z kontroly celku (větve `wp/release-<popis>`), PR do main, CI, REPORT.
- Codex nedostupný (limit do 3. 12. 2026) – druhý názor čeká, příkaz pro Petra bude v REPORT.
- Otevřené body: zaseknutý import tabulky bez časového limitu; opakování importu ověřené jen v Chromiu; výstup generátoru závisí na verzi Vite; test filtrů 42–100 volá kód generátoru; determinismus generátoru porovnává dva běhy; závěrečný souhrn ukazuje tahy poslední úrovně (starší chování); plné texty licence Lucide jen v repozitáři; ikona zámku na zakázaném tlačítku má sníženou průhlednost.
- Poučení: na subagenta nečekej koncem tahu. Použij čekací smyčku.
