# Předání: 100 úrovní a nové překážky

## Potvrzeno Petrem (30. 11. 2026)

Tyto výklady zadání rozhodl arbitr a Petr je potvrdil odpovědí „ok pokračuj“ na předání PR #10 (podrobně v [LOG](../decisions/LOG.md)):

1. **„Kostka-překážka, která mění polohu“** je pohyblivá bedna. Magnety ji táhnou stejně jako krabice, desku nikdy neopustí a na výhru nemá vliv. Nejde o zeď, která se pohybuje sama.
2. **„Změna magnetického pólu, šipka doprava bude doleva“** je přepínací magnet. Po každém účinném tahu přepne přitahování na odpuzování a zpět a otočí šipku.
3. **Spínač a brána** jsou náš vlastní nápad podle výzvy „použij vlastní představivost“. Brána je otevřená, jen když na spínači stojí krabice nebo bedna.
4. **„Zvyš obtížnost“** se týká nových úrovní 41–100. Úrovně 1–40 zůstaly beze změny, aby hráči nepřišli o uložený postup.

Herní pole jsme záměrně nezvětšili, zůstává nejvýše 5 × 4. Větší pole by se na nejmenších podporovaných obrazovkách (320 × 480 a 568 × 320) nevešlo s dotykovými cíli 44 px. Šlo by to jen za cenu přestavby rozvržení nebo menších, hůř zasáhnutelných tlačítek.

## Co je hotové

Kampaň má 100 úrovní. Úrovně 1–40 se nezměnily. Nových 60 úrovní postupně zavádí tři nové prvky a ztěžuje se:

| Úrovně | Obsah | Minimum tahů |
|---|---|---|
| 41–52 | bedna (41 je výuková) | 4, pak 15–22 |
| 53–64 | přepínací magnet, někdy i s bednou (53 je výuková) | 4, pak 17–24 |
| 65–76 | spínač a brána, někdy i s bednou (65 je výuková) | 4, pak 17–24 |
| 77–88 | dva nové prvky na desce, každá dvojice 4× | 20–26 |
| 89–100 | všechny tři prvky na desce | 22–27 |

Pro srovnání: úrovně 29–40 mají medián 19 tahů, úrovně 77–88 medián 23 a úrovně 89–100 medián 25,5. Rezerva tahů je u nových úrovní 1, takže limit je vždy minimum + 1. Každý nový prvek na každé generované desce je nutný. Bez něj by deska měla jiné minimum, nebo by nešla vyřešit.

Na výukových deskách 41, 53 a 65 se nový prvek na 1,5 s zvýrazní. Zvýraznění neblokuje hraní a při omezeném pohybu je statické. Čtečka obrazovky v češtině i angličtině oznámí polohu bedny, spínače a brány, stav brány a polaritu přepínacího magnetu. Výběr úrovní se otevře rovnou na další nehrané úrovni a zamčené úrovně mají ikonu zámku.

Tabulky pro nápovědu a detekci zablokované cesty se stahují pro každou desku zvlášť, až když ji hráč otevře. První stažení hry má 24 461 B gzip (limit je 500 kB) a hra je ovladatelná do 0,8 s.

## Akceptační kritéria celku

