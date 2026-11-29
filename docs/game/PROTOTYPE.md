# Ověření mechaniky · 24. listopadu 2026

Dočasný řešič v Pythonu prohledal stavy po vrstvách. Stav je rozmístění zbývajících krabic, hrany jsou pouze účinné aktivace magnetů. Zpracování od kraje umožňuje vstup do právě uvolněného pole. U každého stavu se sčítají všechny cesty dosažené v jeho minimální vzdálenosti od startu. Prázdný stav je výhra. Uvedená řešení jsou nejkratší a shodují se s výběrem podle pořadí akcí z briefu. Konkrétní data jsou v §5 [zadání](BRIEF.md).

| Úroveň | Minimum | Počet nejkratších řešení | Jeden nejkratší průchod |
|---|---:|---:|---|
| 1 | 2 | 1 | W1A W1A |
| 2 | 3 | 1 | W1 S1A S1A |
| 3 | 6 | 3 | E3B N3A N3A N3A E3B E3B |
| 4 | 7 | 1 | W1 S2A E1 S2A S2A E3B E3B |
| 5 | 8 | 1 | W2 N1A W2 N1A E1B E1B E1B E1B |
| 6 | 9 | 3 | E1B W3 N1 N1 E1B N3A E1B E1B E1B |
| 7 | 11 | 8 | N4 E1 S3 S3 W3 W3 N1A N1A W3 N1A W2B |
| 8 | 10 | 4 | N1 E1 S2A S2A W1 S2A S2A E3B E3B E3B |
| 9 | 11 | 1 | W3 N1A N1A N1A E1 E1 S3 S3 W3 S2B S2B |
| 10 | 12 | 3 | S4 S4 W4 W4 N1A W4 N1A N1A E2 N2B N2B W1C |
| 11 | 14 | 6 | S3 E3 E3 W4B S3 W4B N1A S3 W4B W4B N1A N1A N1A W1C |
| 12 | 15 | 1 | W2 W2 N1C N1C E1 N3A E1 E1 S4 S4 S4 W4B W4B W4B W4B |

V tabulkách níže se souřadnice čtou jako sloupec a řádek od 1. Možnosti zahrnují všechny účinné magnety, které by hráč mohl zvolit v daném stavu, vedle nezapočítaných pulzů ostatních magnetů. Celkový počet sekvencí s opakováním může být kvůli cyklům neomezený. Počítáme pouze nejkratší.

## Úroveň 1 · Doručení

| Vidí | Účinné možnosti | Volba a pozorovaný následek |
|---|---|---|
| A(2,1) v pruhu doku | W1A | W1A přitáhne A na (1,1). |
| A(1,1) na kraji | W1A | W1A doručí A, protože její symbol odpovídá doku. |

## Úroveň 2 · Odbočení

| Vidí | Účinné možnosti | Volba a pozorovaný následek |
|---|---|---|
| A(2,1) mimo cílový sloupec | W1 | W1 přesune A na (1,1) do pruhu jižního doku. |
| A(1,1) podél jediného cílového sloupce | S1A | S1A přitáhne A na (1,2). |
| A(1,2) na kraji | S1A | S1A doručí A. |

## Úroveň 3 · Otevření pruhu pro druhou krabici

| Vidí | Účinné možnosti | Volba a pozorovaný následek |
|---|---|---|
| A(2,3), B(1,3) vedle sebe | E3B, N2 | E3B přitáhne obě do A(3,3), B(2,3) a srovná A se severním dokem. N2 by A stáhl do sousedního sloupce a přidal tahy. |
| A(3,3) u cizího doku, B(2,3) za ní | N3A, N2 | N3A vytáhne A na (3,2) a otevře dráhu B. N2 by odtud stáhl B do druhého řádku a zpět ji nedostane žádný jižní magnet. V tomto stavu nastane Route blocked a Undo obnoví možnost doručení. |
| A(3,2), B(2,3) | N3A, E3B, N2 | N3A přitáhne A k vlastnímu doku na (3,1). E3B už může pohnout B, proto existují různé stejně krátké průchody. |
| A(3,1), B(2,3) | N3A, E3B, N2 | N3A doručí A. Zbývá B v dolním pruhu. |
| B(2,3) | E3B, N2 | E3B přitáhne B do (3,3). N2 by ji odvedl z řádku cílového doku. |
| B(3,3) | N3A, E3B | E3B doručí B. N3A by ji stáhl ze správného kraje. |

