# Kontrakty mezi oblastmi

## Úrovně

`src/levels/index.ts` exportuje `levels: readonly Level[]` v pořadí kampaně, `legacyLevelIds: Readonly<Record<number, number>>` s původními čísly 13–15 a novými čísly stejných desek a `loadDistances(level: Level): Promise<DistanceTable>`. Prvních 12 má stejné ID i data.

Typy jsou v `src/game/logic/game.ts`:

- `State` = `{ A, B, C }` (index pole od 0, `-1` je doručená nebo nepoužitá krabice) a navíc `crate` (index pole bedny) právě na deskách s bednou a `polarity` (bitová maska, nastavený bit = odpuzování) právě na deskách s přepínacím magnetem. Deska bez nových prvků má stav beze změny jen s `A, B, C`.
- `Magnet` = `{ id, side, index, lane, parcel?, toggle? }`. `toggle` je číslo bitu polarity (0 nebo 1) u přepínacího magnetu, bity jdou v pořadí řešiče. `id` je kód z manifestu, například `W2T`.
- `Board` = `{ id, width, height, walls, gate?, magnets, initial: State }`, kde `gate` = `{ cell, switch }` jsou indexy brány a spínače.
- `Level` = `Board & { minimum }`. Tabulka vzdáleností už není součástí `Level`.
- `DistanceTable` = `Readonly<Partial<Record<string, number>>>` mapuje `positionKey(state)` na počet tahů do výhry. Chybějící klíč znamená zablokovanou trasu.

Pravidla: `pull(board, state, magnet)` vrátí nový stav, nebo stejný objekt při bezvýsledném tahu. `isWon(state)` hodnotí jen krabice. `isRepelling(state, magnet)` vrací aktuální polaritu magnetu a `isGateOpen(board, state)` stav brány pro příští tah. `positionIndex` a `positionKey` kódují stav podle BRIEF §5. Pro desky 1–40 dávají stejné klíče jako dřív.

Tabulky: `src/levels/distances/<id>.json` je objekt `{ klíč: vzdálenost }` pro každou desku, `src/levels/minimums.json` je pole minim v pořadí manifestu. Obojí vytvoří `npm run generate:tables`. `loadDistances` je načte dynamickým importem `./distances/${id}.json`. Vite každou tabulku sestaví jako samostatný soubor `assets/<id>-<hash>.js`, v dev režimu je požadavek `/src/levels/distances/<id>.json?import`. Při chybě sítě Promise selže a opakované volání požadavek zopakuje. Ověřeno v Chromiu i WebKitu (QA na produkčním buildu, přerušené spojení i HTTP 503). Ve Firefoxu ověřené není (starší verze mohly selhaný import modulu uložit a opakování by bez obnovení stránky nepomohlo). Nápověda projde `level.magnets` a vybere první účinný tah, který sníží vzdálenost o 1.

Hra (`src/main.ts`) při otevření desky nejdřív načte tabulku a teprve pak desku aktivuje, uloží pokus a vyšle gameplayStart. Do načtení je vstup zablokovaný. Po 200 ms bez výsledku ukáže dialog `levelLoading`. Po selhání, nebo když tabulka nedorazí do 10 s, ukáže dialog `levelLoadFailed` s akcemi `retry` a `levels`. Pozdní výsledek pokusu, kterému vypršel limit, hra zahodí: desku neaktivuje a nic neuloží. Po selhání požadavku (přerušené spojení, HTTP 503) Retry pošle nový požadavek; ověřeno v Chromiu i WebKitu. Když požadavek doběhne s poškozeným obsahem (HTTP 200, modul nejde zpracovat), prohlížeč si chybu uloží do module mapy a Retry nový požadavek nepošle ani v Chromiu, ani ve WebKitu; pomůže obnovení stránky. Když původní požadavek po limitu dál visí, Retry v Chromiu čeká na tentýž požadavek v module mapě a nový nepošle. Deska se načte, pokud požadavek doběhne během tohoto pokusu; jinak po dalších 10 s přijde stejná chyba. Když prohlížeč visící požadavek ukončí, čekající pokus skončí chybou a další Retry pošle nový požadavek. Do té doby pomůže obnovení stránky. Ve WebKitu Retry v tomto případě pošle nový požadavek. Ve Firefoxu ověřené není. Výběr úrovní otevřený z chyby se tlačítkem Back vrací do chyby.

## Portály

