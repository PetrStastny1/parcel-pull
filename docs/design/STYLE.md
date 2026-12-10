# Bible vzhledu: Parcel Pull

Stav: **návrh, čeká na výběr směru** (Sklo, Bonbon, Kraft v [variants2/](variants2/SPEC.md)). Hlavní sekce platí pro všechny tři. Rozdíly jsou na konci; po výběru se vybraný zapíše do hlavních sekcí, ostatní se odstraní a vznikne `FEEL.md`. První kolo (`variants/`) je zamítnuté a nic se z něj nepřebírá.

Podklady: [variants2/SPEC.md](variants2/SPEC.md), [RESEARCH.md](RESEARCH.md), [../game/BRIEF.md](../game/BRIEF.md). Kde se BRIEF liší od sekce „Pravidla hry“, platí tato bible.

## Principy

1. **Pro dospělé a teenagery.** Klidná kompozice, přesná typografie, poctivý materiál a světlo. Žádné hračky, postavičky, kreslené obrysy, baculaté písmo, konfety, výkřiky ani emoji.
2. **Hra, ne formulář.** Deska je největší a nejkrásnější věc na obrazovce. Dílky mají hmotu, tah je událost, výhra má jeden silný okamžik.
3. **Deska a brány jsou jeden předmět.** Doky a magnety jsou zabudované v rámu desky, vždy celé viditelné.
4. **Sytá barva patří zásilkám a dokům.** Okolí, text a ovládání jsou klidné.
5. **Jedna hlavní věc na obrazovce**: ve hře deska, na výsledku okamžik výhry a tlačítko „Další úroveň“.
6. **Rozhraní ustupuje.** Text leží přímo na klidném pozadí; plochu mají jen věci, na které se kliká, a skupina odměn na výsledku.

## Pravidla hry

- **Jedno klepnutí = celá jízda.** Vše v pruhu jede k magnetu, až narazí na zeď, zavřenou bránu, jiný kus nebo kraj. U doku své barvy zásilka rovnou vyjede z desky a další pokračuje za ní.
- **Tahy nedojdou, úroveň nejde prohrát.** Stav ukazuje počet použitých tahů a kolik hvězd právě platí (např. do 8 tři, do 10 dvě, pak jedna). Žádné odpočítávání, žádné okno o prohře.
- **Slepá cesta**: jen se rozsvítí „Krok zpět“.
- **Nápověda** za 20 mincí nebo za video; obtáhne magnet dalšího tahu.

## Barvy

Jeden pevný režim, neřídí se systémem. Hodnoty určuje směr, role jsou společné.

| Role | Pravidlo |
|---|---|
| Zásilka a dok A, B, C | tři syté barvy podle směru **a k nim vždy stejný symbol**: A kruh, B trojúhelník, C kosočtverec. Symbol je na zásilce, na doku i v přehledu doručených, bílý s tmavším okrajem v odstínu dílku. Odlišuje i bez vnímání barev |
| Neutrální magnet | světlý, tmavá šipka; nikdy šedý (vypadal by vypnutě) ani barevný |
| Přepínací magnet | tvar magnetu, tmavý se světlou šipkou a značkou ⇄; šipka ukazuje příští tah |
| Spínač a brána | společná barva mimo barvy zásilek, nikde jinde |
| Zeď | neutrální, nízká, vyplní celé pole (nehýbe se) |
| Bedna | neutrální materiál jiný než zeď, tvar a výška jako zásilka (hýbe se, neodjede) |
| Inkoust | `#0E1A33` nebo podobně tmavý, na pozadí aspoň 12:1; vedlejší text aspoň 5:1 |
| Hlavní akce | jedno plné tlačítko, text aspoň 4,5:1 |
| Reklama za odměnu | tónovaná zlatá s ikonou videa, nikdy zelená, nikdy výraznější než hlavní akce |
| Hvězda, mince | zlatá; číslo vždy inkoustem |