## Úroveň 4 · Načasování společného tahu

| Vidí | Účinné možnosti | Volba a pozorovaný následek |
|---|---|---|
| A(3,1), B(1,1) | E1, W1 | W1 přitáhne A na (2,1) do cílového sloupce, B zůstane na levém kraji. E1 by posunulo B do (2,1), kam potřebuje nejprve vstoupit A. Z tohoto startu by přibyly tahy. |
| A(2,1), B(1,1) | S2A, E1 | S2A stáhne A na (2,2) a uvolní střed horního řádku pro B. |
| A(2,2), B(1,1) | S2A, E1, E2 | E1 přitáhne B do (2,1), kde ji vezme stejný magnet jako A. |
| A(2,2), B(2,1) | S2A, E1, E2, W1 | S2A posune A na (2,3), B na (2,2). Vodorovný tah by jejich společný pruh rozpojil. |
| A(2,3), B(2,2) | S2A, E3B, E2 | S2A doručí A a stáhne B na (2,3) do cílového řádku B. |
| B(2,3) | E3B | E3B přitáhne B na (3,3). |
| B(3,3) | E3B | E3B doručí B. |

## Úroveň 5 · Objížďka od doku

| Vidí | Účinné možnosti | Volba a pozorovaný následek |
|---|---|---|
| A(2,2), B(3,2) | E2, W2 | W2 přitáhne A na (1,2), B na (2,2). B se vodorovně vzdálí doku E1B, protože do horního řádku ji dostane pouze N1A. |
| A(1,2), B(2,2) | N1A, E2 | N1A přesune A na (1,1) a otevře levý kraj druhého řádku. |
| A(1,1), B(2,2) | N1A, E1B, E2, W2 | W2 navede B do sloupce A. Okamžité doručení A by stálo dodatečný tah pro B, protože by nešlo spojit doručení a přesun. |
| A(1,1), B(1,2) | N1A, E1B, E2 | N1A doručí A a současně posune B do (1,1). |
| B(1,1) | E1B | E1B přitáhne B na (2,1), na začátek volné trasy. |
| B(2,1) | E1B, W1 | E1B přitáhne B na (3,1). W1 změnu obrátí. |
| B(3,1) | E1B, W1 | E1B přitáhne B na (4,1). W1 zvětší vzdálenost k doku. |
| B(4,1) | E1B, W1 | E1B doručí B. |

Úrovně 3–5 ukazují různé typy plánování. Ve třetí je třeba zvednout A z cesty B. Ve čtvrté rozhoduje načasování zařazení B do společného sloupce. V páté vede jediná nejkratší trasa B nejprve pryč od vlastního doku a využije doručení A jako součást jejího přesunu. Hratelnost těchto rozhodnutí ještě patří do testu s lidmi.

Dočasná kontrola generátoru použila přesné seedy a filtry z §5. Každou fázi ukončila, jakmile měla počet kandidátů potřebný pro její část kampaně. Počítala pouze desky unikátní vůči prvním 12 a předchozím kandidátům ve vzorku.

| Rozsah | Seed | Unikátní kandidáti | Pokus, ve kterém se našel poslední uvedený kandidát |
|---|---:|---:|---:|
| 13–16 | 172721 | 4 | 895 |
| 17–28 | 172722 | 12 | 6528 |
| 29–40 | 172723 | 12 | 12978 |

Vzorek ověřuje, že kombinace pravidel a limitů může dát 28 dalších řešitelných desek. Finální výběr a ladění obtížnosti zůstávají součástí stavby.

## Obtížné úrovně 13–15

