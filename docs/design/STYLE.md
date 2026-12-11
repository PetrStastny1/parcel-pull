# Bible vzhledu: Parcel Pull

Stav: Sklo schváleno 10. 12. 2026, od 11. 12. podle Petrovy připomínky **bez bočního panelu: herní HUD a sklad v pozadí**. Závazné pro vývojáře i kontrolu.

- Podoba: snímky v [approved/](approved/), klikací předloha [prototype/index.html](prototype/index.html) (`?state=…`, seznam stavů je v souboru). Z předlohy se přebírá vzhled a rozměry, ne kód.
- Pohyb, zvuk, vibrace: [FEEL.md](FEEL.md). Obrázky a skládání desky: [assets/ASSETS.md](assets/ASSETS.md).
- Kde se vzhled v [BRIEF.md](../game/BRIEF.md) § 8–10 liší, platí tato bible. Pravidla hry, ukládání a odměny určuje BRIEF a PLAN.

## Principy

1. **Pro dospělé a teenagery.** Klidná kompozice, přesná typografie, poctivý materiál a světlo. Žádné postavičky, kreslené obrysy, konfety, výkřiky ani emoji.
2. **Hra, ne formulář.** Deska je největší a nejkrásnější věc na obrazovce. Dílky mají hmotu, tah je událost, výhra má jeden silný okamžik.
3. **Deska a brány jsou jeden předmět.** Doky a magnety sedí v rámu desky, vždy celé viditelné.
4. **Sytá barva patří zásilkám a dokům.** Sklad, text a ovládání jsou klidné.
5. **Jedna hlavní věc na obrazovce**: nejvýš jedno zelené tlačítko.
6. **Hra, ne web.** Žádný panel ani karta mimo okna a výsledek. Údaje stojí volně na pozadí, plochu mají jen pilulky a věci, na které se kliká.
7. **Tři materiály**: sklo je klid, barva je hra, kartáčovaný kov je pevný (držáky, zdi, ovládání). **Kov s bílou ploškou se dá stisknout**: hranatý je magnet, kulatý je tlačítko.
8. **Hloubka.** Vzadu světlý sklad, vpředu deska se svítící hranou, na ní lesklé kostky, na okraji fyzická tlačítka.

## Tokeny

`src/styles/tokens.css` je jediné místo s barvami. Jeden pevný režim, neřídí se systémem. Druhý vzhled (tmavý „Noční sklad“, až po vydání) přidá jen blok `[data-theme="night"]` se stejnými jmény a vlastní mapu obrázků. Proto:

- `<html data-theme="glass">`; hodnoty pod `:root,[data-theme="glass"]`. Délky, křivky a rozměry do tématu nepatří.
- V komponentě není žádná barva, přechod ani barevný stín. I `color-mix` bere vstupy z tokenů.
- Token se jmenuje podle **role**, ne podle barvy. Tokeny s `var(--s)` se počítají na `:root`, proto se `--s` nastavuje tam.
- Všechny cesty k obrázkům jdou z jedné mapy (návrh v ASSETS.md). Do CSS se z ní nastaví `--bg-image` a `--img-board`.

