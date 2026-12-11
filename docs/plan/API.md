# Kontrakty mezi oblastmi

## Úrovně

`src/levels/index.ts` exportuje `levels: readonly Level[]` v pořadí kampaně, `tutorialLevels` s čísly návodných úrovní a `loadDistances(level: Level): Promise<DistanceTable>`.

Typy jsou v `src/game/logic/game.ts`:

- `State` = `{ A, B, C }` (index pole od 0, `-1` je doručená nebo nepoužitá krabice) a navíc `crate` (index pole bedny) právě na deskách s bednou a `polarity` (bitová maska, nastavený bit = odpuzování) právě na deskách s přepínacím magnetem. Deska bez nových prvků má stav beze změny jen s `A, B, C`.
- `Magnet` = `{ id, side, index, lane, parcel?, toggle? }`. `toggle` je číslo bitu polarity (0 nebo 1) u přepínacího magnetu, bity jdou v pořadí řešiče. `id` je kód z manifestu, například `W2T`.
- `Board` = `{ id, width, height, walls, gate?, magnets, initial: State }`, kde `gate` = `{ cell, switch }` jsou indexy brány a spínače.
- `Level` = `Board & { minimum }`. Tabulka vzdáleností už není součástí `Level`.
- `DistanceTable` = `Readonly<Partial<Record<string, number>>>` mapuje `positionKey(state)` na počet tahů do výhry. Chybějící klíč znamená zablokovanou trasu.

Pravidla: `pull(board, state, magnet)` vrátí nový stav, nebo stejný objekt při bezvýsledném tahu. `isWon(state)` hodnotí jen krabice. `isRepelling(state, magnet)` vrací aktuální polaritu magnetu a `isGateOpen(board, state)` stav brány pro příští tah. `positionIndex` a `positionKey` kódují stav podle BRIEF §5. Pro desky 1–40 dávají stejné klíče jako dřív.

Tabulky: `src/levels/distances/<id>.json` je objekt `{ klíč: vzdálenost }` pro každou desku, `src/levels/minimums.json` je pole minim v pořadí manifestu. Obojí vytvoří `npm run generate:tables`. `loadDistances` je načte dynamickým importem `./distances/${id}.json`. Vite každou tabulku sestaví jako samostatný soubor `assets/<id>-<hash>.js`, v dev režimu je požadavek `/src/levels/distances/<id>.json?import`. Při chybě sítě Promise selže a opakované volání požadavek zopakuje. Ověřeno v Chromiu i WebKitu (QA na produkčním buildu, přerušené spojení i HTTP 503). Ve Firefoxu ověřené není (starší verze mohly selhaný import modulu uložit a opakování by bez obnovení stránky nepomohlo). Nápověda projde `level.magnets` a vybere první účinný tah, který sníží vzdálenost o 1.

Hra (`src/main.ts`) při otevření desky nejdřív načte tabulku a teprve pak desku aktivuje, uloží pokus a vyšle gameplayStart. Do načtení je vstup zablokovaný. Po 200 ms bez výsledku ukáže dialog `levelLoading`. Po selhání, nebo když tabulka nedorazí do 10 s, ukáže dialog `levelLoadFailed` s akcemi `retry` a `levels`. Pozdní výsledek pokusu, kterému vypršel limit, hra zahodí: desku neaktivuje a nic neuloží. Po selhání požadavku (přerušené spojení, HTTP 503) Retry pošle nový požadavek; ověřeno v Chromiu i WebKitu. Když požadavek doběhne s poškozeným obsahem (HTTP 200, modul nejde zpracovat), prohlížeč si chybu uloží do module mapy a Retry nový požadavek nepošle ani v Chromiu, ani ve WebKitu; pomůže obnovení stránky. Když původní požadavek po limitu dál visí, Retry v Chromiu čeká na tentýž požadavek v module mapě a nový nepošle. Deska se načte, pokud požadavek doběhne během tohoto pokusu; jinak po dalších 10 s přijde stejná chyba. Když prohlížeč visící požadavek ukončí, čekající pokus skončí chybou a další Retry pošle nový požadavek. Do té doby pomůže obnovení stránky. Ve WebKitu Retry v tomto případě pošle nový požadavek. Ve Firefoxu ověřené není. Výběr úrovní otevřený z chyby se tlačítkem Back vrací do chyby.

## Obrazovky

`src/main.ts` drží stav hry a rozhoduje, která obrazovka je vidět. Obsah kreslí `src/ui/screens/<obrazovka>.ts`: dostane data a obsluhu akcí parametrem a na stav `main.ts` nesahá.