Kontrast textu WCAG AA, ikony a šipky aspoň 3:1. Písmo nikdy přes desku ani dílky.

## Typografie

`system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif`; případně přibalený Inter (OFL). SF Pro se nepřibaluje. Tloušťky 500, 600, 700. Velká čísla prostrkat −4 %, číslice tabulkové. Nejmenší písmo 13 px.

| Role | Telefon na výšku | Nízké okno na šířku | Počítač |
|---|---|---|---|
| Počet tahů | 60 / 700 | 58 | 64–140 (15 % výšky) |
| Nadpis výhry | 40 / 700 | 34 | 64 |
| Úroveň | 20 / 700 | 17 | 24 |
| Hlavní tlačítko | 20 / 600 | 17 | 20 |
| Tlačítko, řádek | 16 / 600 | 14 | 17 |
| Popisek | 14 / 500–600 | 13 | 15–18 |

## Rozměry

- Mřížka 4 px. Okraj obsahu 12 px (telefon), 40 px (počítač); okraj desky na telefonu 6–12 px.
- **Strana pole `s`** se počítá z okna. Rám kolem polí je `0,72 s`; v něm leží magnety a doky. Ověřeno: 69 px na 390 × 844, 64 na 360 × 740, 66 na 844 × 390, 75 na 821 × 462, 124 na 1366 × 768, 147 na 1440 × 900.
- Cíl dotyku aspoň 44 × 44 px; magnet má `s × 0,72 s`. Kulaté tlačítko 48 px, na počítači 56. Hlavní tlačítko 62, v nízkém okně 50. Mezera mezi cíli aspoň 8 px, mezi sousedními magnety stačí rozestup polí.
- Zaoblení: rám desky `0,5 s`, pole a dílek `0,2 s`, karta 26 px, tlačítka plně kulatá.

## Rozvržení

- **Telefon na výšku**: lišta (domů, úroveň, mince, pauza) → tahy, doručené, hvězdy → deska na celou šířku → tři nástroje u palce. Deska se překlopí podle úhlopříčky (řádky ↔ sloupce, N ↔ W, E ↔ S); jen zobrazení, pravidla a uložení se nemění. Čtečka a Tab se řídí tím, co je vidět.
- **Na šířku**: deska uprostřed přes celou výšku, vlevo tahy a hvězdy, vpravo nástroje. Domů a úroveň vlevo nahoře, mince a pauza vpravo nahoře. Pozadí pokračuje až do krajů, nikde prázdné pruhy.
- **Výsledek**: na výšku okamžik výhry nahoře, odměny a akce dole; na šířku vedle sebe.
- Nikdy posuv ani přesah: 390 × 844, 360 × 740, 844 × 390, 821 × 462, 1366 × 768, 1440 × 900, 1920 × 1080.
- **Myš a klávesnice**: najetí i fokus na magnet rozsvítí celý pruh se směrovými šipkami, fokus je obrys 3 px inkoust. Pořadí Tab podle BRIEF § 4.

## Materiál a obrázky

- Jedno světlo **zleva shora**, stíny měkké, krátké, vpravo dolů. Jeden pohled: kolmá projekce, kamera 68°, svislé stěny vidět jen na straně k hráči. Pole zůstává čtverec.
- Ikony Lucide (ISC) jako inline SVG, tah 2, zaoblené konce. Šipky magnetů jsou SVG nad spritem.
- Grafika vzniká skriptem v `variants2/<směr>/render/`, do hry jdou jen hotové WebP. Celkem do 1,5 MB, žádné cizí obrázky. `backdrop-filter` nepoužívat.

## Pohyb

