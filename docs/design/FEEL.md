# Pocit ze hry: Parcel Pull

Závazné spolu se [STYLE.md](STYLE.md). Platí místo BRIEF § 8.

## Pravidla

- **Animuje se jen `transform` a `opacity`.** Žádné animované `filter`, `box-shadow`, `background` ani rozměry; záře je hotová vrstva, které se mění průhlednost. `will-change: transform` mají jen dílky.
- **Odezva do 100 ms**: stisk se ukáže hned, tah se počítá před animací a uloží se při rozjezdu.
- Vstup se blokuje jen při jízdě (Krok zpět a Od začátku také) a při reklamě. Výsledek a dialogy reagují od prvního snímku.
- Délky se počítají v čase, ne ve snímcích. Skrytá karta animaci dokončí hned.
- Zvuky jsou jen ty ze `src/game/audio.ts`. „—“ znamená beze zvuku. `delivery` má uvnitř zpoždění 120 ms, proto se pouští o 120 ms dřív.
- Vibrace: dotyková zařízení, zapnutá v nastavení, ne při omezeném pohybu.

| Křivka | Hodnota |
|---|---|
| `--ease` | `cubic-bezier(.22,.8,.26,1)` |
| `--spring` (tuhost 320, tlumení 22) | `linear()` z [tokens.css](prototype/tokens.css) |
| rozjezd | `cubic-bezier(.45,0,.7,.8)` |

## Deska

`n` je počet polí, která kus ujede. Všechny kusy vyjedou najednou, vstup se uvolní s posledním.

| Událost | Obraz | Délka a křivka | Zvuk | Vibrace | Omezený pohyb |
|---|---|---|---|---|---|
| Najetí, fokus magnetu | pruh se rozsvítí, tečkovaná dráha; šipka o 8 % ke směru | 120 ms prolnutí; tečky 500 ms na krok, smyčka | — | — | pruh a tečky bez pohybu, hned |
| Stisk magnetu | obrázek se vymění za `holder-*-down`, šipka klesne o 0,05 pole; dok klesne o 0,03 pole a 0,97 | hned dolů, 120 ms zpět | — | — | stejné |
| **Jízda** | kusy jedou po pruhu, pruh a tečky svítí do konce | `140 + 70 × n` ms, rozjezd | `move` při rozjezdu | — | hned na místě, pruh 120 ms |
| **Dosednutí** | odraz zpět o 6 % pole a dojezd | 90 ms po jízdě, ease-out a ease-in-out | — | — | — |
| **Výjezd do doku** | kus nezpomalí, pokračuje 0,8 pole přes držák, 0,8 velikosti, zmizí | jízda + 220 ms `cubic-bezier(.5,0,.5,1)` | `move` při rozjezdu, `delivery` při vjezdu do doku (na 70 % jízdy) | 15 ms | zmizí hned |
| Dok přijal | záře doku naplno a 1,5×, pak zpět; cíl v HUD se rozsvítí: 1,12× a zpět | 600 ms `--ease` od vjezdu | — | — | jen rozsvícený cíl |
| **Náraz** | celá deska cukne o 2 px ve směru jízdy a zpět, jednou za tah, spolu s dosednutím | 200 ms ease-out | — | — | vynechá se |
| Neúčinný magnet | vodorovné zachvění ±4 px, tah se nepočítá | 220 ms | `blocked` | 8–40–8 ms | obrys magnetu 120 ms |
| **Přepnutí polarity** | po dojetí si políčka v držáku vymění tmavou a světlou | prolnutí 150 ms | `toggle` při dojetí | — | hned |
| **Spínač, brána** | po dojetí zavřená brána zmizí a otevřená se objeví, nebo naopak | prolnutí 180 ms | `toggle` při dojetí; spolu s polaritou jen jednou | — | hned |
| Počet tahů, ukazatel | číslo se změní při rozjezdu, dílek zhasne | hned | — | — | hned |
| Ztráta hvězdy | hvězda v HUD zešedne a klesne na 0,9 a zpět | 240 ms `--ease` | — | — | hned |
| Krok zpět | kusy zpět po pruhu, doručený se objeví v doku | 120 ms ease-out | `undo` | — | hned |
| Od začátku | všechny kusy na začátek | 160 ms ease-out | `undo` | — | hned |
| **Slepá cesta** | zlatý kruh kolem Kroku zpět dýchá (průhlednost 45–100 %, 1,03×), dokud hráč neudělá krok zpět | 1,4 s smyčka, začne po dojetí | — | — | stálý plný obrys |
| Nápověda ve slepé cestě | Krok zpět se zachvěje ±4 px, nic neúčtuje | 220 ms | `blocked` | — | stálý obrys |
| **Nápověda** | obrys 4 px kolem magnetu, 1–1,07× a 100–45 %; mince v pilulce odečtou | 900 ms tam a zpět; do dalšího účinného tahu | `click` z tlačítka | — | stálý obrys |
| Návod | obrys jako nápověda, ruka klepe z 22 % na 6 % | 1,4 s smyčka; do účinného tahu | — | — | obrys a ruka stojí |

## Výhra a odměny

Čas 0 je dojezd poslední zásilky.