| Token | Hodnota | Role |
|---|---|---|
| `--ink` | `#16173A` | text, ikony, šipky; přímo na skladu aspoň 5,5:1 |
| `--ink-2` | `#45496F` | vedlejší text, jen na pilulce, dlaždici a kartě |
| `--ink-off` | `#5A5F84` | zakázané a zamčené |
| `--danger` | `#A81E2B` | jen „Nová hra“ a „Začít znovu“ |
| `--flame` | `#C2410C` | ikona série |
| `--bg`, `--bg-image` | `#B6D6FB`, `bg-*` | sklad v pozadí, než se načte, plná barva |
| `--halo` | bílá záře 2 / 8 / 22 / 44 px | `text-shadow` každého textu, který leží přímo na skladu |
| `--veil` | `#DBE4FFD9` | závoj pod dialogem |
| `--glow` | radiální bílá `#FFFFFFB3` → 0 | světlo za kartou výsledku |
| `--glass`, `--glass-edge` | přechod bílé 92–68 %, světlá hrana a stín `#3A46A8` | tlačítko, pilulka, dlaždice |
| `--metal`, `--metal-edge` | stříbrný kruhový přechod `#F4F5F9` až `#979EB0` | prstenec kulatého tlačítka, rámeček cíle |
| `--key-drop` | hrana 4 px `#7F88A2` a stín `#2F3DA8` | výška kulatého tlačítka nad podkladem |
| `--cap-face`, `--cap-edge`, `--cap-off` | bílá → `#D9E1FB`; `#E9EDF8` → `#DDE3F4` | bílá ploška tlačítka; zakázaná |
| `--socket`, `--socket-edge`, `--lamp-edge` | bílá → `#EEF2FF` | lůžko cíle prázdné; hrana rozsvíceného |
| `--rail`, `--rail-edge` | bílá 55 % | lišta pod dílkovým ukazatelem |
| `--haze`, `--haze-low` | `#EAF3FF` 55–82 %; 15–90 % odshora dolů | opar přes sklad na úrovních a v obchodě; na úvodu |
| `--pool` | radiální `#F4F9FF` 70 % → 0 | světlo za volným textem, bez viditelného okraje |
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
| `--lane-from`, `--lane-to`, `--lane-edge`, `--lane-neutral`, `--path-edge` | bílá 25–85 % | rozsvícený pruh a tečky |
| `--flash`, `--arrow-light`, `--rocker*` | bílá; `#C9CEDE`, `#4C5088` → `#16173A` | záblesk výhry, šipka doku, přepínací magnet |
| `--focus` | `#16173A` | obrys fokusu, nápovědy a návodu |

Přesné hodnoty přechodů a stínů: [prototype/tokens.css](prototype/tokens.css). Barva nikdy nestojí sama: zásilku a dok vždy určuje i symbol. Růžová (spínač a brána) je jen v obrázcích.

## Typografie

`system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif`, nic se nepřibaluje. Nejmenší písmo 13 px. Čísla `tabular-nums`. Písmo nikdy přes desku ani dílky.

| Role | Telefon na výšku | Nízké okno (< 560 px) | Počítač | Řez, prostrkání |
|---|---|---|---|---|
| Logo na úvodu | 62 | 34–44 | 9,4 % výšky, nejvýš 112 | 750, −3,5 % |
| Počet tahů | 12,5 % výšky, 66–112 | 21 % výšky, aspoň 58 | 18 % výšky, nejvýš 210 a 64 % pruhu | 780, −5 %; od 100 tahů × 0,74 |
| Nadpis výhry | 30 | 26 | 46 | 750, −4 % |
| Nadpis dialogu | 30 | 24 | 30 | 750, −3,5 % |
| Nadpis obrazovky | 24 | 20 | 3,2 % výšky, 24–38 | 700, −3 % |
| Hlavní tlačítko | 22 | 20 | 22–25 | 700 |
| Text návodu | 20 | 17 | 24 | 650 |
| Úroveň, mince | 19 | 15–16 | 2,8 % výšky, 23–33 | 650 |
| „Tahy“, „do N tahů“ | 15 | 14–15 | 2,4 % výšky, 20–29 | 650 |
| Tlačítko | 15–17 | 13–16 | 17–18 | 600 |
| Text dialogu | 17 | 15 | 17 | 500, řádek 1,4 |
| Popisek | 14–15 | 13 | 14–16 | 550–600 |

## Rozměry