Pro rozšíření prototypu se vybraly desky s nejvyšším minimem z nejtěžší fáze. Při shodě rozhodlo pořadí přijetí. Ze standardních 50 000 pokusů pro seed 172723 vyšla jedna deska s minimem alespoň 20 tahů. Po pokračování téhož proudu do 250 000 pokusů prošlo všemi filtry 150 unikátních kandidátů, z nich 17 s minimem alespoň 20 tahů.

| Úroveň | Pokus | Minimum tahů | Počet nejkratších řešení |
|---|---:|---:|---:|
| 13 | 28 061 | 22 | 4 |
| 14 | 234 011 | 22 | 20 |
| 15 | 51 188 | 21 | 29 |

Výběr včetně konkrétních řešení vypíše `node tools/solver/generate-hard.ts`. Tabulky dosažitelných stavů pro hru vytváří `node tools/solver/generate.ts`.

## Kurátorský výběr pro kampaň 40 úrovní

Standardní průchody podle §5 daly 100, 99 a 34 unikátních kandidátů. První fáze skončila po 32 296 pokusech, další dvě po 50 000. Výběr má rostoucí minima od 15 do 22. V každé fázi je při stejném minimu uvedena dříve deska s více nejkratšími řešeními.

| Úrovně | Seed | Vybrané pokusy v pořadí kampaně |
|---|---:|---|
| 13–16 | 172721 | 6152, 13454, 21810, 18249 |
| 17–28 | 172722 | 2223, 42661, 10369, 9892, 38851, 20509, 23880, 16012, 31080, 29350, 48597, 24612 |
| 29–40 | 172723 | 39349, 6654, 37841, 13183, 15498, 112, 48093, 3432, 41337, 51188, 234011, 28061 |

V kampani jsou všechny možné posloupnosti tří doručení. Úroveň 20 střídá osu tahu čtyřikrát a využívá dlouhé tahy do krajních pruhů. Úroveň 24 mění osu třináctkrát a šestkrát posune zároveň více krabic, které zůstanou na desce. Úroveň 26 spojuje sedm společných tahů s opakovaným využitím jižního a východního okraje. Úroveň 36 používá sedm společných posunů a opakovaně se vrací k severnímu doku.

Dosavadní těžké desky se přesunuly z úrovně 15 na 38, ze 14 na 39 a ze 13 na 40. Pokusy 51 188 a 234 011 pocházejí ze zdokumentovaného rozšířeného losování prototypu a v kampani mají stejnou desku i doky. Všechny tři znovu prošly filtry závěrečné fáze a kontrolou shody při otočení, zrcadlení a přejmenování symbolů.

Průchod kandidátů lze zopakovat příkazem `node tools/solver/generate-campaign.ts`. Varianta `--selection` vypíše 28 vybraných desek v pořadí kampaně, včetně přesunu starých ID, nejkratších řešení a údajů o původu.

## Úrovně 41–100

Generátor podle BRIEF §5 dal ve fázích 42–52, 54–64 a 66–76 po 100 kandidátech (po 53 945, 121 446 a 113 328 pokusech) a ve fázích 77–88 a 89–100 63 a 30 kandidátů za 200 000 pokusů. Kandidáti s tabulkou nad 100 kB gzip po sestavení Vite se vyřadili. Výukové desky 41, 53 a 65 jsou ruční. U ostatních je uveden seed fáze a pokus.

Kurátor vybral pro každé cílové minimum fáze kandidáta s nejmenším počtem nejkratších řešení, při shodě dřívější pokus. Ve fázích 54–64 a 66–76 střídá desky s bednou a bez ní, ve fázi 77–88 má každá dvojice prvků čtyři desky. Fáze 89–100 bere nejtěžší kandidáty, aby medián minima (25,5) nebyl nižší než ve fázi 77–88 (23).