| Událost | Délka | Křivka |
|---|---|---|
| Stisk tlačítka, magnetu | 90 ms dolů, 280 ms zpět | pružina (tuhost 320, tlumení 22) |
| Zvýraznění pruhu | 120 ms | prolnutí; při jízdě šipky běží ke směru |
| Jízda | 140 + 70 ms na pole | rozjezd `cubic-bezier(.45,0,.7,.8)`, dosednutí s odrazem 6 % pole za 90 ms |
| Výjezd do doku | jízda + 220 ms | zrychlení, dok se na 600 ms rozsvítí |
| Neúčinný magnet | 220 ms | vodorovné zachvění 4 px, nepočítá se jako tah |
| Poslední zásilka | 750 ms | deska se rozsvítí, pak výsledek |
| Hvězdy výsledku | 700 ms, po 160 ms | pružina; tlačítka reagují hned |
| Ukazatel odměny | 900 ms | `cubic-bezier(.22,.8,.26,1)` |

Vstup se blokuje jen během jízdy. `prefers-reduced-motion`: stavy se přepnou hned, bez smyček.

## Zvuk a vibrace

Hudba, zvuky, hlasitosti i vibrace **zůstávají** (`src/game/audio.ts`, BRIEF § 10). Zvuk posunu zní při rozjezdu, zvuk doku při výjezdu. Délka animace se přizpůsobí zvuku, ne naopak.

## Portály

- První spuštění jde rovnou do úrovně 1; žádné vlastní tlačítko celé obrazovky; čitelné při `devicePixelRatio` 1 od 821 × 462.
- Bez dostupné reklamy se její tlačítko nezobrazí; běžná cesta dál je vždy větší.
- Vše přibalené, relativní cesty, safe area, `user-select: none`, stránka se neposouvá. Plynule na Chromebooku se 4 GB.
- Pozadí se vyhýbá tyrkysové pozadí Poki (`#83FFE7`). Deska s dílky musí fungovat jako obal i bez textu.

## Rozdíly variant

### Sklo ([variants2/sklo](variants2/sklo/NOTES.md))

- **Materiál**: jedna deska čirého skla s jasnou vyleštěnou hranou, která skutečně láme perleťové pozadí; pole jsou do ní vybroušená. Zásilky jsou lesklé bloky probarveného skla se světlem uvnitř a vystouplým bílým symbolem. Zeď je přišroubovaná deska z téhož kartáčovaného kovu jako držáky, bedna blok mléčného skla bez barvy a symbolu, spínač a brána růžové sklo. Panely a tlačítka jsou čiré sklo bez `backdrop-filter`.
- **Doky**: držák z kartáčovaného kovu se šroubky přes hranu desky; barevné okénko se symbolem ústí do desky, na vnější straně je šipka směru. **Neutrální magnet**: menší držák bez barvy, bílé okénko s velkou šipkou. **Přepínací**: v okénku dvě polohy se šipkami proti sobě, aktivní je tmavá s bílou šipkou.
- **Tečkovaná dráha**: najetí, fokus i stisk magnetu ukáže pro každý dílek v pruhu tečky v jeho barvě až k místu, kde se zastaví (čárkovaný obrys pole), nebo do doku. Pruh se zároveň rozsvítí bíle.
- **Barvy**: A modrá `#1E3BFF`, B oranžová `#FF8A00`, C zelená `#16C784`; inkoust `#16173A`, vedlejší `#45496F`, hlavní akce zelená `#0F9E5E`–`#067A45` s bílým tučným textem, zlatá `#F5A300`, spínač a brána růžová `#F0508F`. Pozadí levandulová `#C3BCF8` → nebeská `#AED8FB` → mentolová `#B5EFDC` s měkkými pásy světla. **Písmo**: systémové, logo a čísla 750.
- **Počítač**: vlevo skleněný panel přes celou výšku (logo, úroveň, mince, tahy a hvězdy, nástroje, domů a pauza), deska vyplní zbytek. Platí místo společného rozložení „tahy vlevo, nástroje vpravo“. V nízkém okně mají nástroje jen ikony.
- **Výhra**: deska se rozsvítí, zmizí a na čisté perleti vyjede skleněná karta se třemi zlatými hvězdami a paprsky; tahy a mince jako dvě pilulky, zelené „Další úroveň“, pod ním zdvojení za video, lehce ukazatel vzhledu, truhla a série.