| # | Kritérium | Jak ověřeno | Výsledek |
|---|---|---|---|
| 1 | 100 desek, desky 1–40 a jejich tabulky shodné s `main` | Test otisku SHA-256 proti `main`. Nezávisle reviewer i QA bajt po bajtu. | splněno |
| 2 | Rozložení 41–100, výukové desky | `tools/solver/campaign.test.ts`, QA scénář 2 | splněno |
| 3 | Deterministický generátor, deduplikace, každý prvek nutný | Unit testy, plná reprodukce výběru (19 min), QA vlastním generátorem a řešičem | splněno |
| 3a | Rostoucí obtížnost | Unit test (pořadí a mediány 19 / 23 / 25,5) | splněno |
| 4 | 100 desek projde řešičem, rezerva 1 | Unit testy, QA vlastním řešičem | splněno |
| 5 | Pravidla nových prvků včetně okrajových případů a Undo | `src/game/logic/game.test.ts`, `src/game/run.test.ts`, řešič proti nezávislému výčtu tahů | splněno |
| 6 | Tabulky po deskách, načítání a chyba, rozpočet, měření | `e2e/table-loading.spec.ts`, `tools/performance/budget.test.ts` (v `npm test`), `measure.mjs` 1, 12 a 92 na produkčním buildu | splněno, viz známá omezení |
| 7 | Staré uložení, odemčení 41, obnovení s bednou a polaritou | Unit testy uložení, e2e, QA scénáře 14–17 | splněno |
| 8 | Odlišení prvků tvarem a vzorem, čtečka, schválená klíčová obrazovka | Arbitr schválil ve 2. kole, vizuální kontrola, e2e | splněno |
| 9 | Výukové zvýraznění 41, 53 a 65 | e2e s řízenými hodinami, QA scénář 19 | splněno |
| 10 | Výběr 1–100, úvodní obrazovka 100/300, souhrn po 100 | e2e, QA scénáře 20–22, vizuální kontrola | splněno |
| 11 | Nápověda, Route blocked a Out of moves s novými prvky | e2e na deskách 46, 53 a 65, QA na 59, 66, 85, 92 a 100 | splněno |
| 12 | Průchod všech 100 řešení, rozvržení při minimálních rozměrech | e2e „plays all hundred solutions“, rozšířený test kompaktního rozvržení, QA 48 kombinací | splněno |
| 13 | BRIEF, API.md a `docs/design/` odpovídají chování | Reviewer, QA zčásti | splněno |
| 14 | Zelené CI pull requestu | `gh pr checks 10` | splněno (zelené) |

## Kontroly

- **Lokálně** na `release/hundred-levels`: lint, typecheck, 64 unit testů, build a 99 e2e testů prošly.
- **Měření** (`tools/performance/measure.mjs`, produkční build, 5 Mb/s, RTT 100 ms, CPU 4×):
  - úroveň 1: ovladatelná za 820 ms, 2 tahy, 20/20 snímků do 17 ms,
  - desky 12 a 92: 10 tahů, 100/100 snímků do 17 ms, žádný dlouhý úkol při tahu,
  - největší tabulka: 95 243 B gzip.
- **Reviewer:**
  - Každý balíček prošel nezávislým review.
  - Nálezy major opravené: chybějící test filtrů pro desky 42–100, splývající fokus ve výběru úrovní (2 kola), nevýrazný fokus na označené úrovni, Retry při visícím požadavku (rozhodnuto dokumentací).
  - Review celku nenašlo žádný blocker ani major.
- **QA celku:** 27 scénářů, žádný blocker ani major. Kromě vlastního řešiče a generátoru ověřilo i převod starých uložení a ztížená prostředí. Tři drobné nálezy jsou opravené: tykání, automatický test rozpočtu a časový limit načtení.
- **Vizuální kontrola:**
  - Vizuální kontroloři prošli 384 snímků (en a cs, světlý a tmavý režim, tři rozměry).
  - Opravené nálezy: kontrast kruhu přepínacího magnetu, výuka vs. fokus, otevření výběru úrovní na další úrovni, zalomení hvězd, ikona zámku.
  - Schválené obrazovky jsou v [docs/design/approved](../design/approved/), co z nich platí, popisuje [README](../design/README.md).
- **Druhý názor (Codex): čeká.** Při prvním spuštění byl diff s tabulkami příliš velký. Druhé spuštění, bez tabulek, skončilo na vyčerpaném limitu účtu Codex (do 3. 12. 2026). Příkaz pro Petra:

