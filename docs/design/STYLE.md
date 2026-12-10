# Bible vzhledu: Parcel Pull

Stav: **schváleno 10. 12. 2026** (Petr vybral Sklo beze změn). Závazné pro vývojáře i kontrolu.

- Podoba: snímky v [approved/](approved/), klikací předloha [prototype/index.html](prototype/index.html) (`?state=…`, seznam stavů je v souboru). Z předlohy se přebírá vzhled a rozměry, ne kód.
- Pohyb, zvuk, vibrace: [FEEL.md](FEEL.md). Obrázky a skládání desky: [assets/ASSETS.md](assets/ASSETS.md).
- Kde se vzhled v [BRIEF.md](../game/BRIEF.md) § 8–10 liší, platí tato bible. Pravidla hry, ukládání a odměny určuje BRIEF a PLAN.

## Principy

1. **Pro dospělé a teenagery.** Klidná kompozice, přesná typografie, poctivý materiál a světlo. Žádné postavičky, kreslené obrysy, konfety, výkřiky ani emoji.
2. **Hra, ne formulář.** Deska je největší a nejkrásnější věc na obrazovce. Dílky mají hmotu, tah je událost, výhra má jeden silný okamžik.
3. **Deska a brány jsou jeden předmět.** Doky a magnety sedí v rámu desky, vždy celé viditelné.
4. **Sytá barva patří zásilkám a dokům.** Okolí, text a ovládání jsou klidné.
5. **Jedna hlavní věc na obrazovce**: nejvýš jedno zelené tlačítko.
6. **Rozhraní ustupuje.** Text leží přímo na pozadí; plochu mají jen věci, na které se kliká, a panel s údaji.
7. **Tři materiály**: sklo je klid, barva je hra, kartáčovaný kov je pevný rám (držáky a zdi).

## Tokeny

`src/styles/tokens.css` je jediné místo s barvami. Jeden pevný režim, neřídí se systémem. Druhý vzhled (tmavý „Noční sklad“, až po vydání) přidá jen blok `[data-theme="night"]` se stejnými jmény a vlastní mapu obrázků. Proto:

- `<html data-theme="glass">`; hodnoty pod `:root,[data-theme="glass"]`. Délky, křivky a rozměry do tématu nepatří.
- V komponentě není žádná barva, přechod ani barevný stín. I `color-mix` bere vstupy z tokenů.
- Token se jmenuje podle **role**, ne podle barvy. Tokeny s `var(--s)` se počítají na `:root`, proto se `--s` nastavuje tam.
- Všechny cesty k obrázkům jdou z jedné mapy (návrh v ASSETS.md). Do CSS se z ní nastaví `--bg-image` a `--img-board`.