- Mřížka 4 px. Okraj obsahu 12 px na telefonu, 8 px v nízkém okně (6 px pod 380 px výšky), 2,8 % výšky (18–34 px) na počítači.
- **Cíl dotyku aspoň 44 × 44 px.** Segmenty a záložky smějí být nižší, když cíl doplní neviditelný přesah (aspoň 44). Mezi cíli 8 px, mezi sousedními magnety stačí rozestup polí.
- Zaoblení: deska `0,5 s`, pole a dílek `0,2 s`; karta výsledku 40, dialog 36, dlaždice 20–26, v nízkém okně 18–28; tlačítka plně kulatá.

### Deska

- **Strana pole `s`** = celé číslo, největší, při kterém se vejde `(šířka + 1,64) × s` a `(výška + 1,98) × s` do volného místa, nejvýš 190. Rám kolem polí `0,72 s`, držáky ho přesahují nejvýš o `0,1 s`, dole má deska hranu a patky `0,38 s`. První řádek polí začíná `0,84 s` pod horním okrajem toho místa.
- Volné místo na výšku: shora `12 + 68 + 0,72 × číslo + 38` px, zdola 102 px, od krajů 2 px. Na šířku: celá výška bez 14 px nahoře i dole (nízké okno 6), po stranách aspoň 196 px (nízké okno 108) pro **pruhy** s HUD; deska je uprostřed okna. Návod ubere nahoře 60 px na výšku, 64 na šířku, 40 v nízkém okně.
- **Pruh** (`--wing`) je místo mezi krajem okna a držáky na desce. Od 400 px se HUD drží u desky, ne u kraje.
- **Cíl magnetu** je `s` podél hrany a `max(44 px, 0,82 s)` napříč (přesah jde ven z desky). Nejmenší naměřený: 63 × 52 px na 360 × 740 (4 × 5 polí, 8 magnetů).
- Dílek `0,84 s`, zásilka má symbol `0,4 s`, zeď vyplní celé pole.
- **Vrstvy zdola**: sklad, deska (stín, mléčnost i hrana jsou v obrázku, nic dalšího se na ni nekreslí), pole, spínač a otevřená brána, rozsvícený pruh, tečky a **zavřená brána**, magnety a doky, pak po řádcích shora dolů zeď, bedna a zásilky. Zavřená brána musí být pod doky, jinak zakryje jejich symbol.
- Telefon na výšku desku překlopí podle úhlopříčky (řádky ↔ sloupce, N ↔ W, E ↔ S). Je to jen zobrazení; čtečka a Tab se řídí tím, co je vidět.

## Rozvržení

- **Na výšku** (výška > 1,05 × šířka): nahoře pilulky a údaje, uprostřed deska nebo obsah, dole u palce kulatá tlačítka.
- **Na šířku**: deska nebo obsah uprostřed na plnou výšku, HUD v levém a pravém pruhu vedle ní, volně na skladu. **Žádný panel, žádný sloupec s podkladem.**
- **Nízké okno** (výška < 560): HUD v rozích, jinak stejné. **Velké okno** (od 1000 × 560): HUD větší a vystředěný na osu pruhu.
- Pozadí jde až do krajů. Nikdy posuv ani přesah: ověřeno na 390 × 844, 360 × 740, 390 × 664, 568 × 320, 640 × 360, 844 × 390, 821 × 462, 907 × 510, 1077 × 606, 1024 × 768, 1280 × 720, 1366 × 768, 1440 × 900, 1920 × 1080 a 2560 × 1080.
- `env(safe-area-inset-*)` na telefonu nahoře i dole.

### HUD ve hře

