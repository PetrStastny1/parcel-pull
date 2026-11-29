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

## Běží
- WP1 `engine`: worktree `.worktrees/engine`, větev `wp/engine`, zadání `.worktrees/engine/.handoff/TASK.md`, port 43301.

## Čeká
- WP2 `campaign` (po WP1), WP3 `presentation` (po WP2), kontrola celku, PR, CI, REPORT.
- Poučení: na subagenta nečekej koncem tahu, prostředí běh ukončí. Agent se volá synchronně a jeho zpráva přijde při dalším volání nástroje.