| Token | Hodnota | Role |
|---|---|---|
| `--ink` | `#16173A` | text, ikony, šipky; na pozadí 9,7:1 a víc |
| `--ink-2` | `#45496F` | vedlejší text; na pozadí 4,9:1 a víc |
| `--ink-off` | `#5A5F84` | zakázané a zamčené |
| `--danger` | `#A81E2B` | jen „Nová hra“ a „Začít znovu“ |
| `--flame` | `#C2410C` | ikona série |
| `--bg`, `--bg-image` | `#B6D6FB`, `bg-1` až `bg-5` | pozadí: `#C3BCF8` → `#AED8FB` → `#B5EFDC` |
| `--veil` | `#DBE4FFD9` | závoj pod dialogem |
| `--glow` | radiální bílá `#FFFFFFB3` → 0 | světlo za kartou výsledku |
| `--glass`, `--glass-edge` | přechod bílé 72–36 %, světlá hrana a stín `#3A46A8` | tlačítko, pilulka, panel s údaji |
| `--panel`, `--panel-edge` | přechod bílé 65–25 % | boční panel na šířku |
| `--card` | `#FFFFFFFA` → `#EFFBFFF5` | dialog, karta výsledku |
| `--raised`, `--raised-edge` | `#FFF` → `#F3F5FF` | vybraná položka, jezdec přepínače |
| `--well`, `--line`, `--track`, `--track-edge`, `--shade` | bílá 70 %, inkoust 10 / 12 / 15 / 33 % | políčko, linka, dráha, vnitřní stín, stín |
| `--go`, `--go-edge`, `--go-solid`, `--on-go` | `#0F9E5E` → `#067A45`, bílá | hlavní akce; text vždy 700 a aspoň 19 px |
| `--gold`, `--gold-fill`, `--gold-edge`, `--gold-ring` | `#F5A300`, `#FFD36B` → `#F5A300` | ukazatele, záře „Krok zpět“ |
| `--gold-tile`, `--gold-tile-edge`, `--on-gold` | `#FFF3CD` → `#F9B62A`, `#5B3600` | úroveň se třemi hvězdami, dnešní den |
| `--star*`, `--halo-1…4`, `--rays`, `--star-shadow` | `#FFB41F`, obrys `#D08400` | hvězdy a paprsky výhry |
| `--coin-1…3`, `--coin-edge` | `#FFE08A`, `#FFBE2E`, `#EE9A05`, `#B87400` | mince |
| `--a`, `--b`, `--c`, `--x` | `#1E3BFF`, `#FF8A00`, `#16C784`, `#5F667C` | zásilka A kruh, B trojúhelník, C kosočtverec, bedna: cíle, tečky, záře |
| `--on-color` | `#FFF` | symbol a ikona na syté ploše |
| `--board-sheen` | přechod bílé 42 → 18 → 34 % | odlesk přes desku; rám, jamky a stín jsou v obrázku (`--rim*` a `--cell*` v předloze hra nepotřebuje) |
| `--lane-from`, `--lane-to`, `--lane-edge`, `--lane-neutral`, `--path-edge` | bílá 25–85 % | rozsvícený pruh a tečky |
| `--flash`, `--arrow-light`, `--rocker*` | bílá; `#C9CEDE`, `#4C5088` → `#16173A` | záblesk výhry, šipka doku, přepínací magnet |
| `--focus` | `#16173A` | obrys fokusu, nápovědy a návodu |

Přesné hodnoty přechodů a stínů: [prototype/tokens.css](prototype/tokens.css). Barva nikdy nestojí sama: zásilku a dok vždy určuje i symbol. Růžová (spínač a brána) je jen v obrázcích.

## Typografie

`system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif`, nic se nepřibaluje. Nejmenší písmo 13 px. Čísla `tabular-nums`. Písmo nikdy přes desku ani dílky.

| Role | Telefon na výšku | Nízké okno (< 560 px) | Počítač | Řez, prostrkání |
|---|---|---|---|---|
| Logo na úvodu | 60 | 44 | 66 | 750, −3,5 % |
| Počet tahů | 64 (54 pod 380 px) | 54 | 17 % výšky, 90–170 | 750, −5 % |
| Nadpis výhry | 30 | 26 | 46 | 750, −4 % |
| Nadpis dialogu | 30 | 24 | 30 | 750, −3,5 % |
| Nadpis obrazovky | 24 | 20 | 24 | 700, −3 % |
| Hlavní tlačítko | 22 | 20 | 22–25 | 700 |
| Text návodu | 20 | 17 | 24 | 650 |
| Úroveň, mince | 20, 18 | 14–16 | 18 | 650 |
| Tlačítko | 15–17 | 13–16 | 17–18 | 600 |
| Text dialogu | 17 | 15 | 17 | 500, řádek 1,4 |
| Popisek | 14–15 | 13 | 14–16 | 550–600 |

## Rozměry

- Mřížka 4 px. Okraj obsahu 12 px na telefonu, 8 px v nízkém okně, 3,2 % výšky (nejvýš 28 px) na počítači.
- **Cíl dotyku aspoň 44 × 44 px.** Segmenty a záložky smějí být nižší, když cíl doplní neviditelný přesah (aspoň 44). Mezi cíli 8 px, mezi sousedními magnety stačí rozestup polí.
- Zaoblení: deska `0,5 s`, pole a dílek `0,2 s`; panel 34, karta výsledku 40, dialog 36, dlaždice 20–26, v nízkém okně 18–28; tlačítka plně kulatá.

### Deska

