# Plán: 100 úrovní a nové překážky

## Zadání od Petra

> udělej 100 úrovní a zvyš obtížnost... třeba bys tam mohl přidat nějakou kostku-překážku, která bude měnit molohu... taky bys třeba mohl ještě zvětšit herní pole... nebo vymysli další obtížné úrovně

> nemusíš se omezovat jen na tu pohyblivou kostku, použij klidně i další jiné překážky, které zvýsí obtížnost... jako třeba změna magnetického polu... že šipka doprava bude doleva... nebo tak - použij vlastní představivost

## Cíl

Kampaň Parcel Pull roste ze 40 na 100 úrovní. Úrovně 1–40 zůstanou beze změny. Úrovně 41–100 jsou těžší a postupně zavádějí tři nové prvky: pohyblivou bednu, přepínací magnet a spínač s bránou. Herní pole zůstává nejvýše 5 × 4. Rozhodnutí jsou v [LOG](../decisions/LOG.md) ze dne 29. 11. 2026.

## Pravidla nových prvků (závazná, zapíší se do BRIEF §3)

- **Bedna** (`X` v `grid`, nejvýše 1 na desku): magnet ji v pruhu táhne stejně jako krabici, krok o 1 pole, blokuje a je blokována. Desku nikdy neopustí, ani u doku. Na výhru nemá vliv.
- **Přepínací magnet** (kód doku s příponou `T`, například `W2T`, nejvýše 2 na desku, jen neutrální magnety): začíná v režimu přitahování. Po každém účinném tahu tímto magnetem se jeho polarita přepne a šipka se otočí. Při odpuzování se pruh projde od protějšího okraje směrem k magnetu a každá krabice nebo bedna se posune o 1 pole od magnetu, pokud je cílové pole v okamžiku vyhodnocení volné. Na protějším okraji nic nevypadne. Bezvýsledný tah polaritu nemění. Polarita je součást stavu, Undo ji vrací.
- **Spínač a brána** (`+` spínač a `G` brána v `grid`, nejvýše 1 dvojice): brána je v daném tahu otevřená, právě když na začátku tahu stojí na spínači krabice nebo bedna. Během tahu se stav nemění. Zavřená brána blokuje vstup jako zeď. Co v bráně stojí, může odejít vždy. Spínač je běžné pole, na které lze vstoupit. Žádná krabice ani bedna nezačíná na spínači ani v bráně.
- **Volné pole** je pole bez zdi, bez krabice nebo bedny a bez zavřené brány. Platí pro přitahování i odpuzování.
- Tah, který posune jen bednu, je účinný: počítá se do tahů, zapíše se do historie a přepínacímu magnetu přepne polaritu.
- Restart vrátí výchozí polaritu všech přepínacích magnetů.
- Zobrazený stav brány (i pro čtečku) je stav platný pro příští tah.
- Krabici stojící v bráně na krajním poli lze doručit i při zavřené bráně (odchod je vždy možný).
- Desky bez nových prvků se chovají přesně jako dnes a mají stejné klíče stavů.

## Akceptační kritéria celku