| Úroveň | Nové prvky | Krabice | Minimum | Nejkratší řešení | Tabulka gzip, zdroj (kB) | Tabulka gzip, build (kB) | Seed / pokus |
|---|---|---:|---:|---:|---:|---:|---|
| 41 | bedna | 1 | 4 | 1 | 0,1 | 0,1 | ruční |
| 42 | bedna | 2 | 15 | 1 | 9,9 | 15,1 | 410042 / 15 050 |
| 43 | bedna | 3 | 16 | 1 | 73,6 | 92,2 | 410042 / 24 897 |
| 44 | bedna | 2 | 17 | 2 | 14,7 | 21,8 | 410042 / 32 763 |
| 45 | bedna | 3 | 18 | 12 | 43,9 | 67,4 | 410042 / 33 267 |
| 46 | bedna | 3 | 19 | 1 | 1,3 | 1,3 | 410042 / 9 031 |
| 47 | bedna | 3 | 19 | 13 | 67,1 | 95,0 | 410042 / 23 466 |
| 48 | bedna | 3 | 20 | 6 | 45,6 | 54,4 | 410042 / 39 766 |
| 49 | bedna | 2 | 20 | 35 | 9,5 | 14,9 | 410042 / 39 853 |
| 50 | bedna | 2 | 21 | 38 | 4,4 | 6,3 | 410042 / 16 807 |
| 51 | bedna | 2 | 22 | 92 | 20,3 | 30,0 | 410042 / 41 701 |
| 52 | bedna | 3 | 22 | 196 | 42,0 | 49,8 | 410042 / 20 959 |
| 53 | přepínací magnet | 2 | 4 | 1 | 0,1 | 0,1 | ruční |
| 54 | přepínací magnet | 2 | 17 | 7 | 0,9 | 1,0 | 410054 / 2 983 |
| 55 | bedna, přepínací magnet | 3 | 18 | 7 | 3,5 | 4,4 | 410054 / 33 403 |
| 56 | přepínací magnet | 3 | 19 | 4 | 37,8 | 43,2 | 410054 / 68 684 |
| 57 | bedna, přepínací magnet | 2 | 19 | 20 | 3,4 | 3,6 | 410054 / 102 826 |
| 58 | přepínací magnet | 3 | 20 | 210 | 6,4 | 6,9 | 410054 / 14 269 |
| 59 | bedna, 2× přepínací magnet | 2 | 21 | 18 | 13,2 | 27,5 | 410054 / 76 981 |
| 60 | přepínací magnet | 2 | 21 | 32 | 1,7 | 1,9 | 410054 / 64 796 |
| 61 | bedna, přepínací magnet | 2 | 22 | 6 | 0,7 | 1,3 | 410054 / 53 355 |
| 62 | bedna, přepínací magnet | 2 | 23 | 90 | 3,7 | 4,5 | 410054 / 91 661 |
| 63 | bedna, 2× přepínací magnet | 2 | 23 | 96 | 21,8 | 41,9 | 410054 / 109 739 |
| 64 | 2× přepínací magnet | 3 | 24 | 19 | 4,3 | 8,2 | 410054 / 35 981 |
| 65 | spínač a brána | 2 | 4 | 1 | 0,1 | 0,1 | ruční |
| 66 | spínač a brána | 2 | 17 | 1 | 0,4 | 0,4 | 410066 / 63 682 |
| 67 | bedna, spínač a brána | 3 | 18 | 1 | 2,3 | 2,8 | 410066 / 66 826 |
| 68 | spínač a brána | 3 | 19 | 9 | 15,7 | 20,5 | 410066 / 85 786 |
| 69 | bedna, spínač a brána | 3 | 20 | 160 | 58,9 | 90,1 | 410066 / 57 338 |
| 70 | spínač a brána | 3 | 20 | 20 | 0,5 | 0,9 | 410066 / 27 686 |
| 71 | bedna, spínač a brána | 2 | 21 | 22 | 12,2 | 18,9 | 410066 / 27 530 |
| 72 | spínač a brána | 2 | 21 | 8 | 0,7 | 0,9 | 410066 / 38 640 |
| 73 | bedna, spínač a brána | 3 | 22 | 5 | 53,6 | 80,0 | 410066 / 14 590 |
| 74 | spínač a brána | 3 | 23 | 10 | 11,0 | 13,0 | 410066 / 39 842 |
| 75 | bedna, spínač a brána | 3 | 24 | 36 | 64,5 | 79,4 | 410066 / 13 054 |
| 76 | spínač a brána | 2 | 24 | 15 | 0,8 | 1,0 | 410066 / 40 545 |
| 77 | bedna, spínač a brána | 2 | 20 | 18 | 13,6 | 17,4 | 410077 / 118 190 |
| 78 | bedna, přepínací magnet | 3 | 21 | 15 | 52,9 | 64,5 | 410077 / 120 030 |
| 79 | 2× přepínací magnet, spínač a brána | 2 | 21 | 24 | 1,3 | 1,9 | 410077 / 120 561 |
| 80 | bedna, spínač a brána | 2 | 21 | 30 | 14,5 | 21,7 | 410077 / 37 029 |
| 81 | bedna, 2× přepínací magnet | 2 | 22 | 2 | 23,1 | 44,6 | 410077 / 195 420 |
| 82 | přepínací magnet, spínač a brána | 3 | 22 | 50 | 10,1 | 11,6 | 410077 / 101 579 |
| 83 | bedna, přepínací magnet | 3 | 24 | 44 | 6,4 | 6,4 | 410077 / 80 688 |
| 84 | přepínací magnet, spínač a brána | 2 | 24 | 20 | 1,3 | 1,3 | 410077 / 121 707 |
| 85 | bedna, spínač a brána | 2 | 24 | 1 | 10,1 | 15,1 | 410077 / 29 182 |
| 86 | bedna, přepínací magnet | 2 | 25 | 3 | 2,4 | 3,7 | 410077 / 63 102 |
| 87 | přepínací magnet, spínač a brána | 2 | 25 | 2 | 0,8 | 0,9 | 410077 / 172 149 |
| 88 | bedna, spínač a brána | 3 | 26 | 96 | 66,4 | 94,0 | 410077 / 106 041 |
| 89 | bedna, přepínací magnet, spínač a brána | 3 | 22 | 3 | 0,5 | 0,6 | 410089 / 121 114 |
| 90 | bedna, přepínací magnet, spínač a brána | 2 | 22 | 20 | 8,3 | 9,6 | 410089 / 127 382 |
| 91 | bedna, přepínací magnet, spínač a brána | 3 | 22 | 30 | 47,5 | 61,0 | 410089 / 165 423 |
| 92 | bedna, přepínací magnet, spínač a brána | 3 | 22 | 57 | 77,4 | 95,2 | 410089 / 143 433 |
| 93 | bedna, přepínací magnet, spínač a brána | 2 | 23 | 96 | 1,8 | 2,2 | 410089 / 153 656 |
| 94 | bedna, přepínací magnet, spínač a brána | 2 | 25 | 28 | 4,2 | 5,3 | 410089 / 161 022 |
| 95 | bedna, 2× přepínací magnet, spínač a brána | 2 | 26 | 42 | 0,3 | 0,4 | 410089 / 85 708 |
| 96 | bedna, 2× přepínací magnet, spínač a brána | 2 | 26 | 63 | 13,6 | 25,2 | 410089 / 110 232 |
| 97 | bedna, přepínací magnet, spínač a brána | 3 | 27 | 2 | 5,6 | 5,6 | 410089 / 11 410 |
| 98 | bedna, přepínací magnet, spínač a brána | 3 | 27 | 12 | 8,0 | 9,3 | 410089 / 128 567 |
| 99 | bedna, 2× přepínací magnet, spínač a brána | 2 | 27 | 16 | 2,1 | 3,4 | 410089 / 190 606 |
| 100 | bedna, přepínací magnet, spínač a brána | 2 | 27 | 24 | 5,8 | 6,1 | 410089 / 131 615 |

Velikosti jsou gzip přes `zlib` s výchozí úrovní, stejně jako v unit testu a v `tools/performance/measure.mjs`. Největší tabulku z 41–100 má úroveň 92. Výběr vypíše `node tools/solver/generate-campaign.ts --selection`, celý běh trvá desítky minut.