- **Strana pole `s`** = celé číslo, největší, při kterém se vejde `(šířka + 1,64) × s` a `(výška + 1,94) × s` do volného místa, nejvýš 190. Rám kolem polí `0,72 s`, držáky ho přesahují nejvýš o `0,1 s`.
- Volné místo: telefon od 188 px shora do 104 px zdola a 2 px od krajů; na šířku vpravo od panelu, okraj 16 px (nízké okno 8 px). Návod ubere nahoře 64 px, v nízkém okně 42.
- **Cíl magnetu** je `s` podél hrany a `max(44 px, 0,82 s)` napříč (přesah jde ven z desky). Nejmenší naměřený: 63 × 52 px na 360 × 740 (4 × 5 polí, 8 magnetů).
- Dílek `0,84 s`, zásilka má symbol `0,4 s`, zeď vyplní celé pole.
- **Vrstvy zdola**: deska, pole, spínač a otevřená brána, rozsvícený pruh, tečky a **zavřená brána**, magnety a doky, pak po řádcích shora dolů zeď, bedna a zásilky. Zavřená brána musí být pod doky, jinak zakryje jejich symbol.
- Telefon na výšku desku překlopí podle úhlopříčky (řádky ↔ sloupce, N ↔ W, E ↔ S). Je to jen zobrazení; čtečka a Tab se řídí tím, co je vidět.

## Rozvržení

- **Na výšku** (výška > 1,05 × šířka): údaje nahoře, deska nebo obsah uprostřed, ovládání dole u palce.
- **Na šířku**: vždy skleněný panel vlevo a obsah vpravo, na všech obrazovkách stejně. Panel ve hře 236–300 px (20 % šířky), úvod a úrovně 300–360 px, obchod 430 px. Nízké okno (výška < 560): hra 180 px, ostatní 36 % šířky, 264–300 px.
- Pozadí jde až do krajů, žádné prázdné pruhy. Nikdy posuv ani přesah: ověřeno na 390 × 844, 360 × 740, 844 × 390, 821 × 462, 568 × 320, 1366 × 768 a 1440 × 900.
- `env(safe-area-inset-*)` na telefonu nahoře i dole.

## Komponenty

| Prvek | Podoba | Stavy |
|---|---|---|
| **Hlavní tlačítko** | `--go`, výška 66 (dialog 62, nízké okno 50–54), bílý text, případně ikona přehrání vpravo | najetí −1 px nahoru; stisk 0,97; nikdy zakázané (místo něj text proč) |
| **Skleněné tlačítko** | `--glass`, výška 52 (nízké okno 46), kulaté | najetí o stupeň světlejší a −1 px; stisk 0,95; zakázané text `--ink-off` |
| **Za video** | skleněné tlačítko s ikonou klapky a konkrétní odměnou | vždy **pod** hlavním, nikdy zelené; bez dostupné reklamy se nekreslí |
| **Nástroj** | skleněná dlaždice 80 px, ikona 26 nad popiskem 15; v panelu řádek 48–60 px, v nízkém okně jen ikona | jako skleněné |
| **Kulaté tlačítko** | 48 (nízké okno 44), ikona 21 | jako skleněné; křížek vždy vpravo nahoře, Zpět vlevo nahoře |
| **Pilulka s údajem** | sklo, výška 48, ikona a číslo | neklikací, bez najetí |
| **Dialog** | `--card` na závoji; telefon dole přes šířku s okrajem 10, jinak střed, šířka 440 (denní odměna 600) | nadpis vlevo, křížek, jedno zelené |
| **Přepínač** | 58 × 34, jezdec 28; zapnuto `--go`, vypnuto `--track`; celý řádek 54 px je cíl | `role="switch"` |
| **Segmenty** | dráha `--track`, vybraný `--raised` | jazyk, světy na telefonu |
| **Ukazatel** | výška 9 px, dráha `--track`, výplň `--gold-fill` | plní se přes `scaleX` |
| **Krátká zpráva** | inkoustová pilulka, bílý text 16/600, 130 px nade dnem | 2,4 s, nic neblokuje |

Fokus klávesnice: obrys 3 px `--focus`, odsazení 3 px. Po dotyku a myši se nekreslí. Ikony Lucide (ISC) jako inline SVG, tah 2, zaoblené konce.

## Obrazovky

Snímky jsou v `approved/`, jméno `<obrazovka>-<phone|desktop>.webp`.