1. Manifest má 100 desek. Desky 1–40 a jejich tabulky vzdáleností (klíče i hodnoty) jsou shodné s `main`, ověřeno testem.
2. Úrovně 41–100 dodrží rozložení: 41–52 bedna, 53–64 přepínací magnet (může přidat bednu), 65–76 spínač a brána (od 66 může přidat bednu), 77–88 právě dva typy nových prvků na desce, přičemž každá ze tří dvojic je zastoupena aspoň 3×, 89–100 všechny tři typy na každé desce. Úrovně 41, 53 a 65 jsou výukové desky s minimem nejvýše 6 tahů a jediným novým prvkem. Na desce 65 nic nezačíná na spínači a není na ní bedna, takže hráč musí na spínač přesunout krabici.
3. Generátor úrovní 41–100 je deterministický (stejné seedy dvakrát vrátí shodný proud kandidátů) a deduplikuje vůči všem deskám. U každé nevýukové desky a pro každý typ nového prvku na ní zvlášť ověří, že deska s odebraným prvkem má jiné minimum, nebo nemá řešení. Odebrání znamená: bedna se nahradí volným polem, přepínací magnet obyčejným neutrálním magnetem na stejném místě, brána i spínač se stanou volnými poli. Tento měřitelný filtr nahrazuje formulaci z LOG „mění pořadí tahů“. Parametry generátoru jsou v BRIEF §5.
3a. Obtížnost roste: v každé fázi je výuková deska (kde je) první a ostatní desky jsou seřazené podle neklesajícího minima. Medián minima 89–100 je aspoň medián 77–88 a medián 77–88 i 89–100 je vyšší než medián úrovní 29–40.
4. Všech 100 desek projde řešičem. Rezerva tahů pro 41–100 je 1 a 3 hvězdy jsou dosažitelné.
5. Pravidla bedny, přepínacího magnetu a spínače s bránou pokrývají unit testy včetně okrajových případů (zeď, bedna, protější okraj, zavřená a otevřená brána, odchod z brány, bezvýsledný tah bez přepnutí) a Undo.
6. Každá deska má vlastní tabulku vzdáleností, kterou hra načte při otevření desky. Do načtení deska nepřijímá tahy a nevyšle gameplayStart. Selhání načtení ukáže lokalizovanou chybu s akcemi `Retry` / `Zkusit znovu` a `Levels` / `Úrovně` a nepřepíše postup. Test hlídá první stažení bez SDK do 500 kB gzip a každou tabulku do 100 kB gzip. Měření podle §14 (`tools/performance/measure.mjs`) na produkčním buildu změří první stažení a čas do ovladatelné úrovně 1 včetně načtené tabulky (nejvýše 2 s). Na úrovni 1 ověří oba tahy jejího řešení bez dlouhého úkolu přes 50 ms. Dále změří 10 po sobě jdoucích tahů na desce 12 (výchozí) a na desce 92 (největší tabulka z 41–100): aspoň 95 % snímků animace do 17 ms a žádný dlouhý úkol přes 50 ms při tahu.
7. Uložení verze 1 a 2 se načte beze ztráty. Hráč s výhrami 1–40 má po aktualizaci odemčenou úroveň 41. Rozehraný pokus na desce s bednou a přepínacím magnetem obnoví po obnovení stránky polohy, polaritu i historii Undo.
8. Bedna, přepínací magnet v obou polaritách, spínač a brána otevřená i zavřená jsou odlišené tvarem a vzorem, i v odstínech šedi, ve světlém i tmavém režimu: bedna od zdi i krabic, zavřená brána od zdi, spínač i otevřená brána od volného pole, přepínací magnet od běžného neutrálního magnetu a jeho dvě polarity od sebe. Čtečka obrazovky dostane jejich polohu, polaritu a stav brány v en i cs. Jedna deska s každým prvkem je schválená arbitrem jako klíčová obrazovka (desktop, 320 × 480, 568 × 320, světlý i tmavý režim).
9. Úrovně 41, 53 a 65 při zahájení neverbálně zvýrazní nový prvek nejvýše na 1500 ms. Zvýraznění neblokuje vstup a při omezeném pohybu zůstane statické nejvýše 120 ms.
10. Výběr úrovní ukáže 1–100 s hvězdami a zámky a jde posouvat s dostupným křížkem při 320 × 480 i 568 × 320. Úvodní obrazovka počítá s maximem 100 úrovní a 300 hvězd. Závěrečný souhrn se zobrazí až po úrovni 100. `recordCompletion` počítá podíl ze 100.
11. Nápověda, `Route blocked` a `Out of moves` fungují na deskách s novými prvky (Playwright na aspoň jedné desce s každým prvkem).
12. Playwright projde řešení všech 100 desek a ověří uložení dokončení a hvězd. Všechny dosavadní testy projdou a rozvržení desek s novými prvky se vejde do 320 × 480 i 568 × 320 v obou jazycích.
13. BRIEF (§2, §3, §5, §6, §9, §10, §12, §14, §15), `docs/plan/API.md` a `docs/design/` odpovídají dodanému chování.
14. CI pull requestu do `main` je zelené.

## Společný základ

