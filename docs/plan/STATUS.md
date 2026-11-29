# Stav projektu: 100 úrovní a nové překážky

Integrační větev: `release/hundred-levels` (z `main` 19caedf). Zatím bez commitu.

## Hotovo
- Průzkum kódu a podkladů (BRIEF, LOG, solver, uložení, layout).
- Arbitr rozhodl otázky 1–4 (bedna jako pohyblivá překážka, pole zůstává 5 × 4, úrovně 1–40 beze změny + 41–100 s rezervou 1, výuková deska s neverbálním zvýrazněním). Zapsáno v `docs/decisions/LOG.md` (otázka 1 zatím ne, protože ji Petrovo doplnění otevřelo znovu).

## Běží
- Arbitr (agent `ac993aebd3beb1fc8`) rozhoduje otázku 5 (sada prvků: bedna, přepínací magnet, spínač a brána) a otázku 6 (dodání tabulek vzdáleností: soubory po deskách, výpočet ve workeru, nebo binární formát).

## Čeká
- `docs/plan/PLAN.md` podle rozhodnutí 5 a 6 a jeho schválení arbitrem.
- Navržené sekvenční balíčky (souběžně vždy jen 1 vývojář, balíčky na sobě závisí): WP1 pravidla, řešič, kódování stavu, uložení a dodání tabulek; WP2 generátor a manifest úrovní 41–100 včetně výukových desek, BRIEF §5, e2e průchod všech 100; WP3 vykreslení prvků, výuka, přístupnost, i18n, výběr 100 úrovní, schválení klíčové obrazovky.
- Kontrola celku, PR do `main`, zelené CI, `docs/plan/REPORT.md`.