### Úvod ([telefon](approved/home-phone.webp), [počítač](approved/home-desktop.webp))
První spuštění úvod přeskočí a jde rovnou do úrovně 1. Hvězdy, série a mince; deska se zásilkou, která ve smyčce odjíždí do doku; logo; zelené **Pokračovat** (nová hra **Hrát**) s číslem první nedohrané úrovně; Úrovně, Obchod, Nastavení. Po celé kampani vede Pokračovat do Úrovní. Na počítači je v panelu karta s číslem úrovně, postupem, truhlou a dalším vzhledem (pod 820 px výšky bez spodního řádku). Bez úložiště je pod nástroji „Postup se v tomhle prohlížeči neuloží.“

### Hra ([telefon](approved/game-phone.webp), [počítač](approved/game-desktop.webp), [dráha tahu](approved/game-path-phone.webp))
- Panel: počet tahů, cíle (jen barvy, které v úrovni jsou; doručená se vyplní), hvězdy, které teď platí, „do N tahů“ a dílkový ukazatel (dílek za tah, mezera za třetí hvězdou). Po překročení dvou hvězd „bez limitu“. Žádné odpočítávání.
- Najetí, fokus a stisk magnetu rozsvítí pruh a ukáže **tečkovanou dráhu** v barvě každého dílku až k místu, kde zastaví (čárkovaný obrys), nebo do doku.
- **Nápověda** v tlačítku ukazuje cenu 20, a když má hráč zásobu, `2×`. Pod 20 mincí, bez zásoby a bez videa je zakázaná.
- **Domů** a **Úrovně** s aspoň jedním tahem otevřou potvrzení.

### Návod ([telefon](approved/lesson-phone.webp))
Úrovně 1–5, 21, 41, 61: jeden text nad deskou (nejvýš dva řádky, přímo na pozadí) a ruka s obrysem na magnetu. Text zůstává celou úroveň. Ruka: úroveň 1 první tah; 2 a 21 první dva tahy; 3 první tah na doku B; 4, 41, 61 první tah; 5 bez ruky (hráč má zkusit past). Nic neblokuje a při návratu na začátek se ukáže znovu.

### Slepá cesta ([telefon](approved/deadend-phone.webp))
Žádné okno. Krok zpět zesvětlá a svítí kolem něj zlatý obrys. Nápověda nic neúčtuje, jen tlačítkem Krok zpět zachvěje.

### Výsledek ([telefon](approved/result-phone.webp), [počítač](approved/result-desktop.webp))
- Podtitul: tři hvězdy „Nejkratší možná cesta“, jinak „Na tři hvězdy stačí N tahů“. Chybějící hvězda je na svém místě prázdná (`star-empty`); pořadí zisku levá, pravá, střední.
- Mince: `+15 máš 35`; bez nových hvězd jen zůstatek a **bez zdvojení**.
- Ukazatel vzhledu vede do obchodu, plný má text „Můžeš koupit“. Když hráč vlastní vše, řádek zmizí.
- Křížek vede domů. V nízkém okně pod 350 px odpadne řádek truhly a série.

### Truhla ([telefon](approved/chest-phone.webp))
Po každé desáté poprvé dohrané úrovni je zelené tlačítko výsledku **Otevřít truhlu**; otevře kartu se 100 mincemi. Mince jsou připsané už s výhrou, karta je jen ukáže (zůstatek na výsledku je bez nich).

### Závěr kampaně (předloha `?state=final`)
Po úrovni 100: součet hvězd, mince, **Doplnit hvězdy** (při 300 hvězdách **Vybrat úroveň**), Obchod, Domů.

### Úrovně ([telefon](approved/levels-phone.webp), [počítač](approved/levels-desktop.webp))
Jeden svět po 20 na obrazovku, bez posuvu: telefon 4 × 5, na šířku 5 × 4. Přepíná se záložkami nahoře, na šířku seznamem v panelu. Otevře se svět první nedohrané úrovně. Dlaždice: dohraná sklo a hvězdy, **tři hvězdy zlatá**, první nedohraná **zelená** s přehráním, zamčená průsvitná se zámkem. Zamčený svět jde prohlížet.

### Obchod ([telefon](approved/shop-phone.webp), [počítač](approved/shop-desktop.webp))
Nahoře (vpravo) **živý náhled** vybraného vzhledu na malé desce, pod ním Zásilky (5) a Deska (4), dole řádek vybrané položky. Na počítači mají položky i název.

