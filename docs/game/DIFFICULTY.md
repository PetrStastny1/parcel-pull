# Obtížnost úrovní

Soubor vytváří `node tools/solver/generate-difficulty.ts` z `src/levels/boards.json`. Ručně se neupravuje.

## Souhrn

Triviálních je **0 z 92** běžných úrovní (0,0 %), hranice je 18. Návodů je 8 a do podílu se nepočítají.

Triviální je úroveň, která má minimum menší než počet zásilek + 2 (od 10. úrovně + 3), nemá svůdný špatný tah, nebo ji hladový hráč dohraje aspoň v 100 z 200 pokusů. Hladový hráč volí doručení, pak přesun do pruhu doku, jinak náhodně, a nevrací se hned zpět. Nikdy nepoužije Zpět a skončí ve slepé cestě nebo po trojnásobku minima.

Průměry bez návodů:

| Svět | Úrovně | Minimum | Zásilky | Svůdné špatné tahy | Hladový hráč | Skóre | Zarážka |
|---:|---|---:|---:|---:|---:|---:|---:|
| 1 | 1–20 | 5,6 | 2,3 | 1,5 | 12,2 % | 13,1 | 11 / 15 |
| 2 | 21–40 | 7,0 | 2,5 | 1,9 | 0,4 % | 16,5 | 19 / 19 |
| 3 | 41–60 | 8,3 | 2,7 | 2,5 | 1,4 % | 17,7 | 16 / 19 |
| 4 | 61–80 | 9,3 | 2,9 | 2,4 | 0,2 % | 19,2 | 18 / 19 |
| 5 | 81–100 | 10,9 | 2,9 | 3,6 | 1,2 % | 21,5 | 20 / 20 |

Sloupce: *zarážka* říká, že každé nejkratší řešení potřebuje zastavit zásilku o jinou zásilku. *Svůdné špatné tahy* je počet tahů z poloh na nejkratších řešeních, které doručí zásilku nebo ji přivedou do pruhu jejího doku, a výhra pak už dosažitelná není. *Hladový hráč* je jeho úspěšnost. *Skóre* = minimum + zásilky + 4 × neúspěšnost hladového hráče + svůdné špatné tahy / 2 (nejvýš 4) + 2 za zarážku + společné posuny zásilek / 2 (nejvýš 2) − log₂(počet nejkratších řešení) / 2.

## Úrovně

