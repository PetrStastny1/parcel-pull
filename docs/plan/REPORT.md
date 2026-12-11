# Předání: předělávka vzhledu, pravidel a odměn

Stav předchozí verze (100 úrovní na posun po jednom poli) je v historii gitu. Výsledky CI a nasazení jsou v pull requestu.

## K potvrzení

Podrobně v [LOG](../decisions/LOG.md), záznamy z 10. a 11. 12. 2026.

1. **Triviální úroveň:** posuzuje se 92 běžných úrovní bez návodů; podle této definice vychází 0 z 92. Návody nových prvků jsou úrovně 21, 41 a 61.
2. **Pořadí prvků a světy po 20 úrovních:** základ, přepínací magnet (od 21), bedna (od 41), spínač s bránou (od 61), vše (od 81). Názvy Ráno, Poledne, Západ, Soumrak, Mráz.
3. **Série výher:** vynuluje ji jen Opustit rozehranou úroveň a Nová hra.
4. **Průběh hry:** truhla je vlastní karta po výhře, koupený vzhled se rovnou nasadí, Nová hra je v Nastavení, nový hráč jde rovnou do úrovně 1.
5. **Obaly pro portály:** výrazné fialové, i když má hra světlý sklad.

## Co se změnilo

- **Pravidla:** jedno klepnutí na magnet je celá jízda. Tahy nedojdou, rozhodují jen o hvězdách. Ve slepé cestě hra zvýrazní Zpět o tah.
- **Úrovně:** 100 nových, všechny vyžadují plánování. Tabulka: [DIFFICULTY.md](../game/DIFFICULTY.md).
- **Odměny:** mince za hvězdy, nápověda za 20 mincí nebo video, zdvojení mincí za video, obchod se vzhledy, truhla, denní odměna, série.
- **Vzhled:** Sklo s prostředím skladu, lesklé 3D kostky, magnety jako fyzická tlačítka, herní HUD bez levého panelu. Bible [STYLE](../design/STYLE.md) a [FEEL](../design/FEEL.md).
- **Uložení:** verze 5 s převodem starého postupu.

## Akceptační kritéria

| Kritérium | Jak ověřeno | Výsledek |
|---|---|---|
| 1 Jízda | `src/game/logic` testy, e2e desky, QA | splněno |
| 2 Bez prohry | e2e, QA | splněno |
| 3 100 úrovní | testy úrovní, DIFFICULTY.md (0 z 92 triviálních) | splněno |
| 4 Odměny | e2e, QA, Codex | splněno; obchod má 9 položek včetně výchozích |
| 5 Uložení v5 | testy převodu, dvě karty, QA, Codex | splněno |
| 6 Vzhled | kontrola buildu designérem na 7 rozměrech | splněno, zbývají minory níže |
| 7 Portály | e2e, měření prvního stažení 296 kB, hratelné za 1,84 s | splněno; slabý Chromebook neověřen |
| 8 Lint, testy, buildy, e2e | CI pull requestu | viz PR |
| 9 PR a Pages | viz PR | viz PR |
| 10 Balíček CrazyGames | `parcel-pull-balicky/` vedle repozitáře | vzniká z `main` po merge |

## Kontroly

- Reviewer (Opus): celek i diff oprav, bez otevřeného blockeru a majoru.
- QA (Sonnet): celé toky, bez blockeru a majoru.
- Druhý názor (Codex): uložení, průběh hry a celek (3×); nálezy opravené, nebo odmítnuté s důvodem v LOG.
- Designér (Opus): build proti bibli, jediný major (úvod na telefonu) opravený a ověřený.

## Neověřeno

Skutečná SDK portálů a reklamy, Safari a fyzický telefon, Firefox, slabý Chromebook, zvuk poslechem, přiměřenost úrovní 6–10 pro lidi.

## Otevřené body (minor)

- Hvězda v pilulce závěru kampaně je starý obrázek (úpravu `won.ts` zamítl systém oprávnění).
- Kruh u Kroku zpět se ve slepé cestě ukáže hned při rozjezdu, ne po dojetí.
- Okno nápovědy s ≥ 20 mincemi nemá po neúspěšném videu Pokračovat.
- Nápovědy jdou po Nové hře získat znovu (strop 3).
- Zastaralý úvod ve druhé kartě; návrat staré karty bez hlášky.
- Jazyk se nebere z CrazyGames SDK.
- Denní odměna: „načtení zůstatku 600 ms“ z FEEL chybí.
- Pauza 60 s mezi videi běží od žádosti o video, ne od konce.
- Brána a spínač mají starší render; `approved/` neukazuje nejnovější barvy polí.
- Hudba menu 1,5 MB se stahuje po Domů.
- Mezery v testech: `hall.spec`, dvě karty přes `writeProgress`, prvky světa 61–80.

## Na později

Vzhled „Noční sklad“ jako nejdražší položka obchodu, „vláček“ (víc zásilek od barvy).