| Stav | Dlaždice | Dolní řádek |
|---|---|---|
| Nasazeno | plné kolečko s fajfkou | název, „Nasazeno“ |
| Vlastní | fajfka | klepnutí rovnou nasadí |
| Jde koupit | mince a cena | název, „Zbude N“, zelené **Koupit N**; koupě rovnou nasadí |
| Chybí mince | cena vybledlá | název, ukazatel, „Chybí N mincí“; bez tlačítka |

### Denní odměna ([telefon](approved/daily-phone.webp))
Nad úvodem, bez křížku. Sedm dní, minulé s fajfkou, dnešní zlatý, sedmý s truhlou přes dvě pole. **Vyzvednout 20**, pod ním Zdvojit na 40 za video.

### Dialogy
- **Pauza** ([telefon](approved/pause-phone.webp)): Pokračovat; Hudba, Zvuky, Nastavení; Úrovně, Domů. Vypnutý zvuk je bledý a přeškrtnutý.
- **Nastavení** ([telefon](approved/settings-phone.webp)): Hudba, Zvuky, Vibrace (jen dotyková zařízení, která je umějí), Omezit pohyb (výchozí podle systému), Jazyk, Nová hra. Z pauzy se křížkem vrací do pauzy. V nízkém okně dva sloupce.
- **Nápověda** ([telefon](approved/hint-phone.webp)): se zásobou „Použít nápovědu, máš N“; jinak „Ukázat za 20“ a pod tím „Ukázat za video“. Bez videa jen mince; bez mincí jen video a věta „Máš N mincí, potřebuješ 20.“
- **Opustit**, **Nová hra**: zelené je vždy bezpečné (Zůstat, Zrušit), s výchozím fokusem. Křížek, Escape a klepnutí vedle znamenají totéž.
- **Chyba úrovně**: Zkusit znovu, Domů. **Čekání** (reklama, úroveň nad 200 ms): točící kolečko a věta, nejde zavřít. **Video nedostupné**: krátká zpráva. **Načítání hry**: logo a ukazatel.

## Texty

Jen nové a změněné. Dosavadní klíče s jiným zněním se přepíšou, `outOfMoves*`, `extraMoves*`, `movesLeft*`, `routeBlocked` a `objective` odpadají.