| Čas | Obraz | Délka a křivka | Zvuk | Vibrace | Omezený pohyb |
|---|---|---|---|---|---|
| 0 | **výhra**: přes desku přeběhne bílý záblesk (průhlednost 0 → 55 → 0 %) | 750 ms `--ease` | `win` | 15–60–15 ms | vynechá se, výsledek hned |
| 750 ms | deska zmizí, karta vyjede o 14 px a objeví se | 400 ms `--ease` | — | — | hned |
| 900 ms | paprsky z 0,6× | 1,2 s `--ease` | — | — | hned, stojí |
| 900, 1 060, 1 220 ms | **hvězdy** vlevo, uprostřed, vpravo z 0,4× | 700 ms `--spring` | `star` za každou získanou | — | hned, jeden `star` |
| 1 250 ms | **mince** v pilulce načítají od 0; ukazatel vzhledu se doplní | 900 ms `--ease` | — | — | hned |
| plný ukazatel | text „Můžeš koupit“ | — | — | — | — |
| klepnutí na Otevřít truhlu | **truhla**: obsah karty se prolne, truhla z 0,4×, paprsky, +100 načte | prolnutí 200 ms, truhla 700 ms `--spring`, mince 600 ms | `chest` | 20 ms | hned |
| po reklamě | **zdvojení**: tlačítko zmizí, částka přeskočí z 1,15× na dvojnásobek | 280 ms `--spring` | `daily` | 20 ms | hned |
| klepnutí na Další úroveň | karta zmizí 160 ms, nová deska se objeví (viz Přechody) | | `click` | — | hned |

Přeskočení: klepnutí na zelené tlačítko kdykoli jde dál a všechny běžící animace i čekající zvuky utne.

| Událost | Obraz | Délka a křivka | Zvuk | Vibrace | Omezený pohyb |
|---|---|---|---|---|---|
| **Denní odměna**, vyzvednutí | dnešní pole 1,06× a zpět, dialog zmizí, zůstatek na úvodu načte | 280 ms `--spring`, 200 ms, 600 ms | `daily` | 20 ms | hned |
| **Nákup** | dlaždice 1,06× a zpět, cena se prolne na kolečko s fajfkou; náhled se prolne na nový vzhled; mince odečtou | 280 ms `--spring`, prolnutí 200 ms, 400 ms | `chest` | 20 ms | hned |
| Nasazení vlastněného | kolečko přeskočí na dlaždici, náhled se prolne | 200 ms | `click` | — | hned |
| Výběr, na který chybí mince | náhled se prolne, dole ukazatel | 200 ms | `click` | — | hned |
| Zámek úrovně | nic (zakázané tlačítko) | — | — | — | — |

## Přechody a ovládání

| Událost | Obraz | Délka a křivka | Zvuk |
|---|---|---|---|
| Stisk tlačítka | 0,95 (zelené 0,97) | 90 ms dolů, 280 ms zpět `--spring` | `click`, magnet ne |
| **Stisk kulatého tlačítka** | bílá ploška se zamáčkne do prstence: o 6 % dolů a 0,95; prstenec stojí | 90 ms dolů, 280 ms zpět `--spring` | `click`; Krok zpět a Od začátku `undo` |
| Najetí na tlačítko | −1 px nahoru, světlejší; u kulatého se ploška zvedne o 3 % | 280 ms `--spring` | — |
| Paralaxa skladu | jen myš: sklad nejvýš o 8 px proti kurzoru | 600 ms ease-out | — |
| Změna obrazovky | stará zmizí, nová se objeví a vyjede o 8 px; pozadí stojí | 120 + 200 ms `--ease` | — |
| Nová úroveň | deska s dílky se objeví z 0,97× | 240 ms `--ease` | — |
| Otevření dialogu | závoj se prolne, karta vyjede o 14 px | 320 ms `--ease` | — |
| Zavření dialogu | obojí zmizí | 160 ms | — |
| Dialog v dialogu | obsah se prolne, závoj stojí | 160 ms | — |
| Přepínač, segmenty | jezdec přejede | 280 ms `--spring` | `click` |
| Svět v Úrovních | mřížka se prolne, pozadí světa také | 200 ms; pozadí 600 ms | `click` |
| Smyčka na úvodu | zásilka stojí 1,4 s, odjede do doku, po 1,6 s se objeví | 4,8 s | — |

Omezený pohyb (systém, nebo přepínač): vše hned, smyčky stojí, ukazatele rovnou na konci. Nic neproblikává rychleji než 3× za sekundu.

## Stavy

| Stav | Tlačítko |
|---|---|
| Výchozí | podle STYLE.md |
| Najetí (jen myš) | −1 px, o stupeň světlejší; kulaté: ploška o 3 % výš |
| Stisk | 0,95 / 0,97, kulaté: ploška se zamáčkne; po puštění mimo se nic nestane |
| Fokus (klávesnice) | obrys 3 px inkoust, odsazení 3 px, u kulatého kruh; na magnetu navíc pruh a tečky |
| Zakázané | text `--ink-off`, bez najetí a stisku; `disabled` |

| Situace | Co hráč vidí |
|---|---|
| Načítání hry | logo a ukazatel; hned po načtení zmizí (200 ms) |
| Úroveň se načítá přes 200 ms | závoj, kolečko (900 ms na otáčku), „Načítáme úroveň…“ |
| Úroveň se nenačetla | dialog Zkusit znovu, Domů |
| Offline | nic: po načtení hra síť nepotřebuje |
| Reklama se chystá | závoj, kolečko, „Čekáme na video…“; hudba utichne, až reklama začne |
| Reklama nedostupná, zrušená | krátká zpráva „Video teď není k dispozici“, tlačítko zmizí do další obrazovky, nic se neúčtuje |
| Nejde ukládat | věta na úvodu, denní odměna se nenabídne |
| Vše koupeno | ukazatel vzhledu ve výsledku zmizí |