Normativní typy v `src/platform/contract.ts`. `src/platform/index.ts` exportuje asynchronní `createPlatform(): Promise<Platform>`. Bez Vite konfigurace je režim lokální. `VITE_PLATFORM=crazygames` nebo `poki` volí produkční adaptér; `VITE_CRAZYGAMES_LAUNCH=basic` zakáže oba typy reklam. Při chybě inicializace se hra rozběhne lokálně. Podpora žádosti není dostupnost konkrétního videa.

Hra volá loading a gameplay metody ve správném okamžiku, páruje start/stop a blokuje vstupy během vlastního reklamního stavu. Adaptér normalizuje odpovědi a nevytváří žádné vlastní herní přechody. `record` dostává hotovou interní událost, portál ji přeloží jen na podporovaná měření.

V dev režimu může Playwright přes `window.__parcelTestPlatform` dodat řízený adaptér před otevřením stránky; produkční build tuto cestu nepoužívá. Testy řeší dynamickou viditelnost přes skutečnou událost DOM a přehrání přes řízené reklamní Promise.

## Uložení

Verzovaný záznam v localStorage pod klíčem `parcel-pull.profile`, verze 4: `{ version, sound, language?, hints, results: { [id]: { moves, stars } }, run?, streak, coins }`. `streak` je aktuální série výher a `coins` mince z truhel (nezáporná celá čísla). Když klíč chybí, jednorázově se naimportuje verze 3 z `parcel-pull.campaign` (jinak verze 1–2 z `parcel-pull.progress`): `streak = 0`, `coins = 100 × ⌊počet výsledků / 10⌋`. Starší klíče se nikdy nezapisují ani nemažou. `run` = `{ level, positions: State, history: State[], won, bonus, bonusRequested }`. Pole `crate` a `polarity` ve stavech `positions` i `history` jsou jen na deskách, které bednu nebo přepínací magnet mají, takže převáděné uložení verze 1 a 2 bez nich zůstává platné. Validace při startu používá jen manifest, minima a typy stavu, tabulku vzdáleností nepotřebuje. Pokus se zahodí, když bedna stojí mimo desku, na zdi nebo na krabici, polarita není celé číslo od 0 do `2^n − 1`, nebo stav nese bednu či polaritu na desce bez nich. Nové rozhraní uloží číselnou zásobu nápověd. První dokončení každé třetí odlišné desky přidá jednotku do zásoby s kapacitou tři. Limit použití a limit reklamního požadavku jsou v paměti relace na úroveň. Zachování starších úrovní a migrace přemapovaných desek budou přesně určeny rozhodnutím arbitra.

Starší sestavení (40 úrovní) ukládaly pod klíčem `parcel-pull.progress` verze 2 a při každém zápisu zahodily vše mimo úrovně 1–40. Proto nová verze tento klíč nikdy nezapisuje ani nemaže a čte ho jen jednou. Když klíč `parcel-pull.campaign` chybí a `parcel-pull.progress` obsahuje platnou verzi 1 nebo 2, stávající validace a migrace záznam převedou (výsledky, hvězdy, zásobu nápověd a platný rozehraný pokus) a výsledek se hned zapíše do nového klíče. Když nový klíč existuje, i poškozený nebo neplatný, starý se nepřevádí a hra začne s prázdným postupem. Po převodu se ze starého klíče nic nepřebírá. Známé omezení: výhry 1–40 získané po převodu ve staré kartě se do nové verze nepřenesou. Zvuk a jazyk zůstávají ve sdílených klíčích `parcel-pull.progress.sound` a `parcel-pull.progress.language`.

Převod v1 ponechá výsledky 1–12 a remapuje výsledky 13–15 podle identity desky. Zachová nejlepší tahy a hvězdy. Dříve dohranou přesunutou desku lze opakovat, aniž by to odemklo nehrané sousední desky. Continue obnoví validní jedinou uloženou rozehranou desku i po přesunu mimo běžně odemčenou část; výběr jiné desky tento pokus nahradí. Hranice kampaně je první chybějící výhra v souvislé posloupnosti. Následující deska po výhře nebo celý souhrn se nabídnou jen při běžném postupu. Převod jednou přizná počáteční zásobu `min(3, floor(počet skutečných výher / 3))`; čistá hra má nulu.

CrazyGames může přes volitelnou `watchMuted` předat počáteční hodnotu portálového ztlumení a jeho změny. Hlasitost je zapnutá jen pokud to současně dovolí hráčova volba, portál, viditelnost karty a stav reklamy. Volba portálu lokální nastavení nepřepisuje.

CrazyGames může přes volitelnou `recordCompletion` dostat skutečný podíl dokončené kampaně (0–100) po načtení validovaného uložení a po první výhře každé desky. Podíl se počítá z počtu odlišných výher a počtu desek, včetně validních přemapovaných výsledků.