| Prvek | Na výšku | Na šířku | Velké okno |
|---|---|---|---|
| Úroveň, mince | pilulky 44 vlevo a vpravo nahoře | pilulky 36–40 v horních rozích | 56–78, na ose pruhu |
| „Tahy“ a číslo | uprostřed nad deskou | levý pruh, svisle uprostřed | stejně |
| Hvězdy, „do N tahů“ | vlevo od čísla, hvězda 32 | pod číslem, hvězda 26 | hvězda 34–56 |
| Ukazatel | přes celou šířku pod tím | pod hvězdami, 86 % pruhu, nejvýš 260 | stejně |
| Cíle | vpravo od čísla, 36 | pravý pruh: nízké okno v řadě pod mincemi 30, jinak svisle uprostřed pod sebou | 66–108 |
| Tlačítka | jedna řada: Domů 52, Krok zpět 62, **Nápověda 76**, Od začátku 62, Pauza 52 | vlevo dole Domů a Pauza, vpravo dole Krok zpět, Nápověda, Od začátku; 46–50, Nápověda 50–58 | 64–80, Nápověda 78–97 |

- Úzký pruh (pod 210 px, v nízkém okně pod 190): vpravo dole je Nápověda nad dvojicí Krok zpět a Od začátku.
- Pod 380 px šířky na výšku: hvězda 28, cíl 32, mezera tlačítek 8. Tablet na výšku (od 600 × 900): vše zhruba o čtvrtinu větší.
- Pořadí pro klávesnici a čtečku: magnety, Krok zpět, Nápověda, Od začátku, Pauza, Domů.

## Komponenty

| Prvek | Podoba | Stavy |
|---|---|---|
| **Hlavní tlačítko** | `--go`, výška 66 (dialog 62, nízké okno 50–54), bílý text, případně ikona přehrání vpravo | najetí −1 px nahoru; stisk 0,97; nikdy zakázané (místo něj text proč) |
| **Skleněné tlačítko** | `--glass`, výška 52 (nízké okno 46), kulaté | najetí o stupeň světlejší a −1 px; stisk 0,95; zakázané text `--ink-off` |
| **Za video** | skleněné tlačítko s ikonou klapky a konkrétní odměnou | vždy **pod** hlavním, nikdy zelené; bez dostupné reklamy se nekreslí |
| **Kulaté tlačítko** (herní) | kovový prstenec `--metal` s hranou a stínem `--key-drop`, v něm bílá ploška 82 % posunutá o 4 % nahoru; ikona 40 % průměru, tah 2,3; bez popisku, jméno v `aria-label` a `title` | najetí ploška o 3 % výš; stisk ploška klesne o 6 % a 0,95; zakázané `--cap-off`, ikona `--ink-off` |
| **Cenovka nápovědy** | bílá pilulka dole uvnitř tlačítka: mince a 20, při zásobě `2×`, při platbě videem jen klapka | nikdy nepřesahuje tlačítko |
| **Nástroj na úvodu** | kulaté tlačítko 64 (na šířku 8 % výšky, 50–92) s popiskem pod ním | jako kulaté; cílem je i popisek |
| **Zpět** | kulaté herní 48, vlevo nahoře | jako kulaté |
| **Křížek okna** | skleněný kruh 48 (nízké okno 44), vpravo nahoře | jako skleněné |
| **Cíl** | kovový rámeček, bílé lůžko, symbol v barvě zásilky; doručený celý v barvě zásilky, symbol bílý, záře | neklikací |
| **Pilulka s údajem** | sklo, ikona a číslo, výška podle HUD | neklikací, bez najetí |
| **Dialog** | `--card` na závoji; telefon dole přes šířku s okrajem 10, jinak střed, šířka 440 (denní odměna 600) | nadpis vlevo, křížek, jedno zelené |
| **Přepínač** | 58 × 34, jezdec 28; zapnuto `--go`, vypnuto `--track`; celý řádek 54 px je cíl | `role="switch"` |
| **Segmenty** | dráha `--track` (světy sklo), vybraný `--raised` | jazyk, světy |
| **Ukazatel** | výška 9 px, dráha `--track`, výplň `--gold-fill` | plní se přes `scaleX`; dílkový ukazatel tahů leží na `--rail` |
| **Krátká zpráva** | inkoustová pilulka, bílý text 16/600, 130 px nade dnem | 2,4 s, nic neblokuje |