| Úroveň | Svět | Zásilky | Prvky | Minimum | Nejkratší řešení | Zarážka | Svůdné špatné tahy | Hladový hráč | Skóre | Triviální |
|---:|---:|---:|---|---:|---:|---|---:|---:|---:|---|
| 1 | 1 | 1 | – | 1 | 1 | ne | 0 | 100,0 % | 2,0 | návod |
| 2 | 1 | 1 | – | 2 | 1 | ne | 0 | 100,0 % | 3,0 | návod |
| 3 | 1 | 2 | – | 3 | 2 | ne | 0 | 100,0 % | 4,5 | návod |
| 4 | 1 | 2 | – | 3 | 1 | ano | 0 | 100,0 % | 7,0 | návod |
| 5 | 1 | 2 | – | 3 | 2 | ano | 1 | 0,0 % | 11,0 | návod |
| 6 | 1 | 2 | – | 4 | 3 | ano | 1 | 0,0 % | 11,7 | ne |
| 7 | 1 | 2 | – | 4 | 3 | ano | 1 | 0,0 % | 11,7 | ne |
| 8 | 1 | 2 | – | 5 | 1 | ne | 2 | 0,0 % | 12,5 | ne |
| 9 | 1 | 2 | – | 5 | 1 | ne | 2 | 0,0 % | 12,5 | ne |
| 10 | 1 | 2 | – | 5 | 4 | ano | 1 | 0,0 % | 12,5 | ne |
| 11 | 1 | 2 | – | 5 | 4 | ano | 1 | 0,0 % | 12,5 | ne |
| 12 | 1 | 2 | – | 5 | 1 | ne | 2 | 0,0 % | 12,5 | ne |
| 13 | 1 | 3 | – | 6 | 6 | ano | 1 | 31,0 % | 13,5 | ne |
| 14 | 1 | 2 | – | 6 | 4 | ano | 1 | 0,0 % | 13,5 | ne |
| 15 | 1 | 3 | – | 6 | 7 | ano | 1 | 39,5 % | 13,5 | ne |
| 16 | 1 | 2 | – | 6 | 4 | ano | 1 | 0,0 % | 13,5 | ne |
| 17 | 1 | 3 | – | 6 | 8 | ne | 3 | 0,0 % | 13,5 | ne |
| 18 | 1 | 3 | – | 7 | 5 | ano | 2 | 47,0 % | 14,5 | ne |
| 19 | 1 | 2 | – | 7 | 3 | ano | 2 | 29,0 % | 14,5 | ne |
| 20 | 1 | 3 | – | 7 | 4 | ano | 1 | 36,5 % | 14,5 | ne |
| 21 | 2 | 1 | přepínací magnet | 3 | 1 | ne | 0 | 100,0 % | 4,0 | návod |
| 22 | 2 | 2 | přepínací magnet | 5 | 1 | ano | 2 | 0,0 % | 14,5 | ne |
| 23 | 2 | 2 | přepínací magnet | 6 | 4 | ano | 1 | 0,0 % | 14,5 | ne |
| 24 | 2 | 3 | přepínací magnet | 6 | 8 | ano | 3 | 0,0 % | 15,5 | ne |
| 25 | 2 | 2 | přepínací magnet | 6 | 2 | ano | 3 | 0,0 % | 15,5 | ne |
| 26 | 2 | 3 | přepínací magnet | 6 | 4 | ano | 1 | 0,0 % | 15,5 | ne |
| 27 | 2 | 2 | přepínací magnet | 6 | 1 | ano | 2 | 0,0 % | 15,5 | ne |
| 28 | 2 | 3 | přepínací magnet | 7 | 3 | ano | 2 | 0,0 % | 16,2 | ne |
| 29 | 2 | 2 | přepínací magnet | 7 | 4 | ano | 3 | 0,0 % | 16,5 | ne |
| 30 | 2 | 3 | přepínací magnet | 7 | 6 | ano | 2 | 0,0 % | 16,7 | ne |
| 31 | 2 | 2 | přepínací magnet | 7 | 2 | ano | 2 | 0,0 % | 16,5 | ne |
| 32 | 2 | 3 | přepínací magnet | 7 | 2 | ano | 2 | 0,0 % | 16,5 | ne |
| 33 | 2 | 3 | přepínací magnet | 7 | 4 | ano | 1 | 0,0 % | 17,0 | ne |
| 34 | 2 | 2 | přepínací magnet | 8 | 4 | ano | 3 | 0,0 % | 17,5 | ne |
| 35 | 2 | 3 | přepínací magnet | 8 | 3 | ano | 1 | 0,0 % | 17,7 | ne |
| 36 | 2 | 2 | přepínací magnet | 7 | 2 | ano | 2 | 0,0 % | 16,5 | ne |
| 37 | 2 | 3 | přepínací magnet | 8 | 6 | ano | 1 | 0,0 % | 17,2 | ne |
| 38 | 2 | 3 | přepínací magnet | 8 | 2 | ano | 2 | 8,0 % | 17,7 | ne |
| 39 | 2 | 3 | přepínací magnet | 8 | 2 | ano | 2 | 0,0 % | 18,0 | ne |
| 40 | 2 | 2 | přepínací magnet | 9 | 2 | ano | 2 | 0,0 % | 18,5 | ne |
| 41 | 3 | 1 | bedna | 3 | 1 | ne | 0 | 100,0 % | 4,0 | návod |
| 42 | 3 | 2 | bedna | 6 | 1 | ano | 3 | 0,0 % | 15,5 | ne |
| 43 | 3 | 3 | bedna, přepínací magnet | 7 | 2 | ne | 5 | 0,0 % | 16,5 | ne |
| 44 | 3 | 2 | bedna | 7 | 2 | ano | 4 | 0,0 % | 16,5 | ne |
| 45 | 3 | 2 | bedna, přepínací magnet | 7 | 4 | ano | 3 | 0,0 % | 16,5 | ne |
| 46 | 3 | 3 | bedna, přepínací magnet | 7 | 4 | ano | 1 | 0,0 % | 16,5 | ne |
| 47 | 3 | 3 | bedna | 8 | 4 | ano | 2 | 0,5 % | 17,5 | ne |
| 48 | 3 | 3 | bedna | 8 | 4 | ano | 1 | 0,0 % | 17,5 | ne |
| 49 | 3 | 3 | bedna | 8 | 4 | ano | 1 | 0,0 % | 17,5 | ne |
| 50 | 3 | 2 | bedna, přepínací magnet | 8 | 4 | ano | 3 | 0,0 % | 17,5 | ne |
| 51 | 3 | 3 | bedna, přepínací magnet | 8 | 4 | ano | 1 | 18,0 % | 16,3 | ne |
| 52 | 3 | 2 | bedna, přepínací magnet | 8 | 4 | ano | 1 | 0,0 % | 16,5 | ne |
| 53 | 3 | 3 | bedna | 9 | 4 | ano | 2 | 0,0 % | 18,5 | ne |
| 54 | 3 | 3 | bedna | 9 | 2 | ano | 1 | 0,0 % | 18,5 | ne |
| 55 | 3 | 3 | bedna | 9 | 5 | ano | 4 | 8,5 % | 18,5 | ne |
| 56 | 3 | 3 | bedna | 9 | 2 | ne | 4 | 0,0 % | 18,5 | ne |
| 57 | 3 | 3 | bedna | 9 | 8 | ano | 3 | 0,0 % | 18,5 | ne |
| 58 | 3 | 3 | bedna | 10 | 1 | ne | 3 | 0,0 % | 19,5 | ne |
| 59 | 3 | 3 | bedna, přepínací magnet | 10 | 8 | ano | 3 | 0,0 % | 19,5 | ne |
| 60 | 3 | 2 | bedna, přepínací magnet | 10 | 3 | ano | 3 | 0,0 % | 19,7 | ne |
| 61 | 4 | 1 | bedna, spínač a brána | 3 | 1 | ne | 0 | 100,0 % | 4,0 | návod |
| 62 | 4 | 3 | přepínací magnet, spínač a brána | 7 | 10 | ano | 4 | 0,0 % | 16,8 | ne |
| 63 | 4 | 3 | spínač a brána | 8 | 1 | ne | 4 | 0,0 % | 18,0 | ne |
| 64 | 4 | 2 | přepínací magnet, spínač a brána | 8 | 2 | ano | 3 | 0,0 % | 18,0 | ne |
| 65 | 4 | 3 | spínač a brána | 8 | 4 | ano | 2 | 0,0 % | 18,0 | ne |
| 66 | 4 | 3 | přepínací magnet, spínač a brána | 8 | 7 | ano | 3 | 0,0 % | 17,1 | ne |
| 67 | 4 | 2 | přepínací magnet, spínač a brána | 9 | 2 | ano | 3 | 0,0 % | 19,0 | ne |
| 68 | 4 | 3 | spínač a brána | 9 | 2 | ano | 2 | 0,0 % | 19,0 | ne |
| 69 | 4 | 3 | spínač a brána | 9 | 2 | ano | 1 | 0,0 % | 19,0 | ne |
| 70 | 4 | 3 | spínač a brána | 9 | 4 | ano | 3 | 0,0 % | 19,0 | ne |
| 71 | 4 | 3 | bedna, spínač a brána | 9 | 4 | ano | 2 | 2,5 % | 18,9 | ne |
| 72 | 4 | 3 | spínač a brána | 9 | 2 | ano | 3 | 0,0 % | 19,0 | ne |
| 73 | 4 | 3 | přepínací magnet, spínač a brána | 10 | 2 | ano | 2 | 0,0 % | 20,0 | ne |
| 74 | 4 | 3 | spínač a brána | 10 | 2 | ano | 3 | 0,0 % | 20,0 | ne |
| 75 | 4 | 3 | přepínací magnet, spínač a brána | 10 | 7 | ano | 2 | 0,0 % | 20,1 | ne |
| 76 | 4 | 3 | přepínací magnet, spínač a brána | 10 | 1 | ano | 1 | 2,0 % | 19,9 | ne |
| 77 | 4 | 3 | přepínací magnet, spínač a brána | 10 | 1 | ano | 2 | 0,0 % | 20,0 | ne |
| 78 | 4 | 3 | bedna, spínač a brána | 11 | 4 | ano | 3 | 0,0 % | 21,0 | ne |
| 79 | 4 | 3 | spínač a brána | 11 | 8 | ano | 1 | 0,0 % | 21,0 | ne |
| 80 | 4 | 3 | bedna, spínač a brána | 11 | 2 | ano | 1 | 0,0 % | 21,0 | ne |
| 81 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 8 | 8 | ano | 4 | 0,0 % | 18,5 | ne |
| 82 | 5 | 2 | bedna, přepínací magnet, spínač a brána | 9 | 3 | ano | 5 | 21,5 % | 18,8 | ne |
| 83 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 9 | 4 | ano | 4 | 0,0 % | 19,5 | ne |
| 84 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 9 | 1 | ano | 1 | 0,0 % | 19,5 | ne |
| 85 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 10 | 2 | ano | 2 | 0,0 % | 21,0 | ne |
| 86 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 10 | 2 | ano | 2 | 0,5 % | 20,5 | ne |
| 87 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 10 | 4 | ano | 2 | 0,0 % | 20,5 | ne |
| 88 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 10 | 1 | ano | 1 | 1,0 % | 20,5 | ne |
| 89 | 5 | 2 | bedna, přepínací magnet, spínač a brána | 11 | 4 | ano | 4 | 0,0 % | 21,0 | ne |
| 90 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 11 | 8 | ano | 9 | 0,0 % | 23,0 | ne |
| 91 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 11 | 8 | ano | 4 | 0,0 % | 21,5 | ne |
| 92 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 11 | 4 | ano | 3 | 0,0 % | 21,5 | ne |
| 93 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 12 | 8 | ano | 3 | 0,0 % | 21,5 | ne |
| 94 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 12 | 8 | ano | 3 | 0,5 % | 21,5 | ne |
| 95 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 12 | 8 | ano | 5 | 0,0 % | 22,5 | ne |
| 96 | 5 | 2 | bedna, přepínací magnet, spínač a brána | 12 | 4 | ano | 5 | 0,0 % | 22,5 | ne |
| 97 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 12 | 4 | ano | 4 | 0,0 % | 22,5 | ne |
| 98 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 13 | 4 | ano | 4 | 0,0 % | 24,5 | ne |
| 99 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 13 | 10 | ano | 7 | 0,0 % | 25,3 | ne |
| 100 | 5 | 3 | bedna, přepínací magnet, spínač a brána | 14 | 3 | ano | 1 | 0,0 % | 24,2 | ne |