```bash
cd /Users/petrstastny/Documents/Projekty/hry/parcel-pull && git checkout release/hundred-levels && git diff main...HEAD -- . ':(exclude)src/levels/distances/*' ':(exclude)src/levels/distances.json' | codex exec --sandbox read-only "Jsi nezávislý reviewer. Zadání a akceptační kritéria jsou v docs/plan/PLAN.md. Na vstupu je diff git diff main...HEAD bez generovaných tabulek. Nic neměň. Zaměř se na správnost pravidel a řešiče, dopad na uložená data hráčů (v1, v2) a nesplněná kritéria. Výstup česky, nálezy ve tvaru [blocker|major|minor] soubor:řádek – co, proč, jak opravit."
```

## Uložená data

Formát uložení zůstává ve verzi 2. Nová pole pro bednu a polaritu jsou nepovinná. Uložení verze 1 a 2 se načtou beze ztráty, včetně rozehrané desky. Ověřily to testy i QA na skutečném uložení z `main`. Hráč, který má vyhrané úrovně 1–40, má po aktualizaci odemčenou úroveň 41. Databáze ani migrace se projektu netýkají.

## Nové závislosti

Žádné. Ikona zámku je převzatá z Lucide (ISC, odvozená z Feather, MIT). Copyright je v buildu, plné texty licencí jsou v `THIRD_PARTY_NOTICES.md`.

## Co ověřené není

- **Firefox na macOS:** Playwright Firefox na tomto Macu (macOS 27.2) nejde spustit („Could not find profile folder“) a připojit instalaci běžného Firefoxu zakázalo oprávnění. Firefox je proto ověřený jen na Linuxu (viz Ověření v dalších prohlížečích). Pravděpodobně se tam projeví stejný problém se zkratkami jako v Safari.
- **Druhý názor Codexu:** čeká, viz výše. Limit účtu trvá do 3. 12. 2026.
- **Živé portály** (CrazyGames, Poki) a limity balíku buildu na nich (velikost, 100 souborů tabulek navíc): je potřeba ověřit před zveřejněním.
- **Skutečné dotykové gesto mimo tlačítko ve WebKitu a Firefoxu:** ověřeno jen syntetickými Pointer Events. Test s CDP běží jen v Chromiu.

## Ověření v dalších prohlížečích (1. 12. 2026)

- **WebKit (Playwright, macOS):** celá e2e sada, 97 z 99 testů prošlo. Dva neprošlé testy jsou vázané na Chromium: jeden používá CDP, druhý počítá s tím, že Tab přechází mezi tlačítky, což WebKit na macOS ve výchozím nastavení nedělá. Ruční náhrady obou testů prošly. Ručně jsou zahrané desky 41, 53, 65 a 92 včetně Undo, obnovení stránky, chyby načtení a Retry.
- **Firefox (Playwright, Linux v oficiálním kontejneru `mcr.microsoft.com/playwright:v1.65.1-noble`, Node 26.13.1):** celá e2e sada, 91 z 99 testů prošlo. Osm neprošlých nejsou chyby hry:
  - ve třech testech vrací `boundingBox` ve Firefoxu 43,99998 px místo 44 px, v DOM mají prvky přesně 44 px,
  - čtyři varianty testu úvodní obrazovky shodí Playwright Firefox na jednom dotazu přes víc prvků, stránka sama nepadá,
  - jeden test používá CDP.
  S tolerancí a jiným zápisem dotazu všech 10 dotčených testů prošlo (jen kopie v kontejneru, repozitář beze změny). Ručně jsou zahrané desky 41, 53, 65 a 92 včetně Undo, obnovení stránky, chyby načtení a Retry.
- **Node 26.13.1 z `.nvmrc`:** ověřeno v CI i v kontejneru.
- CI dál pouští jen Chromium. Jeho konfigurace se nezměnila.

## Známá omezení