Fokus klávesnice: obrys 3 px `--focus`, odsazení 3 px. Po dotyku a myši se nekreslí. Ikony Lucide (ISC) jako inline SVG, tah 2, zaoblené konce.

## Obrazovky

Snímky jsou v `approved/`, jméno `<obrazovka>-<phone|desktop|low>.webp`.

### Úvod ([telefon](approved/home-phone.webp), [počítač](approved/home-desktop.webp))
První spuštění úvod přeskočí a jde rovnou do úrovně 1. Hvězdy, série a mince; deska se zásilkou, která ve smyčce odjíždí do doku; logo; zelené **Pokračovat** (nová hra **Hrát**) s číslem první nedohrané úrovně; Úrovně, Obchod, Nastavení. Po celé kampani vede Pokračovat do Úrovní. Na šířku: logo nahoře uprostřed, deska 5 × 3, Pokračovat dole uprostřed, Nastavení vlevo dole, Úrovně a Obchod vpravo dole. Od poměru stran 1,5 a výšky 560 stojí vedle desky vlevo truhla a vpravo další vzhled, obojí s ukazatelem a bez karty. Bez úložiště „Postup se v tomhle prohlížeči neuloží.“: na výšku pod nástroji, na šířku nad Pokračovat.

### Hra ([telefon](approved/game-phone.webp), [počítač](approved/game-desktop.webp), [nízké okno](approved/game-low.webp), [dráha tahu](approved/game-path-phone.webp))
- HUD: počet tahů, cíle (jen barvy, které v úrovni jsou; doručená se rozsvítí), hvězdy, které teď platí, „do N tahů“ a dílkový ukazatel (dílek za tah, mezera za třetí hvězdou). Po překročení dvou hvězd „bez limitu“. Žádné odpočítávání.
- Najetí, fokus a stisk magnetu rozsvítí pruh a ukáže **tečkovanou dráhu** v barvě každého dílku až k místu, kde zastaví (čárkovaný obrys), nebo do doku.
- **Nápověda** má na cenovce minci a 20, se zásobou `2×`, pod 20 mincí klapku. Pod 20 mincí, bez zásoby a bez videa je zakázaná a bez cenovky.
- **Domů** a **Úrovně** s aspoň jedním tahem otevřou potvrzení.

### Návod ([telefon](approved/lesson-phone.webp))
Úrovně 1–5, 21, 41, 61: jeden text nad deskou (nejvýš dva řádky, přímo na pozadí) a ruka s obrysem na magnetu. Text zůstává celou úroveň. Ruka: úroveň 1 první tah; 2 a 21 první dva tahy; 3 první tah na doku B; 4, 41, 61 první tah; 5 bez ruky (hráč má zkusit past). Nic neblokuje a při návratu na začátek se ukáže znovu.

### Slepá cesta ([telefon](approved/deadend-phone.webp))
Žádné okno. Kolem Kroku zpět svítí zlatý kruh. Nápověda nic neúčtuje, jen tlačítkem Krok zpět zachvěje.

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
Jeden svět po 20 na obrazovku, bez posuvu: telefon 4 × 5, na šířku 5 × 4. Přepíná se záložkami nahoře: na výšku a v nízkém okně čísla (1–20), na počítači jména a hvězdy. Na šířku jsou Zpět, záložky a hvězdy v jednom řádku a mřížka je nejvýš 1,5 × výška okna. Otevře se svět první nedohrané úrovně. Dlaždice: dohraná sklo a hvězdy, **tři hvězdy zlatá**, první nedohraná **zelená** s přehráním, zamčená průsvitná se zámkem. Zamčený svět jde prohlížet.

### Obchod ([telefon](approved/shop-phone.webp), [počítač](approved/shop-desktop.webp))
**Živý náhled** vybraného vzhledu na malé desce. Na výšku pod ním Zásilky (5), Deska (4) a dole řádek vybrané položky. Na šířku dole jedna police se Zásilkami a Deskou vedle sebe a vpravo od náhledu název, stav a Koupit přímo na pozadí (sloupec 24 % šířky, 190–380 px).

