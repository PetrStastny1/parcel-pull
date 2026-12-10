# Ověření mechaniky

Průchod ručními návody a výsledky hledání úrovní. Konkrétní desky jsou v `src/levels/boards.json`, pravidla v §3 a §5 [zadání](BRIEF.md), obtížnost každé úrovně v [DIFFICULTY](DIFFICULTY.md). Souřadnice se čtou jako sloupec a řádek od 1.

## Návody

| Úroveň | Minimum | Nejkratších řešení | Průchod a pozorovaný následek |
|---|---:|---:|---|
| 1 | 1 | 1 | `W1A` přitáhne A přes dvě pole a rovnou ji doručí. |
| 2 | 2 | 1 | `W1` odveze A na (1,1) do pruhu jižního doku, `S1A` ji doručí. |
| 3 | 3 | 2 | `W1` odveze A na (1,1). V jejím sloupci dole stojí B a drží dok A. `E3B` doručí B, `S1A` doručí A. `E3B` může být i první. |
| 4 | 3 | 1 | `W1` přitáhne A k B, A se zastaví na (2,1) nad svým dokem. `S2A` ji doručí, `E1B` doručí B. Když hráč začne `E1B`, A zastaví B před dokem a `W1` je vrátí, takže se nedá zaseknout. |
| 5 | 3 | 2 | `E3` přitáhne A k B na (3,3), `N3A` ji doručí a `N4B` doručí B. Svůdné `N4B` na začátku doručí B, A pak nemá o co zastavit a do třetího sloupce se nedostane. Pomůže Undo nebo Restart. |
| 21 | 3 | 1 | `W1T` přitáhne A na (1,1) a přepne se, druhý `W1T` ji odpudí na (5,1) a `S5A` ji doručí. Bez přepínacího magnetu řešení není. |
| 41 | 3 | 1 | `N4` zvedne A do prvního řádku, `W1` přitáhne bednu na (1,1) a A k ní na (2,1), `S2A` ji doručí. Bez bedny A dojede až na kraj a řešení není. |
| 61 | 3 | 1 | `W1A` na začátku nic neudělá, brána je zavřená. `E2` odveze bednu na (4,2), `S4` ji spustí na spínač a `W1A` přitáhne A otevřenou branou do doku. |

## Výsledky hledání úrovní

Každý svět má 4 000 000 pokusů. Kandidát splnil všechny filtry z §5, včetně podmínky, že není triviální.

| Svět | Kandidátů | Z toho přepínací magnet jako past | Rozsah minim |
|---|---:|---:|---:|
| 1 | 5 318 | – | 4–7 |
| 2 | 3 123 | 29 | 5–9 |
| 3 | 3 101 | 29 | 5–10 |
| 4 | 1 036 | 14 | 5–11 |
| 5 | 1 352 | 32 | 5–14 |

Nejvzácnější je přepínací magnet jako svůdný špatný tah, proto je takových úrovní 30 z 55 a ne víc. Méně než 0,2 % pokusů dá použitelnou desku, proto jich je tolik.
