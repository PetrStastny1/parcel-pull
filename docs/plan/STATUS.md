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

- Kontrola celku hotová: reviewer, QA a vizuální kontrola bez blockerů a majorů. Opravný balíček `release-polish` (časový limit načtení, test rozpočtu, měření, dokumentace Retry) zkontrolován a mergnut.
- `docs/plan/REPORT.md` napsaný. Číslo PR a výsledek CI se doplní.

- PR #10 otevřený, CI zelené (aecb234). Hotovo, čeká na Petrovo schválení PR. Nemergovat.

- 30. 11. 2026: Petr potvrdil 4 body „k potvrzení“ („ok pokračuj“). Zapsáno v LOG a REPORT.
- 1. 12. 2026: ověřen WebKit (macOS) a Firefox (Linux, kontejner Playwright). Žádná chyba hry, výsledky a otevřené body jsou v REPORT. Doplněn popis Retry po poškozené odpovědi (BRIEF §14, API.md).

## Běží
- Nic. PR #10 má zelené CI na b820f52 (běhy 46547403983 a 46547411652).

## Čeká
- Codex (limit do 3. 12. 2026), Firefox na macOS, živé portály. Příkazy a podrobnosti jsou v REPORT.
- PR #10 mergne Petr sám. Nemergovat a nenasazovat.
