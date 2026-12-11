# Plán: předělávka Parcel Pull

Předchozí plán (100 úrovní) je v historii gitu.

## Cíl

Nový čistý, moderní a dospělý vzhled podle varianty vybrané na bráně vzhledu, hra na jedno klepnutí s celou jízdou, úrovně, které vyžadují plánování a nejdou prohrát, a odměny podle logického žánru. Hra má projít kontrolou kvality herních portálů.

## Akceptační kritéria celku

1. **Jízda:** klepnutí na magnet posune všechny kusy v pruhu co nejblíž k magnetu; zásilka u doku své barvy rovnou odjede a další jede za ní. Bedna, přepínací magnet, spínač a brána zůstávají. Přepínací magnet při odpuzování pošle kusy až na opačnou stranu.
2. **Bez prohry:** tahy nikdy nedojdou a rozhodují jen o hvězdách (minimum = 3, do +2 = 2, jinak 1). Ve slepé cestě se neotevře okno; zvýrazní se Zpět o tah a nápověda tam nic neúčtuje. „+5 tahů“ neexistuje.
3. **100 úrovní** z generátoru, každou hlídá test:
   - 1–5 návod (včetně zarážky a pasti); od 6. úrovně minimum ≥ počet zásilek + 2, od 10. úrovně ≥ počet zásilek + 3;
   - v každé pětici (1–5, 6–10, …) aspoň jedna úroveň, kde nejkratší řešení potřebuje zásilku jako zarážku;
   - od 6. úrovně v každé existuje svůdný špatný tah: z polohy na nejkratším řešení tah, který doručí zásilku nebo ji přivede do pruhu jejího doku, a přitom z výsledku už výhra dosažitelná není;
   - obtížnost roste: průměrné minimum pětic uvnitř světa neklesá (bez návodů) a průměr světa je vyšší než u předchozího;
   - první úroveň s každým novým prvkem je návod a každý prvek má v úrovni vliv; přepínací magnet je aspoň v polovině úrovní, kde je (bez návodu 21), součástí svůdného špatného tahu a je aspoň v 8 z 20 úrovní světů 41–60 a 61–80;
   - návodné úrovně 21, 41 a 61 mají minimum ≥ počet zásilek + 2, past ani hladového hráče mít nemusí; běžných úrovní je tedy 92 (6–100 bez 21, 41, 61).
   - Tabulka obtížnosti ze solveru je v `docs/game/DIFFICULTY.md` a v popisu PR. Minimum a svůdný tah splní všech 92 běžných úrovní; hladovým hráčem (definice v LOG) smí neprojít nejvýš 18. Při 19 a víc, když generátor prošel celý rozsah parametrů, se to zapíše do LOG a vrací se pohyb po jednom poli.
4. **Odměny:** 5 mincí za nově získanou hvězdu, nápověda za 20 mincí nebo video, zdvojení mincí z úrovně za video, obchod se vzhledy (8 položek, 0–500 mincí), ukazatel do dalšího vzhledu ve výsledku, vyplacené hvězdy evidované trvale (Nová hra je nevyplatí znovu), denní odměna a truhla beze změny. Pravidla portálů z `PORTALY-POZADAVKY.md` a `ODMENY.md` §4 (obyčejná možnost hlavní, jedna reklama = jedna odměna, bez reklam jde všechno dál, tlačítko bez efektu neexistuje).
5. **Uložení:** verze 5 s migrací. Hvězdy, odemčené úrovně, mince, truhly, denní řada, nápovědy a nastavení zůstanou; rozehraná deska se jednou zahodí. Obnova stránky ani druhá karta nic nepřipíše dvakrát.
6. **Vzhled:** všechny obrazovky odpovídají `docs/design/approved/`, `STYLE.md` a `FEEL.md` na 390 × 844 a 1440 × 900, bez přesahu na 568 × 320, 844 × 390, 821 × 462, 1366 × 768 a 1920 × 1080.
7. **Portály:** nový hráč je nejvýš jedno klepnutí od hry, návod jednou krátkou větou a rukou, cíle aspoň 44 px, EN a CS, bez síťových požadavků, plynulé na slabém zařízení.
8. Lint, typecheck, testy, build (web, crazygames, poki) a celá e2e sada projdou, CI je zelené.
9. PR do `main`, po zeleném CI nasazení na GitHub Pages ověřené podle nové verze, odkaz v předání.
10. Hotový balíček pro CrazyGames: složka k nahrání, obaly, dvě videa, text formuláře.

## Světy

| Úrovně | Obsah |
|---|---|
| 1–20 | základ: jízda, zarážka, past, zdi |
| 21–40 | přepínací magnet (21 návod) |
| 41–60 | bedna (41 návod), případně přepínací magnet |
| 61–80 | spínač a brána (61 návod), případně bedna nebo přepínací magnet |
| 81–100 | všechny prvky |

## Balíčky a vlny

| Balíček | Obsah | Hranice | Závisí na | Model |
|---|---|---|---|---|
| WP-R rules | Jízda v logice, řešič, generátor, 100 úrovní, tabulka obtížnosti, BRIEF §3, §5 | `src/game/logic`, `src/levels`, `tools/solver`, `tools/performance` (jen data), `docs/game` | – | opus (návrh generátoru) |
| WP-S save | Běh bez limitu, peněženka, katalog vzhledů, zdvojení, uložení v5 s migrací, BRIEF §7 | `src/game/run*`, `src/game/storage*`, nové `src/game/rewards*`, nutné volání v `main.ts` | – | sonnet, review opus + Codex |
| WP-F flow | Průběh hry: slepá cesta bez okna, nápověda a zdvojení za video, návod, e2e na nové úrovně | `src/main.ts`, `src/i18n`, `src/platform`, `e2e` | WP-R, WP-S | sonnet |
| WP-V* | Vzhled: herní obrazovka, výsledek, obchod, úvod, výběr úrovní, okna, pohyb (FEEL) | podle schváleného návrhu, rozdělí se po bráně vzhledu | brána vzhledu, WP-F | sonnet |
| WP-P package | Balíček pro CrazyGames: obaly, videa, texty | mimo `src` | kontrola celku | sonnet |

Vlna 1: WP-R a WP-S souběžně. Vlna 2: WP-F. Vlna 3: WP-V*. Pak kontrola celku (reviewer opus, QA, Codex, designér), PR, CI, balíček.

Každý worktree má vlastní `E2E_PORT` (nepoužívat 5180 ani 434xx). Sdílenou konfiguraci mění jen výslovně určený balíček.