Projekt už existuje (TypeScript + Vite, DOM, bez backendu a databáze). Skill `new-project` se nepoužije. Přihlášení, databáze, seed data a migrace se netýkají. Uložení je lokální a verzované, jeho převod hlídají unit a e2e testy. Integrační větev je `release/hundred-levels` z `main` 19caedf. CI (`.github/workflows/ci.yml`) zůstává beze změny. `.gitignore` obsahuje `.worktrees/` i `.handoff/`. Playwright bere port z `E2E_PORT`, takže každý vývojář má vlastní port.

Kontrakt mezi balíčky: `docs/plan/API.md`. Mění ho jen WP1, další balíčky ho jen čtou.

## Oblast a balíčky

Projekt má jednu oblast s jediným herním tokem. Řídím ho proto jako sérii tří balíčků. Balíčky na sobě závisí: WP2 potřebuje pravidla, formát a řešič z WP1 a WP3 potřebuje skutečné desky s prvky z WP2 pro e2e a schválení obrazovek. Proto poběží **postupně, vždy jen jeden vývojář**. WP2 a WP3 by šlo po WP1 spustit souběžně, ale WP3 by musel e2e a screenshoty dělat bez skutečných desek a pak je přepisovat. Ušetřený čas nestojí za tokeny navíc a za riziko přepracování.

### WP1 `engine`: pravidla, stav, uložení a dodání tabulek

- Hranice: `src/game/logic/`, `src/game/run.ts`, `src/game/storage.ts` a jejich testy, `src/levels/boards.ts`, `src/levels/index.ts`, rozdělení `src/levels/distances.json` na tabulky po deskách, `tools/solver/solve.ts`, `tools/solver/generate.ts`, `tools/solver/solve.test.ts`, `tools/performance/`, v `src/main.ts` jen načtení tabulky před aktivací a stav chyby načtení, nové klíče v `src/i18n/` pro chybu načtení, `docs/game/BRIEF.md` §3, schéma a validace zápisu desky a kódování klíčů stavu v §5, §12 (ukládání bedny a polarity) a §14, `docs/plan/API.md`, e2e jen pro načítání a chybu tabulky.
- Mimo: generátor kampaně a nové desky, vykreslení nových prvků.
- Kritéria: celek 1 (desky 1–40 a jejich klíče beze změny), 5, 6, 7 (s testovacími deskami jen v unit testech), zachované dosavadní testy.

### WP2 `campaign`: generátor a úrovně 41–100

- Závisí na WP1.
- Hranice: `tools/solver/candidates.ts`, `campaign.ts`, `generate-campaign.ts` a jejich testy, `src/levels/boards.json`, tabulky a minima desek 41–100, `docs/game/BRIEF.md` §2 a parametry generátoru v §5, `docs/game/PROTOTYPE.md` dle potřeby, `e2e/prototype.spec.ts` (průchod všech 100).
- Mimo: vykreslení a výuka.
- Kritéria: celek 2, 3, 3a, 4, průchod všech 100 řešení v Playwrightu, rozpočet tabulek z kritéria 6.

### WP3 `presentation`: vykreslení, výuka, přístupnost a 100 úrovní v UI

- Závisí na WP2.
- Hranice: `src/game/render/`, `src/main.ts`, `src/ui/`, `src/i18n/`, `src/styles/`, `e2e/` kromě průchodu kampaně, `docs/design/`, `docs/game/BRIEF.md` §6, §9, §10 a §15.
- Kritéria: celek 7 (obnova po obnovení stránky v e2e), 8, 9, 10, 11, 12.
- Klíčovou obrazovku (desky 41, 53 a 65 nebo pozdější desky s prvkem) předloží vývojář přes mě arbitrovi před dokončením balíčku.

### Opravy z kontroly celku a CI

Větve `wp/release-<popis>` se stejnou kontrolou jako balíčky.

## Vlny

1. WP1
2. WP2
3. WP3
4. Kontrola celku (`handoff`: reviewer na `main...release/hundred-levels`, QA napříč toky, visual-reviewer, Codex povinně), opravy
5. PR do `main`, CI, REPORT. Popis PR uvede, proč pole zůstalo 5 × 4, a vyjmenuje body z LOG „k potvrzení Petrem“: výklad kostky jako bedny, výklad změny pólu jako přepínacího magnetu, spínač s bránou jako vlastní nápad a ztížení jen úrovní 41–100.

Porty pro Playwright: WP1 43301, WP2 43302, WP3 43303, opravy 43310 a výš.