| Klíč | Česky | Anglicky |
|---|---|---|
| `undo` | Krok zpět | Undo |
| `movesUnit` (1 / 2–4 / 5+) | tah / tahy / tahů | move / moves |
| `starsUpTo` | do {count} tahů (1: do 1 tahu) | up to {count} (1: up to 1) |
| `starsAnyMoves` | bez limitu | no limit |
| `shop` | Obchod | Shop |
| `shopParcels`, `shopBoard` | Zásilky, Deska | Parcels, Board |
| `parcel-1…5` | Sklo, Opál, Led, Jantar, Obsidián | Glass, Opal, Ice, Amber, Obsidian |
| `board-1…4` | Čiré sklo, Růženín, Kouřové sklo, Zlatá hrana | Clear glass, Rose quartz, Smoked glass, Gold edge |
| `equipped`, `owned` | Nasazeno, Vlastníš | Equipped, Owned |
| `buy` | Koupit | Buy |
| `coinsLeft`, `coinsMissing` | Zbude {count}, Chybí {count} mincí | {count} left, {count} coins short |
| `nextLook`, `canBuy` | Vzhled {name}, Můžeš koupit | {name} look, Ready to buy |
| `levelWon` | Úroveň {count} hotová | Level {count} done |
| `bestRoute` | Nejkratší možná cesta | Shortest possible route |
| `threeStarsAt` | Na tři hvězdy stačí {count} tahů (1 tah, 2–4 tahy) | Three stars take {count} moves |
| `youHave` | máš {count} | you have {count} |
| `doubleCoins` | Zdvojit mince +{count} | Double coins +{count} |
| `chest`, `chestIn` | Truhla, za {count} úrovní (1 úroveň, 2–4 úrovně) | Chest, in {count} levels |
| `streak`, `streakDetail` | Série {count}, výher v řadě | Streak {count}, wins in a row |
| `openChest` | Otevřít truhlu | Open the chest |
| `chestTitle`, `chestDetail` | Truhla je tvoje, Za deset hotových úrovní | The chest is yours, For ten finished levels |
| `gameWon`, `gameWonDetail` | Všech 100 úrovní, Kampaň máš celou | All 100 levels, You finished the campaign |
| `fillStars`, `pickLevel` | Doplnit hvězdy, Vybrat úroveň | Get more stars, Pick a level |
| `levelsDone` | {count} ze 100 hotových | {count} of 100 done |
| `world-1…5` | Ráno, Poledne, Západ, Soumrak, Mráz | Morning, Noon, Sunset, Dusk, Frost |
| `hintDetail` | Ukáže magnet dalšího tahu na nejkratší cestě. | Shows the next magnet on the shortest route. |
| `hintForCoins`, `hintForVideo` | Ukázat za {count}, Ukázat za video | Show for {count}, Show for a video |
| `hintUse` | Použít nápovědu, máš {count} | Use a hint, {count} left |
| `hintShort` | Máš {count} mincí, potřebuješ {price}. | You have {count} coins, you need {price}. |
| `claimDaily`, `doubleDaily` | Vyzvednout, Zdvojit na {count} | Claim, Double to {count} |
| `reduceMotion` | Omezit pohyb | Reduce motion |
| `leaveDetail` | Postup v ní se ztratí a série výher začne od nuly. | Your progress in it will be lost and your streak starts over. |
| `newGameDetail` | Smažou se úrovně, hvězdy a série. Mince a vzhledy ti zůstanou. | Levels, stars and your streak will be erased. You keep coins and looks. |
| `adWaiting`, `videoUnavailable` | Čekáme na video…, Video teď není k dispozici | Waiting for the video…, No video right now |
| `progressUnavailable` | Postup se v tomhle prohlížeči neuloží. | Progress won't be saved in this browser. |
| `lesson-1` | Klepni na magnet. Přitáhne zásilku k sobě. | Tap the magnet. It pulls the parcel in. |
| `lesson-2` | Zásilka jede, dokud na něco nenarazí. | A parcel slides until something stops it. |
| `lesson-3` | Každá zásilka patří do doku se svým symbolem. | Each parcel goes to the dock with its symbol. |
| `lesson-4` | Jedna zásilka může zastavit druhou. | One parcel can stop another. |
| `lesson-5` | Záleží na pořadí. Krok zpět je vždy zdarma. | Order matters. Undo is always free. |
| `lesson-21` | Tenhle magnet střídá směr: přitáhne, pak odstrčí. | This magnet takes turns: it pulls, then pushes. |
| `lesson-41` | Bedna nemá dok. Poslouží jako zarážka. | A crate has no dock. Use it as a stop. |
| `lesson-61` | Brána je otevřená, dokud něco stojí na spínači. | The gate stays open while something is on the switch. |
| `parcelA/B/C` (čtečka) | Modrá zásilka s kruhem, Oranžová s trojúhelníkem, Zelená s kosočtvercem | Blue circle parcel, Orange triangle parcel, Green diamond parcel |
| `dockA/B/C` (čtečka) | Dok s kruhem, s trojúhelníkem, s kosočtvercem | Circle dock, Triangle dock, Diamond dock |

## Materiál a obrázky

Jedno světlo **zleva shora**, stíny měkké, krátké, vpravo dolů. Jeden pohled: kolmá projekce, kamera 68°, svislé stěny vidět jen na straně k hráči; pole zůstává čtverec. Svět mění jen světlo pozadí, vzhled z obchodu jen sklo zásilek nebo desky: barva, symbol, držáky a ovládání zůstávají. Písmo a šipky nikdy nejsou v obrázku. `backdrop-filter` nepoužívat.

## Portály

- Nový hráč jde rovnou do úrovně 1, jinak je hra na jedno klepnutí. Žádné vlastní tlačítko celé obrazovky. Čitelné při `devicePixelRatio` 1 od 821 × 462.
- Obyčejná cesta je vždy zelená, větší a nad videem. Jedna reklama = jedna odměna; po ní se odměna ukáže. Bez reklam jde všechno dál a žádné tlačítko není bez účinku.
- Vše přibalené, relativní cesty, `user-select: none`, stránka se neposouvá. Pozadí se vyhýbá tyrkysové pozadí Poki `#83FFE7`.