- **Retry při zaseknutém požadavku v Chromiu:** když požadavek na tabulku visí, hra po 10 s ukáže chybu s `Retry` a `Levels`. Pokud původní požadavek dál visí, Retry v Chromiu čeká na tentýž požadavek a nový nepošle. Deska se načte, pokud požadavek doběhne během tohoto pokusu. Když prohlížeč visící požadavek ukončí, další Retry pošle nový požadavek. Do té doby pomůže obnovení stránky. Po skutečném selhání (výpadek, chyba serveru) Retry funguje. Pozdější řešení je načítat tabulky přes `fetch` s možností zrušení.
- **Dlouhý úkol při prvním kliknutí:** první kliknutí na Hrát nebo na úroveň v čerstvém prohlížeči se 4× zpomaleným CPU vytvoří jeden dlouhý úkol (127–185 ms). Příčinou je vytvoření `AudioContext` při odemčení zvuku. To dělá hra už na `main`, nejde o tabulky ani o vykreslení. Při tazích dlouhé úkoly nevznikají.
- **Retry po poškozené odpovědi:** když tabulka dorazí s HTTP 200, ale s poškozeným obsahem, prohlížeč si chybu modulu pamatuje a Retry nový požadavek nepošle. Platí v Chromiu, WebKitu i Firefoxu, pomůže obnovení stránky. Popsáno v BRIEF §14 a API.md.
- **Velikost tabulek ve výpisu buildu:** `vite build` ukazuje u desek 43, 47, 88 a 92 gzip přes 100 kB. Rozpočet se měří přes `zlib` na úrovni 6 (do 95 243 B), viz LOG.
- **Závislost generátoru na Vite:** generátor kontroluje velikost tabulky i po sestavení přes Vite. Jiná verze Vite může při přegenerování změnit, které kandidáty přijme. Uložený manifest se tím nemění.

## Otevřené body mimo rozsah

- Závěrečný souhrn ukazuje počet tahů poslední úrovně (starší chování, BRIEF §10 ho nepožaduje).
- Úvodní obrazovka po načtení zobrazí kruh fokusu na `Continue` i bez klávesnice. Chrome ho pak přenáší do dalších dialogů (starší chování).
- Výběr úrovní na šířku (568 × 320) má 4 sloupce, takže 100 úrovní znamená 25 řad posouvání. Šlo by zvážit 6 sloupců.
- **Safari (WebKit):** po kliknutí myší na magnet nefungují zkratky Z, R a Escape. Safari tlačítka po kliknutí nefokusuje a zkratky platí jen v zaměřené hře (BRIEF §4). Stejné chování má i `main`, hráči s klávesnicí se to netýká.
- **Přenositelnost e2e testů:** aby testy prošly i ve Firefoxu a WebKitu (mimo CI), potřebovaly by:
  - toleranci u porovnání `boundingBox` s 44 px,
  - jiný zápis dotazu na tlačítka úvodní obrazovky,
  - náhradu CDP v testu dotyku,
  - Option+Tab ve WebKitu.
- Krabice stojící na spínači zakryje jeho kroužek. Stav je vidět na bráně a arbitr to přijal.
- Test filtrů generátoru pro desky 42–100 volá kód generátoru, nezávislá kontrola existuje jen pro desky 13–40. Test determinismu porovnává dva běhy bez pevných očekávaných hodnot.

## Rozhodnutí bez Petra

Všechna rozhodnutí z 29. 11. 2026 jsou v [docs/decisions/LOG.md](../decisions/LOG.md). Kromě bodů k potvrzení nahoře jde hlavně o tato:

- zvětšení pole ne,
- výukové desky s neverbálním zvýrazněním,
- tabulky po deskách načítané dynamickým importem,
- schválení plánu,
- přesun měření desky 92 do WP3,
- metoda měření gzip,
- dvě kola schválení klíčových obrazovek,
- označení další úrovně a licence ikony,
- přeformulování kritéria měření,
- Retry při visícím požadavku.

## Pull request a CI

- PR: #10 https://github.com/PetrStastny1/parcel-pull/pull/10 (`release/hundred-levels` → `main`, nemergnuto)
- CI: workflow „Verify prototype“ (lint, typecheck, test, build, e2e na Ubuntu) je zelené pro push i pull_request: běhy 46315877170 a 46315882704 nad commitem aecb234. Po doplnění této zprávy proběhlo CI znovu, viz `gh pr checks 10`.