| Stav | Dlaždice | Vybraná položka |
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
- **Nápověda** (předloha `?state=hint`): se zásobou „Použít nápovědu, máš N“; jinak „Ukázat za 20“ a pod tím „Ukázat za video“. Bez videa jen mince; bez mincí jen video a věta „Máš N mincí, potřebuješ 20.“
- **Opustit**, **Nová hra**: zelené je vždy bezpečné (Zůstat, Zrušit), s výchozím fokusem. Křížek, Escape a klepnutí vedle znamenají totéž.
- **Chyba úrovně**: Zkusit znovu, Domů. **Čekání** (reklama, úroveň nad 200 ms): točící kolečko a věta, nejde zavřít. **Video nedostupné**: krátká zpráva. **Načítání hry**: logo a ukazatel.

## Texty

Jen nové a změněné. Dosavadní klíče s jiným zněním se přepíšou, `outOfMoves*`, `extraMoves*`, `movesLeft*`, `routeBlocked` a `objective` odpadají.

| Klíč | Česky | Anglicky |
|---|---|---|
| `undo` | Krok zpět | Undo |
| `movesLabel` (místo `movesUnit*`) | Tahy | Moves |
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

## Prostředí a hloubka

- **Sklad** je pevná vrstva za vším (`#hall`, přesah 12 px): ulička s regály po stranách, úběžník uprostřed ve 36 % výšky (na výšku 30 %), světlíky nahoře, lesklá podlaha, vpravo dole dopravník. Pozadí je bez textu a log. Obrázky `bg-{1–5}` pro šířku, `bg-{1–5}-tall` pro výšku, číslo je svět; `cover`, na střed.
- **Čitelnost**: text leží na skladu bez podkladu. Pod texty v pruzích a v horní pětině je obrázek světlejší a bez ostrých hran. Kontrast inkoustu se měří na hotovém obrázku bez započtení záře: nejmíň 5,5 : 1.
- **Deska vystupuje** tlustou svítící hranou a stínem z obrázku. Výsledek a okna leží nad ní.
- **Ve hře je sklad ostrý, v nabídkách ustoupí**: na úvodu, úrovních a v obchodě je přes něj nehybná vrstva `--haze` (úvod `--haze-low`), při přechodu se prolne 200 ms.
- Za číslem tahů, textem návodu, truhlou a dalším vzhledem na úvodu a cenou v obchodě je `--pool`.
- **Paralaxa**: jen myš, sklad se posune proti kurzoru nejvýš o 8 px, `transform`, 600 ms ease-out. Na dotyku a při omezeném pohybu stojí.

## Materiál a obrázky

Jedno světlo **zleva shora**, stíny měkké, krátké, vpravo dolů. Dílky a deska mají jeden pohled: kolmá projekce, kamera 68°, svislé stěny vidět jen na straně k hráči; pole zůstává čtverec. Svět mění jen světlo skladu, vzhled z obchodu jen sklo zásilek nebo desky: barva, symbol, držáky a ovládání zůstávají. Písmo a šipky nikdy nejsou v obrázku. `backdrop-filter` nepoužívat.

## Portály

- Nový hráč jde rovnou do úrovně 1, jinak je hra na jedno klepnutí. Žádné vlastní tlačítko celé obrazovky. Čitelné při `devicePixelRatio` 1 od 821 × 462.
- Obyčejná cesta je vždy zelená, větší a nad videem. Jedna reklama = jedna odměna; po ní se odměna ukáže. Bez reklam jde všechno dál a žádné tlačítko není bez účinku.
- Vše přibalené, relativní cesty, `user-select: none`, stránka se neposouvá. Pozadí se vyhýbá tyrkysové pozadí Poki `#83FFE7`.
