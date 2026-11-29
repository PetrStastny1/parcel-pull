# Stav projektu: 100 úrovní a nové překážky

Integrační větev: `release/hundred-levels` (z `main` 19caedf). Zatím bez commitu.

## Hotovo
- Průzkum kódu a podkladů (BRIEF, LOG, solver, uložení, layout).
- Arbitr rozhodl otázky 1–4 (bedna jako pohyblivá překážka, pole zůstává 5 × 4, úrovně 1–40 beze změny + 41–100 s rezervou 1, výuková deska s neverbálním zvýrazněním). Zapsáno v `docs/decisions/LOG.md` (otázka 1 zatím ne, protože ji Petrovo doplnění otevřelo znovu).

- Otázka 6 rozhodnuta: tabulky vzdáleností po deskách, dynamický import, minima v manifestu (LOG).
- Otázka 1 zapsána v LOG (bedna).
- Otázka 5, první kolo: arbitr zvolil A (bedna + přepínací magnet, nejvýše 2 na desku, polarita se mění jen po účinném tahu, odpuzování pruh vyhodnocuje od protějšího okraje, nic nevypadne; fáze 41–60 bedna, 61–80 přepínací magnet, 81–100 kombinace). Do LOG zatím nezapsáno, protože běží druhé kolo.

## Běží
- Otázka 5, druhé kolo: arbitr (agent `ac993aebd3beb1fc8`) přehodnocuje A proti B (+ spínač a brána nebo jiný vlastní prvek), protože koordinátor zdůraznil, že Petr chce i vlastní nápady. Pokud odpověď nepřijde, spusť arbitra znovu s otázkou 5 (varianty A/B, viz LOG a tento soubor).
- Poučení pro navazující běh: na odpověď subagenta nečekej textovou odpovědí, která končí tah (prostředí pak běh ukončí). Mezitím pracuj na plánu.

## Čeká
- `docs/plan/PLAN.md` podle rozhodnutí 5 a 6 a jeho schválení arbitrem.
- Navržené sekvenční balíčky (souběžně vždy jen 1 vývojář, balíčky na sobě závisí): WP1 pravidla, řešič, kódování stavu, uložení a dodání tabulek; WP2 generátor a manifest úrovní 41–100 včetně výukových desek, BRIEF §5, e2e průchod všech 100; WP3 vykreslení prvků, výuka, přístupnost, i18n, výběr 100 úrovní, schválení klíčové obrazovky.
- Kontrola celku, PR do `main`, zelené CI, `docs/plan/REPORT.md`.