- Okna exportují `renderX(pane, data, akce)`, kde `Pane` (`src/ui/dialog.ts`) je `{ copy, details, add }`: texty, prostor pro obsah a přidání tlačítka do řady akcí. Okno po každé změně vykreslí `main.ts` znovu celé.
- `createTitleScreen` a `createHud` vytvoří trvalou obrazovku a vrátí její části, `render`/`show`, `translate` a `showSound`.
- Styly: `src/styles/{base,board,hud,title,won,levels,shop,windows}.css`. Barvy jsou jen v `tokens.css` a cesty k obrázkům jen v `src/ui/images.ts`.
- Nasazené vzhledy jsou na `<html>` jako `data-parcel="parcel-1"` až `parcel-5` a `data-board="board-1"` až `board-4`.

## Portály

Normativní typy v `src/platform/contract.ts`. `src/platform/index.ts` exportuje asynchronní `createPlatform(): Promise<Platform>`. Bez Vite konfigurace je režim lokální. `VITE_PLATFORM=crazygames` nebo `poki` volí produkční adaptér; `VITE_CRAZYGAMES_LAUNCH=basic` zakáže oba typy reklam. Při chybě inicializace se hra rozběhne lokálně. Podpora žádosti není dostupnost konkrétního videa.

Hra volá loading a gameplay metody ve správném okamžiku, páruje start/stop a blokuje vstupy během vlastního reklamního stavu, tedy od žádosti. `requestAd(kind, onStarted)` zavolá povinné `onStarted` až ve chvíli, kdy se reklama opravdu začne přehrávat; teprve pak hra ztichne a po jakémkoli výsledku se zvuk vrátí. První `gameplayStart` po načtení odejde nejdřív s prvním dotykem nebo klávesou. Adaptér normalizuje odpovědi a nevytváří žádné vlastní herní přechody. `record` dostává hotovou interní událost, portál ji přeloží jen na podporovaná měření.

V dev režimu může Playwright přes `window.__parcelTestPlatform` dodat řízený adaptér před otevřením stránky; produkční build tuto cestu nepoužívá. Testy řeší dynamickou viditelnost přes skutečnou událost DOM a přehrání přes řízené reklamní Promise.

## Uložení

Verzovaný záznam v localStorage pod klíčem `parcel-pull.save`, verze 5:
`{ version, campaign, sound, music, vibration, language?, hints, results: { [id]: { moves, stars } }, run?, streak, coins, chestsOpened, daily?, firstVisit?, paidStars: { [id]: stars }, owned: string[], equipped: { parcel, board }, claimsIssued, doubling?: { id, level, coins } }`.
Všechna čísla jsou nezáporná celá čísla.

- `campaign`: počet Nových her, `reset` ho zvýší o 1. Záznam bez něj je v první kampani (0).
- `results`: nejlepší tahy a hvězdy dohrané úrovně. Výsledek s menším počtem tahů, než je minimum desky, se při čtení nezahodí: tahy se dorovnají na minimum a hvězdy zůstanou. Počet tahů, který není kladné celé číslo, výsledek zneplatní.
- `run` = `{ level, positions: State, history: State[], won }`. Bez limitu délky, starší pole (`bonus`, `bonusRequested`) se ignorují. Pole `crate` a `polarity` ve stavech jsou jen na deskách, které bednu nebo přepínací magnet mají. Pokus se zahodí, když bedna stojí mimo desku, na zdi nebo na krabici, polarita není celé číslo od 0 do `2^n − 1`, nebo stav nese bednu či polaritu na desce bez nich. Validace potřebuje jen manifest, minima a typy stavu, ne tabulku vzdáleností. Pokus se obnoví jen na úrovni, kterou dovolí otevřít výběr (`isOpenLevel`: odemčená nebo s výsledkem). Rozehraný pokus z verze nižší než 5 se při převodu zahodí.
- `streak` je série výher. Vynuluje ji jen `breakStreak` (opuštění rozehrané úrovně) a `reset` (Nová hra); Od začátku ji nechá.
- `coins`: mince z hvězd, truhel, denní odměny. Zůstatek nikdy neklesne pod 0. `chestsOpened` počet vyplacených desítek.
- `paidStars`: nejvyšší vyplacený počet hvězd úrovně, trvale odděleně od `results`. Mince za výsledek = 5 × (hvězdy výsledku − vyplacené hvězdy úrovně), nejméně 0, připsané týmž zápisem jako výsledek. `reset` (Nová hra) `paidStars` nemaže. Hvězdy z `results` převáděných z verzí 1–4 se berou jako vyplacené. Při čtení se bere vyšší z `paidStars` a hvězd z `results`.
- `owned`: vlastněné placené položky katalogu (`src/game/rewards.ts`), `equipped`: vybraná položka každého slotu. Neznámá ID se při čtení zahodí a nevlastněná vybraná se vrátí na výchozí. `reset` je ponechá.
- `doubling`: nárok na zdvojení hvězdových mincí poslední výhry. `id` je jedinečné číslo nároku z počítadla `claimsIssued`, které jen roste a `reset` ho nechá. Volající si `doubling.id` uloží před spuštěním reklamy a po ní ho předá jako `doubleCoins`; zápis ho uvnitř zámku porovná s aktuálním nárokem a při neshodě nic nevyplatí ani nespotřebuje. Vznikne zápisem výsledku, který vyplatil mince (truhla se nepočítá), a uplatní se nebo zanikne jedním zápisem: `doubleCoins` se shodným `id` ho spotřebuje, uložení nerozehraného pokusu (start další úrovně, opakování) a `reset` ho smažou. Při čtení se zahodí, když neodpovídá uloženému vyhranému pokusu.

