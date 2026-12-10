# Sklo (2. verze, podle vybraného konceptu)

**Myšlenka:** Skleněná deska leží v perleťovém světle. Po ní jezdí lesklé barevné bloky se symbolem, kolem hrany sedí kovové držáky: barevný se symbolem je cíl, bílý se šipkou je magnet. Sklo je klid, barva je hra, kov je pevný rám: držáky a zdi.

**Síla:** Tři materiály říkají bez návodu, co je co. Symbol s barvou je čitelný i pro barvoslepé, tečkovaná dráha ukáže tah předem. Vypadá jako prémiová hra, ne jako aplikace.

**Riziko:** Kovové držáky jsou na telefonu to nejdrobnější (57 px), na deskách s mnoha magnety jich bude kolem hrany hodně. Deska se renderuje zvlášť pro každý rozměr mřížky.

## Paleta

| Role | Hex | Kontrast |
|---|---|---|
| Inkoust | `#16173A` | na `#AED8FB` 11,5:1, na `#C3BCF8` 9,7:1 |
| Vedlejší text | `#45496F` | na `#AED8FB` 5,8:1, na `#C3BCF8` 4,9:1 |
| Hlavní akce | `#0F9E5E`–`#067A45`, text bílý 700, 20 px a víc | 3,5–5,4:1 |
| A kruh | `#1E3BFF` | bílý symbol 6,7:1 |
| B trojúhelník | `#FF8A00`, okraj symbolu `#B04700` | bílý symbol k okraji 5,6:1 |
| C kosočtverec | `#16C784`, okraj symbolu `#08734A` | bílý symbol k okraji 5,9:1 |
| Spínač a brána | `#F0508F` | jediná růžová ve hře |
| Pozadí | `#C3BCF8` → `#AED8FB` → `#B5EFDC` | mentol je jen v rohu, světlejší než pozadí Poki |

Bílá na samotné oranžové a zelené má jen asi 2,3:1, proto je pod symbolem vždy tmavší okraj téhož odstínu.

## Písmo

`system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans"`, nic se nepřibaluje. Logo, čísla a nadpis 750, prostrkání −3,5 až −5 %.

## Rozměry

- Pole `s`: 68 px na 390 × 844, 147 px na 1440 × 900. Rám `0,72 s`, držáky přesahují hranu nejvýš o `0,1 s`; celé ovládací pole má `s × 0,82 s`, tedy na telefonu 68 × 56 px.
- Dílek `0,84 s`, výška `0,44 s`, zaoblení `0,2 s`. Symbol `0,4 s`.
- Boční panel na počítači 236–300 px, v nízkém okně 180 px. Karta výsledku až 760 × 850 px, na telefonu celé okno bez 10 px.

## Materiál a světlo

- Měkké světlo zleva shora, stíny vpravo dolů, barevný dílek vrhá barevný stín. Pozadí (`pearl.webp`) je zároveň podklad při renderu, takže ho deska opravdu láme.
- Skleněné plochy jsou CSS přechod, světlá hrana a stín. Žádné rozostření za běhu, ani pod výsledkem.

## Pohyb

- Stisk 90 ms, návrat 280 ms pružinou. Tečky dráhy plynou ke směru, 500 ms na krok.
- Jízda 140 + 70 ms na pole, dosednutí s odrazem 6 % pole. Výjezd +220 ms, dok 600 ms svítí.
- Výhra: deska se rozsvítí (750 ms), karta vyjede 400 ms, hvězdy 700 ms po 160 ms, paprsky 1,2 s. Žádné konfety.

## Výroba grafiky

`render/pearl.py` (pozadí), `render/render.py` (Blender jako modul `bpy` 5.2.5, Cycles; `pip install bpy pillow numpy`). Do hry jdou jen hotové WebP, asi 0,6 MB. `Q=1` je plná kvalita, odevzdané je `Q=0.3`.

## Vzhledy do obchodu

Mění sklo zásilek a okének doků, barvy a symboly zůstávají: **Sklo** (základní), **Opál** (perleťové), **Led** (pískované), **Jantar** (teplé, s bublinkami), **Křemen** (broušené plošky), **Kov** (eloxovaný hliník), **Porcelán** (lesklá glazura), **Obsidián** (tmavé jádro, barevná hrana).

## Světy po 20 úrovních

Mění se jen světlo perleti a s ním barvy, které deska láme: Ráno (levandule a mentol), Poledne (nebeská a bílá), Západ (růžová a meruňka), Soumrak (šeříková a šedomodrá), Led (ledová a stříbrná).
