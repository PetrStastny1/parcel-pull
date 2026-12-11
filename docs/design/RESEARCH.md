# Průzkum žánru: logické posouvání a třídění podle barvy

Stav k 10. 12. 2026. Zdrojem faktů jsou stránky her na portálech a v App Store, hodnocení platí ke dni průzkumu. Řádky „Pro nás“ jsou vlastní úsudek. Stránky her nepopisují animace a zvuky podrobně, proto je neuvádíme jako fakt. Přebíráme principy, ne podobu. Starší průzkum mechaniky: `docs/game/RESEARCH.md`.

## Hry

**1. [Car Parking Jam](https://poki.com/en/g/car-parking-jam) (Poki, 4,3 z 84 811 hlasů)**
Přeplněné parkoviště: hráč vyjíždí auty ve správném pořadí. V mřížce logických her je stále vysoko (22. místo).
Pro nás: vozidlo samo říká, kam pojede. Dok jako náklaďák nebo dům s vjezdem je srozumitelnější než abstraktní značka.

**2. [Traffic Escape!](https://poki.com/en/g/traffic-escape) (Poki, 4,3 z 147 415 hlasů)**
Auto ukazuje směr předem, jedno klepnutí ho pošle. Občas přijde těžší úroveň „boss“.
Pro nás: šipka směru patří přímo na ovladač, ne do návodu. Úroveň 20, 40, … stojí za odlišení.

**3. [Tap Away Arrows](https://poki.com/en/g/tap-away-arrows) (Poki, listopad 2026, 4,1 z 906 hlasů)**
Klepnutím odlétají šipky z plochy. Mince, odemykané obrázky, tři druhy pomoci; portál hru teď zvýrazňuje.
Pro nás: jedno klepnutí, jeden viditelný následek. Uklízející se plocha je odměna sama o sobě.

**4. [Color Block Jam](https://apps.apple.com/us/app/color-block-jam/id6504332779) (iOS, 4,6 z asi 146 tisíc hodnocení)**
Nejbližší princip: blok se posune k bráně stejné barvy a zmizí. Hráči si stěžují na časový limit a drahou pomoc.
Pro nás: zmizení v cíli musí být vidět a slyšet. Nepřidávat časomíru, pomoc držet levnou.

**5. [Screw Jam Puzzle](https://poki.com/en/g/screw-jam-puzzle) (Poki, 4,4 z 22 748 hlasů)**
Barevné šrouby do krabic stejné barvy, z dokončených úrovní roste město.
Pro nás: cílová krabice, která se viditelně zaplní, je silnější než počítadlo. Postup ukazovat i mimo úroveň (světy po 20).

**6. [Hexa Stack](https://www.crazygames.com/game/hexa-stack) (CrazyGames, 8,3 z 12 876 hlasů)**
Stohy barevných dlaždic, které se samy spojí; stránka láká na uspokojivou odezvu a klidný vzhled. Hraje se na výšku i na počítači.
Pro nás: klid kolem, sytá barva a hmota jen u herních věcí. Na počítači nenechat prázdné boky.

**7. Arrow Escape (CrazyGames, 9,3 z 2 673 hlasů podle `TRH-2026-12.md`)**
Pořadí odletu šipek na čisté ploše s minimem ovládacích prvků.
Pro nás: deska má být největší prvek a ovládání kolem ní jen pár velkých tlačítek.

**8. Block Out (mobil, 28,9 mil. stažení podle `TRH-2026-12.md`)**
Sunutí bloků k bránám stejné barvy, hmatatelný plastový vzhled.
Pro nás: světlý „hračkový“ materiál je dnes běžné očekávání žánru, tmavý technický vzhled z něj vybočuje.

**Co portály ukazují nahoře.** [Poki Puzzle](https://poki.com/en/puzzle): Blocky Blast Puzzle, mahjong, sudoku, Goods Master, Nuts and Bolts; zvýrazněné mimo jiné Tap Away Arrows. [CrazyGames Puzzle](https://www.crazygames.com/c/puzzle): mahjong, Piece of Cake, Color Tap, Hexa Stack, Screw Out. Převládá jedno barevné pravidlo a hmatatelné předměty.

## Závěry pro Parcel Pull

1. **Cíl je předmět, ne značka.** Dok je věc, do které zásilka zajede a zůstane v ní vidět. Barva stačí, symboly netřeba.
2. **Směr je na ovladači.** Každý magnet nese velkou šipku; stisk i najetí zvýrazní celý pruh, aby hráč viděl, co se pohne.
3. **Deska zabírá většinu okna.** Na telefonu se překlopí podle úhlopříčky, na počítači jsou panely jen po stranách.
4. **Sytá barva jen tam, kde se hraje.** Okolí je světlé, klidné a jemné; tři barvy zásilek se liší i světlostí.
5. **Hmota místo formuláře.** Tlačítka mají spodní hranu a stisknou se, karty jsou plné, žádné šedé obdélníky.
6. **Každý tah má následek do 100 ms** (stisk, pruh, stopa, dosednutí) a doručení je malá oslava.
7. **Výsledek slaví.** Velké hvězdy, jedna hlavní akce, odměna s ukazatelem do další a nic navíc k odklikání.
8. **Vývoj je vidět.** Světy po 20 úrovních mění okolí, ne pravidla; žádná časomíra, pomoc za 20 mincí.