Zápis změn je jediné místo `applyProgressChange` uvnitř zámku `navigator.locks` nad čerstvě přečteným profilem, takže ani dvě karty nepřipíší nárok či koupi dvakrát. Změna nese `campaign` (kampaň, ve které se otevřela deska na obrazovce), `run`, `result`, `breakStreak`, `reset`, `spendHint`, `buyHint`, `claimDaily`, `doubleCoins` (`id` nároku), `buyItem` a `equipItem`. Odpověď říká, kolik mincí přibylo (`starCoins`, `doubled`, `dailyCoins`, `chest`) a zda koupě proběhla (`purchased`). Když je `campaign` změny starší než uložená, `run`, `result`, `breakStreak`, `spendHint` a `buyHint` se zahodí a odpověď má `outdated`.

Převod: když klíč `parcel-pull.save` chybí, jednorázově se naimportuje první existující z klíčů `parcel-pull.profile` (verze 4), `parcel-pull.campaign` (verze 3) a `parcel-pull.progress` (verze 1–2); poškozený nebo neplatný klíč se nepřeskakuje, začíná se s prázdným postupem. Verze 1–3 dostanou `streak = 0` a `coins = 100 × ⌊počet výsledků / 10⌋`. Verze 4 se převádí beze ztráty: zůstanou hvězdy a hotové úrovně, mince, truhly, denní řada, první návštěva, zásoba nápověd, série a nastavení. Starší klíče se nikdy nezapisují ani nemažou. Nové rozhraní ukládá číselnou zásobu nápověd. První dokončení každé třetí odlišné desky přidá jednotku do zásoby s kapacitou tři. Limit použití nápovědy na úroveň je v paměti relace. Reklama na nápovědu jde nejvýš jednou za 60 s (`canWatchHintVideo(poslední, nyní)` v `src/game/rewards.ts`, čas dodává volající; po uplynutí se nabídka sama obnoví); nápověda za mince a ze zásoby pauzu nemá. 

Starší sestavení (40 úrovní) ukládaly pod klíčem `parcel-pull.progress` verze 2 a při každém zápisu zahodily vše mimo úrovně 1–40. Proto nová verze tento klíč nikdy nezapisuje ani nemaže a čte ho jen jednou. Ze stejného důvodu má verze 5 vlastní klíč: sestavení s verzí 4 by ji v `parcel-pull.profile` přepsalo prázdným postupem. Když novější klíče chybí a `parcel-pull.progress` obsahuje platnou verzi 1 nebo 2, stávající validace a migrace záznam převedou (výsledky, hvězdy a zásobu nápověd; rozehraný pokus se zahodí) a výsledek se hned zapíše do nového klíče. Když nový klíč existuje, i poškozený nebo neplatný, starý se nepřevádí a hra začne s prázdným postupem. Po převodu se ze starého klíče nic nepřebírá. Známé omezení: výhry získané po převodu ve staré kartě se do nové verze nepřenesou. Zvuk a jazyk zůstávají ve sdílených klíčích `parcel-pull.progress.sound` a `parcel-pull.progress.language`.

Převod v1 ponechá výsledky pod jejich čísly jako ostatní verze. Úroveň s výsledkem jde opakovat i mimo souvislou řadu, aniž by to odemklo nehrané sousední úrovně. Continue obnoví validní jedinou uloženou rozehranou desku, i dohranou mimo souvislou řadu výher; výběr jiné desky tento pokus nahradí. Hranice kampaně je první chybějící výhra v souvislé posloupnosti. Následující deska po výhře nebo celý souhrn se nabídnou jen při běžném postupu. Převod jednou přizná počáteční zásobu `min(3, floor(počet skutečných výher / 3))`; čistá hra má nulu.

CrazyGames může přes volitelnou `watchMuted` předat počáteční hodnotu portálového ztlumení a jeho změny. Hlasitost je zapnutá jen pokud to současně dovolí hráčova volba, portál, viditelnost karty a stav reklamy. Volba portálu lokální nastavení nepřepisuje.

CrazyGames může přes volitelnou `recordCompletion` dostat skutečný podíl dokončené kampaně (0–100) po načtení validovaného uložení a po první výhře každé desky. Podíl se počítá z počtu odlišných výher a počtu desek.
